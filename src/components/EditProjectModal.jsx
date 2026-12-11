import { useEffect, useState } from 'react'
import { updateProject, deleteProjectAvatar } from '../api'
import { PROJECT_TYPES, suggestPrefix } from '../utils'
import ProjectAvatar from './ProjectAvatar'

// The "Edit project" pop-up
function EditProjectModal({ project, onClose, onSaved }) {
  const [name, setName] = useState(project.name)
  const [prefix, setPrefix] = useState(project.prefix)
  const [prefixEdited, setPrefixEdited] = useState(false) // did the user type their own code?
  const [label, setLabel] = useState(project.projectType)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // true = the picture will be removed when "Save changes" is clicked
  const [removePicture, setRemovePicture] = useState(false)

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

  // Changing the name suggests a new code (until the user types their own)
  function handleNameChange(value) {
    setName(value)
    if (!prefixEdited) {
      setPrefix(suggestPrefix(value))
    }
  }

  function handlePrefixChange(value) {
    setPrefixEdited(true)
    setPrefix(value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
  }

  const codeChanged = prefix !== project.prefix

  // What the picture preview shows: no picture if it is marked for removal
  const previewProject = removePicture ? { ...project, avatarPath: null } : project

  async function handleSubmit(event) {
    event.preventDefault()

    if (name.trim() === '') {
      setError('Please enter a project name.')
      return
    }
    if (!/^[A-Z][A-Z0-9]{1,5}$/.test(prefix)) {
      setError('Code must be 2–6 letters or numbers, starting with a letter (for example WEB).')
      return
    }
    if (label.trim() === '') {
      setError('Please enter a short project label, for example "Software project".')
      return
    }

    try {
      setSaving(true)
      setError('')
      await updateProject(project.id, {
        name,
        prefix,
        projectType: label,
        description: project.description, // keep the saved description as it is
      })
      // Remove the picture only now, when the user saves
      if (removePicture && project.avatarPath) {
        await deleteProjectAvatar(project.id)
      }
      await onSaved()
      onClose()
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
        aria-labelledby="edit-project-heading"
      >
        <div className="modal-header">
          <h2 id="edit-project-heading" className="form-heading">
            Edit project
          </h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {/* Picture */}
          <div className="edit-picture-row">
            <ProjectAvatar project={previewProject} size="large" />
            <div className="edit-picture-text">
              <span>Project picture</span>
              <span className="form-hint">
                {removePicture
                  ? 'The picture will be removed when you click Save changes.'
                  : 'Click the picture next to the project name to upload a new one.'}
              </span>
            </div>
            {project.avatarPath &&
              (removePicture ? (
                <button
                  type="button"
                  className="link-danger"
                  onClick={() => setRemovePicture(false)}
                  disabled={saving}
                >
                  Undo
                </button>
              ) : (
                <button
                  type="button"
                  className="link-danger"
                  onClick={() => setRemovePicture(true)}
                  disabled={saving}
                >
                  Remove picture
                </button>
              ))}
          </div>

          {/* Name + code */}
          <div className="form-row">
            <label className="form-field">
              <span>Project name *</span>
              <input
                type="text"
                value={name}
                onChange={(event) => handleNameChange(event.target.value)}
                autoFocus
              />
            </label>

            <label className="form-field prefix-field">
              <span>Code *</span>
              <input
                type="text"
                value={prefix}
                onChange={(event) => handlePrefixChange(event.target.value)}
                maxLength={6}
              />
            </label>
          </div>

          {codeChanged ? (
            <p className="form-warning">
              Task keys will change from {project.prefix}-1 to {prefix || '…'}-1.
            </p>
          ) : (
            <p className="form-hint">
              The code is used for task keys, for example {prefix}-1, {prefix}-2.
            </p>
          )}

          {/* Short label shown under the project name */}
          <label className="form-field">
            <span>Project label *</span>
            <input
              type="text"
              list="project-label-suggestions"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
              maxLength={40}
              placeholder="For example: Software project"
            />
            <datalist id="project-label-suggestions">
              {PROJECT_TYPES.map((suggestion) => (
                <option key={suggestion} value={suggestion} />
              ))}
            </datalist>
          </label>
          <p className="form-hint">
            A short label shown under the project name. Type your own or pick a suggestion.
          </p>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default EditProjectModal