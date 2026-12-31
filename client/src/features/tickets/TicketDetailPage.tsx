import { useRef, useState, type FormEvent, type RefObject } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ActionButton } from '../../components/ActionButton'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { Feedback, LoadError } from '../../components/Feedback'
import { FormField } from '../../components/FormField'
import { Lookup } from '../../components/Lookup'
import { Modal } from '../../components/Modal'
import { useAction, type Action } from '../../components/use-action'
import { useCurrentUser } from '../auth/auth-api'
import { CompletionSubmissionDialog } from './CompletionSubmissionDialog'
import { TicketEvidenceSection } from './TicketEvidenceSection'
import {
  useArchiveTicket,
  useAssignTicket,
  useCancelTicket,
  useEligibleTechnicians,
  useReopenTicket,
  useReturnTicket,
  useStartTicketWork,
  useSubmitTicket,
  useTicket,
  useVerifyTicket,
  type Ticket,
  type TicketEvent,
} from './ticket-api'
import { formatTicketDate, statusLabel } from './ticket-format'

function eventText(event: TicketEvent) {
  const labels: Record<string, string> = {
    created: 'reported this ticket',
    assigned: 'assigned the ticket',
    reassigned: 'reassigned the ticket',
    work_started: 'started work',
    submitted_for_verification: 'submitted work for verification',
    returned: 'returned the work for rework',
    verified: 'verified the completed work',
    photo_requirement_changed: 'changed the photo requirement',
    reopened: 'reopened the ticket',
    cancelled: 'cancelled the ticket',
    archived: 'archived the ticket',
  }
  return labels[event.type] ?? event.type
}

function photoCountLabel(count: number) {
  return count === 0 ? 'no photos' : `${count} photo${count === 1 ? '' : 's'}`
}

type TicketDialog =
  | 'assign'
  | 'submit'
  | 'return'
  | 'reopen'
  | 'cancel'
  | 'start'
  | 'verify'
  | 'archive'

