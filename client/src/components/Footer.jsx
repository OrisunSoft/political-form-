import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { isMr } = useLanguage();

  return (
    <footer className="site-footer no-print">
      <div className="site-footer-inner">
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
            {isMr ? 'निर्मिती / Developed by' : 'Developed by'}
          </span>
          <span className="footer-dev-logo-wrap">
            <img
              src="/orisunsoft-logo.webp"
              alt="OrisunSoft"
              className="footer-dev-logo"
            />
          </span>
        </a>
      </div>
    </footer>
  );
}
