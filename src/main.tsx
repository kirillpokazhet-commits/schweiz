import './styles/fonts.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './styles/main.css';

declare global {
  interface Window {
    __applyPwaUpdate?: () => Promise<void>;
    __pwaUpdateReady?: boolean;
  }
}

if (import.meta.env.PROD) {
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      window.__pwaUpdateReady = true;
      window.__applyPwaUpdate = () => updateSW(true);
      window.dispatchEvent(new CustomEvent('pwa:update-available'));
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkUpdate = () => {
        if (document.visibilityState === 'visible') {
          void registration.update().catch(() => {});
        }
      };
      document.addEventListener('visibilitychange', checkUpdate);
      window.addEventListener('focus', checkUpdate);
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
