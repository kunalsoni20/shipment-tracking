import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

// Demo accounts created by the server seed (server/src/seed.js). They only exist to make the demo easy to try.
const DEMO_PASSWORD = 'Demo@123';
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@track.test' },
  { label: 'Driver 1 (Ravi)', email: 'driver1@track.test' },
  { label: 'Driver 2 (Imran)', email: 'driver2@track.test' },
];

export default function LoginPage() {
  const { user, saveLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already logged in: go straight to the right home page.
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/driver'} replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: { email, password } });
      saveLogin(data);
      navigate(data.user.role === 'admin' ? '/admin' : '/driver');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function fillDemo(account) {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setError('');
  }

  return (
    <section className="card card-narrow">
      <h1>Staff login</h1>
      <p className="muted">For warehouse admins and delivery drivers. Customers can track without logging in.</p>

      {error && <div className="alert alert-error">{error}</div>}

      <form className="form" onSubmit={handleSubmit}>
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Logging in...' : 'Login'}</button>
      </form>

      <div className="demo-box">
        <p className="muted">Quick fill a demo account, then press Login:</p>
        <div className="demo-buttons">
          {DEMO_ACCOUNTS.map((account) => (
            <button key={account.email} type="button" className="btn btn-outline btn-small" onClick={() => fillDemo(account)}>
              {account.label}
            </button>
          ))}
        </div>
      </div>

      <p className="muted center">New driver? <Link to="/register">Create an account</Link></p>
    </section>
  );
}
