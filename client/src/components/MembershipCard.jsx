import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, FileText, Printer, Copy, Check, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const GENDER_LABELS = {
  Male: { mr: 'पुरुष', en: 'Male' },
  Female: { mr: 'स्त्री', en: 'Female' },
  Other: { mr: 'इतर', en: 'Other' },
  'Prefer not to say': { mr: 'सांगू इच्छित नाही', en: 'Prefer not to say' },
};

const ROLE_LABELS = {
  Member: { mr: 'सदस्य', en: 'Member' },
  Volunteer: { mr: 'स्वयंसेवक', en: 'Volunteer' },
  'Booth worker': { mr: 'बूथ कार्यकर्ता', en: 'Booth worker' },
  Supporter: { mr: 'समर्थक', en: 'Supporter' },
};

function formatDob(dobValue) {
  if (!dobValue) return '-';
  const d = new Date(dobValue);
  if (Number.isNaN(d.getTime())) return String(dobValue).slice(0, 10);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function MembershipCard({ member, showActions = true }) {
  const cardRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState('');
  const { isMr } = useLanguage();

  if (!member) return null;

  const cardUrl = `${window.location.origin}/card/${member.membership_id}`;

  const handleDownloadPng = async () => {
    if (!cardRef.current) return;
    try {
      setDownloading('png');
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${member.membership_id}-${member.name.replace(/\s+/g, '_')}.png`;
      a.click();
    } catch (err) {
      console.error('Failed to export card image:', err);
    } finally {
      setDownloading('');
    }
  };

  const handleDownloadPdf = async () => {
    if (!cardRef.current) return;
    try {
      setDownloading('pdf');
      const dataUrl = await toPng(cardRef.current, {
        pixelRatio: 2.5,
        backgroundColor: '#ffffff',
      });
      const rect = cardRef.current.getBoundingClientRect();
      const widthMm = 148;
      const heightMm = (rect.height / rect.width) * widthMm;
      const pdf = new jsPDF({
        orientation: widthMm >= heightMm ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [widthMm, heightMm],
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm);
      pdf.save(`${member.membership_id}-${member.name.replace(/\s+/g, '_')}.pdf`);
    } catch (err) {
      console.error('Failed to export card PDF:', err);
    } finally {
      setDownloading('');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(cardUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="id-card-wrapper">
      <div ref={cardRef} className="digital-card">
        {/* Top Tricolor-inspired Saffron & Red Header */}
        <div className="digital-card-banner">
          <div className="digital-card-header-row">
            <BrandLogo size={88} />
            <div className="digital-card-title-block">
              <div className="digital-card-org">
                {isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation'}
              </div>
              <div className="digital-card-badge-title">
                {isMr ? 'डिजिटल ओळखपत्र' : 'DIGITAL ID CARD'}
              </div>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, opacity: 0.95, marginTop: 2 }}>
                Reg. No. Maha/2254/2026 • सेवा • समर्पण • परिवर्तन
              </div>
            </div>
            <div className="digital-card-seal secondary" style={{ color: '#15803d', borderColor: '#bbf7d0' }}>
              पुणे
            </div>
          </div>

          <div className="digital-card-wave-accent" />
          <div className="digital-card-wave-white" />

          {/* Centered Portrait Photo */}
          <div className="digital-card-photo-box">
            <img src={member.photo} alt={member.name} />
          </div>
        </div>

        {/* Member Information + QR Body */}
        <div className="digital-card-body">
          <div className="digital-card-info-grid">
            <div className="digital-card-col">
              <div>
                <span className="dc-lbl">{isMr ? 'नाव:' : 'Name:'}</span> {member.name}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'जन्मतारीख:' : 'DOB:'}</span> {formatDob(member.dob)}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'लिंग:' : 'Gender:'}</span>{' '}
                {GENDER_LABELS[member.gender]?.[isMr ? 'mr' : 'en'] || member.gender}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'मोबाईल:' : 'Mobile:'}</span> {member.mobile}
              </div>
              {(member.aadhaar_last4 || member.aadhaar_no) && (
                <div>
                  <span className="dc-lbl">{isMr ? 'आधार:' : 'Aadhaar:'}</span>{' '}
                  {`XXXX-XXXX-${member.aadhaar_last4 || String(member.aadhaar_no).slice(-4)}`}
                </div>
              )}
              <div>
                <span className="dc-lbl">{isMr ? 'राज्य:' : 'State:'}</span>{' '}
                {member.state || (isMr ? 'महाराष्ट्र' : 'Maharashtra')}
              </div>
            </div>

            <div className="digital-card-col">
              <div>
                <span className="dc-lbl">{isMr ? 'जिल्हा:' : 'District:'}</span> {member.district}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'तालुका:' : 'Taluka:'}</span> {member.taluka}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'प्रभाग/गाव:' : 'Ward/Village:'}</span> {member.area}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'पिन कोड:' : 'PIN:'}</span> {member.pin}
              </div>
              <div>
                <span className="dc-lbl">{isMr ? 'सहभाग:' : 'Role:'}</span>{' '}
                <span className="id-card-role-pill">
                  {ROLE_LABELS[member.role]?.[isMr ? 'mr' : 'en'] || member.role}
                </span>
              </div>
            </div>
          </div>

          <div className="digital-card-qr-col">
            <div className="digital-card-member-no">
              {isMr ? 'सदस्य क्र.:' : 'Member ID:'} <strong>{member.membership_id}</strong>
            </div>
            <div className="id-card-qr-box" title="Scan to verify digital card on website">
              <QRCodeSVG
                value={cardUrl}
                size={88}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="M"
              />
              <span className="id-card-qr-caption">{isMr ? 'स्कॅन करा' : 'Scan to Verify'}</span>
            </div>
          </div>
        </div>
      </div>

      {showActions && (
        <div
          className="no-print"
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            justifyContent: 'center',
            marginTop: 14,
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={Boolean(downloading)}
          >
            <FileText size={15} />
            <span>
              {downloading === 'pdf'
                ? isMr ? 'PDF तयार होत आहे...' : 'Generating PDF...'
                : isMr ? 'PDF डाउनलोड' : 'Download PDF'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadPng}
            disabled={Boolean(downloading)}
          >
            <Download size={15} />
            <span>{isMr ? 'PNG डाउनलोड' : 'Download PNG'}</span>
          </button>

          <button type="button" className="btn btn-navy" onClick={() => window.print()}>
            <Printer size={15} />
            <span>{isMr ? 'प्रिंट' : 'Print'}</span>
          </button>

          <button type="button" className="btn btn-outline" onClick={handleCopyLink}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
            <span>{copied ? (isMr ? 'कॉपी झाले' : 'Copied') : (isMr ? 'लिंक कॉपी' : 'Copy Link')}</span>
          </button>

          <Link to={`/card/${member.membership_id}`} className="btn btn-outline">
            <ExternalLink size={15} />
            <span>{isMr ? 'कार्ड उघडा' : 'Open Card'}</span>
          </Link>
        </div>
      )}
    </div>
  );
}
