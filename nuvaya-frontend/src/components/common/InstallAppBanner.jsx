import { markAppInstalled, readAppInstalled } from '../../hooks/useAppInstallState';
import React, { useEffect, useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, MoreVertical, X } from 'lucide-react';
import axiosClient from '../../api/axiosClient';

function detectPlatform() {
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'IOS';
  if (/Android/i.test(ua)) return 'ANDROID';
  return 'DESKTOP';
}

function isRunningStandalone() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(() => window.__nuvayaDeferredPrompt || null);
  const [showFloating, setShowFloating] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [installed, setInstalled] = useState(() => isRunningStandalone() || readAppInstalled());

  const platform = detectPlatform();

  const recordInstall = async () => {
    try {
      if (localStorage.getItem('nuvaya_app_install_tracked') === '1') return;
      localStorage.setItem('nuvaya_app_install_tracked', '1');
      await axiosClient.post('/store/track', {
        path: '/pwa-install',
        eventType: 'APP_INSTALL',
        platform,
      });
    } catch {}
  };

  useEffect(() => {
    if (isRunningStandalone()) {
      markAppInstalled(); setInstalled(true);
      recordInstall();
      return;
    }

    const dismissed = sessionStorage.getItem('nuvaya_install_banner_dismissed') === '1';

    const onBeforeInstall = (e) => {
      e.preventDefault();
      window.__nuvayaDeferredPrompt = e;
      setDeferredPrompt(e);
      if (!dismissed) setShowFloating(true);
    };

    const onInstallAvailable = () => {
      if (window.__nuvayaDeferredPrompt) {
        setDeferredPrompt(window.__nuvayaDeferredPrompt);
        if (!dismissed) setShowFloating(true);
      }
    };

    const onAppInstalled = () => {
      window.__nuvayaDeferredPrompt = null;
      setDeferredPrompt(null);
      setShowFloating(false);
      setShowGuideModal(false);
      markAppInstalled(); setInstalled(true);
      recordInstall();
    };

    // Triggered by the Homepage "Download NuVaya App" section or Footer "Get the App" button
    const onOpenInstall = async () => {
      const promptEvent = window.__nuvayaDeferredPrompt || deferredPrompt;
      if (promptEvent) {
        try {
          await promptEvent.prompt();
          const choice = await promptEvent.userChoice;
          if (choice?.outcome === 'accepted') {
            recordInstall();
            setShowFloating(false);
          }
          window.__nuvayaDeferredPrompt = null;
          setDeferredPrompt(null);
          return;
        } catch {}
      }
      setShowGuideModal(true);
    };

    if (window.__nuvayaDeferredPrompt && !dismissed) {
      setShowFloating(true);
    } else if (platform === 'IOS' && !dismissed) {
      setShowFloating(true);
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('nuvaya:install-available', onInstallAvailable);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('nuvaya:open-install', onOpenInstall);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('nuvaya:install-available', onInstallAvailable);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('nuvaya:open-install', onOpenInstall);
    };
  }, [deferredPrompt, platform]);

  const handleInstallClick = async () => {
    const promptEvent = window.__nuvayaDeferredPrompt || deferredPrompt;
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          recordInstall();
          setShowFloating(false);
        }
        window.__nuvayaDeferredPrompt = null;
        setDeferredPrompt(null);
        return;
      } catch {}
    }
    setShowGuideModal(true);
  };

  if (installed && !showGuideModal) return null;

  return (
    <>
      {showFloating && !installed && (
        <div style={{
          position: 'fixed',
          bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))',
          left: 12,
          right: 12,
          zIndex: 65,
          maxWidth: 460,
          margin: '0 auto',
          background: '#2C141F',
          color: '#FBF8F3',
          border: '1.5px solid #C6A163',
          borderRadius: 16,
          padding: '12px 14px',
          boxShadow: '0 14px 36px rgba(20, 10, 15, 0.42)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}>
          <img
            src="/icon-192.png?v=winter2"
            alt="NuVaya App"
            style={{ width: 44, height: 44, borderRadius: 12, border: '1px solid #C6A163', objectFit: 'cover', flexShrink: 0 }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#F5D487' }}>Install NuVaya App</div>
            <div style={{ fontSize: '0.75rem', color: '#EAE0D5', lineHeight: 1.35 }}>
              1-tap access to new hijab drops, faster checkout &amp; WhatsApp order updates.
            </div>
          </div>
          <button
            type="button"
            onClick={handleInstallClick}
            style={{
              background: '#C6A163',
              color: '#2C141F',
              border: 'none',
              borderRadius: 10,
              padding: '8px 13px',
              fontWeight: 800,
              fontSize: '0.78rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
            }}
          >
            <Download size={14} /> Install
          </button>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => {
              sessionStorage.setItem('nuvaya_install_banner_dismissed', '1');
              setShowFloating(false);
            }}
            style={{ background: 'none', border: 'none', color: '#CFC2B0', cursor: 'pointer', padding: 4 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {showGuideModal && (
        <div onClick={() => setShowGuideModal(false)} style={{ position: 'fixed', inset: 0, zIndex: 85, background: 'rgba(20,10,15,0.72)', display: 'grid', placeItems: 'center', padding: 18 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#FAF6EE', width: '100%', maxWidth: 420, borderRadius: 18, border: '1.5px solid #C6A163', padding: 22, boxShadow: '0 22px 50px rgba(0,0,0,0.4)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src="/icon-192.png?v=winter2" alt="NuVaya" style={{ width: 42, height: 42, borderRadius: 10, border: '1px solid #C6A163' }} />
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#2C141F' }}>Install NuVaya App</div>
                  <div style={{ fontSize: '0.75rem', color: '#6E5A63' }}>Android • iPhone • Desktop</div>
                </div>
              </div>
              <button type="button" onClick={() => setShowGuideModal(false)} style={{ background: '#EFE6D8', border: 'none', borderRadius: '50%', width: 30, height: 30, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
                <X size={15} />
              </button>
            </div>

            {platform === 'IOS' ? (
              <div style={{ background: '#fff', borderRadius: 12, padding: 14, border: '1px solid #E5D7C3', display: 'grid', gap: 10, fontSize: '0.84rem', color: '#2C141F' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Share size={17} color="#9E7B43" />
                  <span>1. Tap the <strong>Share</strong> icon in Safari at the bottom of your screen.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <PlusSquare size={17} color="#9E7B43" />
                  <span>2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Smartphone size={17} color="#9E7B43" />
                  <span>3. Tap <strong>Add</strong> — the NuVaya app icon will appear on your home screen.</span>
                </div>
              </div>
            ) : (
              <div style={{ background: '#fff', borderRadius: 12, padding: 14, border: '1px solid #E5D7C3', display: 'grid', gap: 10, fontSize: '0.84rem', color: '#2C141F' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MoreVertical size={17} color="#9E7B43" />
                  <span>1. Tap your browser menu (<strong>⋮</strong> in Chrome or address bar install icon).</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Download size={17} color="#9E7B43" />
                  <span>2. Tap <strong>&ldquo;Install App&rdquo;</strong> or <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Smartphone size={17} color="#9E7B43" />
                  <span>3. Open NuVaya directly from your home screen with automatic updates.</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                recordInstall();
                setShowGuideModal(false);
              }}
              style={{
                marginTop: 14,
                width: '100%',
                background: '#2C141F',
                color: '#F5D487',
                border: '1px solid #C6A163',
                borderRadius: 10,
                padding: '10px 14px',
                fontWeight: 700,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
