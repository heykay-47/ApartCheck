import { useDeferredValue, useRef, useState } from 'react'
import { ApiError } from '../../app/api'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { LoadError } from '../../components/Feedback'
import { useAction } from '../../components/use-action'
import { UnitForm } from './UnitForm'
import { useArchiveUnit, useUnits, type Unit } from './unit-api'

export function UnitsPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [archive, setArchive] = useState<Unit | null>(null)
  const ledgerHeadingRef = useRef<HTMLHeadingElement>(null)
  const deferredSearch = useDeferredValue(search)
  const units = useUnits({ page, pageSize: 25, search: deferredSearch })
  const archiveUnit = useAction(useArchiveUnit())

  function updateSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function confirmArchive(unit: Unit) {
    archiveUnit.run(unit.id, {
      onSuccess: () => {
        setArchive((current) => (current?.id === unit.id ? null : current))
        requestAnimationFrame(() => ledgerHeadingRef.current?.focus())
      },
    })
  }

  return (
    <section className="page units-page">
      <p className="eyebrow">02 / SOCIETY RECORD</p>
      <h1>Units, clearly accounted for.</h1>
      <p className="lede">
        Create the addresses that make resident accounts and maintenance records
        findable.
      </p>
      <div className="unit-layout">
        <div>
          <div className="section-heading">
            <h2 ref={ledgerHeadingRef} tabIndex={-1}>
              Unit ledger
            </h2>
            <span className="record-count">
              {units.data?.pagination.total ?? 0} records
            </span>
          </div>
          <label className="search-field">
            Search units
            <input
              value={search}
              onChange={(e) => updateSearch(e.target.value)}
              placeholder="Building, floor, or unit number"
            />
          </label>
          {units.isLoading ? (
            <p>Loading units...</p>
          ) : units.isError ? (
            <LoadError
              message="Units are unavailable."
              retrying={units.isFetching}
              onRetry={() => void units.refetch()}
            />
          ) : units.data?.units.length ? (
            <div className="unit-ledger">
              {units.data.units.map((unit) => (
                <div className="unit-row" key={unit.id}>
                  <div>
                    <span>Unit number</span>
                    <strong>{unit.unitNumber}</strong>
                  </div>
                  <div>
                    <span>Building</span>
                    <strong>{unit.building}</strong>
                  </div>
                  <div>
                    <span>Floor</span>
                    <strong>{unit.floor}</strong>
                  </div>
                  <button
                    className="text-button archive-button"
                    aria-label={`Archive unit ${unit.unitNumber}`}
                    onClick={() => setArchive(unit)}
                  >
                    Archive
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-state">
              No units yet. Create the first unit before adding resident
              accounts.
            </p>
          )}
          {units.data && units.data.pagination.pages > 1 ? (
            <div className="pagination">
              <button
                className="text-button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span>
                Page {page} of {units.data.pagination.pages}
              </span>
              <button
                className="text-button"
                disabled={page === units.data.pagination.pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          ) : null}
        </div>
        <aside className="ruled-panel">
          <p className="eyebrow">NEW ADDRESS</p>
          <h2>Create unit</h2>
          <UnitForm />
        </aside>
      </div>
      {archive ? (
        <ConfirmDialog
          className="confirm-panel"
          title={`Archive unit ${archive.unitNumber}?`}
          message="This removes it from active records. Resident accounts must be moved or deactivated first."
          action={archiveUnit}
          ownsOutcome={archiveUnit.input === archive.id}
          confirmLabel="Archive unit"
          pendingLabel="Archiving unit…"
          describeError={(error) =>
            error instanceof ApiError &&
            error.code === 'UNIT_HAS_ACTIVE_RESIDENTS'
              ? 'Move or deactivate active residents before archiving this unit.'
              : undefined
          }
          onConfirm={() => confirmArchive(archive)}
          onClose={() => setArchive(null)}
          fallbackFocusRef={ledgerHeadingRef}
        />
      ) : null}
    </section>
  )
}
