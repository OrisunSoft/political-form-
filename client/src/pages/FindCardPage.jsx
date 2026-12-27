import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import { Search } from 'lucide-react';

export default function FindCardPage() {
  const [query, setQuery] = useState('');
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError('');
    setMember(null);
    try {
      setLoading(true);
      const data = await apiRequest(`/api/registrations/lookup?q=${encodeURIComponent(query.trim())}`);
      setMember(data.member);
    } catch (err) {
      setError(err.message || 'Card not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="form-shell">
        <div className="card-box" style={{ marginBottom: 20 }}>
          <h2 className="section-heading" style={{ marginTop: 0 }}>
            तुमचे कार्ड शोधा / Find Your Digital Card
          </h2>
          <p style={{ margin: '0 0 14px', color: 'var(--muted)', fontSize: '0.94rem' }}>
            Enter your registered 10-digit Mobile Number or Membership ID (e.g. <code>SSF-2026-123456</code>).
          </p>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-control"
              style={{ flex: 1, minWidth: 220 }}
              placeholder="Mobile number or Membership ID"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={16} />
              <span>{loading ? 'Searching...' : 'Find Card'}</span>
            </button>
          </form>
          {error && <div className="alert alert-error">{error}</div>}
        </div>

        {member && (
          <div className="card-box">
            <MembershipCard member={member} />
          </div>
        )}
      </div>
    </div>
  );
}
