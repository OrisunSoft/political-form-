import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, Check, ChevronDown, FilePenLine, IdCard, Phone } from 'lucide-react';
import { Ribbon, Watermark } from '../components/Masthead.jsx';
import HeroCard from '../components/HeroCard.jsx';
import Organisation from '../components/Organisation.jsx';
import { CONTACT_LINK, CONTACT_NUMBER } from '../data/contact.js';
import { PLACEHOLDER_PHOTO } from '../data/placeholderPhoto.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useReveal } from '../useReveal.js';

const STEPS = [
  {
    Icon: FilePenLine,
    mr: ['अर्ज भरा', 'तुमची वैयक्तिक माहिती आणि पत्ता भरा.'],
    en: ['Fill in the form', 'Enter your personal details and address.'],
  },
  {
    Icon: Camera,
    mr: ['फोटो जोडा', 'पासपोर्ट फोटो निवडा आणि तिथेच योग्य आकारात क्रॉप करा.'],
    en: ['Add your photo', 'Choose a passport-style photo and crop it on the page.'],
  },
  {
    Icon: IdCard,
    mr: ['ओळखपत्र मिळवा', 'QR कोड असलेले डिजिटल ओळखपत्र लगेच डाउनलोड किंवा प्रिंट करा.'],
    en: ['Get your ID card', 'Download or print your digital ID card with its QR code right away.'],
  },
];

const MOTTO = {
  mr: ['सेवा', 'समर्पण', 'परिवर्तन'],
  en: ['Service', 'Dedication', 'Transformation'],
};

const CHECKLIST = {
  mr: ['वय १८ वर्षे किंवा अधिक', '१० अंकी मोबाईल क्रमांक', '१२ अंकी आधार क्रमांक', 'पिन कोडसह पूर्ण पत्ता', 'पासपोर्ट फोटो (JPG किंवा PNG)'],
  en: ['Age 18 years or above', '10-digit mobile number', '12-digit Aadhaar number', 'Full address with PIN code', 'Passport-style photo (JPG or PNG)'],
};

const FAQ = [
  {
    mr: ['नोंदणी कोण करू शकते?', '१८ वर्षे पूर्ण झालेली आणि भारतीय मोबाईल क्रमांक असलेली व्यक्ती नोंदणी करू शकते. एका मोबाईल क्रमांकावर एकच नोंदणी होते.'],
    en: ['Who can register?', 'Anyone aged 18 or above with an Indian mobile number. Each mobile number can be registered once.'],
  },
  {
    mr: ['माझी भूमिका कशी ठरते?', 'नोंदणीनंतर फाउंडेशनचे ॲडमिन तुमची भूमिका निवडतात. त्यानंतर ती तुमच्या ओळखपत्रावर आणि PDF मध्ये दिसते.'],
    en: ['How is my role decided?', "The foundation's admin assigns your role after you register. It then appears on your ID card and PDF."],
  },
  {
    mr: ['ओळखपत्र पुन्हा कसे मिळवायचे?', '"कार्ड शोधा" मध्ये तुमचा मोबाईल क्रमांक किंवा सदस्य क्रमांक टाका आणि कार्ड शेअर करा किंवा PDF डाउनलोड करा.'],
    en: ['How do I get my card again?', 'Enter your mobile number or membership ID under "Find card", then share the card or download it as a PDF.'],
  },
  {
    mr: ['ओळखपत्रावरील QR कोड कशासाठी आहे?', 'QR कोड स्कॅन केल्यावर तुमचे ओळखपत्र वेबसाइटवर उघडते, त्यामुळे ते खरे असल्याची खात्री करता येते.'],
    en: ['What is the QR code for?', 'Scanning it opens your card on this website, so anyone can confirm that it is genuine.'],
  },
];

