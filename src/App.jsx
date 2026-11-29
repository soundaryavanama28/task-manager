import { useState, useEffect } from 'react'
import './App.css'

function App() {
  // ===== The app's memory (state) =====

  // The list of all tasks (loaded from the browser's storage, if saved before)
  const [tasks, setTasks] = useState(() => {
    const savedTasks = localStorage.getItem('tasks')
    return savedTasks ? JSON.parse(savedTasks) : []
  })

  // What the user is currently typing
  const [taskTitle, setTaskTitle] = useState('')
  const [dueDate, setDueDate] = useState('')

  // The error message (empty means "no error")
  const [error, setError] = useState('')

    // ===== Edit mode memory =====
  // The id of the task being edited (null means "not editing anything")
  const [editingId, setEditingId] = useState(null)

  // What is currently in the edit boxes
  const [editTitle, setEditTitle] = useState('')
  const [editDueDate, setEditDueDate] = useState('')

  // Error message shown while editing
  const [editError, setEditError] = useState('')

    // ===== Save tasks to the browser whenever they change =====
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks))
  }, [tasks])

   // ===== Runs when the form is submitted (button click OR Enter key) =====
  function handleAddTask(event) {
    event.preventDefault() // stop the browser from reloading the page

    // 1. Check: is the task name empty?
    if (taskTitle.trim() === '') {
      setError('Please enter a task name.')
      return // stop here and don't add anything
    }

    // 2. Check: is the due date empty?
    if (dueDate === '') {
      setError('Please choose a due date.')
      return // stop here and don't add anything
    }

    // 3. Create the new task
    const newTask = {
      id: Date.now(),
      title: taskTitle.trim(),
      dueDate: dueDate,
      completed: false,
    }

    // 4. Add the new task to the end of the list
    setTasks([...tasks, newTask])

    // 5. Clear the input boxes and any old error message
    setTaskTitle('')
    setDueDate('')
    setError('')
  }

  // ===== Flips a task between Pending and Completed =====
  // Used by the Complete button and by the checkbox in Completed Tasks
  function handleToggleComplete(id) {
    const updatedTasks = tasks.map((task) => {
      if (task.id === id) {
        return { ...task, completed: !task.completed }
      }
      return task
    })

    setTasks(updatedTasks)
  }

  // ===== Runs when a task's Delete button is clicked =====
  function handleDeleteTask(id) {
    // Keep every task EXCEPT the one with this id
    const remainingTasks = tasks.filter((task) => task.id !== id)
    setTasks(remainingTasks)
  }

    // ===== Edit: start editing a task =====
  function handleStartEdit(task) {
    setEditingId(task.id)          // remember which task is being edited
    setEditTitle(task.title)       // fill the edit boxes with the current values
    setEditDueDate(task.dueDate)
    setEditError('')
  }

  // ===== Edit: cancel without saving =====
  function handleCancelEdit() {
    setEditingId(null)             // no task is being edited anymore
    setEditTitle('')
    setEditDueDate('')
    setEditError('')
  }

  // ===== Edit: save the changes =====
  function handleSaveEdit(event) {
    event.preventDefault() // stop the browser from reloading the page

    // 1. Check: is the task name empty?
    if (editTitle.trim() === '') {
      setEditError('Please enter a task name.')
      return
    }

    // 2. Check: is the due date empty?
    if (editDueDate === '') {
      setEditError('Please choose a due date.')
      return
    }

    // 3. Update only the task being edited
    const updatedTasks = tasks.map((task) => {
      if (task.id === editingId) {
        return { ...task, title: editTitle.trim(), dueDate: editDueDate }
      }
      return task
    })
    setTasks(updatedTasks)

    // 4. Leave edit mode and clear the edit boxes
    handleCancelEdit()
  }

  // ===== Sorting rule: earliest due date first, no date last =====
  function compareByDueDate(a, b) {
    if (a.dueDate === '' && b.dueDate === '') return 0  // both have no date: keep order
    if (a.dueDate === '') return 1                       // a has no date: a goes after b
    if (b.dueDate === '') return -1                      // b has no date: a goes before b
    return a.dueDate.localeCompare(b.dueDate)            // both have dates: earlier first
  }

  // ===== Split tasks into two groups =====
  const pendingTasks = tasks
    .filter((task) => !task.completed)
    .sort(compareByDueDate)
  const completedTasks = tasks.filter((task) => task.completed)

    // ===== Overdue check =====
  // Today's date in the same format as our due dates: "YYYY-MM-DD"
  const today = new Date().toLocaleDateString('en-CA')

  // A task is overdue if it has a due date that is before today
  function isOverdue(task) {
    return task.dueDate !== '' && task.dueDate < today
  }

  return (
    <div className="app">
      {/* ===== Heading ===== */}
      <header className="app-header">
        <h1>My Task Manager</h1>
        <p className="subtitle">Stay organized, one task at a time.</p>
      </header>

          {/* ===== Add a new task ===== */}
      <form className="task-form" onSubmit={handleAddTask}>
        <input
          type="text"
          className="task-input"
          placeholder="What do you need to do?"
          value={taskTitle}
          onChange={(event) => setTaskTitle(event.target.value)}
        />
        <input
          type="date"
          className="date-input"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              handleAddTask(event)
            }
          }}
        />
        <button type="submit" className="add-button">
          Add Task
        </button>
      </form>

      {/* ===== Validation message ===== */}
      {error && <p className="error-message">{error}</p>}

      {/* ===== Task lists ===== */}
      <div className="task-sections">
        {/* Pending tasks */}
        <section className="task-section">
          <h2>
            Pending Tasks <span className="count">{pendingTasks.length}</span>
          </h2>

                    {pendingTasks.length === 0 && (
            <p className="empty-message">No pending tasks. Add one above!</p>
          )}
          <ul className="task-list">
                        {pendingTasks.map((task) =>
              editingId === task.id ? (
                /* ===== EDIT MODE: this task is being edited ===== */
                <li key={task.id} className="task-item">
                  <form className="edit-form" onSubmit={handleSaveEdit}>
                    <input
                      type="text"
                      className="task-input"
                      value={editTitle}
                      onChange={(event) => setEditTitle(event.target.value)}
                      autoFocus
                    />
                    <input
                      type="date"
                      className="date-input"
                      value={editDueDate}
                      onChange={(event) => setEditDueDate(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          handleSaveEdit(event)
                        }
                      }}
                    />
                    <div className="task-actions">
                      <button type="submit" className="complete-button">
                        Save
                      </button>
                      <button
                        type="button"
                        className="cancel-button"
                        onClick={handleCancelEdit}
                      >
                        Cancel
                      </button>
                    </div>
                    {editError && <p className="edit-error">{editError}</p>}
                  </form>
                </li>
              ) : (
                /* ===== NORMAL MODE: show the task as usual ===== */
                <li key={task.id} className="task-item">
                  <div className="task-details">
                                       <div className="title-row">
                      <span className="task-title">{task.title}</span>
                      <button
                        type="button"
                        className="edit-icon-button"
                        onClick={() => handleStartEdit(task)}
                        title="Edit task"
                        aria-label="Edit task"
                      >
                        <svg
                          width="15"
                          height="15"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                        </svg>
                      </button>
                    </div>
                    {task.dueDate && (
                      <span className={isOverdue(task) ? 'task-date overdue' : 'task-date'}>
                        Due: {task.dueDate}
                        {isOverdue(task) && ' (Overdue)'}
                      </span>
                    )}
                  </div>
                  <div className="task-actions">
                    <button
                      type="button"
                      className="complete-button"
                      onClick={() => handleToggleComplete(task.id)}
                    >
                      Complete
                    </button>
                    <button
                      type="button"
                      className="delete-button"
                      onClick={() => handleDeleteTask(task.id)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              )
            )}
          </ul>
        </section>

        {/* Completed tasks */}
        <section className="task-section">
          <h2>
            Completed Tasks <span className="count">{completedTasks.length}</span>
          </h2>

                    {completedTasks.length === 0 && (
            <p className="empty-message">No completed tasks yet.</p>
          )}
          <ul className="task-list">
            {completedTasks.map((task) => (
              <li key={task.id} className="task-item completed">
                <input
                  type="checkbox"
                  className="task-checkbox"
                  checked={task.completed}
                  onChange={() => handleToggleComplete(task.id)}
                />
                <div className="task-details">
                  <span className="task-title">{task.title}</span>
                  {task.dueDate && (
                    <span className="task-date">Due: {task.dueDate}</span>
                  )}
                </div>
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => handleDeleteTask(task.id)}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default App