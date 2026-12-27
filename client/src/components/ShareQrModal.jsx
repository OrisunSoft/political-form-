import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Copy, Check, Download, X, ExternalLink, Share2 } from 'lucide-react';

export default function ShareQrModal({ isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const qrWrapRef = useRef(null);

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
    a.download = 'swaraj-saarthi-form-qr.png';
    a.click();
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: 'World Hindu Congress — Registration Form',
        text: 'Register on World Hindu Congress and get your Digital Membership Card:',
        url: formUrl,
      });
    } catch {
      // user cancelled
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
            top: 14,
            right: 14,
            background: '#f2f4fa',
            border: 'none',
            borderRadius: '50%',
            width: 34,
            height: 34,
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
          }}
        >
          <X size={18} />
        </button>

        <h2 style={{ margin: '0 0 4px', color: 'var(--navy)', fontSize: '1.3rem' }}>
          Share Registration Form
        </h2>
        <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: '0.92rem' }}>
          Scan this QR code or share the link below to open the World Hindu Congress registration form.
        </p>

        <div
          ref={qrWrapRef}
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: 18,
            borderRadius: 12,
            background: 'var(--saffron-soft)',
            border: '2px solid var(--saffron)',
            marginBottom: 16,
          }}
        >
          <QRCodeCanvas
            value={formUrl}
            size={210}
            bgColor="#ffffff"
            fgColor="#1f2a5c"
            level="H"
            includeMargin
          />
          <span style={{ marginTop: 8, fontWeight: 800, color: 'var(--navy)', fontSize: '0.92rem' }}>
            World Hindu Congress — नोंदणी अर्ज
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            type="text"
            readOnly
            value={formUrl}
            className="form-control"
            style={{ fontSize: '0.88rem', background: '#f7f8fc' }}
          />
          <button type="button" className="btn btn-navy" onClick={handleCopy}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
          {typeof navigator !== 'undefined' && navigator.share && (
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleNativeShare}>
              <Share2 size={16} />
              <span>Share Link</span>
            </button>
          )}
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleDownloadQr}>
            <Download size={16} />
            <span>Download QR PNG</span>
          </button>
          <a
            href={formUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline"
            style={{ flex: 1 }}
          >
            <ExternalLink size={16} />
            <span>Open Form</span>
          </a>
        </div>
      </div>
    </div>
  );
}