function FaqItem({ id, question, answer }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`faq-item ${open ? 'open' : ''}`}>
      <h3>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span>{question}</span>
          <ChevronDown size={20} aria-hidden="true" />
        </button>
      </h3>
      <div id={id} className="faq-answer">
        <div>
          <p>{answer}</p>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const pageRef = useReveal();

  const sampleMember = {
    membership_id: 'SSF-2026-000000',
    name: isMr ? 'तुमचे नाव' : 'Your Name',
    dob: 'DD-MM-YYYY',
    gender: '-',
    blood_group: '-',
    mobile: 'XXXXXXXXXX',
    aadhaar_last4: 'XXXX',
    district: isMr ? 'पुणे' : 'Pune',
    taluka: isMr ? 'हवेली' : 'Haveli',
    area: isMr ? 'तुमचे गाव' : 'Your village',
    state: 'Maharashtra',
    pin: 'XXXXXX',
    role: 'Member',
    photo: PLACEHOLDER_PHOTO,
  };

  return (
    <main ref={pageRef}>
      <section className="hero">
        <div className="watermark-clip">
          <Watermark />
        </div>
        <div className="page-width hero-grid">
          <div className="hero-copy">
            <h1>{isMr ? 'स्वराज्याचे सारथी व्हा' : 'Be a Sarthi of Swarajya'}</h1>
            <p>
              {isMr
                ? 'स्वराज्य सारथी फाउंडेशनचे सदस्य होण्यासाठी ऑनलाइन नोंदणी करा. QR कोड असलेले डिजिटल ओळखपत्र लगेच मिळते.'
                : 'Register online to become a member of Swarajya Sarthi Foundation. You get a digital ID card with a QR code right away.'}
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-saffron btn-lg">
                {isMr ? 'नोंदणी करा' : 'Register'}
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
              <Link to="/find-card" className="hero-link">
                {isMr ? 'आधीच सदस्य आहात? कार्ड शोधा' : 'Already a member? Find your card'}
              </Link>
            </div>
          </div>

          <HeroCard member={sampleMember} qrUrl={`${window.location.origin}/register`} />
        </div>
        <Ribbon />
      </section>

      <section className="page-width journey">
        <h2 className="display" data-reveal="up">{isMr ? 'तीन टप्प्यांत नोंदणी' : 'Register in three steps'}</h2>
        <div className="road-wrap" data-reveal="road">
          <svg className="road" viewBox="0 0 1120 150" preserveAspectRatio="none" aria-hidden="true">
            <path className="road-base" d="M-900 40C-400 20-120 90 34 90 180 90 280 50 410 50 560 50 640 95 788 95 960 95 1100 30 2000 40" />
            <path className="road-line" d="M-900 40C-400 20-120 90 34 90 180 90 280 50 410 50 560 50 640 95 788 95 960 95 1100 30 2000 40" />
          </svg>
          <ol className="steps">
            {STEPS.map((step, i) => (
              <li key={step.en[0]}>
                <span className="step-icon" aria-hidden="true">
                  <step.Icon size={26} strokeWidth={1.9} />
                </span>
                <h3>
                  {isMr ? '१२३'[i] : i + 1}. {step[lang][0]}
                </h3>
                <p>{step[lang][1]}</p>
              </li>
            ))}
          </ol>
        </div>

        <div className="ready" data-reveal="up">
          <h3>{isMr ? 'अर्ज भरण्यापूर्वी हे जवळ ठेवा' : 'Keep these ready'}</h3>
          <ul>
            {CHECKLIST[lang].map((item) => (
              <li key={item}>
                <Check size={19} strokeWidth={2.6} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Organisation />

      <section className="motto">
        <div className="watermark-clip">
          <Watermark />
        </div>
        <div className="page-width">
          <p className="motto-words" data-reveal="group">
            {MOTTO[lang].map((word) => (
              <span key={word}>{word}</span>
            ))}
          </p>
          <div className="motto-foot" data-reveal="up">
            <p>{isMr ? 'वय १८ वर्षे पूर्ण आहे? तुम्हीही या कार्यात सहभागी होऊ शकता.' : 'Are you 18 or above? You can be part of this work too.'}</p>
            <Link to="/register" className="btn btn-saffron btn-lg">
              {isMr ? 'सदस्य व्हा' : 'Become a member'}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="page-width questions">
        <div data-reveal="up">
          <h2 className="display">{isMr ? 'नेहमीचे प्रश्न' : 'Common questions'}</h2>
          <div className="contact" id="contact">
            <p>{isMr ? 'आणखी काही विचारायचे आहे? फाउंडेशनला फोन करा.' : 'Need to ask something else? Call the foundation.'}</p>
            <a href={CONTACT_LINK}>
              <Phone size={19} aria-hidden="true" />
              {CONTACT_NUMBER}
            </a>
          </div>
        </div>
        <div className="faq" data-reveal="group">
          {FAQ.map((item, i) => (
            <FaqItem key={item.en[0]} id={`faq-${i}`} question={item[lang][0]} answer={item[lang][1]} />
          ))}
        </div>
      </section>
    </main>
  );
}
