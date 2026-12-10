import { useEffect, useState } from 'react';

const INSTALLED_KEY = 'nuvaya_app_installed_v1';

export function isStandaloneApp() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true
  );
}

export function markAppInstalled() {
  try {
    window.localStorage.setItem(INSTALLED_KEY, 'true');
  } catch (_) {}
}

export function readAppInstalled() {
  if (typeof window === 'undefined') return false;
  if (isStandaloneApp()) return true;
  try {
    return window.localStorage.getItem(INSTALLED_KEY) === 'true';
  } catch (_) {
    return false;
  }
}

export function useAppInstallState() {
  const [isInstalled, setIsInstalled] = useState(() => readAppInstalled());

  useEffect(() => {
    const syncInstalled = () => {
      if (isStandaloneApp()) {
        markAppInstalled();
      }
      setIsInstalled(readAppInstalled());
    };

    syncInstalled();

    const mq = window.matchMedia('(display-mode: standalone)');
    const onMqChange = (e) => {
      if (e.matches) {
        markAppInstalled();
        setIsInstalled(true);
      }
    };

    window.addEventListener('appinstalled', syncInstalled);
    mq.addEventListener?.('change', onMqChange);

    return () => {
      window.removeEventListener('appinstalled', syncInstalled);
      mq.removeEventListener?.('change', onMqChange);
    };
  }, []);

  return {
    isInstalled,
    setInstalled: () => {
      markAppInstalled();
      setIsInstalled(true);
    },
  };
}
