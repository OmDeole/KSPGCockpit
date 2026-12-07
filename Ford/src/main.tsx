import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Intercept non-fatal html5-qrcode camera transition warnings
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reasonStr = String(event.reason || '');
    if (
      reasonStr.includes('Cannot transition to a new state') ||
      reasonStr.includes('already under transition') ||
      reasonStr.includes('Html5Qrcode')
    ) {
      event.preventDefault();
      console.warn('[CameraScanner] Caught non-fatal transition race condition:', reasonStr);
    }
  });

  window.addEventListener('error', (event) => {
    const msg = String(event.message || '');
    if (
      msg.includes('Cannot transition to a new state') ||
      msg.includes('already under transition') ||
      msg.includes('Html5Qrcode')
    ) {
      event.preventDefault();
      console.warn('[CameraScanner] Suppressed transition error:', msg);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

