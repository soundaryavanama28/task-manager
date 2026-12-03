import { useRef, useState } from 'react'
import { uploadProjectAvatar } from '../api'
import ProjectAvatar from './ProjectAvatar'
import { CameraIcon } from './Icons'

const MAX_SIZE = 2 * 1024 * 1024 // 2 MB

// Round project picture in the header: click to upload a new one
function ProjectAvatarUpload({ project, onChanged }) {
  const fileInputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleFileChosen(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please choose an image.')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('Picture is too large (maximum 2 MB).')
      return
    }

    try {
      setBusy(true)
      setError('')
      await uploadProjectAvatar(project.id, file)
      await onChanged()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="avatar-upload-wrap">
      <button
        type="button"
        className={busy ? 'avatar-upload busy' : 'avatar-upload'}
        onClick={() => fileInputRef.current.click()}
        disabled={busy}
        title="Change project picture"
        aria-label="Change project picture"
      >
        <ProjectAvatar project={project} size="large" />
        <span className="avatar-upload-overlay">
          <CameraIcon />
        </span>
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={handleFileChosen}
        hidden
      />

      {error && <span className="avatar-upload-error">{error}</span>}
    </div>
  )
}

export default ProjectAvatarUpload