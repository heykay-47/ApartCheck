import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { trackObjectUrls } from '../test/object-urls'
import { advanceSession } from './api'
import { useProtectedImage } from './use-protected-image'

function deferredBytes() {
  let resolve!: (bytes: Blob) => void
  let reject!: (error: unknown) => void
  const bytes = new Promise<Blob>((onResolve, onReject) => {
    resolve = onResolve
    reject = onReject
  })
  let signal!: AbortSignal
  return {
    fetchBytes: (requestSignal: AbortSignal) => {
      signal = requestSignal
      return bytes
    },
    isAborted: () => signal.aborted,
    resolve: () => act(async () => resolve(new Blob(['image']))),
    reject: (error: unknown) => act(async () => reject(error)),
  }
}

describe('useProtectedImage', () => {
  let urls: ReturnType<typeof trackObjectUrls>

  beforeEach(() => {
    urls = trackObjectUrls()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  function renderImage() {
    const view = renderHook(() => useProtectedImage())
    return {
      ...view,
      load: (request: ReturnType<typeof deferredBytes>) =>
        act(() => void view.result.current.load(request.fetchBytes)),
    }
  }

  it('replaces the shown image and revokes its URL', async () => {
    const { result, load } = renderImage()
    const first = deferredBytes()
    const second = deferredBytes()
    load(first)
    await first.resolve()
    expect(result.current.image).toEqual({
      status: 'ready',
      url: 'blob:test-1',
    })

    load(second)
    expect(result.current.image).toEqual({ status: 'loading' })
    expect(urls.live.size).toBe(0)
    await second.resolve()
    expect(result.current.image).toEqual({
      status: 'ready',
      url: 'blob:test-2',
    })
    expect([...urls.live]).toEqual(['blob:test-2'])
  })

  it('ignores a slow earlier image even when its loader ignores the abort', async () => {
    const { result, load } = renderImage()
    const slow = deferredBytes()
    const current = deferredBytes()
    load(slow)
    load(current)
    expect(slow.isAborted()).toBe(true)
    await current.resolve()
    await slow.resolve()

    expect(result.current.image).toEqual({
      status: 'ready',
      url: 'blob:test-1',
    })
    expect(urls.created).toHaveLength(1)
  })

  it('ignores a late failure from a replaced request', async () => {
    const { result, load } = renderImage()
    const slow = deferredBytes()
    const current = deferredBytes()
    load(slow)
    load(current)
    await current.resolve()
    await slow.reject(new Error('late'))

    expect(result.current.image.status).toBe('ready')
  })

  it.each([
    {
      end: 'the view closes',
      finish: (view: ReturnType<typeof renderImage>) =>
        act(() => view.result.current.release()),
    },
    {
      end: 'the view unmounts',
      finish: (view: ReturnType<typeof renderImage>) => view.unmount(),
    },
    {
      end: 'the session changes',
      finish: () => act(() => advanceSession({ clearCaches: false })),
    },
  ])(
    'cancels the request and releases the URL when $end',
    async ({ finish }) => {
      const pending = renderImage()
      const request = deferredBytes()
      pending.load(request)
      await finish(pending)
      expect(request.isAborted()).toBe(true)
      await request.resolve()
      expect(urls.created).toHaveLength(0)

      const shown = renderImage()
      const loaded = deferredBytes()
      shown.load(loaded)
      await loaded.resolve()
      expect(urls.live.size).toBe(1)
      await finish(shown)
      expect(urls.live.size).toBe(0)
    },
  )

  it('releases bytes the browser cannot decode', async () => {
    const { result, load } = renderImage()
    const request = deferredBytes()
    load(request)
    await request.resolve()
    act(() => result.current.rejectImage())

    expect(result.current.image).toEqual({ status: 'undecodable' })
    expect(urls.live.size).toBe(0)
  })

  it('reports a failed request', async () => {
    const { result, load } = renderImage()
    const request = deferredBytes()
    const error = new Error('unavailable')
    load(request)
    await request.reject(error)

    expect(result.current.image).toEqual({ status: 'failed', error })
  })
})
