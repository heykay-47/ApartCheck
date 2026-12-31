import { randomUUID } from 'node:crypto'
import mongoose, { Types } from 'mongoose'
import { AppError } from '../../http/app-error.js'
import type { ImageStorage, StoredImage } from '../../storage/image-storage.js'
import { guardSocietyMutation } from '../societies/society-transaction.js'
import { findVisible } from '../tickets/ticket.service.js'
import { MAX_ACTIVE_PHOTOS, type InspectedImage } from './image-validation.js'
import {
  TicketEvidenceModel,
  toTicketEvidenceDto,
  type TicketEvidenceDto,
} from './ticket-evidence.model.js'

type UncommittedUploads = {
  outcome: 'not_committed'
  uploads: StoredImage[]
  error: AppError
}

type UploadResult =
  { outcome: 'uploaded'; uploads: StoredImage[] } | UncommittedUploads

type CommitResult =
  | { outcome: 'committed'; evidence: TicketEvidenceDto[] }
  | { outcome: 'unknown'; error: AppError }
  | UncommittedUploads

export const storageUnavailable = () =>
  new AppError(
    503,
    'EVIDENCE_STORAGE_UNAVAILABLE',
    'Evidence storage is unavailable.',
  )
const metadataUnavailable = () =>
  new AppError(
    503,
    'EVIDENCE_METADATA_UNAVAILABLE',
    'Evidence metadata could not be saved.',
  )
export const evidenceNotFound = () =>
  new AppError(404, 'EVIDENCE_NOT_FOUND', 'Evidence not found.')
const invalidEvidenceState = () =>
  new AppError(
    409,
    'TICKET_INVALID_TRANSITION',
    'Ticket cannot accept evidence in its current state.',
  )

export function assertEvidenceStatus(status: string) {
  if (!['assigned', 'in_progress'].includes(status))
    throw invalidEvidenceState()
}

async function uploadPhotos(
  storage: ImageStorage,
  actor: Express.Actor,
  ticketId: string,
  photos: InspectedImage[],
): Promise<UploadResult> {
  const uploads: StoredImage[] = []
  try {
    for (const [index, photo] of photos.entries()) {
      uploads.push(
        await storage.uploadImage({
          ...photo,
          publicId: `tickets/${actor.societyId}/${ticketId}/${randomUUID()}-${index}`,
        }),
      )
    }
    return { outcome: 'uploaded', uploads }
  } catch {
    return { outcome: 'not_committed', uploads, error: storageUnavailable() }
  }
}

async function insertEvidence(
  session: mongoose.ClientSession,
  actor: Express.Actor,
  ticketId: string,
  uploads: readonly StoredImage[],
): Promise<TicketEvidenceDto[]> {
  await guardSocietyMutation(actor.societyId, session)
  const ticket = await findVisible(actor, ticketId, session)
  assertEvidenceStatus(ticket.status)

  const activeCount = await TicketEvidenceModel.countDocuments({
    societyId: actor.societyId,
    ticketId: ticket._id,
    state: 'active',
  }).session(session)
  if (activeCount + uploads.length > MAX_ACTIVE_PHOTOS)
    throw new AppError(
      409,
      'EVIDENCE_LIMIT_REACHED',
      'A Ticket can have no more than five active photos.',
    )

  const latest = await TicketEvidenceModel.findOne({
    societyId: actor.societyId,
    ticketId: ticket._id,
    displayOrder: { $ne: null },
  })
    .sort({ displayOrder: -1, _id: -1 })
    .session(session)
  const displayOrderStart = (latest?.displayOrder ?? 0) + 1
  const documents = await TicketEvidenceModel.create(
    uploads.map((image, index) => ({
      societyId: actor.societyId,
      ticketId: ticket._id,
      uploaderId: actor.userId,
      provider: image.provider,
      assetId: image.assetId,
      publicId: image.publicId,
      format: image.format,
      byteSize: image.byteSize,
      width: image.width,
      height: image.height,
      displayOrder: displayOrderStart + index,
      state: 'active' as const,
      evidenceSetNumber: null,
      sealedAt: null,
      removedAt: null,
    })),
    { session, ordered: true },
  )
  return documents.map(toTicketEvidenceDto)
}

async function commitUploads(
  actor: Express.Actor,
  ticketId: string,
  uploads: StoredImage[],
): Promise<CommitResult> {
  let commitMayHaveStarted = false
  try {
    const evidence = await mongoose.connection.transaction(async (session) => {
      const inserted = await insertEvidence(session, actor, ticketId, uploads)
      commitMayHaveStarted = true
      return inserted
    })
    return { outcome: 'committed', evidence }
  } catch (cause) {
    const error = cause instanceof AppError ? cause : metadataUnavailable()
    return commitMayHaveStarted
      ? { outcome: 'unknown', error }
      : { outcome: 'not_committed', uploads, error }
  }
}

async function discard(
  storage: ImageStorage,
  { uploads }: UncommittedUploads,
): Promise<void> {
  await Promise.allSettled(
    uploads.map((image) => storage.deleteImage(image.publicId)),
  )
}

export class EvidenceWrites {
  constructor(private readonly storage: ImageStorage) {}

  async add(
    actor: Express.Actor,
    ticketId: string,
    photos: InspectedImage[],
  ): Promise<TicketEvidenceDto[]> {
    const uploaded = await uploadPhotos(this.storage, actor, ticketId, photos)
    if (uploaded.outcome === 'not_committed') {
      await discard(this.storage, uploaded)
      throw uploaded.error
    }

    const commit = await commitUploads(actor, ticketId, uploaded.uploads)
    if (commit.outcome === 'committed') return commit.evidence
    if (commit.outcome === 'not_committed') await discard(this.storage, commit)
    throw commit.error
  }

  async remove(
    actor: Express.Actor,
    ticketId: Types.ObjectId,
    evidenceId: string,
  ): Promise<void> {
    if (!Types.ObjectId.isValid(evidenceId)) throw evidenceNotFound()

    let evidence = await TicketEvidenceModel.findOneAndUpdate(
      {
        societyId: actor.societyId,
        ticketId,
        _id: evidenceId,
        state: 'active',
        removedAt: null,
      },
      { $set: { state: 'pending_cleanup' } },
      { returnDocument: 'after' },
    )
    if (!evidence) {
      evidence = await TicketEvidenceModel.findOne({
        societyId: actor.societyId,
        ticketId,
        _id: evidenceId,
        state: 'pending_cleanup',
        removedAt: null,
      })
    }
    if (!evidence) throw evidenceNotFound()

    try {
      await this.storage.deleteImage(evidence.publicId)
    } catch {
      throw storageUnavailable()
    }

    try {
      const result = await TicketEvidenceModel.updateOne(
        {
          societyId: actor.societyId,
          ticketId,
          _id: evidence._id,
          state: 'pending_cleanup',
        },
        { $set: { removedAt: new Date() } },
      )
      if (result.matchedCount !== 1 || result.modifiedCount !== 1)
        throw new Error('Evidence cleanup metadata was not finalized.')
    } catch {
      throw metadataUnavailable()
    }
  }
}
