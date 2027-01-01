import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import Masthead from '../components/Masthead.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function CardPage() {
  const { membershipId } = useParams();
  const { isMr } = useLanguage();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/registrations/card/${encodeURIComponent(membershipId)}`)
      .then((res) => {
        if (active) {
          setMember(res.member);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err.message || (isMr ? 'ओळखपत्र सापडले नाही.' : 'Membership card not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [membershipId, isMr]);

  return (
    <main>
      <Masthead
        title={
          member
            ? isMr ? 'प्रमाणित सदस्य' : 'Verified member'
            : isMr ? 'डिजिटल ओळखपत्र' : 'Digital ID card'
        }
        text={
          member
            ? isMr
              ? 'हे ओळखपत्र स्वराज्य सारथी फाउंडेशनच्या नोंदणीत आहे.'
              : 'This card is on record with Swarajya Sarthi Foundation.'
            : ''
        }
      />
      <div className="page-width card-stage">
        {loading && <p className="role-note">{isMr ? 'ओळखपत्र लोड होत आहे...' : 'Loading the card...'}</p>}
        {!loading && error && (
          <>
            <div className="alert alert-error" role="alert">{error}</div>
            <Link to="/find-card" className="btn btn-primary">{isMr ? 'कार्ड शोधा' : 'Find card'}</Link>
          </>
        )}
        {!loading && member && (
          <div className="enter">
            <MembershipCard member={member} />
          </div>
        )}
      </div>
    </main>
  );
}
