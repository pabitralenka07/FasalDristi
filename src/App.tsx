import { useEffect, useState } from 'react';
import type { AppTab } from './components/BottomTabBar';
import { Home } from './pages/Home';
import { IntroFlowPage } from './pages/IntroFlowPage';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export function App() {
  const [entered, setEntered] = useState(() => isAdminPath());
  const [initialTab, setInitialTab] = useState<AppTab>('advice');

  useEffect(() => {
    const handlePopState = () => {
      if (isAdminPath()) {
        setEntered(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleEnter = (tab: AppTab = 'advice') => {
    setInitialTab(tab);
    setEntered(true);
  };

  const handleReturnToIntro = () => {
    if (isAdminPath()) {
      window.history.pushState({}, '', '/');
    }
    setEntered(false);
    window.scrollTo?.(0, 0);
  };

  if (!entered) {
    return <IntroFlowPage onEnter={handleEnter} />;
  }

  return <Home initialTab={initialTab} onReturnToIntro={handleReturnToIntro} />;
}

export default App;
