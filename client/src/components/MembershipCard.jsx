import { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { Download, FileText, Printer, Copy, Check, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';

const GENDER_MARATHI = {
  Male: 'पुरुष / Male',
  Female: 'स्त्री / Female',
  Other: 'इतर / Other',
  'Prefer not to say': 'सांगू इच्छित नाही',
};

const ROLE_MARATHI = {
  Member: 'सदस्य / Member',
  Volunteer: 'स्वयंसेवक / Volunteer',
  'Booth worker': 'बूथ कार्यकर्ता / Booth worker',
  Supporter: 'समर्थक / Supporter',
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
        {/* Top Saffron & White Wave Header */}
        <div className="digital-card-banner">
          <div className="digital-card-header-row">
            <BrandLogo size={74} />
            <div className="digital-card-title-block">
              <div className="digital-card-org">World Hindu Congress</div>
              <div className="digital-card-badge-title">डिजिटल ओळखपत्र / DIGITAL ID CARD</div>
            </div>
            <div className="digital-card-seal secondary">भारत</div>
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
                <span className="dc-lbl">नाव:</span> {member.name}
              </div>
              <div>
                <span className="dc-lbl">जन्मतारीख:</span> {formatDob(member.dob)}
              </div>
              <div>
                <span className="dc-lbl">लिंग:</span> {GENDER_MARATHI[member.gender] || member.gender}
              </div>
              <div>
                <span className="dc-lbl">मोबाईल क्रमांक:</span> {member.mobile}
              </div>
              <div>
                <span className="dc-lbl">राज्य:</span> {member.state || 'महाराष्ट्र / Maharashtra'}
              </div>
            </div>

            <div className="digital-card-col">
              <div>
                <span className="dc-lbl">जिल्हा:</span> {member.district}
              </div>
              <div>
                <span className="dc-lbl">तालुका/शहर:</span> {member.taluka}
              </div>
              <div>
                <span className="dc-lbl">प्रभाग/गाव:</span> {member.area}
              </div>
              <div>
                <span className="dc-lbl">पिन कोड:</span> {member.pin}
              </div>
              <div>
                <span className="dc-lbl">सहभाग:</span>{' '}
                <span className="id-card-role-pill">{ROLE_MARATHI[member.role] || member.role}</span>
              </div>
            </div>
          </div>

          <div className="digital-card-qr-col">
            <div className="digital-card-member-no">
              सदस्य क्रमांक: <strong>{member.membership_id}</strong>
            </div>
            <div className="id-card-qr-box" title="Scan to verify digital card on website">
              <QRCodeSVG
                value={cardUrl}
                size={92}
                bgColor="#ffffff"
                fgColor="#141c40"
                level="M"
              />
              <span className="id-card-qr-caption">Scan to Verify</span>
            </div>
          </div>
        </div>
      </div>

      {showActions && (
        <div
          className="no-print"
          style={{
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            justifyContent: 'center',
            marginTop: 18,
          }}
        >
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleDownloadPdf}
            disabled={Boolean(downloading)}
          >
            <FileText size={16} />
            <span>{downloading === 'pdf' ? 'Generating PDF...' : 'Download Card PDF'}</span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
            onClick={handleDownloadPng}
            disabled={Boolean(downloading)}
          >
            <Download size={16} />
            <span>{downloading === 'png' ? 'Preparing...' : 'Download PNG'}</span>
          </button>

          <button type="button" className="btn btn-navy" onClick={() => window.print()}>
            <Printer size={16} />
            <span>Print Card</span>
          </button>

          <button type="button" className="btn btn-outline" onClick={handleCopyLink}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? 'Link Copied' : 'Copy Card Link'}</span>
          </button>

          <Link to={`/card/${member.membership_id}`} className="btn btn-outline">
            <ExternalLink size={16} />
            <span>Open Card Page</span>
          </Link>
        </div>
      )}
    </div>
  );
}
