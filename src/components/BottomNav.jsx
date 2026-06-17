import { Home, Dumbbell, Apple, TrendingUp, Crown } from 'lucide-react';
import { useApp } from '../context/AppContext';

const tabs = [
  { id: 'home', icon: Home, label: 'Home' },
  { id: 'workout', icon: Dumbbell, label: 'Workout' },
  { id: 'nutrition', icon: Apple, label: 'Nutrition' },
  { id: 'progress', icon: TrendingUp, label: 'Progress' },
  { id: 'premium', icon: Crown, label: 'Premium' },
];

export default function BottomNav() {
  const { activeTab, setActiveTab } = useApp();
  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)',
      width: '100%', maxWidth: 480, background: 'rgba(10,10,10,.95)',
      borderTop: '1px solid var(--border)', display: 'flex',
      paddingBottom: 'env(safe-area-inset-bottom)',
      backdropFilter: 'blur(20px)', zIndex: 100,
    }}>
      {tabs.map(({ id, icon: Icon, label }) => {
        const active = activeTab === id;
        return (
          <button key={id} onClick={() => setActiveTab(id)} style={{
            flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
            gap: 4, padding: '10px 4px 8px', background: 'none', border: 'none',
            color: active ? 'var(--accent)' : 'var(--text3)', cursor: 'pointer',
            fontFamily: 'var(--font)', fontSize: 10, fontWeight: active ? 600 : 400,
            transition: 'color .15s', position: 'relative',
          }}>
            {id === 'premium' && !active && (
              <div style={{ position: 'absolute', top: 8, right: '50%', marginRight: -14, width: 6, height: 6, borderRadius: '50%', background: 'var(--accent2)' }} />
            )}
            <Icon size={20} strokeWidth={active ? 2.5 : 1.8} />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
