import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Header from './components/Header.jsx';
import TrackPage from './pages/TrackPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import NewShipmentPage from './pages/NewShipmentPage.jsx';
import ShipmentDetailPage from './pages/ShipmentDetailPage.jsx';
import DriverPage from './pages/DriverPage.jsx';
import AssistantPage from './pages/AssistantPage.jsx';
import { AboutPage, ContactPage, FeaturesPage, HomePage, HowToUsePage, SiteLayout } from './site/Site.jsx';
import TrackBox from './site/TrackBox.jsx';

// Wraps pages that need a login. "role" limits the page to admins or drivers;
// without a role, any logged-in user may open the page.
function Protected({ role, children }) {
  const { user, checking } = useAuth();
  if (checking) return <p className="state">Loading...</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/driver'} replace />;
  return children;
}

// Frame for the working pages of the app: header, page content, footer.
// <Outlet /> is where React Router puts the page for the current address.
function AppShell() {
  return (
    <>
      <Header />
      <main className="container">
        <Outlet />
      </main>
      <footer className="footer">ShipTrack demo project. Built with React, Express, MongoDB and Socket.IO.</footer>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      {/* Public website: Home, Features, About, Contact */}
      <Route element={<SiteLayout />}>
        <Route path="/" element={<HomePage heroExtra={<TrackBox />} />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/how-to-use" element={<HowToUsePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Route>

      <Route element={<AppShell />}>
        {/* Public app pages */}
        <Route path="/track" element={<TrackPage />} />
        <Route path="/track/:trackingId" element={<TrackPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Admin pages */}
        <Route path="/admin" element={<Protected role="admin"><AdminDashboard /></Protected>} />
        <Route path="/admin/new" element={<Protected role="admin"><NewShipmentPage /></Protected>} />
        <Route path="/admin/shipments/:id" element={<Protected role="admin"><ShipmentDetailPage /></Protected>} />

        {/* Driver page */}
        <Route path="/driver" element={<Protected role="driver"><DriverPage /></Protected>} />

        {/* Assistant: admins and drivers */}
        <Route path="/assistant" element={<Protected><AssistantPage /></Protected>} />

        <Route path="*" element={<p className="state">Page not found.</p>} />
      </Route>
    </Routes>
  );
}
