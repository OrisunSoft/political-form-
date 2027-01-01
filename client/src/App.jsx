import { lazy, Suspense, useEffect, useState } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import AdminHeader from './components/AdminHeader.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ShareQrModal from './components/ShareQrModal.jsx';
import HomePage from './pages/HomePage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import CardPage from './pages/CardPage.jsx';
import FindCardPage from './pages/FindCardPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';

// Loaded on demand so visitors never download the admin charts
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage.jsx'));

function ScrollToTop() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // Menu links such as /#organisation; `key` lets the same link work twice
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return null;
}

export default function App() {
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <LanguageProvider>
      <ScrollToTop />
      {isAdmin ? <AdminHeader /> : <Navbar onOpenShareQr={() => setShareModalOpen(true)} />}
      <div key={pathname} className="enter">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/card/:membershipId" element={<CardPage />} />
          <Route path="/find-card" element={<FindCardPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route
            path="/admin"
            element={
              <Suspense fallback={null}>
                <AdminDashboardPage />
              </Suspense>
            }
          />
        </Routes>
      </div>
      <ShareQrModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />
      {!isAdmin && <Footer />}
    </LanguageProvider>
  );
}
