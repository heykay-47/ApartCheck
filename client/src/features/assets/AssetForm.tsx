import { useState } from 'react'
import type { FormEvent } from 'react'
import { ActionButton } from '../../components/ActionButton'
import { FormField } from '../../components/FormField'
import { useAction } from '../../components/use-action'
import {
  assetCategories,
  useCreateAsset,
  useUpdateAsset,
  type Asset,
  type AssetInput,
} from './asset-api'

export function AssetForm({
  asset,
  onSaved,
}: {
  asset?: Asset
  onSaved?: (asset: Asset) => void
}) {
  const create = useAction(useCreateAsset())
  const update = useAction(useUpdateAsset(asset?.id ?? ''))
  const action = asset ? update : create
  const [values, setValues] = useState<AssetInput>({
    name: asset?.name ?? '',
    category: asset?.category ?? 'lift',
    locationDescription: asset?.locationDescription ?? '',
    ...(asset?.installDate
      ? { installDate: asset.installDate.slice(0, 10) }
      : {}),
  })
  function submit(event: FormEvent) {
    event.preventDefault()
    action.run(values, { onSuccess: (result) => onSaved?.(result.asset) })
  }
  return (
    <form className="asset-form" onSubmit={submit} noValidate>
      <FormField label="Asset name" error={action.fieldError('name')}>
        {(id) => (
          <input
            id={id}
            value={values.name}
            onChange={(e) => setValues({ ...values, name: e.target.value })}
          />
        )}
      </FormField>
      <FormField label="Category" error={action.fieldError('category')}>
        {(id) => (
          <select
            id={id}
            value={values.category}
            onChange={(e) =>
              setValues({
                ...values,
                category: e.target.value as AssetInput['category'],
              })
            }
          >
            {assetCategories.map((category) => (
              <option key={category.value} value={category.value}>
                {category.label}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField
        label="Location"
        error={action.fieldError('locationDescription')}
      >
        {(id) => (
          <input
            id={id}
            value={values.locationDescription}
            onChange={(e) =>
              setValues({ ...values, locationDescription: e.target.value })
            }
          />
        )}
      </FormField>
      <FormField label="Install date" error={action.fieldError('installDate')}>
        {(id) => (
          <input
            id={id}
            type="date"
            value={values.installDate ?? ''}
            onChange={(e) => {
              const next = { ...values }
              if (e.target.value) next.installDate = e.target.value
              else delete next.installDate
              setValues(next)
            }}
          />
        )}
      </FormField>
      <ActionButton
        action={action}
        label={asset ? 'Save changes' : 'Create asset'}
        pendingLabel={asset ? 'Saving changes…' : 'Creating asset…'}
      />
    </form>
  )
}
