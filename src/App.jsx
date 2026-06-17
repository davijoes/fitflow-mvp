import { useApp } from './context/AppContext';
import AuthScreen from './screens/AuthScreen';
import SplashScreen from './screens/SplashScreen';
import Onboarding from './screens/Onboarding';
import HomeScreen from './screens/HomeScreen';
import WorkoutScreen from './screens/WorkoutScreen';
import NutritionScreen from './screens/NutritionScreen';
import ProgressScreen from './screens/ProgressScreen';
import PremiumScreen from './screens/PremiumScreen';
import BottomNav from './components/BottomNav';
import { Toast, TimerOverlay } from './components/UI';
import TutorialOverlay from './components/TutorialOverlay';
import Paywall from './components/Paywall';

function MainApp() {
  const { activeTab, showTutorial, showPaywall, isBlocked } = useApp();
  if (showPaywall || isBlocked()) return <Paywall />;
  return (
    <div style={{ maxWidth:480, margin:'0 auto', minHeight:'100dvh', position:'relative' }}>
      {activeTab==='home'      && <HomeScreen />}
      {activeTab==='workout'   && <WorkoutScreen />}
      {activeTab==='nutrition' && <NutritionScreen />}
      {activeTab==='progress'  && <ProgressScreen />}
      {activeTab==='premium'   && <PremiumScreen />}
      <BottomNav />
      {showTutorial && <TutorialOverlay />}
    </div>
  );
}

export default function App() {
  const { user } = useApp();
  // Auth flow: not authenticated → splash → auth → onboarding → app
  if (!user.authenticated) {
    if (!user.showAuth) return <SplashScreen />;
    return <div style={{ maxWidth:480, margin:'0 auto' }}><AuthScreen /></div>;
  }
  if (user.showOnboarding && !user.onboarded) {
    return <div style={{ maxWidth:480, margin:'0 auto' }}><Onboarding /></div>;
  }
  return (
    <>
      <Toast />
      <TimerOverlay />
      <MainApp />
    </>
  );
}
