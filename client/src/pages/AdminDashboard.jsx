import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useSocket } from '../useSocket.js';
import { ALL_STATUSES, formatDateTime } from '../constants.js';
import { StatusBadge, LiveIndicator, Pagination } from '../components/Shared.jsx';

// Admin home: count cards per status, then the full shipment list with search, filter and pages.
export default function AdminDashboard() {
  const { socket, live } = useSocket();

  const [stats, setStats] = useState(null);
  const [list, setList] = useState(null); // { items, total, page, pages }
  const [error, setError] = useState('');

  // What the admin typed in the search box, and the search that is actually applied (after pressing Search).
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  // Loads the cards and the current page of the table. useCallback keeps the same function
  // until search, status or page changes, so the effects below run only when needed.
  const load = useCallback(async () => {
    try {
      const query = new URLSearchParams({ search, status, page, limit: 8 });
      const [statsData, listData] = await Promise.all([
        api('/shipments/stats'),
        api(`/shipments?${query}`),
      ]);
      setStats(statsData);
      setList(listData);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [search, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  // Live refresh: the server sends "shipments:changed" to all admins after every change.
  useEffect(() => {
    if (!socket) return;
    socket.on('shipments:changed', load);
    return () => socket.off('shipments:changed', load);
  }, [socket, load]);

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function handleStatusChange(value) {
    setPage(1);
    setStatus(value);
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">All shipments in the system.</p>
        </div>
        <div className="page-head-right">
          <LiveIndicator live={live} />
          <Link to="/admin/new" className="btn btn-primary">+ New shipment</Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {stats && (
        <div className="stats">
          <button className={status === '' ? 'stat stat-active' : 'stat'} onClick={() => handleStatusChange('')}>
            <span className="stat-number">{stats.total}</span>
            <span className="stat-label">All</span>
          </button>
          {ALL_STATUSES.map((s) => (
            <button key={s} className={status === s ? 'stat stat-active' : 'stat'} onClick={() => handleStatusChange(s)}>
              <span className="stat-number">{stats.counts[s]}</span>
              <span className="stat-label">{s}</span>
            </button>
          ))}
        </div>
      )}

      <section className="card">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search tracking ID or customer name"
            aria-label="Search shipments"
          />
          <select value={status} onChange={(e) => handleStatusChange(e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button className="btn btn-outline">Search</button>
        </form>

        {!list && !error && <p className="state">Loading shipments...</p>}

        {list && list.items.length === 0 && (
          <p className="state">No shipments match your search.</p>
        )}

        {list && list.items.length > 0 && (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Tracking ID</th>
                    <th>Customer</th>
                    <th>Deliver to</th>
                    <th>Driver</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {list.items.map((s) => (
                    <tr key={s._id}>
                      <td className="mono">{s.trackingId}</td>
                      <td>{s.customerName}</td>
                      <td>{s.deliveryAddress}</td>
                      <td>{s.driver ? s.driver.name : <span className="muted">Unassigned</span>}</td>
                      <td><StatusBadge status={s.status} /></td>
                      <td className="nowrap">{formatDateTime(s.createdAt)}</td>
                      <td><Link to={`/admin/shipments/${s._id}`} className="btn btn-outline btn-small">Manage</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-foot">
              <span className="muted">{list.total} shipment{list.total === 1 ? '' : 's'}</span>
              <Pagination page={list.page} pages={list.pages} onChange={setPage} />
            </div>
          </>
        )}
      </section>
    </>
  );
}
