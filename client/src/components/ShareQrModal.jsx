import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Copy, Check, Download, X, ExternalLink, Share2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function ShareQrModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const qrWrapRef = useRef(null);
  const { isMr } = useLanguage();

  if (!isOpen) return null;

  const formUrl = `${window.location.origin}/`;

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
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          style={{
            position: 'absolute',
            top: 12,
            right: 12,
            background: '#f1f5f9',
            border: 'none',
            borderRadius: '50%',
            width: 30,
            height: 30,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={16} />
        </button>

        <h2 style={{ margin: '0 0 4px', color: 'var(--brand-dark)', fontSize: '1.15rem' }}>
          {isMr ? 'नोंदणी अर्ज शेअर करा' : 'Share Registration Form'}
        </h2>
        <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.84rem' }}>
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
            padding: 14,
            borderRadius: 8,
            background: 'var(--brand-light)',
            border: '1px solid #fed7aa',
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
          <span style={{ marginTop: 6, fontWeight: 800, color: 'var(--brand-dark)', fontSize: '0.84rem' }}>
            {isMr ? 'स्वराज्य सारथी फाउंडेशन — नोंदणी अर्ज' : 'Swarajya Sarthi Foundation — Registration'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
          <input
            type="text"
            readOnly
            value={formUrl}
            className="form-control"
            style={{ fontSize: '0.82rem', background: '#f8fafc' }}
          />
          <button type="button" className="btn btn-navy" onClick={handleCopy}>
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
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleDownloadQr}>
            <Download size={15} />
            <span>{isMr ? 'QR डाउनलोड' : 'Download QR'}</span>
          </button>
          <a href={formUrl} target="_blank" rel="noreferrer" className="btn btn-outline" style={{ flex: 1 }}>
            <ExternalLink size={15} />
            <span>{isMr ? 'फॉर्म उघडा' : 'Open Form'}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
