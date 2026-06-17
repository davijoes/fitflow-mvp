import { useApp } from '../context/AppContext';
import Logo from '../components/Logo';

export default function SplashScreen() {
  const { updateUser } = useApp();
  return (
    <div style={{ minHeight:'100dvh', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'2rem', background:'var(--bg)', position: 'relative', overflow: 'hidden' }}>
      {/* Futuristic background grid */}
      <div style={{ position:'absolute', inset:0, backgroundImage:'linear-gradient(rgba(212,255,63,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(212,255,63,0.03) 1px, transparent 1px)', backgroundSize:'32px 32px', pointerEvents:'none' }} />
      {/* Top glow */}
      <div style={{ position:'absolute', top:-80, left:'50%', transform:'translateX(-50%)', width:300, height:300, background:'radial-gradient(circle, rgba(212,255,63,0.12) 0%, transparent 70%)', pointerEvents:'none' }} />

      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', zIndex:1 }}>
        <Logo size="lg" />

        <p style={{ color:'var(--text2)', fontSize:14, textAlign:'center', lineHeight:1.7, maxWidth:300, marginTop:20 }}>
          The AI fitness coach built for African lifestyles & budgets
        </p>

        {/* Feature chips */}
        <div style={{ display:'flex', flexWrap:'wrap', gap:8, justifyContent:'center', margin:'20px 0' }}>
          {['💪 AI Workouts','🥊 Martial Arts','🍽 Nutrition','📊 Progress','📍 Gym Finder'].map(f => (
            <span key={f} style={{ background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text2)', fontSize:12, fontWeight:600, padding:'5px 12px', borderRadius:50 }}>{f}</span>
          ))}
        </div>

        <div style={{ background:'linear-gradient(135deg, rgba(212,255,63,0.08), rgba(212,255,63,0.03))', border:'1px solid rgba(212,255,63,0.2)', borderRadius:18, padding:'16px 20px', margin:'0 0 24px', width:'100%', maxWidth:340 }}>
          <p style={{ color:'var(--accent)', fontWeight:700, fontSize:14, marginBottom:6 }}>🎉 FREE 6-Day Trial</p>
          <p style={{ color:'var(--text2)', fontSize:13, lineHeight:1.6 }}>Full premium access · No credit card · All features included</p>
        </div>

        <button onClick={() => updateUser({ showAuth:true })} style={{ width:'100%', maxWidth:340, background:'var(--accent)', color:'#000', border:'none', padding:'15px', borderRadius:50, fontSize:16, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', marginBottom:12, letterSpacing:.5 }}>
          Get Started — It's Free
        </button>
        <button onClick={() => updateUser({ showAuth:true })} style={{ width:'100%', maxWidth:340, background:'transparent', color:'var(--text)', border:'1.5px solid var(--border)', padding:'14px', borderRadius:50, fontSize:15, fontWeight:600, cursor:'pointer', fontFamily:'var(--font)' }}>
          Sign In
        </button>
      </div>
      <p style={{ color:'var(--text3)', fontSize:12, textAlign:'center', paddingBottom:16, zIndex:1 }}>KSh 50/month after trial · Cancel anytime</p>
    </div>
  );
}
