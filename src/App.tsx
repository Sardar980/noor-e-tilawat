import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NavigationShell } from './components/NavigationShell';
import { SplashOverlay } from './components/SplashOverlay';
import { AppProvider, useApp } from './context/AppContext';
import { AudioProvider } from './context/AudioContext';
import { SettingsPage } from './pages/AccountAndSettings';
import { AudioPage } from './pages/AudioPage';
import { HomePage } from './pages/HomePage';
import { QuranPage } from './pages/QuranPage';
import { ToolsPage } from './pages/ToolsPage';

function ActiveScreen() {
  const { activeTab } = useApp();
  switch (activeTab) {
    case 'home':
      return <HomePage />;
    case 'quran':
      return <QuranPage />;
    case 'audio':
      return <AudioPage />;
    case 'tools':
      return <ToolsPage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AudioProvider>
          <SplashOverlay />
          <NavigationShell>
            <ActiveScreen />
          </NavigationShell>
        </AudioProvider>
      </AppProvider>
    </ErrorBoundary>
  );
}
