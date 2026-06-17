import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { FormInput } from '../components/UI';
import { Eye, EyeOff, Loader, ArrowLeft, CheckCircle, KeyRound } from 'lucide-react';
import Logo from '../components/Logo';

async function sha256(str) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2,'0')).join('');
}
function getAccounts() { return JSON.parse(localStorage.getItem('ff_accounts') || '{}'); }
function saveAccounts(a) { localStorage.setItem('ff_accounts', JSON.stringify(a)); }

export default function AuthScreen() {
  const { updateUser, showToast } = useApp();

  // flow: 'login' | 'register' | 'forgot' | 'new_password' | 'done'
  const [flow, setFlow]       = useState('login');
  const [form, setForm]       = useState({ name:'', email:'', password:'', confirm:'' });
  const [newPw, setNewPw]     = useState({ pw:'', confirm:'' });
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null); // { msg, action?, mode? }

  const set = (k, v) => { setForm(f => ({...f, [k]:v})); setError(null); };

  // ── Error banner ─────────────────────────────────────────────────────────────
  const ErrorBanner = () => !error ? null : (
    <div style={{ background:'rgba(255,85,85,.1)', border:'1px solid rgba(255,85,85,.3)', borderRadius:12, padding:'10px 14px', marginBottom:14, display:'flex', justifyContent:'space-between', alignItems:'center', gap:12 }}>
      <p style={{ fontSize:13, color:'#ff6b6b', lineHeight:1.5, flex:1 }}>{error.msg}</p>
      {error.action && (
        <button onClick={() => { setError(null); if (error.mode) setFlow(error.mode); }}
          style={{ background:'none', border:'none', color:'var(--accent)', fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap', flexShrink:0 }}>
          {error.action}
        </button>
      )}
    </div>
  );

  // ═══ REGISTER — no OTP, instant account creation ════════════════════════════
  const handleRegister = async () => {
    if (!form.name.trim())  return setError({ msg:'Please enter your full name.', action:null });
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setError({ msg:'Enter a valid email address.', action:null });
    if (form.password.length < 6)
      return setError({ msg:'Password must be at least 6 characters.', action:null });
    if (form.password !== form.confirm)
      return setError({ msg:"Passwords don't match.", action:null });

    const accounts = getAccounts();
    if (accounts[form.email.toLowerCase()])
      return setError({ msg:'This email is already registered.', action:'Sign in instead →', mode:'login' });

    setLoading(true);
    const hash = await sha256(form.email + form.password);
    accounts[form.email.toLowerCase()] = { name: form.name.trim(), hash, emailVerified: true, createdAt: Date.now() };
    saveAccounts(accounts);
    updateUser({ email: form.email, name: form.name.trim(), authenticated: true, emailVerified: true, showOnboarding: true, onboarded: false });
    showToast(`Welcome ${form.name.trim()}! 🎉`);
    setLoading(false);
  };

  // ═══ LOGIN ═══════════════════════════════════════════════════════════════════
  const handleLogin = async () => {
    if (!form.email)    return setError({ msg:'Enter your email address.', action:null });
    if (!form.password) return setError({ msg:'Enter your password.', action:null });

    setLoading(true);
    const accounts = getAccounts();
    const account  = accounts[form.email.toLowerCase()];

    if (!account) {
      setLoading(false);
      return setError({ msg:'No account found with that email.', action:'Create account →', mode:'register' });
    }

    const hash = await sha256(form.email + form.password);
    if (hash !== account.hash) {
      setLoading(false);
      return setError({ msg:'Incorrect password.', action:'Forgot password?', mode:'forgot' });
    }

    const saved = JSON.parse(localStorage.getItem(`ff_user_${form.email}`) || 'null');
    updateUser(saved || {
      email: form.email, name: account.name, authenticated: true,
      emailVerified: true, showOnboarding: !account.onboarded, onboarded: !!account.onboarded,
    });
    showToast(`Welcome back, ${account.name}! 💪`);
    setLoading(false);
  };

  // ═══ FORGOT — security question: enter email, then set new password directly ═
  const handleForgotSubmit = async () => {
    if (!form.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return setError({ msg:'Enter your registered email address.', action:null });

    const accounts = getAccounts();
    if (!accounts[form.email.toLowerCase()])
      return setError({ msg:'No account found with that email.', action:'Create account →', mode:'register' });

    // Go straight to new password — no OTP needed
    setError(null);
    setFlow('new_password');
  };

  // ═══ SET NEW PASSWORD ════════════════════════════════════════════════════════
  const handleSetNewPassword = async () => {
    if (newPw.pw.length < 6)     return setError({ msg:'Password must be at least 6 characters.', action:null });
    if (newPw.pw !== newPw.confirm) return setError({ msg:"Passwords don't match.", action:null });

    setLoading(true);
    const hash = await sha256(form.email + newPw.pw);
    const accounts = getAccounts();
    if (accounts[form.email.toLowerCase()]) {
      accounts[form.email.toLowerCase()].hash = hash;
      saveAccounts(accounts);
    }
    setFlow('done');
    setError(null);
    setLoading(false);
  };

  // ── Password Reset Done ───────────────────────────────────────────────────────
  if (flow === 'done') return (
    <div style={{ minHeight:'100dvh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
      <CheckCircle size={64} color="var(--green)" style={{ marginBottom:20 }}/>
      <h2 style={{ fontFamily:'var(--font-display)', fontSize:28, letterSpacing:1, marginBottom:8 }}>Password Updated!</h2>
      <p style={{ color:'var(--text2)', fontSize:14, marginBottom:28, textAlign:'center' }}>Your new password is saved. Sign in to continue.</p>
      <button onClick={() => { setFlow('login'); setNewPw({ pw:'', confirm:'' }); setError(null); }}
        style={{ background:'var(--accent)', color:'#000', border:'none', padding:'14px 40px', borderRadius:50, fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>
        Sign In
      </button>
    </div>
  );

  // ── New Password Screen ───────────────────────────────────────────────────────
  if (flow === 'new_password') return (
    <div style={{ minHeight:'100dvh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ width:'100%', maxWidth:360 }}>
        <button onClick={() => { setFlow('forgot'); setError(null); }}
          style={{ display:'flex', alignItems:'center', gap:6, background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontFamily:'var(--font)', fontSize:13, marginBottom:24 }}>
          <ArrowLeft size={16}/> Back
        </button>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ width:56, height:56, background:'var(--accent-dim)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' }}>
            <KeyRound size={28} color="var(--accent)"/>
          </div>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:26, letterSpacing:1, marginBottom:6 }}>New Password</h2>
          <p style={{ color:'var(--text2)', fontSize:13 }}>Setting new password for<br/><strong style={{ color:'var(--text)' }}>{form.email}</strong></p>
        </div>
        <ErrorBanner/>
        <div style={{ marginBottom:12 }}>
          <label style={{ display:'block', fontSize:11, color:'var(--text2)', fontWeight:600, marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>New Password</label>
          <div style={{ position:'relative' }}>
            <input type={showPw?'text':'password'} placeholder="Min 6 characters" value={newPw.pw}
              onChange={e => { setNewPw(p => ({...p, pw:e.target.value})); setError(null); }}
              style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'12px 44px 12px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:15, outline:'none', boxSizing:'border-box' }}/>
            <button onClick={() => setShowPw(!showPw)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text3)', cursor:'pointer', display:'flex' }}>
              {showPw ? <EyeOff size={18}/> : <Eye size={18}/>}
            </button>
          </div>
        </div>
        <div style={{ marginBottom:20 }}>
          <label style={{ display:'block', fontSize:11, color:'var(--text2)', fontWeight:600, marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>Confirm Password</label>
          <input type={showPw?'text':'password'} placeholder="Repeat password" value={newPw.confirm}
            onChange={e => { setNewPw(p => ({...p, confirm:e.target.value})); setError(null); }}
            onKeyDown={e => e.key==='Enter' && handleSetNewPassword()}
            style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'12px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:15, outline:'none', boxSizing:'border-box' }}/>
        </div>
        <button onClick={handleSetNewPassword} disabled={loading}
          style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:loading?'not-allowed':'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8, opacity:loading?0.7:1 }}>
          {loading ? <><Loader size={16} style={{ animation:'spin 1s linear infinite' }}/> Saving...</> : <><KeyRound size={16}/> Save New Password</>}
        </button>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ── Forgot Password ───────────────────────────────────────────────────────────
  if (flow === 'forgot') return (
    <div style={{ minHeight:'100dvh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24 }}>
      <div style={{ width:'100%', maxWidth:360 }}>
        <button onClick={() => { setFlow('login'); setError(null); }}
          style={{ display:'flex', alignItems:'center', gap:6, background:'none', border:'none', color:'var(--text3)', cursor:'pointer', fontFamily:'var(--font)', fontSize:13, marginBottom:24 }}>
          <ArrowLeft size={16}/> Back to Sign In
        </button>
        <div style={{ textAlign:'center', marginBottom:28 }}>
          <div style={{ width:56, height:56, background:'var(--accent-dim)', borderRadius:16, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' }}>
            <KeyRound size={28} color="var(--accent)"/>
          </div>
          <h2 style={{ fontFamily:'var(--font-display)', fontSize:26, letterSpacing:1, marginBottom:6 }}>Forgot Password?</h2>
          <p style={{ color:'var(--text2)', fontSize:13, lineHeight:1.6 }}>Enter your email and we'll let you set a new password.</p>
        </div>
        <ErrorBanner/>
        <FormInput label="Your Email Address" type="email" placeholder="john@email.com" value={form.email} onChange={e => { set('email', e.target.value); }}/>
        <button onClick={handleForgotSubmit} disabled={loading}
          style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginBottom:14 }}>
          <KeyRound size={16}/> Continue
        </button>
        <p style={{ textAlign:'center', fontSize:13, color:'var(--text2)' }}>
          Remembered it? <span onClick={() => { setFlow('login'); setError(null); }} style={{ color:'var(--accent)', fontWeight:700, cursor:'pointer' }}>Sign in</span>
        </p>
      </div>
    </div>
  );

  // ── Main Login / Register ─────────────────────────────────────────────────────
  return (
    <div style={{ minHeight:'100dvh', background:'var(--bg)', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:24, position:'relative', overflow:'hidden' }}>
      {/* Background grid */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'linear-gradient(rgba(212,255,63,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(212,255,63,0.03) 1px, transparent 1px)', backgroundSize:'32px 32px', pointerEvents:'none' }}/>
      <div style={{ position:'absolute', top:-100, left:'50%', transform:'translateX(-50%)', width:400, height:400, background:'radial-gradient(circle, rgba(212,255,63,0.07) 0%, transparent 70%)', pointerEvents:'none' }}/>

      <div style={{ textAlign:'center', marginBottom:28, zIndex:1 }}>
        <Logo size="lg"/>
        <p style={{ color:'var(--text3)', fontSize:11, marginTop:8, letterSpacing:2, textTransform:'uppercase' }}>Your Personal AI Fitness Coach</p>
      </div>

      {/* Tab toggle */}
      <div style={{ display:'flex', background:'var(--bg3)', borderRadius:12, padding:4, marginBottom:22, width:'100%', maxWidth:360, zIndex:1 }}>
        {[['login','Sign In'],['register','Create Account']].map(([m, label]) => (
          <button key={m} onClick={() => { setFlow(m); setError(null); setForm({ name:'', email:'', password:'', confirm:'' }); }}
            style={{ flex:1, padding:'10px', borderRadius:9, border:'none', cursor:'pointer', background:flow===m?'var(--bg5)':'transparent', color:flow===m?'var(--text)':'var(--text3)', fontSize:13, fontWeight:flow===m?700:400, fontFamily:'var(--font)', transition:'all .15s' }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ width:'100%', maxWidth:360, zIndex:1 }}>
        <ErrorBanner/>

        {flow === 'register' && (
          <FormInput label="Full Name" placeholder="John Kamau" value={form.name} onChange={e => set('name', e.target.value)}/>
        )}
        <FormInput label="Email Address" type="email" placeholder="john@email.com" value={form.email} onChange={e => set('email', e.target.value)}/>

        <div style={{ marginBottom: flow==='register' ? 12 : 4 }}>
          <label style={{ display:'block', fontSize:11, color:'var(--text2)', fontWeight:600, marginBottom:6, textTransform:'uppercase', letterSpacing:.5 }}>Password</label>
          <div style={{ position:'relative' }}>
            <input type={showPw?'text':'password'} placeholder="Min 6 characters" value={form.password}
              onChange={e => { set('password', e.target.value); }}
              onKeyDown={e => e.key==='Enter' && (flow==='login' ? handleLogin() : handleRegister())}
              style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'12px 44px 12px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:15, outline:'none', boxSizing:'border-box' }}/>
            <button onClick={() => setShowPw(!showPw)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'var(--text3)', cursor:'pointer', display:'flex' }}>
              {showPw ? <EyeOff size={18}/> : <Eye size={18}/>}
            </button>
          </div>
        </div>

        {flow === 'login' && (
          <div style={{ textAlign:'right', marginBottom:16 }}>
            <button onClick={() => { setFlow('forgot'); setError(null); }}
              style={{ background:'none', border:'none', color:'var(--text3)', fontSize:12, cursor:'pointer', fontFamily:'var(--font)' }}>
              Forgot password?
            </button>
          </div>
        )}

        {flow === 'register' && (
          <div style={{ marginBottom:16 }}>
            <FormInput label="Confirm Password" type={showPw?'text':'password'} placeholder="Repeat password" value={form.confirm} onChange={e => set('confirm', e.target.value)}/>
          </div>
        )}

        <button onClick={flow==='login' ? handleLogin : handleRegister} disabled={loading}
          style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'15px', borderRadius:50, fontSize:15, fontWeight:700, cursor:loading?'not-allowed':'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8, opacity:loading?0.7:1, marginBottom:16 }}>
          {loading
            ? <><Loader size={18} style={{ animation:'spin 1s linear infinite' }}/> Please wait...</>
            : flow==='login' ? '🔓 Sign In' : '✅ Create Account'
          }
        </button>

        {flow==='login' && (
          <p style={{ fontSize:13, color:'var(--text2)', textAlign:'center' }}>
            No account? <span onClick={() => { setFlow('register'); setError(null); }} style={{ color:'var(--accent)', fontWeight:700, cursor:'pointer' }}>Create one free →</span>
          </p>
        )}
        {flow==='register' && (
          <p style={{ fontSize:13, color:'var(--text2)', textAlign:'center' }}>
            Already have an account? <span onClick={() => { setFlow('login'); setError(null); }} style={{ color:'var(--accent)', fontWeight:700, cursor:'pointer' }}>Sign in</span>
          </p>
        )}
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
