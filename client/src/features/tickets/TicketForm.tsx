import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ActionButton } from '../../components/ActionButton'
import { LoadError } from '../../components/Feedback'
import { FormField } from '../../components/FormField'
import { Lookup } from '../../components/Lookup'
import { Pagination } from '../../components/Pagination'
import { useAction } from '../../components/use-action'
import { keepLastGood, type Read } from '../../components/use-read'
import { useCurrentUser } from '../auth/auth-api'
import { useAssets, useAsset } from '../assets/asset-api'
import { useUnits, useUnit } from '../units/unit-api'
import { useCreateTicket, useMyUnit, type TicketInput } from './ticket-api'

/** The selected record leads the options, even when the search excludes it. */
function withSelected<T extends { id: string }>(
  options: T[],
  id: string | null | undefined,
  selected: Read<T>,
): T[] {
  const listed = options.find((option) => option.id === id)
  const chosen =
    listed ??
    (selected.status === 'loading' || selected.status === 'failed'
      ? undefined
      : selected.data)
  if (!chosen) return options
  return [chosen, ...options.filter((option) => option.id !== chosen.id)]
}

/** Says why a selected record is missing from its loaded options. */
function SelectionError({
  read,
  list,
  listed,
  message,
}: {
  read: Read<unknown>
  list: Read<unknown>
  listed: boolean
  message: string
}) {
  if (list.status === 'loading' || list.status === 'failed') return null
  if (read.status !== 'failed' || listed) return null
  return <LoadError message={message} read={read} />
}

