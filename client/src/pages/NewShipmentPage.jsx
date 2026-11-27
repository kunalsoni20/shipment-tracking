import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const EMPTY_FORM = {
  customerName: '',
  customerPhone: '',
  pickupAddress: '',
  deliveryAddress: '',
  itemDescription: '',
  weightKg: '',
};

// Admin form to create a shipment. The server generates the tracking ID and sets the status to "Placed".
export default function NewShipmentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const created = await api('/shipments', { method: 'POST', body: form });
      navigate(`/admin/shipments/${created._id}`); // open the new shipment so a driver can be assigned
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <section className="card card-medium">
      <Link to="/admin" className="back-link">&larr; Back to dashboard</Link>
      <h1>New shipment</h1>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form form-grid" onSubmit={handleSubmit}>
        <label>
          Customer name
          <input name="customerName" value={form.customerName} onChange={handleChange} required maxLength={80} />
        </label>
        <label>
          Customer phone
          <input name="customerPhone" value={form.customerPhone} onChange={handleChange} required maxLength={20} placeholder="98250 12345" />
        </label>
        <label className="full">
          Pickup address
          <input name="pickupAddress" value={form.pickupAddress} onChange={handleChange} required maxLength={200} placeholder="Makarpura GIDC, Vadodara" />
        </label>
        <label className="full">
          Delivery address
          <input name="deliveryAddress" value={form.deliveryAddress} onChange={handleChange} required maxLength={200} />
        </label>
        <label>
          Item description
          <input name="itemDescription" value={form.itemDescription} onChange={handleChange} required maxLength={200} />
        </label>
        <label>
          Weight (kg)
          <input name="weightKg" type="number" step="0.01" min="0.01" max="10000" value={form.weightKg} onChange={handleChange} required />
        </label>
        <div className="full form-actions">
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving...' : 'Create shipment'}</button>
        </div>
      </form>
    </section>
  );
}
