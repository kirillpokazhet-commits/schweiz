import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './styles/main.css';

if (import.meta.env.PROD) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // App shell and lesson JSON files are precached by Workbox.
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
