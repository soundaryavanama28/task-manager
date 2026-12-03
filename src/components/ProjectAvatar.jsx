import { getAssetUrl } from '../api'
import { getProjectColor } from '../utils'
import { ProjectIcon } from './Icons'

// Round project picture, or a coloured circle with the project icon
// size: 'small' (sidebar) or 'large' (header)
function ProjectAvatar({ project, size = 'small' }) {
  if (project.avatarPath) {
    return (
      <img
        className={`project-avatar ${size}`}
        src={getAssetUrl(project.avatarPath)}
        alt=""
      />
    )
  }

  return (
    <span
      className={`project-avatar ${size}`}
      style={{ background: getProjectColor(project) }}
      aria-hidden="true"
    >
      <ProjectIcon size={size === 'large' ? 22 : 13} />
    </span>
  )
}

export default ProjectAvatar