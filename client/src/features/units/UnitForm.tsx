import { useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { Feedback } from '../../components/Feedback'
import { FormField } from '../../components/FormField'
import { useAction } from '../../components/use-action'
import { useCreateUnit } from './unit-api'

export function UnitForm() {
  const create = useAction(useCreateUnit())
  const [values, setValues] = useState({
    building: '',
    floor: '',
    unitNumber: '',
  })
  const [created, setCreated] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    create.run(values, { onSuccess: () => setCreated(true) })
  }

  return (
    <form className="unit-form" onSubmit={submit} noValidate>
      <FormField label="Building" error={create.fieldError('building')}>
        {(id) => (
          <input
            id={id}
            value={values.building}
            onChange={(e) => setValues({ ...values, building: e.target.value })}
          />
        )}
      </FormField>
      <FormField label="Floor" error={create.fieldError('floor')}>
        {(id) => (
          <input
            id={id}
            value={values.floor}
            onChange={(e) => setValues({ ...values, floor: e.target.value })}
          />
        )}
      </FormField>
      <FormField label="Unit number" error={create.fieldError('unitNumber')}>
        {(id) => (
          <input
            id={id}
            value={values.unitNumber}
            onChange={(e) =>
              setValues({ ...values, unitNumber: e.target.value })
            }
          />
        )}
      </FormField>
      {created ? (
        <div className="unit-created">
          <Feedback
            message="Unit created. Create another unit?"
            tone="success"
          />
          <button
            type="button"
            className="primary-button"
            onClick={() => {
              setValues({ building: '', floor: '', unitNumber: '' })
              setCreated(false)
            }}
          >
            Create another unit
          </button>
        </div>
      ) : (
        <ActionButton
          action={create}
          label="Create unit"
          pendingLabel="Creating unit…"
        />
      )}
    </form>
  )
}
