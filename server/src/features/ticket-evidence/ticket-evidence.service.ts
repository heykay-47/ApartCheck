import { Types } from 'mongoose'
import { AppError } from '../../http/app-error.js'
import type {
  AcceptedImageFormat,
  ImageStorage,
} from '../../storage/image-storage.js'
import { findVisible } from '../tickets/ticket.service.js'
import { TicketEvidenceModel } from './ticket-evidence.model.js'
import {
  inspectImage,
  MAX_ACTIVE_PHOTOS,
  MAX_TOTAL_PHOTO_BYTES,
} from './image-validation.js'
import {
  assertEvidenceStatus,
  evidenceNotFound,
  EvidenceWrites,
  storageUnavailable,
} from './ticket-evidence-writes.js'

const forbidden = () => new AppError(403, 'FORBIDDEN', 'Forbidden.')

function idOf(value: unknown): string {
  if (value instanceof Types.ObjectId) return value.toString()
  if (typeof value === 'string') return value
  return ''
}

async function assignedTicket(actor: Express.Actor, ticketId: string) {
  const ticket = await findVisible(actor, ticketId)
  if (actor.role !== 'technician' || idOf(ticket.assigneeId) !== actor.userId)
    throw forbidden()
  return ticket
}

export class TicketEvidenceService {
  private readonly images: Pick<ImageStorage, 'readImage'>
  private readonly writes: EvidenceWrites

  constructor(storage: ImageStorage) {
    this.images = storage
    this.writes = new EvidenceWrites(storage)
  }

  async upload(actor: Express.Actor, ticketId: string, files: Buffer[]) {
    const ticket = await assignedTicket(actor, ticketId)
    assertEvidenceStatus(ticket.status)
    if (files.length === 0)
      throw new AppError(
        400,
        'EVIDENCE_PHOTOS_REQUIRED',
        'Add at least one photo.',
      )
    if (files.length > MAX_ACTIVE_PHOTOS)
      throw new AppError(
        413,
        'EVIDENCE_LIMIT_EXCEEDED',
        'Add no more than five photos.',
      )

    const totalBytes = files.reduce((total, file) => total + file.byteLength, 0)
    if (totalBytes > MAX_TOTAL_PHOTO_BYTES)
      throw new AppError(
        413,
        'EVIDENCE_LIMIT_EXCEEDED',
        'Photos exceed 40 MiB.',
      )

    const inspected = await Promise.all(files.map((file) => inspectImage(file)))
    return this.writes.add(actor, ticket.id, inspected)
  }

  async remove(actor: Express.Actor, ticketId: string, evidenceId: string) {
    const ticket = await assignedTicket(actor, ticketId)
    assertEvidenceStatus(ticket.status)
    await this.writes.remove(actor, ticket._id, evidenceId)
  }

  async view(
    actor: Express.Actor,
    ticketId: string,
    evidenceId: string,
  ): Promise<{ bytes: Buffer; format: AcceptedImageFormat }> {
    const ticket = await findVisible(actor, ticketId)
    if (!Types.ObjectId.isValid(evidenceId)) throw evidenceNotFound()
    const evidence = await TicketEvidenceModel.findOne({
      societyId: actor.societyId,
      ticketId: ticket._id,
      _id: evidenceId,
      state: { $in: ['active', 'sealed'] },
      removedAt: null,
    })
    if (!evidence) throw evidenceNotFound()

    try {
      return {
        bytes: await this.images.readImage(evidence.publicId),
        format: evidence.format,
      }
    } catch {
      throw storageUnavailable()
    }
  }
}

export function createTicketEvidenceService(storage: ImageStorage) {
  return new TicketEvidenceService(storage)
}
