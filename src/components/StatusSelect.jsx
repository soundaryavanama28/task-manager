import { COLUMNS } from '../utils'

// Colored status dropdown (To Do / In Progress / In Review / Done)
function StatusSelect({ status, onChange }) {
  return (
    <select
      className={`status-select status-${status}`}
      value={status}
      onChange={(event) => onChange(event.target.value)}
      // Don't let this click/keypress also "click" the card behind it
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
      aria-label="Change status"
    >
      {COLUMNS.map((option) => (
        <option key={option.status} value={option.status}>
          {option.label}
        </option>
      ))}
    </select>
  )
}

export default StatusSelect