import { useState } from 'react'
import CommentsSection from './CommentsSection'
import HistoryList from './HistoryList'

// "Activity" area at the bottom of the task pop-up, with two tabs:
// Comments (write and read comments) and History (every change, who made it and when).
function ActivitySection({ task, onDialogChange }) {
  const [tab, setTab] = useState('comments') // 'comments' or 'history'

  return (
    <section className="modal-section activity-section">
      <div className="activity-header">
        <h3>Activity</h3>

        <div className="activity-tabs" role="tablist" aria-label="Activity">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'comments'}
            className={tab === 'comments' ? 'activity-tab active' : 'activity-tab'}
            onClick={() => setTab('comments')}
          >
            Comments
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'history'}
            className={tab === 'history' ? 'activity-tab active' : 'activity-tab'}
            onClick={() => setTab('history')}
          >
            History
          </button>
        </div>
      </div>

      {tab === 'comments' ? (
        <CommentsSection taskId={task.id} projectId={task.projectId} onDialogChange={onDialogChange} />
      ) : (
        <HistoryList task={task} />
      )}
    </section>
  )
}

export default ActivitySection