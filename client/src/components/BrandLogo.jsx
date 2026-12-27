export default function BrandLogo({ size = 54, className = '' }) {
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
        border: '2.5px solid #ffffff',
        boxShadow: '0 4px 14px rgba(225, 59, 23, 0.28), 0 0 0 1.5px rgba(249, 115, 22, 0.3)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}
