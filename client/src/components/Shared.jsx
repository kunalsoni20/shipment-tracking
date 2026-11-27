// Small display-only components used on several pages.
import { STATUS_FLOW, formatDateTime } from '../constants.js';

// Coloured pill showing a status. The CSS class is made from the status name,
// for example "Out for Delivery" becomes "badge-out-for-delivery".
export function StatusBadge({ status }) {
  const className = 'badge badge-' + status.toLowerCase().replaceAll(' ', '-');
  return <span className={className}>{status}</span>;
}

// Small dot that is green while the Socket.IO connection is open.
export function LiveIndicator({ live }) {
  return (
    <span className={live ? 'live live-on' : 'live'} title={live ? 'Updates arrive instantly' : 'Trying to connect'}>
      <span className="live-dot" /> {live ? 'Live' : 'Offline'}
    </span>
  );
}

// Progress bar with one circle per step. Steps up to the current status are filled in.
export function ProgressSteps({ status }) {
  if (status === 'Cancelled') {
    return <div className="alert alert-error">This shipment was cancelled.</div>;
  }
  const currentIndex = STATUS_FLOW.indexOf(status);
  return (
    <ol className="steps">
      {STATUS_FLOW.map((step, index) => {
        let state = 'todo';
        if (index < currentIndex) state = 'done';
        if (index === currentIndex) state = 'current';
        return (
          <li key={step} className={`step step-${state}`}>
            <span className="step-circle">{index < currentIndex ? '✓' : index + 1}</span>
            <span className="step-label">{step}</span>
          </li>
        );
      })}
    </ol>
  );
}

// The history of a shipment, newest entry first.
export function Timeline({ history }) {
  const newestFirst = [...history].reverse();
  return (
    <ul className="timeline">
      {newestFirst.map((entry, index) => (
        <li key={entry.at + entry.status} className={index === 0 ? 'timeline-item timeline-latest' : 'timeline-item'}>
          <div className="timeline-head">
            <StatusBadge status={entry.status} />
            <time>{formatDateTime(entry.at)}</time>
          </div>
          {entry.note && <p className="timeline-note">{entry.note}</p>}
          <p className="timeline-meta">
            {entry.location && <span>{entry.location}</span>}
            {entry.by && <span>Updated by {entry.by}</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}

// Previous / Next buttons under a table.
export function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <div className="pagination">
      <button className="btn btn-outline btn-small" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>Page {page} of {pages}</span>
      <button className="btn btn-outline btn-small" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next
      </button>
    </div>
  );
}
