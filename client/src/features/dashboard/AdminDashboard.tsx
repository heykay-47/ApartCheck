import type { Pagination } from '@apartcheck/contracts'
import { Link } from 'react-router-dom'
import { api } from '../../app/api'
import { LoadError } from '../../components/Feedback'
import { keepLastGood, useRead } from '../../components/use-read'

type CountResponse = { pagination: Pagination }

function useSetupCount(resource: 'units' | 'users' | 'assets') {
  return useRead({
    queryKey: ['setup-count', resource],
    queryFn: () => api<CountResponse>(`/api/${resource}?pageSize=1`),
  })
}

export function AdminDashboard() {
  const units = useSetupCount('units')
  const users = useSetupCount('users')
  const assets = useSetupCount('assets')
  const rows = [
    [units, 'units', 'Units', 'Add first unit', '/admin/units'],
    [users, 'users', 'Users', 'Invite first user', '/admin/users'],
    [assets, 'assets', 'Assets', 'Register first asset', '/assets'],
  ] as const
  const failed = [units, users, assets].filter(
    (count) => count.status === 'failed',
  )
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
          read={{
            retrying: failed.some((count) => count.retrying),
            retry: () => failed.forEach((count) => count.retry()),
          }}
        />
      ) : null}
      <div className="setup-checklist">
        {rows.map(([read, resource, title, action, href], index) => {
          const count = keepLastGood(read)
          const [summary, next] =
            count.status === 'loading'
              ? [title, 'Checking…']
              : count.status === 'failed'
                ? [title, 'Open']
                : count.data.pagination.total
                  ? [`${count.data.pagination.total} ${resource}`, 'Recorded']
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
