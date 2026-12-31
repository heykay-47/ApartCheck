import {
  QueryClient,
  QueryClientProvider,
  useMutation,
} from '@tanstack/react-query'
import { act, cleanup, render, screen } from '@testing-library/react'
import type { FormEvent } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../app/api'
import { ActionButton } from './ActionButton'
import { FormField } from './FormField'
import { useAction } from './use-action'

function NameForm({ send }: { send: (name: string) => Promise<void> }) {
  const save = useAction(useMutation({ mutationFn: send }))
  function submit(event: FormEvent) {
    event.preventDefault()
    save.run('Mira', { onSuccess: save.clear })
  }
  return (
    <form onSubmit={submit}>
      <FormField label="Name" error={save.fieldError('name')}>
        {(id) => <input id={id} />}
      </FormField>
      <ActionButton action={save} label="Save" pendingLabel="Saving…" />
    </form>
  )
}

function renderForm(send: (name: string) => Promise<void>) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NameForm send={send} />
    </QueryClientProvider>,
  )
}

function activateTwice(name: string) {
  const button = screen.getByRole<HTMLButtonElement>('button', { name })
  act(() => {
    button.click()
    button.click()
  })
}

describe('mutation feedback', () => {
  afterEach(cleanup)

  it('sends once for a same-tick repeat and unlocks after each outcome', async () => {
    let reject!: (error: Error) => void
    const send = vi
      .fn<(name: string) => Promise<void>>()
      .mockImplementationOnce(
        () =>
          new Promise((_resolve, fail) => {
            reject = fail
          }),
      )
      .mockResolvedValue(undefined)
    renderForm(send)

    activateTwice('Save')
    const pending = await screen.findByRole('button', { name: 'Saving…' })
    expect(pending).toBeDisabled()
    expect(pending).toHaveAttribute('aria-busy', 'true')
    expect(send).toHaveBeenCalledTimes(1)

    reject(new ApiError(409, 'CONFLICT', 'The name changed.'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The name changed.',
    )

    activateTwice('Save')
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    await screen.findByRole('button', { name: 'Save' })
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps a validation failure attached to its field', async () => {
    renderForm(() =>
      Promise.reject(
        new ApiError(400, 'VALIDATION_ERROR', 'Check the highlighted fields.', {
          name: ['Enter a name.'],
        }),
      ),
    )
    activateTwice('Save')

    expect(await screen.findByText('Check the highlighted fields.')).toHaveRole(
      'alert',
    )
    expect(screen.getByLabelText('Name')).toHaveAccessibleDescription(
      'Enter a name.',
    )
  })

  it('stays silent when a session change aborts the request', async () => {
    const send = vi.fn(() =>
      Promise.reject(new DOMException('Session changed.', 'AbortError')),
    )
    renderForm(send)
    activateTwice('Save')

    await vi.waitFor(() => expect(send).toHaveBeenCalled())
    expect(await screen.findByRole('button', { name: 'Save' })).toBeEnabled()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
