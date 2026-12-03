import { useEffect, useState } from 'react'
import { createProject } from '../api'
import Avatar from './Avatar'

// Suggest a prefix from the name: "Mobile App" -> "MA", "Website" -> "WEB"
function suggestPrefix(name) {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(' ')
    .filter((word) => word !== '')

  if (words.length === 0) return ''
  if (words.length === 1) return words[0].slice(0, 3)
  return words.map((word) => word[0]).join('').slice(0, 4)
}

// The "Create project" pop-up
function CreateProjectModal({ allMembers, onClose, onCreated }) {
  const [name, setName] = useState('')
  const [prefix, setPrefix] = useState('')
  const [prefixEdited, setPrefixEdited] = useState(false) // did the user type their own prefix?
  const [description, setDescription] = useState('')
  const [memberIds, setMemberIds] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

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

  // Typing a name also updates the suggested prefix (until the user edits the prefix)
  function handleNameChange(value) {
    setName(value)
    if (!prefixEdited) {
      setPrefix(suggestPrefix(value))
    }
  }

  // Prefix: capital letters and digits only, at most 6
  function handlePrefixChange(value) {
    setPrefixEdited(true)
    setPrefix(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
  }

  // Tick / untick a member
  function toggleMember(memberId) {
    setMemberIds((current) =>
      current.includes(memberId)
        ? current.filter((id) => id !== memberId)
        : [...current, memberId]
    )
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (name.trim() === '') {
      setError('Please enter a project name.')
      return
    }
    if (!/^[A-Z][A-Z0-9]{1,5}$/.test(prefix)) {
      setError('Prefix must be 2–6 letters or numbers, starting with a letter (for example WEB).')
      return
    }

    try {
      setSaving(true)
      const project = await createProject({ name, prefix, description, memberIds })
      onCreated(project.id) // tell App which project was created
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-project-heading"
      >
        <div className="modal-header">
          <h2 id="create-project-heading" className="form-heading">
            Create project
          </h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label className="form-field">
              <span>Project name *</span>
              <input
                type="text"
                value={name}
                onChange={(event) => handleNameChange(event.target.value)}
                placeholder="For example: Mobile App"
                autoFocus
              />
            </label>

            <label className="form-field prefix-field">
              <span>Prefix *</span>
              <input
                type="text"
                value={prefix}
                onChange={(event) => handlePrefixChange(event.target.value)}
                placeholder="APP"
                maxLength={6}
              />
            </label>
          </div>
          <p className="form-hint">
            The prefix is used for task keys, for example {prefix || 'APP'}-1, {prefix || 'APP'}-2.
          </p>

          <label className="form-field">
            <span>Description</span>
            <textarea
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this project about? (optional)"
            />
          </label>

          <div className="form-field">
            <span>Members</span>
            {allMembers.length === 0 ? (
              <p className="form-hint">No team members yet. You can add people after creating the project.</p>
            ) : (
              <div className="checkbox-list">
                {allMembers.map((member) => (
                  <label key={member.id} className="checkbox-row">
                    <input
                      type="checkbox"
                      checked={memberIds.includes(member.id)}
                      onChange={() => toggleMember(member.id)}
                    />
                    <Avatar name={member.name} />
                    <span className="person-text">
                      <span>{member.name}</span>
                      <span className="person-email">{member.email}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Creating…' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateProjectModal