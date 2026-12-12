function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const [year, month, day] = isoDate.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  return dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function ReportCard({ title, rangeText, stats }) {
  return (
    <div className="card report-card">
      <h4>{title}</h4>
      <p className="date-range">{rangeText}</p>

      {!stats || stats.count === 0 ? (
        <div className="empty-state">No readings recorded for this period.</div>
      ) : (
        <div className="stats-grid">
          <div className="stat-box">
            <span className="stat-label">Average</span>
            <span className="stat-value">{stats.average} <small>mg/dl</small></span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Highest</span>
            <span className="stat-value high">{stats.highest} <small>mg/dl</small></span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Lowest</span>
            <span className="stat-value low">{stats.lowest} <small>mg/dl</small></span>
          </div>
          <div className="stat-box">
            <span className="stat-label">Readings</span>
            <span className="stat-value">{stats.count}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReportCards({ reports }) {
  if (!reports) return null;

  const { daily, monthToDate, monthly } = reports;

  return (
    <div className="reports-grid">
      <ReportCard
        title="Daily Report"
        rangeText={formatDisplayDate(daily.range.start)}
        stats={daily}
      />
      <ReportCard
        title="Month-to-Date"
        rangeText={`${formatDisplayDate(monthToDate.range.start)} – ${formatDisplayDate(monthToDate.range.end)}`}
        stats={monthToDate}
      />
      <ReportCard
        title="Previous Month"
        rangeText={`${formatDisplayDate(monthly.range.start)} – ${formatDisplayDate(monthly.range.end)}`}
        stats={monthly}
      />
    </div>
  );
}
