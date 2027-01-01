import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function PasswordField({ id, ...props }) {
  const { isMr } = useLanguage();
  const [visible, setVisible] = useState(false);
  const label = visible
    ? isMr ? 'पासवर्ड लपवा' : 'Hide password'
    : isMr ? 'पासवर्ड दाखवा' : 'Show password';

  return (
    <div className="password-field">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className="form-control"
        autoCapitalize="none"
        spellCheck={false}
        {...props}
      />
      <button
        type="button"
        className="password-toggle"
        aria-controls={id}
        aria-label={label}
        title={label}
        onClick={() => setVisible(!visible)}
      >
        {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
      </button>
    </div>
  );
}
