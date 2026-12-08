import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

function GoogleLogoIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({ mode = 'signin', onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const buttonContainerRef = useRef(null);
  const [clientId, setClientId] = useState(import.meta.env.VITE_GOOGLE_CLIENT_ID || '');
  const [providerLoaded, setProviderLoaded] = useState(false);
  const [gsiReady, setGsiReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadProvider() {
      try {
        const res = await apiRequest('/auth/providers');
        if (!cancelled && res.providers?.googleClientId) {
          setClientId(res.providers.googleClientId);
        }
      } catch {
        // Fallback to VITE_GOOGLE_CLIENT_ID if already set
      } finally {
        if (!cancelled) setProviderLoaded(true);
      }
    }
    loadProvider();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!providerLoaded || !clientId) {
      return;
    }

    let cancelled = false;

    const initializeGoogleButton = () => {
      if (cancelled || !window.google?.accounts?.id || !buttonContainerRef.current) {
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (!response?.credential) {
            onError?.('Google sign-in did not return a valid credential.');
            return;
          }
          setBusy(true);
          try {
            const user = await loginWithGoogle(response.credential);
            onSuccess?.(user);
          } catch (err) {
            onError?.(err.message || 'Google sign-in failed.');
          } finally {
            setBusy(false);
          }
        },
      });

      buttonContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(buttonContainerRef.current, {
        theme: 'outline',
        size: 'large',
        shape: 'rectangular',
        text: mode === 'signup' ? 'signup_with' : 'signin_with',
        width: buttonContainerRef.current.offsetWidth || 340,
      });
      setGsiReady(true);
    };

    if (window.google?.accounts?.id) {
      initializeGoogleButton();
      return () => {
        cancelled = true;
      };
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    const script = existingScript || document.createElement('script');
    if (!existingScript) {
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener('load', initializeGoogleButton);
    return () => {
      cancelled = true;
      script.removeEventListener('load', initializeGoogleButton);
    };
  }, [providerLoaded, clientId, mode, loginWithGoogle, onSuccess, onError]);

  const handleUnconfiguredClick = () => {
    onError?.(
      'Sign in with Google requires GOOGLE_CLIENT_ID in server/.env (and optional VITE_GOOGLE_CLIENT_ID in client/.env).'
    );
  };

  return (
    <div className="mt-5">
      <div className="relative flex items-center py-2">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink-0 text-xs font-medium uppercase tracking-wide text-slate-400">
          Or
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      {clientId ? (
        <div className="mt-3">
          <div
            ref={buttonContainerRef}
            className={`flex min-h-[42px] w-full items-center justify-center ${
              busy ? 'pointer-events-none opacity-60' : ''
            }`}
          />
          {!gsiReady && (
            <button
              type="button"
              disabled
              className="mt-1 inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 opacity-70"
            >
              <GoogleLogoIcon />
              Loading Google Sign-In...
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3">
          <button
            type="button"
            onClick={handleUnconfiguredClick}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
          >
            <GoogleLogoIcon />
            {mode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}
          </button>
          {providerLoaded && (
            <p className="mt-1.5 text-center text-[11px] text-slate-500">
              Google OAuth is ready once <code>GOOGLE_CLIENT_ID</code> is set in{' '}
              <code>server/.env</code>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
