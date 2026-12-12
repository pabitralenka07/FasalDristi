import { useState } from 'react';
import type { AppTab } from './components/BottomTabBar';
import { Home } from './pages/Home';
import { IntroFlowPage } from './pages/IntroFlowPage';

export function App() {
  const [entered, setEntered] = useState(false);
  const [initialTab, setInitialTab] = useState<AppTab>('advice');

  const handleEnter = (tab: AppTab = 'advice') => {
    setInitialTab(tab);
    setEntered(true);
  };

  if (!entered) {
    return <IntroFlowPage onEnter={handleEnter} />;
  }

  return <Home initialTab={initialTab} />;
}

export default App;
