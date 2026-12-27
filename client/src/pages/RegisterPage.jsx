import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import BrandLogo from '../components/BrandLogo.jsx';
import { DISTRICT_NAMES, MAHARASHTRA_DISTRICTS } from '../data/maharashtraLocations.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { CheckCircle2, RotateCcw, QrCode, UploadCloud } from 'lucide-react';

const initialForm = {
  name: '',
  dob: '',
  gender: '',
  mobile: '',
  aadhaar_no: '',
  address: '',
  area: '',
  taluka: '',
  district: '',
  pin: '',
  role: 'Member',
  consent: false,
};

export default function RegisterPage({ onOpenShareQr }) {
  const { isMr } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [customDistrict, setCustomDistrict] = useState('');
  const [customTaluka, setCustomTaluka] = useState('');
  const [photo, setPhoto] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [registeredMember, setRegisteredMember] = useState(null);

  const talukaOptions =
    form.district && form.district !== 'OTHER'
      ? MAHARASHTRA_DISTRICTS[form.district] || []
      : [];

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (name === 'district') {
      setForm((prev) => ({
        ...prev,
        district: value,
        taluka: value === 'OTHER' ? 'OTHER' : '',
      }));
      setCustomDistrict('');
      setCustomTaluka('');
      return;
    }
    if (name === 'taluka') {
      setForm((prev) => ({ ...prev, taluka: value }));
      if (value !== 'OTHER') setCustomTaluka('');
      return;
    }
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handlePhotoChange = (e) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setPhoto('');
      return;
    }

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, 900 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      setPhoto(compressed);
      URL.revokeObjectURL(objectUrl);
    };
    img.onerror = () => {
      setError(
        isMr
          ? 'हा फोटो वाचता आला नाही. कृपया JPG किंवा PNG फोटो निवडा.'
          : 'This photo could not be read. Please choose a valid JPG or PNG image.'
      );
      URL.revokeObjectURL(objectUrl);
    };
    img.src = objectUrl;
  };

  const validateAdult = (dobStr) => {
    const dob = new Date(dobStr);
    if (Number.isNaN(dob.getTime())) return false;
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const m = today.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
    return age >= 18;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateAdult(form.dob)) {
      setError(isMr ? 'अर्जदाराचे वय किमान १८ वर्षे असणे आवश्यक आहे.' : 'Applicant must be at least 18 years old.');
      return;
    }
    if (!/^[0-9]{12}$/.test(form.aadhaar_no)) {
      setError(
        isMr ? 'कृपया वैध १२ अंकी आधार क्रमांक टाका.' : 'Please enter a valid 12-digit Aadhaar number.'
      );
      return;
    }
    if (!photo) {
      setError(isMr ? 'कृपया पासपोर्ट फोटो अपलोड करा.' : 'Please upload a passport-style photo.');
      return;
    }
    if (!form.consent) {
      setError(isMr ? 'पुढे जाण्यासाठी संमती आवश्यक आहे.' : 'Please accept the consent checkbox to proceed.');
      return;
    }

    const finalDistrict = form.district === 'OTHER' ? customDistrict.trim() : form.district.trim();
    const finalTaluka = form.taluka === 'OTHER' ? customTaluka.trim() : form.taluka.trim();

    if (!finalDistrict || !finalTaluka) {
      setError(isMr ? 'कृपया जिल्हा आणि तालुका निवडा.' : 'Please select or enter both District and Taluka.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await apiRequest('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          district: finalDistrict,
          taluka: finalTaluka,
          photo,
        }),
      });
      setRegisteredMember(data.member);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || (isMr ? 'नोंदणी अयशस्वी. कृपया पुन्हा प्रयत्न करा.' : 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetNew = () => {
    setForm(initialForm);
    setCustomDistrict('');
    setCustomTaluka('');
    setPhoto('');
    setError('');
    setRegisteredMember(null);
  };

  if (registeredMember) {
    return (
      <div className="container">
        <div className="form-shell">
          <div className="card-box" style={{ textAlign: 'center', marginBottom: 18 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#f0fdf4',
                color: 'var(--success)',
                padding: '4px 12px',
                borderRadius: 999,
                fontWeight: 700,
                fontSize: '0.84rem',
                marginBottom: 8,
              }}
            >
              <CheckCircle2 size={16} />
              <span>{isMr ? 'नोंदणी यशस्वी!' : 'Registration Complete!'}</span>
            </div>
            <h2 style={{ margin: '0 0 4px', color: 'var(--brand-dark)', fontSize: '1.15rem' }}>
              {isMr ? 'तुमचे डिजिटल ओळखपत्र तयार आहे' : 'Your Digital Membership Card is Ready'}
            </h2>
            <p style={{ margin: '0 0 16px', color: 'var(--muted)', fontSize: '0.85rem' }}>
              {isMr ? 'सदस्य क्रमांक:' : 'Membership ID:'}{' '}
              <strong>{registeredMember.membership_id}</strong>.{' '}
              {isMr
                ? 'ब्राउझरमध्ये कार्ड उघडण्यासाठी QR कोड स्कॅन करा.'
                : 'Scan the QR code on the card anytime to open this verified card in any browser.'}
            </p>

            <MembershipCard member={registeredMember} />

            <div style={{ marginTop: 18 }}>
              <button type="button" className="btn btn-outline" onClick={handleResetNew}>
                <RotateCcw size={15} />
                <span>{isMr ? 'नवीन नोंदणी करा' : 'Register Another Member'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="form-shell">
        <div
          className="card-box"
          style={{
            marginBottom: 12,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            background: '#fff5f2',
            borderColor: '#fecaca',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BrandLogo size={54} />
            <div>
              <strong style={{ color: 'var(--brand-dark)', display: 'block', fontSize: '0.96rem' }}>
                {isMr ? 'सदस्य नोंदणी अर्ज' : 'Member Registration Form'}
              </strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                {isMr
                  ? 'नोंदणी पूर्ण करून तुमचे डिजिटल ओळखपत्र व QR कोड त्वरित मिळवा.'
                  : 'Submit to get your instant Digital ID Card with QR verification.'}
              </span>
            </div>
          </div>
          <button type="button" className="btn btn-outline" onClick={onOpenShareQr}>
            <QrCode size={15} />
            <span>{isMr ? 'फॉर्म शेअर करा' : 'Share Form'}</span>
          </button>
        </div>

        <form className="card-box" onSubmit={handleSubmit}>
          <h2 className="section-heading">
            {isMr ? 'वैयक्तिक माहिती' : 'Personal Details'}
          </h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="name">{isMr ? 'पूर्ण नाव *' : 'Full Name *'}</label>
              <input
                id="name"
                name="name"
                className="form-control"
                value={form.name}
                onChange={handleChange}
                maxLength={100}
                placeholder={isMr ? 'उदा. कुणाल सुरेश गोर्डे' : 'e.g. Kunal Suresh Gorde'}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="dob">{isMr ? 'जन्मतारीख (१८+) *' : 'Date of Birth (18+) *'}</label>
              <input
                id="dob"
                name="dob"
                type="date"
                className="form-control"
                value={form.dob}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="gender">{isMr ? 'लिंग *' : 'Gender *'}</label>
              <select
                id="gender"
                name="gender"
                className="form-control"
                value={form.gender}
                onChange={handleChange}
                required
              >
                <option value="">{isMr ? 'निवडा' : 'Select'}</option>
                <option value="Female">{isMr ? 'स्त्री' : 'Female'}</option>
                <option value="Male">{isMr ? 'पुरुष' : 'Male'}</option>
                <option value="Other">{isMr ? 'इतर' : 'Other'}</option>
                <option value="Prefer not to say">{isMr ? 'सांगू इच्छित नाही' : 'Prefer not to say'}</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="mobile">{isMr ? 'मोबाईल क्रमांक *' : 'Mobile Number *'}</label>
              <input
                id="mobile"
                name="mobile"
                type="tel"
                inputMode="numeric"
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                className="form-control"
                value={form.mobile}
                onChange={handleChange}
                placeholder={isMr ? '१० अंकी मोबाईल क्रमांक' : '10-digit mobile number'}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="aadhaar_no">
                {isMr ? 'आधार क्रमांक *' : 'Aadhaar Number *'}
              </label>
              <input
                id="aadhaar_no"
                name="aadhaar_no"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{12}"
                maxLength={12}
                className="form-control"
                value={form.aadhaar_no}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    aadhaar_no: e.target.value.replace(/\D/g, '').slice(0, 12),
                  }))
                }
                placeholder={isMr ? '१२ अंकी आधार क्रमांक' : '12-digit Aadhaar number'}
                required
              />
            </div>
          </div>

          <h2 className="section-heading">{isMr ? 'पत्ता' : 'Address'}</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="address">
                {isMr ? 'घर, रस्ता, खूण *' : 'House, Street, Landmark *'}
              </label>
              <textarea
                id="address"
                name="address"
                rows={2}
                maxLength={300}
                className="form-control"
                value={form.address}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="district">{isMr ? 'जिल्हा *' : 'District *'}</label>
              <select
                id="district"
                name="district"
                className="form-control"
                value={form.district}
                onChange={handleChange}
                required
              >
                <option value="">{isMr ? '-- जिल्हा निवडा --' : '-- Select District --'}</option>
                {DISTRICT_NAMES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="OTHER">{isMr ? 'इतर (हाताने लिहा)' : 'Other (Type manually)'}</option>
              </select>
              {form.district === 'OTHER' && (
                <input
                  type="text"
                  className="form-control"
                  style={{ marginTop: 6 }}
                  placeholder={isMr ? 'जिल्ह्याचे नाव लिहा' : 'Enter district name'}
                  value={customDistrict}
                  onChange={(e) => setCustomDistrict(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="taluka">{isMr ? 'तालुका *' : 'Taluka *'}</label>
              {form.district !== 'OTHER' ? (
                <select
                  id="taluka"
                  name="taluka"
                  className="form-control"
                  value={form.taluka}
                  onChange={handleChange}
                  disabled={!form.district}
                  required
                >
                  <option value="">
                    {form.district
                      ? isMr ? '-- तालुका निवडा --' : '-- Select Taluka --'
                      : isMr ? 'प्रथम जिल्हा निवडा' : 'Select District first'}
                  </option>
                  {talukaOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  {form.district && (
                    <option value="OTHER">{isMr ? 'इतर (हाताने लिहा)' : 'Other (Type manually)'}</option>
                  )}
                </select>
              ) : null}
              {(form.district === 'OTHER' || form.taluka === 'OTHER') && (
                <input
                  type="text"
                  className="form-control"
                  style={{ marginTop: form.district === 'OTHER' ? 0 : 6 }}
                  placeholder={isMr ? 'तालुक्याचे नाव लिहा' : 'Enter taluka name'}
                  value={customTaluka}
                  onChange={(e) => setCustomTaluka(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="area">{isMr ? 'प्रभाग किंवा गाव *' : 'Ward or Village *'}</label>
              <input
                id="area"
                name="area"
                className="form-control"
                value={form.area}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="pin">{isMr ? 'पिन कोड *' : 'PIN Code *'}</label>
              <input
                id="pin"
                name="pin"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                className="form-control"
                value={form.pin}
                onChange={handleChange}
                placeholder={isMr ? '६ अंकी पिन कोड' : '6-digit PIN'}
                required
              />
            </div>
          </div>

          <h2 className="section-heading">{isMr ? 'सहभाग आणि फोटो' : 'Role and Photo'}</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="role">{isMr ? 'मला सहभागी व्हायचे आहे *' : 'I want to join as *'}</label>
              <select
                id="role"
                name="role"
                className="form-control"
                value={form.role}
                onChange={handleChange}
              >
                <option value="Member">{isMr ? 'सदस्य' : 'Member'}</option>
                <option value="Volunteer">{isMr ? 'स्वयंसेवक' : 'Volunteer'}</option>
                <option value="Booth worker">{isMr ? 'बूथ कार्यकर्ता' : 'Booth worker'}</option>
                <option value="Supporter">{isMr ? 'समर्थक' : 'Supporter'}</option>
              </select>
            </div>

            <div className="form-group full">
              <label htmlFor="photo">{isMr ? 'पासपोर्ट फोटो *' : 'Passport-style Photo *'}</label>
              <div className="photo-upload-row">
                <label
                  htmlFor="photo"
                  className="btn btn-outline"
                  style={{ margin: 0, cursor: 'pointer' }}
                >
                  <UploadCloud size={15} />
                  <span>
                    {photo
                      ? isMr ? 'फोटो बदला' : 'Change Photo'
                      : isMr ? 'फोटो अपलोड करा (JPG / PNG)' : 'Upload Photo (JPG / PNG)'}
                  </span>
                </label>
                <input
                  id="photo"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
                {photo && <img src={photo} alt="Preview" className="photo-preview" />}
              </div>
            </div>
          </div>

          <label className="consent-box">
            <input
              type="checkbox"
              name="consent"
              checked={form.consent}
              onChange={handleChange}
              required
            />
            <span style={{ fontSize: '0.84rem' }}>
              {isMr
                ? 'वरील माहिती व फोटो साठवण्यास आणि स्वराज्य सारथी फाउंडेशनच्या उपक्रमांसाठी संपर्क करण्यास माझी संमती आहे. मी ती हटवण्याची विनंती करू शकतो/शकते.'
                : 'I agree that Swarajya Sarthi Foundation may store these details and my photo, and contact me about its activities. I can ask for them to be deleted.'}
            </span>
          </label>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 14, padding: '10px 14px', fontSize: '0.95rem' }}
            disabled={submitting}
          >
            {submitting
              ? isMr ? 'नोंदणी जतन करत आहे...' : 'Saving...'
              : isMr ? 'नोंदणी करा आणि कार्ड मिळवा' : 'Register & Get Card'}
          </button>
        </form>
      </div>
    </div>
  );
}
