import { useEffect, useState } from 'react'
import { getMyWork } from '../api'
import { COLUMNS, getTaskKey, today, formatShortDate, formatTimeAgo } from '../utils'
import { TaskTypeIcon } from './Icons'

// "YYYY-MM-DD" for a day that is `days` days from today
function addDays(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toLocaleDateString('en-CA')
}

// "Good morning" / "Good afternoon" / "Good evening"
function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function getStatusLabel(status) {
  return COLUMNS.find((column) => column.status === status)?.label ?? status
}

// One row in "My tasks"
function MyTaskRow({ task, onOpen }) {
  const overdue = task.dueDate !== '' && task.dueDate < today

  return (
    <li>
      <button type="button" className="mywork-task" onClick={() => onOpen(task.projectId, task.id)}>
        <TaskTypeIcon type={task.type} />
        <span className="mywork-key">{getTaskKey(task)}</span>

        <span className="mywork-title">
          {task.title}
          {task.parentTitle && <span className="mywork-parent">in {task.parentTitle}</span>}
        </span>

        <span className="mywork-project">{task.projectName}</span>
        <span className={`mywork-status status-${task.status}`}>{getStatusLabel(task.status)}</span>
        <span className={overdue ? 'mywork-due overdue' : 'mywork-due'}>
          {task.dueDate === '' ? '—' : formatShortDate(task.dueDate)}
        </span>
      </button>
    </li>
  )
}

// A titled group of tasks (only shown when it has tasks)
function TaskGroup({ title, tasks, onOpen, tone }) {
  if (tasks.length === 0) return null

  return (
    <div className="mywork-group">
      <h3 className={`mywork-group-title ${tone ?? ''}`}>
        {title} <span className="mywork-count">{tasks.length}</span>
      </h3>
      <ul className="mywork-task-list">
        {tasks.map((task) => (
          <MyTaskRow key={task.id} task={task} onOpen={onOpen} />
        ))}
      </ul>
    </div>
  )
}

// "My Work" home page: my open tasks across all projects, numbers, and mentions.
// onOpenTask(projectId, taskId) opens the task in its project.
function MyWorkPage({ user, onOpenTask }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyWork()
      .then(setData)
      .catch((err) => setError(err.message))
  }, [])

  if (error) return <p className="error-message">{error}</p>
  if (data === null) return <p className="info-message">Loading…</p>

  const weekEnd = addDays(7)
  const tasks = data.tasks

  // Split my tasks into groups by due date
  const overdue = tasks.filter((task) => task.dueDate !== '' && task.dueDate < today)
  const dueToday = tasks.filter((task) => task.dueDate === today)
  const thisWeek = tasks.filter((task) => task.dueDate > today && task.dueDate <= weekEnd)
  const later = tasks.filter((task) => task.dueDate === '' || task.dueDate > weekEnd)

  const firstName = user.name.split(' ')[0]

  return (
    <div className="mywork">
      <div className="mywork-hello">
        <h1>
          {getGreeting()}, {firstName} 👋
        </h1>
        <p className="project-subtitle">Here's everything on your plate across all projects.</p>
      </div>

      {/* ----- Numbers ----- */}
      <div className="mywork-stats">
        <div className="mywork-stat">
          <span className="mywork-stat-number">{tasks.length}</span>
          <span className="mywork-stat-label">Open items</span>
        </div>
        <div className="mywork-stat danger">
          <span className="mywork-stat-number">{overdue.length}</span>
          <span className="mywork-stat-label">Overdue</span>
        </div>
        <div className="mywork-stat warning">
          <span className="mywork-stat-number">{dueToday.length + thisWeek.length}</span>
          <span className="mywork-stat-label">Due this week</span>
        </div>
        <div className="mywork-stat success">
          <span className="mywork-stat-number">{data.doneThisWeek}</span>
          <span className="mywork-stat-label">Done in last 7 days</span>
        </div>
      </div>

      <div className="mywork-columns">
        {/* ----- My tasks ----- */}
        <section className="mywork-card">
          <h2>My tasks</h2>

          {tasks.length === 0 && (
            <p className="form-hint">Nothing assigned to you right now. Enjoy! 🎉</p>
          )}

          <TaskGroup title="Overdue" tone="danger" tasks={overdue} onOpen={onOpenTask} />
          <TaskGroup title="Due today" tone="warning" tasks={dueToday} onOpen={onOpenTask} />
          <TaskGroup title="This week" tasks={thisWeek} onOpen={onOpenTask} />
          <TaskGroup title="Later / no due date" tasks={later} onOpen={onOpenTask} />
        </section>

        {/* ----- Mentions ----- */}
        <section className="mywork-card">
          <h2>Mentions</h2>

          {data.mentions.length === 0 && (
            <p className="form-hint">When someone writes @{user.name} in a comment, it shows here.</p>
          )}

          <ul className="mywork-mentions">
            {data.mentions.map((mention) => (
              <li key={mention.id}>
                <button
                  type="button"
                  className="mywork-mention"
                  onClick={() => onOpenTask(mention.projectId, mention.taskId)}
                >
                  <span className="mywork-mention-head">
                    <strong>{mention.authorName}</strong> mentioned you in{' '}
                    <strong>{getTaskKey(mention)}</strong>
                    <span className="comment-time">{formatTimeAgo(mention.createdAt)}</span>
                  </span>
                  <span className="mywork-mention-task">{mention.taskTitle}</span>
                  <span className="mywork-mention-body">{mention.body}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default MyWorkPage