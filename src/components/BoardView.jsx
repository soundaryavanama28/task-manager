import { useState } from 'react'
import { COLUMNS, isOverdue, getTaskKey, getSubtaskProgress } from '../utils'
import Avatar from './Avatar'
import StatusSelect from './StatusSelect'
import { TaskTypeIcon } from './Icons'
import { LabelList } from './Labels'

// The Kanban board: one column per status.
// Cards can be dragged to another column to change their status.
function BoardView({ tasks, onStatusChange, onTaskContextMenu, onOpenTask }) {
  const [draggingId, setDraggingId] = useState(null)   // the card being dragged
  const [overColumn, setOverColumn] = useState(null)   // the column under the mouse

  function stopDragging() {
    setDraggingId(null)
    setOverColumn(null)
  }

  // A card was dropped on a column: change its status (if it moved)
  function handleDrop(event, columnStatus) {
    event.preventDefault()
    const taskId = Number(event.dataTransfer.getData('text/plain'))
    const task = tasks.find((t) => t.id === taskId)

    if (task && task.status !== columnStatus) {
      onStatusChange(task.id, columnStatus)
    }
    stopDragging()
  }

  return (
    <div className="board">
      {COLUMNS.map((column) => {
        const columnTasks = tasks.filter((task) => task.status === column.status)

        return (
          <section
            key={column.status}
            className={[
              'board-column',
              `column-${column.status}`,
              overColumn === column.status ? 'drop-target' : '',
            ].join(' ')}
            // Allow dropping here, and highlight the column under the mouse
            onDragOver={(event) => {
              if (draggingId === null) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'move'
              if (overColumn !== column.status) setOverColumn(column.status)
            }}
            onDragLeave={(event) => {
              // Only when the mouse really leaves the column (not just moves onto a card)
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setOverColumn(null)
              }
            }}
            onDrop={(event) => handleDrop(event, column.status)}
          >
            <h2 className="column-title">
              {column.label}
              <span className="count">{columnTasks.length}</span>
            </h2>

            <div className="column-cards">
              {columnTasks.length === 0 && (
                <p className="empty-message">
                  {draggingId !== null ? 'Drop here' : 'No tasks'}
                </p>
              )}

              {columnTasks.map((task) => {
                const overdue = isOverdue(task)
                const progress = getSubtaskProgress(task)

                return (
                  <article
                    key={task.id}
                    className={[
                      'task-card',
                      overdue ? 'is-overdue' : '',
                      draggingId === task.id ? 'is-dragging' : '',
                    ].join(' ')}
                    role="button"
                    tabIndex={0}
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.setData('text/plain', String(task.id))
                      event.dataTransfer.effectAllowed = 'move'
                      setDraggingId(task.id)
                    }}
                    onDragEnd={stopDragging}
                    onClick={() => onOpenTask(task)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') onOpenTask(task)
                    }}
                    onContextMenu={(event) => onTaskContextMenu(event, task)}
                  >
                    <span className="task-key">
                      <TaskTypeIcon type={task.type} />
                      {getTaskKey(task)}
                    </span>
                    <h3 className="card-title">{task.title}</h3>
                    
                    {/* Labels (first 3, then "+2") */}
                    {task.labels.length > 0 && (
                      <div className="card-labels">
                        <LabelList labels={task.labels} max={3} small />
                      </div>
                    )}

                    {task.description && (
                      <p className="card-description">{task.description}</p>
                    )}

                    {/* Progress of subtasks & bugs: "2/5 done" + a bar + 40% */}
                    {progress.total > 0 && (
                      <div
                        className={progress.percent === 100 ? 'card-progress complete' : 'card-progress'}
                        title={`${progress.done} of ${progress.total} subtasks & bugs done`}
                      >
                        <div className="card-progress-text">
                          <span>
                            {progress.done}/{progress.total} done
                          </span>
                          <span>{progress.percent}%</span>
                        </div>
                        <div className="card-progress-bar">
                          <span style={{ width: `${progress.percent}%` }} />
                        </div>
                      </div>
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