import { useEffect, useState } from 'react'
import { getComments, addComment, updateComment, deleteComment } from '../api'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'

// The database saves times in UTC like "2026-12-15 12:01:33".
// This turns it into "Just now", "5 minutes ago", "Yesterday" or a date.
function formatCommentTime(savedTime) {
  const time = new Date(savedTime.replace(' ', 'T') + 'Z')
  const minutes = Math.floor((Date.now() - time.getTime()) / 60000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  if (hours < 48) return 'Yesterday'

  return time.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

// "Comments" area inside the task pop-up: write, edit and delete comments.
// onDialogChange tells the task pop-up when the "Delete comment?" box is open,
// so that pressing Esc closes only that box.
function CommentsSection({ taskId, onDialogChange }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [commentToDelete, setCommentToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Editing one comment at a time
  const [editingId, setEditingId] = useState(null) // which comment is being edited
  const [editText, setEditText] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // Load the comments when the pop-up opens
  useEffect(() => {
    let ignore = false

    getComments(taskId)
      .then((data) => {
        if (!ignore) setComments(data)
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
  }, [taskId])

  // Tell the task pop-up whether the delete box is open
  useEffect(() => {
    onDialogChange(commentToDelete !== null)
  }, [commentToDelete, onDialogChange])

  // ===== Save a new comment =====
  async function handleSave() {
    if (text.trim() === '') return

    try {
      setSaving(true)
      setError('')
      const saved = await addComment(taskId, text.trim())
      setComments((current) => [saved, ...current]) // newest at the top
      setText('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  // Ctrl + Enter saves (like Jira)
  function handleKeyDown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      handleSave()
    }
  }

  // ===== Edit a comment =====
  function startEditing(comment) {
    setEditingId(comment.id)
    setEditText(comment.body)
    setError('')
  }

  function cancelEditing() {
    setEditingId(null)
    setEditText('')
  }

  async function handleSaveEdit() {
    if (editText.trim() === '') return

    try {
      setSavingEdit(true)
      setError('')
      const saved = await updateComment(editingId, editText.trim())
      setComments((current) =>
        current.map((comment) => (comment.id === saved.id ? saved : comment))
      )
      cancelEditing()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingEdit(false)
    }
  }

  // In the edit box: Ctrl + Enter saves, Esc cancels (without closing the task)
  function handleEditKeyDown(event) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      handleSaveEdit()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      cancelEditing()
    }
  }

  // ===== Delete a comment (after confirming) =====
  async function handleConfirmDelete() {
    try {
      setDeleting(true)
      setError('')
      await deleteComment(commentToDelete.id)
      setComments((current) => current.filter((comment) => comment.id !== commentToDelete.id))
      setCommentToDelete(null)
    } catch (err) {
      setCommentToDelete(null)
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="modal-section comments-section">
      <h3>Comments ({comments.length})</h3>

      {/* ----- Write a comment ----- */}
      <div className="comment-editor">
        <textarea
          rows={text === '' ? 2 : 4}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add a comment…"
          maxLength={2000}
          aria-label="Add a comment"
        />

        {text !== '' && (
          <div className="comment-editor-actions">
            <span className="form-hint">Tip: press Ctrl + Enter to save</span>
            <button type="button" className="secondary-button small-button" onClick={() => setText('')}>
              Cancel
            </button>
            <button
              type="button"
              className="primary-button small-button"
              onClick={handleSave}
              disabled={saving || text.trim() === ''}
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        )}
      </div>

      {error && <p className="form-error">{error}</p>}

      {/* ----- Everyone's comments ----- */}
      {loading && <p className="form-hint">Loading comments…</p>}

      {!loading && comments.length === 0 && (
        <p className="form-hint">No comments yet. Be the first to add one.</p>
      )}

      <ul className="comment-list">
        {comments.map((comment) => (
          <li key={comment.id} className="comment">
            <Avatar name={comment.authorName} />

            <div className="comment-content">
              <div className="comment-header">
                <span className="comment-author">{comment.authorName}</span>
                <span className="comment-time" title={comment.createdAt + ' UTC'}>
                  {formatCommentTime(comment.createdAt)}
                </span>
                {comment.editedAt && (
                  <span className="comment-edited" title={'Edited ' + comment.editedAt + ' UTC'}>
                    (edited)
                  </span>
                )}
              </div>

              {editingId === comment.id ? (
                /* ----- Editing this comment ----- */
                <div className="comment-editor">
                  <textarea
                    rows={3}
                    value={editText}
                    onChange={(event) => setEditText(event.target.value)}
                    onKeyDown={handleEditKeyDown}
                    maxLength={2000}
                    aria-label="Edit comment"
                    autoFocus
                  />
                  <div className="comment-editor-actions">
                    <button type="button" className="secondary-button small-button" onClick={cancelEditing}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="primary-button small-button"
                      onClick={handleSaveEdit}
                      disabled={
                        savingEdit || editText.trim() === '' || editText.trim() === comment.body
                      }
                    >
                      {savingEdit ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <p className="comment-body">{comment.body}</p>

                  {/* Only the writer sees Edit and Delete */}
                  {comment.isMine && (
                    <div className="comment-actions">
                      <button
                        type="button"
                        className="comment-action"
                        onClick={() => startEditing(comment)}
                      >
                        Edit
                      </button>
                      <span className="comment-dot" aria-hidden="true">·</span>
                      <button
                        type="button"
                        className="comment-action danger"
                        onClick={() => setCommentToDelete(comment)}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>

      {/* "Delete this comment?" confirmation */}
      {commentToDelete && (
        <ConfirmDialog
          title="Delete comment?"
          message="This comment will be permanently deleted."
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setCommentToDelete(null)}
        />
      )}
    </section>
  )
}

export default CommentsSection