import { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ShareQrModal from './components/ShareQrModal.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import CardPage from './pages/CardPage.jsx';
import FindCardPage from './pages/FindCardPage.jsx';
import AdminLoginPage from './pages/AdminLoginPage.jsx';
import AdminDashboardPage from './pages/AdminDashboardPage.jsx';

export default function App() {
  const [shareModalOpen, setShareModalOpen] = useState(false);

  return (
    <LanguageProvider>
      <Navbar onOpenShareQr={() => setShareModalOpen(true)} />
      <Routes>
        <Route path="/" element={<RegisterPage onOpenShareQr={() => setShareModalOpen(true)} />} />
        <Route path="/card/:membershipId" element={<CardPage />} />
        <Route path="/find-card" element={<FindCardPage />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin" element={<AdminDashboardPage onOpenShareQr={() => setShareModalOpen(true)} />} />
      </Routes>
      <ShareQrModal isOpen={shareModalOpen} onClose={() => setShareModalOpen(false)} />
      <Footer />
    </LanguageProvider>
  );
}
