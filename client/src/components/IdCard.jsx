import { useLayoutEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import BrandLogo from './BrandLogo.jsx';
import { Ribbon, Watermark } from './Masthead.jsx';
import { CONTACT_NUMBER } from '../data/contact.js';
import { GENDER_LABELS } from '../data/roles.js';
import { describePost, districtName } from '../../../shared/posts.js';
import { useLanguage } from '../context/LanguageContext.jsx';

// Standard ID card size (CR80, the size of an ATM card). The styles use the same millimetres.
export const CARD_WIDTH_MM = 85.6;
export const CARD_HEIGHT_MM = 53.98;

function formatDob(dobValue) {
  if (!dobValue) return '-';
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobValue);
  if (iso) return `${iso[3]}-${iso[2]}-${iso[1]}`;
  const d = new Date(dobValue);
  if (Number.isNaN(d.getTime())) return String(dobValue).slice(0, 10);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${dd}-${mm}-${d.getFullYear()}`;
}

// Long names and posts get smaller until they fit, because the card itself cannot grow
function useFitText(deps) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    let active = true;
    const fit = () => {
      const box = ref.current;
      if (!active || !box) return;
      // On the front the name below the post shrinks with it
      const scaled = box.closest('.idc-main') || box;
      let scale = 1;
      box.classList.remove('tight');
      scaled.style.setProperty('--fit', scale);
      const overflows = (el) => el.scrollHeight > el.clientHeight + 1;
      while ((overflows(box) || overflows(scaled)) && scale > 0.5) {
        scale -= 0.04;
        // Little room left, so the lines sit closer together too
        if (scale < 0.76) box.classList.add('tight');
        scaled.style.setProperty('--fit', scale.toFixed(2));
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    return () => {
      active = false;
    };
  }, deps);
  return ref;
}

function Fields({ rows }) {
  return (
    <dl className="idc-fields">
      {rows
        .filter(([, value]) => value)
        .map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}

export function CardFront({ member, qrUrl, cardRef }) {
  const { isMr } = useLanguage();
  const post = describePost(member, isMr ? 'mr' : 'en');
  const postPlace = post && !post.general ? [post.level, post.area].filter(Boolean).join(', ') : '';
  const titleRef = useFitText([member.name, post?.title, postPlace]);

  return (
    <div ref={cardRef} className="id-card idc-front">
      <div className="idc-head">
        <BrandLogo className="idc-logo" />
        <div className="idc-org">
          <strong lang="mr">स्वराज्य सारथी फाउंडेशन</strong>
          <span lang="en">Swarajya Sarthi Foundation</span>
          <small lang="en">Reg. No. Maha/2254/2026</small>
        </div>
      </div>
      <Ribbon />

      <div className="idc-body">
        <Watermark />
        <img className="idc-photo" src={member.photo} alt={member.name} />
        <div className="idc-main">
          <div ref={titleRef} className="idc-title">
            {/* Shown only after an admin has assigned a post */}
            {post && <span>{post.title}</span>}
            {postPlace && <small>{postPlace}</small>}
          </div>
          <div className="idc-row">
            <Fields
              rows={[
                [isMr ? 'नाव' : 'Name', member.name],
                [isMr ? 'सदस्य क्र.' : 'Member ID', member.membership_id],
                [isMr ? 'जन्मतारीख' : 'DOB', formatDob(member.dob)],
                [isMr ? 'रक्तगट' : 'Blood', member.blood_group !== 'Unknown' && member.blood_group],
                [isMr ? 'मोबाईल' : 'Mobile', member.mobile],
              ]}
            />
            <div className="idc-qr">
              <QRCodeSVG value={qrUrl} size={150} bgColor="#ffffff" fgColor="#1c0f0c" level="M" />
              <span>{isMr ? 'स्कॅन करा' : 'Scan to verify'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="idc-foot">
        <span>{isMr ? 'सेवा, समर्पण, परिवर्तन' : 'Service, Dedication, Transformation'}</span>
        <span>
          {isMr ? 'संपर्क' : 'Contact'} <strong>{CONTACT_NUMBER}</strong>
        </span>
      </div>
    </div>
  );
}

export function CardBack({ member, cardRef }) {
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const aadhaar = member.aadhaar_last4 || (member.aadhaar_no && String(member.aadhaar_no).slice(-4));
  const bodyRef = useFitText([member.name, member.area, member.taluka, member.district, lang]);

  return (
    <div ref={cardRef} className="id-card idc-back">
      <div className="idc-head">
        <strong>{isMr ? 'सदस्याची माहिती' : 'Member details'}</strong>
        <span>{member.membership_id}</span>
      </div>
      <div ref={bodyRef} className="idc-back-body">
        <Watermark />
        <Fields
          rows={[
            [isMr ? 'नाव' : 'Name', member.name],
            [isMr ? 'गाव / प्रभाग' : 'Village / Ward', member.area],
            [isMr ? 'तालुका' : 'Taluka', member.taluka],
            [isMr ? 'जिल्हा' : 'District', districtName(member.district, lang)],
            [
              isMr ? 'राज्य, पिन' : 'State, PIN',
              `${!member.state || member.state === 'Maharashtra' ? (isMr ? 'महाराष्ट्र' : 'Maharashtra') : member.state}, ${member.pin}`,
            ],
            [isMr ? 'लिंग' : 'Gender', GENDER_LABELS[member.gender]?.[lang] || member.gender],
            [isMr ? 'आधार' : 'Aadhaar', aadhaar && `XXXX XXXX ${aadhaar}`],
          ]}
        />
      </div>
      <div className="idc-return">
        <p>
          {isMr
            ? 'हे ओळखपत्र सापडल्यास कृपया फाउंडेशनला कळवा.'
            : 'If found, please contact the foundation.'}
        </p>
        <p>
          <strong>{CONTACT_NUMBER}</strong>
          <span>{isMr ? 'पुणे, महाराष्ट्र' : 'Pune, Maharashtra'}</span>
        </p>
      </div>
    </div>
  );
}
