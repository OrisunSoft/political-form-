// The foundation's emblem as a faint background mark
export function Watermark() {
  return <img className="watermark" src="/ssf-logo.jpg" alt="" aria-hidden="true" />;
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
      <div className="watermark-clip">
        <Watermark />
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
