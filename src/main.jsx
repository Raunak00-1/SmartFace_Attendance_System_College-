import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { wakeBackend } from './services/wake';

// App khulte hi backend ko jaga do
wakeBackend();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

// PWA: service worker register karo (sirf asli website par, APK ke andar nahi)
if ('serviceWorker' in navigator && window.location.protocol === 'https:' && window.location.hostname !== 'localhost') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