export function TicketForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { data: user } = useCurrentUser()
  const resident = user?.role === 'resident'
  const assetId = searchParams.get('assetId') ?? ''
  const [values, setValues] = useState<TicketInput>({
    unitId: '',
    assetId: assetId || null,
    title: '',
    description: '',
  })
  const [unitSearch, setUnitSearch] = useState('')
  const [unitPage, setUnitPage] = useState(1)
  const [assetSearch, setAssetSearch] = useState('')
  const [assetPage, setAssetPage] = useState(1)
  const myUnit = keepLastGood(useMyUnit(resident))
  const residentUnitId =
    myUnit.status === 'loading' || myUnit.status === 'failed'
      ? undefined
      : myUnit.data.unit.id
  const units = useUnits(
    { page: unitPage, pageSize: 25, search: unitSearch },
    user?.role === 'admin',
  )
  const assets = useAssets({
    page: assetPage,
    pageSize: 25,
    search: assetSearch,
    category: '',
  })
  const selectedAsset = keepLastGood(useAsset(values.assetId ?? ''))
  const create = useAction(useCreateTicket())
  const selectedUnit = keepLastGood(
    useUnit(user?.role === 'admin' ? values.unitId : ''),
  )

  useEffect(() => {
    if (residentUnitId) {
      setValues((current) => ({ ...current, unitId: residentUnitId }))
    }
  }, [residentUnitId])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const input = { ...values }
    if (!input.assetId) delete input.assetId
    create.run(input, {
      onSuccess: (data) => navigate(`/tickets/${data.ticket.id}`),
    })
  }

  return (
    <section className="page ticket-form-page">
      <p className="eyebrow">TICKET / REPORT</p>
      <h1>Record the fault.</h1>
      <p className="lede">
        Capture the location and the work that needs a traceable response.
      </p>
      <form className="ticket-form" onSubmit={submit} noValidate>
        {resident ? (
          <div className="field">
            <span>Unit</span>
            {myUnit.status === 'loading' ? (
              <p>Loading your Unit…</p>
            ) : myUnit.status === 'failed' ? (
              <LoadError
                message="Your Unit is unavailable. Ask the Society Administrator to confirm your current Unit."
                read={myUnit}
              />
            ) : (
              <p>
                {myUnit.data.unit.building} / {myUnit.data.unit.floor} /{' '}
                {myUnit.data.unit.unitNumber}
              </p>
            )}
          </div>
        ) : (
          <>
            <label className="search-field">
              Find a unit
              <input
                name="unitSearch"
                autoComplete="off"
                value={unitSearch}
                onChange={(event) => {
                  setUnitSearch(event.target.value)
                  setUnitPage(1)
                }}
                placeholder="Example: Tower A or 401…"
              />
            </label>
            <Lookup
              read={units}
              options={(data) => data.units}
              loading="Reading active Units…"
              failed="Units are unavailable."
              empty={
                <p className="lookup-state">
                  No active Units match this search.
                </p>
              }
            >
              {(options) => (
                <>
                  <SelectionError
                    read={selectedUnit}
                    list={units}
                    message="The chosen Unit is unavailable."
                    listed={options.some(({ id }) => id === values.unitId)}
                  />
                  <FormField label="Unit" error={create.fieldError('unitId')}>
                    {(id) => (
                      <select
                        id={id}
                        name="unitId"
                        autoComplete="off"
                        value={values.unitId}
                        onChange={(event) =>
                          setValues((current) => ({
                            ...current,
                            unitId: event.target.value,
                          }))
                        }
                      >
                        <option value="">Choose a unit</option>
                        {withSelected(options, values.unitId, selectedUnit).map(
                          (unit) => (
                            <option key={unit.id} value={unit.id}>
                              {unit.building} / {unit.floor} / {unit.unitNumber}
                            </option>
                          ),
                        )}
                      </select>
                    )}
                  </FormField>
                </>
              )}
            </Lookup>
            <Pagination read={units} page={unitPage} onPage={setUnitPage} />
          </>
        )}
        <label className="search-field">
          Find an asset (optional)
          <input
            name="assetSearch"
            autoComplete="off"
            value={assetSearch}
            onChange={(event) => {
              setAssetSearch(event.target.value)
              setAssetPage(1)
            }}
            placeholder="Example: LFT-0007 or passenger lift…"
          />
        </label>
        <Lookup
          read={assets}
          options={(data) => data.assets}
          loading="Reading active Assets…"
          failed="Assets are unavailable."
          empty={
            <p className="lookup-state">No active Assets match this search.</p>
          }
        >
          {(options) => (
            <>
              <SelectionError
                read={selectedAsset}
                list={assets}
                message="The chosen Asset is unavailable."
                listed={options.some(({ id }) => id === values.assetId)}
              />
              <FormField
                label="Asset (optional)"
                error={create.fieldError('assetId')}
              >
                {(id) => (
                  <select
                    id={id}
                    name="assetId"
                    autoComplete="off"
                    value={values.assetId ?? ''}
                    onChange={(event) =>
                      setValues((current) => ({
                        ...current,
                        assetId: event.target.value || null,
                      }))
                    }
                  >
                    <option value="">No linked asset</option>
                    {withSelected(options, values.assetId, selectedAsset).map(
                      (asset) => (
                        <option key={asset.id} value={asset.id}>
                          {asset.assetCode} — {asset.name}
                        </option>
                      ),
                    )}
                  </select>
                )}
              </FormField>
            </>
          )}
        </Lookup>
        <Pagination read={assets} page={assetPage} onPage={setAssetPage} />
        <FormField label="Title" error={create.fieldError('title')}>
          {(id) => (
            <input
              id={id}
              name="title"
              autoComplete="off"
              value={values.title}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  title: event.target.value,
                }))
              }
              maxLength={120}
              placeholder="Example: Lift guide is worn…"
            />
          )}
        </FormField>
        <FormField label="Description" error={create.fieldError('description')}>
          {(id) => (
            <textarea
              id={id}
              name="description"
              autoComplete="off"
              value={values.description}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              rows={7}
              maxLength={2000}
              placeholder="Describe what is happening, where it occurs, and what needs attention…"
            />
          )}
        </FormField>
        <ActionButton
          action={create}
          label="Report ticket"
          pendingLabel="Reporting ticket…"
          disabled={!values.unitId}
        >
          <button
            className="text-button"
            type="button"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
        </ActionButton>
      </form>
    </section>
  )
}
