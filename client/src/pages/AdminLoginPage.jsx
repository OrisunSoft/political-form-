import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, setAdminToken } from '../api.js';
import { Lock } from 'lucide-react';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      setLoading(true);
      const data = await apiRequest('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setAdminToken(data.token);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div style={{ maxWidth: 420, margin: '36px auto' }}>
        <form className="card-box" onSubmit={handleLogin}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'var(--navy)',
                color: '#fff',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Lock size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, color: 'var(--navy)', fontSize: '1.3rem' }}>Admin Sign In</h2>
              <div style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
                Swarajya Sarthi Foundation Dashboard
              </div>
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 14 }}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="form-control"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="form-group" style={{ marginTop: 12 }}>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            type="submit"
            className="btn btn-navy"
            style={{ width: '100%', marginTop: 18, padding: '12px' }}
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Sign In to Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
