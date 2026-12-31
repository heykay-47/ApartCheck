import { useRef, useState } from 'react'
import { ApiError } from '../../app/api'
import {
  useProtectedImage,
  type ProtectedImage,
} from '../../app/use-protected-image'
import { Feedback } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import {
  getTicketEvidenceImage,
  type TicketEvidence,
  type TicketEvidenceAttempt,
} from './ticket-api'

function outcomeLabel(outcome: TicketEvidenceAttempt['outcome']) {
  return outcome === 'awaiting_verification'
    ? 'Awaiting verification'
    : outcome === 'returned'
      ? 'Returned'
      : 'Verified'
}

function viewError(image: ProtectedImage | null) {
  if (image?.status === 'undecodable')
    return 'Evidence image could not be displayed. Try again.'
  if (image?.status !== 'failed') return undefined
  return image.error instanceof ApiError
    ? image.error.message
    : 'Evidence image is unavailable. Try again.'
}

export function EvidenceAttemptGallery({
  ticketId,
  attempts,
}: {
  ticketId: string
  attempts: TicketEvidenceAttempt[]
}) {
  const viewButtonRef = useRef<HTMLButtonElement>(null)
  const [viewedId, setViewedId] = useState<string | null>(null)
  const { image, load, release, rejectImage } = useProtectedImage()

  function viewPhoto(photo: TicketEvidence) {
    setViewedId(photo.id)
    void load((signal) => getTicketEvidenceImage(ticketId, photo.id, signal))
  }

  return (
    <div className="evidence-attempts">
      {attempts.map((attempt) => (
        <article className="evidence-attempt" key={attempt.setNumber}>
          <h3>
            Submission attempt {attempt.setNumber} —{' '}
            {outcomeLabel(attempt.outcome)}
          </h3>
          <p>
            Submitted by {attempt.submittedBy.name} on{' '}
            <time dateTime={attempt.submittedAt}>
              {new Intl.DateTimeFormat('en-US', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }).format(new Date(attempt.submittedAt))}
            </time>
          </p>
          <ol className="evidence-photo-list">
            {attempt.photos.map((photo, index) => {
              const photoNumber = photo.displayOrder ?? index + 1
              const label = `evidence photo ${photoNumber} from submission attempt ${attempt.setNumber}`
              const current = viewedId === photo.id ? image : null
              const pending = current?.status === 'loading'
              const error = viewError(current)
              return (
                <li className="evidence-photo" key={photo.id}>
                  {current?.status === 'ready' ? null : (
                    <div
                      className="evidence-photo-placeholder"
                      role="img"
                      aria-label={`Evidence photo ${photoNumber} from submission attempt ${attempt.setNumber}`}
                    >
                      Photo {photoNumber}
                    </div>
                  )}
                  <button
                    ref={viewedId === photo.id ? viewButtonRef : undefined}
                    type="button"
                    onClick={() => {
                      if (!pending) viewPhoto(photo)
                    }}
                    aria-disabled={pending}
                  >
                    {pending ? 'Loading evidence…' : `View ${label}`}
                  </button>
                  {error ? (
                    <>
                      <Feedback message={error} />
                      <button
                        type="button"
                        onClick={() => {
                          viewButtonRef.current?.focus()
                          viewPhoto(photo)
                        }}
                      >
                        Retry viewing {label}
                      </button>
                    </>
                  ) : null}
                  {current?.status === 'ready' ? (
                    <Modal
                      labelledBy={`evidence-view-${photo.id}`}
                      className="credential-dialog evidence-view-dialog"
                      onClose={release}
                      fallbackFocusRef={viewButtonRef}
                    >
                      <h2 id={`evidence-view-${photo.id}`}>
                        Evidence photo {photoNumber}
                      </h2>
                      <img
                        src={current.url}
                        alt={`Evidence photo ${photoNumber} from submission attempt ${attempt.setNumber}`}
                        onError={rejectImage}
                      />
                      <button type="button" onClick={release}>
                        Close photo
                      </button>
                    </Modal>
                  ) : null}
                </li>
              )
            })}
          </ol>
        </article>
      ))}
    </div>
  )
}
