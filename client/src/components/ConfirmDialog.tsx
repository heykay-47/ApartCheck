import type { RefObject } from 'react'
import { ActionButton, type ActionOutcome } from './ActionButton'
import { Modal } from './Modal'
import type { Action } from './use-action'

/** Stays open and announces the reason when the confirmed action fails. */
export function ConfirmDialog({
  title,
  message,
  className = 'credential-dialog',
  action,
  confirmLabel = 'Confirm',
  pendingLabel = 'Saving…',
  describeError,
  ownsOutcome,
  onConfirm,
  onClose,
  fallbackFocusRef,
}: Omit<ActionOutcome, 'action' | 'pendingLabel'> & {
  title: string
  message: string
  className?: string
  action: Pick<Action<never>, 'isPending' | 'error' | 'clear'>
  confirmLabel?: string
  pendingLabel?: string
  onConfirm: () => void
  onClose: () => void
  fallbackFocusRef: RefObject<HTMLElement | null>
}) {
  function dismiss() {
    action.clear()
    onClose()
  }
  return (
    <Modal
      labelledBy="confirm-title"
      className={className}
      onClose={dismiss}
      fallbackFocusRef={fallbackFocusRef}
    >
      <h2 id="confirm-title">{title}</h2>
      <p>{message}</p>
      <ActionButton
        action={action}
        label={confirmLabel}
        pendingLabel={pendingLabel}
        describeError={describeError}
        ownsOutcome={ownsOutcome}
        onActivate={onConfirm}
      >
        <button className="text-button" type="button" onClick={dismiss}>
          Cancel
        </button>
      </ActionButton>
    </Modal>
  )
}
