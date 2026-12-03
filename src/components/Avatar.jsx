import { getInitials } from '../utils'

// Round circle with the person's initials ("?" if nobody is assigned)
function Avatar({ name }) {
  if (!name) {
    return (
      <span className="avatar unassigned" title="Unassigned">
        ?
      </span>
    )
  }

  return (
    <span className="avatar" title={name}>
      {getInitials(name)}
    </span>
  )
}

export default Avatar