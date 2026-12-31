import {
  QueryClient,
  QueryClientProvider,
  onlineManager,
} from '@tanstack/react-query'
import { act, cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { LoadError } from './Feedback'
import { keepLastGood, useRead, type Read } from './use-read'

type Names = { names: string[] }

function describeRead(read: Read<Names>) {
  if (read.status === 'loading') return <p>Loading names…</p>
  if (read.status === 'failed')
    return <LoadError message="Names are unavailable." read={read} />
  return <p>{read.data.names.length} names</p>
}

function Pages({ load }: { load: () => Promise<Names> }) {
  const read = useRead({ queryKey: ['names'], queryFn: load })
  return (
    <>
      <section aria-label="Ledger">{describeRead(read)}</section>
      <section aria-label="Record">{describeRead(keepLastGood(read))}</section>
    </>
  )
}

function renderPages(load: () => Promise<Names>) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <Pages load={load} />
    </QueryClientProvider>,
  )
  return client
}

describe('useRead', () => {
  afterEach(() => {
    cleanup()
    onlineManager.setOnline(true)
  })

  it('withholds data at compile time until failure is handled', () => {
    function readTooEarly(read: Read<Names>) {
      // @ts-expect-error an unhandled read has no data to mistake for empty
      const ignoresEverything = read.data?.names ?? []
      if (read.status === 'loading') return []
      // @ts-expect-error a failed read has no data either
      const ignoresFailure = read.data.names
      if (read.status === 'failed') return []
      return [ignoresEverything, ignoresFailure, read.data.names]
    }
    expect(
      readTooEarly({ status: 'loaded', data: { names: ['Mira'] }, readAt: 0 }),
    ).toEqual([['Mira'], ['Mira'], ['Mira']])
  })

  it('reports a failed refresh, or keeps the record that asked to stay', async () => {
    let failing = false
    const client = renderPages(async () => {
      if (failing) throw new Error('unavailable')
      return { names: ['Mira'] }
    })
    expect(await screen.findAllByText('1 names')).toHaveLength(2)

    failing = true
    await act(() => client.invalidateQueries())
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Names are unavailable.')
    expect(screen.getByLabelText('Ledger')).toContainElement(alert)
    expect(screen.getByLabelText('Record')).toHaveTextContent('1 names')

    failing = false
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findAllByText('1 names')).toHaveLength(2)
  })

  it('fails instead of loading forever while offline', async () => {
    onlineManager.setOnline(false)
    renderPages(async () => ({ names: [] }))
    expect(screen.getAllByRole('alert')).toHaveLength(2)

    act(() => onlineManager.setOnline(true))
    expect(await screen.findAllByText('0 names')).toHaveLength(2)
  })

  it('fails when a successful answer has no readable body', async () => {
    renderPages(async () => null as unknown as Names)
    expect(await screen.findAllByRole('alert')).toHaveLength(2)
  })
})
