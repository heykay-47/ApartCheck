import { useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { FormField } from '../../components/FormField'
import { Lookup } from '../../components/Lookup'
import { useAction } from '../../components/use-action'
import { useUnits, type Unit } from '../units/unit-api'
import {
  useCreateUser,
  useUpdateUser,
  type TemporaryCredentialResponse,
  type User,
  type UserInput,
} from './user-api'

export function UserForm({
  user,
  onSuccess,
  onCancel,
}: {
  user?: User
  onSuccess?: (credential?: TemporaryCredentialResponse) => void
  onCancel?: () => void
}) {
  const [values, setValues] = useState<UserInput>({
    name: user?.name ?? '',
    email: user?.email ?? '',
    phone: user?.phone ?? '',
    role: user?.role ?? 'admin',
    ...(user?.unitId ? { unitId: user.unitId } : {}),
  })
  const create = useAction(useCreateUser())
  const updateUser = useAction(useUpdateUser())
  const units = useUnits({ page: 1, pageSize: 100, search: '' })
  const action = user ? updateUser : create
  const resident = values.role === 'resident'

  function update<K extends keyof UserInput>(key: K, value: UserInput[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...values }
    if (input.role !== 'resident') delete input.unitId
    if (user) {
      updateUser.run({ id: user.id, input }, { onSuccess: () => onSuccess?.() })
    } else {
      create.run(input, {
        onSuccess: (response) => {
          onSuccess?.(response)
          create.clear()
        },
      })
    }
  }

  return (
    <form className="user-form" onSubmit={submit} noValidate>
      <FormField label="Name" error={action.fieldError('name')}>
        {(id) => (
          <input
            id={id}
            value={values.name}
            onChange={(e) => update('name', e.target.value)}
          />
        )}
      </FormField>
      <FormField label="Email" error={action.fieldError('email')}>
        {(id) => (
          <input
            id={id}
            type="email"
            value={values.email}
            onChange={(e) => update('email', e.target.value)}
          />
        )}
      </FormField>
      <FormField label="Phone" error={action.fieldError('phone')}>
        {(id) => (
          <input
            id={id}
            value={values.phone}
            onChange={(e) => update('phone', e.target.value)}
          />
        )}
      </FormField>
      <FormField label="Role" error={action.fieldError('role')}>
        {(id) => (
          <select
            id={id}
            value={values.role}
            onChange={(e) =>
              update('role', e.target.value as UserInput['role'])
            }
          >
            <option value="resident">Resident</option>
            <option value="technician">Technician</option>
            <option value="admin">Admin</option>
          </select>
        )}
      </FormField>
      {resident ? (
        <Lookup
          read={units}
          options={(data) => data.units}
          loading="Reading active Units…"
          failed="Units are unavailable."
          empty={
            <p className="lookup-state">
              No active Units yet. Create a Unit before adding a Resident.
            </p>
          }
        >
          {(options) => (
            <FormField label="Unit" error={action.fieldError('unitId')}>
              {(id) => (
                <select
                  id={id}
                  value={values.unitId ?? ''}
                  onChange={(e) => update('unitId', e.target.value)}
                >
                  <option value="">Select active unit</option>
                  {options.map((unit) => {
                    const archivedAt = (
                      unit as Unit & { archivedAt?: string | null }
                    ).archivedAt
                    return (
                      <option
                        key={unit.id}
                        value={unit.id}
                        disabled={Boolean(archivedAt)}
                      >
                        {unit.building} / {unit.floor} / {unit.unitNumber}
                        {archivedAt ? ' (archived)' : ''}
                      </option>
                    )
                  })}
                </select>
              )}
            </FormField>
          )}
        </Lookup>
      ) : null}
      <ActionButton
        action={action}
        label={user ? 'Save account' : 'Create account'}
        pendingLabel={user ? 'Saving account…' : 'Creating account…'}
      >
        {onCancel ? (
          <button className="text-button" type="button" onClick={onCancel}>
            Cancel
          </button>
        ) : null}
      </ActionButton>
    </form>
  )
}
