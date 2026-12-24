import { isOverdue, getTaskKey, getSubtaskProgress } from '../utils'
import Avatar from './Avatar'
import StatusSelect from './StatusSelect'
import { SortArrowIcon, TaskTypeIcon } from './Icons'
import { LabelList } from './Labels'

// The column headings (each one can be clicked to sort)
const HEADINGS = [
  { column: 'key', label: 'Key' },
  { column: 'title', label: 'Title' },
  { column: 'status', label: 'Status' },
  { column: 'dueDate', label: 'Due date', className: 'col-date' },
  { column: 'assignee', label: 'Assignee' },
]

// Jira-style list: one row per task
function ListView({ tasks, sort, onSortChange, onStatusChange, onTaskContextMenu, onOpenTask }) {
  return (
    <section className="list-panel">
      {/* Panel header */}
      <div className="list-panel-header">
        <h2>All tasks</h2>
        <span className="list-count">
          {tasks.length} task{tasks.length === 1 ? '' : 's'}
        </span>
      </div>

      {/* Column headings: click to sort ↑, click again for ↓ */}
      <div className="list-row list-head">
        {HEADINGS.map((heading) => {
          const active = sort !== null && sort.column === heading.column
          const direction = active ? sort.direction : null

          return (
            <button
              key={heading.column}
              type="button"
              className={['sort-header', heading.className ?? '', active ? 'active' : ''].join(' ')}
              onClick={() => onSortChange(heading.column)}
              title={`Sort by ${heading.label}`}
            >
              {heading.label}
              <SortArrowIcon direction={direction} />
            </button>
          )
        })}
      </div>

      {tasks.length === 0 && <p className="list-empty">No tasks yet</p>}

      {/* One row per task: click to open, right-click for options */}
      {tasks.map((task) => {
        const overdue = isOverdue(task)
        const progress = getSubtaskProgress(task)

        return (
          <div
            key={task.id}
            className={overdue ? 'list-row clickable-row is-overdue' : 'list-row clickable-row'}
            role="button"
            tabIndex={0}
            onClick={() => onOpenTask(task)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') onOpenTask(task)
            }}
            onContextMenu={(event) => onTaskContextMenu(event, task)}
          >
            <span className="list-key">
              <TaskTypeIcon type={task.type} />
              {getTaskKey(task)}
            </span>

            <span className="list-title">
              <span className="list-title-text">{task.title}</span>
                            <LabelList labels={task.labels} max={2} small />
              {progress.total > 0 && (
                <span className={progress.percent === 100 ? 'list-subtasks complete' : 'list-subtasks'}>
                  {progress.done}/{progress.total} done · {progress.percent}%
                </span>
              )}
              {task.attachmentCount > 0 && (
                <span className="list-files">
                  {task.attachmentCount} file{task.attachmentCount > 1 ? 's' : ''}
                </span>
              )}
            </span>

            <span>
              <StatusSelect
                status={task.status}
                onChange={(newStatus) => onStatusChange(task.id, newStatus)}
              />
            </span>

            <span className={overdue ? 'list-date col-date overdue' : 'list-date col-date'}>
              {task.dueDate}
              {overdue && <span className="overdue-pill">Overdue</span>}
            </span>

            <span className="list-assignee">
              <Avatar name={task.assigneeName} />
              <span className="list-assignee-name">
                {task.assigneeName || 'Unassigned'}
              </span>
            </span>
          </div>
        )
      })}
    </section>
  )
}

export default ListView