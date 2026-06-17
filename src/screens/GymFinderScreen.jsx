import { useState } from 'react';
import { MapPin, Star, Clock, Loader, Wand2, Navigation, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Card } from '../components/UI';

const TYPE_COLORS = {
  'KSh 8,000–12,000/mo': '#ff5c35',
  'KSh 7,000–10,000/mo': '#ff5c35',
  'KSh 6,000–10,000/mo': '#ff9500',
  'KSh 6,000–8,000/mo': '#ff9500',
  'KSh 4,000–7,000/mo': 'var(--accent)',
  'KSh 4,000–6,000/mo': 'var(--accent)',
  'KSh 3,000–6,000/mo': 'var(--accent)',
  'KSh 3,000–5,000/mo': 'var(--accent)',
  'KSh 2,500–4,000/mo': 'var(--green)',
  'KSh 2,000–3,500/mo': 'var(--green)',
  'KSh 1,500–3,000/mo': 'var(--green)',
  'KSh 1,200–2,000/mo': 'var(--green)',
  'KSh 1,000–3,000/mo': 'var(--green)',
  'KSh 1,000–2,000/mo': 'var(--green)',
  'KSh 1,000–1,800/mo': 'var(--green)',
  'KSh 800–1,500/mo': 'var(--green)',
};

