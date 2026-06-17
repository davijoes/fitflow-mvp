import { useState } from 'react';
import { Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import MpesaPayment from './MpesaPayment';
import CryptoPayment from './CryptoPayment';

export default function Paywall() {
  const { activatePremium } = useApp();
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [payMethod, setPayMethod] = useState(null);

  const handleSuccess = (plan) => {
    activatePremium(plan || selectedPlan);
    setSelectedPlan(null);
    setPayMethod(null);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 800,
      background: 'rgba(0,0,0,.97)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '24px',
    }}>
      <Lock size={48} color="var(--accent)" style={{ marginBottom: 20 }} />
      <h1 style={{
        fontFamily: 'Bebas Neue, sans-serif', fontSize: 36,
        letterSpacing: 2, color: '#f2f2f2', textAlign: 'center', marginBottom: 8,
      }}>YOUR TRIAL HAS ENDED</h1>
      <p style={{ color: '#888', fontSize: 14, textAlign: 'center', lineHeight: 1.7, marginBottom: 32, maxWidth: 320 }}>
        Subscribe to continue your fitness journey. All your data and progress is saved.
      </p>

      {/* Plans */}
      <div style={{ width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 20 }}>
        {/* Monthly */}
        <div style={{ background: '#1a1a1a', border: '2px solid var(--accent)', borderRadius: 20, padding: '18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 16, color: '#f2f2f2' }}>Premium Monthly</p>
              <p style={{ fontSize: 12, color: '#666', marginTop: 2 }}>Billed every month</p>
            </div>
            <p style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 28, color: 'var(--accent)' }}>$1<span style={{ fontSize: 14, fontFamily: 'DM Sans, sans-serif', color: '#888' }}>/mo</span></p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => { setSelectedPlan('monthly'); setPayMethod('mpesa'); }} style={{ flex: 1, background: 'var(--accent)', color: '#000', border: 'none', padding: '11px', borderRadius: 50, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
              📱 M-PESA
            </button>
            <button onClick={() => { setSelectedPlan('monthly'); setPayMethod('crypto'); }} style={{ flex: 1, background: 'transparent', color: '#f2f2f2', border: '1.5px solid #333', padding: '11px', borderRadius: 50, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
              ₿ Crypto
            </button>
          </div>
        </div>

        {/* Annual */}
        <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 20, padding: '18px', position: 'relative' }}>
          <div style={{ position: 'absolute', top: -11, right: 16, background: 'var(--green)', color: '#000', fontSize: 11, fontWeight: 800, padding: '3px 10px', borderRadius: 50 }}>BEST VALUE</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <p style={{ fontWeight: 700, fontSize: 16, color: '#f2f2f2' }}>Premium Annual</p>
              <p style={{ fontSize: 12, color: '#666', marginTop: 2 }}>Save $2 vs monthly</p>
            </div>
            <p style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 28, color: 'var(--blue)' }}>$10<span style={{ fontSize: 14, fontFamily: 'DM Sans, sans-serif', color: '#888' }}>/yr</span></p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => { setSelectedPlan('annual'); setPayMethod('mpesa'); }} style={{ flex: 1, background: 'var(--blue)', color: '#000', border: 'none', padding: '11px', borderRadius: 50, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
              📱 M-PESA
            </button>
            <button onClick={() => { setSelectedPlan('annual'); setPayMethod('crypto'); }} style={{ flex: 1, background: 'transparent', color: '#f2f2f2', border: '1.5px solid #333', padding: '11px', borderRadius: 50, fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
              ₿ Crypto
            </button>
          </div>
        </div>
      </div>

      <p style={{ color: '#444', fontSize: 12, textAlign: 'center' }}>
        Your progress, photos and data are all saved and waiting for you
      </p>

      {/* Payment sheets */}
      {selectedPlan && payMethod === 'mpesa' && (
        <MpesaPayment plan={selectedPlan} onSuccess={() => handleSuccess(selectedPlan)} onClose={() => { setSelectedPlan(null); setPayMethod(null); }} />
      )}
      {selectedPlan && payMethod === 'crypto' && (
        <CryptoPayment plan={selectedPlan} onSuccess={() => handleSuccess(selectedPlan)} onClose={() => { setSelectedPlan(null); setPayMethod(null); }} />
      )}
    </div>
  );
}
