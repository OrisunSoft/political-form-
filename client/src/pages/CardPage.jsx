import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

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
    <div className="container">
      <div className="form-shell">
        {loading && (
          <div className="card-box" style={{ textAlign: 'center' }}>
            {isMr ? 'ओळखपत्र लोड होत आहे...' : 'Loading verified membership card...'}
          </div>
        )}

        {!loading && error && (
          <div className="card-box" style={{ textAlign: 'center' }}>
            <div className="alert alert-error">{error}</div>
            <Link to="/" className="btn btn-navy" style={{ marginTop: 14 }}>
              <ArrowLeft size={15} />
              <span>{isMr ? 'नोंदणी अर्जावर जा' : 'Go to Registration Form'}</span>
            </Link>
          </div>
        )}

        {!loading && member && (
          <div className="card-box" style={{ textAlign: 'center' }}>
            <div
              className="no-print"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#f0fdf4',
                color: 'var(--success)',
                padding: '4px 12px',
                borderRadius: 999,
                fontWeight: 700,
                fontSize: '0.82rem',
                marginBottom: 12,
              }}
            >
              <ShieldCheck size={15} />
              <span>
                {isMr
                  ? 'प्रमाणित स्वराज्य सारथी फाउंडेशन सदस्य'
                  : 'Verified Swarajya Sarthi Foundation Member'}
              </span>
            </div>

            <MembershipCard member={member} />

            <div className="no-print" style={{ marginTop: 14 }}>
              <Link to="/" className="btn btn-outline">
                <ArrowLeft size={15} />
                <span>{isMr ? 'नोंदणी अर्जावर परत जा' : 'Back to Registration Form'}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
