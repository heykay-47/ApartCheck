import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FormField } from './FormField'
import { Modal } from './Modal'

function Ledger({
  rowListed = true,
  headingFocusable = true,
}: {
  rowListed?: boolean
  headingFocusable?: boolean
}) {
  const [open, setOpen] = useState(false)
  const openerRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  return (
    <>
      <h2 ref={headingRef} tabIndex={headingFocusable ? -1 : undefined}>
        Ledger
      </h2>
      <input aria-label="Search" />
      {rowListed ? (
        <button
          onClick={(event) => {
            openerRef.current = event.currentTarget
            setOpen(true)
          }}
        >
          Open
        </button>
      ) : null}
      {open ? (
        <Modal
          labelledBy="question"
          className="credential-dialog"
          onClose={() => setOpen(false)}
          openerRef={openerRef}
          fallbackFocusRef={headingRef}
        >
          <h2 id="question">Question</h2>
          <button>Answer</button>
        </Modal>
      ) : null}
    </>
  )
}

function openDialog({ openerFocused = true } = {}) {
  const opener = screen.getByRole('button', { name: 'Open' })
  if (openerFocused) opener.focus()
  fireEvent.click(opener)
  expect(screen.getByRole('button', { name: 'Answer' })).toHaveFocus()
  return opener
}

function pressEscape() {
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
  expect(screen.queryByRole('dialog')).toBeNull()
}

describe('dialog focus return', () => {
  afterEach(cleanup)

  it('returns to the opener on Escape', () => {
    render(<Ledger />)
    const opener = openDialog()
    pressEscape()
    expect(opener).toHaveFocus()
  })

  it('returns to an opener that lost focus before the dialog opened', () => {
    render(<Ledger />)
    const opener = openDialog({ openerFocused: false })
    pressEscape()
    expect(opener).toHaveFocus()
  })

  it('returns to the fallback when the opener is gone or disabled', () => {
    const view = render(<Ledger />)
    openDialog()
    view.rerender(<Ledger rowListed={false} />)
    pressEscape()
    expect(screen.getByRole('heading', { name: 'Ledger' })).toHaveFocus()

    view.rerender(<Ledger />)
    openDialog().setAttribute('disabled', '')
    pressEscape()
    expect(screen.getByRole('heading', { name: 'Ledger' })).toHaveFocus()
  })

  it('moves to the fallback when the opener is removed after closing', async () => {
    const view = render(<Ledger />)
    openDialog()
    pressEscape()
    view.rerender(<Ledger rowListed={false} />)
    await vi.waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Ledger' })).toHaveFocus(),
    )
  })

  it('leaves focus alone once the user has moved on', async () => {
    const view = render(<Ledger />)
    openDialog()
    pressEscape()
    screen.getByLabelText('Search').focus()
    view.rerender(<Ledger rowListed={false} />)
    await new Promise((resolve) => setTimeout(resolve))
    expect(screen.getByLabelText('Search')).toHaveFocus()
  })

  it('rejects a fallback that cannot take focus', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<Ledger headingFocusable={false} />)
    expect(() =>
      fireEvent.click(screen.getByRole('button', { name: 'Open' })),
    ).toThrow('fallbackFocusRef')
    vi.restoreAllMocks()
  })
})

describe('shared accessibility primitives', () => {
  it('associates field errors with invalid controls', () => {
    render(
      <FormField label="Email" error="Enter a valid email.">
        {(id) => <input id={id} />}
      </FormField>,
    )

    const input = screen.getByLabelText('Email')
    const error = screen.getByText('Enter a valid email.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', error.id)
    expect(error).toHaveAttribute('role', 'alert')
  })
})
