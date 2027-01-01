import { useState } from 'react';
import Modal from './Modal.jsx';
import Select from './Select.jsx';
import { MAHARASHTRA_DISTRICTS } from '../data/maharashtraLocations.js';
import { DISTRICTS, LEVELS, REGIONS, describePost, districtName, findLevel, findPost } from '../../../shared/posts.js';
import { useLanguage } from '../context/LanguageContext.jsx';

// The work area starts from the member's own address and stays editable
function defaultArea(level, member) {
  return {
    role_district: level?.area === 'district' || level?.area === 'place' ? member.district : '',
    role_area:
      level?.area === 'region'
        ? DISTRICTS[member.district]?.region || ''
        : level?.area === 'place'
          ? member[level.placeFrom]
          : '',
  };
}

export default function PostDialog({ member, closing, onSave, onClose }) {
  const { isMr } = useLanguage();
  const lang = isMr ? 'mr' : 'en';
  const t = (mr, en) => (isMr ? mr : en);

  const [levelCode, setLevelCode] = useState(findPost(member.role)?.level.code || '');
  const [draft, setDraft] = useState({
    role: member.role || '',
    role_district: member.role_district || '',
    role_area: member.role_area || '',
  });
  const [holder, setHolder] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [typingPlace, setTypingPlace] = useState(false);

  const level = findLevel(levelCode);
  const change = (values) => {
    setDraft((prev) => ({ ...prev, ...values }));
    setHolder(null);
    setError('');
  };
  const changeLevel = (code) => {
    setLevelCode(code);
    setTypingPlace(false);
    change({ role: '', ...defaultArea(findLevel(code), member) });
  };

  const save = async (values) => {
    try {
      setSaving(true);
      setError('');
      await onSave(member, values);
    } catch (err) {
      if (err.data?.holder) setHolder(err.data.holder);
      else setError(err.message);
      setSaving(false);
    }
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    save({ ...draft, confirm: Boolean(holder) });
  };

  const districts = Object.keys(DISTRICTS);
  if (draft.role_district && !DISTRICTS[draft.role_district]) districts.push(draft.role_district);
  // Talukas are picked from a list; cities and anything else are typed
  const talukas = (levelCode === 'taluka' && MAHARASHTRA_DISTRICTS[draft.role_district]) || [];
  const otherPlace = typingPlace || Boolean(draft.role_area && !talukas.includes(draft.role_area));
  const ready =
    draft.role &&
    (!level?.area || level.area === 'region' || draft.role_district) &&
    (!level?.area || level.area === 'district' || draft.role_area.trim());
  const preview = ready ? describePost(draft, lang) : null;

  return (
    <Modal closing={closing} title={t('पद द्या', 'Assign post')} closeLabel={t('बंद करा', 'Close')} width={520} onClose={onClose}>
      <p className="post-member">
        <strong>{member.name}</strong>, {member.taluka}, {districtName(member.district, lang)}
      </p>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group full">
            <label htmlFor="post-level">{t('स्तर', 'Level')}</label>
            <Select id="post-level" value={levelCode} onChange={(e) => changeLevel(e.target.value)} required>
              <option value="">{t('आधी स्तर निवडा', 'Select a level first')}</option>
              {LEVELS.map((l) => (
                <option key={l.code} value={l.code}>{l[lang]}</option>
              ))}
            </Select>
          </div>

          {level && (
            <div className="form-group full">
              <label htmlFor="post-role">{t('पद', 'Post')}</label>
              <Select id="post-role" value={draft.role} onChange={(e) => change({ role: e.target.value })} required>
                <option value="">{t('पद निवडा', 'Select a post')}</option>
                {level.posts.map((post) => (
                  <option key={post.code} value={post.code}>{post[lang]}</option>
                ))}
              </Select>
            </div>
          )}

          {level?.area === 'region' && (
            <div className="form-group full">
              <label htmlFor="post-region">{t('कार्यक्षेत्र: विभाग', 'Work area: region')}</label>
              <Select id="post-region" value={draft.role_area} onChange={(e) => change({ role_area: e.target.value })} required>
                <option value="">{t('विभाग निवडा', 'Select a region')}</option>
                {Object.entries(REGIONS).map(([code, name]) => (
                  <option key={code} value={code}>{name[lang]}</option>
                ))}
              </Select>
            </div>
          )}

          {(level?.area === 'district' || level?.area === 'place') && (
            <div className={`form-group ${level.area === 'district' ? 'full' : ''}`}>
              <label htmlFor="post-district">{t('कार्यक्षेत्र: जिल्हा', 'Work area: district')}</label>
              <Select
                id="post-district"
                value={draft.role_district}
                onChange={(e) => {
                  setTypingPlace(false);
                  change({ role_district: e.target.value, role_area: '' });
                }}
                required
              >
                <option value="">{t('जिल्हा निवडा', 'Select a district')}</option>
                {districts.map((d) => (
                  <option key={d} value={d}>{districtName(d, lang)}</option>
                ))}
              </Select>
            </div>
          )}

          {level?.area === 'place' && (
            <div className="form-group">
              <label htmlFor="post-place">{t(level.placeMr, level.placeEn)}</label>
              {talukas.length > 0 && (
                <Select
                  id="post-place"
                  value={otherPlace ? 'OTHER' : draft.role_area}
                  onChange={(e) => {
                    setTypingPlace(e.target.value === 'OTHER');
                    change({ role_area: e.target.value === 'OTHER' ? '' : e.target.value });
                  }}
                  required
                >
                  <option value="">{t('तालुका निवडा', 'Select a taluka')}</option>
                  {talukas.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                  <option value="OTHER">{t('इतर (हाताने लिहा)', 'Other (type it)')}</option>
                </Select>
              )}
              {(talukas.length === 0 || otherPlace) && (
                <input
                  id={talukas.length === 0 ? 'post-place' : 'post-place-other'}
                  className="form-control"
                  aria-label={t(level.placeMr, level.placeEn)}
                  value={draft.role_area}
                  onChange={(e) => {
                    setTypingPlace(true);
                    change({ role_area: e.target.value });
                  }}
                  maxLength={120}
                  required
                />
              )}
            </div>
          )}
        </div>

        {preview && (
          <p className="post-preview">
            {t('ओळखपत्रावर असे दिसेल:', 'Shown on the card as:')}{' '}
            <strong>{[preview.title, preview.area].filter(Boolean).join(', ')}</strong>
          </p>
        )}
        {holder && (
          <div className="alert alert-warning" role="alert">
            {t(
              `हे पद सध्या ${holder.name} (${holder.membership_id}) यांच्याकडे आहे. तरीही ${member.name} यांना द्यायचे आहे का?`,
              `${holder.name} (${holder.membership_id}) already holds this post. Assign it to ${member.name} as well?`
            )}
          </div>
        )}
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <div className="modal-actions">
          {member.role && (
            <button type="button" className="text-btn post-remove" disabled={saving} onClick={() => save({ role: '' })}>
              {t('पद काढा', 'Remove post')}
            </button>
          )}
          <button type="button" className="btn btn-outline" onClick={onClose}>{t('रद्द करा', 'Cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? t('जतन होत आहे...', 'Saving...') : holder ? t('तरीही द्या', 'Assign anyway') : t('जतन करा', 'Save')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
