import { useEffect, useRef, useState } from 'react'
import { getProjectLabels, createLabel, setTaskLabels } from '../api'
import { LabelChip, LABEL_COLORS, LABEL_COLOR_NAMES } from './Labels'

// A task can have at most this many labels (the API checks this too)
const MAX_LABELS = 3 // change to 2 if you want fewer

// "Labels" field in the task pop-up.
// Shows the task's labels, and a "+ Label" button that opens a small box where you can
// tick existing project labels, or type a new name and create it with a colour.
// Changes are saved straight away.
function LabelPicker({ projectId, taskId, initialLabels, onChanged }) {
  const [labels, setLabels] = useState(initialLabels) // labels on this task
  const [projectLabels, setProjectLabels] = useState([]) // all labels of the project
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [newColor, setNewColor] = useState('blue')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const boxRef = useRef(null)

  // Load the project's labels when the box opens
  useEffect(() => {
    if (!open) return
    let ignore = false

    getProjectLabels(projectId)
      .then((data) => {
        if (!ignore) setProjectLabels(data)
      })
      .catch((err) => {
        if (!ignore) setError(err.message)
      })

    return () => {
      ignore = true
    }
  }, [open, projectId])

  // Clicking outside closes the box
  useEffect(() => {
    if (!open) return

    function handleMouseDown(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        closeBox()
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [open])

  function closeBox() {
    setOpen(false)
    setSearch('')
    setError('')
  }

  // Save the task's labels (used by tick / untick / create / remove)
  async function saveLabels(nextLabels) {
    const previous = labels
    setLabels(nextLabels) // show the change straight away
    try {
      setError('')
      const saved = await setTaskLabels(
        taskId,
        nextLabels.map((label) => label.id)
      )
      setLabels(saved)
      onChanged()
    } catch (err) {
      setLabels(previous) // put it back
      setError(err.message)
    }
  }

  function isOnTask(label) {
    return labels.some((l) => l.id === label.id)
  }

    // Has the task reached the maximum number of labels?
  const isFull = labels.length >= MAX_LABELS

  function toggleLabel(label) {
    if (isOnTask(label)) {
      saveLabels(labels.filter((l) => l.id !== label.id))
    } else if (!isFull) {
      saveLabels([...labels, label])
    }
  }

  // ===== Create a new label from what was typed =====
  const typed = search.trim()
  const matches = projectLabels.filter((label) =>
    label.name.toLowerCase().includes(typed.toLowerCase())
  )
  const exactMatch = projectLabels.some(
    (label) => label.name.toLowerCase() === typed.toLowerCase()
  )

  async function handleCreate() {
        if (typed === '' || exactMatch) return
    if (isFull) {
      setError(`A task can have at most ${MAX_LABELS} labels. Remove one first.`)
      return
    }

    try {
      setBusy(true)
      setError('')
      const created = await createLabel(projectId, { name: typed, color: newColor })
      setProjectLabels((current) =>
        [...current, created].sort((a, b) => a.name.localeCompare(b.name))
      )
      setSearch('')
      await saveLabels([...labels, created]) // put it on the task too
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="label-picker" ref={boxRef}>
      {/* The task's labels (click × to remove) */}
      <div className="label-picker-current">
        {labels.map((label) => (
          <span key={label.id} className="label-removable">
            <LabelChip label={label} />
            <button
              type="button"
              className="label-remove"
              onClick={() => saveLabels(labels.filter((l) => l.id !== label.id))}
              aria-label={`Remove label ${label.name}`}
              title="Remove"
            >
              ×
            </button>
          </span>
        ))}

               {isFull && !open ? (
          <span className="label-max-note">Max {MAX_LABELS} labels</span>
        ) : (
          <button
            type="button"
            className="label-add-button"
            onClick={() => (open ? closeBox() : setOpen(true))}
            aria-expanded={open}
          >
            + Label
          </button>
        )}
      </div>

      {/* The small box */}
      {open && (
        <div
          className="label-box"
          // Esc closes only this box, not the whole task
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              event.stopPropagation()
              closeBox()
            }
          }}
        >
          <input
            type="text"
            className="label-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault() // don't submit the task form
                if (typed !== '' && !exactMatch) {
                  handleCreate()
                } else if (matches.length > 0) {
                  toggleLabel(matches[0])
                }
              }
            }}
            placeholder="Find or create a label"
            maxLength={30}
            aria-label="Find or create a label"
            autoFocus
          />

          {/* Existing labels: click to add / remove */}
          <ul className="label-options">
            {matches.map((label) => (
              <li key={label.id}>
                               <button
                  type="button"
                  className="label-option"
                  onClick={() => toggleLabel(label)}
                  disabled={isFull && !isOnTask(label)}
                  title={isFull && !isOnTask(label) ? `Max ${MAX_LABELS} labels` : undefined}
                >
                  <span className={isOnTask(label) ? 'label-check on' : 'label-check'}>
                    {isOnTask(label) ? '✓' : ''}
                  </span>
                  <LabelChip label={label} />
                </button>
              </li>
            ))}

            {matches.length === 0 && typed === '' && (
              <li className="label-empty">No labels yet. Type a name to create one.</li>
            )}
          </ul>

          {/* Create a new label */}
          {typed !== '' && !exactMatch && (
            <div className="label-create">
              <div className="label-colors" role="radiogroup" aria-label="Label colour">
                {LABEL_COLOR_NAMES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    aria-checked={newColor === color}
                    aria-label={color}
                    title={color}
                    className={newColor === color ? 'label-color selected' : 'label-color'}
                    style={{ background: LABEL_COLORS[color].text }}
                    onClick={() => setNewColor(color)}
                  />
                ))}
              </div>

              <button
                type="button"
                className="label-create-button"
                onClick={handleCreate}
                disabled={busy}
              >
                {busy ? 'Creating…' : 'Create'}{' '}
                <LabelChip label={{ name: typed, color: newColor }} />
              </button>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}
        </div>
      )}
    </div>
  )
}

export default LabelPicker