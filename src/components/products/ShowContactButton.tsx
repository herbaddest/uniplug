'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { hasRequiredProfilePhone } from '@/lib/auth/profile-completion';

interface ShowContactButtonProps {
  productId: string;
  productTitle: string;
}

export default function ShowContactButton({ productId, productTitle }: ShowContactButtonProps) {
  const router = useRouter();
  const { isAuthenticated, user, loading } = useAuth();
  const [contact, setContact] = useState<{ whatsapp: string | null; phone: string | null } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleShowContact = async () => {
    if (loading) return;
    if (!isAuthenticated) {
      router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    if (!hasRequiredProfilePhone(user)) {
      router.push(`/auth/complete-profile?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/listings/${productId}/contact`, { cache: 'no-store' });
      const result = await response.json().catch(() => null);
      if (response.status === 401) {
        router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (response.status === 403 && result?.code === 'profile_incomplete') {
        router.push(`/auth/complete-profile?returnUrl=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok || (typeof result?.phone !== 'string' && typeof result?.whatsapp !== 'string')) {
        setError(result?.error || 'Contact not available.');
        return;
      }
      setContact({ phone: typeof result.phone === 'string' ? result.phone : null, whatsapp: typeof result.whatsapp === 'string' ? result.whatsapp : null });
    } catch {
      setError('Network error. Try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (contact) {
    const whatsappText = encodeURIComponent(`Hi, is the ${productTitle} still available?`);
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-center text-xs font-bold text-brand-charcoal">{contact.whatsapp ? `WhatsApp: +${contact.whatsapp}` : `Phone: ${contact.phone}`}</span>
        <div className="flex gap-1">
          {contact.phone && <a
            href={`tel:${contact.phone}`}
            className="flex flex-1 items-center justify-center rounded-lg border border-brand-orange py-2.5 text-xs max-md:h-11 font-bold text-brand-orange"
          >
            Call
          </a>}
          {contact.whatsapp && <a
            href={`https://wa.me/${contact.whatsapp}?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center rounded-lg border border-brand-orange py-2.5 text-xs max-md:h-11 font-bold text-brand-orange"
          >
            WhatsApp
          </a>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <button
        type="button"
        onClick={handleShowContact}
        disabled={isLoading}
        className="mobile-action flex w-full items-center justify-center rounded-lg border border-brand-orange px-4 py-2.5 text-xs max-md:h-11 font-bold text-brand-orange disabled:opacity-60"
      >
        {isLoading ? 'Loading…' : 'Show contact'}
      </button>
      {error && <p role="alert" className="mt-0.5 text-center text-[11px] text-red-600">{error}</p>}
    </div>
  );
}
