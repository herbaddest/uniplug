'use client';

import React, { useEffect, useRef, useState } from 'react';

interface GoogleAuthButtonProps {
  returnUrl: string;
}

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize(options: {
    client_id: string;
    nonce: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  renderButton(element: HTMLElement, options: Record<string, string | number>): void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

let gsiScriptPromise: Promise<void> | null = null;

function loadGoogleIdentityServices() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiScriptPromise = null;
      reject(new Error('Google Identity Services failed to load.'));
    };
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

// GIS is a page-wide singleton. Reuse the same nonce and callback when React
// remounts the button or the user moves between login and registration.
let googleInitialization: Promise<void> | null = null;
let googleExpiresAt = 0;
let credentialHandler: ((response: GoogleCredentialResponse) => void) | null = null;

function initializeGoogleIdentity(clientId: string) {
  if (googleInitialization && Date.now() < googleExpiresAt) return googleInitialization;
  googleExpiresAt = Date.now() + 9 * 60 * 1000;
  googleInitialization = (async () => {
    const nonceResponse = await fetch('/api/auth/google', { cache: 'no-store' });
    const nonceData = (await nonceResponse.json().catch(() => null)) as { nonce?: unknown; message?: string } | null;
    if (!nonceResponse.ok || typeof nonceData?.nonce !== 'string') {
      throw new Error(nonceData?.message || 'Google sign-in could not start. Try again.');
    }
    await loadGoogleIdentityServices();
    const googleId = window.google?.accounts?.id;
    if (!googleId) throw new Error('Google sign-in could not start. Try again.');
    const nonce = await sha256Hex(nonceData.nonce);
    googleId.initialize({ client_id: clientId, nonce, callback: (response) => credentialHandler?.(response) });
  })().catch((error) => {
    googleInitialization = null;
    googleExpiresAt = 0;
    throw error;
  });
  return googleInitialization;
}

export default function GoogleAuthButton({ returnUrl }: GoogleAuthButtonProps) {
  const buttonHostRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function initializeGoogle() {
      const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
      if (!clientId) {
        setError('Google sign-in is not configured.');
        return;
      }

      try {
        await initializeGoogleIdentity(clientId);
        if (cancelled) return;

        const googleId = window.google?.accounts?.id;
        if (!googleId || !buttonHostRef.current) {
          setError('Google sign-in could not start. Try again.');
          return;
        }

        credentialHandler = async ({ credential }) => {
          if (!credential) {
            setError('Google sign-in was cancelled.');
            return;
          }

          setBusy(true);
          setError('');
          try {
            const response = await fetch('/api/auth/google', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ credential, returnUrl }),
            });
            const result = (await response.json().catch(() => null)) as {
              ok?: boolean;
              needsOnboarding?: boolean;
              returnUrl?: string;
              message?: string;
            } | null;

            if (!response.ok || result?.ok !== true) {
              setError(result?.message || 'Google sign-in failed. Refresh the page and try again or use email.');
              return;
            }

            const next = typeof result.returnUrl === 'string' ? result.returnUrl : returnUrl;
            const destination = result.needsOnboarding
              ? `/auth/complete-profile?returnUrl=${encodeURIComponent(next)}`
              : next;
            window.location.replace(destination);
          } catch {
            setError('Network error. Please try again.');
          } finally {
            setBusy(false);
          }
        };

        buttonHostRef.current.innerHTML = '';
        googleId.renderButton(buttonHostRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: buttonHostRef.current.clientWidth || 320,
        });
      } catch {
        if (!cancelled) setError('Google sign-in could not start. Try again or use email.');
      }
    }

    initializeGoogle();
    return () => {
      cancelled = true;
    };
  }, [returnUrl]);

  return (
    <div className="space-y-3 text-xs">
      <div className={`relative h-11 w-full rounded-lg ${busy ? 'opacity-60' : ''}`}>
        <div
          aria-hidden="true"
          className="flex h-full w-full items-center justify-center gap-2 rounded-lg border border-stone-300 bg-white font-bold text-brand-charcoal"
        >
          <svg viewBox="0 0 48 48" className="h-4 w-4">
            <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
            <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
            <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
            <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
          </svg>
          Continue with Google
        </div>
        <div
          ref={buttonHostRef}
          className={`absolute inset-0 flex items-center justify-center overflow-hidden ${busy ? 'pointer-events-none' : ''}`}
          style={{ opacity: 0 }}
        />
      </div>
      <div className="flex items-center gap-2 text-[11px] text-stone-400" aria-hidden="true">
        <span className="h-px flex-1 bg-stone-200" />
        or
        <span className="h-px flex-1 bg-stone-200" />
      </div>
      {error && <p role="alert" className="text-center text-red-600">{error}</p>}
    </div>
  );
}
