import { useEffect } from 'react'
import { TrashIcon } from './Icons'

const MENU_WIDTH = 180
const MENU_HEIGHT = 50

// Small menu that appears where the user right-clicked
function ContextMenu({ x, y, onDelete, onClose }) {
  // Close the menu on: any click, Esc, scrolling, or resizing the window
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('click', onClose)
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', onClose)
    window.addEventListener('scroll', onClose, true)

    return () => {
      window.removeEventListener('click', onClose)
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', onClose)
      window.removeEventListener('scroll', onClose, true)
    }
  }, [onClose])

  // Keep the menu inside the window (near the right or bottom edge)
  const left = Math.min(x, window.innerWidth - MENU_WIDTH - 8)
  const top = Math.min(y, window.innerHeight - MENU_HEIGHT - 8)

  return (
    <div
      className="context-menu"
      style={{ left, top }}
      role="menu"
      onContextMenu={(event) => event.preventDefault()}
    >
      <button
        type="button"
        className="context-menu-item danger"
        role="menuitem"
        onClick={onDelete}
      >
        <TrashIcon /> Delete task
      </button>
    </div>
  )
}

export default ContextMenu