export function TicketDetailPage() {
  const { id = '' } = useParams()
  const { data: user } = useCurrentUser()
  const ticket = useTicket(id)
  const statusHeadingRef = useRef<HTMLHeadingElement>(null)
  const archive = useAction(useArchiveTicket())
  const start = useAction(useStartTicketWork(id))
  const verify = useAction(useVerifyTicket(id))
  const submit = useAction(useSubmitTicket(id))
  const returnWork = useAction(useReturnTicket(id))
  const reopen = useAction(useReopenTicket(id))
  const cancel = useAction(useCancelTicket(id))
  const [dialog, setDialog] = useState<TicketDialog | null>(null)
  if (ticket.status === 'loading')
    return (
      <section className="page">
        <p>Loading Ticket…</p>
      </section>
    )
  if (ticket.status === 'failed')
    return (
      <section className="message-page">
        <p className="eyebrow">TICKET / UNAVAILABLE</p>
        <h1>Ticket unavailable.</h1>
        <LoadError
          message="This ticket is unavailable. Check the record or ask the society admin."
          read={ticket}
        />
      </section>
    )
  const item = ticket.data
  const admin = user?.role === 'admin'
  const technician =
    user?.role === 'technician' && item.assignee?.id === user.id
  const active = [
    'open',
    'assigned',
    'in_progress',
    'awaiting_verification',
  ].includes(item.status)
  const repairRequired =
    item.status === 'completed' &&
    (!item.assignee ||
      item.assignee.active === false ||
      item.assignee.role !== 'technician')
  const canReopen =
    item.status === 'completed' &&
    !repairRequired &&
    item.unit.active &&
    (!item.asset || item.asset.active)
  const linkedUnavailable =
    item.status === 'completed' &&
    (!item.unit.active || Boolean(item.asset && !item.asset.active))
  const close = (closing: TicketDialog) => () =>
    setDialog((current) => (current === closing ? null : current))
  return (
    <section className="page ticket-detail-page">
      <p className="eyebrow">TICKET DETAIL / {item.id}</p>
      <div className="ticket-detail-heading">
        <div>
          <h1>{item.title}</h1>
          <p className="lede">{item.description}</p>
        </div>
        <Link className="text-button" to="/tickets">
          Back to tickets
        </Link>
      </div>
      <h2
        ref={statusHeadingRef}
        tabIndex={-1}
        className="ticket-status-heading"
        aria-live="polite"
      >
        Status:{' '}
        <span className="ticket-status">{statusLabel(item.status)}</span>
      </h2>
      <div className="ticket-definition ruled-panel">
        <dl>
          <div>
            <dt>Unit</dt>
            <dd>
              {item.unit.building} / {item.unit.floor} / {item.unit.unitNumber}
              {!item.unit.active ? ' (inactive)' : ''}
            </dd>
          </div>
          <div>
            <dt>Asset</dt>
            <dd>
              {item.asset ? (
                <>
                  <Link to={`/assets/${item.asset.id}`}>
                    {item.asset.assetCode} — {item.asset.name}
                  </Link>
                  {!item.asset.active ? ' (inactive)' : ''}
                </>
              ) : (
                'No linked Asset'
              )}
            </dd>
          </div>
          <div>
            <dt>Reporter</dt>
            <dd>{item.reporter.name}</dd>
          </div>
          <div>
            <dt>Assignee</dt>
            <dd>
              {item.assignee
                ? `${item.assignee.name}${item.assignee.active === false ? ' (inactive)' : ''}`
                : 'Unassigned'}
            </dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>
              <time dateTime={item.createdAt}>
                {formatTicketDate(item.createdAt)}
              </time>
            </dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>
              <time dateTime={item.updatedAt}>
                {formatTicketDate(item.updatedAt)}
              </time>
            </dd>
          </div>
        </dl>
      </div>
      <div className="ticket-actions" role="group" aria-label="Ticket actions">
        {admin &&
        (['open', 'assigned', 'in_progress'].includes(item.status) ||
          repairRequired) ? (
          <button
            className="primary-button"
            onClick={() => setDialog('assign')}
          >
            {repairRequired
              ? 'Repair assignment'
              : item.assignee
                ? 'Reassign technician'
                : 'Assign technician'}
          </button>
        ) : null}
        {admin && item.status === 'awaiting_verification' ? (
          <>
            <button
              className="primary-button"
              onClick={() => setDialog('verify')}
            >
              Verify work
            </button>
            <button className="text-button" onClick={() => setDialog('return')}>
              Return for rework
            </button>
          </>
        ) : null}
        {admin && item.status === 'completed' ? (
          <button
            className="text-button"
            disabled={!canReopen}
            title={
              linkedUnavailable
                ? 'Reopening requires all linked records to be active.'
                : undefined
            }
            onClick={() => setDialog('reopen')}
          >
            Reopen
          </button>
        ) : null}
        {admin && active ? (
          <button
            className="text-button destructive"
            onClick={() => setDialog('cancel')}
          >
            Cancel ticket
          </button>
        ) : null}
        {admin && ['completed', 'cancelled'].includes(item.status) ? (
          <button
            className="text-button destructive"
            onClick={() => setDialog('archive')}
          >
            Archive ticket
          </button>
        ) : null}
        {technician && item.status === 'assigned' ? (
          <button className="primary-button" onClick={() => setDialog('start')}>
            Start work
          </button>
        ) : null}
        {technician && item.status === 'in_progress' ? (
          <button
            className="primary-button"
            onClick={() => setDialog('submit')}
          >
            Submit completion
          </button>
        ) : null}
      </div>
      {linkedUnavailable ? (
        <Feedback message="Reopening requires all linked records to be active." />
      ) : null}
      <TicketEvidenceSection
        ticket={item}
        role={user?.role}
        isAssignedTechnician={technician}
      />
      <section className="ticket-history ruled-panel">
        <h2>Immutable history</h2>
        <div className="ticket-events">
          {item.events.map((event) => (
            <article className="ticket-event" key={event.id}>
              <div>
                <strong>{event.actor.name}</strong> {eventText(event)}
              </div>
              <p>
                {event.fromStatus ? `${statusLabel(event.fromStatus)} → ` : ''}
                {statusLabel(event.toStatus)}
                {event.assignee ? ` · ${event.assignee.name}` : ''}
              </p>
              {event.previousRequiredPhotoCount !== null &&
              event.requiredPhotoCount !== null ? (
                <p className="ticket-event-detail">
                  Photo requirement:{' '}
                  {photoCountLabel(event.previousRequiredPhotoCount)} →{' '}
                  {photoCountLabel(event.requiredPhotoCount)}.
                </p>
              ) : null}
              {event.note ? <blockquote>{event.note}</blockquote> : null}
              <time dateTime={event.createdAt}>
                {formatTicketDate(event.createdAt)}
              </time>
            </article>
          ))}
        </div>
      </section>
      {dialog === 'assign' ? (
        <AssignmentDialog
          ticket={item}
          onClose={close('assign')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'submit' ? (
        <CompletionSubmissionDialog
          ticket={item}
          action={submit}
          onClose={close('submit')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'return' ? (
        <TextActionDialog
          title="Return for rework"
          label="Reason"
          action={returnWork}
          buildInput={(value) => ({ reason: value })}
          onClose={close('return')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'reopen' ? (
        <TextActionDialog
          title="Reopen ticket"
          label="Reason"
          action={reopen}
          buildInput={(value) => ({ reason: value })}
          onClose={close('reopen')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'cancel' ? (
        <TextActionDialog
          title="Cancel ticket"
          label="Reason"
          action={cancel}
          buildInput={(value) => ({ reason: value })}
          onClose={close('cancel')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'start' ? (
        <ConfirmDialog
          title="Start work?"
          message="This records that the assigned Technician has started work."
          action={start}
          onConfirm={() => start.run(undefined, { onSuccess: close('start') })}
          onClose={close('start')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'verify' ? (
        <ConfirmDialog
          title="Verify completed work?"
          message="This closes the ticket as completed."
          action={verify}
          onConfirm={() =>
            verify.run(undefined, { onSuccess: close('verify') })
          }
          onClose={close('verify')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
      {dialog === 'archive' ? (
        <ConfirmDialog
          title="Archive this ticket?"
          message="Archived tickets leave active ledgers but retain their immutable history."
          action={archive}
          onConfirm={() =>
            archive.run(item.id, { onSuccess: close('archive') })
          }
          onClose={close('archive')}
          fallbackFocusRef={statusHeadingRef}
        />
      ) : null}
    </section>
  )
}

function AssignmentDialog({
  ticket,
  onClose,
  fallbackFocusRef,
}: {
  ticket: Ticket
  onClose: () => void
  fallbackFocusRef: RefObject<HTMLElement | null>
}) {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState(ticket.assignee?.id ?? '')
  const [requiredPhotoCount, setRequiredPhotoCount] = useState(
    ticket.requiredPhotoCount,
  )
  const technicians = useEligibleTechnicians({ page, pageSize: 25, search })
  const assign = useAction(useAssignTicket(ticket.id))
  return (
    <Modal
      labelledBy="assignment-title"
      className="credential-dialog"
      onClose={onClose}
      fallbackFocusRef={fallbackFocusRef}
    >
      <h2 id="assignment-title">Choose technician</h2>
      <label className="search-field">
        Search active technicians
        <input
          name="technicianSearch"
          autoComplete="off"
          placeholder="Example: R. Shah or technician@example.com…"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
        />
      </label>
      <Lookup
        read={technicians}
        options={(data) => data.technicians}
        loading="Reading active Technicians…"
        failed="Technicians are unavailable."
        empty={<Feedback message="No active Technicians are available." />}
      >
        {(options) => {
          const selectedTech = options.find((tech) => tech.id === selected)
          return (
            <FormField
              label="Technician"
              error={assign.fieldError('technicianId')}
            >
              {(id) => (
                <select
                  id={id}
                  value={selected}
                  onChange={(event) => setSelected(event.target.value)}
                >
                  <option value="">Choose a technician</option>
                  {selectedTech ? (
                    <option value={selectedTech.id}>
                      {selectedTech.name} — {selectedTech.email}
                    </option>
                  ) : null}
                  {options.map((tech) => (
                    <option key={tech.id} value={tech.id}>
                      {tech.name} — {tech.email}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
          )
        }}
      </Lookup>
      <FormField
        label="Required photos"
        error={assign.fieldError('requiredPhotoCount')}
      >
        {(id) => (
          <select
            id={id}
            value={requiredPhotoCount}
            onChange={(event) =>
              setRequiredPhotoCount(Number(event.target.value))
            }
          >
            {[0, 1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>
                {value === 0
                  ? 'No photo required'
                  : `${value} photo${value === 1 ? '' : 's'}`}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <ActionButton
        action={assign}
        label="Save assignment"
        pendingLabel="Saving assignment…"
        disabled={!selected}
        onActivate={() =>
          assign.run(
            { technicianId: selected, requiredPhotoCount },
            { onSuccess: onClose },
          )
        }
      >
        <button className="text-button" type="button" onClick={onClose}>
          Cancel
        </button>
      </ActionButton>
    </Modal>
  )
}

type TextActionInput = { reason: string }
function TextActionDialog<TInput extends TextActionInput>({
  title,
  label,
  action,
  buildInput,
  onClose,
  fallbackFocusRef,
}: {
  title: string
  label: string
  action: Action<TInput>
  buildInput: (value: string) => TInput
  onClose: () => void
  fallbackFocusRef: RefObject<HTMLElement | null>
}) {
  const [value, setValue] = useState('')
  function dismiss() {
    action.clear()
    setValue('')
    onClose()
  }
  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    action.run(buildInput(value), {
      onSuccess: () => {
        action.clear()
        onClose()
      },
    })
  }
  return (
    <Modal
      labelledBy="text-action-title"
      className="credential-dialog"
      onClose={dismiss}
      fallbackFocusRef={fallbackFocusRef}
    >
      <form onSubmit={submitForm} noValidate>
        <h2 id="text-action-title">{title}</h2>
        <FormField label={label} error={action.fieldError('reason')}>
          {(id) => (
            <textarea
              id={id}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              rows={7}
            />
          )}
        </FormField>
        <ActionButton action={action} label="Confirm" pendingLabel="Saving…">
          <button className="text-button" type="button" onClick={dismiss}>
            Cancel
          </button>
        </ActionButton>
      </form>
    </Modal>
  )
}
