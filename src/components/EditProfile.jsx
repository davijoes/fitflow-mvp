import { useState } from 'react';
import { X, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FormInput } from './UI';

const MA_GOALS = ['Boxing Fitness', 'BJJ Conditioning', 'Taekwondo Conditioning'];
const MA_TRAINING = ['Boxing', 'Brazilian Jiu-Jitsu', 'Taekwondo'];

export default function EditProfile({ onClose }) {
  const { user, updateUser, showToast } = useApp();
  const [form, setForm] = useState({
    name: user.name || '',
    age: user.age || '',
    gender: user.gender || '',
    height: user.height || '',
    weight: user.weight || '',
    currentWeight: user.currentWeight || '',
    targetWeight: user.targetWeight || '',
    goals: user.goals || [],
    training: user.training || [],
    equipment: user.equipment || [],
    diet: user.diet || [],
    budget: user.budget || '',
    groceries: user.groceries || '',
    country: user.country || 'Kenya',
    currency: user.currency || 'KSh',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleArr = (k, v) => setForm(f => ({
    ...f, [k]: f[k].includes(v) ? f[k].filter(x => x !== v) : [...f[k], v]
  }));
  const setSingle = (k, v) => setForm(f => ({ ...f, [k]: f[k] === v ? '' : v }));

  const save = () => {
    if (!form.name) { showToast('Name is required', 'error'); return; }
    updateUser({
      ...form,
      currentWeight: parseFloat(form.currentWeight) || user.currentWeight,
      country: form.country,
      currency: form.currency,
    });
    showToast('Profile updated! ✅');
    onClose();
  };

  const Chip = ({ label, field, isArr = true, color = 'default' }) => {
    const selected = isArr ? form[field].includes(label) : form[field] === label;
    const colors = {
      default: selected ? { background: 'var(--accent)', color: '#000', border: '1.5px solid var(--accent)' } : { background: 'var(--bg3)', color: 'var(--text2)', border: '1.5px solid var(--border)' },
      ma: selected ? { background: 'var(--accent2)', color: '#fff', border: '1.5px solid var(--accent2)' } : { background: 'var(--bg3)', color: 'var(--accent2)', border: '1.5px solid rgba(255,92,53,.4)' },
    };
    return (
      <div onClick={() => isArr ? toggleArr(field, label) : setSingle(field, label)}
        style={{ ...colors[color], padding: '7px 14px', borderRadius: 50, fontSize: 13, fontWeight: selected ? 600 : 400, cursor: 'pointer', transition: 'all .15s', whiteSpace: 'nowrap' }}>
        {label}
      </div>
    );
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '92dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
        {/* Header */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, letterSpacing: 1 }}>Edit Profile</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={save} style={{ background: 'var(--accent)', color: '#000', border: 'none', padding: '8px 18px', borderRadius: 50, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Check size={14} /> Save
            </button>
            <button onClick={onClose} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 34, height: 34, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ overflowY: 'auto', padding: '16px 20px 40px' }}>

          {/* Personal */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Personal Details</p>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <FormInput label="First Name" value={form.name} onChange={e => set('name', e.target.value)} />
            <FormInput label="Age" type="number" value={form.age} onChange={e => set('age', e.target.value)} />
            <FormInput label="Height (cm)" type="number" value={form.height} onChange={e => set('height', e.target.value)} />
            <FormInput label="Start Weight (kg)" type="number" value={form.weight} onChange={e => set('weight', e.target.value)} />
            <FormInput label="Current Weight (kg)" type="number" value={form.currentWeight} onChange={e => set('currentWeight', e.target.value)} />
            <FormInput label="Target Weight (kg)" type="number" value={form.targetWeight} onChange={e => set('targetWeight', e.target.value)} />
          </div>

          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 4 }}>Gender</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {['Male', 'Female', 'Other'].map(g => <Chip key={g} label={g} field="gender" isArr={false} />)}
          </div>

          {/* Country */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10, marginTop: 4 }}>Your Country</p>
          <select value={form.country} onChange={e => {
            const country = e.target.value;
            const currencies = { 'Kenya':'KSh','Uganda':'UGX','Tanzania':'TZS','Nigeria':'NGN','Ghana':'GHS','Ethiopia':'ETB','Rwanda':'RWF','Zambia':'ZMW','Zimbabwe':'ZWL','Kuwait':'KWD','UAE':'AED','Saudi Arabia':'SAR','USA':'USD','UK':'GBP','India':'INR','Other':'USD' };
            set('country', country);
            set('currency', currencies[country] || 'USD');
          }} style={{ width:'100%', background:'var(--bg3)', border:'1.5px solid var(--border)', color:'var(--text)', padding:'12px 14px', borderRadius:12, fontFamily:'var(--font)', fontSize:15, outline:'none', marginBottom:20 }}>
            {['Kenya','Uganda','Tanzania','Nigeria','Ghana','Ethiopia','Rwanda','Zambia','Zimbabwe','Kuwait','UAE','Saudi Arabia','USA','UK','India','Other'].map(ct => (
              <option key={ct} value={ct} style={{ background:'#1a1a1a' }}>{ct}</option>
            ))}
          </select>

          {/* Goals */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Fitness Goals</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {['Weight Loss', 'Muscle Gain', 'Strength', 'Athletic Performance', 'General Health', ...MA_GOALS].map(g => (
              <Chip key={g} label={g} field="goals" color={MA_GOALS.includes(g) ? 'ma' : 'default'} />
            ))}
          </div>

          {/* Training */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Training Style</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {['Gym', 'Home Workouts', 'Hybrid', ...MA_TRAINING].map(t => (
              <Chip key={t} label={t} field="training" color={MA_TRAINING.includes(t) ? 'ma' : 'default'} />
            ))}
          </div>

          {/* Equipment */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Equipment</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {['Full Commercial Gym', 'Limited Gym', 'Barbell', 'Dumbbells', 'Kettlebells', 'Machines', 'Pull-up Bar', 'Resistance Bands', 'Bodyweight Only'].map(e => (
              <Chip key={e} label={e} field="equipment" />
            ))}
          </div>

          {/* Diet */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Diet Preferences</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {['Standard', 'Vegetarian', 'Vegan', 'Halal', 'No Pork', 'Dairy Free'].map(d => (
              <Chip key={d} label={d} field="diet" />
            ))}
          </div>

          {/* Budget */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Monthly Food Budget</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
            {['Under KSh 3,000', 'KSh 3–6k', 'KSh 6–10k', 'Unlimited'].map(b => (
              <Chip key={b} label={b} field="budget" isArr={false} />
            ))}
          </div>

          {/* Groceries */}
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Foods Usually At Home</p>
          <textarea value={form.groceries} onChange={e => set('groceries', e.target.value)}
            placeholder="Rice, Eggs, Sukuma Wiki, Oats, Bananas..."
            style={{ width: '100%', background: 'var(--bg3)', border: '1.5px solid var(--border)', color: 'var(--text)', padding: '12px 14px', borderRadius: 12, fontFamily: 'var(--font)', fontSize: 14, outline: 'none', resize: 'none', minHeight: 80, marginBottom: 20 }} />

          <button onClick={save} style={{ width: '100%', background: 'var(--accent)', color: '#000', border: 'none', padding: '14px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)' }}>
            Save Changes ✅
          </button>
        </div>
      </div>
    </div>
  );
}
