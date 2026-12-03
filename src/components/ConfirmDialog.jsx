import { useEffect } from 'react'

// "Are you sure?" pop-up
function ConfirmDialog({ title, message, confirmLabel, busy, onConfirm, onCancel }) {
  // Esc = Cancel
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])

  return (
    <div className="modal-overlay">
      <div
        className="modal modal-small"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-heading"
      >
        <div className="modal-header">
          <h2 id="confirm-heading" className="form-heading">
            {title}
          </h2>
        </div>

        <div className="modal-body">
          <p className="confirm-message">{message}</p>

          <div className="form-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onCancel}
              disabled={busy}
              autoFocus
            >
              Cancel
            </button>
            <button
              type="button"
              className="danger-button"
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? 'Deleting…' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ConfirmDialog