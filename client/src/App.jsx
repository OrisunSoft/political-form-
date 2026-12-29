import { useEffect, useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { setAdminToken } from './api.js';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ShareQrModal from './components/ShareQrModal.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import CardPage from './pages/CardPage.jsx';
import FindCardPage from './pages/FindCardPage.jsx';

function AdminLockedPage() {
  useEffect(() => {
    setAdminToken('');
  }, []);

  return (
    <div className="container">
      <div className="form-shell">
        <div className="card-box" style={{ textAlign: 'center', padding: '28px 20px' }}>
          <h2 style={{ margin: '0 0 8px', color: 'var(--brand-dark)', fontSize: '1.15rem' }}>
            Admin Access Disabled
          </h2>
          <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: '0.88rem' }}>
            Admin login and dashboard access are currently turned off. Any previous session has been logged out.
          </p>
          <Link to="/" className="btn btn-primary">
            Go to Registration Form
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [shareModalOpen, setShareModalOpen] = useState(false);

  // Automatically log out any previously stored admin session
  useEffect(() => {
    setAdminToken('');
  }, []);

  return (
    <LanguageProvider>
      <Navbar onOpenShareQr={() => setShareModalOpen(true)} />
      <Routes>
        <Route path="/" element={<RegisterPage onOpenShareQr={() => setShareModalOpen(true)} />} />
        <Route path="/card/:membershipId" element={<CardPage />} />
        <Route path="/find-card" element={<FindCardPage />} />
        <Route path="/admin/login" element={<AdminLockedPage />} />
        <Route path="/admin" element={<AdminLockedPage />} />
      </Routes>
      <ShareQrModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />
      <Footer />
    </LanguageProvider>
  );
}
