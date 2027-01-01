import { Link } from 'react-router-dom';
import { Watermark } from './Masthead.jsx';
import { CONTACT_LINK, CONTACT_NUMBER } from '../data/contact.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { isMr } = useLanguage();

  return (
    <footer className="site-footer no-print">
      <Watermark />
      <div className="page-width footer-main">
        <div>
          <strong>{isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}</strong>
          <p>{isMr ? 'पुणे, महाराष्ट्र' : 'Pune, Maharashtra'}</p>
          <p>Reg. No. Maha/2254/2026</p>
          <p>
            <a href={CONTACT_LINK}>{CONTACT_NUMBER}</a>
          </p>
        </div>
        <nav aria-label={isMr ? 'तळटीप मेनू' : 'Footer menu'}>
          <Link to="/">{isMr ? 'मुख्यपृष्ठ' : 'Home'}</Link>
          <Link to="/#organisation">{isMr ? 'संघटना' : 'Organisation'}</Link>
          <Link to="/register">{isMr ? 'नोंदणी करा' : 'Register'}</Link>
          <Link to="/find-card">{isMr ? 'कार्ड शोधा' : 'Find card'}</Link>
          <Link to="/admin/login">{isMr ? 'ॲडमिन लॉगिन' : 'Admin login'}</Link>
        </nav>
      </div>
      <div className="page-width site-footer-inner">
        <span className="footer-org">
          © {new Date().getFullYear()}{' '}
          {isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}
        </span>

        <a
          href="https://www.orisunsoft.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="footer-dev-link"
          title="Visit OrisunSoft"
        >
          <span className="footer-dev-label">
            {isMr ? 'निर्मिती :' : 'Developed by'}
          </span>
          <img
            src="/orisunsoft-footer.webp"
            alt="OrisunSoft"
            className="footer-dev-logo"
          />
        </a>
      </div>
    </footer>
  );
}
