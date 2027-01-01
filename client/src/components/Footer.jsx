import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Wheel } from './Masthead.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Footer() {
  const { isMr } = useLanguage();
  const [transparentLogo, setTransparentLogo] = useState('/orisunsoft-logo.webp');

  useEffect(() => {
    const img = new Image();
    img.src = '/orisunsoft-logo.webp';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const brightness = Math.max(r, g, b);

          if (brightness <= 30) {
            data[i + 3] = 0;
          } else if (brightness < 65) {
            const ratio = (brightness - 30) / 35;
            data[i + 3] = Math.round(data[i + 3] * ratio);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        setTransparentLogo(canvas.toDataURL('image/png'));
      } catch {
        // Fallback to original image if canvas fails
      }
    };
  }, []);

  return (
    <footer className="site-footer no-print">
      <Wheel />
      <div className="page-width footer-main">
        <div>
          <strong>{isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}</strong>
          <p>{isMr ? 'पुणे, महाराष्ट्र' : 'Pune, Maharashtra'}</p>
          <p>Reg. No. Maha/2254/2026</p>
        </div>
        <nav aria-label={isMr ? 'तळटीप मेनू' : 'Footer menu'}>
          <Link to="/">{isMr ? 'मुख्यपृष्ठ' : 'Home'}</Link>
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
            src={transparentLogo}
            alt="OrisunSoft"
            className="footer-dev-logo"
          />
        </a>
      </div>
    </footer>
  );
}
