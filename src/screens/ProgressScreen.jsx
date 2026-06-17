import { useState, useRef } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Camera, Wand2, X, Upload, Loader, Images, Activity } from 'lucide-react';
import BodyCompositionAnalysis from '../components/BodyCompositionAnalysis';
import { useApp } from '../context/AppContext';
import { Card, Btn } from '../components/UI';

export default function ProgressScreen() {
  const { user, updateUser, addProgressPhoto, addCheckin, showToast } = useApp();
  const [chart, setChart] = useState('weight');
  const [checkin, setCheckin] = useState({ weight: '', energy: '', sleep: '', completion: '' });
  const [photoSheet, setPhotoSheet] = useState(false);
  const [collageSheet, setCollageSheet] = useState(false);
  const [compareSheet, setCompareSheet] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState('');
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [compareIdx, setCompareIdx] = useState({ a: 0, b: 1 });
  const [addPhotoSheet, setAddPhotoSheet] = useState(false);
  const [bodyComp, setBodyComp] = useState(false);
  const cameraRef = useRef();
  const uploadRef = useRef();

  const photos = user.progressPhotos || [];

  // Build real weight chart data from user check-ins
  const buildWeightData = () => {
    const checkins = user.checkins || [];
    if (checkins.length === 0) {
      // Show start weight only if no checkins
      return user.startWeight || user.weight
        ? [{ week: 'Start', weight: parseFloat(user.startWeight || user.weight) }]
        : [];
    }
    const data = [];
    // Add starting point
    if (user.startWeight || user.weight) {
      data.push({ week: 'Start', weight: parseFloat(user.startWeight || user.weight) });
    }
    // Add each checkin
    checkins.slice(-10).forEach((c, i) => {
      if (c.weight) {
        const date = new Date(c.date);
        const label = date.toLocaleDateString('en-KE', { month: 'short', day: 'numeric' });
        data.push({ week: label, weight: parseFloat(c.weight) });
      }
    });
    return data;
  };

  const weightChartData = buildWeightData();
  const weightChange = weightChartData.length >= 2
    ? (weightChartData[weightChartData.length-1].weight - weightChartData[0].weight).toFixed(1)
    : 0;
  const weightTrend = weightChange > 0 ? `+${weightChange}kg gained` : weightChange < 0 ? `${weightChange}kg lost` : 'No change yet';
  const trendColor = user.goals?.includes('Weight Loss')
    ? (weightChange < 0 ? 'var(--green)' : 'var(--accent2)')
    : (weightChange > 0 ? 'var(--green)' : 'var(--text3)');

  const callAI = async (type, extra = {}) => {
    setAiLoading(true); setAiResult('');
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, user, ...extra }),
      });
      const data = await res.json();
      setAiResult(data.response || data.error || 'No response.');
    } catch { setAiResult('Connection error. Please try again.'); }
    setAiLoading(false);
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const uri = ev.target.result;
      const base64 = uri.split(',')[1];
      addProgressPhoto({ base64, mimeType: file.type, uri, note: '' });
      showToast('Photo saved! ✅');
      setAddPhotoSheet(false);
    };
    reader.readAsDataURL(file);
  };

  const handleMultipleFiles = (e) => {
    const files = Array.from(e.target.files);
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const uri = ev.target.result;
        const base64 = uri.split(',')[1];
        addProgressPhoto({ base64, mimeType: file.type, uri, note: '' });
      };
      reader.readAsDataURL(file);
    });
    showToast(`${files.length} photo(s) saved! ✅`);
    setAddPhotoSheet(false);
  };

  const analyzePhoto = (photo) => {
    setSelectedPhoto(photo);
    setPhotoSheet(true);
    callAI('photo_analysis', { photoBase64: photo.base64, photoMimeType: photo.mimeType });
  };

  const comparePhotos = () => {
    if (photos.length < 2) { showToast('Add at least 2 photos to compare', 'error'); return; }
    setCompareSheet(true);
    callAI('compare_photos', {
      photo1Base64: photos[compareIdx.a].base64,
      photo1Date: new Date(photos[compareIdx.a].date).toLocaleDateString(),
      photo2Base64: photos[compareIdx.b].base64,
      photo2Date: new Date(photos[compareIdx.b].date).toLocaleDateString(),
    });
  };

  const submitCheckin = () => {
    if (!checkin.weight) { showToast('Please enter your weight', 'error'); return; }
    addCheckin(checkin);
    updateUser({ currentWeight: parseFloat(checkin.weight) });
    showToast('Check-in saved! AI adapting your plan ✅');
    setCheckin({ weight: '', energy: '', sleep: '', completion: '' });
  };

  const RatingRow = ({ label, field, options }) => (
    <div style={{ marginBottom: 14 }}>
      <p style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5 }}>{label}</p>
      <div style={{ display: 'flex', gap: 8 }}>
        {options.map(opt => (
          <button key={opt} onClick={() => setCheckin(c => ({ ...c, [field]: opt }))} style={{ flex: 1, padding: '9px 4px', borderRadius: 10, border: '1.5px solid', borderColor: checkin[field] === opt ? 'var(--accent)' : 'var(--border)', background: checkin[field] === opt ? 'var(--accent-dim)' : 'var(--bg3)', color: checkin[field] === opt ? 'var(--accent)' : 'var(--text2)', fontSize: 12, fontWeight: checkin[field] === opt ? 700 : 400, cursor: 'pointer', fontFamily: 'var(--font)', transition: 'all .15s' }}>{opt}</button>
        ))}
      </div>
    </div>
  );

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 10, padding: '8px 12px', fontSize: 12 }}>
        <p style={{ color: 'var(--text2)', marginBottom: 4 }}>{label}</p>
        {payload.map(p => <p key={p.dataKey} style={{ color: p.color, fontWeight: 700 }}>{p.name}: {p.value}kg</p>)}
      </div>
    );
  };

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + 16px)', minHeight: '100dvh' }}>
      <div style={{ padding: '20px 20px 4px' }}>
        <p style={{ fontSize: 11, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1 }}>YOUR JOURNEY</p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 32, letterSpacing: 1 }}>Progress</h1>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, padding: '12px 20px 4px' }}>
        {[
          { val: `${((user.startWeight || user.weight || 0) - (user.currentWeight || 0)).toFixed(1)}kg`, label: 'Lost', color: 'var(--green)' },
          { val: `${user.currentWeight || user.weight || '--'}kg`, label: 'Current', color: 'var(--accent)' },
          { val: `${user.targetWeight || '--'}kg`, label: 'Target', color: 'var(--blue)' },
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--bg3)', borderRadius: 16, padding: '12px', border: '1px solid var(--border)', textAlign: 'center' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: s.color }}>{s.val}</p>
            <p style={{ fontSize: 11, color: 'var(--text2)', marginTop: 2 }}>{s.label}</p>
          </div>
        ))}
      </div>

      <div style={{ overflowY: 'auto', padding: '12px 20px' }}>
        {/* Chart Toggle */}
        <div style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 12, padding: 4, marginBottom: 12 }}>
          {[{ id: 'weight', label: '⚖️ Weight' }, { id: 'strength', label: '💪 Strength' }].map(v => (
            <button key={v.id} onClick={() => setChart(v.id)} style={{ flex: 1, padding: '8px', borderRadius: 9, border: 'none', cursor: 'pointer', background: chart === v.id ? 'var(--bg5)' : 'transparent', color: chart === v.id ? 'var(--text)' : 'var(--text3)', fontSize: 13, fontWeight: chart === v.id ? 600 : 400, fontFamily: 'var(--font)' }}>{v.label}</button>
          ))}
        </div>
        <Card style={{ marginBottom: 14 }}>
          <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>{chart === 'weight' ? 'Weight Trend (kg)' : 'Strength Progress (kg)'}</p>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={weightChartData.length > 0 ? weightChartData : [{week:'No data',weight:parseFloat(user.currentWeight||user.weight||70)}]} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="week" tick={{ fill: 'var(--text3)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'var(--text3)', fontSize: 11 }} axisLine={false} tickLine={false} domain={['auto','auto']} />
              <Tooltip content={<CustomTooltip />} />
              {chart === 'weight'
                ? <Line type="monotone" dataKey="weight" name="Weight" stroke="var(--accent)" strokeWidth={2.5} dot={{ fill: 'var(--accent)', r: 4 }} />
                : <>
                    <Line type="monotone" dataKey="bench" name="Bench" stroke="var(--accent)" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="squat" name="Squat" stroke="var(--blue)" strokeWidth={2} dot={{ r: 3 }} />
                    <Line type="monotone" dataKey="deadlift" name="Deadlift" stroke="var(--green)" strokeWidth={2} dot={{ r: 3 }} />
                  </>
              }
            </LineChart>
          </ResponsiveContainer>
          {weightChartData.length <= 1 && (
            <p style={{ fontSize:11, color:'var(--text3)', textAlign:'center', marginTop:8 }}>
              📝 Submit weekly check-ins to build your weight trend chart
            </p>
          )}
        </Card>

        {/* Progress Photos */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <p style={{ fontSize: 13, fontWeight: 700 }}>Progress Photos <span style={{ color: 'var(--text3)', fontWeight: 400 }}>({photos.length})</span></p>
            <div style={{ display: 'flex', gap: 8 }}>
              {photos.length >= 2 && (
                <button onClick={() => setCollageSheet(true)} style={{ background: 'var(--bg4)', color: 'var(--text2)', border: '1px solid var(--border)', padding: '6px 12px', borderRadius: 50, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Images size={13} /> Collage
                </button>
              )}
              {photos.length >= 2 && (
                <button onClick={comparePhotos} style={{ background: 'var(--blue-dim)', color: 'var(--blue)', border: '1px solid rgba(77,166,255,.3)', padding: '6px 12px', borderRadius: 50, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Wand2 size={13} /> AI Compare
                </button>
              )}
              <button onClick={() => setAddPhotoSheet(true)} style={{ background: 'var(--accent)', color: '#000', border: 'none', padding: '6px 12px', borderRadius: 50, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Camera size={13} /> Add
              </button>
            </div>
          </div>

          {/* Hidden file inputs */}
          <input ref={cameraRef} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={handleFile} />
          <input ref={uploadRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handleMultipleFiles} />

          {photos.length === 0 ? (
            <div onClick={() => setAddPhotoSheet(true)} style={{ background: 'var(--bg3)', border: '2px dashed var(--border)', borderRadius: 16, padding: '28px', textAlign: 'center', cursor: 'pointer' }}>
              <Camera size={32} color="var(--text3)" style={{ margin: '0 auto 10px' }} />
              <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--text2)' }}>Add your first progress photo</p>
              <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>AI will analyse your physique and suggest improvements</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {photos.map((p, i) => (
                <div key={p.id} onClick={() => analyzePhoto(p)} style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', aspectRatio: '3/4', cursor: 'pointer', border: '1px solid var(--border)' }}>
                  <img src={p.uri} alt={`Progress ${i + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(transparent,rgba(0,0,0,.85))', padding: '8px 6px 6px' }}>
                    <p style={{ fontSize: 9, color: '#fff', fontWeight: 600 }}>{new Date(p.date).toLocaleDateString('en-KE', { month: 'short', day: 'numeric' })}</p>
                  </div>
                  <div style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(212,255,63,.9)', borderRadius: 50, width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Wand2 size={11} color="#000" />
                  </div>
                </div>
              ))}
              <div onClick={() => setAddPhotoSheet(true)} style={{ borderRadius: 12, border: '2px dashed var(--border)', aspectRatio: '3/4', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', gap: 4 }}>
                <Camera size={20} color="var(--text3)" />
                <p style={{ fontSize: 10, color: 'var(--text3)' }}>Add</p>
              </div>
            </div>
          )}
        </div>

        {/* Body Composition Analysis */}
        <div style={{ background:'linear-gradient(135deg,#0a1a0a,#001a1a)', border:'1px solid rgba(61,220,132,.2)', borderRadius:18, padding:'16px', marginBottom:14, cursor:'pointer' }} onClick={()=>setBodyComp(true)}>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ width:46, height:46, borderRadius:14, background:'rgba(61,220,132,.12)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Activity size={22} color="var(--green)" />
            </div>
            <div style={{ flex:1 }}>
              <p style={{ fontWeight:700, fontSize:15 }}>Body Composition Analysis</p>
              <p style={{ fontSize:12, color:'var(--text2)', marginTop:3 }}>AI estimates body fat %, muscle symmetry, weak groups & target plan</p>
            </div>
            <div style={{ background:'var(--green)', color:'#000', fontSize:11, fontWeight:700, padding:'4px 10px', borderRadius:50 }}>AI</div>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:6, marginTop:14 }}>
            {['Body Fat %','Symmetry','Weak Points','8-Week Plan'].map(l=>(
              <div key={l} style={{ background:'rgba(61,220,132,.08)', borderRadius:8, padding:'6px 4px', textAlign:'center' }}>
                <p style={{ fontSize:10, color:'var(--green)', fontWeight:600 }}>{l}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Check-in */}
        <Card style={{ marginBottom: 14 }}>
          <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 14 }}>Weekly Check-in</p>
          <div style={{ marginBottom: 14 }}>
            <p style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 500, marginBottom: 8, textTransform: 'uppercase', letterSpacing: .5 }}>Current weight (kg)</p>
            <input type="number" value={checkin.weight} onChange={e => setCheckin(c => ({ ...c, weight: e.target.value }))}
              placeholder={String(user.currentWeight || user.weight || 70)}
              style={{ width: '100%', background: 'var(--bg4)', border: '1.5px solid var(--border)', color: 'var(--text)', padding: '11px 14px', borderRadius: 12, fontFamily: 'var(--font)', fontSize: 15, outline: 'none' }} />
          </div>
          <RatingRow label="Energy levels" field="energy" options={['😴 Low', '😊 Good', '⚡ High']} />
          <RatingRow label="Sleep quality" field="sleep" options={['Poor', 'OK', 'Great']} />
          <RatingRow label="Workouts done" field="completion" options={['<50%', '50–80%', '80%+']} />
          <Btn onClick={submitCheckin}>Submit & Adapt Plan 🤖</Btn>
        </Card>
      </div>

      {/* Add Photo Sheet - Camera or Upload choice */}
      {addPhotoSheet && (
        <div onClick={e => { if (e.target === e.currentTarget) setAddPhotoSheet(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.88)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', padding: '24px 20px 48px', border: '1px solid var(--border)' }}>
            <div style={{ width: 40, height: 4, background: 'var(--bg5)', borderRadius: 2, margin: '0 auto 20px' }} />
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1, marginBottom: 6 }}>Add Progress Photo</h3>
            <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 20 }}>Take a new photo or choose from your gallery</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button onClick={() => { setAddPhotoSheet(false); setTimeout(() => cameraRef.current.click(), 100); }}
                style={{ width: '100%', background: 'var(--accent)', color: '#000', border: 'none', padding: '15px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <Camera size={20} /> Take Photo
              </button>
              <button onClick={() => { setAddPhotoSheet(false); setTimeout(() => uploadRef.current.click(), 100); }}
                style={{ width: '100%', background: 'var(--bg3)', color: 'var(--text)', border: '1.5px solid var(--border)', padding: '15px', borderRadius: 50, fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <Upload size={20} /> Upload from Gallery
              </button>
              <button onClick={() => setAddPhotoSheet(false)} style={{ width: '100%', background: 'transparent', color: 'var(--text3)', border: 'none', padding: '12px', fontSize: 14, cursor: 'pointer', fontFamily: 'var(--font)' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Collage Sheet */}
      {collageSheet && (
        <div onClick={e => { if (e.target === e.currentTarget) setCollageSheet(false); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '88dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
            <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1 }}>Progress Journey</h2>
              <button onClick={() => setCollageSheet(false)} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>
            <div style={{ overflowY: 'auto', padding: '16px 20px 32px' }}>
              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 16 }}>Your transformation timeline — {photos.length} photos</p>
              {/* Timeline collage */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {photos.map((p, i) => (
                  <div key={p.id} style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                    {/* Timeline line */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                      <div style={{ width: 12, height: 12, borderRadius: '50%', background: i === 0 ? 'var(--blue)' : i === photos.length - 1 ? 'var(--accent)' : 'var(--text3)', border: '2px solid var(--bg2)' }} />
                      {i < photos.length - 1 && <div style={{ width: 2, height: 80, background: 'var(--border)', marginTop: 4 }} />}
                    </div>
                    {/* Photo + info */}
                    <div style={{ flex: 1, display: 'flex', gap: 12 }}>
                      <img src={p.uri} alt="" style={{ width: 90, height: 120, objectFit: 'cover', borderRadius: 12, border: '1px solid var(--border)', flexShrink: 0 }} />
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: i === 0 ? 'var(--blue)' : i === photos.length - 1 ? 'var(--accent)' : 'var(--text2)' }}>
                          {i === 0 ? '🏁 Start' : i === photos.length - 1 ? '⭐ Latest' : `Week ${i + 1}`}
                        </p>
                        <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 4 }}>{new Date(p.date).toLocaleDateString('en-KE', { weekday: 'short', month: 'long', day: 'numeric' })}</p>
                        {p.note && <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 6, lineHeight: 1.5, fontStyle: 'italic' }}>{p.note}</p>}
                        <button onClick={() => { setCollageSheet(false); analyzePhoto(p); }} style={{ marginTop: 10, background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(212,255,63,.2)', padding: '5px 12px', borderRadius: 50, fontSize: 11, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Wand2 size={11} /> AI Analyse
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* First vs Latest comparison */}
              {photos.length >= 2 && (
                <div style={{ marginTop: 24 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>First vs Latest</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[0, photos.length - 1].map((idx, pos) => (
                      <div key={idx}>
                        <p style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center', marginBottom: 5 }}>{pos === 0 ? '🏁 START' : '⭐ NOW'}</p>
                        <img src={photos[idx].uri} alt="" style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 14, border: `2px solid ${pos === 0 ? 'var(--blue)' : 'var(--accent)'}` }} />
                        <p style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center', marginTop: 4 }}>{new Date(photos[idx].date).toLocaleDateString()}</p>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => { setCollageSheet(false); comparePhotos(); }} style={{ marginTop: 14, width: '100%', background: 'var(--accent)', color: '#000', border: 'none', padding: '13px', borderRadius: 50, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                    <Wand2 size={16} /> AI Compare My Progress
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Photo Analysis Sheet */}
      {photoSheet && (
        <div onClick={e => { if (e.target === e.currentTarget) { setPhotoSheet(false); setAiResult(''); } }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '85dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1 }}>AI Photo Analysis</h2>
              <button onClick={() => { setPhotoSheet(false); setAiResult(''); }} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>
            <div style={{ overflowY: 'auto', padding: '16px 20px 32px' }}>
              {selectedPhoto && <img src={selectedPhoto.uri} alt="Progress" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 14, marginBottom: 16 }} />}
              {aiLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '20px 0' }}>
                  <Loader size={32} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
                  <p style={{ color: 'var(--text2)', fontSize: 14 }}>Analysing your physique and progress...</p>
                </div>
              ) : aiResult ? (
                <div style={{ background: 'var(--bg3)', borderRadius: 14, padding: '14px 16px', fontSize: 14, lineHeight: 1.8, color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{aiResult}</div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* Compare Sheet */}
      {compareSheet && (
        <div onClick={e => { if (e.target === e.currentTarget) { setCompareSheet(false); setAiResult(''); } }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}>
          <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '88dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1 }}>Progress Comparison</h2>
              <button onClick={() => { setCompareSheet(false); setAiResult(''); }} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><X size={16} /></button>
            </div>
            <div style={{ overflowY: 'auto', padding: '16px 20px 32px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                {[compareIdx.a, compareIdx.b].map((idx, pos) => (
                  <div key={pos}>
                    <p style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 5, textAlign: 'center' }}>{pos === 0 ? 'BEFORE' : 'AFTER'}</p>
                    <img src={photos[idx]?.uri} alt="" style={{ width: '100%', aspectRatio: '3/4', objectFit: 'cover', borderRadius: 12, border: `2px solid ${pos === 0 ? 'var(--blue)' : 'var(--green)'}` }} />
                    <p style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center', marginTop: 4 }}>{new Date(photos[idx]?.date).toLocaleDateString()}</p>
                  </div>
                ))}
              </div>
              {aiLoading ? (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: '20px 0' }}>
                  <Loader size={32} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
                  <p style={{ color: 'var(--text2)', fontSize: 14 }}>Comparing your progress...</p>
                </div>
              ) : aiResult ? (
                <div style={{ background: 'var(--bg3)', borderRadius: 14, padding: '14px 16px', fontSize: 14, lineHeight: 1.8, color: 'var(--text)', whiteSpace: 'pre-wrap' }}>{aiResult}</div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {bodyComp && <BodyCompositionAnalysis onClose={()=>setBodyComp(false)} />}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
