import { useLayoutEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { FileText, Share2 } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import { GENDER_LABELS } from '../data/roles.js';
import { describePost } from '../../../shared/posts.js';
import { useLanguage } from '../context/LanguageContext.jsx';

const CONTACT_NUMBER = '+91 89753 03158';

function formatDob(dobValue) {
  if (!dobValue) return '-';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobValue);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const d = new Date(dobValue);
  if (Number.isNaN(d.getTime())) return String(dobValue).slice(0, 10);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

export default function MembershipCard({ member, showActions = true, qrUrl, fit = false }) {
  const cardRef = useRef(null);
  const fitRef = useRef(null);
  const [fitted, setFitted] = useState(null);
  const [downloading, setDownloading] = useState('');
  const [shareNote, setShareNote] = useState('');
  const actionsRef = useRef(null);
  const { isMr } = useLanguage();

  // Inside a dialog the whole card is scaled down until no scrolling is needed.
  // Only the wrapper is scaled, so PNG and PDF files keep their full size.
  useLayoutEffect(() => {
    if (!fit) return undefined;
    const card = cardRef.current;
    const panel = fitRef.current.closest('.modal-panel');
    const update = () => {
      const around = panel.scrollHeight - fitRef.current.offsetHeight;
      const room = window.innerHeight - 28 - around;
      const scale = Math.min(1, Math.max(0.55, room / card.offsetHeight));
      setFitted({ scale, height: Math.floor(card.offsetHeight * scale) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(card);
    if (actionsRef.current) observer.observe(actionsRef.current);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [fit]);

  if (!member) return null;

  const post = describePost(member, isMr ? 'mr' : 'en');
  const cardUrl = `${window.location.origin}/card/${member.membership_id}`;

  const fileName = `${member.membership_id}-${member.name.replace(/\s+/g, '_')}`;
  const makePng = () => toPng(cardRef.current, { pixelRatio: 2.5, backgroundColor: '#ffffff' });
  const savePng = (dataUrl) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName}.png`;
    a.click();
  };

  // Sends the card picture and its link together through the device's share menu
  const handleShare = async () => {
    if (!cardRef.current) return;
    try {
      setShareNote('');
      setDownloading('share');
      const dataUrl = await makePng();
      const blob = await (await fetch(dataUrl)).blob();
      const file = new File([blob], `${fileName}.png`, { type: 'image/png' });
      const org = isMr ? 'स्वराज्य सारथी फाउंडेशन' : 'Swarajya Sarthi Foundation';
      const title = isMr ? `${member.name} यांचे डिजिटल ओळखपत्र` : `Digital ID card of ${member.name}`;
      // The link is part of the text because many apps drop a separate url when a file is attached
      const text = `${title}\n${org}\n${cardUrl}`;

      if (navigator.canShare?.({ files: [file], text })) {
        try {
          await navigator.share({ files: [file], title, text });
          return;
        } catch (err) {
          if (err.name === 'AbortError') return;
        }
      }
      // This browser cannot share files: save the picture and copy the text instead
      savePng(dataUrl);
      const textCopied = await navigator.clipboard.writeText(text).then(() => true, () => false);
      setShareNote(
        textCopied
          ? isMr
            ? 'या ब्राउझरमध्ये थेट शेअर होत नाही. कार्डचा फोटो डाउनलोड झाला आणि लिंक कॉपी झाली. मेसेजमध्ये फोटो जोडा आणि लिंक पेस्ट करा.'
            : 'This browser cannot share directly. The card picture is downloaded and the link is copied. Attach the picture and paste the link in your message.'
          : isMr
            ? `कार्डचा फोटो डाउनलोड झाला. त्यासोबत ही लिंक पाठवा: ${cardUrl}`
            : `The card picture is downloaded. Send this link with it: ${cardUrl}`
      );
    } catch (err) {
      console.error('Failed to share card:', err);
      setShareNote(isMr ? 'कार्ड शेअर करता आले नाही. पुन्हा प्रयत्न करा.' : 'Could not share the card. Please try again.');
    } finally {
      setDownloading('');
    }
  };

  const handleDownloadPdf = async () => {
    if (!cardRef.current) return;
    try {
      setDownloading('pdf');
      const dataUrl = await makePng();
      const rect = cardRef.current.getBoundingClientRect();
      const widthMm = 148;
      const heightMm = (rect.height / rect.width) * widthMm;
      const pdf = new jsPDF({
        orientation: widthMm >= heightMm ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [widthMm, heightMm],
      });
      pdf.addImage(dataUrl, 'PNG', 0, 0, widthMm, heightMm, undefined, 'FAST');
      pdf.save(`${fileName}.pdf`);
    } catch (err) {
      console.error('Failed to export card PDF:', err);
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className={`id-card-wrapper ${fit ? 'fit' : ''}`}>
      <div ref={fitRef} className="card-fit" style={fitted ? { height: fitted.height } : undefined}>
        <div className="card-fit-inner" style={fitted ? { transform: `scale(${fitted.scale})` } : undefined}>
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

            {/* Office bearers get their post in a full-width line of its own */}
            {post && !post.general && (
              <div className="digital-card-post">
                <strong>{[post.title, post.area].filter(Boolean).join(', ')}</strong>
                <span>{post.level}</span>
              </div>
            )}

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
                  {member.blood_group && member.blood_group !== 'Unknown' && (
                    <div>
                      <span className="dc-lbl">{isMr ? 'रक्तगट:' : 'Blood Group:'}</span> {member.blood_group}
                    </div>
                  )}
                  {/* Shown only after an admin has assigned a role */}
                  {post?.general && (
                    <div>
                      <span className="dc-lbl">{isMr ? 'भूमिका:' : 'Role:'}</span>{' '}
                      <span className="id-card-role-pill">{post.title}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="digital-card-qr-col">
                <div className="digital-card-member-no">
                  {isMr ? 'सदस्य क्र.:' : 'Member ID:'} <strong>{member.membership_id}</strong>
                </div>
                <div className="id-card-qr-box" title="Scan to verify digital card on website">
                  <QRCodeSVG
                    value={qrUrl || cardUrl}
                    size={88}
                    bgColor="#ffffff"
                    fgColor="#0f172a"
                    level="M"
                  />
                  <span className="id-card-qr-caption">{isMr ? 'स्कॅन करा' : 'Scan to Verify'}</span>
                </div>
              </div>
            </div>

            <div className="digital-card-contact">
              {isMr ? 'फाउंडेशन संपर्क:' : 'Foundation contact:'} <strong>{CONTACT_NUMBER}</strong>
            </div>
          </div>
        </div>
      </div>

      {showActions && (
        <div ref={actionsRef} className="card-actions no-print">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleShare}
            disabled={Boolean(downloading)}
          >
            <Share2 size={15} />
            <span>
              {downloading === 'share'
                ? isMr ? 'तयार होत आहे...' : 'Preparing...'
                : isMr ? 'शेअर करा' : 'Share'}
            </span>
          </button>

          <button
            type="button"
            className="btn btn-outline"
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
          {shareNote && <p className="share-note" role="status">{shareNote}</p>}
        </div>
      )}
    </div>
  );
}
