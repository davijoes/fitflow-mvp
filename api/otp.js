// Merged: send-otp + recover-password
// Action routing: send_otp | verify_otp | send_reset | verify_reset | confirm_reset

const SECRET = process.env.OTP_SECRET || 'fitflow-otp-secret-2025';

async function hmacSign(data) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}
const encode = str => Buffer.from(str).toString('base64url');
const decode = str => Buffer.from(str, 'base64url').toString('utf8');
const otp6 = () => Math.floor(100000 + Math.random() * 900000).toString();

async function makeToken(payload) {
  const encoded = encode(payload);
  const sig = await hmacSign(payload);
  return `${encoded}~~${sig}`;
}
async function verifyToken(token) {
  const idx = token.lastIndexOf('~~');
  if (idx === -1) throw new Error('Invalid token format');
  const encoded = token.slice(0, idx), sig = token.slice(idx + 2);
  const payload = decode(encoded);
  const expected = await hmacSign(payload);
  if (sig !== expected) throw new Error('Invalid or tampered token');
  return payload;
}

async function sendEmail(to, subject, html) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ from: 'FitFlow AI <noreply@fitflow.app>', to, subject, html }),
    });
    return true;
  } catch { return false; }
}

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { action, email, otp: userOtp, sessionToken } = req.body || {};

  // ── SEND REGISTRATION OTP ────────────────────────────────────────────────────
  if (action === 'send_otp') {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Valid email required' });
    const code = otp6();
    const token = await makeToken(`${email.toLowerCase()}~~${code}~~${Date.now() + 10 * 60000}`);
    const sent = await sendEmail(email, `${code} — FitFlow verification code`,
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0d0d0d;color:#fff;border-radius:16px;overflow:hidden"><div style="background:#d4ff3f;padding:24px;text-align:center"><h1 style="font-size:28px;font-weight:900;color:#000;margin:0">💪 FITFLOW AI</h1></div><div style="padding:32px"><p style="color:#aaa">Your verification code:</p><div style="font-size:52px;font-weight:900;letter-spacing:14px;color:#d4ff3f;text-align:center;padding:20px;background:#1a1a1a;border-radius:12px;margin:16px 0">${code}</div><p style="font-size:13px;color:#888;text-align:center">Expires in <strong style="color:#fff">10 minutes</strong></p></div></div>`
    );
    return res.status(200).json({ success: true, sessionToken: token, ...(!sent ? { devOtp: code } : {}), message: sent ? `Code sent to ${email}` : `Dev mode OTP: ${code}` });
  }

  // ── VERIFY REGISTRATION OTP ──────────────────────────────────────────────────
  if (action === 'verify_otp') {
    if (!sessionToken || !userOtp) return res.status(400).json({ error: 'Token and code required' });
    try {
      const payload = await verifyToken(sessionToken);
      const [tokenEmail, tokenOtp, expiresAt] = payload.split('~~');
      if (Date.now() > parseInt(expiresAt)) return res.status(400).json({ error: 'Code expired. Please resend.' });
      if (tokenOtp !== userOtp.toString().trim()) return res.status(400).json({ error: 'Incorrect code. Try again.' });
      return res.status(200).json({ success: true, email: tokenEmail });
    } catch (e) { return res.status(400).json({ error: e.message || 'Verification failed.' }); }
  }

  // ── SEND PASSWORD RESET CODE ─────────────────────────────────────────────────
  if (action === 'send_reset') {
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Valid email required' });
    const code = otp6();
    const token = await makeToken(`reset~~${email.toLowerCase()}~~${code}~~${Date.now() + 15 * 60000}`);
    const sent = await sendEmail(email, `Reset your FitFlow password — ${code}`,
      `<div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0d0d0d;color:#fff;border-radius:16px;overflow:hidden"><div style="background:#d4ff3f;padding:24px;text-align:center"><h1 style="font-size:26px;font-weight:900;color:#000;margin:0">🔐 Password Reset</h1></div><div style="padding:32px"><p style="color:#aaa">Your reset code:</p><div style="font-size:52px;font-weight:900;letter-spacing:14px;color:#d4ff3f;text-align:center;padding:20px;background:#1a1a1a;border-radius:12px;margin:16px 0">${code}</div><p style="font-size:13px;color:#888;text-align:center">Expires in <strong style="color:#fff">15 minutes</strong></p></div></div>`
    );
    return res.status(200).json({ success: true, sessionToken: token, ...(!sent ? { devOtp: code } : {}), message: sent ? `Reset code sent to ${email}` : `Dev OTP: ${code}` });
  }

  // ── VERIFY RESET CODE ────────────────────────────────────────────────────────
  if (action === 'verify_reset') {
    if (!sessionToken || !userOtp) return res.status(400).json({ error: 'Token and code required' });
    try {
      const payload = await verifyToken(sessionToken);
      const [prefix, tokenEmail, tokenOtp, expiresAt] = payload.split('~~');
      if (prefix !== 'reset') return res.status(400).json({ error: 'Invalid token type' });
      if (Date.now() > parseInt(expiresAt)) return res.status(400).json({ error: 'Code expired. Please resend.' });
      if (tokenOtp !== userOtp.toString().trim()) return res.status(400).json({ error: 'Incorrect code. Try again.' });
      const resetToken = await makeToken(`resetok~~${tokenEmail}~~${Date.now() + 5 * 60000}`);
      return res.status(200).json({ success: true, email: tokenEmail, resetToken });
    } catch (e) { return res.status(400).json({ error: e.message || 'Verification failed.' }); }
  }

  // ── CONFIRM NEW PASSWORD ─────────────────────────────────────────────────────
  if (action === 'confirm_reset') {
    if (!sessionToken) return res.status(400).json({ error: 'Reset token required' });
    try {
      const payload = await verifyToken(sessionToken);
      const [prefix, tokenEmail, expiresAt] = payload.split('~~');
      if (prefix !== 'resetok') return res.status(400).json({ error: 'Invalid token type' });
      if (Date.now() > parseInt(expiresAt)) return res.status(400).json({ error: 'Reset session expired. Start over.' });
      return res.status(200).json({ success: true, email: tokenEmail });
    } catch (e) { return res.status(400).json({ error: e.message || 'Invalid reset token.' }); }
  }

  return res.status(400).json({ error: 'Invalid action. Use: send_otp | verify_otp | send_reset | verify_reset | confirm_reset' });
}
