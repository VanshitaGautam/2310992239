/**
 * App.jsx — Root component
 * Orchestrates state for filters, pagination, sort, and renders all sections.
 */

import { useState, useCallback, useMemo } from 'react';
import Header        from './components/Header.jsx';
import FilterBar     from './components/FilterBar.jsx';
import NotificationCard from './components/NotificationCard.jsx';
import Pagination    from './components/Pagination.jsx';
import SkeletonLoader from './components/SkeletonLoader.jsx';
import StatsRow      from './components/StatsRow.jsx';
import { useNotifications } from './hooks/useNotifications.js';

export default function App() {
  // ── Filter & pagination state ────────────────────────────
  const [activeType,      setActiveType]      = useState('all');
  const [page,            setPage]            = useState(1);
  const [limit,           setLimit]           = useState(10);
  const [sortByPriority,  setSortByPriority]  = useState(false);

  // ── Fetch notifications ──────────────────────────────────
  const { notifications, total, loading, error } = useNotifications({
    page,
    limit,
    notificationType: activeType,
    sortByPriorityFlag: sortByPriority,
  });

  // ── Derived values ───────────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const unreadCount = useMemo(
    () => notifications.filter(n => !(n.is_read ?? false)).length,
    [notifications]
  );

  // ── Handlers ─────────────────────────────────────────────
  const handleTypeChange = useCallback((type) => {
    setActiveType(type);
    setPage(1);  // Reset to first page on filter change
  }, []);

  const handleLimitChange = useCallback((newLimit) => {
    setLimit(newLimit);
    setPage(1);
  }, []);

  const handleToggleSort = useCallback(() => {
    setSortByPriority(prev => !prev);
    setPage(1);
  }, []);

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="app">
      {/* Sticky header */}
      <Header unreadCount={unreadCount} />

      <main className="app-main" id="main-content" role="main">
        {/* Page heading */}
        <div className="page-title-block">
          <h1 className="page-title">
            Your <span>Notifications</span>
          </h1>
          <p className="page-subtitle">
            Stay updated with placement drives, results, and campus events in real time.
          </p>
        </div>

        {/* Stats summary */}
        <StatsRow notifications={notifications} />

        {/* Error banner (API fallback notice) */}
        {error && (
          <div className="error-banner" role="alert" id="api-error-banner">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Filter controls */}
        <FilterBar
          activeType={activeType}
          onTypeChange={handleTypeChange}
          sortByPriority={sortByPriority}
          onToggleSort={handleToggleSort}
          limit={limit}
          onLimitChange={handleLimitChange}
        />

        {/* Notification list */}
        {loading ? (
          <SkeletonLoader count={limit > 10 ? 8 : limit} />
        ) : notifications.length === 0 ? (
          <div className="empty-state" id="empty-state" role="status">
            <div className="empty-state-icon">🔕</div>
            <div className="empty-state-title">No notifications found</div>
            <div className="empty-state-sub">
              Try changing the filter or check back later.
            </div>
          </div>
        ) : (
          <>
            <div
              className="notification-list"
              role="feed"
              aria-label="Notification feed"
              aria-busy={loading}
            >
              {notifications.map((notif, i) => (
                <NotificationCard
                  key={notif.notification_id || notif.id || i}
                  notification={notif}
                  index={i}
                />
              ))}
            </div>

            {/* Results summary */}
            <p
              style={{
                textAlign: 'center',
                fontSize: '0.75rem',
                color: 'var(--text-muted)',
                marginTop: '1rem',
              }}
              aria-live="polite"
            >
              Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total} notifications
            </p>

            {/* Pagination */}
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </main>
    </div>
  );
}
