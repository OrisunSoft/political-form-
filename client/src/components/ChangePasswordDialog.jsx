import { useState } from 'react';
import Modal from './Modal.jsx';
import PasswordField from './PasswordField.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

const MIN_LENGTH = 10;

const ERRORS_MR = {
  current: 'सध्याचा पासवर्ड चुकीचा आहे.',
  length: 'नवीन पासवर्ड किमान १० अक्षरांचा ठेवा.',
  public: 'हा पासवर्ड सर्वांना माहीत आहे. दुसरा निवडा.',
  same: 'नवीन पासवर्ड आधीसारखाच आहे. वेगळा निवडा.',
  locked: 'खूप वेळा चुकीचा पासवर्ड टाकला. १५ मिनिटांनी पुन्हा प्रयत्न करा.',
  save: 'पासवर्ड जतन झाला नाही. पुन्हा प्रयत्न करा.',
};

export default function ChangePasswordDialog({ closing, onSave, onClose }) {
  const { isMr } = useLanguage();
  const t = (mr, en) => (isMr ? mr : en);
  const [values, setValues] = useState({ current: '', next: '', repeat: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (values.next !== values.repeat) {
      setError(t('दोन्ही नवीन पासवर्ड सारखे नाहीत.', 'The two new passwords do not match.'));
      return;
    }
    try {
      setSaving(true);
      setError('');
      await onSave(values.current, values.next);
    } catch (err) {
      setError((isMr && ERRORS_MR[err.data?.code]) || err.message);
      setSaving(false);
    }
  };

  const field = (key, mr, en, autoComplete, props) => (
    <div className="form-group full">
      <label htmlFor={`password-${key}`}>{t(mr, en)}</label>
      <PasswordField
        id={`password-${key}`}
        autoComplete={autoComplete}
        value={values[key]}
        onChange={(e) => {
          setValues({ ...values, [key]: e.target.value });
          setError('');
        }}
        required
        {...props}
      />
    </div>
  );

  return (
    <Modal closing={closing} title={t('पासवर्ड बदला', 'Change password')} closeLabel={t('बंद करा', 'Close')} width={440} onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          {field('current', 'सध्याचा पासवर्ड', 'Current password', 'current-password')}
          {field('next', 'नवीन पासवर्ड (किमान १० अक्षरे)', 'New password (at least 10 characters)', 'new-password', { minLength: MIN_LENGTH, maxLength: 128 })}
          {field('repeat', 'नवीन पासवर्ड पुन्हा लिहा', 'Repeat the new password', 'new-password', { maxLength: 128 })}
        </div>
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="btn btn-outline" onClick={onClose}>{t('रद्द करा', 'Cancel')}</button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? t('जतन होत आहे...', 'Saving...') : t('पासवर्ड बदला', 'Change password')}
          </button>
        </div>
      </form>
    </Modal>
  );
}
