import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { LoadError } from '../../components/Feedback'
import { Pagination } from '../../components/Pagination'
import { useCurrentUser } from '../auth/auth-api'
import { useAssetTickets } from '../tickets/ticket-api'
import { AssetIdentityPlate } from './AssetIdentityPlate'
import { useScanAsset } from './asset-api'

export function ScanAssetPage() {
  const { qrToken = '' } = useParams()
  const scan = useScanAsset(qrToken)
  const scanned =
    scan.status === 'loading' || scan.status === 'failed'
      ? undefined
      : scan.data
  const { data: user } = useCurrentUser()
  const [revealed, setRevealed] = useState(false)
  const [ticketPage, setTicketPage] = useState(1)
  const activeTickets = useAssetTickets(
    scanned?.id ?? '',
    { page: ticketPage, pageSize: 25, search: '', status: '' },
    Boolean(scanned),
  )
  useEffect(() => {
    if (!scanned) return
    const timer = window.setTimeout(() => setRevealed(true), 250)
    return () => window.clearTimeout(timer)
  }, [scanned])
  if (scan.status === 'loading')
    return (
      <section className="page">
        <p className="eyebrow">SCAN / RESOLVING</p>
        <h1>Scan asset</h1>
        <p className="asset-code">{qrToken}</p>
        <p>Resolving asset label...</p>
      </section>
    )
  if (scan.status === 'failed')
    return (
      <section className="message-page unavailable-state">
        <p className="eyebrow">SCAN / UNAVAILABLE</p>
        <h1>Asset unavailable.</h1>
        <LoadError
          message="This asset is unavailable. Check the label or ask the society admin."
          read={scan}
        />
      </section>
    )
  const reportable = user?.role === 'admin' || user?.role === 'resident'
  return (
    <section className="page scan-page">
      <p className="eyebrow">SCAN / VERIFIED</p>
      <div
        data-testid="scan-result"
        data-revealed={revealed}
        className="scan-result"
      >
        <AssetIdentityPlate asset={scan.data} titleLevel="h1" />
      </div>
      {reportable ? (
        <Link
          className="primary-button"
          to={`/tickets/new?assetId=${encodeURIComponent(scan.data.id)}`}
        >
          Report ticket
        </Link>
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
