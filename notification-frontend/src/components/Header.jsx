/**
 * Header component — sticky top nav bar
 */
export default function Header({ unreadCount }) {
  return (
    <header className="header" role="banner">
      <div className="header-inner">
        {/* Logo */}
        <div className="header-logo">
          <div className="header-logo-icon" aria-hidden="true">🔔</div>
          <div>
            <div className="header-logo-text">NotifyHub</div>
            <div className="header-logo-sub">Placement Notification System</div>
          </div>
        </div>

        {/* Live indicator + unread badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {unreadCount > 0 && (
            <div
              className="header-badge"
              aria-label={`${unreadCount} unread notifications`}
              id="unread-badge"
            >
              <span className="header-badge-dot" />
              {unreadCount} Unread
            </div>
          )}
          <div className="header-badge" aria-label="Live connection active">
            <span className="header-badge-dot" />
            Live
          </div>
        </div>
      </div>
    </header>
  );
}
