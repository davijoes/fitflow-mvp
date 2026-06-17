import { useState } from 'react';
import { Flame, ChevronRight, Play, Send, HelpCircle, UserCog, LogOut } from "lucide-react";
import { useApp } from '../context/AppContext';
import { Card, SectionLabel, Badge } from '../components/UI';
import { workoutProgram } from '../data/fitData';
import GymFinderScreen from './GymFinderScreen';
import EditProfile from '../components/EditProfile';

export default function HomeScreen() {
  const { user, setActiveTab, startTimer, setShowTutorial, signOut } = useApp();
  const [gymFinder, setGymFinder] = useState(false);
  const [editProfile, setEditProfile] = useState(false);
  const [aiChat, setAiChat] = useState(false);
  const [chatMsg, setChatMsg] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const today = workoutProgram.W2[0];
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stats = [
    { val: `${user.weeklyWorkouts || 0}/${user.weeklyTarget || 5}`, label: 'Workouts', color: 'var(--accent)' },
    { val: `${user.currentWeight || user.weight || '--'}kg`, label: 'Weight', color: 'var(--blue)' },
    { val: '2,140', label: 'Avg kcal', color: 'var(--green)' },
    { val: '+10kg', label: 'Bench ↑', color: 'var(--accent2)' },
  ];

  const quickActions = [
    { icon: '🏋️', title: 'Full Program', sub: '4-week plan', action: () => setActiveTab('workout') },
    { icon: '🥗', title: 'Meal Plan', sub: "Today's nutrition", action: () => setActiveTab('nutrition') },
    { icon: '📈', title: 'Check-in', sub: 'Log progress', action: () => setActiveTab('progress') },
    { icon: '📍', title: 'Find Gyms', sub: 'Nearby + rates', action: () => setGymFinder(true) },
  ];

  const sendChat = async () => {
    if (!chatMsg.trim()) return;
    const msg = chatMsg.trim();
    setChatMsg('');
    setChatHistory(h => [...h, { role: 'user', text: msg }]);
    setChatLoading(true);
    try {
      const res = await fetch('/api/ai-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'general', user, request: msg }),
      });
      const data = await res.json();
      setChatHistory(h => [...h, { role: 'ai', text: data.response || 'Sorry, could not respond.' }]);
    } catch {
      setChatHistory(h => [...h, { role: 'ai', text: 'Connection error. Please try again.' }]);
    }
    setChatLoading(false);
  };

  const trialBadge = user.isPremium
    ? { label: '👑 Premium Active', sub: `Expires ${new Date(user.premiumExpiry).toLocaleDateString('en-KE', { month: 'short', day: 'numeric', year: 'numeric' })}`, btn: null }
    : user.trialDaysLeft > 0
    ? { label: `🎉 ${user.trialDaysLeft} Trial Days Left`, sub: 'Full premium access included', btn: '$1/mo' }
    : { label: '⚠️ Trial Ended', sub: 'Subscribe to continue', btn: 'Subscribe' };

  return (
    <div style={{ paddingBottom: 'calc(var(--nav-h) + 16px)', overflowY: 'auto', minHeight: '100dvh' }}>
      {/* Header */}
      <div style={{ padding: '20px 20px 4px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <p style={{ fontSize: 13, color: 'var(--text2)' }}>{greeting} 👋</p>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 34, letterSpacing: 1 }}>{(user.name || 'Champion').toUpperCase()}</h1>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* Tutorial button */}
          <button onClick={() => setShowTutorial(true)} style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg3)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text2)' }}>
            <HelpCircle size={18} />
          </button>
          {/* Edit profile button */}
          <button onClick={() => setEditProfile(true)} style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg3)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text2)' }}>
            <UserCog size={18} />
          </button>
          <button onClick={() => { if(window.confirm('Sign out?')) signOut(); }} style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--bg3)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text3)' }}>
            <LogOut size={16} />
          </button>
          {/* Streak */}
          <div style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: 50, padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Flame size={14} color="var(--accent2)" />
            <span style={{ fontSize: 13, fontWeight: 600 }}>{user.streak || 0}</span>
          </div>
        </div>
      </div>

      {/* Trial/Premium Banner */}
      <div style={{ margin: '12px 20px', background: 'linear-gradient(135deg, #1a1a00, #111a00)', border: `1px solid ${user.isPremium ? 'rgba(212,255,63,.3)' : user.trialDaysLeft > 0 ? 'rgba(212,255,63,.15)' : 'rgba(255,85,85,.3)'}`, borderRadius: 18, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ fontSize: 13, fontWeight: 700, color: user.trialDaysLeft === 0 && !user.isPremium ? 'var(--red)' : 'var(--accent)' }}>{trialBadge.label}</p>
          <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{trialBadge.sub}</p>
        </div>
        {trialBadge.btn && (
          <button onClick={() => setActiveTab('premium')} style={{ background: 'var(--accent)', color: '#000', border: 'none', padding: '7px 14px', borderRadius: 50, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', whiteSpace: 'nowrap' }}>
            {trialBadge.btn}
          </button>
        )}
      </div>

      {/* Stats */}
      <SectionLabel>THIS WEEK</SectionLabel>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 20px', marginBottom: 20 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: 'var(--bg3)', borderRadius: 16, padding: '14px 16px', border: '1px solid var(--border)' }}>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 28, color: s.color, letterSpacing: 1 }}>{s.val}</p>
            <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Today's Workout */}
      <SectionLabel>TODAY'S WORKOUT</SectionLabel>
      <div style={{ margin: '0 20px 20px' }}>
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <p style={{ fontWeight: 600, fontSize: 15 }}>{today.type}</p>
              <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{today.focus} · ~55 min</p>
            </div>
            <Badge color="accent">Week 2</Badge>
          </div>
          {today.exercises.slice(0, 3).map(ex => (
            <div key={ex.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
              <div>
                <p style={{ fontSize: 14 }}>{ex.name}</p>
                <p style={{ fontSize: 12, color: 'var(--text2)' }}>{ex.sets}×{ex.reps} @ {ex.weight}kg</p>
              </div>
              {ex.prog && <span style={{ fontSize: 12, color: 'var(--green)', fontWeight: 600 }}>{ex.prog}</span>}
            </div>
          ))}
          <p style={{ fontSize: 12, color: 'var(--text3)', marginTop: 8, marginBottom: 12 }}>+{today.exercises.length - 3} more exercises</p>
          <button onClick={() => startTimer(90, 'REST — SET COMPLETE')} style={{ width: '100%', background: 'var(--accent)', color: '#000', border: 'none', padding: '13px', borderRadius: 50, fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Play size={16} fill="#000" /> Start Workout
          </button>
        </Card>
      </div>

      {/* Quick Actions */}
      <SectionLabel>QUICK ACTIONS</SectionLabel>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 20px', marginBottom: 20 }}>
        {quickActions.map(a => (
          <Card key={a.title} onClick={a.action} style={{ padding: '14px' }}>
            <div style={{ fontSize: 24, marginBottom: 8 }}>{a.icon}</div>
            <p style={{ fontSize: 14, fontWeight: 600 }}>{a.title}</p>
            <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{a.sub}</p>
          </Card>
        ))}
      </div>

      {/* AI Coach Chat */}
      <div style={{ margin: '0 20px 20px', background: 'var(--bg3)', borderRadius: 18, padding: '16px', border: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: aiChat ? 14 : 0, cursor: 'pointer' }} onClick={() => setAiChat(!aiChat)}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: 'var(--accent-dim)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 }}>🤖</div>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 600, fontSize: 14 }}>AI Coach</p>
            <p style={{ fontSize: 12, color: 'var(--text2)', marginTop: 1 }}>Ask anything about your training</p>
          </div>
          <ChevronRight size={16} color="var(--text3)" style={{ transform: aiChat ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }} />
        </div>

        {aiChat && (
          <div>
            {chatHistory.length > 0 && (
              <div style={{ maxHeight: 240, overflowY: 'auto', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {chatHistory.map((m, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start' }}>
                    <div style={{ maxWidth: '82%', background: m.role === 'user' ? 'var(--accent)' : 'var(--bg4)', color: m.role === 'user' ? '#000' : 'var(--text)', padding: '10px 14px', borderRadius: m.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px', fontSize: 13, lineHeight: 1.6 }}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {chatLoading && (
                  <div style={{ display: 'flex', gap: 5, padding: '10px 14px', background: 'var(--bg4)', borderRadius: '16px 16px 16px 4px', width: 'fit-content' }}>
                    {[0,1,2].map(i => <div key={i} style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)', animation: 'bounce .8s infinite', animationDelay: `${i*.2}s` }} />)}
                  </div>
                )}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <input value={chatMsg} onChange={e => setChatMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()}
                placeholder="Ask about exercises, nutrition, recovery..."
                style={{ flex: 1, background: 'var(--bg4)', border: '1.5px solid var(--border)', color: 'var(--text)', padding: '10px 14px', borderRadius: 50, fontFamily: 'var(--font)', fontSize: 13, outline: 'none' }} />
              <button onClick={sendChat} disabled={chatLoading || !chatMsg.trim()} style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--accent)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0, opacity: (!chatMsg.trim() || chatLoading) ? 0.5 : 1 }}>
                <Send size={16} color="#000" />
              </button>
            </div>
            {chatHistory.length === 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                {['Can I replace bench press?', 'Best pre-workout meal?', 'How to fix knee pain?'].map(q => (
                  <button key={q} onClick={() => setChatMsg(q)} style={{ background: 'var(--bg4)', border: '1px solid var(--border)', color: 'var(--text2)', padding: '6px 12px', borderRadius: 50, fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font)' }}>{q}</button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {gymFinder && <GymFinderScreen onClose={() => setGymFinder(false)} />}
      {editProfile && <EditProfile onClose={() => setEditProfile(false)} />}
      <style>{`@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}`}</style>
    </div>
  );
}
