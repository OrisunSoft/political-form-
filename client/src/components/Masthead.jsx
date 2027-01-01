// The steering wheel comes from the foundation's emblem: "sarthi" is the one who steers
export function Wheel({ className = '' }) {
  return (
    <svg className={`wheel ${className}`} viewBox="0 0 400 400" aria-hidden="true">
      <g className="wheel-turn">
        <circle cx="200" cy="200" r="178" fill="none" stroke="currentColor" strokeWidth="36" />
        <path
          fill="currentColor"
          d="M200 146c-52 0-112 16-166 20v44c54 2 92 20 120 38 22 15 28 50 30 118h32c2-68 8-103 30-118 28-18 66-36 120-38v-44c-54-4-114-20-166-20Z"
        />
        <circle cx="200" cy="200" r="30" className="wheel-hub" />
      </g>
    </svg>
  );
}

// Tricolour ribbon from the ID card, used as the lower edge of every maroon masthead
export function Ribbon() {
  return (
    <svg className="ribbon" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#ff9a2e" d="M0 62C360 138 900-8 1440 54V160H0Z" />
      <path fill="#fff" d="M0 78C360 152 900 10 1440 68V160H0Z" />
      <path fill="#15904a" d="M0 94C360 166 900 28 1440 82V160H0Z" />
      <path fill="#fff" d="M0 110C360 180 900 46 1440 96V210H0Z" />
    </svg>
  );
}

export default function Masthead({ title, text, children }) {
  return (
    <div className="masthead no-print">
      <div className="wheel-clip">
        <Wheel />
      </div>
      <div className="page-width masthead-body">
        <h1>{title}</h1>
        {text && <p>{text}</p>}
        {children}
      </div>
      <Ribbon />
    </div>
  );
}
