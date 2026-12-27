export default function BrandLogo({ size = 50, className = '' }) {
  return (
    <img
      src="/whc-logo.jpg"
      alt="World Hindu Congress Logo"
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
        boxShadow: '0 4px 14px rgba(234, 88, 12, 0.24)',
        flexShrink: 0,
        display: 'block',
      }}
    />
  );
}
