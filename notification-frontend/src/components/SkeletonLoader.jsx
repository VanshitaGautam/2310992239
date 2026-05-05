/**
 * SkeletonLoader component
 * Animated placeholder cards shown while notifications are loading.
 */

function SkeletonCard() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-icon" />
      <div style={{ flex: 1 }}>
        <div className="skeleton skeleton-line skeleton-short" style={{ marginBottom: '10px' }} />
        <div className="skeleton skeleton-line skeleton-med"   style={{ marginBottom: '8px'  }} />
        <div className="skeleton skeleton-line skeleton-long"  style={{ marginBottom: '6px'  }} />
        <div className="skeleton skeleton-line skeleton-med"   />
      </div>
    </div>
  );
}

export default function SkeletonLoader({ count = 5 }) {
  return (
    <div
      className="notification-list"
      aria-label="Loading notifications…"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}
