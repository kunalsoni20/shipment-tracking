import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

// Top bar: logo, navigation links for the current role, and login / logout.
export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          <span className="logo-mark">S</span> ShipTrack
        </Link>

        <nav className="nav">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/track">Track</NavLink>
          {user?.role === 'admin' && <NavLink to="/admin" end>Dashboard</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin/new">New shipment</NavLink>}
          {user?.role === 'driver' && <NavLink to="/driver">My deliveries</NavLink>}
          {user && <NavLink to="/assistant">Assistant</NavLink>}
        </nav>

        <div className="header-user">
          {user ? (
            <>
              <span className="user-name">
                {user.name} <span className="role-tag">{user.role}</span>
              </span>
              <button className="btn btn-light btn-small" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <Link to="/login" className="btn btn-light btn-small">Staff login</Link>
          )}
        </div>
      </div>
    </header>
  );
}
