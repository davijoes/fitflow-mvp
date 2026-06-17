// Merged: crypto-create + crypto-verify
// Action routing via body.action: create | verify | callback

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, plan, currency, paymentId } = req.body || {};
  const apiKey = process.env.NOWPAYMENTS_API_KEY;

  // ── CREATE PAYMENT ────────────────────────────────────────────────────────────
  if (action === 'create') {
    const prices = { monthly: 1, annual: 10 };
    const amount = prices[plan] || 1;
    const wallets = { USDT: process.env.WALLET_USDT || '', BTC: process.env.WALLET_BTC || '', ETH: process.env.WALLET_ETH || '' };
    const currencyMap = { USDT: 'usdtbsc', BTC: 'btc', ETH: 'eth' };
    const payAddress = wallets[currency];

    if (!payAddress) return res.status(500).json({ error: `Wallet not configured for ${currency}. Add WALLET_${currency} to env vars.` });

    if (!apiKey) {
      return res.status(200).json({
        demo: true, paymentId: 'DEMO_' + Date.now(), payAddress, currency,
        amount: currency === 'BTC' ? (amount * 0.000015).toFixed(8) : amount.toFixed(2),
        usdAmount: amount,
      });
    }

    try {
      const r = await fetch('https://api.nowpayments.io/v1/payment', {
        method: 'POST',
        headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          price_amount: amount, price_currency: 'usd',
          pay_currency: currencyMap[currency] || 'usdtbsc',
          order_id: `fitflow_${plan}_${Date.now()}`,
          order_description: `FitFlow AI ${plan} subscription`,
          ipn_callback_url: `${process.env.APP_URL}/api/crypto?action=callback`,
        }),
      });
      const data = await r.json();
      return res.status(200).json({ paymentId: data.payment_id, payAddress: data.pay_address, amount: data.pay_amount, currency: data.pay_currency, usdAmount: amount });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  // ── VERIFY PAYMENT ────────────────────────────────────────────────────────────
  if (action === 'verify') {
    if (!apiKey) return res.status(500).json({ error: 'Crypto payments not configured' });
    try {
      const r = await fetch(`https://api.nowpayments.io/v1/payment/${paymentId}`, { headers: { 'x-api-key': apiKey } });
      const data = await r.json();
      const confirmed = ['finished', 'confirmed', 'partially_paid'].includes(data.payment_status);
      return res.status(200).json({ confirmed, status: data.payment_status, data });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  // ── IPN CALLBACK ──────────────────────────────────────────────────────────────
  if (action === 'callback') {
    console.log('Crypto IPN callback:', req.body);
    return res.status(200).json({ ok: true });
  }

  return res.status(400).json({ error: 'Invalid action. Use: create | verify | callback' });
}
