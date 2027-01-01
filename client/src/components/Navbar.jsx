import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Navbar({ onOpenShareQr }) {
  const { pathname } = useLocation();
  const { lang, setLang, isMr } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = () => setMenuOpen(false);
    const startY = window.scrollY;
    const onKey = (e) => e.key === 'Escape' && close();
    const onPointerDown = (e) => !headerRef.current?.contains(e.target) && close();
    const onScroll = () => Math.abs(window.scrollY - startY) > 40 && close();
    const onResize = () => window.innerWidth > 1140 && close();

    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  return (
    <header
      ref={headerRef}
      className="topbar no-print"
      onClick={(e) => e.target.closest('a, .lang-btn') && setMenuOpen(false)}
    >
      <div className="page-width topbar-inner">
        <Link to="/" className="brand">
          <BrandLogo size={42} className="nav-brand-logo" />
          <span>
            <span className="brand-title">
              {isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}
            </span>
            <span className="brand-sub">
              {isMr ? 'सेवा, समर्पण, परिवर्तन' : 'Service, Dedication, Transformation'}
            </span>
          </span>
        </Link>

        <div id="site-menu" className={`site-menu ${menuOpen ? 'open' : ''}`}>
          <nav className="site-nav" aria-label={isMr ? 'मुख्य मेनू' : 'Main menu'}>
            <NavLink to="/" end>{isMr ? 'मुख्यपृष्ठ' : 'Home'}</NavLink>
            <Link to="/#organisation">{isMr ? 'संघटना' : 'Organisation'}</Link>
            <NavLink to="/find-card">{isMr ? 'कार्ड शोधा' : 'Find card'}</NavLink>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenShareQr();
              }}
            >
              {isMr ? 'अर्ज शेअर करा' : 'Share form'}
            </button>
            <NavLink to="/admin/login">{isMr ? 'ॲडमिन लॉगिन' : 'Admin login'}</NavLink>
          </nav>

          <div className="lang-toggle" role="group" aria-label={isMr ? 'भाषा निवडा' : 'Choose language'}>
            <button
              type="button"
              className={`lang-btn ${lang === 'mr' ? 'active' : ''}`}
              aria-pressed={lang === 'mr'}
              onClick={() => setLang('mr')}
            >
              मराठी
            </button>
            <button
              type="button"
              className={`lang-btn ${lang === 'en' ? 'active' : ''}`}
              aria-pressed={lang === 'en'}
              onClick={() => setLang('en')}
            >
              English
            </button>
          </div>
        </div>

        <Link to="/register" className="btn btn-saffron header-register">
          {isMr ? 'नोंदणी करा' : 'Register'}
        </Link>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          aria-label={isMr ? 'मेनू' : 'Menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span key={menuOpen ? 'close' : 'menu'} className="menu-icon">
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </span>
        </button>
      </div>
    </header>
  );
}
