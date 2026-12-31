import {
  useQuery,
  type QueryKey,
  type UseQueryOptions,
} from '@tanstack/react-query'

export type FailedRead<T> = {
  status: 'failed'
  /** The last successful answer, when only a refresh failed. */
  lastGood: T | undefined
  readAt: number
  retrying: boolean
  retry: () => void
}

/** `data` can be read only after both 'loading' and 'failed' are handled. */
export type Read<T> =
  | { status: 'loading' }
  | FailedRead<T>
  | { status: 'loaded'; data: T; readAt: number }

/** The only way a page reads from the server. */
export function useRead<
  TResponse,
  TData = TResponse,
  TKey extends QueryKey = QueryKey,
>(options: UseQueryOptions<TResponse, Error, TData, TKey>): Read<TData> {
  const query = useQuery(options)
  if (
    query.isError ||
    // Offline, a first read pauses without an error and would load forever.
    (query.isPending && query.isPaused) ||
    // api() answers null when a successful response has no readable body.
    query.data === null
  )
    return {
      status: 'failed',
      lastGood: query.data ?? undefined,
      readAt: query.dataUpdatedAt,
      retrying: query.isFetching,
      retry: () => void query.refetch(),
    }
  if (query.isPending) return { status: 'loading' }
  return { status: 'loaded', data: query.data, readAt: query.dataUpdatedAt }
}

/** For a record that stays on screen when only its refresh failed. */
export function keepLastGood<T>(read: Read<T>): Read<T> {
  return read.status === 'failed' && read.lastGood !== undefined
    ? { status: 'loaded', data: read.lastGood, readAt: read.readAt }
    : read
}
