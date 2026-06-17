import { useState, useRef } from 'react';
import { Camera, Upload, X, Loader, Activity, Target, Zap, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';

const MUSCLE_GROUPS = ['Chest','Back','Shoulders','Arms','Core','Quads','Hamstrings','Glutes','Calves'];

export default function BodyCompositionAnalysis({ onClose }) {
  const { user, showToast } = useApp();
  const [stage, setStage] = useState('intro'); // intro | uploading | analyzing | results
  const [result, setResult] = useState(null);
  const [photoUri, setPhotoUri] = useState(null);
  const cameraRef = useRef();
  const uploadRef = useRef();

  const analyze = async (file) => {
    setStage('uploading');
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const uri = ev.target.result;
      const base64 = uri.split(',')[1];
      setPhotoUri(uri);
      setStage('analyzing');
      try {
        const res = await fetch('/api/ai-coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'body_composition',
            user,
            photoBase64: base64,
            photoMimeType: file.type,
          }),
        });
        const data = await res.json();
        if (data.error) { showToast(data.error, 'error'); setStage('intro'); return; }
        setResult(data.response);
        setStage('results');
      } catch (e) {
        showToast('Analysis failed. Please try again.', 'error');
        setStage('intro');
      }
    };
    reader.readAsDataURL(file);
  };

  const analyzeWithoutPhoto = async () => {
    setStage('analyzing');
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'body_composition', user }),
      });
      const data = await res.json();
      if (data.error) { showToast(data.error, 'error'); setStage('intro'); return; }
      setResult(data.response);
      setStage('results');
    } catch {
      showToast('Analysis failed. Please try again.', 'error');
      setStage('intro');
    }
  };

  // Parse structured sections from AI text response
  const parseSections = (text) => {
    if (!text) return [];
    const sectionPatterns = [
      { key: 'bodyfat', icon: '📊', color: 'var(--blue)', label: 'Body Fat Estimate', regex: /BODY FAT[:\s%]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'bodytype', icon: '🧬', color: 'var(--accent)', label: 'Body Type', regex: /BODY TYPE[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'symmetry', icon: '⚖️', color: 'var(--green)', label: 'Muscle Symmetry', regex: /MUSCLE SYMMETRY[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'weak', icon: '🎯', color: 'var(--accent2)', label: 'Weak Points', regex: /WEAK POINTS[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'exercises', icon: '💪', color: 'var(--accent)', label: 'Targeted Exercises', regex: /TARGETED EXERCISES[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'score', icon: '🏆', color: 'var(--amber)', label: 'Progress Score', regex: /PROGRESS SCORE[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'plan', icon: '📅', color: 'var(--blue)', label: '8-Week Priority Plan', regex: /(?:8.WEEK|PRIORITY PLAN|RECOMPOSITION)[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
      { key: 'calories', icon: '🔢', color: 'var(--green)', label: 'Calorie & Macro Targets', regex: /CALORIE[:\s]+([\s\S]*?)(?=\n[A-Z]{2,}|\n\d+\.|$)/i },
    ];

    const sections = [];
    for (const p of sectionPatterns) {
      const match = text.match(p.regex);
      if (match && match[1]?.trim()) {
        sections.push({ ...p, content: match[1].trim().slice(0, 600) });
      }
    }
    // If no sections matched, return full text as one block
    if (!sections.length) {
      sections.push({ key: 'full', icon: '🤖', color: 'var(--accent)', label: 'Body Composition Analysis', content: text });
    }
    return sections;
  };

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.92)', zIndex: 450, display: 'flex', alignItems: 'flex-end' }}>
      <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '92dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>

        {/* Header */}
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 22, letterSpacing: 1 }}>Body Composition</h2>
            <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>AI-powered physique analysis</p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ overflowY: 'auto', padding: '16px 20px 40px', flex: 1 }}>

          {/* INTRO */}
          {stage === 'intro' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
                {[
                  { icon: <Activity size={18} color="var(--blue)" />, label: 'Body Fat %', sub: 'Estimated range' },
                  { icon: <Target size={18} color="var(--accent2)" />, label: 'Weak Points', sub: 'Muscle gaps' },
                  { icon: <Zap size={18} color="var(--accent)" />, label: 'Target Plan', sub: '8-week priority' },
                  { icon: <TrendingUp size={18} color="var(--green)" />, label: 'Macro Targets', sub: 'Calories & splits' },
                ].map(f => (
                  <div key={f.label} style={{ background: 'var(--bg3)', borderRadius: 14, padding: '12px', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg4)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{f.icon}</div>
                    <div><p style={{ fontSize: 13, fontWeight: 600 }}>{f.label}</p><p style={{ fontSize: 11, color: 'var(--text3)' }}>{f.sub}</p></div>
                  </div>
                ))}
              </div>

              {/* Stats preview */}
              <div style={{ background: 'var(--bg3)', borderRadius: 14, padding: '14px 16px', marginBottom: 20, border: '1px solid var(--border)' }}>
                <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 10 }}>Your Stats</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[
                    { label: 'Weight', val: `${user.currentWeight || user.weight || '?'}kg` },
                    { label: 'Height', val: `${user.height || '?'}cm` },
                    { label: 'BMI', val: user.height && user.currentWeight ? (user.currentWeight / Math.pow(user.height / 100, 2)).toFixed(1) : '?' },
                    { label: 'Age', val: `${user.age || '?'}yo` },
                    { label: 'Goal', val: user.goals?.[0]?.split(' ')[0] || '?' },
                    { label: 'Streak', val: `${user.streak || 0}d` },
                  ].map(s => (
                    <div key={s.label} style={{ textAlign: 'center', background: 'var(--bg4)', borderRadius: 10, padding: '8px 4px' }}>
                      <p style={{ fontFamily: 'var(--font-display)', fontSize: 18, color: 'var(--accent)', letterSpacing: .5 }}>{s.val}</p>
                      <p style={{ fontSize: 10, color: 'var(--text3)' }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 14, lineHeight: 1.6 }}>
                Add a progress photo for visual analysis, or let the AI analyse based on your stats and training data.
              </p>

              <input ref={cameraRef} type="file" accept="image/*" capture="user" style={{ display: 'none' }} onChange={e => e.target.files[0] && analyze(e.target.files[0])} />
              <input ref={uploadRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={e => e.target.files[0] && analyze(e.target.files[0])} />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button onClick={() => cameraRef.current.click()} style={{ width: '100%', background: 'var(--accent)', color: '#000', border: 'none', padding: '14px', borderRadius: 50, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Camera size={18} /> Take Photo for Visual Analysis
                </button>
                <button onClick={() => uploadRef.current.click()} style={{ width: '100%', background: 'var(--bg3)', color: 'var(--text)', border: '1.5px solid var(--border)', padding: '13px', borderRadius: 50, fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                  <Upload size={18} /> Upload from Gallery
                </button>
                <button onClick={analyzeWithoutPhoto} style={{ width: '100%', background: 'transparent', color: 'var(--text2)', border: '1px solid var(--border)', padding: '12px', borderRadius: 50, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font)' }}>
                  Analyse Using My Stats Only
                </button>
              </div>
            </>
          )}

          {/* ANALYZING */}
          {(stage === 'uploading' || stage === 'analyzing') && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', gap: 16 }}>
              {photoUri && <img src={photoUri} alt="Uploading" style={{ width: 120, height: 160, objectFit: 'cover', borderRadius: 14, border: '2px solid var(--accent)', marginBottom: 8 }} />}
              <Loader size={36} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>{stage === 'uploading' ? 'Uploading photo...' : 'Running body composition analysis...'}</p>
              <p style={{ color: 'var(--text3)', fontSize: 12, textAlign: 'center', lineHeight: 1.6 }}>
                {stage === 'analyzing' ? 'Estimating body fat, symmetry, weak points and building your personalized plan...' : ''}
              </p>
              <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                {['Body Fat %','Symmetry','Weak Points','Macro Plan'].map((l, i) => (
                  <div key={l} style={{ fontSize: 10, color: 'var(--accent)', background: 'var(--accent-dim)', padding: '4px 10px', borderRadius: 50, animation: `pulse 1.5s infinite ${i * 0.3}s` }}>{l}</div>
                ))}
              </div>
            </div>
          )}

          {/* RESULTS */}
          {stage === 'results' && result && (
            <>
              {photoUri && (
                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16, background: 'var(--bg3)', borderRadius: 14, padding: '10px 14px', border: '1px solid var(--border)' }}>
                  <img src={photoUri} alt="Analysed" style={{ width: 60, height: 80, objectFit: 'cover', borderRadius: 10, border: '2px solid var(--accent)' }} />
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 14, color: 'var(--accent)' }}>✅ Analysis Complete</p>
                    <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 3 }}>{user.name}'s body composition assessment</p>
                    <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{new Date().toLocaleDateString('en-KE', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
                  </div>
                </div>
              )}

              {parseSections(result).map((section, i) => (
                <div key={section.key} style={{ background: 'var(--bg3)', borderRadius: 16, padding: '14px 16px', marginBottom: 12, border: `1px solid var(--border)`, borderLeft: `3px solid ${section.color}` }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: 18 }}>{section.icon}</span>
                    <p style={{ fontSize: 13, fontWeight: 700, color: section.color }}>{section.label}</p>
                  </div>
                  <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{section.content}</p>
                </div>
              ))}

              <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
                <button onClick={() => { setStage('intro'); setResult(null); setPhotoUri(null); }} style={{ flex: 1, background: 'var(--bg3)', color: 'var(--text2)', border: '1px solid var(--border)', padding: '12px', borderRadius: 50, fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font)' }}>
                  Re-analyse
                </button>
                <button onClick={onClose} style={{ flex: 1, background: 'var(--accent)', color: '#000', border: 'none', padding: '12px', borderRadius: 50, fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)' }}>
                  Done ✓
                </button>
              </div>
            </>
          )}
        </div>
      </div>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 0.4; } 50% { opacity: 1; } }
      `}</style>
    </div>
  );
}
