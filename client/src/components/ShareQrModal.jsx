import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Copy, Check, Download, ExternalLink, Share2 } from 'lucide-react';
import Modal from './Modal.jsx';
import { usePresence } from '../usePresence.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function ShareQrModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const qrWrapRef = useRef(null);
  const { isMr } = useLanguage();

  const { shown, closing } = usePresence(isOpen);

  if (!shown) return null;

  const formUrl = `${window.location.origin}/register`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = 'swarajya-sarthi-form-qr.png';
    a.click();
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: isMr ? 'स्वराज्य सारथी फाउंडेशन — नोंदणी अर्ज' : 'Swarajya Sarthi Foundation — Registration Form',
        text: isMr
          ? 'स्वराज्य सारथी फाउंडेशनमध्ये नोंदणी करा आणि डिजिटल ओळखपत्र मिळवा:'
          : 'Register on Swarajya Sarthi Foundation and get your Digital ID Card:',
        url: formUrl,
      });
    } catch {
      // cancelled
    }
  };

  return (
    <Modal
      title={isMr ? 'नोंदणी अर्ज शेअर करा' : 'Share registration form'}
      closeLabel={isMr ? 'बंद करा' : 'Close'}
      closing={closing}
      width={440}
      onClose={onClose}
    >
      <p style={{ margin: '0 0 12px', color: 'var(--muted)' }}>
        {isMr
          ? 'फॉर्म उघडण्यासाठी QR कोड स्कॅन करा किंवा खालील लिंक शेअर करा.'
          : 'Scan this QR code or share the link below to open the registration form.'}
      </p>

      <div
        ref={qrWrapRef}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '4px 0 10px',
          marginBottom: 12,
        }}
      >
        <QRCodeCanvas
          value={formUrl}
          size={185}
          bgColor="#ffffff"
          fgColor="#0f172a"
          level="H"
          includeMargin
        />
        <span style={{ marginTop: 6, fontWeight: 700, color: 'var(--brand-dark)', fontSize: '1rem' }}>
          {isMr ? 'स्वराज्य सारथी फाउंडेशन — नोंदणी अर्ज' : 'Swarajya Sarthi Foundation — Registration'}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <input
          type="text"
          readOnly
          value={formUrl}
          className="form-control"
          aria-label={isMr ? 'अर्जाची लिंक' : 'Form link'}
        />
        <button type="button" className="btn btn-outline" onClick={handleCopy}>
          {copied ? <Check size={15} /> : <Copy size={15} />}
          <span>{copied ? (isMr ? 'कॉपी' : 'Copied') : (isMr ? 'कॉपी' : 'Copy')}</span>
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        {typeof navigator !== 'undefined' && navigator.share && (
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleNativeShare}>
            <Share2 size={15} />
            <span>{isMr ? 'शेअर' : 'Share'}</span>
          </button>
        )}
        <button type="button" className="btn btn-outline" style={{ flex: 1 }} onClick={handleDownloadQr}>
          <Download size={15} />
          <span>{isMr ? 'QR डाउनलोड' : 'Download QR'}</span>
        </button>
        <a href={formUrl} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ flex: 1 }}>
          <ExternalLink size={15} />
          <span>{isMr ? 'फॉर्म उघडा' : 'Open Form'}</span>
        </a>
      </div>
    </Modal>
  );
}
