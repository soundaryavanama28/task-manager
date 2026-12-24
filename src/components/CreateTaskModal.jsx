import { useEffect, useState } from 'react'
import { createTask } from '../api'
import { TASK_TYPES } from '../utils'
import { TaskTypeIcon } from './Icons'

// The "Create task" pop-up (creates the task inside the given project)
function CreateTaskModal({ projectId, projectName, members, onClose, onCreated }) {
  // Form fields (start empty every time the pop-up opens)
  const [type, setType] = useState('task') // 'task' or 'bug'
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeId, setAssigneeId] = useState('')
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

  // Runs when the form is submitted
  async function handleSubmit(event) {
    event.preventDefault()

    if (title.trim() === '') {
      setError('Please enter a task title.')
      return
    }
    if (dueDate === '') {
      setError('Please choose a due date.')
      return
    }

    try {
      setSaving(true)
      await createTask({
        projectId,
        type,
        title,
        description,
        dueDate,
        assigneeId: assigneeId === '' ? null : Number(assigneeId),
      })
      onCreated() // tell App: "a task was created"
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
        aria-labelledby="create-task-heading"
      >
        <div className="modal-header">
          <div>
            <h2 id="create-task-heading" className="form-heading">
              Create task
            </h2>
            <p className="modal-subtitle">in {projectName}</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {/* Task or Bug */}
          <div className="form-field">
            <span>Type *</span>
            <div className="type-picker" role="radiogroup" aria-label="Task type">
              {TASK_TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={type === option.value}
                  className={type === option.value ? `type-option active ${option.value}` : 'type-option'}
                  onClick={() => setType(option.value)}
                >
                  <TaskTypeIcon type={option.value} />
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <label className="form-field">
            <span>Title *</span>
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={type === 'bug' ? 'What is not working?' : 'What needs to be done?'}
              autoFocus
            />
          </label>

          <label className="form-field">
            <span>Description</span>
            <textarea
              rows={4}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add notes or details (optional)"
            />
          </label>

          <div className="form-row">
            <label className="form-field">
              <span>Due date *</span>
              <input
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </label>

            <label className="form-field">
              <span>Assign to</span>
              <select
                value={assigneeId}
                onChange={(event) => setAssigneeId(event.target.value)}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="form-actions">
            <button type="button" className="secondary-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Creating…' : type === 'bug' ? 'Create bug' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateTaskModal