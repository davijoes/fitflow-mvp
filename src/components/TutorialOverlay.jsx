import { useState } from 'react';
import { useApp } from '../context/AppContext';

const steps = [
  {
    tab: null,
    emoji: '👋',
    title: 'Welcome to FitFlow AI',
    desc: 'Your personal AI fitness coach. Let\'s show you how to get the most out of the app.',
    highlight: null,
  },
  {
    tab: 'home',
    emoji: '🏠',
    title: 'Home Screen',
    desc: 'See your daily workout, weekly stats, streak, and chat with your AI coach. Tap "Find Gyms" to discover nearby gyms with rates.',
    highlight: 'bottom-home',
  },
  {
    tab: 'workout',
    emoji: '🏋️',
    title: 'Workout Plan',
    desc: 'Your 4-week progressive overload program. Tap any exercise to see full form guides. Switch to Martial Arts for boxing, BJJ and Taekwondo programs.',
    highlight: 'bottom-workout',
  },
  {
    tab: 'nutrition',
    emoji: '🥗',
    title: 'Nutrition & Meals',
    desc: 'View your meal plan, grocery list with KSh costs, and supplement suggestions. Tap "AI Generate" to get a custom plan based on what you have at home.',
    highlight: 'bottom-nutrition',
  },
  {
    tab: 'progress',
    emoji: '📈',
    title: 'Track Your Progress',
    desc: 'Log your weight and energy weekly. Add progress photos — the AI will analyse your physique and compare before/after to suggest improvements.',
    highlight: 'bottom-progress',
  },
  {
    tab: 'premium',
    emoji: '👑',
    title: 'Premium Features',
    desc: 'Upgrade for $1/month via M-PESA or crypto. You have a 6-day free trial with full access — no payment needed yet.',
    highlight: 'bottom-premium',
  },
  {
    tab: null,
    emoji: '🚀',
    title: "You're All Set!",
    desc: 'You can replay this tutorial anytime by tapping the "?" button on the home screen. Let\'s start training!',
    highlight: null,
  },
];

export default function TutorialOverlay() {
  const { setShowTutorial, updateUser, setActiveTab } = useApp();
  const [step, setStep] = useState(0);

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const next = () => {
    const nextStep = steps[step + 1];
    if (nextStep?.tab) setActiveTab(nextStep.tab);
    if (isLast) finish();
    else setStep(s => s + 1);
  };

  const finish = () => {
    updateUser({ tutorialSeen: true });
    setShowTutorial(false);
    setActiveTab('home');
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 900,
      background: 'rgba(0,0,0,.88)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'flex-end',
    }}>
      {/* Skip button */}
      <button onClick={finish} style={{
        position: 'absolute', top: 20, right: 20,
        background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)',
        color: '#fff', padding: '8px 16px', borderRadius: 50,
        fontSize: 13, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif',
      }}>Skip</button>

      {/* Step indicator dots */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {steps.map((_, i) => (
          <div key={i} style={{
            width: i === step ? 20 : 7, height: 7, borderRadius: 4,
            background: i === step ? 'var(--accent)' : 'rgba(255,255,255,.25)',
            transition: 'all .3s',
          }} />
        ))}
      </div>

      {/* Card */}
      <div style={{
        background: '#111', borderRadius: '24px 24px 0 0',
        width: '100%', maxWidth: 480,
        padding: '28px 24px 48px',
        border: '1px solid rgba(255,255,255,.08)',
        animation: 'slideUp .3s ease',
      }}>
        <div style={{ fontSize: 52, textAlign: 'center', marginBottom: 16 }}>{current.emoji}</div>
        <h2 style={{
          fontFamily: 'Bebas Neue, sans-serif', fontSize: 28,
          letterSpacing: 1, textAlign: 'center', marginBottom: 12, color: '#f2f2f2',
        }}>{current.title}</h2>
        <p style={{
          color: '#999', fontSize: 15, lineHeight: 1.75,
          textAlign: 'center', marginBottom: 28,
        }}>{current.desc}</p>

        {/* Progress bar */}
        <div style={{ height: 3, background: '#222', borderRadius: 2, marginBottom: 24, overflow: 'hidden' }}>
          <div style={{ width: `${((step + 1) / steps.length) * 100}%`, height: '100%', background: 'var(--accent)', borderRadius: 2, transition: 'width .3s' }} />
        </div>

        <button onClick={next} style={{
          width: '100%', background: 'var(--accent)', color: '#000',
          border: 'none', padding: '15px', borderRadius: 50,
          fontSize: 16, fontWeight: 700, cursor: 'pointer',
          fontFamily: 'DM Sans, sans-serif',
        }}>
          {isLast ? "Let's Go! 🚀" : 'Next →'}
        </button>
      </div>

      <style>{`
        @keyframes slideUp {
          from { transform: translateY(40px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
