// Futuristic FitFlow AI Logo component
export default function Logo({ size = 'md', showText = true }) {
  const sizes = {
    sm: { icon: 36, font: 22, sub: 9 },
    md: { icon: 56, font: 36, sub: 11 },
    lg: { icon: 80, font: 52, sub: 13 },
  };
  const s = sizes[size] || sizes.md;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      {/* Icon mark */}
      <div style={{ position: 'relative', width: s.icon, height: s.icon }}>
        <svg width={s.icon} height={s.icon} viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Outer hex ring */}
          <polygon points="28,2 51,15 51,41 28,54 5,41 5,15" fill="none" stroke="#d4ff3f" strokeWidth="2" opacity="0.35"/>
          {/* Inner hex */}
          <polygon points="28,10 44,19 44,37 28,46 12,37 12,19" fill="#d4ff3f" opacity="0.08"/>
          {/* F shape — bold, angular */}
          <rect x="18" y="16" width="4" height="24" rx="1" fill="#d4ff3f"/>
          <rect x="18" y="16" width="16" height="4" rx="1" fill="#d4ff3f"/>
          <rect x="18" y="25" width="12" height="3.5" rx="1" fill="#d4ff3f" opacity="0.7"/>
          {/* Spark / pulse dot */}
          <circle cx="39" cy="17" r="3.5" fill="#d4ff3f"/>
          <circle cx="39" cy="17" r="6" fill="none" stroke="#d4ff3f" strokeWidth="1" opacity="0.3"/>
          {/* Scan lines */}
          <line x1="5" y1="28" x2="12" y2="28" stroke="#d4ff3f" strokeWidth="1" opacity="0.4"/>
          <line x1="44" y1="28" x2="51" y2="28" stroke="#d4ff3f" strokeWidth="1" opacity="0.4"/>
        </svg>
      </div>

      {showText && (
        <div style={{ textAlign: 'center' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <span style={{
              fontFamily: 'var(--font-display)',
              fontSize: s.font,
              letterSpacing: 4,
              color: '#d4ff3f',
              lineHeight: 1,
              display: 'block',
            }}>
              FITFLOW
            </span>
            {/* Glitch underline */}
            <div style={{ height: 2, background: 'linear-gradient(90deg, transparent, #d4ff3f, transparent)', marginTop: 2, opacity: 0.6 }} />
          </div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginTop: 4,
          }}>
            <div style={{ height: 1, width: 20, background: 'rgba(212,255,63,0.3)' }} />
            <span style={{ fontSize: s.sub, letterSpacing: 3, color: 'rgba(212,255,63,0.6)', fontWeight: 700, fontFamily: 'var(--font)' }}>
              A · I
            </span>
            <div style={{ height: 1, width: 20, background: 'rgba(212,255,63,0.3)' }} />
          </div>
        </div>
      )}
    </div>
  );
}
