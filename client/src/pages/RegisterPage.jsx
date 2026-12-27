import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import { DISTRICT_NAMES, MAHARASHTRA_DISTRICTS } from '../data/maharashtraLocations.js';
import { CheckCircle2, RotateCcw, QrCode, UploadCloud } from 'lucide-react';

const initialForm = {
  name: '',
  dob: '',
  gender: '',
  mobile: '',
  address: '',
  area: '',
  taluka: '',
  district: '',
  pin: '',
  role: 'Member',
  consent: false,
};

export default function RegisterPage({ onOpenShareQr }) {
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
      setError('This photo could not be read. Please choose a valid JPG or PNG image.');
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
      setError('Applicant must be at least 18 years old.');
      return;
    }
    if (!photo) {
      setError('Please upload a passport-style photo.');
      return;
    }
    if (!form.consent) {
      setError('Please accept the consent checkbox to proceed.');
      return;
    }

    const finalDistrict = form.district === 'OTHER' ? customDistrict.trim() : form.district.trim();
    const finalTaluka = form.taluka === 'OTHER' ? customTaluka.trim() : form.taluka.trim();

    if (!finalDistrict || !finalTaluka) {
      setError('Please select or enter both District and Taluka.');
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
      setError(err.message || 'Registration failed. Please try again.');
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
          <div className="card-box" style={{ textAlign: 'center', marginBottom: 22 }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                background: '#eaf7f0',
                color: 'var(--success)',
                padding: '6px 14px',
                borderRadius: 999,
                fontWeight: 800,
                marginBottom: 10,
              }}
            >
              <CheckCircle2 size={18} />
              <span>नोंदणी यशस्वी / Registration Complete!</span>
            </div>
            <h2 style={{ margin: '0 0 6px', color: 'var(--navy)' }}>
              Your Digital Membership Card is Ready
            </h2>
            <p style={{ margin: '0 0 20px', color: 'var(--muted)' }}>
              Membership ID: <strong>{registeredMember.membership_id}</strong>. Scan the QR code on the card anytime to open this verified card in any browser.
            </p>

            <MembershipCard member={registeredMember} />

            <div style={{ marginTop: 22 }}>
              <button type="button" className="btn btn-outline" onClick={handleResetNew}>
                <RotateCcw size={16} />
                <span>Register Another Member</span>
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
            marginBottom: 16,
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            background: 'linear-gradient(90deg, #fff 0%, var(--saffron-soft) 100%)',
          }}
        >
          <div>
            <strong style={{ color: 'var(--navy)', display: 'block' }}>
              राजकीय नोंदणी अर्ज / Political Registration Form
            </strong>
            <span style={{ fontSize: '0.88rem', color: 'var(--muted)' }}>
              Fill the form below to receive your instant Digital Membership Card with QR verification.
            </span>
          </div>
          <button type="button" className="btn btn-outline" onClick={onOpenShareQr}>
            <QrCode size={16} />
            <span>Share Form QR</span>
          </button>
        </div>

        <form className="card-box" onSubmit={handleSubmit}>
          <h2 className="section-heading">वैयक्तिक माहिती / Personal Details</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="name">पूर्ण नाव / Full Name *</label>
              <input
                id="name"
                name="name"
                className="form-control"
                value={form.name}
                onChange={handleChange}
                maxLength={100}
                placeholder="उदा. कुणाल सुरेश गोर्डे / e.g. Kunal Suresh Gorde"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="dob">जन्मतारीख / Date of Birth (18+) *</label>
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
              <label htmlFor="gender">लिंग / Gender *</label>
              <select
                id="gender"
                name="gender"
                className="form-control"
                value={form.gender}
                onChange={handleChange}
                required
              >
                <option value="">Select</option>
                <option value="Female">स्त्री / Female</option>
                <option value="Male">पुरुष / Male</option>
                <option value="Other">इतर / Other</option>
                <option value="Prefer not to say">सांगू इच्छित नाही / Prefer not to say</option>
              </select>
            </div>

            <div className="form-group full">
              <label htmlFor="mobile">मोबाईल क्रमांक / Mobile Number *</label>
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
                placeholder="10-digit mobile number"
                required
              />
            </div>
          </div>

          <h2 className="section-heading">पत्ता / Address</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="address">घर, रस्ता, खूण / House, Street, Landmark *</label>
              <textarea
                id="address"
                name="address"
                rows={3}
                maxLength={300}
                className="form-control"
                value={form.address}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="area">प्रभाग किंवा गाव / Ward or Village *</label>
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
              <label htmlFor="district">जिल्हा / District *</label>
              <select
                id="district"
                name="district"
                className="form-control"
                value={form.district}
                onChange={handleChange}
                required
              >
                <option value="">-- जिल्हा निवडा / Select District --</option>
                {DISTRICT_NAMES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="OTHER">इतर / Other (Type manually)</option>
              </select>
              {form.district === 'OTHER' && (
                <input
                  type="text"
                  className="form-control"
                  style={{ marginTop: 8 }}
                  placeholder="Enter district name"
                  value={customDistrict}
                  onChange={(e) => setCustomDistrict(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="taluka">तालुका / Taluka *</label>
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
                      ? '-- तालुका निवडा / Select Taluka --'
                      : 'प्रथम जिल्हा निवडा / Select District first'}
                  </option>
                  {talukaOptions.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                  {form.district && <option value="OTHER">इतर / Other (Type manually)</option>}
                </select>
              ) : null}
              {(form.district === 'OTHER' || form.taluka === 'OTHER') && (
                <input
                  type="text"
                  className="form-control"
                  style={{ marginTop: form.district === 'OTHER' ? 0 : 8 }}
                  placeholder="Enter taluka name"
                  value={customTaluka}
                  onChange={(e) => setCustomTaluka(e.target.value)}
                  required
                />
              )}
            </div>

            <div className="form-group">
              <label htmlFor="pin">पिन कोड / PIN Code *</label>
              <input
                id="pin"
                name="pin"
                inputMode="numeric"
                pattern="[1-9][0-9]{5}"
                maxLength={6}
                className="form-control"
                value={form.pin}
                onChange={handleChange}
                placeholder="6-digit PIN"
                required
              />
            </div>
          </div>

          <h2 className="section-heading">सहभाग आणि फोटो / Role and Photo</h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="role">मला सहभागी व्हायचे आहे / I want to join as *</label>
              <select
                id="role"
                name="role"
                className="form-control"
                value={form.role}
                onChange={handleChange}
              >
                <option value="Member">सदस्य / Member</option>
                <option value="Volunteer">स्वयंसेवक / Volunteer</option>
                <option value="Booth worker">बूथ कार्यकर्ता / Booth worker</option>
                <option value="Supporter">समर्थक / Supporter</option>
              </select>
            </div>

            <div className="form-group full">
              <label htmlFor="photo">पासपोर्ट फोटो / Passport-style Photo *</label>
              <div className="photo-upload-row">
                <label
                  htmlFor="photo"
                  className="btn btn-outline"
                  style={{ margin: 0, cursor: 'pointer' }}
                >
                  <UploadCloud size={16} />
                  <span>{photo ? 'Change Photo' : 'Upload Photo (JPG / PNG)'}</span>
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
            <span style={{ fontSize: '0.9rem' }}>
              वरील माहिती व फोटो साठवण्यास आणि राजकीय उपक्रमांसाठी संपर्क करण्यास माझी संमती आहे. मी ती हटवण्याची विनंती करू शकतो/शकते.
              <br />
              I agree that World Hindu Congress may store these details and my photo, and contact me about its activities. I can ask for them to be deleted.
            </span>
          </label>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 18, padding: '14px', fontSize: '1.1rem' }}
            disabled={submitting}
          >
            {submitting ? 'नोंदणी जतन करत आहे / Saving...' : 'नोंदणी करा / Register & Get Card'}
          </button>
        </form>
      </div>
    </div>
  );
}
