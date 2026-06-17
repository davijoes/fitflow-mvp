import { useApp } from '../context/AppContext';
import { X, Play, Pause, RotateCcw } from 'lucide-react';

/* ── Button ──────────────────────────────── */
export function Btn({ children, variant = 'primary', size = 'md', onClick, disabled, style, className }) {
  const base = {
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    border: 'none', cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: 'var(--font)', fontWeight: 600, transition: 'all .15s',
    opacity: disabled ? 0.5 : 1, width: '100%',
    borderRadius: '50px', ...style,
  };
  const sizes = { sm: { padding: '8px 16px', fontSize: 13 }, md: { padding: '13px 20px', fontSize: 15 }, lg: { padding: '16px 24px', fontSize: 16 } };
  const variants = {
    primary: { background: 'var(--accent)', color: '#000' },
    secondary: { background: 'transparent', color: 'var(--text)', border: '1.5px solid var(--border2)' },
    ghost: { background: 'var(--bg3)', color: 'var(--text)', border: '1px solid var(--border)' },
    danger: { background: 'var(--red)', color: '#fff' },
    ma: { background: 'var(--accent2)', color: '#fff' },
  };
  return <button style={{ ...base, ...sizes[size], ...variants[variant] }} onClick={onClick} disabled={disabled} className={className}>{children}</button>;
}

/* ── Chip ────────────────────────────────── */
export function Chip({ label, selected, onClick, color = 'default' }) {
  const colors = {
    default: selected ? { background: 'var(--accent)', color: '#000', border: '1.5px solid var(--accent)' }
      : { background: 'var(--bg3)', color: 'var(--text2)', border: '1.5px solid var(--border)' },
    ma: selected ? { background: 'var(--accent2)', color: '#fff', border: '1.5px solid var(--accent2)' }
      : { background: 'var(--bg3)', color: 'var(--accent2)', border: '1.5px solid rgba(255,92,53,.4)' },
  };
  return (
    <div onClick={onClick} style={{
      ...colors[color], padding: '8px 14px', borderRadius: 50, fontSize: 13,
      fontWeight: selected ? 600 : 400, cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap',
    }}>{label}</div>
  );
}

/* ── FormInput ───────────────────────────── */
export function FormInput({ label, ...props }) {
  return (
    <div style={{ marginBottom: 16 }}>
      {label && <label style={{ display: 'block', fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.5px' }}>{label}</label>}
      <input style={{
        width: '100%', background: 'var(--bg3)', border: '1.5px solid var(--border)',
        color: 'var(--text)', padding: '12px 14px', borderRadius: 12,
        fontFamily: 'var(--font)', fontSize: 15, outline: 'none',
        transition: 'border-color .15s',
      }}
        onFocus={e => e.target.style.borderColor = 'var(--accent)'}
        onBlur={e => e.target.style.borderColor = 'var(--border)'}
        {...props}
      />
    </div>
  );
}

/* ── Card ────────────────────────────────── */
export function Card({ children, style, onClick }) {
  return (
    <div onClick={onClick} style={{
      background: 'var(--bg3)', border: '1px solid var(--border)',
      borderRadius: 18, padding: '16px 18px', ...style,
      cursor: onClick ? 'pointer' : 'default',
      transition: onClick ? 'transform .15s, border-color .15s' : 'none',
    }}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.borderColor = 'var(--border2)'; } }}
      onMouseLeave={e => { if (onClick) { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.borderColor = 'var(--border)'; } }}
    >{children}</div>
  );
}

/* ── SectionLabel ────────────────────────── */
export function SectionLabel({ children }) {
  return <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1.2, padding: '0 20px', marginBottom: 10 }}>{children}</p>;
}

/* ── ScreenHeader ────────────────────────── */
export function ScreenHeader({ title, subtitle, action }) {
  return (
    <div style={{ padding: '20px 20px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
      <div>
        {subtitle && <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 2 }}>{subtitle}</p>}
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: 1, lineHeight: 1 }}>{title}</h1>
      </div>
      {action}
    </div>
  );
}

/* ── Badge ───────────────────────────────── */
export function Badge({ children, color = 'accent' }) {
  const colors = {
    accent: { background: 'var(--accent-dim)', color: 'var(--accent)' },
    red: { background: 'var(--red-dim)', color: 'var(--red)' },
    green: { background: 'var(--green-dim)', color: 'var(--green)' },
    blue: { background: 'var(--blue-dim)', color: 'var(--blue)' },
    ma: { background: 'var(--accent2-dim)', color: 'var(--accent2)' },
  };
  return <span style={{ ...colors[color], fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 50 }}>{children}</span>;
}

