'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MessageSquare, Phone, Send, X, ShieldCheck, AlertCircle } from 'lucide-react';
import { Product, Profile } from '@/types';
import { generateWhatsAppLink, formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import UserAvatar from '@/components/ui/UserAvatar';

interface ContactSellerModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export default function ContactSellerModal({
  product,
  isOpen,
  onClose,
}: ContactSellerModalProps) {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [initialMessage, setInitialMessage] = useState(
    `Hi, is your "${product.title}" still available?`
  );
  const [isSending, setIsSending] = useState(false);

  if (!isOpen) return null;

  const seller: Profile = product.seller || {
    id: product.seller_id,
    full_name: 'Seller',
    email: 'seller@uniplug.ke',
    allow_whatsapp: true,
    allow_phone_calls: true,
    phone_number: '0712345678',
    whatsapp_number: '0712345678',
    is_verified_seller: true,
    rating: 5.0,
    reviews_count: 0,
    is_suspended: false,
    is_admin: false,
    created_at: '',
    updated_at: '',
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated || !user) {
      if (typeof window !== 'undefined') {
        router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      }
      return;
    }

    if (user.id === seller.id) {
      return;
    }

    setIsSending(true);
    try {
      const conv = await MarketplaceService.getOrCreateConversation(
        product.id,
        user.id,
        seller.id
      );
      if (initialMessage.trim()) {
        await MarketplaceService.sendMessage(conv.id, user.id, initialMessage.trim());
      }
      onClose();
      router.push(`/messages?id=${conv.id}`);
    } catch (err) {
      console.error('Failed to initiate conversation:', err);
    } finally {
      setIsSending(false);
    }
  };

  const whatsappLink =
    seller.allow_whatsapp && seller.whatsapp_number
      ? generateWhatsAppLink(
          seller.whatsapp_number,
          product.title,
          product.price,
          typeof window !== 'undefined' ? window.location.href : undefined
        )
      : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 max-md:p-2.5">
      <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl border border-stone-200">
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between max-md:p-3">
          <div className="flex items-center gap-3">
            <UserAvatar
              name={seller.full_name}
              avatarKey={seller.avatar_key}
              avatarUrl={seller.avatar_url}
              size="w-10 h-10"
              textSize="text-xs"
            />
            <div>
              <h3 className="font-bold text-sm text-[#242B32]">
                Contact {seller.full_name}
              </h3>
              <p className="text-[11px] text-stone-500">
                {(seller.reviews_count || 0) > 0 ? (
                  `★ ${seller.rating || 5.0} (${seller.reviews_count} reviews)`
                ) : (
                  <span className="font-semibold text-emerald-700">New Seller</span>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-stone-400 hover:text-stone-600 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product mini bar */}
        <div className="px-5 py-3 bg-stone-50 border-b border-stone-100 flex items-center justify-between text-xs">
          <span className="font-medium text-[#242B32] truncate max-w-[240px]">
            {product.title}
          </span>
          <span className="font-bold text-[#D97745] shrink-0">
            {formatCurrency(product.price)}
          </span>
        </div>

        {/* Direct Internal Message Form */}
        <form onSubmit={handleSendMessage} className="p-5 max-md:p-3">
          <label className="block text-xs font-bold text-stone-700 mb-1">
            Send In-App Message
          </label>
          <textarea
            rows={3}
            value={initialMessage}
            onChange={(e) => setInitialMessage(e.target.value)}
            className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
            placeholder="Type your question or offer here..."
          />

          <button
            type="submit"
            disabled={isSending}
            className="mt-3 w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 px-4 rounded-lg text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            <span>{isSending ? 'Connecting...' : 'Send Message'}</span>
          </button>
        </form>

        {/* Alternative Direct Channels (Respecting Seller Preferences) */}
        {(whatsappLink || (seller.allow_phone_calls && seller.phone_number)) && (
          <div className="px-5 pb-5 pt-1 border-t border-stone-100">
            <p className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider mb-2.5 text-center">
              Direct Contact Options
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mobile-action flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Seller</span>
                </a>
              )}

              {seller.allow_phone_calls && seller.phone_number && (
                <a
                  href={`tel:${seller.phone_number}`}
                  className="mobile-action flex-1 bg-[#242B32] hover:bg-black text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {seller.phone_number}</span>
                </a>
              )}
            </div>
          </div>
        )}

        {/* Safety Note */}
        <div className="bg-[#FAF7F2] px-5 py-3 border-t border-[#E3DAC9] flex items-center gap-2 text-[11px] text-stone-600">
          <AlertCircle className="w-4 h-4 text-[#E5B94B] shrink-0" />
          <span>Always arrange meetups in daytime in public areas (e.g. coffee shop or shopping centre). Inspect before payment.</span>
        </div>
      </div>
    </div>
  );
}
