// Merged: mpesa-stk + mpesa-callback + mpesa-token + verify-payment
// Action routing: ?action=stk | callback | token | verify

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

async function getMpesaToken(consumerKey, consumerSecret) {
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64');
  const r = await fetch('https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = await r.json();
  return data.access_token;
}

function makeTimestamp() {
  const now = new Date();
  return now.getFullYear().toString()
    + String(now.getMonth() + 1).padStart(2, '0')
    + String(now.getDate()).padStart(2, '0')
    + String(now.getHours()).padStart(2, '0')
    + String(now.getMinutes()).padStart(2, '0')
    + String(now.getSeconds()).padStart(2, '0');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = req.query.action || req.body?.action;

  // ── GET TOKEN ────────────────────────────────────────────────────────────────
  if (action === 'token' || req.method === 'GET') {
    const { MPESA_CONSUMER_KEY: ck, MPESA_CONSUMER_SECRET: cs } = process.env;
    if (!ck || !cs) return res.status(500).json({ error: 'M-PESA credentials not configured' });
    try {
      const token = await getMpesaToken(ck, cs);
      return res.status(200).json({ access_token: token });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // ── STK PUSH ─────────────────────────────────────────────────────────────────
  if (action === 'stk') {
    const { phone, amount, planName } = req.body;
    if (!phone || !amount) return res.status(400).json({ error: 'Phone and amount required' });

    const formatted = phone.startsWith('0') ? '254' + phone.slice(1) : phone.startsWith('+') ? phone.slice(1) : phone;
    const { MPESA_CONSUMER_KEY: ck, MPESA_CONSUMER_SECRET: cs, MPESA_SHORTCODE: sc, MPESA_PASSKEY: pk, MPESA_CALLBACK_URL: cbUrl } = process.env;

    if (!ck) {
      // Dev mode — simulate success
      return res.status(200).json({ success: true, message: '[Dev] STK push simulated', checkoutRequestId: 'DEV_' + Date.now() });
    }

    try {
      const ts = makeTimestamp();
      const password = Buffer.from(`${sc}${pk}${ts}`).toString('base64');
      const token = await getMpesaToken(ck, cs);
      const r = await fetch('https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          BusinessShortCode: sc, Password: password, Timestamp: ts,
          TransactionType: 'CustomerBuyGoodsOnline', Amount: amount,
          PartyA: formatted, PartyB: sc, PhoneNumber: formatted,
          CallBackURL: cbUrl, AccountReference: 'FitFlow AI',
          TransactionDesc: `FitFlow ${planName || 'Premium'}`,
        }),
      });
      const data = await r.json();
      if (data.ResponseCode === '0') return res.status(200).json({ success: true, message: 'STK push sent', checkoutRequestId: data.CheckoutRequestID });
      return res.status(400).json({ success: false, error: data.errorMessage || data.ResponseDescription || 'STK Push failed' });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  // ── CALLBACK (Safaricom calls this) ─────────────────────────────────────────
  if (action === 'callback') {
    try {
      const cb = req.body?.Body?.stkCallback;
      if (!cb) return res.status(400).json({ error: 'Invalid callback' });
      if (cb.ResultCode === 0) {
        const meta = cb.CallbackMetadata?.Item || [];
        const get = n => meta.find(i => i.Name === n)?.Value;
        console.log('✅ Payment:', { amount: get('Amount'), receipt: get('MpesaReceiptNumber'), phone: get('PhoneNumber') });
      } else {
        console.log('❌ Payment failed:', cb.ResultCode, cb.ResultDesc);
      }
      return res.status(200).json({ ResultCode: 0, ResultDesc: 'Received' });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  // ── VERIFY PAYMENT ───────────────────────────────────────────────────────────
  if (action === 'verify') {
    const { checkoutRequestId, plan } = req.body;
    if (!checkoutRequestId) return res.status(400).json({ error: 'checkoutRequestId required' });
    const { MPESA_CONSUMER_KEY: ck, MPESA_CONSUMER_SECRET: cs, MPESA_SHORTCODE: sc, MPESA_PASSKEY: pk } = process.env;

    if (!ck) {
      // Dev mode — simulate confirmed
      return res.status(200).json({ paid: true, plan: plan || 'monthly', receiptNumber: 'DEV' + Date.now(), devMode: true });
    }

    try {
      const ts = makeTimestamp();
      const password = Buffer.from(`${sc}${pk}${ts}`).toString('base64');
      const token = await getMpesaToken(ck, cs);
      const r = await fetch('https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ BusinessShortCode: sc, Password: password, Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
      });
      const data = await r.json();
      if (data.ResultCode === '0' || data.ResultCode === 0) {
        return res.status(200).json({ paid: true, plan: plan || 'monthly', receiptNumber: data.MpesaReceiptNumber || null });
      }
      return res.status(200).json({ paid: false, resultCode: data.ResultCode, resultDesc: data.ResultDesc || 'Not confirmed' });
    } catch (e) { return res.status(500).json({ error: e.message }); }
  }

  return res.status(400).json({ error: 'Invalid action. Use: stk | callback | token | verify' });
}
