/**
 * Application entry point
 * Initializes React root and renders main App component
 */

import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Mobile device detection
const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
  navigator.userAgent
) || ('ontouchstart' in window);

// Set mobile mode in CSS
if (isMobileDevice) {
  document.documentElement.classList.add('is-mobile');
}

// Mount React application to DOM element with id 'root'
// StrictMode enables additional development checks and warnings
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
