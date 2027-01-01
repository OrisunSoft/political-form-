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
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}
