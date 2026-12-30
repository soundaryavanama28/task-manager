import { useEffect, useState } from 'react'
import {
  getProjects,
  getProject,
  getTasks,
  getMembers,
  changeTaskStatus,
  deleteTask,
} from './api'
import { getTaskKey, sortTasksBy } from './utils'
import UserMenu from './components/UserMenu'
import Sidebar from './components/Sidebar'
import BoardView from './components/BoardView'
import ListView from './components/ListView'
import FilterBar from './components/FilterBar'
import ProjectAvatarUpload from './components/ProjectAvatarUpload'
import CreateTaskModal from './components/CreateTaskModal'
import CreateProjectModal from './components/CreateProjectModal'
import EditProjectModal from './components/EditProjectModal'
import ManageMembersModal from './components/ManageMembersModal'
import TaskDetailsModal from './components/TaskDetailsModal'
import MyWorkPage from './components/MyWorkPage'
import ContextMenu from './components/ContextMenu'
import ConfirmDialog from './components/ConfirmDialog'
import { BoardIcon, ListIcon, EditIcon, UserPlusIcon } from './components/Icons'
import './App.css'

const CONNECTION_ERROR = 'Could not connect to the API. Is the API server running on port 4000?'

function App({ user, onLogout }) {
  // ===== Data from the API =====
  const [projects, setProjects] = useState([])          // each project includes its members
  const [allMembers, setAllMembers] = useState([])      // everyone in the team
  const [selectedProjectId, setSelectedProjectId] = useState(null)
  const [tasks, setTasks] = useState([])                // tasks of the selected project
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')

  // ===== Screen settings =====
  const [view, setView] = useState('home')                      // 'home' (My Work), 'board' or 'list'
  const [showCreate, setShowCreate] = useState(false)           // Create task pop-up
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [showEditProject, setShowEditProject] = useState(false)
  const [showMembers, setShowMembers] = useState(false)
  const [openTaskId, setOpenTaskId] = useState(null)            // task shown in the details pop-up

  // ===== Search and List sorting =====
  const [searchText, setSearchText] = useState('')
  const [listSort, setListSort] = useState(null) // { column, direction } or null = normal order

  // ===== Right-click menu and delete confirmation =====
  const [contextMenu, setContextMenu] = useState(null)   // { x, y, task } or null
  const [taskToDelete, setTaskToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // The full details of the selected project
  const selectedProject = projects.find((project) => project.id === selectedProjectId)

  // ===== Loaders =====
  async function loadProjects() {
    const projectList = await getProjects()
    const detailedProjects = await Promise.all(
      projectList.map((project) => getProject(project.id))
    )
    setProjects(detailedProjects)
    return detailedProjects
  }

  async function loadMembers() {
    setAllMembers(await getMembers())
  }

  async function loadTasks(projectId) {
    setTasks(await getTasks(projectId))
  }

  // When the app opens: load projects + team, and select the first project
  useEffect(() => {
    async function start() {
      try {
        const [projectList] = await Promise.all([loadProjects(), loadMembers()])
        if (projectList.length > 0) {
          setSelectedProjectId(projectList[0].id)
        }
        setLoadError('')
      } catch {
        setLoadError(CONNECTION_ERROR)
      } finally {
        setLoading(false)
      }
    }
    start()
  }, [])

  // Whenever the selected project changes: load its tasks
  useEffect(() => {
    if (selectedProjectId === null) return
    loadTasks(selectedProjectId).catch(() => setLoadError(CONNECTION_ERROR))
  }, [selectedProjectId])

  // ===== Search: which tasks are visible =====
  const search = searchText.trim().toLowerCase()

  const visibleTasks = tasks.filter((task) => {
    if (search === '') return true

    const assignee = (task.assigneeName ?? 'Unassigned').toLowerCase()

    return (
      task.title.toLowerCase().includes(search) ||
      task.description.toLowerCase().includes(search) ||
      getTaskKey(task).toLowerCase().includes(search) ||
      assignee.includes(search)
    )
  })

  // ===== List view: sorted by the clicked column (or normal order) =====
  const listTasks = listSort
    ? sortTasksBy(visibleTasks, listSort.column, listSort.direction)
    : visibleTasks

  // Click a heading: first click ↑ (asc), next click ↓ (desc), and so on
  function handleListSort(column) {
    setListSort((current) => {
      if (current && current.column === column) {
        return { column, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      }
      return { column, direction: 'asc' }
    })
  }

  // ===== Switch to another project (search and sorting go back to normal) =====
  function handleSelectProject(projectId) {
    if (projectId === selectedProjectId) return
    setTasks([])
    setActionError('')
    setContextMenu(null)
    setOpenTaskId(null)
    setSearchText('')
    setListSort(null)
    setSelectedProjectId(projectId)
  }

  // ===== Clicking a project in the sidebar (leaves My Work if needed) =====
  function handleSidebarProject(projectId) {
    if (view === 'home') setView('board')
    handleSelectProject(projectId)
  }

  // ===== Open a task from My Work: go to its project, then open it =====
  function handleOpenFromMyWork(projectId, taskId) {
    setView('board')
    handleSelectProject(projectId)
    setOpenTaskId(taskId)
  }

  // ===== Change a task's status (moves the task immediately) =====
  async function handleStatusChange(taskId, newStatus) {
    const previousTasks = tasks
    setActionError('')

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId ? { ...task, status: newStatus } : task
      )
    )

    try {
      await changeTaskStatus(taskId, newStatus)
    } catch (error) {
      setTasks(previousTasks)
      setActionError(`Could not change the status: ${error.message}`)
    }
  }

  // ===== Something about a task changed (created, edited, files…) =====
  async function handleTaskChanged() {
    await Promise.all([loadTasks(selectedProjectId), loadProjects()])
  }

  async function handleTaskCreated() {
    setShowCreate(false)
    await handleTaskChanged()
  }

  // ===== After a project is created: show it =====
  async function handleProjectCreated(projectId) {
    setShowCreateProject(false)
    await loadProjects()
    handleSelectProject(projectId)
  }

  // ===== After a project is edited or its picture changes =====
  // (tasks are reloaded too, because a new code changes every task key)
  async function handleProjectUpdated() {
    await Promise.all([loadProjects(), loadTasks(selectedProjectId)])
  }

  // ===== After members change: reload everything that may have changed =====
  async function handleMembersChanged() {
    await Promise.all([loadProjects(), loadMembers(), loadTasks(selectedProjectId)])
  }

  // ===== Right-click on a task =====
  function handleTaskContextMenu(event, task) {
    event.preventDefault()
    setContextMenu({ x: event.clientX, y: event.clientY, task })
  }

  // ===== "Delete" confirmed =====
  async function handleConfirmDelete() {
    const task = taskToDelete
    setActionError('')

    try {
      setDeleting(true)
      await deleteTask(task.id)
      setTasks((currentTasks) => currentTasks.filter((t) => t.id !== task.id))
      setTaskToDelete(null)
      setOpenTaskId(null)
      loadProjects()
    } catch (error) {
      setTaskToDelete(null)
      setActionError(`Could not delete ${getTaskKey(task)}: ${error.message}`)
    } finally {
      setDeleting(false)
    }
  }

  const ready = !loading && !loadError && selectedProject !== undefined

  return (
    <div className="layout">
      {/* ===== Left sidebar ===== */}
      <Sidebar
        view={view}
        onViewChange={setView}
        projects={projects}
        selectedProjectId={selectedProjectId}
        onSelectProject={handleSidebarProject}
        onCreateProject={() => setShowCreateProject(true)}
      />

      {/* ===== Main area ===== */}
      <main className="main">
        {view === 'home' ? (
          /* ===== My Work page ===== */
          <>
            <header className="page-header">
              <div className="top-bar">
                <p className="breadcrumb">Home / My Work</p>
                <UserMenu user={user} onLogout={onLogout} />
              </div>
            </header>
            <div className="page-content">
              <MyWorkPage user={user} onOpenTask={handleOpenFromMyWork} />
            </div>
          </>
        ) : (
        <>
        {/* Project header */}
        <header className="page-header">
          <div className="top-bar">
            <p className="breadcrumb">
              Projects / {selectedProject ? selectedProject.name : '…'}
            </p>

            {/* Who is logged in (click for Log out) */}
            <UserMenu user={user} onLogout={onLogout} />
          </div>

          <div className="title-row">
            {selectedProject ? (
              <div className="project-heading">
                {/* Round picture: click to upload */}
                <ProjectAvatarUpload project={selectedProject} onChanged={handleProjectUpdated} />

                <div className="project-heading-text">
                  <div className="project-title-line">
                    <h1>{selectedProject.name}</h1>
                    <button
                      type="button"
                      className="edit-project-button"
                      onClick={() => setShowEditProject(true)}
                      title="Edit project"
                      aria-label="Edit project"
                    >
                      <EditIcon />
                    </button>
                  </div>
                  <p className="project-subtitle">
                    {selectedProject.projectType} · {selectedProject.prefix}
                  </p>
                </div>
              </div>
            ) : (
              <h1>My Task Manager</h1>
            )}

            <div className="header-actions">
              <button
                type="button"
                className="add-members-button"
                onClick={() => setShowMembers(true)}
                disabled={!ready}
              >
                <UserPlusIcon />
                Add members
              </button>

              <button
                type="button"
                className="primary-button"
                onClick={() => setShowCreate(true)}
                disabled={!ready}
              >
                + Create task
              </button>
            </div>
          </div>

          {/* Tabs */}
          <nav className="tabs" aria-label="Views">
            <button
              type="button"
              className={view === 'board' ? 'tab active' : 'tab'}
              onClick={() => setView('board')}
            >
              <BoardIcon /> Board
            </button>
            <button
              type="button"
              className={view === 'list' ? 'tab active' : 'tab'}
              onClick={() => setView('list')}
            >
              <ListIcon /> List
            </button>
          </nav>
        </header>

        {/* Page content */}
        <div className="page-content">
          {loading && <p className="info-message">Loading…</p>}
          {loadError && <p className="error-message">{loadError}</p>}
          {actionError && <p className="error-message">{actionError}</p>}

          {!loading && !loadError && projects.length === 0 && (
            <div className="placeholder">
              No projects yet.{' '}
              <button
                type="button"
                className="primary-button"
                onClick={() => setShowCreateProject(true)}
              >
                + Create project
              </button>
            </div>
          )}

          {ready && (
            <FilterBar
              searchText={searchText}
              onSearchChange={setSearchText}
              onClear={() => setSearchText('')}
              visibleCount={visibleTasks.length}
              totalCount={tasks.length}
            />
          )}

          {ready && view === 'board' && (
            <BoardView
              tasks={visibleTasks}
              onStatusChange={handleStatusChange}
              onTaskContextMenu={handleTaskContextMenu}
              onOpenTask={(task) => setOpenTaskId(task.id)}
            />
          )}

          {ready && view === 'list' && (
            <ListView
              tasks={listTasks}
              sort={listSort}
              onSortChange={handleListSort}
              onStatusChange={handleStatusChange}
              onTaskContextMenu={handleTaskContextMenu}
              onOpenTask={(task) => setOpenTaskId(task.id)}
            />
          )}
        </div>
        </>
        )}
      </main>

      {/* ===== Pop-ups ===== */}
      {showCreate && selectedProject && (
        <CreateTaskModal
          projectId={selectedProject.id}
          projectName={selectedProject.name}
          members={selectedProject.members}
          onClose={() => setShowCreate(false)}
          onCreated={handleTaskCreated}
        />
      )}

      {showCreateProject && (
        <CreateProjectModal
          allMembers={allMembers}
          onClose={() => setShowCreateProject(false)}
          onCreated={handleProjectCreated}
        />
      )}

      {showEditProject && selectedProject && (
        <EditProjectModal
          project={selectedProject}
          onClose={() => setShowEditProject(false)}
          onSaved={handleProjectUpdated}
        />
      )}

      {showMembers && selectedProject && (
        <ManageMembersModal
          project={selectedProject}
          allMembers={allMembers}
          onClose={() => setShowMembers(false)}
          onChanged={handleMembersChanged}
        />
      )}

      {openTaskId !== null && selectedProject && (
        <TaskDetailsModal
          key={openTaskId}
          taskId={openTaskId}
          members={selectedProject.members}
          paused={taskToDelete !== null}
          onClose={() => setOpenTaskId(null)}
          onChanged={handleTaskChanged}
          onDeleteRequest={(task) => setTaskToDelete(task)}
          onOpenTask={(id) => setOpenTaskId(id)}
        />
      )}

      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          canDelete={contextMenu.task.canDelete}
          onDelete={() => setTaskToDelete(contextMenu.task)}
          onClose={() => setContextMenu(null)}
        />
      )}

      {taskToDelete && (
        <ConfirmDialog
          title="Delete task?"
          message={`${getTaskKey(taskToDelete)} "${taskToDelete.title}" and its attached files will be permanently deleted.`}
          confirmLabel="Delete"
          busy={deleting}
          onConfirm={handleConfirmDelete}
          onCancel={() => setTaskToDelete(null)}
        />
      )}
    </div>
  )
}

export default App