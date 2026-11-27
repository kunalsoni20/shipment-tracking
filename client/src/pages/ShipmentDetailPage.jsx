import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useSocket } from '../useSocket.js';
import { nextStatus } from '../constants.js';
import { StatusBadge, LiveIndicator, ProgressSteps, Timeline } from '../components/Shared.jsx';

// Admin page for one shipment: details, assign driver, move to the next status, cancel, history.
export default function ShipmentDetailPage() {
  const { id } = useParams();
  const { socket, live } = useSocket();

  const [shipment, setShipment] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [driverId, setDriverId] = useState('');
  const [note, setNote] = useState('');
  const [location, setLocation] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api(`/shipments/${id}`);
      setShipment(data);
      setDriverId(data.driver?._id || '');
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => {
    load();
    api('/users/drivers').then(setDrivers).catch(() => {});
  }, [load]);

  // If someone else (for example the driver) changes this shipment, reload it.
  useEffect(() => {
    if (!socket || !shipment) return;
    const onChange = (change) => {
      if (change.trackingId === shipment.trackingId) load();
    };
    socket.on('shipments:changed', onChange);
    return () => socket.off('shipments:changed', onChange);
  }, [socket, shipment, load]);

  // Runs one change request and shows the updated shipment (or the server's error message).
  async function run(path, options) {
    setError('');
    setBusy(true);
    try {
      const updated = await api(path, options);
      setShipment(updated);
      setDriverId(updated.driver?._id || '');
      setNote('');
      setLocation('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function assignDriver() {
    run(`/shipments/${id}/driver`, { method: 'PATCH', body: { driverId } });
  }
  function advance(status) {
    run(`/shipments/${id}/status`, { method: 'PATCH', body: { status, note, location } });
  }
  function cancel() {
    if (!window.confirm('Cancel this shipment? This cannot be undone.')) return;
    run(`/shipments/${id}/cancel`, { method: 'POST', body: { note, location } });
  }

  if (!shipment) {
    return error ? <div className="alert alert-error">{error}</div> : <p className="state">Loading shipment...</p>;
  }

  const next = nextStatus(shipment.status); // null when Delivered or Cancelled
  const finished = shipment.status === 'Delivered' || shipment.status === 'Cancelled';
  const canCancel = shipment.status === 'Placed' || shipment.status === 'Packed';

  return (
    <>
      <Link to="/admin" className="back-link">&larr; Back to dashboard</Link>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="muted">Tracking ID</p>
            <h1 className="mono">{shipment.trackingId}</h1>
          </div>
          <div className="card-head-right">
            <LiveIndicator live={live} />
            <StatusBadge status={shipment.status} />
          </div>
        </div>

        <ProgressSteps status={shipment.status} />

        <div className="detail-grid">
          <div><p className="muted">Customer</p><p>{shipment.customerName}</p></div>
          <div><p className="muted">Phone</p><p>{shipment.customerPhone}</p></div>
          <div><p className="muted">Item</p><p>{shipment.itemDescription}</p></div>
          <div><p className="muted">Weight</p><p>{shipment.weightKg} kg</p></div>
          <div><p className="muted">Pickup</p><p>{shipment.pickupAddress}</p></div>
          <div><p className="muted">Delivery</p><p>{shipment.deliveryAddress}</p></div>
        </div>

        <p>
          <Link to={`/track/${shipment.trackingId}`} target="_blank">Open public tracking page</Link>
        </p>
      </section>

      {error && <div className="alert alert-error">{error}</div>}

      {!finished && (
        <div className="two-col">
          <section className="card">
            <h2>Driver</h2>
            <p className="muted">
              {shipment.driver ? `Assigned to ${shipment.driver.name}` : 'No driver assigned yet. A driver is needed before dispatch.'}
            </p>
            <div className="inline-form">
              <select value={driverId} onChange={(e) => setDriverId(e.target.value)} aria-label="Driver">
                <option value="">Choose a driver</option>
                {drivers.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
              </select>
              <button
                className="btn btn-outline"
                onClick={assignDriver}
                disabled={busy || !driverId || driverId === shipment.driver?._id}
              >
                {shipment.driver ? 'Change driver' : 'Assign driver'}
              </button>
            </div>
          </section>

          <section className="card">
            <h2>Update status</h2>
            <div className="form">
              <label>
                Note (optional)
                <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="For example: Packed in 2 boxes" />
              </label>
              <label>
                Location (optional)
                <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={100} placeholder="For example: Vadodara warehouse" />
              </label>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={() => advance(next)} disabled={busy}>
                  Mark as {next}
                </button>
                {canCancel && (
                  <button className="btn btn-danger" onClick={cancel} disabled={busy}>Cancel shipment</button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      <section className="card">
        <h2>History</h2>
        <Timeline history={shipment.history} />
      </section>
    </>
  );
}
