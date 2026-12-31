import { useDeferredValue, useRef, useState } from 'react'
import { ApiError } from '../../app/api'
import { ActionButton, ActionFailure } from '../../components/ActionButton'
import { LoadError } from '../../components/Feedback'
import { Modal } from '../../components/Modal'
import { useAction } from '../../components/use-action'
import { TemporaryPasswordDialog } from './TemporaryPasswordDialog'
import { UserForm } from './UserForm'
import {
  useResetUserPassword,
  useSetUserStatus,
  useUsers,
  type TemporaryCredentialResponse,
  type User,
} from './user-api'

const noUsers: User[] = []

export function UsersPage() {
  const [search, setSearch] = useState('')
  const [role, setRole] = useState<'' | User['role']>('')
  const [active, setActive] = useState<'all' | 'true' | 'false'>('all')
  const [page, setPage] = useState(1)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<User | null>(null)
  const [credential, setCredential] =
    useState<TemporaryCredentialResponse | null>(null)
  const [lastAdmin, setLastAdmin] = useState<{
    id: string
    readAt: number
  } | null>(null)
  const registerHeadingRef = useRef<HTMLHeadingElement>(null)
  const resetOpenerRef = useRef<HTMLElement>(null)
  const deferredSearch = useDeferredValue(search)
  const users = useUsers({
    page,
    pageSize: 25,
    search: deferredSearch,
    role,
    active,
  })
  const reset = useAction(useResetUserPassword())
  const status = useAction(useSetUserStatus())
  const [lastLoaded, setLastLoaded] = useState(noUsers)
  const settled = users.isError ? noUsers : (users.data?.users ?? noUsers)
  if (!users.isLoading && lastLoaded !== settled) setLastLoaded(settled)
  const isUnlisted = (user: User) =>
    !lastLoaded.some(({ id }) => id === user.id)

  function showCredential(response: TemporaryCredentialResponse) {
    setCredential(response)
    reset.clear()
  }

  function issuePassword(user: User) {
    resetOpenerRef.current = document.activeElement as HTMLElement
    reset.run(user, { onSuccess: showCredential })
  }

  function setUserStatus(user: User) {
    status.run(
      { user, active: !user.active },
      {
        onError: (error) => {
          if (error instanceof ApiError && error.code === 'LAST_ACTIVE_ADMIN') {
            setLastAdmin({ id: user.id, readAt: users.dataUpdatedAt })
          }
        },
      },
    )
  }

  return (
    <section className="page users-page">
      <p className="eyebrow">03 / ACCESS REGISTER</p>
      <h1>User management</h1>
      <p className="lede">
        Manage society accounts, role boundaries, and the one-time handoff that
        gets each person inside.
      </p>
      <div className="section-heading users-heading">
        <h2 ref={registerHeadingRef} tabIndex={-1}>
          User register
        </h2>
        <button className="primary-button" onClick={() => setShowForm(true)}>
          Create account
        </button>
      </div>
      <div className="user-filters">
        <label>
          Search users
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
            placeholder="Name, email, or phone"
          />
        </label>
        <label>
          Role
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as typeof role)
              setPage(1)
            }}
          >
            <option value="">All roles</option>
            <option value="resident">Residents</option>
            <option value="technician">Technicians</option>
            <option value="admin">Admins</option>
          </select>
        </label>
        <label>
          Status
          <select
            value={active}
            onChange={(e) => {
              setActive(e.target.value as typeof active)
              setPage(1)
            }}
          >
            <option value="all">All statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
        </label>
      </div>
      {reset.input && isUnlisted(reset.input) ? (
        <ActionFailure
          action={reset}
          what={`The request for a new temporary password for ${reset.input.name} failed.`}
        />
      ) : null}
      {status.input && isUnlisted(status.input.user) ? (
        <ActionFailure
          action={status}
          what={`The request to ${status.input.active ? 're-enable' : 'disable'} ${status.input.user.name}'s account failed.`}
        />
      ) : null}
      {users.isLoading ? (
        <p>Loading users...</p>
      ) : users.isError ? (
        <LoadError
          message="Users are unavailable."
          retrying={users.isFetching}
          onRetry={() => void users.refetch()}
        />
      ) : users.data?.users.length ? (
        <div className="user-ledger">
          {users.data.users.map((user) => (
            <div className="user-row" key={user.id}>
              <div>
                <span>Name</span>
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </div>
              <div>
                <span>Role</span>
                <strong>{user.role}</strong>
              </div>
              <div>
                <span>Status</span>
                <strong>{user.active ? 'Active' : 'Inactive'}</strong>
              </div>
              <div className="user-actions">
                <button
                  className="text-button"
                  onClick={() => {
                    setEditing(user)
                    setShowForm(true)
                  }}
                >
                  Edit account
                </button>
                <ActionButton
                  className="text-button"
                  action={reset}
                  ownsOutcome={reset.input?.id === user.id}
                  label="Issue new temporary password"
                  accessibleLabel={`Issue new temporary password for ${user.name}`}
                  pendingLabel="Issuing temporary password…"
                  onActivate={() => issuePassword(user)}
                />
                <ActionButton
                  className="text-button"
                  action={status}
                  ownsOutcome={status.input?.user.id === user.id}
                  label={user.active ? 'Disable account' : 'Re-enable account'}
                  pendingLabel={
                    status.input?.active
                      ? 'Re-enabling account…'
                      : 'Disabling account…'
                  }
                  disabled={
                    lastAdmin?.id === user.id &&
                    lastAdmin.readAt === users.dataUpdatedAt
                  }
                  onActivate={() => setUserStatus(user)}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty-state">
          No user accounts yet. Create the first account for this society.
        </p>
      )}
      {users.data && users.data.pagination.pages > 1 ? (
        <div className="pagination">
          <button
            className="text-button"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          <span>
            Page {page} of {users.data.pagination.pages}
          </span>
          <button
            className="text-button"
            disabled={page === users.data.pagination.pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      ) : null}
      {showForm ? (
        <Modal
          className="credential-dialog"
          labelledBy="account-heading"
          onClose={() => {
            setShowForm(false)
            setEditing(null)
          }}
          fallbackFocusRef={registerHeadingRef}
        >
          <p className="eyebrow">
            {editing ? 'ACCOUNT RECORD' : 'NEW ACCOUNT'}
          </p>
          <h2 id="account-heading">
            {editing ? 'Edit account' : 'Create account'}
          </h2>
          <UserForm
            {...(editing ? { user: editing } : {})}
            onSuccess={(response) => {
              setShowForm(false)
              setEditing(null)
              if (response) setCredential(response)
            }}
            onCancel={() => {
              setShowForm(false)
              setEditing(null)
            }}
          />
        </Modal>
      ) : null}
      {credential ? (
        <TemporaryPasswordDialog
          credential={credential}
          onClose={() => setCredential(null)}
          openerRef={resetOpenerRef}
          fallbackFocusRef={registerHeadingRef}
        />
      ) : null}
    </section>
  )
}
