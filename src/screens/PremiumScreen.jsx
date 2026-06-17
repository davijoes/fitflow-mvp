import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MpesaPayment from '../components/MpesaPayment';
import CryptoPayment from '../components/CryptoPayment';

const plans = [
  {
    id: 'free', name: 'Basic', price: 'Free', period: 'after trial', color: 'var(--text3)',
    features: ['1 workout plan/month','1 meal plan/month','Weight tracking','Progress dashboard'],
    locked: ['Unlimited workouts','AI meal plans','Grocery lists','Timers','Martial arts','Weekly AI adaptation','Gym finder','Photo analysis'],
  },
  {
    id: 'monthly', name: 'Premium Monthly', price: '$1', period: 'per month', color: 'var(--accent)',
    best: true,
    features: ['Unlimited AI workouts','Unlimited AI meal plans','Smart grocery lists','Exercise timers & guides','Boxing, BJJ & Taekwondo','Weekly plan adaptation','Supplement suggestions','Nearby gym finder','Progress photo AI analysis','CSV / Excel exports'],
  },
  {
    id: 'annual', name: 'Premium Annual', price: '$10', period: 'per year', color: 'var(--blue)',
    savings: 'Save $2',
    features: ['Everything in Monthly','Unlimited plan updates','Priority AI generation','Advanced analytics','Photo progress comparison','All future features'],
  },
];

const paymentMethods = [
  { id: 'mpesa', label: 'M-PESA', icon: '📱', sub: 'Safaricom Kenya' },
  { id: 'crypto', label: 'Crypto', icon: '₿', sub: 'BTC · ETH · USDT' },
];

export default function PremiumScreen() {
  const { activatePremium, showToast } = useApp();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [payMethod, setPayMethod] = useState(null);

  const handleSuccess = () => {
    activatePremium(selectedPlan);
    setSelectedPlan(null); setPayMethod(null);
    showToast('🎉 Premium activated! Welcome aboard.');
  };

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + 24px)', minHeight: '100dvh', overflowY: 'auto' }}>
      <div style={{ background: 'linear-gradient(160deg,#111a00,#0a0a0a)', padding: '28px 20px 20px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, background: 'var(--accent)', opacity: .04, borderRadius: '50%' }} />
        <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1.5, marginBottom: 6 }}>UPGRADE YOUR COACHING</p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 38, letterSpacing: 2, color: 'var(--accent)', lineHeight: 1, marginBottom: 8 }}>UNLOCK FULL POWER</h1>
        <p style={{ color: 'var(--text2)', fontSize: 14, lineHeight: 1.6 }}>AI fitness coach built for African lifestyles — gym, martial arts, nutrition & more.</p>
        <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
          <div style={{ background: 'var(--accent-dim)', border: '1px solid rgba(212,255,63,.3)', borderRadius: 50, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>🎉 6-Day Free Trial</div>
          <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 50, padding: '6px 14px', fontSize: 12, color: 'var(--text2)' }}>📱 M-PESA &nbsp;·&nbsp; ₿ Crypto</div>
        </div>
      </div>

      <div style={{ padding: '20px 20px 0' }}>
        {plans.map(plan => (
          <div key={plan.id} style={{ background: 'var(--bg3)', borderRadius: 20, padding: '18px', marginBottom: 14, border: plan.best ? '2px solid var(--accent)' : '1px solid var(--border)', position: 'relative' }}>
            {plan.best && <div style={{ position: 'absolute', top: -12, left: 20, background: 'var(--accent)', color: '#000', fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 50 }}>MOST POPULAR</div>}
            {plan.savings && <div style={{ position: 'absolute', top: -12, right: 20, background: 'var(--green)', color: '#000', fontSize: 11, fontWeight: 800, padding: '4px 12px', borderRadius: 50 }}>{plan.savings}</div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
              <p style={{ fontWeight: 700, fontSize: 16 }}>{plan.name}</p>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: plan.color, letterSpacing: 1, lineHeight: 1 }}>{plan.price}</p>
                <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{plan.period}</p>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: plan.id !== 'free' ? 16 : 0 }}>
              {plan.features.map(f => (
                <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--green-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                    <Check size={11} color="var(--green)" />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text2)' }}>{f}</span>
                </div>
              ))}
              {plan.locked?.map(f => (
                <div key={f} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', opacity: .35 }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', background: 'var(--bg5)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>
                    <X size={11} color="var(--text3)" />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text3)' }}>{f}</span>
                </div>
              ))}
            </div>

            {plan.id !== 'free' && (
              <div>
                <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: .5, marginBottom: 8 }}>Pay with</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  {paymentMethods.map(m => (
                    <button key={m.id} onClick={() => { setSelectedPlan(plan.id); setPayMethod(m.id); }} style={{ flex: 1, background: 'var(--bg4)', border: '1.5px solid var(--border)', color: 'var(--text)', padding: '10px 8px', borderRadius: 14, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, transition: 'border-color .15s' }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                      <span style={{ fontSize: 18 }}>{m.icon}</span>
                      <span>{m.label}</span>
                      <span style={{ fontSize: 10, color: 'var(--text3)', fontWeight: 400 }}>{m.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        <div style={{ background: 'var(--bg3)', borderRadius: 16, padding: '14px 16px', border: '1px solid var(--border)', marginBottom: 20 }}>
          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>🔒 Secure Payments</p>
          <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.6 }}>M-PESA via Safaricom STK Push · Crypto via NOWPayments · Cancel anytime · Instant activation</p>
        </div>
      </div>

      {selectedPlan && payMethod === 'mpesa' && (
        <MpesaPayment plan={selectedPlan} onSuccess={handleSuccess} onClose={() => { setSelectedPlan(null); setPayMethod(null); }} />
      )}
      {selectedPlan && payMethod === 'crypto' && (
        <CryptoPayment plan={selectedPlan} onSuccess={handleSuccess} onClose={() => { setSelectedPlan(null); setPayMethod(null); }} />
      )}
    </div>
  );
}
