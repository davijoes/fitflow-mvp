import { useState } from 'react';
import { Phone, CheckCircle, XCircle, Loader, ShieldCheck } from 'lucide-react';

export default function MpesaPayment({ plan, onSuccess, onClose }) {
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState('idle'); // idle | loading | awaiting | verifying | success | error
  const [message, setMessage] = useState('');
  const [checkoutRequestId, setCheckoutRequestId] = useState(null);
  const [pollCount, setPollCount] = useState(0);

  const planDetails = {
    monthly: { name: 'Premium Monthly', amount: 50,   label: 'KSh 50/month'  },
    annual:  { name: 'Premium Annual',  amount: 1000, label: 'KSh 1,000/year' },
  };
  const selected = planDetails[plan] || planDetails.monthly;

  const validatePhone = (p) => /^(07|01|254|\+254)\d{8,9}$/.test(p.replace(/\s+/g, ''));

  // ── Step 1: Send STK Push ─────────────────────────────────────────────────────
  const handlePay = async () => {
    if (!validatePhone(phone)) {
      setStatus('error');
      setMessage('Enter a valid Safaricom number (e.g. 0712345678)');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch('/api/mpesa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stk', phone: phone.trim(), amount: selected.amount, planName: selected.name }),
      });
      const data = await res.json();

      if (data.success) {
        setCheckoutRequestId(data.checkoutRequestId);
        setStatus('awaiting');
        setMessage('Check your phone and enter your M-PESA PIN.');
      } else {
        setStatus('error');
        setMessage(data.error || 'Payment request failed. Please try again.');
      }
    } catch {
      setStatus('error');
      setMessage('Network error. Check your connection and try again.');
    }
  };

  // ── Step 2: Verify payment server-side ───────────────────────────────────────
  const verifyPayment = async () => {
    setStatus('verifying');
    setPollCount(0);

    const poll = async (attempts) => {
      if (attempts >= 6) {
        // After ~30 seconds give up and ask user to confirm manually
        setStatus('error');
        setMessage('Could not automatically confirm payment. If you paid, please contact support with your M-PESA receipt.');
        return;
      }

      try {
        const res = await fetch('/api/mpesa', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'verify', checkoutRequestId, plan }),
        });
        const data = await res.json();

        if (data.paid) {
          setStatus('success');
          setMessage(`Payment confirmed! Receipt: ${data.receiptNumber || 'N/A'}`);
          // Small delay so user sees confirmed state, then activate
          setTimeout(() => onSuccess(), 1500);
        } else if (data.resultCode === '1032') {
          // User cancelled
          setStatus('error');
          setMessage('Payment was cancelled. Please try again.');
        } else {
          // Still pending — wait 5s and try again
          setPollCount(attempts + 1);
          setTimeout(() => poll(attempts + 1), 5000);
        }
      } catch {
        setTimeout(() => poll(attempts + 1), 5000);
      }
    };

    poll(0);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 500, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: '#111', borderRadius: '24px 24px 0 0', width: '100%', maxWidth: 480, padding: '24px 20px 40px', border: '1px solid rgba(255,255,255,.08)' }}>
        <div style={{ width: 40, height: 4, background: '#333', borderRadius: 2, margin: '0 auto 20px' }} />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(212,255,63,.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>📱</div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 16, color: '#f2f2f2' }}>Pay with M-PESA</p>
            <p style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{selected.label}</p>
          </div>
        </div>

        {/* Plan summary */}
        <div style={{ background: 'rgba(212,255,63,.08)', border: '1px solid rgba(212,255,63,.2)', borderRadius: 14, padding: '12px 16px', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 14, color: '#ccc' }}>{selected.name}</span>
          <span style={{ fontFamily: 'Bebas Neue, sans-serif', fontSize: 22, color: '#d4ff3f', letterSpacing: 1 }}>KSh {selected.amount}</span>
        </div>

        {/* ── IDLE / ERROR: phone input ── */}
        {(status === 'idle' || status === 'loading' || status === 'error') && (
          <>
            <p style={{ fontSize: 12, color: '#888', fontWeight: 500, marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5 }}>Your Safaricom Number</p>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <div style={{ background: '#1a1a1a', border: '1.5px solid #2a2a2a', borderRadius: 12, padding: '12px 14px', fontSize: 15, color: '#888', whiteSpace: 'nowrap' }}>🇰🇪 +254</div>
              <input type="tel" value={phone} onChange={e => { setPhone(e.target.value); setStatus('idle'); }}
                placeholder="0712 345 678"
                style={{ flex: 1, background: '#1a1a1a', border: '1.5px solid #2a2a2a', color: '#f2f2f2', padding: '12px 14px', borderRadius: 12, fontFamily: 'DM Sans, sans-serif', fontSize: 15, outline: 'none' }}
                onFocus={e => e.target.style.borderColor = '#d4ff3f'}
                onBlur={e => e.target.style.borderColor = '#2a2a2a'} />
            </div>

            {status === 'error' && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', background: 'rgba(255,85,85,.1)', border: '1px solid rgba(255,85,85,.3)', borderRadius: 12, padding: '10px 14px', marginBottom: 14 }}>
                <XCircle size={16} color="#ff5555" />
                <span style={{ fontSize: 13, color: '#ff5555' }}>{message}</span>
              </div>
            )}

            <button onClick={handlePay} disabled={status === 'loading' || !phone}
              style={{ width: '100%', background: status === 'loading' ? '#888' : '#d4ff3f', color: '#000', border: 'none', padding: '15px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: status === 'loading' ? 'not-allowed' : 'pointer', fontFamily: 'DM Sans, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              {status === 'loading'
                ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }} /> Sending prompt...</>
                : <><Phone size={18} /> Pay KSh {selected.amount} via M-PESA</>}
            </button>

            <p style={{ fontSize: 12, color: '#555', textAlign: 'center', marginTop: 12 }}>You will receive an M-PESA prompt on your phone. Enter your PIN to confirm.</p>
          </>
        )}

        {/* ── AWAITING: user must confirm on phone then tap verify ── */}
        {status === 'awaiting' && (
          <div style={{ textAlign: 'center', padding: '8px 0' }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>📲</div>
            <p style={{ fontWeight: 700, fontSize: 18, color: '#f2f2f2', marginBottom: 8 }}>Check Your Phone</p>
            <p style={{ fontSize: 14, color: '#888', lineHeight: 1.7, marginBottom: 20 }}>An M-PESA STK push was sent to <strong style={{ color: '#f2f2f2' }}>{phone}</strong>. Enter your PIN, then tap the button below to confirm your payment.</p>
            <div style={{ background: 'rgba(212,255,63,.08)', border: '1px solid rgba(212,255,63,.2)', borderRadius: 14, padding: '12px 16px', marginBottom: 20 }}>
              <p style={{ fontSize: 13, color: '#d4ff3f' }}>💡 Enter your PIN on the M-PESA prompt first, then tap "I've Paid" below</p>
            </div>
            <button onClick={verifyPayment}
              style={{ width: '100%', background: '#d4ff3f', color: '#000', border: 'none', padding: '15px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <ShieldCheck size={18} /> I've Paid — Verify Now
            </button>
            <button onClick={onClose} style={{ display: 'block', margin: '12px auto 0', background: 'none', border: 'none', color: '#555', fontSize: 13, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Cancel</button>
          </div>
        )}

        {/* ── VERIFYING: polling server ── */}
        {status === 'verifying' && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <Loader size={48} color="#d4ff3f" style={{ animation: 'spin 1s linear infinite', marginBottom: 16 }} />
            <p style={{ fontWeight: 700, fontSize: 18, color: '#f2f2f2', marginBottom: 8 }}>Verifying Payment...</p>
            <p style={{ fontSize: 14, color: '#888', lineHeight: 1.7 }}>Checking with M-PESA servers{pollCount > 0 ? ` (attempt ${pollCount + 1}/6)` : ''}...</p>
            <p style={{ fontSize: 12, color: '#555', marginTop: 12 }}>This may take up to 30 seconds</p>
          </div>
        )}

        {/* ── SUCCESS ── */}
        {status === 'success' && (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <CheckCircle size={56} color="#3ddc84" style={{ marginBottom: 16 }} />
            <p style={{ fontWeight: 700, fontSize: 18, color: '#f2f2f2', marginBottom: 8 }}>Payment Confirmed! 🎉</p>
            <p style={{ fontSize: 14, color: '#888', lineHeight: 1.7, marginBottom: 16 }}>{message}</p>
            <div style={{ background: 'rgba(61,220,132,.08)', border: '1px solid rgba(61,220,132,.2)', borderRadius: 14, padding: '12px 16px' }}>
              <p style={{ fontSize: 13, color: '#3ddc84' }}>Activating your Premium account...</p>
            </div>
          </div>
        )}

        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}
