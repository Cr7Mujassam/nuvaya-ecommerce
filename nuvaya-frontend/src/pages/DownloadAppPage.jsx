import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download, Smartphone, Share, PlusSquare, MoreVertical,
  Sparkles, ShieldCheck, Truck, Zap, CheckCircle2, ArrowRight
} from 'lucide-react';
import axiosClient from '../api/axiosClient';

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

export default function DownloadAppPage() {
  const [platform] = useState(() => detectPlatform());
  const [installed, setInstalled] = useState(() => isRunningStandalone());
  const [canPrompt, setCanPrompt] = useState(() => Boolean(window.__nuvayaDeferredPrompt));
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    const onAvailable = () => setCanPrompt(Boolean(window.__nuvayaDeferredPrompt));
    const onInstalled = () => {
      setInstalled(true);
      setCanPrompt(false);
      setStatusMsg('NuVaya App is installed on your device!');
    };
    window.addEventListener('nuvaya:install-available', onAvailable);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('nuvaya:install-available', onAvailable);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallNow = async () => {
    const promptEvent = window.__nuvayaDeferredPrompt;
    if (promptEvent) {
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        if (choice?.outcome === 'accepted') {
          setInstalled(true);
          setStatusMsg('Installing NuVaya App to your home screen...');
          try {
            await axiosClient.post('/store/track', {
              path: '/download-app',
              eventType: 'APP_INSTALL',
              platform,
            });
          } catch {}
        }
        window.__nuvayaDeferredPrompt = null;
        setCanPrompt(false);
        return;
      } catch {}
    }
    window.dispatchEvent(new Event('nuvaya:open-install'));
  };

  return (
    <div style={{ background: 'var(--bg-ivory)', minHeight: '82vh', padding: '42px 20px 72px' }}>
      <div style={{ maxWidth: 1040, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 36, alignItems: 'center' }}>
        {/* Left: Hero Pitch + Direct Install CTA */}
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(198, 161, 99, 0.16)',
            border: '1px solid rgba(198, 161, 99, 0.5)',
            color: 'var(--brand-plum)',
            borderRadius: 999,
            padding: '6px 14px',
            fontSize: '0.73rem',
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            marginBottom: 16
          }}>
            <Sparkles size={14} color="#9E7B43" /> Official NuVaya Mobile App
          </div>

          <h1 className="crest-font" style={{ fontSize: 'clamp(2rem, 4vw, 2.9rem)', color: 'var(--brand-plum)', lineHeight: 1.12, marginBottom: 14 }}>
            Modest Luxury, One Tap Away.
          </h1>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.98rem', lineHeight: 1.65, marginBottom: 24 }}>
            Install the official <strong>NuVaya</strong> app directly onto your Android, iPhone, or desktop in 3 seconds—no Play Store wait, instant new drop alerts, 1-tap UPI checkout, and live order tracking.
          </p>

          {installed ? (
            <div style={{
              background: '#ECFDF5',
              border: '1px solid #A7F3D0',
              color: '#065F46',
              borderRadius: 14,
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontWeight: 600,
              marginBottom: 20
            }}>
              <CheckCircle2 size={20} />
              <span>NuVaya App is active on this device!</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <button
                type="button"
                onClick={handleInstallNow}
                style={{
                  background: 'linear-gradient(135deg, #2C141F 0%, #441F30 100%)',
                  color: '#F5D487',
                  border: '1.5px solid #C6A163',
                  borderRadius: 14,
                  padding: '15px 26px',
                  fontWeight: 800,
                  fontSize: '0.96rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: '0 14px 30px rgba(44, 20, 31, 0.24)'
                }}
              >
                <Download size={19} />
                {canPrompt ? 'Install NuVaya App Now' : platform === 'IOS' ? 'Install on iPhone / iPad' : 'Download & Install App'}
              </button>

              <Link
                to="/shop"
                style={{
                  background: '#FFFFFF',
                  color: 'var(--brand-plum)',
                  border: '1px solid var(--border-sand)',
                  borderRadius: 14,
                  padding: '15px 22px',
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                Browse Store <ArrowRight size={16} />
              </Link>
            </div>
          )}

          {statusMsg && (
            <div style={{ fontSize: '0.86rem', color: '#065F46', fontWeight: 600, marginBottom: 14 }}>{statusMsg}</div>
          )}

          {/* Platform-specific 3-step visual box */}
          <div style={{
            background: '#FFFFFF',
            border: '1px solid rgba(198, 161, 99, 0.45)',
            borderRadius: 16,
            padding: 18,
            marginTop: 10
          }}>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#9E7B43', marginBottom: 10 }}>
              {platform === 'IOS' ? 'How to Install on iPhone (Safari)' : 'How to Install on Android / Chrome'}
            </div>
            {platform === 'IOS' ? (
              <div style={{ display: 'grid', gap: 9, fontSize: '0.86rem', color: 'var(--brand-plum)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Share size={16} color="#9E7B43" />
                  <span>1. Tap the <strong>Share</strong> button in Safari at the bottom bar.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <PlusSquare size={16} color="#9E7B43" />
                  <span>2. Scroll down and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Smartphone size={16} color="#9E7B43" />
                  <span>3. Tap <strong>Add</strong> — NuVaya launches full-screen from your home screen.</span>
                </div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 9, fontSize: '0.86rem', color: 'var(--brand-plum)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Download size={16} color="#9E7B43" />
                  <span>1. Tap <strong>&ldquo;Install NuVaya App Now&rdquo;</strong> above (or tap <strong>⋮</strong> in Chrome).</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <PlusSquare size={16} color="#9E7B43" />
                  <span>2. Confirm <strong>&ldquo;Install App&rdquo;</strong> or <strong>&ldquo;Add to Home Screen&rdquo;</strong>.</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Smartphone size={16} color="#9E7B43" />
                  <span>3. Open NuVaya anytime with automatic silent updates—no manual re-installs.</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Luxury Phone Mockup Card */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: '100%',
            maxWidth: 340,
            background: 'linear-gradient(165deg, #2C141F 0%, #190A11 100%)',
            borderRadius: 34,
            border: '2px solid #C6A163',
            padding: '26px 22px',
            color: '#FAF6EE',
            boxShadow: '0 26px 60px rgba(25, 10, 17, 0.35)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingBottom: 18, borderBottom: '1px solid rgba(198,161,99,0.28)' }}>
              <img src="/icon-192.png?v=winter2" alt="NuVaya App Icon" style={{ width: 62, height: 62, borderRadius: 16, border: '1.5px solid #C6A163' }} />
              <div>
                <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#F5D487', letterSpacing: '0.06em' }}>NuVaya</div>
                <div style={{ fontSize: '0.78rem', color: '#E2D5C3' }}>Modest Luxury • Hijabs &amp; Abayas</div>
                <div style={{ fontSize: '0.7rem', color: '#C6A163', marginTop: 3 }}>★★★★★ 4.9 • Lightweight (&lt; 2 MB)</div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 13, display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                <Zap size={18} color="#F5D487" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FAF6EE' }}>Instant Full-Screen Experience</div>
                  <div style={{ fontSize: '0.76rem', color: '#D4C5B4', marginTop: 2 }}>Zero browser bars, smooth fabric zoom, and saved wishlist items.</div>
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 13, display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                <Truck size={18} color="#F5D487" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FAF6EE' }}>1-Tap Live Order Tracking</div>
                  <div style={{ fontSize: '0.76rem', color: '#D4C5B4', marginTop: 2 }}>Track dispatch &amp; courier milestones directly from your home screen.</div>
                </div>
              </div>

              <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: 14, padding: 13, display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                <ShieldCheck size={18} color="#F5D487" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#FAF6EE' }}>Auto-Updating App</div>
                  <div style={{ fontSize: '0.76rem', color: '#D4C5B4', marginTop: 2 }}>Always stays up to date with new seasonal drops automatically.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
