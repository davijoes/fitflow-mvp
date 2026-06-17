import { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Btn, Chip, FormInput } from '../components/UI';

const MA_GOALS = ['Boxing Fitness', 'BJJ Conditioning', 'Taekwondo Conditioning'];
const MA_TRAINING = ['Boxing', 'Brazilian Jiu-Jitsu', 'Taekwondo'];

export default function Onboarding() {
  const { updateUser, showToast } = useApp();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: '', age: '', gender: '', height: '', weight: '', targetWeight: '', city: '',
    goals: [], training: [], equipment: [], diet: [], budget: '', groceries: '',
    country: 'Kenya', currency: 'KSh',
  });

  const totalSteps = 6;
  const progress = ((step + 1) / totalSteps) * 100;

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleArr = (k, v) => setForm(f => ({
    ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]
  }));
  const setSingle = (k, v) => setForm(f => ({ ...f, [k]: f[k] === v ? '' : v }));

  const next = () => {
    if (step === 0 && !form.name) { showToast('Please enter your name', 'error'); return; }
    if (step < totalSteps - 1) setStep(s => s + 1);
    else finish();
  };

  const finish = () => {
    updateUser({ ...form, onboarded: true, showOnboarding: false, trialDaysLeft: 6, trialStartDate: new Date().toISOString(), startWeight: parseFloat(form.weight) || null, currentWeight: parseFloat(form.weight) || null });
  };

  const steps = [
    {
      title: 'YOUR DETAILS', sub: 'Let\'s build your profile',
      content: (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <FormInput label="First Name" placeholder="John" value={form.name} onChange={e => set('name', e.target.value)} />
            <FormInput label="Age" type="number" placeholder="25" value={form.age} onChange={e => set('age', e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <FormInput label="Height (cm)" type="number" placeholder="175" value={form.height} onChange={e => set('height', e.target.value)} />
            <FormInput label="Weight (kg)" type="number" placeholder="75" value={form.weight} onChange={e => set('weight', e.target.value)} />
          </div>
          <FormInput label="Target Weight (kg)" type="number" placeholder="70" value={form.targetWeight} onChange={e => set('targetWeight', e.target.value)} />
          <FormInput label="City / Location" placeholder="Nairobi, Westlands..." value={form.city} onChange={e => set('city', e.target.value)} />
          <p style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5, fontWeight: 500 }}>Gender</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Male', 'Female', 'Other'].map(g => <Chip key={g} label={g} selected={form.gender === g} onClick={() => setSingle('gender', g)} />)}
          </div>
        </div>
      )
    },
    {
      title: 'YOUR GOALS', sub: 'What are you training for? Pick all that apply.',
      content: (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {['Weight Loss', 'Muscle Gain', 'Strength', 'Athletic Performance', 'General Health', ...MA_GOALS].map(g => (
            <Chip key={g} label={g} selected={form.goals.includes(g)} color={MA_GOALS.includes(g) ? 'ma' : 'default'} onClick={() => toggleArr('goals', g)} />
          ))}
        </div>
      )
    },
    {
      title: 'TRAINING STYLE', sub: 'Where and how do you train?',
      content: (
        <div>
          <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12 }}>Select all that apply</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {['Gym', 'Home Workouts', 'Hybrid', ...MA_TRAINING].map(t => (
              <Chip key={t} label={t} selected={form.training.includes(t)} color={MA_TRAINING.includes(t) ? 'ma' : 'default'} onClick={() => toggleArr('training', t)} />
            ))}
          </div>
          {(form.training.includes('Boxing') || form.training.includes('Brazilian Jiu-Jitsu') || form.training.includes('Taekwondo')) && (
            <div style={{ marginTop: 20, background: 'var(--accent2-dim)', border: '1px solid rgba(255,92,53,.3)', borderRadius: 14, padding: '12px 14px' }}>
              <p style={{ fontSize: 13, color: 'var(--accent2)', fontWeight: 600 }}>🥊 Martial Arts detected</p>
              <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 4 }}>Your program will include dedicated martial arts sessions with round timers</p>
            </div>
          )}
        </div>
      )
    },
    {
      title: 'EQUIPMENT', sub: 'What do you have access to?',
      content: (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {['Full Commercial Gym', 'Limited Gym', 'Barbell', 'Dumbbells', 'Kettlebells', 'Machines', 'Pull-up Bar', 'Resistance Bands', 'Bodyweight Only'].map(e => (
            <Chip key={e} label={e} selected={form.equipment.includes(e)} onClick={() => toggleArr('equipment', e)} />
          ))}
        </div>
      )
    },
    {
      title: 'NUTRITION', sub: 'Your diet & budget',
      content: (
        <div>
          <p style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5, fontWeight: 500 }}>Dietary preferences</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 20 }}>
            {['Standard', 'Vegetarian', 'Vegan', 'Halal', 'No Pork', 'Dairy Free'].map(d => (
              <Chip key={d} label={d} selected={form.diet.includes(d)} onClick={() => toggleArr('diet', d)} />
            ))}
          </div>
          <FormInput label="Foods you already have at home" placeholder="Rice, Eggs, Oats, Sukuma Wiki..." value={form.groceries} onChange={e => set('groceries', e.target.value)} />
          <p style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5, fontWeight: 500 }}>Monthly food budget</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {['Under KSh 3,000', 'KSh 3–6k', 'KSh 6–10k', 'Unlimited'].map(b => (
              <Chip key={b} label={b} selected={form.budget === b} onClick={() => setSingle('budget', b)} />
            ))}
          </div>
        </div>
      )
    },
    {
      title: "YOU'RE READY", sub: 'Your AI coach is set up',
      content: (
        <div style={{ textAlign: 'center', padding: '8px 0' }}>
          <div style={{ fontSize: 56, marginBottom: 16 }}>🏆</div>
          <p style={{ color: 'var(--text2)', fontSize: 14, lineHeight: 1.8, marginBottom: 20 }}>
            {form.name}, your personalized program is ready. Here's what you get:
          </p>
          {[
            '4-week progressive overload workout plan',
            'Custom meal plan using local Kenyan foods',
            'Smart grocery list with KSh costs',
            'Exercise guides, timers & form cues',
            'Martial arts training programs',
            'Weekly AI adaptation engine',
          ].map(f => (
            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
              <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--green-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Check size={13} color="var(--green)" />
              </div>
              <span style={{ fontSize: 14 }}>{f}</span>
            </div>
          ))}
          <div style={{ marginTop: 20, background: 'var(--accent-dim)', borderRadius: 14, padding: '12px 16px' }}>
            <p style={{ color: 'var(--accent)', fontWeight: 700, fontSize: 15 }}>🎉 25-Day Free Trial Active</p>
            <p style={{ color: 'var(--text2)', fontSize: 12, marginTop: 4 }}>Full premium access · No credit card needed</p>
          </div>
        </div>
      )
    },
  ];

  const s = steps[step];

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{ padding: '16px 20px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => step > 0 ? setStep(s => s - 1) : null} style={{
          width: 36, height: 36, borderRadius: '50%', background: 'var(--bg3)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text)',
        }}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1, height: 4, background: 'var(--bg4)', borderRadius: 2, overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--accent)', borderRadius: 2, transition: 'width .4s ease' }} />
        </div>
        <span style={{ fontSize: 12, color: 'var(--text3)', minWidth: 32 }}>{step + 1}/{totalSteps}</span>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '8px 20px 20px' }}>
        <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Step {step + 1}</p>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 30, letterSpacing: 1, marginBottom: 4 }}>{s.title}</h2>
        <p style={{ color: 'var(--text2)', fontSize: 14, marginBottom: 24 }}>{s.sub}</p>
        {s.content}
      </div>

      {/* Footer */}
      <div style={{ padding: '12px 20px', paddingBottom: 'max(20px, env(safe-area-inset-bottom))', borderTop: '1px solid var(--border)', background: 'var(--bg)' }}>
        <Btn onClick={next}>{step === totalSteps - 1 ? '🚀 Start Training' : 'Continue'}</Btn>
      </div>
    </div>
  );
}
