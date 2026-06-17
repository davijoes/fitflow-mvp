// GET /api/health — checks all env vars are set correctly
// Visit https://your-app.vercel.app/api/health to diagnose issues

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');

  const checks = {
    GROQ_API_KEY:          !!process.env.GROQ_API_KEY,
    RESEND_API_KEY:        !!process.env.RESEND_API_KEY,
    MPESA_CONSUMER_KEY:    !!process.env.MPESA_CONSUMER_KEY,
    MPESA_CONSUMER_SECRET: !!process.env.MPESA_CONSUMER_SECRET,
    MPESA_SHORTCODE:       !!process.env.MPESA_SHORTCODE,
    MPESA_PASSKEY:         !!process.env.MPESA_PASSKEY,
    GOOGLE_PLACES_KEY:     !!process.env.GOOGLE_PLACES_KEY,
    OTP_SECRET:            !!process.env.OTP_SECRET,
    ANTHROPIC_API_KEY:     !!process.env.ANTHROPIC_API_KEY,
  };

  const critical = ['GROQ_API_KEY'];
  const allCriticalOk = critical.every(k => checks[k]);

  // Test Groq connection if key exists
  let groqTest = null;
  if (checks.GROQ_API_KEY) {
    try {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          max_tokens: 10,
          messages: [{ role: 'user', content: 'Say OK' }],
        }),
      });
      const data = await r.json();
      groqTest = data.error ? ('ERROR: ' + data.error.message) : 'OK ✅';
    } catch (e) {
      groqTest = 'FAILED: ' + e.message;
    }
  } else {
    groqTest = 'SKIPPED — key not set';
  }

  return res.status(allCriticalOk ? 200 : 500).json({
    status: allCriticalOk ? '✅ Healthy' : '❌ Missing critical env vars',
    envVars: checks,
    groqConnection: groqTest,
    advice: !checks.GROQ_API_KEY
      ? '🚨 GROQ_API_KEY is not set. Go to Vercel → Your Project → Settings → Environment Variables → Add GROQ_API_KEY'
      : groqTest?.startsWith('ERROR')
      ? '🚨 GROQ key is set but returning an error. Check the key is valid at console.groq.com'
      : '✅ All critical services working',
  });
}
