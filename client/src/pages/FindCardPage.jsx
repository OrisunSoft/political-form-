import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { Search } from 'lucide-react';

export default function FindCardPage() {
  const { isMr } = useLanguage();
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
      setError(err.message || (isMr ? 'कार्ड सापडले नाही.' : 'Card not found.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="form-shell">
        <div className="card-box" style={{ marginBottom: 16 }}>
          <h2 className="section-heading" style={{ marginTop: 0 }}>
            {isMr ? 'तुमचे डिजिटल कार्ड शोधा' : 'Find Your Digital Card'}
          </h2>
          <p style={{ margin: '0 0 12px', color: 'var(--muted)', fontSize: '0.86rem' }}>
            {isMr
              ? 'तुमचा नोंदणीकृत १० अंकी मोबाईल क्रमांक किंवा सदस्य क्रमांक (उदा. SSF-2026-123456) टाका.'
              : 'Enter your registered 10-digit Mobile Number or Membership ID (e.g. SSF-2026-123456).'}
          </p>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input
              type="text"
              className="form-control"
              style={{ flex: 1, minWidth: 200 }}
              placeholder={isMr ? 'मोबाईल क्रमांक किंवा सदस्य क्रमांक' : 'Mobile number or Membership ID'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={15} />
              <span>{loading ? (isMr ? 'शोधत आहे...' : 'Searching...') : (isMr ? 'कार्ड शोधा' : 'Find Card')}</span>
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
