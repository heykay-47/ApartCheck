import type { Read } from './use-read'

/** Page controls for a list. They stay when only a refresh of the page failed. */
export function Pagination({
  read,
  page,
  onPage,
}: {
  read: Read<{ pagination: { pages: number } }>
  page: number
  onPage: (page: number) => void
}) {
  if (read.status === 'loading') return null
  const list = read.status === 'failed' ? read.lastGood : read.data
  if (!list || list.pagination.pages <= 1) return null
  const { pages } = list.pagination
  return (
    <div className="pagination">
      <button
        className="text-button"
        type="button"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button
        className="text-button"
        type="button"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
      >
        Next
      </button>
    </div>
  )
}
