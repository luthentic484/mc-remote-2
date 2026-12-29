import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const recoverStaleBuild = (flagKey: string) => {
  try {
    if (sessionStorage.getItem(flagKey) === '1') return;
    sessionStorage.setItem(flagKey, '1');
  } catch {
    return;
  }
  const tasks: Promise<unknown>[] = [];
  if ('serviceWorker' in navigator) {
    tasks.push(
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {}),
    );
  }
  if ('caches' in window) {
    tasks.push(
      caches
        .keys()
        .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
        .catch(() => {}),
    );
  }
  Promise.all(tasks).finally(() => {
    window.location.reload();
  });
};

if (import.meta.env.PROD && typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    recoverStaleBuild('mc263_chunk_recover_v1');
  });

  window.addEventListener('load', () => {
    // Self-heal once if the browser received a missing/HTML-fallback stylesheet after a fresh deploy.
    const appCssLinks = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href*="assets/"]'),
    );
    const cssBroken = appCssLinks.some((link) => {
      if (!link.sheet) return true;
      try {
        return link.sheet.cssRules.length === 0;
      } catch {
        return false;
      }
    });
    if (appCssLinks.length > 0 && cssBroken) {
      recoverStaleBuild('mc263_css_recover_v1');
      return;
    }

    // Clear recovery flags once the app loads healthy so future deploys can also self-heal.
    try {
      sessionStorage.removeItem('mc263_css_recover_v1');
      sessionStorage.removeItem('mc263_chunk_recover_v1');
    } catch {
      // ignore storage errors
    }

    if ('serviceWorker' in navigator) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloading = false;

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloading) return;
        reloading = true;
        window.location.reload();
      });

      navigator.serviceWorker
        .register('./sw.js', { scope: './', updateViaCache: 'none' })
        .then((reg) => {
          const checkUpdate = () => {
            reg.update().catch(() => {});
          };
          checkUpdate();
          window.addEventListener('focus', checkUpdate);
          window.addEventListener('online', checkUpdate);
          document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') checkUpdate();
          });
          window.setInterval(checkUpdate, 5 * 60 * 1000);
        })
        .catch(() => {});
    }
  });
}

createRoot(document.getElementById('root')!).render(<App />);

