import { useEffect, useRef, type ReactNode, type RefObject } from 'react'

/** A heading takes focus only with a tabIndex, and an unattached ref never does. */
function assertFocusable(fallback: HTMLElement | null) {
  if (fallback && (fallback.tabIndex >= 0 || fallback.hasAttribute('tabindex')))
    return
  throw new Error(
    'Modal needs a fallbackFocusRef attached to a mounted, focusable element. Add tabIndex={-1} to a heading.',
  )
}

/**
 * Focuses the opener, or the fallback when the opener cannot take focus. A
 * request that outlives its dialog can remove the opener later, so the
 * fallback stays ready until focus moves on.
 */
function returnFocus(
  opener: HTMLElement | null | undefined,
  fallbackFocusRef: RefObject<HTMLElement | null>,
) {
  opener?.focus()
  if (
    !opener ||
    opener === document.body ||
    document.activeElement !== opener
  ) {
    fallbackFocusRef.current?.focus()
    return
  }
  const removal = new MutationObserver(() => {
    if (opener.isConnected) return
    removal.disconnect()
    if (document.activeElement === document.body)
      fallbackFocusRef.current?.focus()
  })
  removal.observe(document.body, { childList: true, subtree: true })
  document.addEventListener('focusin', () => removal.disconnect(), {
    once: true,
  })
}

/**
 * The only dialog element. It returns focus to the control that had it on
 * opening. Set `openerRef` on activation when the dialog opens after a request,
 * because a disabled opener has lost focus by then.
 */
export function Modal({
  labelledBy,
  className,
  onClose,
  openerRef,
  fallbackFocusRef,
  children,
}: {
  labelledBy: string
  className: string
  onClose: () => void
  openerRef?: RefObject<HTMLElement | null>
  /** Takes focus when the opener is gone. */
  fallbackFocusRef: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (import.meta.env.DEV) assertFocusable(fallbackFocusRef.current)
    const focused = document.activeElement as HTMLElement
    const opener = focused === document.body ? openerRef?.current : focused

    if (typeof dialog.showModal === 'function') dialog.showModal()
    else dialog.setAttribute('open', '')

    dialog.classList.remove('is-closing')
    void dialog.offsetWidth
    dialog.classList.add('is-open')

    dialog
      .querySelector<HTMLElement>('input, select, textarea, button, a[href]')
      ?.focus()

    return () => {
      dialog.classList.remove('is-open')
      if (dialog.open && typeof dialog.close === 'function') dialog.close()
      returnFocus(opener, fallbackFocusRef)
    }
  }, [openerRef, fallbackFocusRef])

  return (
    // eslint-disable-next-line no-restricted-syntax -- every other dialog renders this one
    <dialog
      ref={dialogRef}
      className={`${className} t-modal`}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        onClose()
      }}
    >
      {children}
    </dialog>
  )
}
