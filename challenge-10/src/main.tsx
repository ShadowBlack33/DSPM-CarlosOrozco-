import { defineCustomElements } from '@ionic/pwa-elements/loader';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';

// Necesario para que la cámara funcione en el navegador (web)
defineCustomElements(window);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
