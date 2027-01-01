import { useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { FileText, Share2 } from 'lucide-react';
import { CARD_HEIGHT_MM, CARD_WIDTH_MM, CardBack, CardFront } from './IdCard.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

// `frontOnly` shows just the front; `fit` keeps both sides inside a dialog without scrolling
export default function MembershipCard({ member, showActions = true, qrUrl, fit = false, frontOnly = false }) {
  const frontRef = useRef(null);
  const backRef = useRef(null);
  const [downloading, setDownloading] = useState('');
  const [shareNote, setShareNote] = useState('');
  const { isMr } = useLanguage();

  if (!member) return null;

  const cardUrl = `${window.location.origin}/card/${member.membership_id}`;

  const fileName = `${member.membership_id}-${member.name.replace(/\s+/g, '_')}`;
  // 2140 pixels across the card is about 635 dots per inch, enough for a sharp print
  const makePng = (ref) => toPng(ref.current, { pixelRatio: 2.5, backgroundColor: '#ffffff' });
  const savePng = (dataUrl) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName}.png`;
    a.click();
  };

  // Sends the card picture and its link together through the device's share menu
  const handleShare = async () => {
    try {
      setShareNote('');
      setDownloading('share');
      const dataUrl = await makePng(frontRef);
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
    try {
      setDownloading('pdf');
      const front = await makePng(frontRef);
      const back = await makePng(backRef);
      // Two pages of exactly one card each, ready for a card printer or an ID pouch
      const size = [CARD_WIDTH_MM, CARD_HEIGHT_MM];
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: size });
      pdf.addImage(front, 'PNG', 0, 0, ...size, undefined, 'FAST');
      pdf.addPage(size, 'landscape');
      pdf.addImage(back, 'PNG', 0, 0, ...size, undefined, 'FAST');
      // Asks the PDF reader to print at 100% instead of stretching the card to the paper
      pdf.viewerPreferences({ PrintScaling: 'None' });
      pdf.save(`${fileName}.pdf`);
    } catch (err) {
      console.error('Failed to export card PDF:', err);
    } finally {
      setDownloading('');
    }
  };

  return (
    <div className={`id-card-wrapper ${fit ? 'fit' : ''}`}>
      <div className={`card-sides ${frontOnly ? 'single' : ''}`}>
        <figure className="card-side">
          <CardFront member={member} qrUrl={qrUrl || cardUrl} />
          {!frontOnly && <figcaption>{isMr ? 'पुढची बाजू' : 'Front'}</figcaption>}
        </figure>
        {!frontOnly && (
          <figure className="card-side">
            <CardBack member={member} />
            <figcaption>{isMr ? 'मागची बाजू' : 'Back'}</figcaption>
          </figure>
        )}
      </div>

      {showActions && (
        <div className="card-export" aria-hidden="true">
          <CardFront member={member} qrUrl={qrUrl || cardUrl} cardRef={frontRef} />
          <CardBack member={member} cardRef={backRef} />
        </div>
      )}

      {showActions && (
        <div className="card-actions no-print">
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
