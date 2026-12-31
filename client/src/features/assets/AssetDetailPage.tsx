import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ActionButton } from '../../components/ActionButton'
import { LoadError } from '../../components/Feedback'
import { Pagination } from '../../components/Pagination'
import { useAction } from '../../components/use-action'
import { keepLastGood } from '../../components/use-read'
import { useCurrentUser } from '../auth/auth-api'
import { useAssetTickets } from '../tickets/ticket-api'
import { AssetForm } from './AssetForm'
import { AssetIdentityPlate } from './AssetIdentityPlate'
import { useArchiveAsset, useAsset } from './asset-api'

export function AssetDetailPage() {
  const { id = '' } = useParams()
  const { data: user } = useCurrentUser()
  const asset = keepLastGood(useAsset(id))
  const archive = useAction(useArchiveAsset())
  const [editing, setEditing] = useState(false)
  const [ticketPage, setTicketPage] = useState(1)
  const activeTickets = useAssetTickets(
    id,
    { page: ticketPage, pageSize: 25, search: '', status: '' },
    asset.status !== 'loading' && asset.status !== 'failed',
  )
  if (asset.status === 'loading')
    return (
      <section className="page">
        <p>Loading asset...</p>
      </section>
    )
  if (asset.status === 'failed')
    return (
      <section className="message-page">
        <p className="eyebrow">RECORD / UNAVAILABLE</p>
        <h1>Asset unavailable.</h1>
        <LoadError
          message="This asset is unavailable. Check the label or ask the society admin."
          read={asset}
        />
      </section>
    )
  const reportable = user?.role === 'admin' || user?.role === 'resident'
  return (
    <section className="page asset-detail">
      <p className="eyebrow">ASSET DETAIL / {asset.data.assetCode}</p>
      <AssetIdentityPlate
        asset={asset.data}
        allowQr={user?.role === 'admin'}
        titleLevel="h1"
      />
      <div className="asset-actions">
        <Link className="text-button" to="/assets">
          Back to ledger
        </Link>
        {reportable ? (
          <Link
            className="primary-button"
            to={`/tickets/new?assetId=${encodeURIComponent(asset.data.id)}`}
          >
            Report ticket
          </Link>
        ) : null}
        {user?.role === 'admin' ? (
          <>
            <button
              className="text-button"
              onClick={() => setEditing(!editing)}
            >
              {editing ? 'Cancel edit' : 'Edit asset'}
            </button>
            <ActionButton
              className="text-button destructive"
              action={archive}
              label="Archive asset"
              pendingLabel="Archiving asset…"
              onActivate={() => archive.run(asset.data.id)}
            />
            <button className="text-button" onClick={() => window.print()}>
              Print asset label
            </button>
          </>
        ) : null}
      </div>
      {editing ? (
        <AssetForm asset={asset.data} onSaved={() => setEditing(false)} />
      ) : null}
      <section className="asset-tickets ruled-panel">
        <h2>Active tickets</h2>
        {activeTickets.status === 'loading' ? (
          <p>Loading active tickets...</p>
        ) : activeTickets.status === 'failed' ? (
          <LoadError
            message="Active tickets are unavailable."
            read={activeTickets}
          />
        ) : activeTickets.data.tickets.length ? (
          <div className="ticket-events">
            {activeTickets.data.tickets.map((ticket) => (
              <Link
                className="ticket-event"
                to={`/tickets/${ticket.id}`}
                key={ticket.id}
              >
                <strong>{ticket.title}</strong>
                <span>
                  {ticket.unit.building} / {ticket.unit.floor} /{' '}
                  {ticket.unit.unitNumber}
                </span>
                <span className="ticket-status">
                  {ticket.status.replaceAll('_', ' ')}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="empty-state">No active tickets visible to you.</p>
        )}
        <Pagination
          read={activeTickets}
          page={ticketPage}
          onPage={setTicketPage}
        />
      </section>
    </section>
  )
}
