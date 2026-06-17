import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext(null);

const defaultUser = {
  name:'', age:'', gender:'', height:'', weight:'', targetWeight:'',
  goals:[], training:[], equipment:[], diet:[], budget:'',
  groceries:'', weeklyGroceries:'', onboarded:false, showOnboarding:false,
  authenticated:false, email:'',
  trialDaysLeft:6, trialStartDate:null, isPremium:false, premiumPlan:null, premiumExpiry:null,
  streak:0, weeklyWorkouts:0, weeklyTarget:5,
  currentWeight:null, startWeight:null,
  progressPhotos:[], checkins:[],
  tutorialSeen:false, location:null,
  workoutPlan:null, currentMealPlan:null, groceryList:{ have:[], need:[] },
  supplements:null, workoutChat:[], nutritionChat:[],
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const s = localStorage.getItem('ff_user');
      return s ? JSON.parse(s) : defaultUser;
    } catch { return defaultUser; }
  });
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('home');
  const [timerState, setTimerState] = useState({ visible:false, seconds:90, total:90, running:false, label:'REST' });
  const [showTutorial, setShowTutorial] = useState(false);
  const [showPaywall, setShowPaywall] = useState(false);

  // Save user data — also save per-email for multi-account support
  useEffect(() => {
    localStorage.setItem('ff_user', JSON.stringify(user));
    if (user.email) localStorage.setItem(`ff_user_${user.email}`, JSON.stringify(user));
  }, [user]);

  // Trial/premium expiry check
  useEffect(() => {
    const check = () => {
      setUser(u => {
        if (!u.onboarded) return u;
        const now = new Date();
        if (u.isPremium && u.premiumExpiry && new Date(u.premiumExpiry) < now) {
          setShowPaywall(true);
          return { ...u, isPremium:false, premiumPlan:null };
        }
        if (!u.isPremium && u.trialStartDate) {
          const daysPassed = Math.floor((now - new Date(u.trialStartDate)) / 86400000);
          const daysLeft = Math.max(0, 6 - daysPassed);
          if (daysLeft === 0 && u.trialDaysLeft > 0) setShowPaywall(true);
          return { ...u, trialDaysLeft: daysLeft };
        }
        return u;
      });
    };
    check();
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, []);

  // Tutorial after onboarding
  useEffect(() => {
    if (user.onboarded && !user.tutorialSeen) setTimeout(() => setShowTutorial(true), 800);
  }, [user.onboarded]);

  // Timer countdown
  useEffect(() => {
    if (!timerState.visible || !timerState.running) return;
    const id = setInterval(() => {
      setTimerState(prev => {
        if (prev.seconds <= 1) { clearInterval(id); showToast('Rest complete! 💪'); return { ...prev, seconds:0, running:false }; }
        return { ...prev, seconds: prev.seconds - 1 };
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerState.visible, timerState.running]);

  const updateUser = (patch) => setUser(u => ({ ...u, ...patch }));
  const showToast = (msg, type='success') => { setToast({ msg, type }); setTimeout(() => setToast(null), 3500); };
  const startTimer = (s=90, label='REST') => setTimerState({ visible:true, seconds:s, total:s, running:true, label });
  const toggleTimer = () => setTimerState(p => ({ ...p, running:!p.running }));
  const resetTimer = () => setTimerState(p => ({ ...p, seconds:p.total, running:true }));
  const closeTimer = () => setTimerState(p => ({ ...p, visible:false }));
  const addProgressPhoto = (photo) => setUser(u => ({ ...u, progressPhotos:[...(u.progressPhotos||[]), { id:Date.now(), date:new Date().toISOString(), ...photo }] }));
  const addCheckin = (c) => setUser(u => ({ ...u, checkins:[...(u.checkins||[]), { id:Date.now(), date:new Date().toISOString(), ...c }] }));
  const activatePremium = (plan) => {
    const expiry = new Date();
    if (plan==='monthly') expiry.setMonth(expiry.getMonth()+1);
    else expiry.setFullYear(expiry.getFullYear()+1);
    updateUser({ isPremium:true, premiumPlan:plan, premiumExpiry:expiry.toISOString(), trialDaysLeft:0 });
    setShowPaywall(false);
    showToast('🎉 Premium activated!');
  };
  const isBlocked = () => !user.isPremium && user.trialDaysLeft <= 0 && user.onboarded;
  const signOut = () => {
    localStorage.removeItem('ff_user');
    setUser(defaultUser);
    setActiveTab('home');
  };

  return (
    <AppContext.Provider value={{
      user, updateUser, toast, showToast,
      activeTab, setActiveTab,
      timerState, startTimer, toggleTimer, resetTimer, closeTimer,
      addProgressPhoto, addCheckin, activatePremium,
      showTutorial, setShowTutorial,
      showPaywall, setShowPaywall,
      isBlocked, signOut,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
