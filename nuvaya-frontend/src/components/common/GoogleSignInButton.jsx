import React, { useEffect, useRef, useState } from 'react';
import { useCustomerAuth } from '../../context/CustomerAuthContext';

export default function GoogleSignInButton({ onSuccess, width = 260, text = 'continue_with' }) {
  const { googleClientId, authenticateWithGoogleCredential, authLoading } = useCustomerAuth();
  const btnContainerRef = useRef(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!googleClientId || !btnContainerRef.current) return;

    let cancelled = false;
    const renderBtn = () => {
      if (cancelled || !window.google?.accounts?.id || !btnContainerRef.current) return false;
      btnContainerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          setError('');
          try {
            const profile = await authenticateWithGoogleCredential(response.credential);
            if (onSuccess) onSuccess(profile);
          } catch (err) {
            setError(err?.response?.data?.message || 'Google sign-in failed. Please try again.');
          }
        },
      });
      window.google.accounts.id.renderButton(btnContainerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'pill',
        text,
        width,
      });
      return true;
    };

    if (!renderBtn()) {
      const interval = setInterval(() => {
        if (renderBtn()) clearInterval(interval);
      }, 300);
      return () => {
        cancelled = true;
        clearInterval(interval);
      };
    }
    return () => { cancelled = true; };
  }, [googleClientId, width, text]);

  if (!googleClientId) {
    return (
      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', padding: '10px 14px', borderRadius: 10, background: 'var(--bg-cream)', border: '1px dashed var(--border-sand)' }}>
        Configure <strong>GOOGLE_CLIENT_ID</strong> in backend environment variables to activate one-tap Google Sign-In.
      </div>
    );
  }

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div ref={btnContainerRef} style={{ opacity: authLoading ? 0.6 : 1, pointerEvents: authLoading ? 'none' : 'auto' }} />
      {error && <span style={{ color: '#9E2A2B', fontSize: '0.78rem', fontWeight: 600 }}>{error}</span>}
    </div>
  );
}
