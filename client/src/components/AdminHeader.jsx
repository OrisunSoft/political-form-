import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, LogOut } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import { setAdminToken } from '../api.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function AdminHeader() {
  const { lang, setLang, isMr } = useLanguage();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    setAdminToken('');
    navigate('/admin/login', { replace: true });
  };

  return (
    <header className="admin-header no-print">
      <div className="page-width admin-header-inner">
        <Link to="/admin" className="brand">
          <BrandLogo size={36} />
          <span>
            <span className="brand-title">{isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}</span>
            <span className="brand-sub">{isMr ? 'ॲडमिन पॅनल' : 'Admin panel'}</span>
          </span>
        </Link>
        <button type="button" className="admin-header-link" onClick={() => setLang(lang === 'mr' ? 'en' : 'mr')}>
          {isMr ? 'English' : 'मराठी'}
        </button>
        <Link to="/" className="admin-header-link">
          <ExternalLink size={17} aria-hidden="true" />
          <span>{isMr ? 'वेबसाइट' : 'Website'}</span>
        </Link>
        {pathname !== '/admin/login' && (
          <button type="button" className="admin-header-link" onClick={handleLogout}>
            <LogOut size={17} aria-hidden="true" />
            <span>{isMr ? 'लॉगआउट' : 'Log out'}</span>
          </button>
        )}
      </div>
    </header>
  );
}
