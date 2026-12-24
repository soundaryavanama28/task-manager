import { useEffect, useRef, useState } from 'react'
import {
  getTask,
  updateTask,
  changeTaskStatus,
  uploadAttachment,
  deleteAttachment,
  getDownloadUrl,
} from '../api'
import { getTaskKey, formatFileSize, getFileExtension, TASK_TYPES } from '../utils'
import StatusSelect from './StatusSelect'
import ConfirmDialog from './ConfirmDialog'
import ActivitySection from './ActivitySection'
import SubtasksSection from './SubtasksSection'
import LabelPicker from './LabelPicker'
import { PaperclipIcon, TrashIcon, MoreIcon, TaskTypeIcon } from './Icons'

// Same file types the API accepts
const ACCEPTED_FILES = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.zip'
const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 MB

// Big pop-up showing one task (or one subtask / bug inside a task):
// edit details, change status, documents and comments.
// onOpenTask(id) switches the pop-up to another task (a subtask, or back to the main task).
function TaskDetailsModal({
  taskId,
  members,
  paused,
  onClose,
  onChanged,
  onDeleteRequest,
  onOpenTask,
}) {
  // The task as saved in the database (includes attachments)
  const [task, setTask] = useState(null)
  const [loadError, setLoadError] = useState('')

  // Editable fields (saved with "Save changes")
  const [type, setType] = useState('task') // 'task' or 'bug'
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [assigneeId, setAssigneeId] = useState('')

  // Messages, busy flags and menus
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [attachmentToDelete, setAttachmentToDelete] = useState(null)
  const [deletingFile, setDeletingFile] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false) // the "⋯" menu
  const [commentDialogOpen, setCommentDialogOpen] = useState(false) // "Delete comment?" box
  const [subtaskDialogOpen, setSubtaskDialogOpen] = useState(false) // "Delete subtask?" box

  // A link to the hidden file picker
  const fileInputRef = useRef(null)

  // Load the task when the pop-up opens
  useEffect(() => {
    let ignore = false

    getTask(taskId)
      .then((data) => {
        if (ignore) return
        setTask(data)
        setType(data.type)
        setTitle(data.title)
        setDescription(data.description)
        setDueDate(data.dueDate)
        setAssigneeId(data.assigneeId === null ? '' : String(data.assigneeId))
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message)
      })

    return () => {
      ignore = true
    }
  }, [taskId])

  // Esc: close the "⋯" menu if open, otherwise close the pop-up
  // (does nothing while a confirm box is open on top)
  useEffect(() => {
    if (paused || attachmentToDelete || commentDialogOpen || subtaskDialogOpen) return

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      if (showMoreMenu) {
        setShowMoreMenu(false)
      } else {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [paused, attachmentToDelete, commentDialogOpen, subtaskDialogOpen, showMoreMenu, onClose])

  // Clicking anywhere closes the "⋯" menu
  useEffect(() => {
    if (!showMoreMenu) return

    function handleClick() {
      setShowMoreMenu(false)
    }
    window.addEventListener('click', handleClick)
    return () => window.removeEventListener('click', handleClick)
  }, [showMoreMenu])

  // Reload the task (for example after uploading a file), keeping unsaved edits
  async function refreshTask() {
    setTask(await getTask(taskId))
  }
  // Is this a subtask or bug inside another task?
  const isChild = task !== null && task.parentId !== null
  // Has anything been edited?
  const hasChanges =
    task !== null &&
    (type !== task.type ||
      title !== task.title ||
      description !== task.description ||
      dueDate !== task.dueDate ||
      assigneeId !== (task.assigneeId === null ? '' : String(task.assigneeId)))

  // ===== Save title, description, due date, assignee =====
  async function handleSave(event) {
    event.preventDefault()

    if (title.trim() === '') {
      setError('Please enter a task title.')
      return
    }
        if (dueDate === '' && !isChild) {
      setError('Please choose a due date.')
      return
    }

    try {
      setSaving(true)
      setError('')
      await updateTask(taskId, {
        type,
        title,
        description,
        dueDate,
        assigneeId: assigneeId === '' ? null : Number(assigneeId),
      })
      await onChanged()
      onClose()
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  // ===== Status changes straight away =====
  async function handleStatusChange(newStatus) {
    const previousStatus = task.status
    setError('')
    setTask((current) => ({ ...current, status: newStatus }))

    try {
      await changeTaskStatus(taskId, newStatus)
      onChanged()
    } catch (err) {
      setTask((current) => ({ ...current, status: previousStatus }))
      setError(`Could not change the status: ${err.message}`)
    }
  }

  // ===== Upload the file chosen in the file picker =====
  async function handleFileChosen(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (file.size > MAX_FILE_SIZE) {
      setError('File is too large (maximum 10 MB).')
      return
    }

    try {
      setUploading(true)
      setError('')
      await uploadAttachment(taskId, file)
      await refreshTask()
      onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
    }
  }

  // ===== Remove a file (after confirming) =====
  async function handleConfirmDeleteFile() {
    try {
      setDeletingFile(true)
      setError('')
      await deleteAttachment(attachmentToDelete.id)
      setAttachmentToDelete(null)
      await refreshTask()
      onChanged()
    } catch (err) {
      setAttachmentToDelete(null)
      setError(err.message)
    } finally {
      setDeletingFile(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-details-heading"
      >
        {/* ----- Header: key, "⋯" menu, close ----- */}
        <div className="modal-header">
          <h2 id="task-details-heading" className="details-key">
            {task && <TaskTypeIcon type={type} />}
            {task ? getTaskKey(task) : 'Task'}
          </h2>

          <div className="modal-header-actions">
            {task && (
              <button
                type="button"
                className="more-button"
                onClick={(event) => {
                  event.stopPropagation() // don't let this click close the menu straight away
                  setShowMoreMenu((open) => !open)
                }}
                aria-haspopup="menu"
                aria-expanded={showMoreMenu}
                aria-label="More actions"
                title="More actions"
              >
                <MoreIcon />
              </button>
            )}

            {showMoreMenu && (
              <div className="more-menu" role="menu">
                <button
                  type="button"
                  className="context-menu-item danger"
                  role="menuitem"
                  disabled={!task.canDelete}
                  onClick={() => {
                    setShowMoreMenu(false)
                    onDeleteRequest(task)
                  }}
                >
                  <TrashIcon /> Delete task
                </button>

                {/* Explain why it is greyed out */}
                {!task.canDelete && (
                  <p className="menu-note">Only the person who created this task can delete it.</p>
                )}
              </div>
            )}

            <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
              ×
            </button>
          </div>
        </div>

        {/* ----- Still loading / could not load ----- */}
        {!task && !loadError && <p className="details-loading">Loading…</p>}
        {loadError && <p className="form-error details-loading">{loadError}</p>}
        {/* "Subtask of THI-1 Build login page": click to go back to the main task */}
        {isChild && (
          <button
            type="button"
            className="parent-link"
            onClick={() => onOpenTask(task.parentId)}
            title="Open the main task"
          >
            <span className="parent-link-label">
              {task.type === 'bug' ? 'Bug in' : 'Subtask of'}
            </span>
            <TaskTypeIcon type="task" />
            <span className="parent-link-key">
              {task.projectPrefix}-{task.parentNumber}
            </span>
            <span className="parent-link-title">{task.parentTitle}</span>
          </button>
        )}

        {task && (
          <form onSubmit={handleSave}>
            <div className="details-layout">
              {/* ===== Left: title, description, subtasks, attachments, comments ===== */}
              <div className="details-main">
                <label className="form-field">
                  <span>Title *</span>
                  <input
                    type="text"
                    className="details-title-input"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                </label>

                <label className="form-field">
                  <span>Description</span>
                  <textarea
                    rows={6}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Add notes or details"
                  />
                </label>

                {/* Subtasks & bugs (only main tasks have them) */}
                {!isChild && (
                  <SubtasksSection
                    parentId={taskId}
                    initialSubtasks={task.subtasks}
                    members={members}
                    onOpenItem={onOpenTask}
                    onChanged={onChanged}
                    onDialogChange={setSubtaskDialogOpen}
                  />
                )}

                {/* Attachments */}
                <section className="modal-section">
                  <div className="attachments-header">
                    <h3>Attachments ({task.attachments.length})</h3>

                    <button
                      type="button"
                      className="secondary-button small-button"
                      onClick={() => fileInputRef.current.click()}
                      disabled={uploading}
                    >
                      <PaperclipIcon /> {uploading ? 'Uploading…' : 'Attach'}
                    </button>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={ACCEPTED_FILES}
                      onChange={handleFileChosen}
                      hidden
                    />
                  </div>

                  {task.attachments.length === 0 ? (
                    <p className="form-hint">
                      No documents yet. Allowed: PDF, Word, Excel, PowerPoint, text, CSV, images, ZIP (max 10 MB).
                    </p>
                  ) : (
                    <ul className="attachment-list">
                      {task.attachments.map((file) => (
                        <li key={file.id} className="attachment-row">
                          <span className="file-badge">{getFileExtension(file.originalName)}</span>

                          <span className="attachment-info">
                            <span className="attachment-name" title={file.originalName}>
                              {file.originalName}
                            </span>
                            <span className="attachment-meta">
                              {formatFileSize(file.size)} · {file.uploadedAt.slice(0, 10)}
                              {file.uploadedByName && ` · ${file.uploadedByName}`}
                            </span>
                          </span>

                          <a className="link-button" href={getDownloadUrl(file.id)}>
                            Download
                          </a>
                          {/* Only the uploader or the task creator can remove a file */}
                          {file.canRemove && (
                            <button
                              type="button"
                              className="link-danger"
                              onClick={() => setAttachmentToDelete(file)}
                            >
                              Remove
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Activity: Comments and History tabs */}
                <ActivitySection task={task} onDialogChange={setCommentDialogOpen} />
              </div>

              {/* ===== Right: status, assignee, due date, info ===== */}
              <aside className="details-side">
                                {/* Type: main tasks can switch Task / Bug; subtasks and bugs inside a task can't */}
                {isChild ? (
                  <div className="form-field">
                    <span>Type</span>
                    <span className="type-readonly">
                      <TaskTypeIcon type={task.type} />
                      {task.type === 'bug' ? 'Bug' : 'Subtask'}
                    </span>
                  </div>
                ) : (
                  <label className="form-field">
                    <span>Type</span>
                    <select value={type} onChange={(event) => setType(event.target.value)}>
                      {TASK_TYPES.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {/* Labels (saved straight away) */}
                <div className="form-field">
                  <span>Labels</span>
                  <LabelPicker
                    projectId={task.projectId}
                    taskId={task.id}
                    initialLabels={task.labels}
                    onChanged={onChanged}
                  />
                </div>
                <div className="form-field">
                  <span>Status</span>
                  <StatusSelect status={task.status} onChange={handleStatusChange} />
                </div>

                <label className="form-field">
                  <span>Assignee</span>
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

                <label className="form-field">
                <span>{isChild ? 'Due date' : 'Due date *'}</span>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </label>

                <div className="details-meta">
                  {task.createdByName && <span>Created by {task.createdByName}</span>}
                  <span>Created {task.createdAt.slice(0, 10)}</span>
                  <span>Updated {task.updatedAt.slice(0, 10)}</span>
                </div>
              </aside>
            </div>

            {error && <p className="form-error details-error">{error}</p>}

            {/* ----- Footer ----- */}
            <div className="details-footer">
              <button type="button" className="secondary-button" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="primary-button"
                disabled={!hasChanges || saving}
              >
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* "Remove this file?" confirmation */}
      {attachmentToDelete && (
        <ConfirmDialog
          title="Remove document?"
          message={`"${attachmentToDelete.originalName}" will be permanently deleted from this task.`}
          confirmLabel="Remove"
          busy={deletingFile}
          onConfirm={handleConfirmDeleteFile}
          onCancel={() => setAttachmentToDelete(null)}
        />
      )}
    </div>
  )
}

export default TaskDetailsModal