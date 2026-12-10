export function Feedback({
  message,
  tone = 'error',
}: {
  message?: string | undefined
  tone?: 'error' | 'success' | undefined
}) {
  return message ? (
    <p
      className={`feedback feedback-${tone}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {message}
    </p>
  ) : null
}

/** A failed load: say what is missing and offer a retry, never an empty state. */
export function LoadError({
  message,
  retrying,
  onRetry,
}: {
  message: string
  retrying: boolean
  onRetry: () => void
}) {
  return (
    <div className="feedback-error load-error" role="alert">
      <span>{message}</span>
      <button
        className="text-button"
        type="button"
        disabled={retrying}
        aria-busy={retrying}
        onClick={onRetry}
      >
        {retrying ? 'Retrying…' : 'Retry'}
      </button>
    </div>
  )
}
