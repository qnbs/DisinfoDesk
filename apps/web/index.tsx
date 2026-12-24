import React from 'react';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { store, persistor } from './store/store';
import App from './App';
import { FramedNotice } from './components/FramedNotice';
import { Logo } from './components/ui/Logo';
import './i18n/init';
import { translate } from './i18n/translate';
import { startServiceWorker } from './services/appUpdate';
import { renameStoredItems } from './services/localData';
import { watchForDeletedData } from './utils/factCheckDraft';
import { isFramed } from './utils/framing';
import './styles.css';

// A page that embeds the app must not be able to use it (F-14). Development tools show previews in frames.
const refused = import.meta.env.PROD && isFramed();

if (!refused) {
  renameStoredItems();
  renameStoredItems(() => sessionStorage);
  watchForDeletedData();
  startServiceWorker();
}

// --- ResizeObserver Loop Error Suppression ---
// This is a known issue with Recharts/ResizeObserver that is benign but triggers "Uncaught Error" overlays.
const resizeObserverLoopErr = /Loop limit exceeded|undelivered notifications/;
const originalOnError = window.onerror;
window.onerror = (msg, url, lineNo, columnNo, error) => {
  if (resizeObserverLoopErr.test(msg as string)) {
    return true; // Stop propagation
  }
  if (originalOnError) originalOnError(msg, url, lineNo, columnNo, error);
  return false;
};

// Polyfill for console.error to suppress specific Recharts warnings in dev
const originalConsoleError = console.error;
console.error = (...args: unknown[]) => {
  if (
    typeof args[0] === 'string' &&
    (args[0].includes('ResizeObserver loop') || args[0].includes('The width(-1) and height(-1)'))
  ) {
    return;
  }
  originalConsoleError(...args);
};

// Polyfill for console.warn to suppress the specific Recharts warning regarding width(-1)
const originalConsoleWarn = console.warn;
console.warn = (...args: unknown[]) => {
  if (
    typeof args[0] === 'string' &&
    args[0].includes('The width(-1) and height(-1)')
  ) {
    return;
  }
  originalConsoleWarn(...args);
};

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const startupNotice = (
  <div role="status" className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-950 text-slate-300">
    <Logo size={72} />
    {translate('common.loading')}
  </div>
);

const root = ReactDOM.createRoot(rootElement);
root.render(refused ? <FramedNotice /> : (
  <React.StrictMode>
    <Provider store={store}>
      {/* Render after rehydration: static data is synced on mount and must not be overwritten
          by a stored copy, and stored consent must be known before the gate is shown. */}
      <PersistGate persistor={persistor} loading={startupNotice}>
        <App />
      </PersistGate>
    </Provider>
  </React.StrictMode>
));
