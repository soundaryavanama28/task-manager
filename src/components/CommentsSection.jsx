import { useEffect, useRef, useState } from 'react'
import { getComments, addComment, updateComment, deleteComment, getProject, getCurrentUser } from '../api'
import { formatTimeAgo } from '../utils'
import Avatar from './Avatar'
import ConfirmDialog from './ConfirmDialog'

// ===== @mentions =====

// Find "@something" right before the cursor, e.g. "Thanks @rav" -> "rav"
function findMentionQuery(text, cursor) {
  const match = text.slice(0, cursor).match(/(^|\s)@([^\s@]*)$/)
  return match ? match[2] : null
}

// Split a comment into plain text and "@Name" parts, so names can be highlighted
function splitMentions(body, members) {
  if (members.length === 0) return [body]

  // Longest names first, so "@Ravi Shankar" wins over "@Ravi"
  const names = members
    .map((member) => member.name)
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))

  return body.split(new RegExp(`(@(?:${names.join('|')}))`, 'g'))
}

// A text box that suggests project members when you type "@"
function MentionTextarea({ value, onChange, onSubmit, onCancel, members, ...rest }) {
  const textareaRef = useRef(null)
  const [query, setQuery] = useState(null) // text after "@" (null = no list)
  const [highlight, setHighlight] = useState(0)

  const suggestions =
    query === null
      ? []
      : members
          .filter((member) => member.name.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 6)

  function handleChange(event) {
    onChange(event.target.value)
    setQuery(findMentionQuery(event.target.value, event.target.selectionStart))
    setHighlight(0)
  }

  // Replace "@rav" with "@Ravish S " and put the cursor after it
  function pickMember(member) {
    const textarea = textareaRef.current
    const cursor = textarea.selectionStart
    const before = value.slice(0, cursor).replace(/@([^\s@]*)$/, `@${member.name} `)
    const after = value.slice(cursor)
    onChange(before + after)
    setQuery(null)

    // Move the cursor to just after the name
    requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(before.length, before.length)
    })
  }

  function handleKeyDown(event) {
    // While the member list is open, the arrow keys / Enter / Esc control the list
    if (suggestions.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setHighlight((current) => (current + 1) % suggestions.length)
        return
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault()
        setHighlight((current) => (current - 1 + suggestions.length) % suggestions.length)
        return
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        event.preventDefault()
        pickMember(suggestions[highlight])
        return
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation() // close only the list, not the task
        setQuery(null)
        return
      }
    }

    // Ctrl + Enter saves
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault()
      onSubmit()
    } else if (event.key === 'Escape' && onCancel) {
      event.preventDefault()
      event.stopPropagation() // close only the edit box, not the task
      onCancel()
    }
  }

  return (
    <div className="mention-box">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(() => setQuery(null), 150)}
        {...rest}
      />

      {suggestions.length > 0 && (
        <ul className="mention-list" role="listbox">
          {suggestions.map((member, index) => (
            <li key={member.id}>
              <button
                type="button"
                role="option"
                aria-selected={index === highlight}
                className={index === highlight ? 'mention-option active' : 'mention-option'}
                onMouseDown={(event) => event.preventDefault()} // keep the cursor in the box
                onClick={() => pickMember(member)}
                onMouseEnter={() => setHighlight(index)}
              >
                <Avatar name={member.name} />
                <span>{member.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// "Comments" area inside the task pop-up: write, edit and delete comments.
// Type "@" to mention a project member.
// onDialogChange tells the task pop-up when the "Delete comment?" box is open,
// so that pressing Esc closes only that box.
function CommentsSection({ taskId, projectId, onDialogChange }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [commentToDelete, setCommentToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // Editing one comment at a time
  const [editingId, setEditingId] = useState(null)
  const [editText, setEditText] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  // For @mentions: the project's members, and who is logged in
  const [members, setMembers] = useState([])
  const [me, setMe] = useState(null)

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

  // Load the project members (for the @ list) and the logged-in person
  useEffect(() => {
    let ignore = false

    Promise.all([getProject(projectId), getCurrentUser()])
      .then(([project, user]) => {
        if (ignore) return
        setMembers(project.members ?? [])
        setMe(user)
      })
      .catch(() => {
        // If this fails, comments still work, just without the @ list
      })

    return () => {
      ignore = true
    }
  }, [projectId])

  // Tell the task pop-up whether the delete box is open
  useEffect(() => {
    onDialogChange(commentToDelete !== null)
  }, [commentToDelete, onDialogChange])

  // Show a comment with @names highlighted (your own name in a different colour)
  function renderBody(body) {
    return splitMentions(body, members).map((part, index) => {
      if (part.startsWith('@') && members.some((member) => `@${member.name}` === part)) {
        const isMe = me !== null && part === `@${me.name}`
        return (
          <span key={index} className={isMe ? 'mention mention-me' : 'mention'}>
            {part}
          </span>
        )
      }
      return part
    })
  }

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
        <MentionTextarea
          rows={text === '' ? 2 : 4}
          value={text}
          onChange={setText}
          onSubmit={handleSave}
          members={members}
          placeholder="Add a comment… Type @ to mention someone"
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
                  {formatTimeAgo(comment.createdAt)}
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
                  <MentionTextarea
                    rows={3}
                    value={editText}
                    onChange={setEditText}
                    onSubmit={handleSaveEdit}
                    onCancel={cancelEditing}
                    members={members}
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
                  <p className="comment-body">{renderBody(comment.body)}</p>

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