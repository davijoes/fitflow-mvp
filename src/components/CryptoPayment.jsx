import { useState, useEffect } from 'react';
import { Copy, CheckCircle, Loader, RefreshCw } from 'lucide-react';

const CURRENCIES = [
  { id: 'USDT', label: 'USDT', icon: '💵', network: 'BEP-20 (BSC)', color: '#26a17b' },
  { id: 'BTC',  label: 'Bitcoin', icon: '₿', network: 'Bitcoin', color: '#f7931a' },
  { id: 'ETH',  label: 'Ethereum', icon: 'Ξ', network: 'ERC-20', color: '#627eea' },
];

export default function CryptoPayment({ plan, onSuccess, onClose }) {
  const [currency, setCurrency] = useState('USDT');
  const [status, setStatus] = useState('select');
  const [payment, setPayment] = useState(null);
  const [copied, setCopied] = useState(false);
  const [checking, setChecking] = useState(false);

  const prices = { monthly: '$1.00 USD', annual: '$10.00 USD' };

  const createPayment = async () => {
    setStatus('loading');
    try {
      const res = await fetch('/api/crypto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, currency }),
      });
      const data = await res.json();
      setPayment(data);
      setStatus('waiting');
    } catch { setStatus('error'); }
  };

  const copy = (text) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const checkPayment = async () => {
    if (!payment?.paymentId || payment.demo) {
      setStatus('confirmed');
      setTimeout(onSuccess, 1500);
      return;
    }
    setChecking(true);
    try {
      const res = await fetch('/api/crypto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: payment.paymentId }),
      });
      const data = await res.json();
      if (data.confirmed) { setStatus('confirmed'); setTimeout(onSuccess, 1500); }
      else setChecking(false);
    } catch { setChecking(false); }
  };

  useEffect(() => {
    if (status !== 'waiting') return;
    const id = setInterval(checkPayment, 30000);
    return () => clearInterval(id);
  }, [status, payment]);

  const sel = CURRENCIES.find(c => c.id === currency);

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 500, display: 'flex', alignItems: 'flex-end' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: '#111', borderRadius: '24px 24px 0 0', width: '100%', maxWidth: 480, padding: '24px 20px 40px', border: '1px solid rgba(255,255,255,.08)', margin: '0 auto' }}>
        <div style={{ width: 40, height: 4, background: '#333', borderRadius: 2, margin: '0 auto 20px' }} />

        {status === 'confirmed' ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <CheckCircle size={60} color="#3ddc84" style={{ marginBottom: 16 }} />
            <p style={{ fontWeight: 700, fontSize: 20, color: '#f2f2f2', marginBottom: 8 }}>Payment Confirmed!</p>
            <p style={{ color: '#888', fontSize: 14 }}>Premium activated. Welcome! 🎉</p>
          </div>
        ) : status === 'loading' ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <Loader size={40} color="#d4ff3f" style={{ animation: 'spin 1s linear infinite', marginBottom: 16 }} />
            <p style={{ color: '#888' }}>Generating payment address...</p>
          </div>
        ) : status === 'waiting' && payment ? (
          <div>
            <p style={{ fontWeight: 700, fontSize: 16, color: '#f2f2f2', marginBottom: 4 }}>Send {currency} Payment</p>
            <p style={{ fontSize: 13, color: '#888', marginBottom: 16 }}>Send exactly the amount below to this address</p>
            <div style={{ background: 'rgba(212,255,63,.08)', border: '1px solid rgba(212,255,63,.2)', borderRadius: 14, padding: '14px 16px', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#888', fontSize: 13 }}>Amount</span>
              <div style={{ textAlign: 'right' }}>
                <p style={{ fontFamily: 'monospace', fontSize: 18, fontWeight: 700, color: '#d4ff3f' }}>{payment.amount} {currency}</p>
                <p style={{ fontSize: 11, color: '#666' }}>≈ {prices[plan]}</p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#666', marginBottom: 6, textTransform: 'uppercase', letterSpacing: .5 }}>Wallet Address ({sel?.network})</p>
            <div style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 12, padding: '12px 14px', marginBottom: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
              <p style={{ fontFamily: 'monospace', fontSize: 11, color: '#ccc', flex: 1, wordBreak: 'break-all', lineHeight: 1.6 }}>{payment.payAddress}</p>
              <button onClick={() => copy(payment.payAddress)} style={{ background: copied ? '#1a3a1a' : '#2a2a2a', border: 'none', color: copied ? '#3ddc84' : '#888', width: 36, height: 36, borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <div style={{ background: 'rgba(255,184,48,.08)', border: '1px solid rgba(255,184,48,.2)', borderRadius: 12, padding: '10px 14px', marginBottom: 16 }}>
              <p style={{ fontSize: 12, color: '#ffb830' }}>⚠️ Send only {currency} on {sel?.network}. Wrong network = lost funds.</p>
            </div>
            <button onClick={checkPayment} disabled={checking} style={{ width: '100%', background: 'transparent', color: '#d4ff3f', border: '1.5px solid rgba(212,255,63,.4)', padding: '13px', borderRadius: 50, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 10 }}>
              <RefreshCw size={16} style={{ animation: checking ? 'spin 1s linear infinite' : 'none' }} />
              {checking ? 'Checking...' : "I've sent payment — verify"}
            </button>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <span style={{ fontSize: 28 }}>₿</span>
              <div>
                <p style={{ fontWeight: 700, fontSize: 16, color: '#f2f2f2' }}>Pay with Crypto</p>
                <p style={{ fontSize: 13, color: '#888' }}>{prices[plan]}</p>
              </div>
            </div>
            <p style={{ fontSize: 12, color: '#666', marginBottom: 10, textTransform: 'uppercase', letterSpacing: .5 }}>Choose currency</p>
            {CURRENCIES.map(c => (
              <div key={c.id} onClick={() => setCurrency(c.id)} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', borderRadius: 14, marginBottom: 8, background: currency === c.id ? 'rgba(212,255,63,.08)' : '#1a1a1a', border: `1.5px solid ${currency === c.id ? 'rgba(212,255,63,.4)' : '#2a2a2a'}`, cursor: 'pointer' }}>
                <span style={{ fontSize: 24, width: 32, textAlign: 'center' }}>{c.icon}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 600, fontSize: 14, color: '#f2f2f2' }}>{c.label}</p>
                  <p style={{ fontSize: 12, color: '#666' }}>{c.network}</p>
                </div>
                <div style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${currency === c.id ? '#d4ff3f' : '#333'}`, background: currency === c.id ? '#d4ff3f' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {currency === c.id && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#000' }} />}
                </div>
              </div>
            ))}
            <button onClick={createPayment} style={{ marginTop: 16, width: '100%', background: '#d4ff3f', color: '#000', border: 'none', padding: '15px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>
              Continue with {sel?.label}
            </button>
          </div>
        )}
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );
}
