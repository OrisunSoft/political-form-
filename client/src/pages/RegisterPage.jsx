import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import Masthead from '../components/Masthead.jsx';
import PhotoCropModal from '../components/PhotoCropModal.jsx';
import { DISTRICT_NAMES, MAHARASHTRA_DISTRICTS } from '../data/maharashtraLocations.js';
import { PLACEHOLDER_PHOTO } from '../data/placeholderPhoto.js';
import { GENDER_LABELS } from '../data/roles.js';
import Select from '../components/Select.jsx';
import { BLOOD_GROUPS, bloodGroupName } from '../../../shared/bloodGroups.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import { RotateCcw, UploadCloud } from 'lucide-react';

const initialForm = {
  name: '',
  dob: '',
  gender: '',
  blood_group: '',
  mobile: '',
  aadhaar_no: '',
  address: '',
  area: '',
  taluka: '',
  district: '',
  pin: '',
  consent: false,
};

export default function RegisterPage() {
  const { isMr } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [customDistrict, setCustomDistrict] = useState('');
  const [customTaluka, setCustomTaluka] = useState('');
  const [photo, setPhoto] = useState('');
  const [cropSource, setCropSource] = useState('');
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
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(
        isMr
          ? 'हा फोटो वाचता आला नाही. कृपया JPG किंवा PNG फोटो निवडा.'
          : 'This photo could not be read. Please choose a valid JPG or PNG image.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCropSource(reader.result);
      }
    };
    reader.readAsDataURL(file);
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
      <main className="enter">
        <Masthead
          title={isMr ? 'तुमचे ओळखपत्र तयार आहे' : 'Your ID card is ready'}
          text={
            isMr
              ? `नोंदणी यशस्वी झाली. तुमचा सदस्य क्रमांक ${registeredMember.membership_id} आहे.`
              : `Registration complete. Your membership ID is ${registeredMember.membership_id}.`
          }
        />
        <div className="page-width card-stage">
          <MembershipCard member={registeredMember} />

          <p className="role-note">
            {isMr
              ? 'तुमची भूमिका फाउंडेशनकडून निश्चित केली जाईल. त्यानंतर "कार्ड शोधा" मधून कार्ड पुन्हा डाउनलोड केल्यास त्यावर भूमिका दिसेल.'
              : 'The foundation will assign your role. Once it does, download your card again from "Find card" to see the role on it.'}
          </p>
          <button type="button" className="text-btn" onClick={handleResetNew}>
            <RotateCcw size={17} aria-hidden="true" />
            <span>{isMr ? 'आणखी एक नोंदणी करा' : 'Register another member'}</span>
          </button>
        </div>
      </main>
    );
  }

  // Mirrors the form on the sample card while it is being filled in
  const draftMember = {
    membership_id: 'SSF-XXXX-XXXXXX',
    name: form.name.trim() || (isMr ? 'तुमचे नाव' : 'Your Name'),
    dob: form.dob || 'DD-MM-YYYY',
    gender: form.gender || '-',
    blood_group: form.blood_group || '-',
    mobile: form.mobile || 'XXXXXXXXXX',
    aadhaar_last4: form.aadhaar_no.length === 12 ? form.aadhaar_no.slice(-4) : 'XXXX',
    district: (form.district === 'OTHER' ? customDistrict : form.district) || '-',
    taluka: (form.taluka === 'OTHER' ? customTaluka : form.taluka) || '-',
    area: form.area || '-',
    pin: form.pin || 'XXXXXX',
    photo: photo || PLACEHOLDER_PHOTO,
  };

  return (
    <main>
      <Masthead
        title={isMr ? 'सदस्य नोंदणी' : 'Member registration'}
        text={isMr ? 'खालील सर्व माहिती आवश्यक आहे.' : 'All of the details below are required.'}
      />
      <div className="page-width register-layout">
        <form className="reg-form" onSubmit={handleSubmit}>
          <h2 className="section-heading">
            {isMr ? 'वैयक्तिक माहिती' : 'Personal Details'}
          </h2>
          <div className="form-grid">
            <div className="form-group full">
              <label htmlFor="name">{isMr ? 'पूर्ण नाव' : 'Full Name'}</label>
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
              <label htmlFor="dob">{isMr ? 'जन्मतारीख (१८+)' : 'Date of Birth (18+)'}</label>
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
              <label htmlFor="blood_group">{isMr ? 'रक्तगट' : 'Blood Group'}</label>
              <Select
                id="blood_group"
                name="blood_group"
                value={form.blood_group}
                onChange={handleChange}
                required
              >
                <option value="">{isMr ? 'रक्तगट निवडा' : 'Select blood group'}</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>{bloodGroupName(group, isMr ? 'mr' : 'en')}</option>
                ))}
              </Select>
            </div>

            <fieldset className="form-group full choice-group">
              <legend>{isMr ? 'लिंग' : 'Gender'}</legend>
              <div>
                {Object.entries(GENDER_LABELS).map(([value, label]) => (
                  <label key={value} className="choice">
                    <input
                      type="radio"
                      name="gender"
                      value={value}
                      checked={form.gender === value}
                      onChange={handleChange}
                      required
                    />
                    <span>{isMr ? label.mr : label.en}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="form-group">
              <label htmlFor="mobile">{isMr ? 'मोबाईल क्रमांक' : 'Mobile Number'}</label>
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
                {isMr ? 'आधार क्रमांक' : 'Aadhaar Number'}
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
                {isMr ? 'घर, रस्ता, खूण' : 'House, Street, Landmark'}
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
              <label htmlFor="district">{isMr ? 'जिल्हा' : 'District'}</label>
              <Select
                id="district"
                name="district"
                value={form.district}
                onChange={handleChange}
                required
              >
                <option value="">{isMr ? 'जिल्हा निवडा' : 'Select district'}</option>
                {DISTRICT_NAMES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
                <option value="OTHER">{isMr ? 'इतर (हाताने लिहा)' : 'Other (Type manually)'}</option>
              </Select>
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
              <label htmlFor="taluka">{isMr ? 'तालुका' : 'Taluka'}</label>
              {form.district !== 'OTHER' ? (
                <Select
                  id="taluka"
                  name="taluka"
                  value={form.taluka}
                  onChange={handleChange}
                  disabled={!form.district}
                  required
                >
                  <option value="">
                    {form.district
                      ? isMr ? 'तालुका निवडा' : 'Select taluka'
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
                </Select>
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
              <label htmlFor="area">{isMr ? 'प्रभाग किंवा गाव' : 'Ward or Village'}</label>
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
              <label htmlFor="pin">{isMr ? 'पिन कोड' : 'PIN Code'}</label>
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

          <h2 className="section-heading">{isMr ? 'फोटो' : 'Photo'}</h2>
          <div className="form-grid">
            <div className="form-group full">
              <div className="photo-upload-row">
                <img
                  key={photo ? 'chosen' : 'empty'}
                  src={photo || PLACEHOLDER_PHOTO}
                  alt={photo ? (isMr ? 'निवडलेला फोटो' : 'Chosen photo') : ''}
                  className={`photo-preview ${photo ? 'enter' : ''}`}
                />
                <div>
                  <input
                    id="photo"
                    type="file"
                    accept="image/*"
                    className="visually-hidden"
                    onChange={handlePhotoChange}
                  />
                  <label htmlFor="photo" className="btn btn-outline">
                    <UploadCloud size={18} aria-hidden="true" />
                    <span>
                      {photo
                        ? isMr ? 'फोटो बदला' : 'Change photo'
                        : isMr ? 'पासपोर्ट फोटो निवडा' : 'Choose a passport photo'}
                    </span>
                  </label>
                  <p>{isMr ? 'JPG किंवा PNG. पुढे तुम्ही फोटो क्रॉप करू शकता.' : 'JPG or PNG. You can crop it in the next step.'}</p>
                </div>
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
            <span>
              {isMr
                ? 'वरील माहिती व फोटो साठवण्यास आणि स्वराज्य सारथी फाउंडेशनच्या उपक्रमांसाठी संपर्क करण्यास माझी संमती आहे. मी ती हटवण्याची विनंती करू शकतो/शकते.'
                : 'I agree that Swarajya Sarthi Foundation may store these details and my photo, and contact me about its activities. I can ask for them to be deleted.'}
            </span>
          </label>

          {error && <div className="alert alert-error" role="alert">{error}</div>}

          <button
            type="submit"
            className="btn btn-primary btn-lg submit-btn"
            disabled={submitting}
          >
            {submitting
              ? isMr ? 'नोंदणी जतन करत आहे...' : 'Saving...'
              : isMr ? 'नोंदणी करा आणि कार्ड मिळवा' : 'Register & Get Card'}
          </button>
        </form>

        <aside className="live-card">
          <MembershipCard member={draftMember} showActions={false} qrUrl={`${window.location.origin}/register`} />
          <p>{isMr ? 'माहिती भराल तसे तुमचे ओळखपत्र इथे तयार होईल.' : 'Your ID card takes shape here as you fill in the form.'}</p>
        </aside>
      </div>

      <PhotoCropModal
        imageSrc={cropSource}
        onCancel={() => setCropSource('')}
        onConfirm={(croppedDataUrl) => {
          setPhoto(croppedDataUrl);
          setCropSource('');
        }}
      />
    </main>
  );
}