/* ── BottomSheet ─────────────────────────── */
export function BottomSheet({ visible, onClose, title, children }) {
  if (!visible) return null;
  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,.85)', zIndex: 400,
      display: 'flex', alignItems: 'flex-end',
    }}>
      <div style={{
        background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%',
        maxHeight: '85dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column',
        border: '1px solid var(--border)',
      }}>
        <div style={{ padding: '12px 20px 8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
          <div style={{ width: 40, height: 4, background: 'var(--bg5)', borderRadius: 2, margin: '-4px auto 8px', display: 'block' }} />
        </div>
        <div style={{ overflowY: 'auto', padding: '16px 20px 32px' }}>
          {title && <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, letterSpacing: 1, marginBottom: 16 }}>{title}</h2>}
          {children}
        </div>
      </div>
    </div>
  );
}

/* ── Toast ───────────────────────────────── */
export function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  const colors = { success: 'var(--accent)', error: 'var(--red)', info: 'var(--blue)' };
  return (
    <div style={{
      position: 'fixed', top: 20, left: '50%', transform: 'translateX(-50%)',
      background: colors[toast.type] || colors.success,
      color: toast.type === 'success' ? '#000' : '#fff',
      padding: '10px 20px', borderRadius: 50, fontWeight: 600, fontSize: 13,
      zIndex: 600, whiteSpace: 'nowrap', animation: 'fadeIn .2s ease',
    }}>
      {toast.msg}
    </div>
  );
}

/* ── Timer Overlay ───────────────────────── */
export function TimerOverlay() {
  const { timerState, toggleTimer, resetTimer, closeTimer } = useApp();
  const { visible, seconds, total, running, label } = timerState;
  if (!visible) return null;

  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  const pct = seconds / total;
  const circumference = 2 * Math.PI * 70;
  const offset = circumference * (1 - pct);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.97)', zIndex: 500, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
      <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--text3)', letterSpacing: 2, textTransform: 'uppercase' }}>{label}</p>
      <div style={{ position: 'relative', width: 180, height: 180, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width={180} height={180} style={{ position: 'absolute', top: 0, left: 0, transform: 'rotate(-90deg)' }}>
          <circle cx={90} cy={90} r={70} fill="none" stroke="var(--bg4)" strokeWidth={8} />
          <circle cx={90} cy={90} r={70} fill="none" stroke="var(--accent)" strokeWidth={8}
            strokeDasharray={circumference} strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset .9s linear' }} />
        </svg>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: 64, color: 'var(--accent)', letterSpacing: 3 }}>
          {String(min).padStart(2, '0')}:{String(sec).padStart(2, '0')}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
        <button onClick={closeTimer} style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--bg3)', border: '1.5px solid var(--border)', color: 'var(--text)', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <X size={20} />
        </button>
        <button onClick={toggleTimer} style={{ width: 72, height: 72, borderRadius: '50%', background: 'var(--accent)', border: 'none', color: '#000', fontSize: 22, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {running ? <Pause size={28} /> : <Play size={28} />}
        </button>
        <button onClick={resetTimer} style={{ width: 52, height: 52, borderRadius: '50%', background: 'var(--bg3)', border: '1.5px solid var(--border)', color: 'var(--text)', fontSize: 18, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <RotateCcw size={20} />
        </button>
      </div>
      <p style={{ color: 'var(--text3)', fontSize: 13 }}>Tap play/pause to control</p>
    </div>
  );
}

/* ── AIBubble ────────────────────────────── */
export function AIBubble({ text, loading }) {
  if (loading) return (
    <div style={{ background: 'var(--bg3)', borderRadius: 14, padding: '14px 16px', display: 'flex', gap: 6, alignItems: 'center' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', animation: 'bounce .8s infinite', animationDelay: `${i * .2}s` }} />
      ))}
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}} @keyframes fadeIn{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </div>
  );
  if (!text) return null;
  return (
    <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 14, padding: '14px 16px', fontSize: 14, lineHeight: 1.75, color: 'var(--text)', whiteSpace: 'pre-wrap' }}>
      {text}
    </div>
  );
}
