// Simple JWT-based auth — no external DB needed, uses Vercel Edge Config or env
// For production upgrade to Supabase free tier
import crypto from 'crypto';

const SECRET = process.env.JWT_SECRET || 'fitflow-secret-change-in-production';

function hashPassword(password) {
  return crypto.createHmac('sha256', SECRET).update(password).digest('hex');
}

function createToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify({ ...payload, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token) {
  try {
    const [header, body, sig] = token.split('.');
    const expected = crypto.createHmac('sha256', SECRET).update(`${header}.${body}`).digest('base64url');
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString());
  } catch { return null; }
}

// In-memory user store (upgrade to KV/DB in production)
// For now users are stored client-side in localStorage with token verification
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { action, email, password, name, token } = req.body || {};

  if (action === 'verify') {
    if (!token) return res.status(401).json({ valid: false });
    const payload = verifyToken(token);
    if (!payload) return res.status(401).json({ valid: false });
    return res.status(200).json({ valid: true, user: payload });
  }

  if (action === 'register') {
    if (!email || !password || !name) return res.status(400).json({ error: 'Email, password and name required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    const hash = hashPassword(password);
    const token = createToken({ email, name, hash: hash.slice(0, 8) });
    return res.status(200).json({ token, user: { email, name } });
  }

  if (action === 'login') {
    if (!email || !password) return res.status(400).json({ error: 'Email and password required' });
    const hash = hashPassword(password);
    // Verify against stored hash (passed from client localStorage)
    const { storedHash } = req.body;
    if (!storedHash || hash.slice(0, 8) !== storedHash) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    const token = createToken({ email, name: req.body.name || email.split('@')[0], hash: hash.slice(0, 8) });
    return res.status(200).json({ token, user: { email, name: req.body.name } });
  }

  return res.status(400).json({ error: 'Invalid action' });
}
