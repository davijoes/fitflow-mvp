import { useState, useEffect, useRef } from 'react';
import { Wand2, Timer, ChevronRight, X, AlertTriangle, Camera, Upload, Loader, RefreshCw, ChevronDown, ChevronUp, Plus, Minus, Play, Pause, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Card, Badge } from '../components/UI';
import { martialArtsPrograms } from '../data/fitData';
import { EXERCISE_LIBRARY } from '../data/exercises';
import { DayCard } from '../components/WorkoutCard';
import PlanConfigurator from '../components/PlanConfigurator';

const MA_PROGRAMS = ['boxing','bjj','taekwondo'];
const MA_LABELS = { boxing:'🥊 Boxing', bjj:'🤼 BJJ', taekwondo:'🦵 Taekwondo' };
const MA_TRAINING_MAP = { boxing:'Boxing', bjj:'Brazilian Jiu-Jitsu', taekwondo:'Taekwondo' };

// Get only the martial arts the user actually selected in onboarding
function getUserMartialArts(user) {
  const training = (user?.training || []).map(t => t.toLowerCase());
  return MA_PROGRAMS.filter(p => {
    if (p === 'boxing') return training.some(t => t.includes('boxing'));
    if (p === 'bjj') return training.some(t => t.includes('bjj') || t.includes('jiu'));
    if (p === 'taekwondo') return training.some(t => t.includes('taekwondo') || t.includes('tae'));
    return false;
  });
}
const WEEK_LABELS = { 0:'Foundation',1:'Progressive',2:'Intensify',3:'Peak' };
const WEEK_EMOJIS = { 0:'🌱',1:'📈',2:'🔥',3:'🏆','deload':'💤','adapted':'🔄' };

