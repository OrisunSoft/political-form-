import { Link, useLocation } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const IconRegister = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M19 8v6M16 11h6" />
  </svg>
);

const IconCard = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="5" width="20" height="14" rx="3" />
    <circle cx="8" cy="12" r="2.2" />
    <path d="M13 10h5M13 14h4" />
  </svg>
);

const IconShareForm = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="18" cy="5" r="3" />
    <circle cx="6" cy="12" r="3" />
    <circle cx="18" cy="19" r="3" />
    <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
  </svg>
);

export default function Navbar({ onOpenShareQr }) {
  const location = useLocation();
  const { lang, setLang, isMr } = useLanguage();
  const isHome = location.pathname === '/';
  const isFind = location.pathname === '/find-card';

  return (
    <>
      <header className="topbar no-print">
        <div className="topbar-pill">
          <Link to="/" className="brand">
            <BrandLogo size={54} className="nav-brand-logo" />
            <div>
              <h1 className="brand-title">
                {isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}
              </h1>
              <div className="brand-sub">
                {isMr
                  ? 'सेवा • समर्पण • परिवर्तन | Reg. No. Maha/2254/2026'
                  : 'Service • Dedication • Transformation | Reg. No. Maha/2254/2026'}
              </div>
            </div>
          </Link>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {/* Marathi / English Language Toggle */}
            <div className="lang-toggle" role="group" aria-label="Language switcher">
              <button
                type="button"
                className={`lang-btn ${lang === 'mr' ? 'active' : ''}`}
                onClick={() => setLang('mr')}
              >
                मराठी
              </button>
              <button
                type="button"
                className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            {/* Desktop Navigation */}
            <nav className="nav-desktop">
              <Link to="/" className={`nav-pill-item ${isHome ? 'active' : ''}`}>
                <IconRegister />
                <span>{isMr ? 'नोंदणी' : 'Register'}</span>
              </Link>
              <Link to="/find-card" className={`nav-pill-item ${isFind ? 'active' : ''}`}>
                <IconCard />
                <span>{isMr ? 'कार्ड शोधा' : 'Find Card'}</span>
              </Link>
              <button type="button" className="nav-pill-item qr-highlight" onClick={onOpenShareQr}>
                <IconShareForm />
                <span>{isMr ? 'शेअर करा' : 'Share Form'}</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Compact Bottom Shortcut Bar */}
      <nav className="mobile-dock no-print" aria-label="Quick shortcuts">
        <Link to="/" className={`mobile-dock-item ${isHome ? 'active' : ''}`} title="Register">
          <IconRegister />
          <span>{isMr ? 'नोंदणी' : 'Register'}</span>
        </Link>
        <Link to="/find-card" className={`mobile-dock-item ${isFind ? 'active' : ''}`} title="Find Card">
          <IconCard />
          <span>{isMr ? 'कार्ड' : 'Card'}</span>
        </Link>
        <button type="button" className="mobile-dock-item qr" onClick={onOpenShareQr} title="Share Form">
          <IconShareForm />
          <span>{isMr ? 'शेअर' : 'Share'}</span>
        </button>
      </nav>
    </>
  );
}
