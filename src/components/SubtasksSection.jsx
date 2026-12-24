import { useEffect, useRef, useState } from 'react'
import { addSubtask, updateSubtask, changeTaskStatus, deleteTask } from '../api'
import { getTaskKey, isOverdue, formatShortDate } from '../utils'
import Avatar from './Avatar'
import StatusSelect from './StatusSelect'
import ConfirmDialog from './ConfirmDialog'
import { TaskTypeIcon } from './Icons'

// "Subtasks & bugs" area inside the task pop-up (like Jira).
// Each item is a Subtask or a Bug, with its own key (THI-9), a title, a status and an assignee.
// The bar at the top shows how many items are Done.
//
// initialSubtasks -> the items loaded with the main task
// members         -> project members (for choosing an assignee)
// onOpenItem      -> opens a subtask or bug in its own pop-up (to write its details)
// onChanged       -> tells the board to refresh the "2/5 done" on the card
// onDialogChange  -> tells the task pop-up when the "Delete?" box is open (for Esc)
function SubtasksSection({ parentId, initialSubtasks, members, onOpenItem, onChanged, onDialogChange }) {
  const [subtasks, setSubtasks] = useState(initialSubtasks)
  const [error, setError] = useState('')

  // The "+ Add" dropdown, and the new item: addingType is null (closed), 'subtask' or 'bug'
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)
  const [addingType, setAddingType] = useState(null)
  const [newTitle, setNewTitle] = useState('')
  const [newAssigneeId, setNewAssigneeId] = useState('')
  const [newDueDate, setNewDueDate] = useState('')
  const [saving, setSaving] = useState(false)

  // Deleting an item (after confirming)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Tell the task pop-up whether the delete box is open
  useEffect(() => {
    onDialogChange(itemToDelete !== null)
  }, [itemToDelete, onDialogChange])

  // Close the "+ Add" dropdown when clicking anywhere outside it
  useEffect(() => {
    if (!menuOpen) return

    function handleMouseDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [menuOpen])

  // ===== Numbers for the header =====
  const doneCount = subtasks.filter((item) => item.status === 'done').length
  const percent = subtasks.length === 0 ? 0 : Math.round((doneCount / subtasks.length) * 100)
  const subtaskCount = subtasks.filter((item) => item.type !== 'bug').length
  const bugCount = subtasks.length - subtaskCount

  function replaceItem(saved) {
    setSubtasks((current) => current.map((item) => (item.id === saved.id ? saved : item)))
  }

  // ===== Add =====
  function openAdd(type) {
    setMenuOpen(false)
    setAddingType(type)
    setNewTitle('')
    setNewAssigneeId('')
    setNewDueDate('')
    setError('')
  }

  function closeAdd() {
    setAddingType(null)
    setNewTitle('')
    setNewAssigneeId('')
    setNewDueDate('')
  }

  async function handleAdd() {
    if (newTitle.trim() === '') return

    try {
      setSaving(true)
      setError('')
      const saved = await addSubtask(parentId, {
        type: addingType,
        title: newTitle.trim(),
        assigneeId: newAssigneeId === '' ? null : Number(newAssigneeId),
        dueDate: newDueDate, // optional
      })
      setSubtasks((current) => [...current, saved])
      setNewTitle('') // stay open, ready for the next one
      onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // ===== Status (changes straight away) =====
  async function handleStatusChange(item, status) {
    setError('')
    replaceItem({ ...item, status })

    try {
      replaceItem(await changeTaskStatus(item.id, status))
      onChanged()
    } catch (err) {
      replaceItem(item) // put it back
      setError(`Could not change the status: ${err.message}`)
    }
  }

  // ===== Assignee (changes straight away) =====
  async function handleAssigneeChange(item, value) {
    try {
      setError('')
      replaceItem(await updateSubtask(item.id, { assigneeId: value === '' ? null : Number(value) }))
    } catch (err) {
      setError(err.message)
    }
  }

  // ===== Delete (after confirming) =====
  async function handleConfirmDelete() {
    try {
      setDeleting(true)
      setError('')
      await deleteTask(itemToDelete.id)
      setSubtasks((current) => current.filter((item) => item.id !== itemToDelete.id))
      setItemToDelete(null)
      onChanged()
    } catch (err) {
      setItemToDelete(null)
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  // Esc inside a small input: close only that input, not the whole task
  function stopEscape(event, close) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  return (
    <section className="modal-section children">
      {/* ----- Header: title, counts, add buttons ----- */}
      <div className="children-header">
        <div className="children-heading">
          <h3>Subtasks &amp; bugs</h3>
          {subtasks.length > 0 && (
            <span className="children-summary">
              {subtaskCount} subtask{subtaskCount === 1 ? '' : 's'}
              {bugCount > 0 && ` · ${bugCount} bug${bugCount === 1 ? '' : 's'}`}
            </span>
          )}
        </div>

        {/* "+ Add" button with a small dropdown: Subtask or Bug */}
        <div className="add-menu" ref={menuRef}>
          <button
            type="button"
            className={menuOpen ? 'add-menu-button open' : 'add-menu-button'}
            onClick={() => setMenuOpen((open) => !open)}
            onKeyDown={(event) => stopEscape(event, () => setMenuOpen(false))}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <span className="add-menu-plus" aria-hidden="true">+</span>
            Add
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>

          {menuOpen && (
            <div className="add-menu-list" role="menu">
              <button
                type="button"
                role="menuitem"
                className="add-menu-item"
                onClick={() => openAdd('subtask')}
                onKeyDown={(event) => stopEscape(event, () => setMenuOpen(false))}
                autoFocus
              >
                <TaskTypeIcon type="subtask" />
                <span>
                  <strong>Subtask</strong>
                  <small>A smaller step of this task</small>
                </span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="add-menu-item"
                onClick={() => openAdd('bug')}
                onKeyDown={(event) => stopEscape(event, () => setMenuOpen(false))}
              >
                <TaskTypeIcon type="bug" />
                <span>
                  <strong>Bug</strong>
                  <small>Something found broken here</small>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ----- Progress ----- */}
      {subtasks.length > 0 && (
        <div className="children-progress">
          <div className="children-bar">
            <div
              className={percent === 100 ? 'children-bar-fill complete' : 'children-bar-fill'}
              style={{ width: `${percent}%` }}
            />
          </div>
          <span className={percent === 100 ? 'children-percent complete' : 'children-percent'}>
            {percent}% done
          </span>
        </div>
      )}

      {/* ----- Empty state ----- */}
      {subtasks.length === 0 && addingType === null && (
        <p className="children-empty">
          Break this work into smaller steps, or log bugs found while working on it.
        </p>
      )}

      {/* ----- The items ----- */}
      {(subtasks.length > 0 || addingType !== null) && (
        <ul className="children-list">
          {subtasks.map((item) => (
            <li
              key={item.id}
              className={item.status === 'done' ? 'child-row done' : 'child-row'}
            >
              <span className="child-key">
                <TaskTypeIcon type={item.type} />
                {getTaskKey(item)}
              </span>

              {/* Click the title to open it and write its details */}
              <button
                type="button"
                className="child-title"
                onClick={() => onOpenItem(item.id)}
                title="Open to see and edit the details"
              >
                {item.title}
              </button>

              {/* Due date (red when it has passed) */}
              <span
                className={[
                  'child-due',
                  item.dueDate === '' ? 'empty' : '',
                  isOverdue(item) ? 'overdue' : '',
                ].join(' ')}
                title={item.dueDate === '' ? 'No due date' : `Due ${item.dueDate}`}
              >
                {item.dueDate === '' ? '—' : formatShortDate(item.dueDate)}
              </span>

              <StatusSelect
                status={item.status}
                onChange={(status) => handleStatusChange(item, status)}
              />

              {/* Round avatar; clicking it opens the list of members */}
              <label
                className="child-assignee"
                title={item.assigneeName ? `Assigned to ${item.assigneeName}` : 'Unassigned'}
              >
                <Avatar name={item.assigneeName} />
                <select
                  value={item.assigneeId === null ? '' : String(item.assigneeId)}
                  onChange={(event) => handleAssigneeChange(item, event.target.value)}
                  aria-label={`Assignee of ${getTaskKey(item)}`}
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
              </label>

              {/* Only the person who created it can delete it */}
              {item.canDelete ? (
                <button
                  type="button"
                  className="child-delete"
                  onClick={() => setItemToDelete(item)}
                  aria-label={`Delete ${getTaskKey(item)}`}
                  title="Delete"
                >
                  ×
                </button>
              ) : (
                <span className="child-delete-space" />
              )}
            </li>
          ))}

          {/* ----- New item row ----- */}
          {addingType !== null && (
            <li className={`child-row adding ${addingType}`}>
              <span className="child-key">
                <TaskTypeIcon type={addingType} />
                New
              </span>

              <input
                type="text"
                className="child-input"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault() // don't submit the task form
                    handleAdd()
                  }
                  stopEscape(event, closeAdd)
                }}
                placeholder={addingType === 'bug' ? 'What is not working?' : 'What needs to be done?'}
                maxLength={200}
                aria-label={addingType === 'bug' ? 'New bug' : 'New subtask'}
                autoFocus
              />

              {/* Assignee, due date + buttons on a second line */}
              <div className="child-new-controls">
                <select
                  className="child-new-assignee"
                  value={newAssigneeId}
                  onChange={(event) => setNewAssigneeId(event.target.value)}
                  aria-label="Assignee"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>

                <input
                  type="date"
                  className="child-new-date"
                  value={newDueDate}
                  onChange={(event) => setNewDueDate(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault() // don't submit the task form
                      handleAdd()
                    }
                    stopEscape(event, closeAdd)
                  }}
                  aria-label="Due date (optional)"
                  title="Due date (optional)"
                />

                <button type="button" className="secondary-button small-button" onClick={closeAdd}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-button small-button"
                  onClick={handleAdd}
                  disabled={saving || newTitle.trim() === ''}
                >
                  {saving ? 'Adding…' : addingType === 'bug' ? 'Add bug' : 'Add subtask'}
                </button>
              </div>
            </li>
          )}
        </ul>
      )}

      {error && <p className="form-error">{error}</p>}

      {/* "Delete?" confirmation */}
      {itemToDelete && (
        <ConfirmDialog
          title={itemToDelete.type === 'bug' ? 'Delete bug?' : 'Delete subtask?'}
          message={`${getTaskKey(itemToDelete)} "${itemToDelete.title}" will be permanently deleted.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setItemToDelete(null)}
        />
      )}
    </section>
  )
}

export default SubtasksSection