/**
 * FilterBar component
 * Type filter chips + priority sort toggle + per-page selector
 */

const TYPE_OPTIONS = [
  { value: 'all',       label: 'All',       dot: '#94a3b8' },
  { value: 'placement', label: 'Placement',  dot: '#f59e0b' },
  { value: 'result',    label: 'Result',     dot: '#10b981' },
  { value: 'event',     label: 'Event',      dot: '#3b82f6' },
];

export default function FilterBar({
  activeType,
  onTypeChange,
  sortByPriority,
  onToggleSort,
  limit,
  onLimitChange,
}) {
  return (
    <div className="filter-bar" role="toolbar" aria-label="Notification filters">
      {/* Type filter */}
      <span className="filter-label" id="filter-label">Filter</span>
      <div
        className="filter-chips"
        role="group"
        aria-labelledby="filter-label"
      >
        {TYPE_OPTIONS.map(opt => (
          <button
            key={opt.value}
            id={`filter-chip-${opt.value}`}
            className={`chip ${opt.value} ${activeType === opt.value ? 'active' : ''}`}
            onClick={() => onTypeChange(opt.value)}
            aria-pressed={activeType === opt.value}
            title={`Show ${opt.label} notifications`}
          >
            <span
              className="chip-dot"
              style={{ background: activeType === opt.value ? 'currentColor' : opt.dot }}
              aria-hidden="true"
            />
            {opt.label}
          </button>
        ))}
      </div>

      <div className="filter-divider" aria-hidden="true" />

      {/* Priority sort toggle */}
      <button
        id="sort-priority-toggle"
        className={`sort-toggle ${sortByPriority ? 'active' : ''}`}
        onClick={onToggleSort}
        aria-pressed={sortByPriority}
        title="Sort by priority: Placement → Result → Event"
      >
        ⚡ Priority Sort
      </button>

      {/* Per-page selector */}
      <div className="per-page-select">
        <label htmlFor="per-page-select">Show</label>
        <select
          id="per-page-select"
          value={limit}
          onChange={e => onLimitChange(Number(e.target.value))}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
        </select>
      </div>
    </div>
  );
}
