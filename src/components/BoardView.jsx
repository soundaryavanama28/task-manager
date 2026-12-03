import { COLUMNS, isOverdue, getTaskKey } from '../utils'
import Avatar from './Avatar'
import StatusSelect from './StatusSelect'
import { TaskTypeIcon } from './Icons'

// The Kanban board: one column per status
function BoardView({ tasks, onStatusChange, onTaskContextMenu, onOpenTask }) {
  return (
    <div className="board">
      {COLUMNS.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.status)

        return (
          <section
            key={column.status}
            className={`board-column column-${column.status}`}
          >
            <h2 className="column-title">
              {column.label}
              <span className="count">{columnTasks.length}</span>
            </h2>

            <div className="column-cards">
              {columnTasks.length === 0 && (
                <p className="empty-message">No tasks</p>
              )}

              {columnTasks.map((task) => {
                const overdue = isOverdue(task)

                return (
                  <article
                    key={task.id}
                    className={overdue ? 'task-card is-overdue' : 'task-card'}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenTask(task)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') onOpenTask(task)
                    }}
                    onContextMenu={(event) => onTaskContextMenu(event, task)}
                  >
                    <span className="task-key">
                      <TaskTypeIcon />
                      {getTaskKey(task)}
                    </span>
                    <h3 className="card-title">{task.title}</h3>

                    {task.description && (
                      <p className="card-description">{task.description}</p>
                    )}

                    <StatusSelect
                      status={task.status}
                      onChange={(newStatus) => onStatusChange(task.id, newStatus)}
                    />

                    <div className="card-footer">
                      <span className={overdue ? 'card-date overdue' : 'card-date'}>
                        Due {task.dueDate}
                        {overdue && ' · Overdue'}
                      </span>

                      {task.attachmentCount > 0 && (
                        <span className="card-attachments">
                          {task.attachmentCount} file{task.attachmentCount > 1 ? 's' : ''}
                        </span>
                      )}

                      <Avatar name={task.assigneeName} />
                    </div>
                  </article>
                )
              })}
            </div>
          </section>
        )
      })}
    </div>
  )
}

export default BoardView