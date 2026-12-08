import { useEffect, useState } from 'react'
import { addProjectMembers } from '../api'
import Avatar from './Avatar'
import PeoplePicker from './PeoplePicker'

// The "Members" pop-up: one search bar to add people, and the list of members.
// Members cannot be removed once added.
function ManageMembersModal({ project, allMembers, onClose, onChanged }) {
  const [error, setError] = useState('')

  // Close the pop-up when the Esc key is pressed
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Current members, and people in the app who are NOT yet in this project
  const memberIds = project.members.map((member) => member.id)
  const memberEmails = project.members.map((member) => member.email.toLowerCase())
  const otherAppPeople = allMembers.filter((member) => !memberIds.includes(member.id))

  // Search bar "Add": add all selected people at once. Returns true if it worked.
  async function handleAdd(people) {
    setError('')
    try {
      await addProjectMembers(project.id, people)
      await onChanged()
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="members-heading"
      >
        <div className="modal-header">
          <h2 id="members-heading" className="form-heading">
            Members of {project.name}
          </h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal-body">
          {/* ----- Search and add people ----- */}
          <div className="add-people">
            <PeoplePicker
              existingEmails={memberEmails}
              localPeople={otherAppPeople}
              onAdd={handleAdd}
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          {/* ----- Current members (no remove) ----- */}
          <section className="modal-section">
            <h3>Members · {project.members.length}</h3>

            {project.members.length === 0 ? (
              <p className="form-hint">Nobody is in this project yet. Search above to add people.</p>
            ) : (
              <div className="member-list">
                {project.members.map((member) => (
                  <div key={member.id} className="member-list-row">
                    <Avatar name={member.name} />
                    <span className="person-text">
                      <span>{member.name}</span>
                      <span className="person-email">{member.email}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ManageMembersModal