// Fallback plan if AI fails
const FALLBACK_PLAN = {
  programName: 'FitFlow Classic Program',
  weeklyStructure: 'Push / Pull / Legs — 3 days/week',
  coachNote: 'A proven Push/Pull/Legs split. Tap any exercise to see full instructions.',
  weeks: [
    { week:1, label:'Foundation 🌱', days:[
      { day:'Monday', type:'Push A', emoji:'💪', focus:'Chest · Shoulders · Triceps', durationMin:55, exercises:[
        { name:'Bench Press', sets:3, reps:'8', weight:'50kg', rest:90, muscles:['Chest','Front Delts','Triceps'], emoji:'🏋️', howTo:['Lie flat, eyes under bar','Grip just wider than shoulders','Lower to chest — 2 seconds down','Press up explosively'], mistakes:['Flaring elbows 90°','Bouncing bar off chest'], tips:['Retract shoulder blades','Drive feet into floor'], notes:'Control the descent' },
        { name:'Overhead Press', sets:3, reps:'10', weight:'32.5kg', rest:90, muscles:['Shoulders','Triceps'], emoji:'💪', howTo:['Bar at chest, brace core','Press straight overhead','Lock out at top','Lower with control'], mistakes:['Excessive lower back arch','Not locking out'], tips:['Squeeze glutes while pressing'], notes:'Strict form' },
        { name:'Lateral Raises', sets:3, reps:'15', weight:'8kg', rest:60, muscles:['Side Delts'], emoji:'🦾', howTo:['Raise arms out to sides','Lead with elbows','Raise to shoulder height','Lower slowly — 3 seconds'], mistakes:['Swinging body','Going above shoulder height'], tips:['Slow negative is the key'], notes:'Light weight, strict' },
        { name:'Tricep Pushdown', sets:3, reps:'15', weight:'20kg', rest:60, muscles:['Triceps'], emoji:'💥', howTo:['Cable at head height','Elbows pinned to sides','Push down to lockout','Control return'], mistakes:['Elbows flaring out'], tips:['Keep upper arms still'], notes:'Isolate the tricep' },
      ]},
      { day:'Wednesday', type:'Pull A', emoji:'🔙', focus:'Back · Biceps · Rear Delts', durationMin:55, exercises:[
        { name:'Barbell Row', sets:3, reps:'8', weight:'55kg', rest:90, muscles:['Lats','Rhomboids','Biceps'], emoji:'🏋️', howTo:['Hinge forward 45°','Pull bar to belly button','Squeeze shoulder blades at top','Lower with control'], mistakes:['Pulling to chest','Using body swing'], tips:['Think elbows to back pockets'], notes:'Full range of motion' },
        { name:'Lat Pulldown', sets:3, reps:'10', weight:'45kg', rest:90, muscles:['Lats','Biceps'], emoji:'⬇️', howTo:['Grip wider than shoulders','Lean back 15°','Pull to upper chest','Full stretch at top'], mistakes:['Pulling behind neck','Shrugging'], tips:['Initiate with shoulder blades down'], notes:'Full stretch at top' },
        { name:'Bicep Curls', sets:3, reps:'12', weight:'12kg', rest:60, muscles:['Biceps'], emoji:'💪', howTo:['Elbows pinned to sides','Curl up and supinate','Squeeze at top','Lower slowly — 3 seconds'], mistakes:['Swinging body','Elbows drifting forward'], tips:['Slow negative builds more muscle'], notes:'3 second eccentric' },
      ]},
      { day:'Friday', type:'Legs A', emoji:'🦵', focus:'Quads · Glutes · Hamstrings', durationMin:65, exercises:[
        { name:'Barbell Squat', sets:3, reps:'8', weight:'70kg', rest:120, muscles:['Quads','Glutes','Core'], emoji:'👑', howTo:['Bar on upper traps','Feet shoulder width, toes out','Big breath, brace core hard','Sit hips back and down','Descend to parallel or below','Drive through heels, squeeze glutes at top'], mistakes:['Knees caving inward','Heels rising','Cutting depth short'], tips:['Film from side to check depth','Knees track over toes'], notes:'Hit parallel depth' },
        { name:'Romanian Deadlift', sets:3, reps:'10', weight:'60kg', rest:90, muscles:['Hamstrings','Glutes'], emoji:'🔥', howTo:['Hold bar at hips','Push hips back — soft knees','Bar drags down legs','Feel hamstring stretch','Drive hips forward to stand'], mistakes:['Rounding lower back','Bending knees too much'], tips:['Think hips to wall behind you'], notes:'Feel the hamstrings' },
        { name:'Leg Press', sets:3, reps:'12', weight:'100kg', rest:90, muscles:['Quads','Glutes'], emoji:'💪', howTo:['Feet shoulder width on platform','Lower until knees near chest','Press through heels','Do not lock out knees'], mistakes:['Lower back rounding off seat','Knees caving in'], tips:['Full range every rep'], notes:'Full range of motion' },
        { name:'Calf Raises', sets:4, reps:'15', weight:'Bodyweight', rest:45, muscles:['Calves'], emoji:'👟', howTo:['Rise onto tiptoes as high as possible','Squeeze and hold 2 seconds at top','Lower heel below step for full stretch','Pause 1 second at bottom'], mistakes:['Bouncing — no pause','Partial range'], tips:['3 second hold at top is the secret'], notes:'Slow and controlled' },
      ]},
    ]},
    { week:2, label:'Progressive 📈', days:[
      { day:'Monday', type:'Push A', emoji:'💪', focus:'Chest · Shoulders · Triceps', durationMin:55, exercises:[
        { name:'Bench Press', sets:3, reps:'8', weight:'52.5kg', rest:90, muscles:['Chest'], emoji:'🏋️', howTo:[], mistakes:[], tips:[], notes:'+2.5kg from Week 1' },
        { name:'Overhead Press', sets:3, reps:'10', weight:'35kg', rest:90, muscles:['Shoulders'], emoji:'💪', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
        { name:'Lateral Raises', sets:3, reps:'15', weight:'9kg', rest:60, muscles:['Side Delts'], emoji:'🦾', howTo:[], mistakes:[], tips:[], notes:'+1kg' },
        { name:'Tricep Pushdown', sets:3, reps:'15', weight:'22.5kg', rest:60, muscles:['Triceps'], emoji:'💥', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
      ]},
      { day:'Wednesday', type:'Pull A', emoji:'🔙', focus:'Back · Biceps', durationMin:55, exercises:[
        { name:'Barbell Row', sets:3, reps:'8', weight:'57.5kg', rest:90, muscles:['Lats'], emoji:'🏋️', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
        { name:'Lat Pulldown', sets:3, reps:'10', weight:'47.5kg', rest:90, muscles:['Lats'], emoji:'⬇️', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
        { name:'Bicep Curls', sets:3, reps:'12', weight:'13kg', rest:60, muscles:['Biceps'], emoji:'💪', howTo:[], mistakes:[], tips:[], notes:'+1kg' },
      ]},
      { day:'Friday', type:'Legs A', emoji:'🦵', focus:'Quads · Glutes · Hamstrings', durationMin:65, exercises:[
        { name:'Barbell Squat', sets:3, reps:'8', weight:'72.5kg', rest:120, muscles:['Quads'], emoji:'👑', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
        { name:'Romanian Deadlift', sets:3, reps:'10', weight:'62.5kg', rest:90, muscles:['Hamstrings'], emoji:'🔥', howTo:[], mistakes:[], tips:[], notes:'+2.5kg' },
        { name:'Leg Press', sets:3, reps:'12', weight:'105kg', rest:90, muscles:['Quads'], emoji:'💪', howTo:[], mistakes:[], tips:[], notes:'+5kg' },
        { name:'Calf Raises', sets:4, reps:'15', weight:'Bodyweight', rest:45, muscles:['Calves'], emoji:'👟', howTo:[], mistakes:[], tips:[], notes:'Same' },
      ]},
    ]},
    { week:3, label:'Intensify 🔥', days:[
      { day:'Monday', type:'Push A', emoji:'💪', focus:'Chest · Shoulders · Triceps', durationMin:60, exercises:[
        { name:'Bench Press', sets:4, reps:'6', weight:'55kg', rest:120, muscles:['Chest'], emoji:'🏋️', howTo:[], mistakes:[], tips:[], notes:'+5kg, extra set' },
        { name:'Overhead Press', sets:4, reps:'8', weight:'37.5kg', rest:120, muscles:['Shoulders'], emoji:'💪', howTo:[], mistakes:[], tips:[], notes:'Extra set' },
        { name:'Incline Dumbbell Press', sets:3, reps:'10', weight:'20kg', rest:90, muscles:['Upper Chest'], emoji:'📈', howTo:['Set bench 30-45°','Press up in slight arc','Lower slowly to chest'], mistakes:['Bench angle too steep'], tips:['30° hits upper chest best'], notes:'New exercise for variety' },
      ]},
      { day:'Wednesday', type:'Pull A', emoji:'🔙', focus:'Back · Biceps', durationMin:60, exercises:[
        { name:'Deadlift', sets:3, reps:'5', weight:'100kg', rest:180, muscles:['Full Posterior Chain'], emoji:'💀', howTo:['Feet hip width, bar over mid-foot','Hinge, grip bar just outside legs','Push floor away — do not pull bar up','Bar drags up shins, lock out at top'], mistakes:['Jerking bar off floor','Rounding lower back'], tips:['"Leg press the earth away"'], notes:'Heavy day' },
        { name:'Lat Pulldown', sets:3, reps:'10', weight:'50kg', rest:90, muscles:['Lats'], emoji:'⬇️', howTo:[], mistakes:[], tips:[], notes:'+5kg' },
        { name:'Face Pulls', sets:3, reps:'15', weight:'15kg', rest:60, muscles:['Rear Delts'], emoji:'🎯', howTo:['Cable at face height','Pull to face, elbows high and wide','External rotate — hands pointing up'], mistakes:['Elbows dropping','Not rotating'], tips:['The rotation is the whole point'], notes:'Shoulder health' },
      ]},
      { day:'Friday', type:'Legs A', emoji:'🦵', focus:'Quads · Glutes · Hamstrings', durationMin:65, exercises:[
        { name:'Barbell Squat', sets:4, reps:'6', weight:'77.5kg', rest:120, muscles:['Quads'], emoji:'👑', howTo:[], mistakes:[], tips:[], notes:'Heavy day, extra set' },
        { name:'Romanian Deadlift', sets:3, reps:'10', weight:'65kg', rest:90, muscles:['Hamstrings'], emoji:'🔥', howTo:[], mistakes:[], tips:[], notes:'+5kg' },
        { name:'Bulgarian Split Squat', sets:3, reps:'10', weight:'15kg', rest:90, muscles:['Quads','Glutes'], emoji:'🦵', howTo:['Rear foot on bench, front foot forward','Lower back knee toward floor','Keep front shin vertical','Drive through front heel to stand'], mistakes:['Front knee caving in','Torso leaning too far forward'], tips:['Start light — this is humbling'], notes:'Single leg power' },
      ]},
    ]},
    { week:4, label:'Peak 🏆', days:[
      { day:'Monday', type:'Push A', emoji:'💪', focus:'Chest · Shoulders — Peak Week', durationMin:60, exercises:[
        { name:'Bench Press', sets:4, reps:'5', weight:'57.5kg', rest:180, muscles:['Chest'], emoji:'🏋️', howTo:[], mistakes:[], tips:[], notes:'Peak week — heaviest weight' },
        { name:'Overhead Press', sets:4, reps:'6', weight:'40kg', rest:120, muscles:['Shoulders'], emoji:'💪', howTo:[], mistakes:[], tips:[], notes:'Peak weight' },
      ]},
      { day:'Wednesday', type:'Pull A', emoji:'🔙', focus:'Back — Peak Week', durationMin:60, exercises:[
        { name:'Deadlift', sets:4, reps:'4', weight:'107.5kg', rest:180, muscles:['Full Posterior Chain'], emoji:'💀', howTo:[], mistakes:[], tips:[], notes:'Peak deadlift' },
        { name:'Barbell Row', sets:3, reps:'8', weight:'62.5kg', rest:90, muscles:['Lats'], emoji:'🏋️', howTo:[], mistakes:[], tips:[], notes:'Heavy row' },
      ]},
      { day:'Friday', type:'Legs A', emoji:'🦵', focus:'Legs — Peak Week', durationMin:65, exercises:[
        { name:'Barbell Squat', sets:4, reps:'4', weight:'80kg', rest:180, muscles:['Quads'], emoji:'👑', howTo:[], mistakes:[], tips:[], notes:'Peak squat' },
        { name:'Romanian Deadlift', sets:3, reps:'8', weight:'67.5kg', rest:90, muscles:['Hamstrings'], emoji:'🔥', howTo:[], mistakes:[], tips:[], notes:'Peak weight' },
      ]},
    ]},
  ],
  deloadWeek: { week:5, label:'Deload 💤', description:'Reduce all weights by 40%. 2 sets per exercise. Focus on form and recovery. This is critical for long-term progress.' },
};

// Adjustable Timer Component
function AdjustableTimer({ onClose }) {
  const PRESETS = [
    { label:'20s', seconds:20 },
    { label:'30s', seconds:30 },
    { label:'45s', seconds:45 },
    { label:'1 min', seconds:60 },
    { label:'90s', seconds:90 },
    { label:'2 min', seconds:120 },
    { label:'3 min', seconds:180 },
  ];
  const [total, setTotal] = useState(90);
  const [seconds, setSeconds] = useState(90);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const intervalRef = useRef(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSeconds(s => {
          if (s <= 1) { clearInterval(intervalRef.current); setRunning(false); setDone(true); return 0; }
          return s - 1;
        });
      }, 1000);
    } else clearInterval(intervalRef.current);
    return () => clearInterval(intervalRef.current);
  }, [running]);

  const setPreset = (s) => { setTotal(s); setSeconds(s); setRunning(false); setDone(false); };
  const adjust = (delta) => { const n = Math.max(5, total + delta); setTotal(n); setSeconds(n); setRunning(false); setDone(false); };
  const reset = () => { setSeconds(total); setRunning(false); setDone(false); };
  const start = () => { setDone(false); setRunning(true); };

  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  const pct = seconds / total;
  const circumference = 2 * Math.PI * 72;

  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.96)', zIndex:600, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:20 }}>
      {/* Preset buttons */}
      <div style={{ display:'flex', gap:6, flexWrap:'wrap', justifyContent:'center', maxWidth:320 }}>
        {PRESETS.map(p => (
          <button key={p.label} onClick={() => setPreset(p.seconds)} style={{ background: total===p.seconds ? 'var(--accent)' : 'var(--bg3)', color: total===p.seconds ? '#000' : 'var(--text2)', border: `1px solid ${total===p.seconds ? 'var(--accent)' : 'var(--border)'}`, padding:'6px 12px', borderRadius:50, fontSize:12, fontWeight: total===p.seconds ? 700 : 400, cursor:'pointer', fontFamily:'var(--font)' }}>
            {p.label}
          </button>
        ))}
      </div>

      {/* Adjust +/- */}
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <button onClick={() => adjust(-5)} style={{ width:40, height:40, borderRadius:'50%', background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Minus size={18} />
        </button>
        <span style={{ fontSize:13, color:'var(--text3)', minWidth:60, textAlign:'center' }}>
          {Math.floor(total/60) > 0 ? `${Math.floor(total/60)}m ${total%60 > 0 ? total%60+'s' : ''}` : `${total}s`}
        </span>
        <button onClick={() => adjust(5)} style={{ width:40, height:40, borderRadius:'50%', background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Plus size={18} />
        </button>
      </div>

      {/* Circular timer */}
      <div style={{ position:'relative', width:180, height:180, display:'flex', alignItems:'center', justifyContent:'center' }}>
        <svg width={180} height={180} style={{ position:'absolute', top:0, left:0, transform:'rotate(-90deg)' }}>
          <circle cx={90} cy={90} r={72} fill="none" stroke="var(--bg4)" strokeWidth={8} />
          <circle cx={90} cy={90} r={72} fill="none" stroke={done ? 'var(--green)' : 'var(--accent)'} strokeWidth={8}
            strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct)}
            style={{ transition:'stroke-dashoffset 0.9s linear, stroke .3s' }} />
        </svg>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontFamily:'var(--font-display)', fontSize:52, color: done ? 'var(--green)' : 'var(--accent)', letterSpacing:2, lineHeight:1 }}>
            {done ? '✓' : `${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}`}
          </div>
          {done && <p style={{ fontSize:12, color:'var(--green)', marginTop:6 }}>Rest complete!</p>}
        </div>
      </div>

      {/* Controls */}
      <div style={{ display:'flex', gap:16, alignItems:'center' }}>
        <button onClick={onClose} style={{ width:52, height:52, borderRadius:'50%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <X size={20} />
        </button>
        <button onClick={running ? () => setRunning(false) : start} style={{ width:72, height:72, borderRadius:'50%', background:'var(--accent)', border:'none', color:'#000', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
          {running ? <Pause size={28} /> : <Play size={28} fill="#000" />}
        </button>
        <button onClick={reset} style={{ width:52, height:52, borderRadius:'50%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}>
          <RotateCcw size={20} />
        </button>
      </div>

      <p style={{ color:'var(--text3)', fontSize:11 }}>Tap +/− to adjust · Presets above</p>
    </div>
  );
}

export default function WorkoutScreen() {
  const { user, updateUser, showToast } = useApp();
  const [view, setView] = useState('strength');
  const [activeWeek, setActiveWeek] = useState(0);
  const [activeMa, setActiveMa] = useState(null); // set dynamically based on user's selection
  const [maPrograms, setMaPrograms] = useState(user.maPrograms || null);
  const [maGenerating, setMaGenerating] = useState(false);
  const [pendingPlan, setPendingPlan] = useState(null); // { type: 'workout'|'meal'|'martial', data, message }
  const [exerciseModal, setExerciseModal] = useState(null);
  const [aiSheet, setAiSheet] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [pendingAdapt, setPendingAdapt] = useState(null);
  const [aiRequest, setAiRequest] = useState('');
  const [injury, setInjury] = useState('');
  const [chatHistory, setChatHistory] = useState(user.workoutChat || []);
  const [chatMsg, setChatMsg] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [workoutPlan, setWorkoutPlan] = useState(user.workoutPlan || null);
  const [generating, setGenerating] = useState(false);
  const [generatingWeek, setGeneratingWeek] = useState(null);
  const [timerVisible, setTimerVisible] = useState(false);
  const [configurator, setConfigurator] = useState(false);
  const [planConfig, setPlanConfig] = useState(user.planConfig || { daysPerWeek:3, splitId:'ppl_3', splitName:'Push / Pull / Legs', splitStructure:'Push · Pull · Legs' });
  const [equipSheet, setEquipSheet] = useState(false);
  const [equipLoading, setEquipLoading] = useState(false);
  const [equipResult, setEquipResult] = useState('');
  const cameraRef = useRef();
  const uploadRef = useRef();

  useEffect(() => {
    if (!workoutPlan && user.onboarded && user.name) generateWorkoutPlan(false);
  }, [user.name]);

  // Set default active MA based on user's selections
  useEffect(() => {
    const userArts = getUserMartialArts(user);
    if (userArts.length > 0 && !activeMa) setActiveMa(userArts[0]);
  }, [user?.training]);

  // Generate martial arts program
  const generateMartialArts = async () => {
    setMaGenerating(true);
    try {
      const res = await fetch('/api/generate-martial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user, conversationHistory: chatHistory }),
      });
      const data = await res.json();
      if (data.noMartialArts) {
        showToast('No martial arts selected in your profile', 'error');
        return;
      }
      if (data.programs) {
        setMaPrograms(data.programs);
        updateUser({ maPrograms: data.programs });
        showToast('Martial arts program updated! 🥋');
      }
    } catch { showToast('Could not generate martial arts program', 'error'); }
    setMaGenerating(false);
  };

  const callAI = async (type, extra = {}) => {
    const res = await fetch('/api/ai-coach', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ type, user, conversationHistory: chatHistory, ...extra }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  };

  const generateOneWeek = async (weekNumber, previousWeek, cfg = null) => {
    setGeneratingWeek(weekNumber);
    try {
      const res = await fetch('/api/generate-week', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ user, weekNumber, previousWeek, injury, request: aiRequest || cfg?.request, splitName: cfg?.splitName, splitStructure: cfg?.splitStructure, trainingDays: cfg?.trainingDays, daysPerWeek: cfg?.daysPerWeek }),
      });
      const data = await res.json();
      if (data.error) return null;
      return data.week;
    } catch { return null; }
    finally { setGeneratingWeek(null); }
  };

  const generateFromConfig = async (config) => {
    setPlanConfig(config);
    updateUser({ planConfig: config });
    setConfigurator(false);
    await generateWorkoutPlan(true, config);
  };

  const generateWorkoutPlan = async (showLoading = true, config = null) => {
    const cfg = config || planConfig;
    setAiSheet(false);

    const programName = user.goals?.includes('Boxing Fitness') ? `${user.name}'s Boxing & Strength Program` :
                        user.goals?.includes('Weight Loss') ? `${user.name}'s Fat Loss Program` :
                        user.goals?.includes('Muscle Gain') ? `${user.name}'s Muscle Building Program` :
                        `${user.name}'s Fitness Program`;
    const weeklyStructure = cfg?.splitStructure ? `${cfg.splitStructure} — ${cfg.daysPerWeek || 3} days/week` : 'Push / Pull / Legs — 3 days/week';
    const coachNote = `Built for ${user.name} — ${user.goals?.join(', ') || 'general fitness'}. Tap any day to expand, tap any exercise for full instructions.`;

    // STEP 1: Show fallback plan immediately so user is never stuck
    const fallbackPlan = {
      programName, weeklyStructure, coachNote,
      weeks: FALLBACK_PLAN.weeks,
      deloadWeek: FALLBACK_PLAN.deloadWeek,
      isAiEnhanced: false,
    };
    setWorkoutPlan(fallbackPlan);
    updateUser({ workoutPlan: fallbackPlan });

    if (showLoading) setGenerating(true);

    // STEP 2: Try AI enhancement in background — silently upgrade week by week
    try {
      const weeks = [];
      let anyAiSuccess = false;
      for (let w = 1; w <= 4; w++) {
        const prev = weeks[w-2] ? weeks[w-2].days : null;
        const week = await generateOneWeek(w, prev, cfg);
        if (week) {
          weeks.push(week);
          anyAiSuccess = true;
        } else {
          weeks.push(FALLBACK_PLAN.weeks[w-1]);
        }
        // Update plan progressively as each week comes in
        const partialPlan = { programName, weeklyStructure, coachNote, weeks: [...weeks, ...FALLBACK_PLAN.weeks.slice(weeks.length)], deloadWeek: FALLBACK_PLAN.deloadWeek, isAiEnhanced: anyAiSuccess };
        setWorkoutPlan(partialPlan);
      }
      const finalPlan = { programName, weeklyStructure, coachNote, weeks, deloadWeek: FALLBACK_PLAN.deloadWeek, isAiEnhanced: anyAiSuccess };
      setWorkoutPlan(finalPlan);
      updateUser({ workoutPlan: finalPlan, workoutGeneratedDate: new Date().toISOString() });
      showToast(anyAiSuccess ? 'AI program ready! 💪' : 'Program ready! (AI busy — using proven plan)');
    } catch {
      showToast('Using proven fallback program 💪');
    }
    setGenerating(false);
  };

  const adaptPlan = async () => {
    setAiLoading(true); setAiResponse(''); setPendingAdapt(null);
    try {
      const data = await callAI('adapt_workout', {
        request: aiRequest, injury,
        currentPlan: workoutPlan?.programName || 'current program',
      });
      // Try to parse adapted week
      const text = data.response || '';
      let adapted = null;
      const start = text.indexOf('{'), end = text.lastIndexOf('}');
      if (start !== -1 && end !== -1) {
        try { adapted = JSON.parse(text.slice(start, end+1)); } catch {}
      }
      if (adapted?.week?.days?.length > 0) {
        setPendingAdapt(adapted);
        setAiResponse(adapted.coachMessage || `Plan adapted: ${(adapted.changes||[]).join(', ')}`);
      } else {
        setAiResponse(text.replace(/```json|```/g,'').trim());
      }
    } catch (e) { setAiResponse(e.message || 'Could not adapt plan.'); }
    setAiLoading(false);
  };

  const implementAdapt = () => {
    if (!pendingAdapt) return;
    const updated = { ...workoutPlan, adaptedWeek: pendingAdapt.week, adaptedChanges: pendingAdapt.changes||[], adaptedCoachMessage: pendingAdapt.coachMessage, injuryTips: pendingAdapt.injuryTips||[] };
    setWorkoutPlan(updated);
    updateUser({ workoutPlan: updated });
    setPendingAdapt(null); setAiSheet(false);
    setActiveWeek('adapted');
    showToast('Plan updated! 🔄');
  };

  const sendChat = async () => {
    if (!chatMsg.trim()) return;
    const msg = chatMsg.trim(); setChatMsg('');
    const newH = [...chatHistory, { role:'user', text:msg }];
    setChatHistory(newH); setChatLoading(true);
    try {
      const data = await callAI('general', { request:msg, conversationHistory:newH });
      const reply = { role:'ai', text: data.response || 'No response.' };
      const updated = [...newH, reply];
      setChatHistory(updated); updateUser({ workoutChat: updated });
      if (data.meta?.offersWorkoutChange || /should i (update|implement|change)/i.test(data.response)) {
        setChatHistory(h => [...h, { role:'system', text:'🔄 Want me to update your workout plan based on this?', action:'adapt' }]);
      }
    } catch { setChatHistory(h => [...h, { role:'ai', text:'Connection error.' }]); }
    setChatLoading(false);
  };

  const scanEquipment = (file) => {
    setEquipLoading(true); setEquipSheet(true);
    const reader = new FileReader();
    reader.onload = async (ev) => {
      try {
        const data = await callAI('equipment_scan', { photoBase64: ev.target.result.split(',')[1], photoMimeType: file.type });
        setEquipResult(data.response || 'Could not analyze.');
      } catch { setEquipResult('Error analyzing.'); }
      setEquipLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const findExData = (name) => {
    const lib = EXERCISE_LIBRARY.find(e => e.name === name);
    return lib || { name, muscles:[], howTo:[], mistakes:[], tips:[] };
  };

  const getDays = () => {
    if (activeWeek === 'adapted') return workoutPlan?.adaptedWeek?.days || [];
    if (activeWeek === 'deload') return [];
    return workoutPlan?.weeks?.[activeWeek]?.days || [];
  };

  const maProgram = martialArtsPrograms[activeMa];
  const drillColor = { technique:'var(--accent)', conditioning:'var(--accent2)', bag:'var(--accent2)', movement:'var(--blue)', flexibility:'var(--green)', sparring:'var(--red)', recovery:'var(--text2)' };

  return (
    <div style={{ paddingBottom:'calc(var(--nav-h) + 16px)', minHeight:'100dvh' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'20px 20px 4px' }}>
        <div>
          <p style={{ fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1 }}>YOUR PROGRAM</p>
          <h1 style={{ fontFamily:'var(--font-display)', fontSize:26, letterSpacing:1, lineHeight:1.1 }}>
            {workoutPlan?.programName || 'Workout Plan'}
          </h1>
          {planConfig?.splitStructure && <p style={{ fontSize:11, color:'var(--text3)', marginTop:3 }}>{planConfig.splitStructure} · {planConfig.daysPerWeek}d/week</p>}
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button onClick={()=>setTimerVisible(true)} style={{ width:38, height:38, borderRadius:'50%', background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--accent)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }} title="Rest Timer">
            <Timer size={17}/>
          </button>
          <button onClick={()=>setEquipSheet(true)} style={{ width:38, height:38, borderRadius:'50%', background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text2)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }} title="Scan Equipment">
            <Camera size={16}/>
          </button>
          <button onClick={()=>setConfigurator(true)} style={{ background:'var(--bg3)', color:'var(--text2)', border:'1px solid var(--border)', padding:'8px 12px', borderRadius:50, fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', gap:5 }} title="Configure days & split">
            📅 {planConfig.daysPerWeek}d
          </button>
          <button onClick={()=>setAiSheet(true)} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'8px 14px', borderRadius:50, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', gap:5 }}>
            <Wand2 size={14}/> AI
          </button>
        </div>
      </div>

      {/* View Toggle */}
      <div style={{ display:'flex', margin:'10px 20px', background:'var(--bg3)', borderRadius:12, padding:3 }}>
        {[{id:'strength',label:'🏋️ Strength'},{id:'martial',label:'🥋 Martial Arts'},{id:'chat',label:'💬 Coach'}].map(v=>(
          <button key={v.id} onClick={()=>setView(v.id)} style={{ flex:1, padding:'8px 4px', borderRadius:9, border:'none', cursor:'pointer', background:view===v.id?'var(--bg5)':'transparent', color:view===v.id?'var(--text)':'var(--text3)', fontSize:11, fontWeight:view===v.id?700:400, fontFamily:'var(--font)' }}>{v.label}</button>
        ))}
      </div>

      <div style={{ overflowY:'auto', padding:'0 20px' }}>

        {/* STRENGTH VIEW */}
        {view==='strength' && (
          <>
            {generating && workoutPlan && (
              <div style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.2)', borderRadius:14, padding:'10px 14px', marginBottom:12, display:'flex', alignItems:'center', gap:10 }}>
                <Loader size={14} color="var(--accent)" style={{ animation:'spin 1s linear infinite', flexShrink:0 }}/>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:12, color:'var(--accent)', fontWeight:600 }}>
                    {generatingWeek ? `🤖 AI enhancing week ${generatingWeek} of 4...` : '🤖 AI personalizing your plan...'}
                  </p>
                  <div style={{ width:'100%', background:'rgba(212,255,63,.15)', borderRadius:4, height:3, marginTop:4, overflow:'hidden' }}>
                    <div style={{ height:'100%', background:'var(--accent)', borderRadius:4, width:`${generatingWeek ? (generatingWeek/4)*100 : 10}%`, transition:'width .5s' }}/>
                  </div>
                </div>
              </div>
            )}
            {workoutPlan ? (
              <>
                {/* Coach note */}
                {workoutPlan.coachNote && (
                  <div style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.2)', borderRadius:14, padding:'10px 14px', marginBottom:12 }}>
                    <p style={{ fontSize:12, color:'var(--accent)', lineHeight:1.7 }}>🤖 {workoutPlan.coachNote}</p>
                  </div>
                )}

                {/* Adapted changes banner */}
                {workoutPlan.adaptedChanges?.length > 0 && (
                  <div style={{ background:'var(--blue-dim)', border:'1px solid rgba(77,166,255,.3)', borderRadius:14, padding:'12px 14px', marginBottom:12 }}>
                    <p style={{ fontSize:12, fontWeight:700, color:'var(--blue)', marginBottom:4 }}>🔄 Plan Adapted</p>
                    {workoutPlan.adaptedCoachMessage && <p style={{ fontSize:12, color:'var(--text2)', marginBottom:6, lineHeight:1.6 }}>{workoutPlan.adaptedCoachMessage}</p>}
                    {workoutPlan.adaptedChanges.map((ch,i)=><p key={i} style={{ fontSize:12, color:'var(--text2)' }}>• {ch}</p>)}
                  </div>
                )}

                {/* Week Tabs */}
                <div style={{ display:'flex', gap:8, overflowX:'auto', marginBottom:14, paddingBottom:4 }}>
                  {(workoutPlan.weeks||[]).map((w,i)=>(
                    <button key={i} onClick={()=>{setActiveWeek(i);}} style={{ background:activeWeek===i?'var(--accent)':'var(--bg3)', color:activeWeek===i?'#000':'var(--text2)', border:activeWeek===i?'none':'1px solid var(--border)', padding:'7px 14px', borderRadius:50, fontSize:12, fontWeight:activeWeek===i?700:400, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap', flexShrink:0 }}>
                      {WEEK_EMOJIS[i]} {w.label || `Week ${w.week||i+1}`}
                    </button>
                  ))}
                  {workoutPlan.adaptedWeek && (
                    <button onClick={()=>setActiveWeek('adapted')} style={{ background:activeWeek==='adapted'?'var(--blue)':'var(--bg3)', color:activeWeek==='adapted'?'#fff':'var(--text2)', border:'1px solid var(--border)', padding:'7px 14px', borderRadius:50, fontSize:12, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap', flexShrink:0 }}>
                      🔄 Adapted
                    </button>
                  )}
                  <button onClick={()=>setActiveWeek('deload')} style={{ background:activeWeek==='deload'?'var(--blue)':'var(--bg3)', color:activeWeek==='deload'?'#000':'var(--text2)', border:'1px solid var(--border)', padding:'7px 14px', borderRadius:50, fontSize:12, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap', flexShrink:0 }}>
                    💤 Deload
                  </button>
                </div>

                {/* Deload week */}
                {activeWeek==='deload' && (
                  <div style={{ background:'var(--blue-dim)', border:'1px solid rgba(77,166,255,.3)', borderRadius:16, padding:'20px', textAlign:'center' }}>
                    <p style={{ fontSize:36, marginBottom:10 }}>💤</p>
                    <p style={{ fontWeight:700, fontSize:16, color:'var(--blue)', marginBottom:8 }}>Deload Week</p>
                    <p style={{ color:'var(--text2)', fontSize:14, lineHeight:1.7 }}>{workoutPlan.deloadWeek?.description || 'Reduce all weights by 40%. 2 sets per exercise. Focus on form and recovery.'}</p>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:8, justifyContent:'center', marginTop:16 }}>
                      {['40% less weight','2 sets only','Focus on form','Extra sleep','Stretch daily'].map(t=>(
                        <span key={t} style={{ background:'var(--blue-dim)', color:'var(--blue)', fontSize:12, fontWeight:600, padding:'5px 12px', borderRadius:50 }}>{t}</span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Day cards — beautiful expandable format */}
                {getDays().map((day, di) => (
                  <DayCard key={day.day + di} day={day} dayIndex={di} />
                ))}

                {getDays().length === 0 && activeWeek !== 'deload' && (
                  <div style={{ textAlign:'center', padding:'24px', background:'var(--bg3)', borderRadius:16 }}>
                    <p style={{ color:'var(--text3)', fontSize:13, marginBottom:12 }}>No exercises for this week</p>
                    <button onClick={()=>generateWorkoutPlan(true)} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'11px 22px', borderRadius:50, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>Regenerate</button>
                  </div>
                )}
              </>
            ) : (
              <div style={{ textAlign:'center', padding:'40px 0' }}>
                <p style={{ fontSize:44, marginBottom:12 }}>🏋️</p>
                <p style={{ fontWeight:700, fontSize:16, marginBottom:6 }}>No Program Yet</p>
                <p style={{ color:'var(--text2)', fontSize:13, marginBottom:20, lineHeight:1.6 }}>Your AI coach will build a personalized 4-week program</p>
                <button onClick={()=>generateWorkoutPlan(true)} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'14px 28px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>Generate My Program</button>
              </div>
            )}
          </>
        )}

        {/* MARTIAL ARTS VIEW */}
        {view==='martial' && (() => {
          const userArts = getUserMartialArts(user);
          if (userArts.length === 0) return (
            <div style={{ textAlign:'center', padding:'40px 0' }}>
              <p style={{ fontSize:44, marginBottom:12 }}>🥋</p>
              <p style={{ fontWeight:700, fontSize:16, marginBottom:8 }}>No Martial Art Selected</p>
              <p style={{ color:'var(--text2)', fontSize:13, lineHeight:1.6, marginBottom:20 }}>You haven't selected Boxing, BJJ, or Taekwondo in your profile. Go to Settings to update your training preferences.</p>
            </div>
          );
          const activeArt = activeMa || userArts[0];
          const programs = maPrograms || {};
          const maProgram = programs[activeArt];
          const maColor = activeArt==='boxing'?'var(--accent2)':activeArt==='bjj'?'var(--blue)':'var(--green)';
          return (
            <>
              {/* Only show tabs for arts the user selected */}
              <div style={{ display:'flex', gap:8, overflowX:'auto', marginBottom:14, paddingBottom:4, justifyContent:'space-between', alignItems:'center' }}>
                <div style={{ display:'flex', gap:8 }}>
                  {userArts.map(p=>(
                    <button key={p} onClick={()=>setActiveMa(p)} style={{ background:activeArt===p?maColor:'var(--bg3)', color:activeArt===p?'#fff':'var(--text2)', border:'1px solid var(--border)', padding:'7px 14px', borderRadius:50, fontSize:13, fontWeight:activeArt===p?700:400, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap' }}>{MA_LABELS[p]}</button>
                  ))}
                </div>
                <button onClick={generateMartialArts} disabled={maGenerating} style={{ background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--accent)', padding:'7px 12px', borderRadius:50, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', gap:5, flexShrink:0 }}>
                  {maGenerating ? <Loader size={12} style={{ animation:'spin 1s linear infinite' }}/> : <RefreshCw size={12}/>} {maGenerating ? 'Generating...' : 'Regenerate'}
                </button>
              </div>

              {/* Coach note */}
              {maProgram?.coachNote && (
                <div style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.2)', borderRadius:12, padding:'10px 14px', marginBottom:12 }}>
                  <p style={{ fontSize:12, color:'var(--accent)', lineHeight:1.6 }}>🤖 {maProgram.coachNote}</p>
                </div>
              )}

              {maProgram ? (
                <>
                  {/* Round timer bar */}
                  <div style={{ background:'var(--bg3)', borderRadius:14, padding:'12px 14px', marginBottom:12, border:'1px solid var(--border)', display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ textAlign:'center' }}><p style={{ fontFamily:'var(--font-display)', fontSize:20, color:maColor }}>{Math.floor(maProgram.roundTimer.work/60)}:{String(maProgram.roundTimer.work%60).padStart(2,'0')}</p><p style={{ fontSize:10, color:'var(--text3)' }}>Work</p></div>
                    <div style={{ textAlign:'center' }}><p style={{ fontFamily:'var(--font-display)', fontSize:20, color:'var(--text2)' }}>{maProgram.roundTimer.rest}s</p><p style={{ fontSize:10, color:'var(--text3)' }}>Rest</p></div>
                    <button onClick={()=>setTimerVisible(true)} style={{ flex:1, background:maColor, color:'#fff', border:'none', borderRadius:50, fontSize:13, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', padding:'10px' }}>⏱ Start Round Timer</button>
                  </div>

                  {/* Sessions */}
                  {(maProgram.sessions||[]).map(session=>(
                    <Card key={session.day} style={{ marginBottom:12 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
                        <div>
                          <p style={{ fontWeight:700, fontSize:15 }}>{session.day}</p>
                          <p style={{ fontSize:12, color:'var(--text2)', marginTop:2 }}>{session.name} · {session.duration} min</p>
                        </div>
                        <span style={{ fontSize:11, background:`${maColor}22`, color:maColor, padding:'3px 10px', borderRadius:50, fontWeight:700 }}>{(session.drills||[]).length} drills</span>
                      </div>
                      {(session.drills||[]).map((drill,di)=>(
                        <div key={di} style={{ padding:'10px 0', borderBottom:di<session.drills.length-1?'1px solid var(--border)':'none' }}>
                          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 }}>
                            <p style={{ fontSize:14, fontWeight:600 }}>{drill.name}</p>
                            <span style={{ fontSize:10, fontWeight:700, padding:'2px 8px', borderRadius:50, background:`${drillColor[drill.type]||'var(--accent)'}22`, color:drillColor[drill.type]||'var(--accent)', textTransform:'uppercase', flexShrink:0, marginLeft:8 }}>{drill.type}</span>
                          </div>
                          <p style={{ fontSize:12, color:'var(--accent)', fontWeight:600, marginBottom:4 }}>{drill.duration}</p>
                          {drill.description && <p style={{ fontSize:12, color:'var(--text2)', lineHeight:1.6, marginBottom:4 }}>{drill.description}</p>}
                          {drill.tips?.length > 0 && (
                            <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                              {drill.tips.map((tip,ti)=>(
                                <p key={ti} style={{ fontSize:11, color:'var(--text3)' }}>→ {tip}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </Card>
                  ))}
                </>
              ) : (
                <div style={{ textAlign:'center', padding:'32px 0' }}>
                  <p style={{ fontSize:36, marginBottom:12 }}>🥋</p>
                  <p style={{ fontWeight:700, fontSize:15, marginBottom:8 }}>No {MA_LABELS[activeArt]} Program Yet</p>
                  <p style={{ color:'var(--text2)', fontSize:13, marginBottom:20 }}>Tap Regenerate to build your personalised program</p>
                  <button onClick={generateMartialArts} disabled={maGenerating} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'12px 28px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)' }}>
                    {maGenerating ? 'Generating...' : '🥋 Generate My Program'}
                  </button>
                </div>
              )}
            </>
          );
        })()}

        {/* COACH CHAT VIEW */}
        {view==='chat' && (
          <div>
            <p style={{ fontSize:12, color:'var(--text2)', marginBottom:12, lineHeight:1.6 }}>Talk to your AI coach. When they offer to update your plan, tap "Yes, Update."</p>
            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:14, minHeight:80 }}>
              {chatHistory.length===0 && (
                <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {['I have a sore shoulder','Focus on legs this week','I missed 3 sessions','Can I replace deadlifts?','I have a boxing match in 3 weeks'].map(q=>(
                    <button key={q} onClick={()=>setChatMsg(q)} style={{ background:'var(--bg3)', border:'1px solid var(--border)', color:'var(--text2)', padding:'7px 12px', borderRadius:50, fontSize:12, cursor:'pointer', fontFamily:'var(--font)' }}>{q}</button>
                  ))}
                </div>
              )}
              {chatHistory.map((m,i)=>(
                m.role==='system' ? (
                  <div key={i} style={{ background:'var(--accent-dim)', border:'1px solid rgba(212,255,63,.25)', borderRadius:14, padding:'12px 14px', display:'flex', justifyContent:'space-between', alignItems:'center', gap:12 }}>
                    <p style={{ fontSize:13, color:'var(--accent)', flex:1 }}>{m.text}</p>
                    <button onClick={()=>{setAiRequest(chatHistory.filter(x=>x.role==='user').slice(-1)[0]?.text||'');setAiSheet(true);}} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'7px 14px', borderRadius:50, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap', flexShrink:0 }}>Yes, Update</button>
                  </div>
                ) : (
                  <div key={i} style={{ display:'flex', justifyContent:m.role==='user'?'flex-end':'flex-start' }}>
                    <div style={{ maxWidth:'84%', background:m.role==='user'?'var(--accent)':'var(--bg3)', color:m.role==='user'?'#000':'var(--text)', padding:'10px 14px', borderRadius:m.role==='user'?'16px 16px 4px 16px':'16px 16px 16px 4px', fontSize:13, lineHeight:1.7, whiteSpace:'pre-wrap' }}>{m.text}</div>
                  </div>
                )
              ))}
              {chatLoading && (
                <div style={{ display:'flex', gap:5, padding:'10px 14px', background:'var(--bg3)', borderRadius:'16px 16px 16px 4px', width:'fit-content' }}>
                  {[0,1,2].map(i=><div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'var(--accent)', animation:'bounce .8s infinite', animationDelay:`${i*.2}s` }}/>)}
                </div>
              )}
            </div>
            <div style={{ display:'flex', gap:8, position:'sticky', bottom:0, background:'var(--bg)', paddingBottom:8 }}>
              {pendingPlan && (
                <div style={{ background:'var(--accent-dim)', border:'1.5px solid var(--accent)', borderRadius:14, padding:'12px 14px', marginBottom:8, display:'flex', justifyContent:'space-between', alignItems:'center', gap:10 }}>
                  <div>
                    <p style={{ fontSize:12, fontWeight:700, color:'var(--accent)', marginBottom:2 }}>
                      {pendingPlan.type==='workout'?'💪 New workout plan detected':pendingPlan.type==='meal'?'🥗 Meal plan suggestion detected':'🥋 Martial arts plan detected'}
                    </p>
                    <p style={{ fontSize:11, color:'var(--text2)' }}>Tap to apply this to your program</p>
                  </div>
                  <div style={{ display:'flex', gap:6, flexShrink:0 }}>
                    <button onClick={applyPendingPlan} style={{ background:'var(--accent)', color:'#000', border:'none', padding:'8px 14px', borderRadius:50, fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', whiteSpace:'nowrap' }}>
                      ✅ Apply Plan
                    </button>
                    <button onClick={()=>setPendingPlan(null)} style={{ background:'var(--bg4)', color:'var(--text3)', border:'none', width:30, height:30, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>✕</button>
                  </div>
                </div>
              )}
              <input value={chatMsg} onChange={e=>setChatMsg(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendChat()} placeholder="Ask your coach anything..." style={{ flex:1, background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:50, fontFamily:'var(--font)', fontSize:13, outline:'none' }}/>
              <button onClick={sendChat} disabled={chatLoading||!chatMsg.trim()} style={{ width:42, height:42, borderRadius:'50%', background:'var(--accent)', border:'none', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', opacity:(!chatMsg.trim()||chatLoading)?0.5:1, flexShrink:0, fontSize:18, color:'#000' }}>↑</button>
            </div>
          </div>
        )}
      </div>

      {/* EXERCISE MODAL */}
      {exerciseModal && (
        <div onClick={e=>{if(e.target===e.currentTarget)setExerciseModal(null)}} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.9)', zIndex:400, display:'flex', alignItems:'flex-end' }}>
          <div style={{ background:'var(--bg2)', borderRadius:'24px 24px 0 0', width:'100%', maxHeight:'90dvh', overflow:'hidden', display:'flex', flexDirection:'column', border:'1px solid var(--border)' }}>
            <div style={{ padding:'16px 20px 12px', display:'flex', justifyContent:'space-between', alignItems:'flex-start', borderBottom:'1px solid var(--border)', flexShrink:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <span style={{ fontSize:32 }}>{exerciseModal.emoji || '🏋️'}</span>
                <div>
                  <h2 style={{ fontFamily:'var(--font-display)', fontSize:24, letterSpacing:1 }}>{exerciseModal.name}</h2>
                  {exerciseModal.category && <p style={{ fontSize:12, color:'var(--text2)', marginTop:1 }}>{exerciseModal.category} · {exerciseModal.equipment}</p>}
                </div>
              </div>
              <button onClick={()=>setExerciseModal(null)} style={{ background:'var(--bg4)', border:'none', color:'var(--text)', width:32, height:32, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={16}/></button>
            </div>
            <div style={{ overflowY:'auto', padding:'16px 20px 32px' }}>
              {/* Sets/Reps from plan */}
              {exerciseModal.sets && (
                <div style={{ display:'flex', gap:10, marginBottom:14, flexWrap:'wrap' }}>
                  {[
                    { label:'Sets × Reps', val:`${exerciseModal.sets} × ${exerciseModal.reps}`, color:'var(--accent)' },
                    exerciseModal.weight && { label:'Weight', val: exerciseModal.weight, color:'var(--blue)' },
                    exerciseModal.rest && { label:'Rest', val:`${exerciseModal.rest}s`, color:'var(--green)' },
                  ].filter(Boolean).map(s=>(
                    <div key={s.label} style={{ background:'var(--bg3)', borderRadius:12, padding:'10px 14px', textAlign:'center', flex:1 }}>
                      <p style={{ fontFamily:'var(--font-display)', fontSize:22, color:s.color, letterSpacing:.5 }}>{s.val}</p>
                      <p style={{ fontSize:10, color:'var(--text3)', marginTop:1 }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              )}
              {/* Muscles */}
              {exerciseModal.muscles?.length > 0 && (
                <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:16 }}>
                  {exerciseModal.muscles.map(m=><span key={m} style={{ background:'var(--accent-dim)', color:'var(--accent)', fontSize:12, fontWeight:600, padding:'4px 10px', borderRadius:50 }}>{m}</span>)}
                </div>
              )}
              {/* How To */}
              {exerciseModal.howTo?.length > 0 && (
                <>
                  <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, marginBottom:10 }}>📋 How To Perform</p>
                  {exerciseModal.howTo.map((s,i)=>(
                    <div key={i} style={{ display:'flex', gap:12, marginBottom:12 }}>
                      <div style={{ width:24, height:24, borderRadius:'50%', background:'var(--accent-dim)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, flexShrink:0, color:'var(--accent)' }}>{i+1}</div>
                      <p style={{ fontSize:14, color:'var(--text2)', lineHeight:1.7, paddingTop:2 }}>{s}</p>
                    </div>
                  ))}
                </>
              )}
              {/* Mistakes */}
              {exerciseModal.mistakes?.length > 0 && (
                <>
                  <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, margin:'18px 0 10px' }}>⚠️ Common Mistakes</p>
                  {exerciseModal.mistakes.map(m=>(
                    <div key={m} style={{ display:'flex', gap:10, alignItems:'flex-start', padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                      <AlertTriangle size={14} color="var(--red)" style={{ flexShrink:0, marginTop:2 }}/>
                      <p style={{ fontSize:13, color:'var(--text2)' }}>{m}</p>
                    </div>
                  ))}
                </>
              )}
              {/* Tips */}
              {exerciseModal.tips?.length > 0 && (
                <>
                  <p style={{ fontSize:12, fontWeight:700, color:'var(--text3)', textTransform:'uppercase', letterSpacing:1, margin:'18px 0 10px' }}>💡 Pro Tips</p>
                  {exerciseModal.tips.map(t=>(
                    <div key={t} style={{ display:'flex', gap:10, padding:'7px 0', borderBottom:'1px solid var(--border)' }}>
                      <span style={{ color:'var(--accent)', fontSize:13, flexShrink:0 }}>→</span>
                      <p style={{ fontSize:13, color:'var(--text2)' }}>{t}</p>
                    </div>
                  ))}
                </>
              )}
              {exerciseModal.notes && <div style={{ marginTop:14, background:'var(--bg4)', borderRadius:10, padding:'8px 12px' }}><p style={{ fontSize:12, color:'var(--text3)' }}>📝 {exerciseModal.notes}</p></div>}
              <button onClick={()=>{setTimerVisible(true);setExerciseModal(null);}} style={{ marginTop:20, width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                <Timer size={16}/> Start Rest Timer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI SHEET */}
      {aiSheet && (
        <div onClick={e=>{if(e.target===e.currentTarget)setAiSheet(false)}} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.88)', zIndex:400, display:'flex', alignItems:'flex-end' }}>
          <div style={{ background:'var(--bg2)', borderRadius:'24px 24px 0 0', width:'100%', maxHeight:'88dvh', overflow:'hidden', display:'flex', flexDirection:'column', border:'1px solid var(--border)' }}>
            <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', flexShrink:0, display:'flex', justifyContent:'space-between' }}>
              <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, letterSpacing:1 }}>AI Workout Engine</h2>
              <button onClick={()=>setAiSheet(false)} style={{ background:'var(--bg4)', border:'none', color:'var(--text)', width:32, height:32, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={16}/></button>
            </div>
            <div style={{ overflowY:'auto', padding:'16px 20px 32px' }}>
              <div style={{ marginBottom:14 }}>
                <p style={{ fontSize:12, color:'var(--text2)', marginBottom:8, textTransform:'uppercase', letterSpacing:.5, fontWeight:500 }}>Any injuries or restrictions?</p>
                <input value={injury} onChange={e=>setInjury(e.target.value)} placeholder="e.g. Sore left shoulder, bad knees..." style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:14, outline:'none' }}/>
              </div>
              <div style={{ marginBottom:16 }}>
                <p style={{ fontSize:12, color:'var(--text2)', marginBottom:8, textTransform:'uppercase', letterSpacing:.5, fontWeight:500 }}>Special request</p>
                <textarea value={aiRequest} onChange={e=>setAiRequest(e.target.value)} placeholder="e.g. Focus more on legs, I have a boxing match in 3 weeks..." style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'11px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:14, outline:'none', resize:'none', minHeight:70 }}/>
              </div>
              {aiResponse && !aiLoading && (
                <div style={{ marginBottom:14 }}>
                  <div style={{ background:'var(--bg3)', borderRadius:14, padding:'14px 16px', fontSize:13, lineHeight:1.8, color:'var(--text)', whiteSpace:'pre-wrap', marginBottom:10 }}>{aiResponse}</div>
                  {pendingAdapt && (
                    <button onClick={implementAdapt} style={{ width:'100%', background:'var(--green)', color:'#000', border:'none', padding:'13px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                      ✅ Implement These Changes to My Plan
                    </button>
                  )}
                </div>
              )}
              {aiLoading ? (
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:12, padding:'16px 0' }}>
                  <Loader size={32} color="var(--accent)" style={{ animation:'spin 1s linear infinite' }}/>
                  <p style={{ color:'var(--text2)', fontSize:14 }}>Adapting your plan...</p>
                </div>
              ) : (
                <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                  <button onClick={()=>generateWorkoutPlan(true)} disabled={generating} style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:generating?'not-allowed':'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8, opacity:generating?0.7:1 }}>
                    <RefreshCw size={16}/> {generating ? 'Building Plan...' : 'Generate New 4-Week Program'}
                  </button>
                  <button onClick={adaptPlan} disabled={aiLoading} style={{ width:'100%', background:'transparent', color:'var(--text)', border:'1.5px solid var(--border)', padding:'13px', borderRadius:50, fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'var(--font)' }}>
                    Adapt This Week Only
                  </button>
                  <p style={{ fontSize:11, color:'var(--text3)', textAlign:'center', lineHeight:1.6 }}>
                    💡 If AI is slow, your plan still loads instantly with a proven program. AI upgrades it in the background.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* EQUIPMENT SCAN */}
      {equipSheet && (
        <div onClick={e=>{if(e.target===e.currentTarget){setEquipSheet(false);setEquipResult('');}}} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.88)', zIndex:400, display:'flex', alignItems:'flex-end' }}>
          <div style={{ background:'var(--bg2)', borderRadius:'24px 24px 0 0', width:'100%', maxHeight:'85dvh', overflow:'hidden', display:'flex', flexDirection:'column', border:'1px solid var(--border)' }}>
            <div style={{ padding:'14px 20px', borderBottom:'1px solid var(--border)', flexShrink:0, display:'flex', justifyContent:'space-between' }}>
              <h2 style={{ fontFamily:'var(--font-display)', fontSize:22, letterSpacing:1 }}>📸 Equipment Scan</h2>
              <button onClick={()=>{setEquipSheet(false);setEquipResult('');}} style={{ background:'var(--bg4)', border:'none', color:'var(--text)', width:32, height:32, borderRadius:'50%', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center' }}><X size={16}/></button>
            </div>
            <div style={{ overflowY:'auto', padding:'16px 20px 32px' }}>
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display:'none' }} onChange={e=>e.target.files[0]&&scanEquipment(e.target.files[0])}/>
              <input ref={uploadRef} type="file" accept="image/*" style={{ display:'none' }} onChange={e=>e.target.files[0]&&scanEquipment(e.target.files[0])}/>
              {!equipResult && !equipLoading && (
                <>
                  <p style={{ color:'var(--text2)', fontSize:14, marginBottom:20, lineHeight:1.7 }}>Take a photo of your gym or home equipment. The AI will identify everything and create a custom workout instantly.</p>
                  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                    <button onClick={()=>cameraRef.current.click()} style={{ width:'100%', background:'var(--accent)', color:'#000', border:'none', padding:'14px', borderRadius:50, fontSize:14, fontWeight:700, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}><Camera size={18}/> Take Photo</button>
                    <button onClick={()=>uploadRef.current.click()} style={{ width:'100%', background:'var(--bg3)', color:'var(--text)', border:'1.5px solid var(--border)', padding:'13px', borderRadius:50, fontSize:14, fontWeight:600, cursor:'pointer', fontFamily:'var(--font)', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}><Upload size={18}/> Upload from Gallery</button>
                  </div>
                </>
              )}
              {equipLoading && <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:14, padding:'30px 0' }}><Loader size={36} color="var(--accent)" style={{ animation:'spin 1s linear infinite' }}/><p style={{ color:'var(--text2)', fontSize:14 }}>Analysing equipment...</p></div>}
              {equipResult && !equipLoading && (
                <>
                  <div style={{ background:'var(--bg3)', borderRadius:14, padding:'14px 16px', fontSize:14, lineHeight:1.85, color:'var(--text)', whiteSpace:'pre-wrap', marginBottom:14 }}>{equipResult}</div>
                  <button onClick={()=>setEquipResult('')} style={{ width:'100%', background:'transparent', color:'var(--text2)', border:'1px solid var(--border)', padding:'12px', borderRadius:50, fontSize:13, cursor:'pointer', fontFamily:'var(--font)' }}>Scan Different Equipment</button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PLAN CONFIGURATOR */}
      {configurator && <PlanConfigurator current={planConfig} onGenerate={generateFromConfig} onClose={()=>setConfigurator(false)} />}

      {/* ADJUSTABLE TIMER */}
      {timerVisible && <AdjustableTimer onClose={()=>setTimerVisible(false)} />}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}
