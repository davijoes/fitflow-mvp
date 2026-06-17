import { useState, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp, Minus, Plus, Play, Pause, RotateCcw, AlertTriangle, Maximize2, Zap, Clock, Target } from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/exercises';
import { countdownBeep, finalBeep, startBeep, unlockAudio } from '../utils/timerAudio';

const PRESETS = [
  { label:'20s', s:20 }, { label:'30s', s:30 }, { label:'45s', s:45 },
  { label:'1m', s:60 }, { label:'90s', s:90 }, { label:'2m', s:120 }, { label:'3m', s:180 },
];

// ── Full-screen popup timer (unchanged) ───────────────────────────────────────
function PopupTimer({ total: initTotal, onClose }) {
  const [total,setTotal]     = useState(initTotal);
  const [seconds,setSeconds] = useState(initTotal);
  const [running,setRunning] = useState(false);
  const [done,setDone]       = useState(false);
  const intRef               = useRef(null);
  const clear = () => { clearInterval(intRef.current); intRef.current = null; };
  useEffect(() => {
    if (!running) return;
    intRef.current = setInterval(() => {
      setSeconds(s => {
        const n = s - 1;
        if (n<=5 && n>0) countdownBeep();
        if (n<=0) { clear(); setRunning(false); setDone(true); finalBeep(); return 0; }
        return n;
      });
    }, 1000);
    return clear;
  }, [running]);
  const start = () => { unlockAudio(); startBeep(); setDone(false); setRunning(true); };
  const pause = () => { clear(); setRunning(false); };
  const reset = () => { clear(); setRunning(false); setDone(false); setSeconds(total); };
  const pick  = (s) => { clear(); setTotal(s); setSeconds(s); setRunning(false); setDone(false); };
  const adj   = (d) => { const n=Math.max(5,total+d); clear(); setTotal(n); setSeconds(n); setRunning(false); setDone(false); };
  const min=Math.floor(seconds/60), sec=seconds%60, pct=total>0?seconds/total:0, circ=2*Math.PI*90;
  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.97)',zIndex:700,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:24 }}>
      <p style={{ fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:2 }}>{done?'🎉 REST COMPLETE':running?'⏱ RESTING...':'⏱ REST TIMER'}</p>
      <div style={{ display:'flex',gap:8,flexWrap:'wrap',justifyContent:'center',maxWidth:320 }}>
        {PRESETS.map(p=><button key={p.label} onClick={()=>pick(p.s)} style={{ padding:'7px 14px',borderRadius:50,fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'var(--font)',border:'none',background:total===p.s?'var(--accent)':'#1e1e1e',color:total===p.s?'#000':'#888' }}>{p.label}</button>)}
      </div>
      <div style={{ display:'flex',alignItems:'center',gap:16 }}>
        <button onClick={()=>adj(-5)} style={{ width:42,height:42,borderRadius:'50%',background:'#1e1e1e',border:'1px solid #2a2a2a',color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><Minus size={18}/></button>
        <span style={{ fontSize:13,color:'#666',minWidth:56,textAlign:'center' }}>{total>=60?`${Math.floor(total/60)}m${total%60?' '+total%60+'s':''}`:`${total}s`}</span>
        <button onClick={()=>adj(5)} style={{ width:42,height:42,borderRadius:'50%',background:'#1e1e1e',border:'1px solid #2a2a2a',color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><Plus size={18}/></button>
      </div>
      <div style={{ position:'relative',width:220,height:220,display:'flex',alignItems:'center',justifyContent:'center' }}>
        <svg width={220} height={220} style={{ position:'absolute',transform:'rotate(-90deg)' }}>
          <circle cx={110} cy={110} r={90} fill="none" stroke="#1e1e1e" strokeWidth={10}/>
          <circle cx={110} cy={110} r={90} fill="none" stroke={done?'var(--green)':seconds<=5&&running?'var(--red)':'var(--accent)'} strokeWidth={10} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} style={{ transition:'stroke-dashoffset 0.9s linear' }}/>
        </svg>
        <div style={{ textAlign:'center' }}>
          {done ? <><p style={{ fontSize:60,lineHeight:1 }}>✅</p><p style={{ fontSize:14,color:'var(--green)',marginTop:8,fontWeight:700 }}>Start your set!</p></>
            : <p style={{ fontFamily:'var(--font-display)',fontSize:72,color:seconds<=5&&running?'var(--red)':'var(--accent)',letterSpacing:2,lineHeight:1 }}>{String(min).padStart(2,'0')}:{String(sec).padStart(2,'0')}</p>}
        </div>
      </div>
      <div style={{ display:'flex',gap:16,alignItems:'center' }}>
        <button onClick={onClose} style={{ width:52,height:52,borderRadius:'50%',background:'#1e1e1e',border:'1px solid #2a2a2a',color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:18 }}>✕</button>
        <button onClick={running?pause:start} style={{ width:80,height:80,borderRadius:'50%',border:'none',cursor:'pointer',background:done?'var(--green)':running?'var(--accent2)':'var(--accent)',color:'#000',display:'flex',alignItems:'center',justifyContent:'center' }}>
          {running?<Pause size={30}/>:<Play size={30} fill="#000"/>}
        </button>
        <button onClick={reset} style={{ width:52,height:52,borderRadius:'50%',background:'#1e1e1e',border:'1px solid #2a2a2a',color:'#fff',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><RotateCcw size={20}/></button>
      </div>
    </div>
  );
}

// ── Compact inline timer ──────────────────────────────────────────────────────
function InlineTimer({ defaultSeconds = 90 }) {
  const [total,setTotal]     = useState(defaultSeconds);
  const [seconds,setSeconds] = useState(defaultSeconds);
  const [running,setRunning] = useState(false);
  const [done,setDone]       = useState(false);
  const [popup,setPopup]     = useState(false);
  const intRef               = useRef(null);
  const clear = () => { clearInterval(intRef.current); intRef.current = null; };
  useEffect(() => {
    if (!running) return;
    intRef.current = setInterval(() => {
      setSeconds(s => {
        const n=s-1;
        if(n<=5&&n>0) countdownBeep();
        if(n<=0){clear();setRunning(false);setDone(true);finalBeep();return 0;}
        return n;
      });
    }, 1000);
    return clear;
  }, [running]);
  const pick  = (s)=>{clear();setTotal(s);setSeconds(s);setRunning(false);setDone(false);};
  const adj   = (d)=>{const n=Math.max(5,total+d);clear();setTotal(n);setSeconds(n);setRunning(false);setDone(false);};
  const start = ()=>{unlockAudio();startBeep();setDone(false);setRunning(true);};
  const pause = ()=>{clear();setRunning(false);};
  const reset = ()=>{clear();setRunning(false);setDone(false);setSeconds(total);};
  const min=Math.floor(seconds/60),sec=seconds%60,pct=total>0?seconds/total:0,circ=2*Math.PI*20;
  return (
    <>
      <div style={{ background:'var(--bg4)',borderRadius:14,padding:'12px 14px',marginTop:4 }} onClick={()=>unlockAudio()}>
        <div style={{ display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:10 }}>
          <p style={{ fontSize:11,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1 }}>⏱ Rest Timer</p>
          <button onClick={()=>setPopup(true)} style={{ background:'var(--bg5)',border:'1px solid var(--border)',color:'var(--text3)',width:28,height:28,borderRadius:8,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><Maximize2 size={13}/></button>
        </div>
        <div style={{ display:'flex',gap:5,flexWrap:'wrap',marginBottom:10 }}>
          {PRESETS.map(p=><button key={p.label} onClick={()=>pick(p.s)} style={{ padding:'4px 9px',borderRadius:50,fontSize:11,fontWeight:600,cursor:'pointer',fontFamily:'var(--font)',border:'none',background:total===p.s?'var(--accent)':'var(--bg5)',color:total===p.s?'#000':'var(--text3)' }}>{p.label}</button>)}
        </div>
        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
          <div style={{ position:'relative',width:48,height:48,flexShrink:0 }}>
            <svg width={48} height={48} style={{ transform:'rotate(-90deg)',position:'absolute' }}>
              <circle cx={24} cy={24} r={20} fill="none" stroke="var(--bg5)" strokeWidth={4}/>
              <circle cx={24} cy={24} r={20} fill="none" stroke={done?'var(--green)':seconds<=5&&running?'var(--red)':'var(--accent)'} strokeWidth={4} strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} style={{ transition:'stroke-dashoffset 0.9s linear' }}/>
            </svg>
            <div style={{ position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center' }}>
              <span style={{ fontFamily:'var(--font-display)',fontSize:11,color:done?'var(--green)':'var(--accent)' }}>{done?'✓':`${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}</span>
            </div>
          </div>
          <div style={{ display:'flex',alignItems:'center',gap:5 }}>
            <button onClick={()=>adj(-5)} style={{ width:28,height:28,borderRadius:'50%',background:'var(--bg5)',border:'1px solid var(--border)',color:'var(--text)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><Minus size={12}/></button>
            <span style={{ fontSize:11,color:'var(--text3)',minWidth:32,textAlign:'center' }}>{total>=60?`${Math.floor(total/60)}m${total%60?total%60+'s':''}`:`${total}s`}</span>
            <button onClick={()=>adj(5)} style={{ width:28,height:28,borderRadius:'50%',background:'var(--bg5)',border:'1px solid var(--border)',color:'var(--text)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><Plus size={12}/></button>
          </div>
          <div style={{ display:'flex',gap:6,marginLeft:'auto' }}>
            <button onClick={running?pause:start} style={{ height:32,padding:'0 14px',borderRadius:50,border:'none',cursor:'pointer',background:done?'var(--green)':running?'var(--accent2)':'var(--accent)',color:'#000',fontSize:11,fontWeight:700,fontFamily:'var(--font)',display:'flex',alignItems:'center',gap:4 }}>
              {done?'✅ Done':running?<><Pause size={11}/> Pause</>:<><Play size={11} fill="#000"/> Start</>}
            </button>
            <button onClick={reset} style={{ width:32,height:32,borderRadius:'50%',background:'var(--bg5)',border:'1px solid var(--border)',color:'var(--text3)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center' }}><RotateCcw size={12}/></button>
          </div>
        </div>
      </div>
      {popup && <PopupTimer total={total} onClose={()=>setPopup(false)}/>}
    </>
  );
}

// ── Exercise row — compact with tap to expand ─────────────────────────────────
function ExerciseRow({ ex, index }) {
  const [open, setOpen] = useState(false);
  const lib      = EXERCISE_LIBRARY.find(e => e.name === ex.name) || {};
  const howTo    = ex.howTo?.length    ? ex.howTo    : lib.howTo    || [];
  const mistakes = ex.mistakes?.length ? ex.mistakes : lib.mistakes || [];
  const tips     = ex.tips?.length     ? ex.tips     : lib.tips     || [];
  const muscles  = ex.muscles?.length  ? ex.muscles  : lib.muscles  || [];

  return (
    <div style={{ borderRadius:12, overflow:'hidden', marginBottom:8, border:`1px solid ${open?'var(--accent)':'var(--border)'}`, transition:'border-color .2s' }}>
      {/* Compact row */}
      <div onClick={()=>setOpen(o=>!o)} style={{ display:'flex',alignItems:'center',gap:12,padding:'11px 14px',cursor:'pointer',background:open?'var(--bg2)':'var(--bg3)' }}>
        {/* Number badge */}
        <div style={{ width:24,height:24,borderRadius:'50%',background:open?'var(--accent)':'var(--bg4)',color:open?'#000':'var(--text3)',fontSize:11,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,transition:'all .2s' }}>
          {index+1}
        </div>
        {/* Name */}
        <div style={{ flex:1,minWidth:0 }}>
          <p style={{ fontSize:14,fontWeight:700,lineHeight:1.2 }}>{ex.emoji||'🏋️'} {ex.name}</p>
          <p style={{ fontSize:12,color:'var(--accent)',fontWeight:600,marginTop:2 }}>
            {ex.sets}×{ex.reps}{ex.weight&&ex.weight!=='Bodyweight'?` · ${ex.weight}`:ex.weight==='Bodyweight'?' · BW':''}
          </p>
        </div>
        {/* Rest pill + chevron */}
        <div style={{ display:'flex',alignItems:'center',gap:6,flexShrink:0 }}>
          {ex.rest&&<span style={{ fontSize:10,color:'var(--text3)',background:'var(--bg4)',padding:'3px 8px',borderRadius:50 }}>{ex.rest}s</span>}
          {open?<ChevronUp size={14} color="var(--accent)"/>:<ChevronDown size={14} color="var(--text3)"/>}
        </div>
      </div>

      {/* Expanded detail */}
      {open && (
        <div style={{ padding:'0 14px 14px',background:'var(--bg2)',borderTop:'1px solid var(--border)' }}>
          {/* Stats row */}
          <div style={{ display:'flex',gap:8,margin:'12px 0',flexWrap:'wrap' }}>
            {[
              { icon:<Zap size={13}/>, label:'Volume', val:`${ex.sets}×${ex.reps}` },
              ex.weight ? { icon:<Target size={13}/>, label:'Weight', val:ex.weight } : null,
              ex.rest   ? { icon:<Clock size={13}/>, label:'Rest',   val:`${ex.rest}s` } : null,
            ].filter(Boolean).map(s=>(
              <div key={s.label} style={{ flex:1,minWidth:70,background:'var(--bg4)',borderRadius:10,padding:'8px 10px',textAlign:'center' }}>
                <div style={{ display:'flex',alignItems:'center',justifyContent:'center',gap:4,color:'var(--text3)',marginBottom:4 }}>{s.icon}<span style={{ fontSize:10,textTransform:'uppercase',letterSpacing:.5 }}>{s.label}</span></div>
                <p style={{ fontFamily:'var(--font-display)',fontSize:17,color:'var(--accent)',letterSpacing:.5 }}>{s.val}</p>
              </div>
            ))}
          </div>

          {/* Muscles */}
          {muscles.length>0&&(
            <div style={{ display:'flex',flexWrap:'wrap',gap:5,marginBottom:12 }}>
              {muscles.map(m=><span key={m} style={{ background:'var(--accent-dim)',color:'var(--accent)',fontSize:11,fontWeight:600,padding:'3px 10px',borderRadius:50 }}>{m}</span>)}
            </div>
          )}

          {/* How To */}
          {howTo.length>0&&(
            <div style={{ marginBottom:12 }}>
              <p style={{ fontSize:10,fontWeight:700,color:'var(--text3)',textTransform:'uppercase',letterSpacing:1,marginBottom:8 }}>📋 How To</p>
              {howTo.map((step,i)=>(
                <div key={i} style={{ display:'flex',gap:10,marginBottom:8,alignItems:'flex-start' }}>
                  <div style={{ width:20,height:20,borderRadius:'50%',background:'var(--accent-dim)',color:'var(--accent)',fontSize:10,fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0,marginTop:1 }}>{i+1}</div>
                  <p style={{ fontSize:12,color:'var(--text2)',lineHeight:1.6 }}>{step}</p>
                </div>
              ))}
            </div>
          )}

          {/* Mistakes */}
          {mistakes.length>0&&(
            <div style={{ background:'rgba(255,85,85,.05)',border:'1px solid rgba(255,85,85,.12)',borderRadius:10,padding:'8px 12px',marginBottom:10 }}>
              <p style={{ fontSize:10,fontWeight:700,color:'var(--red)',textTransform:'uppercase',letterSpacing:1,marginBottom:6 }}>⚠️ Avoid</p>
              {mistakes.map((m,i)=>(
                <div key={i} style={{ display:'flex',gap:8,alignItems:'flex-start',marginBottom:i<mistakes.length-1?6:0 }}>
                  <AlertTriangle size={11} color="var(--red)" style={{ flexShrink:0,marginTop:2 }}/>
                  <p style={{ fontSize:12,color:'var(--text2)',lineHeight:1.5 }}>{m}</p>
                </div>
              ))}
            </div>
          )}

          {/* Tips */}
          {tips.length>0&&(
            <div style={{ background:'var(--accent-dim)',border:'1px solid rgba(212,255,63,.12)',borderRadius:10,padding:'8px 12px',marginBottom:10 }}>
              <p style={{ fontSize:10,fontWeight:700,color:'var(--accent)',textTransform:'uppercase',letterSpacing:1,marginBottom:6 }}>💡 Tips</p>
              {tips.map((t,i)=>(
                <div key={i} style={{ display:'flex',gap:8,marginBottom:i<tips.length-1?6:0 }}>
                  <span style={{ color:'var(--accent)',fontSize:11,flexShrink:0,marginTop:1 }}>→</span>
                  <p style={{ fontSize:12,color:'var(--text2)',lineHeight:1.5 }}>{t}</p>
                </div>
              ))}
            </div>
          )}

          {ex.notes&&<p style={{ fontSize:11,color:'var(--text3)',fontStyle:'italic',marginBottom:10 }}>📝 {ex.notes}</p>}

          <InlineTimer defaultSeconds={ex.rest||90}/>
        </div>
      )}
    </div>
  );
}

// ── Day card — clean header + slide-down exercises ────────────────────────────
export function DayCard({ day, dayIndex }) {
  const [open, setOpen] = useState(dayIndex === 0);

  const DAY_COLORS = {
    Monday:'var(--accent)', Tuesday:'var(--blue)', Wednesday:'var(--accent2)',
    Thursday:'var(--green)', Friday:'var(--accent)', Saturday:'var(--blue)', Sunday:'var(--text3)',
  };
  const TYPE_COLOR = {
    'Push A':'var(--accent)','Push B':'var(--accent)',
    'Pull A':'var(--blue)','Pull B':'var(--blue)',
    'Legs A':'var(--green)','Legs B':'var(--green)',
    'Full Body':'var(--accent2)','Upper Body':'var(--accent)','Lower Body':'var(--green)',
  };
  const accentColor = TYPE_COLOR[day.type] || DAY_COLORS[day.day] || 'var(--accent)';
  const exCount = (day.exercises||[]).length;

  return (
    <div style={{ marginBottom:10, borderRadius:16, overflow:'hidden', border:`1px solid ${open?accentColor:'var(--border)'}`, transition:'border-color .2s' }}>
      {/* ── Day header row ── */}
      <div onClick={()=>setOpen(o=>!o)} style={{ display:'flex',alignItems:'center',gap:14,padding:'14px 16px',background:'var(--bg3)',cursor:'pointer' }}>
        {/* Left accent bar */}
        <div style={{ width:3,height:40,borderRadius:4,background:accentColor,flexShrink:0 }}/>
        {/* Text */}
        <div style={{ flex:1 }}>
          <div style={{ display:'flex',alignItems:'baseline',gap:8 }}>
            <p style={{ fontFamily:'var(--font-display)',fontSize:19,letterSpacing:.5,lineHeight:1 }}>{day.day}</p>
            <span style={{ fontSize:12,color:accentColor,fontWeight:700 }}>{day.type}</span>
          </div>
          <div style={{ display:'flex',gap:12,marginTop:4 }}>
            <span style={{ fontSize:11,color:'var(--text3)',display:'flex',alignItems:'center',gap:3 }}><Clock size={10}/> {day.durationMin} min</span>
            <span style={{ fontSize:11,color:'var(--text3)' }}>{day.focus}</span>
          </div>
        </div>
        {/* Right: count + chevron */}
        <div style={{ display:'flex',flexDirection:'column',alignItems:'flex-end',gap:4,flexShrink:0 }}>
          <span style={{ fontSize:11,fontWeight:700,color:open?accentColor:'var(--text3)',background:open?`${accentColor}22`:'var(--bg4)',padding:'3px 10px',borderRadius:50,transition:'all .2s' }}>
            {exCount} exercises
          </span>
          {open?<ChevronUp size={14} color={accentColor}/>:<ChevronDown size={14} color="var(--text3)"/>}
        </div>
      </div>

      {/* ── Exercise list ── */}
      {open && (
        <div style={{ background:'var(--bg2)',padding:'12px 12px 4px',borderTop:`1px solid ${accentColor}44` }}>
          {exCount===0
            ? <p style={{ fontSize:13,color:'var(--text3)',textAlign:'center',padding:'12px 0' }}>No exercises</p>
            : (day.exercises||[]).map((ex,i)=><ExerciseRow key={ex.name+i} ex={ex} index={i}/>)
          }
        </div>
      )}
    </div>
  );
}

// Keep ExerciseCard export for backward compat
export const ExerciseCard = ExerciseRow;
