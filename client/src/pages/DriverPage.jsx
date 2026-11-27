import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useSocket } from '../useSocket.js';
import { nextStatus } from '../constants.js';
import { StatusBadge, LiveIndicator } from '../components/Shared.jsx';

// Driver home: only the shipments assigned to the logged-in driver (the server enforces this).
export default function DriverPage() {
  const { socket, live } = useSocket();
  const [shipments, setShipments] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await api('/shipments?limit=100');
      setShipments(data.items);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Reload when the admin assigns a shipment to this driver or changes one of them.
  useEffect(() => {
    if (!socket) return;
    socket.on('shipments:changed', load);
    return () => socket.off('shipments:changed', load);
  }, [socket, load]);

  // Shipments still to be delivered come first, finished ones go to the bottom.
  const active = shipments?.filter((s) => s.status !== 'Delivered' && s.status !== 'Cancelled') || [];
  const finished = shipments?.filter((s) => s.status === 'Delivered' || s.status === 'Cancelled') || [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>My deliveries</h1>
          <p className="muted">Shipments assigned to you.</p>
        </div>
        <LiveIndicator live={live} />
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {!shipments && !error && <p className="state">Loading your deliveries...</p>}
      {shipments && shipments.length === 0 && (
        <p className="state">Nothing assigned to you yet. New shipments will appear here automatically.</p>
      )}

      <div className="delivery-list">
        {active.map((s) => <DeliveryCard key={s._id} shipment={s} onError={setError} />)}
      </div>

      {finished.length > 0 && (
        <>
          <h2 className="section-title">Completed</h2>
          <div className="delivery-list">
            {finished.map((s) => <DeliveryCard key={s._id} shipment={s} onError={setError} />)}
          </div>
        </>
      )}
    </>
  );
}

// One shipment card with the button for the driver's next step.
function DeliveryCard({ shipment, onError }) {
  const [note, setNote] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);

  // Drivers can act only on Dispatched and Out for Delivery shipments.
  const canUpdate = shipment.status === 'Dispatched' || shipment.status === 'Out for Delivery';
  const next = nextStatus(shipment.status);

  async function advance() {
    onError('');
    setBusy(true);
    try {
      // No need to update the list here: the server sends "shipments:changed" and the page reloads.
      await api(`/shipments/${shipment._id}/status`, { method: 'PATCH', body: { status: next, note, location } });
      setNote('');
      setLocation('');
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card delivery-card">
      <div className="card-head">
        <h3 className="mono">{shipment.trackingId}</h3>
        <StatusBadge status={shipment.status} />
      </div>
      <div className="detail-grid">
        <div><p className="muted">Customer</p><p>{shipment.customerName}</p></div>
        <div><p className="muted">Phone</p><p><a href={`tel:${shipment.customerPhone}`}>{shipment.customerPhone}</a></p></div>
        <div><p className="muted">Pickup</p><p>{shipment.pickupAddress}</p></div>
        <div><p className="muted">Deliver to</p><p>{shipment.deliveryAddress}</p></div>
        <div><p className="muted">Item</p><p>{shipment.itemDescription} ({shipment.weightKg} kg)</p></div>
      </div>

      {canUpdate && (
        <div className="delivery-actions">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional)" maxLength={200} aria-label="Note" />
          <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Current location (optional)" maxLength={100} aria-label="Location" />
          <button className="btn btn-primary" onClick={advance} disabled={busy}>
            {busy ? 'Saving...' : `Mark as ${next}`}
          </button>
        </div>
      )}
      {shipment.status === 'Packed' || shipment.status === 'Placed' ? (
        <p className="muted">Waiting for the warehouse to dispatch this shipment.</p>
      ) : null}
    </article>
  );
}
