// ===== Shared helpers used by several components =====

// The four statuses / board columns
export const COLUMNS = [
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'in_review', label: 'In Review' },
  { status: 'done', label: 'Done' },
]

// Types a person can choose for an item inside a task
export const CHILD_TYPES = [
  { value: 'subtask', label: 'Subtask' },
  { value: 'bug', label: 'Bug' },
]
// Types a person can choose when creating a task
export const TASK_TYPES = [
  { value: 'task', label: 'Task' },
  { value: 'bug', label: 'Bug' },
]
// Short prefix for task keys, like Jira's "PECC"
export const TASK_PREFIX = 'TM'

// Task 7 -> "TM-7"
export function getTaskKey(task) {
  return `${task.projectPrefix ?? TASK_PREFIX}-${task.number ?? task.id}`
}

// Today's date as "YYYY-MM-DD" (same format as due dates)
export const today = new Date().toLocaleDateString('en-CA')

// A task is overdue if it is not done and its due date has passed
// (subtasks and bugs without a due date are never overdue)
export function isOverdue(task) {
  return task.status !== 'done' && task.dueDate !== '' && task.dueDate < today
}

// "2026-12-28" -> "28 Dec" (short date for small spaces)
export function formatShortDate(date) {
  if (!date) return ''
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  })
}

// "soundarya V" -> "SV"
export function getInitials(name) {
  return name
    .split(' ')
    .filter((part) => part !== '')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}
// 52000 -> "51 KB", 2500000 -> "2.4 MB"
export function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// "report.final.pdf" -> "PDF"
export function getFileExtension(name) {
  const parts = name.split('.')
  return parts.length > 1 ? parts.pop().toUpperCase() : 'FILE'
}
// ===== Sorting (List view column headings) =====
const STATUS_ORDER = COLUMNS.map((column) => column.status)

// Returns a NEW sorted list. column: 'key' | 'title' | 'status' | 'dueDate' | 'assignee'
export function sortTasksBy(tasks, column, direction) {
  const factor = direction === 'desc' ? -1 : 1

  return [...tasks].sort((a, b) => {
    // Unassigned tasks always go last when sorting by assignee
    if (column === 'assignee') {
      if (!a.assigneeName && b.assigneeName) return 1
      if (a.assigneeName && !b.assigneeName) return -1
    }

    let result = 0
    switch (column) {
      case 'key':
        result = (a.number ?? a.id) - (b.number ?? b.id)
        break
      case 'title':
        result = a.title.localeCompare(b.title)
        break
      case 'status':
        result = STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status)
        break
      case 'dueDate':
        result = a.dueDate.localeCompare(b.dueDate)
        break
      case 'assignee':
        result = (a.assigneeName ?? '').localeCompare(b.assigneeName ?? '')
        break
    }

    return result * factor // flip the order for "desc"
  })
}
// ===== Projects =====

// Suggestions for the short project label (you can also type your own)
export const PROJECT_TYPES = [
  'Software project',
  'Website project',
  'Mobile app project',
  'Data & reporting project',
  'Marketing project',
  'Business project',
  'Design project',
]

// Suggest a code from the name: "Mobile App" -> "MA", "Website" -> "WEB"
export function suggestPrefix(name) {
  const words = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(' ')
    .filter((word) => word !== '')

  if (words.length === 0) return ''
  if (words.length === 1) return words[0].slice(0, 3)
  return words.map((word) => word[0]).join('').slice(0, 4)
}

// Each project gets its own colour (used when it has no picture)
const PROJECT_COLORS = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#db2777', '#7c3aed', '#2563eb', '#dc2626']

export function getProjectColor(project) {
  return PROJECT_COLORS[project.id % PROJECT_COLORS.length]
}

// Progress of the subtasks & bugs inside a task: { done, total, percent } (percent 0–100)
export function getSubtaskProgress(task) {
  const total = task.subtaskTotal ?? 0
  const done = task.subtaskDone ?? 0
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) }
}
// The database saves times in UTC like "2026-12-15 12:01:33".
// This turns it into "Just now", "5 minutes ago", "Yesterday" or a date.
export function formatTimeAgo(savedTime) {
  const time = new Date(savedTime.replace(' ', 'T') + 'Z')
  const minutes = Math.floor((Date.now() - time.getTime()) / 60000)

  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  if (hours < 48) return 'Yesterday'

  return time.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}