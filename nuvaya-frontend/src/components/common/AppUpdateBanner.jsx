import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

export default function AppUpdateBanner() {
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let reloadTimer = null;

    const triggerAutoUpdate = () => {
      setUpdating(true);
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(async () => {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map((k) => caches.delete(k)));
          }
        } catch {}
        window.location.reload();
      }, 1800);
    };

    const onSwUpdate = () => triggerAutoUpdate();
    window.addEventListener('nuvaya:sw-update', onSwUpdate);

    // Also verify /version.json directly on app open / resume (covers iOS Safari standalone PWA)
    const checkVersionJson = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const latest = String(data?.version || '');
        if (!latest) return;
        const current = localStorage.getItem('nuvaya_app_version');
        if (!current) {
          localStorage.setItem('nuvaya_app_version', latest);
        } else if (current !== latest) {
          localStorage.setItem('nuvaya_app_version', latest);
          triggerAutoUpdate();
        }
      } catch {}
    };

    checkVersionJson();
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkVersionJson();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.removeEventListener('nuvaya:sw-update', onSwUpdate);
      document.removeEventListener('visibilitychange', onVisible);
      if (reloadTimer) clearTimeout(reloadTimer);
    };
  }, []);

  if (!updating) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 'calc(14px + env(safe-area-inset-top, 0px))',
      left: 12,
      right: 12,
      zIndex: 90,
      maxWidth: 440,
      margin: '0 auto',
      background: '#2C141F',
      color: '#FBF8F3',
      border: '1.5px solid #C6A163',
      borderRadius: 14,
      padding: '12px 14px',
      boxShadow: '0 14px 34px rgba(20, 10, 15, 0.42)',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <div style={{
        width: 38,
        height: 38,
        borderRadius: 10,
        background: 'rgba(198,161,99,0.18)',
        color: '#F5D487',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
      }}>
        <RefreshCw size={18} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem', color: '#F5D487' }}>Updating NuVaya App...</div>
        <div style={{ fontSize: '0.75rem', color: '#EAE0D5', lineHeight: 1.35 }}>
          New products &amp; improvements found. Applying update automatically.
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{
          background: '#C6A163',
          color: '#2C141F',
          border: 'none',
          borderRadius: 8,
          padding: '7px 11px',
          fontWeight: 800,
          fontSize: '0.75rem',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
        }}
      >
        Update Now
      </button>
    </div>
  );
}
