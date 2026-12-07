import { useEffect, useRef, useState } from 'react'
import { searchPeople } from '../api'
import Avatar from './Avatar'
import { SearchIcon } from './Icons'

// Outlook-style search bar: type, click people to select them (chips), then "Add"
function PeoplePicker({ existingEmails, onAdd }) {
  const [query, setQuery] = useState('')            // what is typed in the bar
  const [suggestions, setSuggestions] = useState([]) // people shown under the bar
  const [selected, setSelected] = useState([])       // chosen people (chips)
  const [open, setOpen] = useState(false)            // is the suggestion list showing?
  const [highlight, setHighlight] = useState(0)      // suggestion picked by ↑ ↓ keys
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [adding, setAdding] = useState(false)

  const wrapperRef = useRef(null)
  const inputRef = useRef(null)

  // Load suggestions a moment after typing stops (not on every key)
  useEffect(() => {
    if (!open) return
    let ignore = false

    const timer = setTimeout(async () => {
      try {
        setLoading(true)
        const people = await searchPeople(query.trim())
        if (!ignore) {
          setSuggestions(people)
          setHighlight(0)
          setError('')
        }
      } catch (err) {
        if (!ignore) setError(err.message)
      } finally {
        if (!ignore) setLoading(false)
      }
    }, 250)

    return () => {
      ignore = true
      clearTimeout(timer)
    }
  }, [query, open])

  // Clicking anywhere outside the bar closes the suggestion list
  useEffect(() => {
    if (!open) return

    function handleMouseDown(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleMouseDown)
    return () => document.removeEventListener('mousedown', handleMouseDown)
  }, [open])

  // ===== Helpers =====
  const selectedEmails = selected.map((person) => person.email.toLowerCase())

  function isInProject(person) {
    return existingEmails.includes(person.email.toLowerCase())
  }

  function isSelected(person) {
    return selectedEmails.includes(person.email.toLowerCase())
  }

  function selectPerson(person) {
    if (isInProject(person) || isSelected(person)) return
    setSelected((current) => [...current, person])
    setQuery('')
    inputRef.current.focus()
  }

  function removePerson(email) {
    setSelected((current) => current.filter((person) => person.email !== email))
  }

  // Keyboard: ↑ ↓ to move, Enter to pick, Esc to close, Backspace to remove last chip
  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setHighlight((current) => Math.min(current + 1, suggestions.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setHighlight((current) => Math.max(current - 1, 0))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (open && suggestions[highlight]) {
        selectPerson(suggestions[highlight])
      }
    } else if (event.key === 'Escape' && open) {
      event.stopPropagation() // close only the list, not the whole pop-up
      setOpen(false)
    } else if (event.key === 'Backspace' && query === '' && selected.length > 0) {
      setSelected((current) => current.slice(0, -1))
    }
  }

  // "Add" button: add everyone selected, then clear the bar
  async function handleAdd() {
    setAdding(true)
    const succeeded = await onAdd(selected)
    setAdding(false)
    if (succeeded) {
      setSelected([])
      setQuery('')
    }
  }

  return (
    <div className="picker-row">
      <div className="picker-field" ref={wrapperRef}>
        {/* The bar: chips + typing area */}
        <div
          className={open ? 'picker-bar focused' : 'picker-bar'}
          onClick={() => inputRef.current.focus()}
        >
          <SearchIcon />

          {selected.map((person) => (
            <span key={person.email} className="picker-chip">
              {person.name}
              <button
                type="button"
                className="chip-remove"
                onClick={(event) => {
                  event.stopPropagation()
                  removePerson(person.email)
                }}
                aria-label={`Remove ${person.name}`}
              >
                ×
              </button>
            </span>
          ))}

          <input
            ref={inputRef}
            type="text"
            className="picker-input"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setOpen(true)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={selected.length === 0 ? 'Search people by name or email' : ''}
            role="combobox"
            aria-label="Search people"
            aria-expanded={open}
            aria-controls="people-suggestions"
            aria-autocomplete="list"
          />
        </div>

        {/* Suggestions under the bar */}
        {open && (
          <ul className="picker-suggestions" id="people-suggestions" role="listbox">
            {loading && suggestions.length === 0 && (
              <li className="picker-message">Searching…</li>
            )}
            {error && <li className="picker-message error">{error}</li>}
            {!loading && !error && suggestions.length === 0 && (
              <li className="picker-message">No people found</li>
            )}

            {suggestions.map((person, index) => {
              const inProject = isInProject(person)
              const chosen = isSelected(person)
              const classes = [
                'picker-option',
                index === highlight ? 'highlighted' : '',
                inProject || chosen ? 'disabled' : '',
              ].join(' ')

              return (
                <li
                  key={person.email}
                  className={classes}
                  role="option"
                  aria-selected={chosen}
                  aria-disabled={inProject}
                  onMouseDown={(event) => event.preventDefault()} // keep the cursor in the bar
                  onClick={() => selectPerson(person)}
                  onMouseEnter={() => setHighlight(index)}
                >
                  <Avatar name={person.name} />
                  <span className="person-text">
                    <span>{person.name}</span>
                    <span className="person-email">{person.email}</span>
                  </span>
                  {inProject && <span className="picker-tag">Already in project</span>}
                  {!inProject && chosen && <span className="picker-tag selected">✓ Selected</span>}
                </li>
              )
            })}
          </ul>
        )}
      </div>

      <button
        type="button"
        className="primary-button"
        onClick={handleAdd}
        disabled={selected.length === 0 || adding}
      >
        {adding ? 'Adding…' : 'Add'}
      </button>
    </div>
  )
}

export default PeoplePicker