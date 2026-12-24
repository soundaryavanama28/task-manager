import { useEffect, useState } from 'react'
import { getActivity } from '../api'
import { COLUMNS, formatShortDate, formatTimeAgo } from '../utils'
import Avatar from './Avatar'

const TYPE_NAMES = { task: 'Task', bug: 'Bug', subtask: 'Subtask' }

// "in_progress" -> a small coloured "In Progress" pill
function StatusPill({ status }) {
  const column = COLUMNS.find((c) => c.status === status)
  return <span className={`history-status status-${status}`}>{column ? column.label : status}</span>
}

// "2026-12-28" -> "28 Dec" (or "no date")
function DateText({ date }) {
  return <strong>{date ? formatShortDate(date) : 'no date'}</strong>
}

// Turn one history entry into a readable sentence (without the person's name)
function describe(entry, itemName) {
  const d = entry.details

  switch (entry.action) {
    case 'created':
      return <>created this {(TYPE_NAMES[d.type] ?? 'task').toLowerCase()}</>
    case 'status':
      return (
        <>
          changed the status <StatusPill status={d.from} /> → <StatusPill status={d.to} />
        </>
      )
    case 'title':
      return (
        <>
          renamed the {itemName} from <strong>“{d.from}”</strong> to <strong>“{d.to}”</strong>
        </>
      )
    case 'description':
      return <>updated the description</>
    case 'type':
      return (
        <>
          changed the type from <strong>{TYPE_NAMES[d.from]}</strong> to{' '}
          <strong>{TYPE_NAMES[d.to]}</strong>
        </>
      )
    case 'due_date':
      if (!d.from) return <>set the due date to <DateText date={d.to} /></>
      if (!d.to) return <>removed the due date</>
      return (
        <>
          changed the due date from <DateText date={d.from} /> to <DateText date={d.to} />
        </>
      )
    case 'assignee':
      if (!d.from) return <>assigned it to <strong>{d.to}</strong></>
      if (!d.to) return <>removed the assignee <strong>{d.from}</strong></>
      return (
        <>
          changed the assignee from <strong>{d.from}</strong> to <strong>{d.to}</strong>
        </>
      )
    case 'labels':
      return (
        <>
          {d.added.length > 0 && (
            <>
              added label{d.added.length > 1 ? 's' : ''} <strong>{d.added.join(', ')}</strong>
            </>
          )}
          {d.added.length > 0 && d.removed.length > 0 && ' and '}
          {d.removed.length > 0 && (
            <>
              removed label{d.removed.length > 1 ? 's' : ''}{' '}
              <strong>{d.removed.join(', ')}</strong>
            </>
          )}
        </>
      )
    case 'child_added':
      return (
        <>
          added {d.type === 'bug' ? 'bug' : 'subtask'} <strong>{d.key}</strong> “{d.title}”
        </>
      )
    case 'child_removed':
      return (
        <>
          deleted {d.type === 'bug' ? 'bug' : 'subtask'} <strong>{d.key}</strong> “{d.title}”
        </>
      )
    case 'file_added':
      return <>attached <strong>{d.name}</strong></>
    case 'file_removed':
      return <>removed the file <strong>{d.name}</strong></>
    case 'comment_added':
      return <>added a comment</>
    default:
      return <>made a change</>
  }
}

// "History" tab inside the task pop-up: a timeline of every change, newest first.
function HistoryList({ task }) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Load the history (every time the tab is opened, so it is always fresh)
  useEffect(() => {
    let ignore = false

    getActivity(task.id)
      .then((data) => {
        if (!ignore) setEntries(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })

    return () => {
      ignore = true
    }
  }, [task.id])

  const itemName = (TYPE_NAMES[task.type] ?? 'task').toLowerCase()

  // Tasks made before history existed have no "created" entry: show one from the task itself
  const hasCreated = entries.some((entry) => entry.action === 'created')

  if (loading) return <p className="form-hint">Loading history…</p>
  if (error) return <p className="form-error">{error}</p>

  return (
    <ol className="history-list">
      {entries.map((entry) => (
        <li key={entry.id} className="history-item">
          <Avatar name={entry.actorName} />
          <div className="history-text">
            <p>
              <span className="history-actor">{entry.actorName}</span> {describe(entry, itemName)}
            </p>
            <span className="history-time" title={entry.createdAt + ' UTC'}>
              {formatTimeAgo(entry.createdAt)}
            </span>
          </div>
        </li>
      ))}

      {!hasCreated && (
        <li className="history-item">
          <Avatar name={task.createdByName ?? ''} />
          <div className="history-text">
            <p>
              <span className="history-actor">{task.createdByName ?? 'Someone'}</span> created
              this {itemName}
            </p>
            <span className="history-time">{formatTimeAgo(task.createdAt)}</span>
          </div>
        </li>
      )}
    </ol>
  )
}

export default HistoryList