import { useCallback, useEffect, useRef, useState } from 'react'
import { subscribeSessionGeneration } from './api'

export type ProtectedImage =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; url: string }
  | { status: 'failed'; error: unknown }
  | { status: 'undecodable' }

/**
 * Owns one protected image: its request and its object URL. Aborting the
 * view's controller cancels the request and revokes the URL. That happens on
 * the next `load`, on `release`, on unmount and when the session changes.
 */
export function useProtectedImage() {
  const [image, setImage] = useState<ProtectedImage>({ status: 'idle' })
  const viewRef = useRef<AbortController | null>(null)

  const load = useCallback(
    async (fetchBytes: (signal: AbortSignal) => Promise<Blob>) => {
      viewRef.current?.abort()
      const view = new AbortController()
      viewRef.current = view
      setImage({ status: 'loading' })
      try {
        const bytes = await fetchBytes(view.signal)
        if (view.signal.aborted) return
        const url = URL.createObjectURL(bytes)
        view.signal.addEventListener('abort', () => URL.revokeObjectURL(url))
        setImage({ status: 'ready', url })
      } catch (error) {
        if (!view.signal.aborted) setImage({ status: 'failed', error })
      }
    },
    [],
  )

  const release = useCallback(() => {
    viewRef.current?.abort()
    setImage({ status: 'idle' })
  }, [])

  const rejectImage = useCallback(() => {
    viewRef.current?.abort()
    setImage({ status: 'undecodable' })
  }, [])

  useEffect(() => {
    const unsubscribe = subscribeSessionGeneration(release)
    return () => {
      unsubscribe()
      release()
    }
  }, [release])

  return { image, load, release, rejectImage }
}
