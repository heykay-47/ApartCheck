import type { ReactNode } from 'react'
import { LoadError } from './Feedback'
import type { Read } from './use-read'

/**
 * A control whose options come from a read. It states loading, failure and no
 * match, and keeps the control usable with the last good options.
 */
export function Lookup<T, TOption>({
  read,
  options,
  loading,
  failed,
  empty,
  children,
}: {
  read: Read<T>
  options: (data: T) => TOption[]
  loading: string
  failed: string
  empty: ReactNode
  children: (options: TOption[]) => ReactNode
}) {
  if (read.status === 'loading')
    return (
      <>
        <p className="lookup-state" role="status">
          {loading}
        </p>
        {children([])}
      </>
    )
  if (read.status === 'failed')
    return (
      <>
        <LoadError message={failed} read={read} />
        {children(read.lastGood ? options(read.lastGood) : [])}
      </>
    )
  const loaded = options(read.data)
  return (
    <>
      {loaded.length ? null : empty}
      {children(loaded)}
    </>
  )
}
