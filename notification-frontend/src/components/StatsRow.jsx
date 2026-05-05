/**
 * StatsRow — Shows notification count breakdown by type + total
 */

const STATS = [
  { key: 'total',     label: 'Total',      cls: 'total',     emoji: '🔔' },
  { key: 'placement', label: 'Placement',  cls: 'placement', emoji: '🏢' },
  { key: 'result',    label: 'Results',    cls: 'result',    emoji: '📊' },
  { key: 'event',     label: 'Events',     cls: 'event',     emoji: '📅' },
];

export default function StatsRow({ notifications }) {
  const counts = notifications.reduce(
    (acc, n) => {
      const t = (n.notification_type || n.type || 'event').toLowerCase();
      acc.total++;
      if (acc[t] !== undefined) acc[t]++;
      return acc;
    },
    { total: 0, placement: 0, result: 0, event: 0 }
  );

  return (
    <div className="stats-row" aria-label="Notification summary">
      {STATS.map(s => (
        <div
          key={s.key}
          className={`stat-card ${s.cls}`}
          id={`stat-${s.key}`}
          title={`${s.label} notification count`}
        >
          <div className="stat-value" aria-label={`${counts[s.key]} ${s.label}`}>
            {counts[s.key]}
          </div>
          <div className="stat-label">{s.emoji} {s.label}</div>
        </div>
      ))}
    </div>
  );
}
