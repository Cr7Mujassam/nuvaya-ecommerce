import React, { useEffect, useState } from 'react';
import { Download, X, Share } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

function detectPlatform() {
  const ua = (window.navigator.userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'desktop';
}

function recordAppInstallOnce(sourceHint) {
  try {
    if (localStorage.getItem('nuvaya_app_installed_logged') === '1') return;
    localStorage.setItem('nuvaya_app_installed_logged', '1');
    let vid = localStorage.getItem('nuvaya_vid');
    if (!vid) {
      vid = `v_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      localStorage.setItem('nuvaya_vid', vid);
    }
    const platform = detectPlatform();
    axiosClient.post('/store/track', {
      path: `/__app_install__/${platform}`,
      visitorId: vid,
      referrer: sourceHint || 'pwa_install'
    }).catch(() => {});
  } catch {}
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try { return sessionStorage.getItem('nuvaya_pwa_dismissed') === '1'; } catch { return false; }
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      window.navigator.standalone === true;

    if (isStandalone) {
      recordAppInstallOnce('standalone_launch');
      return undefined;
    }

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const onAppInstalled = () => {
      recordAppInstallOnce('browser_appinstalled');
      setDeferredPrompt(null);
      setDismissed(true);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    const ua = window.navigator.userAgent || '';
    const isIos = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    if (isIos && isSafari) {
      setShowIosGuide(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (dismissed || (!deferredPrompt && !showIosGuide)) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem('nuvaya_pwa_dismissed', '1'); } catch {}
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try {
      const choice = await deferredPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        recordAppInstallOnce('banner_prompt_accepted');
      }
    } catch {}
    setDeferredPrompt(null);
    setDismissed(true);
  };

  return (
    <div style={{
      position: 'fixed',
      left: 12,
      right: 12,
      bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
      zIndex: 55,
      maxWidth: 460,
      margin: '0 auto',
      background: '#2C141F',
      color: '#FBF8F3',
      border: '1.5px solid #C6A163',
      borderRadius: 14,
      padding: '12px 14px',
      boxShadow: '0 14px 32px rgba(20, 10, 15, 0.35)',
      display: 'flex',
      alignItems: 'center',
      gap: 12
    }}>
      <img
        src="/icon-192.png"
        alt="NuVaya App"
        style={{ width: 42, height: 42, borderRadius: 10, border: '1px solid rgba(198,161,99,0.5)', flexShrink: 0, background: '#FFFFFF' }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#F5D487' }}>Install NuVaya App</div>
        {deferredPrompt ? (
          <div style={{ fontSize: '0.76rem', color: '#EAE0D5', lineHeight: 1.35 }}>
            Add NuVaya to your home screen for fast 1-tap shopping & order tracking.
          </div>
        ) : (
          <div style={{ fontSize: '0.75rem', color: '#EAE0D5', lineHeight: 1.35, display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
            Tap <Share size={13} color="#F5D487" /> <strong>Share</strong> then <strong>"Add to Home Screen"</strong>.
          </div>
        )}
      </div>
      {deferredPrompt && (
        <button
          type="button"
          onClick={handleInstall}
          style={{
            background: '#C6A163',
            color: '#2C141F',
            border: 'none',
            borderRadius: 9,
            padding: '8px 13px',
            fontWeight: 800,
            fontSize: '0.78rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            whiteSpace: 'nowrap'
          }}
        >
          <Download size={14} /> Install
        </button>
      )}
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Close install banner"
        style={{ background: 'none', border: 'none', color: '#CFC2B4', cursor: 'pointer', padding: 4 }}
      >
        <X size={17} />
      </button>
    </div>
  );
}
