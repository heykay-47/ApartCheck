import { useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { LoadError } from '../../components/Feedback'
import { FormField } from '../../components/FormField'
import { useAction } from '../../components/use-action'
import { keepLastGood } from '../../components/use-read'
import { useSociety, useUpdateSociety } from './society-api'

export function SocietySettingsPage() {
  const society = keepLastGood(useSociety())
  const update = useAction(useUpdateSociety())
  const [values, setValues] = useState({ name: '', address: '' })
  const [loaded, setLoaded] = useState(false)
  if (!loaded && society.status !== 'loading' && society.status !== 'failed') {
    setValues({ name: society.data.name, address: society.data.address })
    setLoaded(true)
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    update.run(values)
  }
  return (
    <section className="page">
      <p className="eyebrow">03 / SOCIETY IDENTITY</p>
      <h1>Keep society details current.</h1>
      <p className="lede">
        This identity appears wherever residents and operators need confidence
        in the record.
      </p>
      {society.status === 'loading' ? (
        <p role="status">Loading society details…</p>
      ) : society.status === 'failed' ? (
        <LoadError message="Society details are unavailable." read={society} />
      ) : (
        <form className="ruled-panel" onSubmit={submit}>
          <FormField label="Society name" error={update.fieldError('name')}>
            {(id) => (
              <input
                id={id}
                value={values.name}
                onChange={(e) => setValues({ ...values, name: e.target.value })}
              />
            )}
          </FormField>
          <FormField label="Address" error={update.fieldError('address')}>
            {(id) => (
              <textarea
                id={id}
                value={values.address}
                onChange={(e) =>
                  setValues({ ...values, address: e.target.value })
                }
              />
            )}
          </FormField>
          <ActionButton
            action={update}
            label="Save changes"
            pendingLabel="Saving changes…"
          />
        </form>
      )}
    </section>
  )
}
