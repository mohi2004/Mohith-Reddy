import React, { useEffect, useState } from 'react';
import { NightShiftGame } from './components/NightShiftGame';
import { PortfolioSite } from './components/PortfolioSite';

type ViewMode = 'game' | 'portfolio';

export const App: React.FC = () => {
  const [mode, setMode] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined' && window.location.hash === '#portfolio') {
      return 'portfolio';
    }
    return 'game';
  });

  useEffect(() => {
    if (mode === 'portfolio') {
      window.history.replaceState(null, '', '#portfolio');
      document.title = 'Mohith Reddy · Software Engineer';
    } else {
      window.history.replaceState(null, '', '#game');
      document.title = 'Night Shift 3D · Mohith Reddy';
    }
  }, [mode]);

  if (mode === 'portfolio') {
    return <PortfolioSite onPlayGame={() => setMode('game')} />;
  }

  return <NightShiftGame onReadPortfolio={() => setMode('portfolio')} />;
};

export default App;
