/**
 * NotificationCard component
 * Displays a single notification with type badge, priority indicator,
 * formatted timestamp, and unread state.
 */

const TYPE_CONFIG = {
  placement: { icon: '🏢', label: 'Placement', color: '#f59e0b' },
  result:    { icon: '📊', label: 'Result',    color: '#10b981' },
  event:     { icon: '📅', label: 'Event',     color: '#3b82f6' },
};

const PRIORITY_LABEL = { 1: 'P1', 2: 'P2', 3: 'P3' };
const TYPE_PRIORITY  = { placement: 1, result: 2, event: 3 };

function formatRelativeTime(ts) {
  if (!ts) return '';
  const diff = Date.now() - new Date(ts).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);

  if (mins < 1)   return 'Just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;

  return new Date(ts).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });
}

export default function NotificationCard({ notification, index }) {
  const rawType  = (notification.notification_type || notification.type || 'event').toLowerCase();
  const config   = TYPE_CONFIG[rawType] || TYPE_CONFIG.event;
  const isRead   = notification.is_read ?? false;
  const priority = TYPE_PRIORITY[rawType] ?? 3;

  const ts = notification.created_at || notification.createdAt || notification.timestamp;

  return (
    <article
      className={`notification-card ${isRead ? '' : 'unread'} ${rawType}`}
      style={{ animationDelay: `${index * 40}ms` }}
      aria-label={`${config.label} notification: ${notification.title}`}
      tabIndex={0}
      id={`notif-card-${notification.notification_id || notification.id || index}`}
    >
      {/* Unread indicator dot */}
      {!isRead && (
        <div
          className={`notif-unread-dot ${rawType}`}
          aria-label="Unread"
          role="img"
        />
      )}

      {/* Type icon */}
      <div
        className={`notif-icon ${rawType}`}
        aria-hidden="true"
      >
        {config.icon}
      </div>

      {/* Content */}
      <div className="notif-content">
        {/* Meta row */}
        <div className="notif-meta">
          <span className={`notif-badge ${rawType}`} aria-label={`Type: ${config.label}`}>
            {config.label}
          </span>
          <span className="notif-time" aria-label={`Posted ${formatRelativeTime(ts)}`}>
            {formatRelativeTime(ts)}
          </span>
          <span
            className="notif-priority"
            aria-label={`Priority ${PRIORITY_LABEL[priority]}`}
            title="Notification priority level"
          >
            ⚡ {PRIORITY_LABEL[priority]}
          </span>
        </div>

        {/* Title */}
        <h3 className="notif-title" title={notification.title}>
          {notification.title || 'Untitled Notification'}
        </h3>

        {/* Message */}
        {notification.message && (
          <p className="notif-message">
            {notification.message}
          </p>
        )}
      </div>
    </article>
  );
}
