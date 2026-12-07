import { useEffect, useState } from 'react'
import {
  addProjectMember,
  addProjectMembers,
  removeProjectMember,
  createMember,
} from '../api'
import Avatar from './Avatar'
import PeoplePicker from './PeoplePicker'

// The "Members" pop-up for one project
function ManageMembersModal({ project, allMembers, onClose, onChanged }) {
  const [selectedId, setSelectedId] = useState('')   // person chosen in "Add a team member"
  const [newName, setNewName] = useState('')         // "Add a new person" fields
  const [newEmail, setNewEmail] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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

  // People in the team who are NOT yet in this project
  const memberIds = project.members.map((member) => member.id)
  const notInProject = allMembers.filter((member) => !memberIds.includes(member.id))

  // Emails of current members (for the search bar's "Already in project")
  const memberEmails = project.members.map((member) => member.email.toLowerCase())

  // Run one change, then ask App to reload the data. Returns true if it worked.
  async function runAction(action) {
    setError('')
    try {
      setBusy(true)
      await action()
      await onChanged()
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  // Search bar: add all selected people at once
  function handleAddFromSearch(people) {
    return runAction(() => addProjectMembers(project.id, people))
  }

  function handleRemove(memberId) {
    runAction(() => removeProjectMember(project.id, memberId))
  }

  function handleAddExisting(event) {
    event.preventDefault()
    if (selectedId === '') {
      setError('Please choose a person to add.')
      return
    }
    runAction(async () => {
      await addProjectMember(project.id, Number(selectedId))
      setSelectedId('')
    })
  }

  function handleAddNew(event) {
    event.preventDefault()
    if (newName.trim() === '') {
      setError('Please enter the new person\'s name.')
      return
    }
    if (!newEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    runAction(async () => {
      const member = await createMember({ name: newName, email: newEmail }) // add to the team
      await addProjectMember(project.id, member.id)                         // and to this project
      setNewName('')
      setNewEmail('')
    })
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
          {/* ----- NEW: search bar ----- */}
          <PeoplePicker existingEmails={memberEmails} onAdd={handleAddFromSearch} />

          {/* ----- Current members ----- */}
          <section className="modal-section">
            <h3>In this project ({project.members.length})</h3>

            {project.members.length === 0 ? (
              <p className="form-hint">Nobody is in this project yet.</p>
            ) : (
              <div className="member-list">
                {project.members.map((member) => (
                  <div key={member.id} className="member-list-row">
                    <Avatar name={member.name} />
                    <span className="person-text">
                      <span>{member.name}</span>
                      <span className="person-email">{member.email}</span>
                    </span>
                    <button
                      type="button"
                      className="link-danger"
                      onClick={() => handleRemove(member.id)}
                      disabled={busy}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
            <p className="form-hint">Removing someone also unassigns their tasks in this project.</p>
          </section>

          {/* ----- Add someone who is already in the team ----- */}
          <section className="modal-section">
            <h3>Add a team member</h3>
            {notInProject.length === 0 ? (
              <p className="form-hint">Everyone in the team is already in this project.</p>
            ) : (
              <form className="inline-form" onSubmit={handleAddExisting}>
                <label className="form-field">
                  <span className="visually-hidden">Person</span>
                  <select
                    value={selectedId}
                    onChange={(event) => setSelectedId(event.target.value)}
                  >
                    <option value="">Choose a person…</option>
                    {notInProject.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} ({member.email})
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="primary-button" disabled={busy}>
                  Add
                </button>
              </form>
            )}
          </section>

          {/* ----- Add a brand-new person ----- */}
          <section className="modal-section">
            <h3>Add a new person</h3>
            <form className="inline-form" onSubmit={handleAddNew}>
              <label className="form-field">
                <span className="visually-hidden">Name</span>
                <input
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  placeholder="Name"
                />
              </label>
              <label className="form-field">
                <span className="visually-hidden">Email</span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(event) => setNewEmail(event.target.value)}
                  placeholder="Email"
                />
              </label>
              <button type="submit" className="primary-button" disabled={busy}>
                Add
              </button>
            </form>
          </section>

          {error && <p className="form-error">{error}</p>}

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