import type { Session } from '@/lib/types';

interface Props {
  session: Session;
  onToggle: (sessionId: string, actionItemId: string) => void;
}

export function ActionItemList({ session, onToggle }: Props) {
  if (session.actionItems.length === 0) {
    return (
      <div className="section">
        <h2>Action Items</h2>
        <p className="muted">No action items extracted from this session.</p>
      </div>
    );
  }

  const completed = session.actionItems.filter((a) => a.completed).length;

  return (
    <div className="section">
      <h2>
        Action Items ({completed}/{session.actionItems.length})
      </h2>
      <div className="action-list">
        {session.actionItems.map((item) => (
          <label
            key={item.id}
            className={`action-item ${item.completed ? 'completed' : ''}`}
          >
            <input
              type="checkbox"
              checked={item.completed}
              onChange={() => onToggle(session.id, item.id)}
            />
            <div>
              <div className="action-text">{item.text}</div>
              <div className="action-meta">
                <span className={`tag priority-${item.priority}`}>{item.priority}</span>
                {item.assignee && <span className="tag">👤 {item.assignee}</span>}
                {item.dueDate && <span className="tag">📅 {item.dueDate}</span>}
              </div>
            </div>
          </label>
        ))}
      </div>
    </div>
  );
}
