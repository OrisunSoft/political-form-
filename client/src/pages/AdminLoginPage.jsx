import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { apiRequest, getAdminToken, setAdminToken } from '../api.js';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const { isMr } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (getAdminToken() && !loading) return <Navigate to="/admin" replace />;

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const data = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      setAdminToken(data.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(
        err.status === 401 && isMr ? 'युझरनेम किंवा पासवर्ड चुकीचा आहे.' : err.message || 'Sign in failed.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login">
      <form className="card-box" onSubmit={handleLogin}>
        <h1>{isMr ? 'ॲडमिन लॉगिन' : 'Admin sign in'}</h1>
        <p>{isMr ? 'सदस्य आणि त्यांच्या भूमिका व्यवस्थापित करण्यासाठी.' : 'Manage members and their roles.'}</p>

        <div className="form-group">
          <label htmlFor="username">{isMr ? 'युझरनेम' : 'Username'}</label>
          <input
            id="username"
            className="form-control"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">{isMr ? 'पासवर्ड' : 'Password'}</label>
          <div className="password-field">
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              className="form-control"
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              aria-controls="password"
              aria-label={
                showPassword
                  ? isMr ? 'पासवर्ड लपवा' : 'Hide password'
                  : isMr ? 'पासवर्ड दाखवा' : 'Show password'
              }
              title={
                showPassword
                  ? isMr ? 'पासवर्ड लपवा' : 'Hide password'
                  : isMr ? 'पासवर्ड दाखवा' : 'Show password'
              }
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {error && <div className="alert alert-error" role="alert">{error}</div>}

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          {loading ? (isMr ? 'लॉगिन होत आहे...' : 'Signing in...') : isMr ? 'लॉगिन करा' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
