import ProjectAvatar from './ProjectAvatar'
import { BoardIcon, ListIcon, LogoIcon, PlusIcon } from './Icons'

// Left sidebar: logo, views, and the list of projects
function Sidebar({ view, onViewChange, projects, selectedProjectId, onSelectProject, onCreateProject }) {
  return (
    <aside className="sidebar">
      {/* App logo and name */}
      <div className="sidebar-brand">
        <span className="brand-logo">
          <LogoIcon />
        </span>
        <span>Task Manager</span>
      </div>

      {/* View links */}
      <p className="sidebar-section">Planning</p>
      <button
        type="button"
        className={view === 'board' ? 'nav-item active' : 'nav-item'}
        onClick={() => onViewChange('board')}
      >
        <BoardIcon /> Board
      </button>
      <button
        type="button"
        className={view === 'list' ? 'nav-item active' : 'nav-item'}
        onClick={() => onViewChange('list')}
      >
        <ListIcon /> List
      </button>

      {/* Projects heading with a + button */}
      <div className="sidebar-section-row">
        <p className="sidebar-section">Projects</p>
        <button
          type="button"
          className="icon-button"
          onClick={onCreateProject}
          aria-label="Create project"
          title="Create project"
        >
          <PlusIcon />
        </button>
      </div>

      {projects.length === 0 && <p className="sidebar-empty">No projects yet</p>}

      {/* One row per project: picture/icon, name, and short label */}
      {projects.map((project) => (
        <div
          key={project.id}
          className={project.id === selectedProjectId ? 'project-item selected' : 'project-item'}
        >
          <button
            type="button"
            className="project-name-button"
            onClick={() => onSelectProject(project.id)}
            title={`${project.name} (${project.prefix})`}
          >
            <ProjectAvatar project={project} size="small" />
            <span className="project-text">
              <span className="project-name">{project.name}</span>
              <span className="project-label">{project.projectType}</span>
            </span>
          </button>
        </div>
      ))}
    </aside>
  )
}

export default Sidebar