export default function GymFinderScreen({ onClose }) {
  const { user, updateUser, showToast } = useApp();
  const [gyms, setGyms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [aiTip, setAiTip] = useState('');
  const [tipLoading, setTipLoading] = useState(false);
  const [selectedGym, setSelectedGym] = useState(null);
  const [search, setSearch] = useState('');
  const [source, setSource] = useState('');

  const getLocation = () => {
    setLocating(true);
    if (!navigator.geolocation) { fetchGyms(null, null, 'Nairobi'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        updateUser({ location: { lat, lng } });
        setLocating(false);
        fetchGyms(lat, lng, 'Nairobi');
      },
      () => { setLocating(false); fetchGyms(null, null, 'Nairobi'); },
      { timeout: 8000 }
    );
  };

  const fetchGyms = async (lat, lng, city) => {
    setLoading(true);
    try {
      const res = await fetch('/api/gyms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lat, lng, city }),
      });
      const data = await res.json();
      setGyms(data.gyms || []);
      setSource(data.source || '');
      getAIGymTip(data.gyms);
    } catch {
      showToast('Could not load gyms. Using defaults.', 'error');
    }
    setLoading(false);
  };

  const getAIGymTip = async (gymList) => {
    setTipLoading(true);
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'general', user,
          request: `Based on my goals (${user.goals?.join(', ') || 'general fitness'}) and budget (${user.budget || 'moderate'}), what type of gym should I look for and what 3 things should I prioritise when choosing in Nairobi? Be brief and practical.`,
        }),
      });
      const data = await res.json();
      setAiTip(data.response || '');
    } catch {}
    setTipLoading(false);
  };

  const filtered = gyms.filter(g =>
    !search || g.name.toLowerCase().includes(search.toLowerCase()) || g.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 400, display: 'flex', alignItems: 'flex-end' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ background: 'var(--bg2)', borderRadius: '24px 24px 0 0', width: '100%', maxHeight: '92dvh', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
        {/* Header */}
        <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid var(--border)', flexShrink: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, letterSpacing: 1 }}>Gym Finder</h2>
            <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
              {gyms.length > 0 ? `${gyms.length} gyms found nearby — all sizes` : 'Find all gyms near you'}
            </p>
          </div>
          <button onClick={onClose} style={{ background: 'var(--bg4)', border: 'none', color: 'var(--text)', width: 32, height: 32, borderRadius: '50%', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
        </div>

        {/* Search bar — only shown when gyms loaded */}
        {gyms.length > 0 && (
          <div style={{ padding: '10px 20px', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ position: 'relative' }}>
              <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text3)' }} />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search gym name or area..."
                style={{ width: '100%', background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text)', padding: '9px 12px 9px 36px', borderRadius: 10, fontFamily: 'var(--font)', fontSize: 14, outline: 'none', boxSizing: 'border-box' }} />
            </div>
          </div>
        )}

        <div style={{ overflowY: 'auto', padding: '16px 20px 32px' }}>
          {!gyms.length && !loading ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📍</div>
              <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Find All Gyms Near You</p>
              <p style={{ color: 'var(--text2)', fontSize: 13, marginBottom: 24, lineHeight: 1.6 }}>
                We'll show every gym nearby — from small community gyms to large fitness centres — with membership rates
              </p>
              <button onClick={getLocation} disabled={locating}
                style={{ background: 'var(--accent)', color: '#000', border: 'none', padding: '14px 28px', borderRadius: 50, fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {locating ? <><Loader size={18} style={{ animation: 'spin 1s linear infinite' }} /> Locating...</> : <><Navigation size={18} /> Use My Location</>}
              </button>
              <button onClick={() => fetchGyms(null, null, 'Nairobi')}
                style={{ display: 'block', margin: '12px auto 0', background: 'transparent', color: 'var(--text2)', border: 'none', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font)', textDecoration: 'underline' }}>
                Browse gyms in Nairobi without location
              </button>
            </div>
          ) : loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '40px 0' }}>
              <Loader size={36} color="var(--accent)" style={{ animation: 'spin 1s linear infinite' }} />
              <p style={{ color: 'var(--text2)', fontSize: 14 }}>Finding all gyms near you...</p>
              <p style={{ color: 'var(--text3)', fontSize: 12 }}>Searching up to 5 km radius</p>
            </div>
          ) : (
            <>
              {/* AI Tip */}
              {(aiTip || tipLoading) && (
                <div style={{ background: 'var(--accent-dim)', border: '1px solid rgba(212,255,63,.2)', borderRadius: 14, padding: '12px 16px', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <Wand2 size={14} color="var(--accent)" />
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>AI Gym Advice For You</p>
                  </div>
                  {tipLoading ? <p style={{ fontSize: 13, color: 'var(--text2)' }}>Personalizing advice...</p> : <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{aiTip}</p>}
                </div>
              )}

              <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                {filtered.length} of {gyms.length} Gyms
                {source === 'fallback' && <span style={{ color: 'var(--accent2)', marginLeft: 8 }}>(Demo data — add GOOGLE_PLACES_KEY for live results)</span>}
              </p>

              {filtered.map(gym => (
                <div key={gym.id} onClick={() => setSelectedGym(selectedGym?.id === gym.id ? null : gym)}
                  style={{ background: 'var(--bg3)', borderRadius: 16, padding: '14px 16px', marginBottom: 10, border: selectedGym?.id === gym.id ? '1.5px solid var(--accent)' : '1px solid var(--border)', cursor: 'pointer', transition: 'border-color .15s' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: 700, fontSize: 15 }}>{gym.name}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        <MapPin size={12} color="var(--text3)" />
                        <p style={{ fontSize: 12, color: 'var(--text2)' }}>{gym.address}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 12 }}>
                      {gym.rating && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end', marginBottom: 2 }}>
                          <Star size={12} color="#ffb830" fill="#ffb830" />
                          <span style={{ fontSize: 13, fontWeight: 700, color: '#ffb830' }}>{gym.rating}</span>
                          {gym.totalRatings && <span style={{ fontSize: 11, color: 'var(--text3)' }}>({gym.totalRatings})</span>}
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
                        <Clock size={11} color={gym.open ? 'var(--green)' : 'var(--red)'} />
                        <span style={{ fontSize: 11, color: gym.open ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>{gym.open ? 'Open' : 'Closed'}</span>
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: TYPE_COLORS[gym.estimatedMonthlyKsh] || 'var(--accent)', background: 'var(--bg4)', padding: '4px 10px', borderRadius: 50 }}>
                      {gym.estimatedMonthlyKsh}
                    </span>
                    {gym.distance && <span style={{ fontSize: 12, color: 'var(--text3)' }}>{gym.distance}</span>}
                  </div>

                  {selectedGym?.id === gym.id && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
                      <a href={`https://www.google.com/maps/search/${encodeURIComponent(gym.name + ' ' + gym.address)}`} target="_blank" rel="noopener noreferrer"
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, background: 'var(--accent)', color: '#000', padding: '10px', borderRadius: 50, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>
                        <Navigation size={14} /> Get Directions
                      </a>
                    </div>
                  )}
                </div>
              ))}

              {filtered.length === 0 && (
                <div style={{ textAlign: 'center', padding: '24px 0', color: 'var(--text2)' }}>
                  <p>No gyms found matching "{search}"</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
