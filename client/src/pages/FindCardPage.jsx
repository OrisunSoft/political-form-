import { useState } from 'react';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import Masthead from '../components/Masthead.jsx';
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
    <main>
      <Masthead
        title={isMr ? 'तुमचे कार्ड शोधा' : 'Find your card'}
        text={
          isMr
            ? 'नोंदणीकृत मोबाईल क्रमांक किंवा सदस्य क्रमांक टाका.'
            : 'Enter your registered mobile number or membership ID.'
        }
      >
        <form className="lookup" onSubmit={handleSearch}>
          <input
            type="text"
            aria-label={isMr ? 'मोबाईल क्रमांक किंवा सदस्य क्रमांक' : 'Mobile number or membership ID'}
            placeholder={isMr ? 'उदा. 98XXXXXXXX' : 'e.g. 98XXXXXXXX'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-saffron btn-lg" disabled={loading}>
            <Search size={19} aria-hidden="true" />
            <span>{loading ? (isMr ? 'शोधत आहे...' : 'Searching...') : isMr ? 'शोधा' : 'Search'}</span>
          </button>
        </form>
      </Masthead>

      <div className="page-width card-stage">
        {error && <div className="alert alert-error" role="alert">{error}</div>}
        {member && (
          <div className="enter">
            <MembershipCard member={member} />
          </div>
        )}
        {!member && !error && (
          <p className="role-note">
            {isMr
              ? 'कार्ड सापडल्यावर ते इथे दिसेल. तुम्ही ते शेअर करू शकता किंवा PDF मध्ये डाउनलोड करू शकता.'
              : 'Your card will appear here, ready to share or download as a PDF.'}
          </p>
        )}
      </div>
    </main>
  );
}
