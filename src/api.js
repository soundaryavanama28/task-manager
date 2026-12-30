// ===== Where the API lives =====
const API_ORIGIN = 'http://localhost:4000'
const API_URL = `${API_ORIGIN}/api`

// Turns "/api/projects/1/avatar?v=…" into a full web address
export function getAssetUrl(assetPath) {
  return `${API_ORIGIN}${assetPath}`
}

// ===== Login "pass" (session token), saved in the browser =====
const TOKEN_KEY = 'taskManagerToken'

export function getSavedToken() {
  return localStorage.getItem(TOKEN_KEY) ?? ''
}

function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// What to do when the API says "Please log in" (set by AuthGate)
let handleLoggedOut = () => {}

export function setLoggedOutHandler(handler) {
  handleLoggedOut = handler
}

// The header that shows our pass to the API
function authHeaders() {
  const token = getSavedToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ===== One helper used by every request =====
async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
  })

  // The pass is missing or expired: go back to the login screen
  if (response.status === 401 && !path.startsWith('/auth/')) {
    clearToken()
    handleLoggedOut()
  }

  // 204 = success with nothing to send back (used after delete)
  if (response.status === 204) {
    return null
  }

  const data = await response.json()

  // If the API replied with an error (400, 401, 404, 409...), pass its message on
  if (!response.ok) {
    const error = new Error(data.error || 'Something went wrong.')
    error.status = response.status
    throw error
  }

  return data
}

// ===== Login =====
export async function register(name, email, password) {
  const data = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  })
  saveToken(data.token)
  return data.user
}

export async function login(email, password) {
  const data = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  saveToken(data.token)
  return data.user
}

export async function getCurrentUser() {
  const data = await request('/auth/me')
  return data.user
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' })
  } finally {
    clearToken()
  }
}

// ===== Projects =====
export function getProjects() {
  return request('/projects')
}

export function getProject(id) {
  return request(`/projects/${id}`)
}

export function createProject(project) {
  return request('/projects', { method: 'POST', body: JSON.stringify(project) })
}

export function deleteProject(id) {
  return request(`/projects/${id}`, { method: 'DELETE' })
}

export function addProjectMember(projectId, memberId) {
  return request(`/projects/${projectId}/members`, {
    method: 'POST',
    body: JSON.stringify({ memberId }),
  })
}

export function removeProjectMember(projectId, memberId) {
  return request(`/projects/${projectId}/members/${memberId}`, { method: 'DELETE' })
}

// ===== Tasks =====
export function getTasks(projectId) {
  return request(projectId ? `/tasks?projectId=${projectId}` : '/tasks')
}

export function getTask(id) {
  return request(`/tasks/${id}`)
}

export function createTask(task) {
  return request('/tasks', { method: 'POST', body: JSON.stringify(task) })
}

export function updateTask(id, task) {
  return request(`/tasks/${id}`, { method: 'PUT', body: JSON.stringify(task) })
}

export function changeTaskStatus(id, status) {
  return request(`/tasks/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function deleteTask(id) {
  return request(`/tasks/${id}`, { method: 'DELETE' })
}

// ===== Team members (everyone, across all projects) =====
export function getMembers() {
  return request('/members')
}

export function createMember(member) {
  return request('/members', { method: 'POST', body: JSON.stringify(member) })
}

export function deleteMember(id) {
  return request(`/members/${id}`, { method: 'DELETE' })
}

// ===== Attachments (documents) =====

// Upload one file to a task.
// Files are sent as "form data" (not JSON), so this uses fetch directly.
export async function uploadAttachment(taskId, file) {
  const formData = new FormData()
  formData.append('file', file)

  const response = await fetch(`${API_URL}/tasks/${taskId}/attachments`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Upload failed.')
  }
  return data
}

export function deleteAttachment(id) {
  return request(`/attachments/${id}`, { method: 'DELETE' })
}

// The web address that downloads a file
// (a link can't send headers, so the pass goes in the address)
export function getDownloadUrl(id) {
  return `${API_URL}/attachments/${id}/download?token=${encodeURIComponent(getSavedToken())}`
}

// ===== Edit project and project picture =====
export function updateProject(id, project) {
  return request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(project) })
}

export async function uploadProjectAvatar(projectId, file) {
  const formData = new FormData()
  formData.append('avatar', file)

  const response = await fetch(`${API_URL}/projects/${projectId}/avatar`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.error || 'Upload failed.')
  }
  return data
}

export function deleteProjectAvatar(projectId) {
  return request(`/projects/${projectId}/avatar`, { method: 'DELETE' })
}

// ===== People search (from DOS) =====
export function searchPeople(search) {
  return request(`/directory/people?search=${encodeURIComponent(search)}`)
}

// Add several people to a project in one go
export function addProjectMembers(projectId, people) {
  return request(`/projects/${projectId}/members/bulk`, {
    method: 'POST',
    body: JSON.stringify({
      people: people.map((person) => ({ name: person.name, email: person.email })),
    }),
  })
}

// ===== Comments on a task =====
export function getComments(taskId) {
  return request(`/tasks/${taskId}/comments`)
}

export function addComment(taskId, body) {
  return request(`/tasks/${taskId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export function deleteComment(id) {
  return request(`/comments/${id}`, { method: 'DELETE' })
}

export function updateComment(id, body) {
  return request(`/comments/${id}`, { method: 'PUT', body: JSON.stringify({ body }) })
}

// ===== Subtasks & bugs inside a main task =====
export function addSubtask(parentId, subtask) {
  return request(`/tasks/${parentId}/subtasks`, {
    method: 'POST',
    body: JSON.stringify(subtask),
  })
}

// changes = { title: 'New title' } and/or { assigneeId: 3 }
export function updateSubtask(id, changes) {
  return request(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
}

// ===== Labels (coloured tags like "UI" or "Backend") =====
export function getProjectLabels(projectId) {
  return request(`/projects/${projectId}/labels`)
}

export function createLabel(projectId, label) {
  return request(`/projects/${projectId}/labels`, {
    method: 'POST',
    body: JSON.stringify(label),
  })
}

// Give a task exactly these labels
export function setTaskLabels(taskId, labelIds) {
  return request(`/tasks/${taskId}/labels`, {
    method: 'PUT',
    body: JSON.stringify({ labelIds }),
  })
}

// ===== Activity history of a task =====
export function getActivity(taskId) {
  return request(`/tasks/${taskId}/activity`)
}

// ===== "My Work" page: my tasks across all projects + mentions =====
export function getMyWork() {
  return request('/my-work')
}