import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

// Public sign-up. The server always creates a driver account here (admins are never self-registered).
export default function RegisterPage() {
  const { user, saveLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/driver'} replace />;

  // One change handler for all inputs: the input's "name" says which field to update.
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/register', { method: 'POST', body: form });
      saveLogin(data);
      navigate('/driver');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card card-narrow">
      <h1>Create a driver account</h1>
      <p className="muted">After signing up, an admin can assign shipments to you.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input name="name" value={form.name} onChange={handleChange} required maxLength={80} />
        </label>
        <label>
          Email
          <input name="email" type="email" value={form.email} onChange={handleChange} required autoComplete="username" />
        </label>
        <label>
          Password (at least 6 characters)
          <input name="password" type="password" value={form.password} onChange={handleChange} required minLength={6} autoComplete="new-password" />
        </label>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</button>
      </form>

      <p className="muted center">Already have an account? <Link to="/login">Login</Link></p>
    </section>
  );
}
