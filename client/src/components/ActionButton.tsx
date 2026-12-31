import type { ReactNode } from 'react'
import { ApiError } from '../app/api'
import { Feedback } from './Feedback'
import type { Action } from './use-action'

function errorMessage(error: Error): string | undefined {
  // A session change aborts requests while the page is being replaced.
  if (error.name === 'AbortError') return undefined
  return error instanceof ApiError
    ? error.message
    : 'No answer from the server. Check your connection and try again.'
}

export type ActionOutcome = {
  action: Pick<Action<never>, 'isPending' | 'error'>
  pendingLabel: string
  /** Wording for errors that need more than the server message. */
  describeError?: ((error: Error) => string | undefined) | undefined
  /** False when a shared action was last sent for a different record. */
  ownsOutcome?: boolean | undefined
}

/** Announces a failure whose button has left the page, so `what` names the record. */
export function ActionFailure({
  action,
  what,
}: {
  action: Pick<Action<never>, 'error'>
  what: string
}) {
  const reason = action.error ? errorMessage(action.error) : undefined
  return <Feedback message={reason && `${what} ${reason}`} />
}

/**
 * A button that shows its action's pending label, stays disabled meanwhile and
 * announces its failure. Without `onActivate` it submits the enclosing form.
 * Children are secondary controls laid out beside it.
 */
export function ActionButton({
  action,
  label,
  accessibleLabel,
  pendingLabel,
  describeError,
  ownsOutcome = true,
  onActivate,
  disabled = false,
  className = 'primary-button',
  children,
}: ActionOutcome & {
  label: string
  accessibleLabel?: string
  onActivate?: () => void
  disabled?: boolean
  className?: string
  children?: ReactNode
}) {
  const { isPending } = action
  const pending = ownsOutcome && isPending
  const error = ownsOutcome ? action.error : null
  const button = (
    <button
      className={className}
      type={onActivate ? 'button' : 'submit'}
      aria-label={pending ? undefined : accessibleLabel}
      aria-busy={pending}
      disabled={disabled || isPending}
      onClick={onActivate}
    >
      {pending ? pendingLabel : label}
    </button>
  )
  return (
    <>
      <Feedback
        message={
          error ? (describeError?.(error) ?? errorMessage(error)) : undefined
        }
      />
      {children ? (
        <div className="dialog-actions">
          {button}
          {children}
        </div>
      ) : (
        button
      )}
    </>
  )
}
