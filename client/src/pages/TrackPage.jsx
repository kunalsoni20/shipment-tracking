import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useSocket } from '../useSocket.js';
import { formatDateTime } from '../constants.js';
import { StatusBadge, LiveIndicator, ProgressSteps, Timeline } from '../components/Shared.jsx';

// Public page, no login needed. The tracking ID is part of the URL (/track/SHP-XXXXXXXX),
// so a customer can bookmark or share the link.
export default function TrackPage() {
  const { trackingId } = useParams();
  const navigate = useNavigate();
  const { socket, live } = useSocket();

  const [input, setInput] = useState(trackingId || '');
  const [shipment, setShipment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load the shipment whenever the tracking ID in the URL changes.
  useEffect(() => {
    setShipment(null);
    setError('');
    if (!trackingId) return;
    setInput(trackingId);
    setLoading(true);
    api(`/track/${encodeURIComponent(trackingId)}`)
      .then(setShipment)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [trackingId]);

  // Live updates: join the room for this tracking ID and replace the data when the server pushes a change.
  useEffect(() => {
    if (!socket || !trackingId) return;
    const join = () => socket.emit('track:join', trackingId);
    join();
    socket.on('connect', join); // join again after a reconnect
    socket.on('tracking:update', setShipment);
    return () => {
      socket.emit('track:leave', trackingId);
      socket.off('connect', join);
      socket.off('tracking:update', setShipment);
    };
  }, [socket, trackingId]);

  function handleSubmit(event) {
    event.preventDefault();
    const id = input.trim().toUpperCase();
    if (id) navigate(`/track/${id}`);
  }

  const lastUpdate = shipment?.history[shipment.history.length - 1];

  return (
    <>
      <section className="hero">
        <h1>Track your shipment</h1>
        <p>Enter the tracking ID from your order confirmation to see where your parcel is right now.</p>
        <form className="track-form" onSubmit={handleSubmit}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="For example SHP-GNR7F3UB"
            aria-label="Tracking ID"
            maxLength={20}
          />
          <button className="btn btn-primary" disabled={!input.trim()}>Track</button>
        </form>
        {!trackingId && (
          <p className="hint">
            Demo IDs: SHP-GNR7F3UB (out for delivery), SHP-AHD4K7Q2 (just placed), SHP-BRC2J6GH (delivered)
          </p>
        )}
      </section>

      {loading && <p className="state">Looking up your shipment...</p>}
      {error && <div className="alert alert-error">{error}</div>}

      {shipment && (
        <section className="card">
          <div className="card-head">
            <div>
              <p className="muted">Tracking ID</p>
              <h2 className="mono">{shipment.trackingId}</h2>
            </div>
            <div className="card-head-right">
              <LiveIndicator live={live} />
              <StatusBadge status={shipment.status} />
            </div>
          </div>

          <ProgressSteps status={shipment.status} />

          <div className="detail-grid">
            <div><p className="muted">Customer</p><p>{shipment.customerName}</p></div>
            <div><p className="muted">Item</p><p>{shipment.itemDescription}</p></div>
            <div><p className="muted">From</p><p>{shipment.pickupAddress}</p></div>
            <div><p className="muted">To</p><p>{shipment.deliveryAddress}</p></div>
            <div><p className="muted">Driver</p><p>{shipment.driverName || 'Not assigned yet'}</p></div>
            <div><p className="muted">Last update</p><p>{formatDateTime(lastUpdate.at)}</p></div>
          </div>

          <h3>Shipment history</h3>
          <Timeline history={shipment.history} />
        </section>
      )}
    </>
  );
}
