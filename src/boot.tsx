import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/content';
import { App } from './App';
import { installAudioUnlock } from './lib/audio';
import '@fontsource/baloo-2/500.css';
import '@fontsource/baloo-2/600.css';
import '@fontsource/baloo-2/700.css';
import '@fontsource/baloo-2/800.css';
import '@fontsource/baloo-thambi-2/500.css';
import '@fontsource/baloo-thambi-2/700.css';
import '@fontsource/baloo-thambi-2/800.css';
import './styles.css';
import { startNative, isNative } from './lib/native';
import { startSync } from './lib/sync';

installAudioUnlock();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

startNative();
startSync();

// The native apps already ship every file inside the app; the web needs the service worker.
if (!isNative && 'serviceWorker' in navigator && import.meta.env.PROD) {
  const register = () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline support is best-effort */
    });
    // Ask the browser not to evict saved progress under storage pressure.
    void navigator.storage?.persist?.();
  };
  // The app loads after a native-storage check, so the page may already be fully loaded.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
