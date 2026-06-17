import { useState } from 'react';
import { X, RefreshCw, Check } from 'lucide-react';

const SPLIT_OPTIONS = {
  2: [
    { id:'full_2', name:'Full Body 2x', structure:'Full Body · Full Body', days:['Monday','Thursday'], desc:'Best for beginners. Hit everything twice a week.' },
    { id:'upper_lower_2', name:'Upper / Lower 2x', structure:'Upper Body · Lower Body', days:['Tuesday','Friday'], desc:'Good balance of frequency and recovery.' },
  ],
  3: [
    { id:'ppl_3', name:'Push / Pull / Legs', structure:'Push · Pull · Legs', days:['Monday','Wednesday','Friday'], desc:'The most popular split. Proven for muscle gain.' },
    { id:'full_3', name:'Full Body 3x', structure:'Full Body · Full Body · Full Body', days:['Monday','Wednesday','Friday'], desc:'High frequency. Great for strength and beginners.' },
    { id:'upper_lower_abs', name:'Upper / Lower / Core', structure:'Upper · Lower · Core & Cardio', days:['Monday','Wednesday','Friday'], desc:'Balanced with dedicated core work.' },
  ],
  4: [
    { id:'ppl_ul', name:'PPL + Upper', structure:'Push · Pull · Legs · Upper', days:['Monday','Tuesday','Thursday','Friday'], desc:'High volume. Serious muscle building.' },
    { id:'upper_lower_4', name:'Upper / Lower 4x', structure:'Upper · Lower · Upper · Lower', days:['Monday','Tuesday','Thursday','Friday'], desc:'High frequency split for intermediate lifters.' },
    { id:'bro_split', name:'Chest · Back · Legs · Shoulders', structure:'Chest/Tri · Back/Bi · Legs · Shoulders', days:['Monday','Tuesday','Thursday','Friday'], desc:'Classic bodybuilder split.' },
  ],
  5: [
    { id:'ppl_5', name:'PPL + Upper + Lower', structure:'Push · Pull · Legs · Upper · Lower', days:['Mon','Tue','Wed','Fri','Sat'], desc:'High frequency for advanced lifters.' },
    { id:'bro_5', name:'Classic Bro Split 5x', structure:'Chest · Back · Legs · Shoulders · Arms', days:['Mon','Tue','Wed','Thu','Fri'], desc:'One muscle group per day. Classic bodybuilder approach.' },
  ],
  6: [
    { id:'ppl_6', name:'PPL × 2', structure:'Push · Pull · Legs · Push · Pull · Legs', days:['Mon','Tue','Wed','Thu','Fri','Sat'], desc:'Maximum volume. Advanced only.' },
  ],
};

export default function PlanConfigurator({ onGenerate, onClose, current }) {
  const [days, setDays] = useState(current?.daysPerWeek || 3);
  const [split, setSplit] = useState(current?.splitId || 'ppl_3');
  const [injury, setInjury] = useState('');
  const [request, setRequest] = useState('');

  const splits = SPLIT_OPTIONS[days] || SPLIT_OPTIONS[3];
  const selectedSplit = splits.find(s => s.id === split) || splits[0];

  const handleDays = (n) => {
    setDays(n);
    setSplit(SPLIT_OPTIONS[n]?.[0]?.id || split);
  };

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.9)', zIndex:500, display:'flex', alignItems:'flex-end' }}>
      <div style={{ background:'var(--bg2)', borderRadius:'24px 24px 0 0', width:'100%', maxHeight:'92dvh', overflow:'hidden', display:'flex', flexDirection:'column', border:'1px solid var(--border)' }}>
        {/* Header */}
        <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', flexShrink:0, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div>
            <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, letterSpacing:1 }}>Configure Program</h2>
            <p style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>Choose your days and split</p>
          </div>
          <button onClick={onClose} style={{ background:'var(--bg4)', border:'none', color:'var(--text)', width:32, height:32, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={16}/></button>
        </div>

        <div style={{ overflowY:'auto', padding:'16px 20px 32px' }}>

          {/* Days per week selector */}
          <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:12 }}>Days Per Week</p>
          <div style={{ display:'flex', gap:8, marginBottom:20 }}>
            {[2,3,4,5,6].map(n => (
              <button key={n} onClick={() => handleDays(n)} style={{
                flex:1, padding:'12px 4px', borderRadius:12, border:`1.5px solid ${days===n?'var(--accent)':'var(--border)'}`,
                background: days===n ? 'var(--accent-dim)' : 'var(--bg3)',
                color: days===n ? 'var(--accent)' : 'var(--text2)',
                cursor:'pointer', fontFamily:'var(--font)', transition:'all .15s',
              }}>
                <p style={{ fontFamily:'var(--font-display)', fontSize:24, lineHeight:1 }}>{n}</p>
                <p style={{ fontSize:10, marginTop:2 }}>{n===2?'Beginner':n===3?'Standard':n===4?'Serious':n===5?'Advanced':'Elite'}</p>
              </button>
            ))}
          </div>

          {/* Split selector */}
          <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:12 }}>Training Split</p>
          <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:20 }}>
            {splits.map(s => (
              <div key={s.id} onClick={() => setSplit(s.id)} style={{
                background: split===s.id ? 'var(--accent-dim)' : 'var(--bg3)',
                border:`1.5px solid ${split===s.id ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius:14, padding:'14px 16px', cursor:'pointer', transition:'all .15s',
                display:'flex', gap:12, alignItems:'flex-start',
              }}>
                <div style={{ width:22, height:22, borderRadius:'50%', border:`2px solid ${split===s.id ? 'var(--accent)' : 'var(--border)'}`, background: split===s.id ? 'var(--accent)' : 'transparent', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
                  {split===s.id && <Check size={12} color="#000"/>}
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontWeight:700, fontSize:14, color: split===s.id ? 'var(--accent)' : 'var(--text)' }}>{s.name}</p>
                  <p style={{ fontSize:12, color:'var(--text3)', marginTop:2 }}>{s.structure}</p>
                  <p style={{ fontSize:12, color:'var(--text2)', marginTop:4, lineHeight:1.5 }}>{s.desc}</p>
                  <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginTop:6 }}>
                    {s.days.map(d => <span key={d} style={{ fontSize:10, background:'var(--bg4)', color:'var(--text3)', padding:'2px 8px', borderRadius:50 }}>{d}</span>)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Optional injury/request */}
          <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>Injuries or Restrictions (optional)</p>
          <input value={injury} onChange={e=>setInjury(e.target.value)} placeholder="e.g. Bad knees, shoulder pain..." style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:14, outline:'none', marginBottom:14 }}/>

          <p style={{ fontSize:11, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>Special Request (optional)</p>
          <textarea value={request} onChange={e=>setRequest(e.target.value)} placeholder="e.g. Focus on chest and shoulders, I also do boxing..." style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:14, outline:'none', resize:'none', minHeight:60, marginBottom:20 }}/>

          <button onClick={() => onGenerate({ daysPerWeek:days, splitId:selectedSplit.id, splitName:selectedSplit.name, splitStructure:selectedSplit.structure, trainingDays:selectedSplit.days, injury, request })} style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'15px', borderRadius:50, fontSize:15, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
            <RefreshCw size={18}/> Generate This Program
          </button>
        </div>
      </div>
    </div>
  );
}
