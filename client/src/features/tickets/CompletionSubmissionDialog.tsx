import { useState, type FormEvent, type RefObject } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { FormField } from '../../components/FormField'
import { Modal } from '../../components/Modal'
import type { Action } from '../../components/use-action'
import type { Ticket } from './ticket-api'

export function CompletionSubmissionDialog({
  ticket,
  action,
  onClose,
  fallbackFocusRef,
}: {
  ticket: Ticket
  action: Action<{ completionSummary: string }>
  onClose: () => void
  fallbackFocusRef: RefObject<HTMLElement | null>
}) {
  const [summary, setSummary] = useState('')
  const remaining = Math.max(
    ticket.requiredPhotoCount - ticket.activeEvidence.length,
    0,
  )
  const ready = remaining === 0

  function dismiss() {
    action.clear()
    setSummary('')
    onClose()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ready) return
    action.run(
      { completionSummary: summary },
      {
        onSuccess: () => {
          action.clear()
          onClose()
        },
      },
    )
  }

  return (
    <Modal
      labelledBy="completion-submission-title"
      className="credential-dialog"
      onClose={dismiss}
      fallbackFocusRef={fallbackFocusRef}
    >
      <form onSubmit={submit} noValidate>
        <h2 id="completion-submission-title">Submit completion</h2>
        <p role="status" aria-live="polite">
          {ready
            ? ticket.requiredPhotoCount === 0
              ? 'No photo required.'
              : 'Photo requirement met.'
            : `${remaining} more photo${remaining === 1 ? '' : 's'} required.`}
        </p>
        <FormField
          label="Completion summary"
          error={action.fieldError('completionSummary')}
        >
          {(id) => (
            <textarea
              id={id}
              value={summary}
              onChange={(event) => setSummary(event.target.value)}
              rows={7}
            />
          )}
        </FormField>
        <ActionButton
          action={action}
          label="Confirm submission"
          pendingLabel="Submitting…"
          disabled={!ready}
        >
          <button className="text-button" type="button" onClick={dismiss}>
            Cancel
          </button>
        </ActionButton>
      </form>
    </Modal>
  )
}
