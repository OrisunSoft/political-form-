export default function BrandLogo({ size = 40, className = '' }) {
  return (
    <img
      src="/ssf-logo.jpg"
      alt="Swarajya Sarthi Foundation Logo"
      width={size}
      height={size}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'cover',
        background: '#ffffff',
        border: '2px solid #ffffff',
        boxShadow: '0 2px 8px rgba(220, 38, 38, 0.22)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}
