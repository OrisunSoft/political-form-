import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiRequest } from '../api.js';
import MembershipCard from '../components/MembershipCard.jsx';
import { ShieldCheck, ArrowLeft } from 'lucide-react';

export default function CardPage() {
  const { membershipId } = useParams();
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
        if (active) setError(err.message || 'Membership card not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [membershipId]);

  return (
    <div className="container">
      <div className="form-shell">
        {loading && (
          <div className="card-box" style={{ textAlign: 'center' }}>
            Loading verified membership card...
          </div>
        )}

        {!loading && error && (
          <div className="card-box" style={{ textAlign: 'center' }}>
            <div className="alert alert-error">{error}</div>
            <Link to="/" className="btn btn-navy" style={{ marginTop: 16 }}>
              <ArrowLeft size={16} />
              <span>Go to Registration Form</span>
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
                background: '#eaf7f0',
                color: 'var(--success)',
                padding: '5px 12px',
                borderRadius: 999,
                fontWeight: 800,
                fontSize: '0.88rem',
                marginBottom: 14,
              }}
            >
              <ShieldCheck size={16} />
              <span>Verified World Hindu Congress Member</span>
            </div>

            <MembershipCard member={member} />

            <div className="no-print" style={{ marginTop: 18 }}>
              <Link to="/" className="btn btn-outline">
                <ArrowLeft size={16} />
                <span>Back to Registration Form</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
