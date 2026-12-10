import { useQueries } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { api } from '../../app/api'
import { LoadError } from '../../components/Feedback'

type CountResponse = {
  pagination: { page: number; pageSize: number; total: number; pages: number }
}
export function AdminDashboard() {
  const results = useQueries({
    queries: ['units', 'users', 'assets'].map((resource) => ({
      queryKey: ['setup-count', resource],
      queryFn: () => api<CountResponse>(`/api/${resource}?pageSize=1`),
    })),
  })
  const labels = [
    ['units', 'Units', 'Add first unit', '/admin/units'],
    ['users', 'Users', 'Invite first user', '/admin/users'],
    ['assets', 'Assets', 'Register first asset', '/assets'],
  ] as const
  const failed = results.filter((result) => result.isError)
  return (
    <section className="page">
      <p className="eyebrow">01 / ADMIN DESK</p>
      <h1>Make setup visible.</h1>
      <p className="lede">
        Three records turn an empty society into a working maintenance desk.
      </p>
      {failed.length ? (
        <LoadError
          message="Setup counts are unavailable."
          retrying={failed.some((result) => result.isFetching)}
          onRetry={() => failed.forEach((result) => void result.refetch())}
        />
      ) : null}
      <div className="setup-checklist">
        {labels.map(([resource, title, action, href], index) => {
          const result = results[index]
          const total = result?.data?.pagination.total
          const [summary, next] = !result?.data
            ? [title, result?.isError ? 'Open' : 'Checking…']
            : total
              ? [`${total} ${resource}`, 'Recorded']
              : [action, 'Start here']
          return (
            <Link className="setup-row" to={href} key={resource}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <strong>{summary}</strong>
              <span>{next} →</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
