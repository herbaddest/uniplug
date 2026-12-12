'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Send,
  MessageSquare,
  Search,
  ArrowLeft,
  MoreVertical,
} from 'lucide-react';
import { Conversation, Message, Profile } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { getImageUrl } from '@/lib/r2/client';
import UserAvatar from '@/components/ui/UserAvatar';

function getOtherParticipant(conv: Conversation, currentUserId?: string) {
  const isMeBuyer = Boolean(currentUserId && conv.buyer_id === currentUserId);
  const otherProfile = isMeBuyer ? conv.seller : conv.buyer;
  const otherId = isMeBuyer ? conv.seller_id : conv.buyer_id;

  const fallbackName = isMeBuyer ? 'Seller' : 'Buyer';
  const name =
    otherProfile?.full_name ||
    (isMeBuyer ? conv.seller?.full_name : conv.buyer?.full_name) ||
    fallbackName;
  const avatarUrl = getImageUrl(
    otherProfile?.avatar_key || otherProfile?.avatar_url || (isMeBuyer ? conv.seller?.avatar_url : conv.buyer?.avatar_url),
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'
  );

  return { id: otherId, name, avatarUrl, profile: otherProfile };
}

function MessagesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedConvId = searchParams.get('id');
  const { user, isAuthenticated, loading: authLoading } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);

  const messageListRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll only the message list to the newest message
  const scrollToNewestMessage = (smooth = false) => {
    if (messageListRef.current) {
      if (smooth) {
        messageListRef.current.scrollTo({
          top: messageListRef.current.scrollHeight,
          behavior: 'smooth',
        });
      } else {
        messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
      }
    }
  };

  // Auth check: Redirect signed-out user with no error, then return
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      const returnUrl = requestedConvId
        ? `/messages?id=${encodeURIComponent(requestedConvId)}`
        : '/messages';
      router.replace(`/auth/login?returnUrl=${encodeURIComponent(returnUrl)}`);
    }
  }, [authLoading, isAuthenticated, requestedConvId, router]);

  // Prevent parent page scrolling when in chat mode
  useEffect(() => {
    if (requestedConvId) {
      const origHtmlOverflow = document.documentElement.style.overflow;
      const origBodyOverflow = document.body.style.overflow;
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';

      return () => {
        document.documentElement.style.overflow = origHtmlOverflow;
        document.body.style.overflow = origBodyOverflow;
      };
    }
  }, [requestedConvId]);

  // Load conversations or active chat
  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setLoading(true);

      if (requestedConvId) {
        // CHAT MODE: Load active conversation directly (works on refresh or right after sending)
        const conv = await MarketplaceService.getConversationById(requestedConvId);
        if (conv) {
          setActiveConv(conv);
          const msgs = await MarketplaceService.getMessages(conv.id);
          setMessages(msgs);
          setTimeout(() => scrollToNewestMessage(false), 20);
        } else {
          router.push('/messages');
        }
      } else {
        // INBOX MODE: Load full conversation list
        setActiveConv(null);
        const convs = await MarketplaceService.getConversations(user.id);
        setConversations(convs);
      }

      setLoading(false);
    }

    loadData();
  }, [user, requestedConvId, router]);

  // Scroll only the message list to newest message on open
  useEffect(() => {
    if (requestedConvId && activeConv && messages.length > 0) {
      const timer = setTimeout(() => {
        scrollToNewestMessage(false);
      }, 30);
      return () => clearTimeout(timer);
    }
  }, [requestedConvId, activeConv?.id, messages.length]);

  // Keep newest message visible when keyboard opens (input focus and visualViewport resize)
  const handleInputFocus = () => {
    scrollToNewestMessage(false);
    setTimeout(() => scrollToNewestMessage(false), 100);
    setTimeout(() => scrollToNewestMessage(false), 250);
    setTimeout(() => scrollToNewestMessage(false), 400);
  };

  useEffect(() => {
    if (!requestedConvId) return;

    const handleViewportResize = () => {
      scrollToNewestMessage(false);
    };

    if (typeof window !== 'undefined' && window.visualViewport) {
      window.visualViewport.addEventListener('resize', handleViewportResize);
      return () => {
        window.visualViewport?.removeEventListener('resize', handleViewportResize);
      };
    }
  }, [requestedConvId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeConv || !user) return;

    const text = newMessageText.trim();
    try {
      const sent = await MarketplaceService.sendMessage(activeConv.id, user.id, text);
      setMessages((prev) => [...prev, sent]);
      setNewMessageText((draft) => draft.trim() === text ? '' : draft);
      setActiveConv((conversation) => conversation?.id === sent.conversation_id
        ? { ...conversation, last_message_at: sent.created_at, last_message_preview: sent.content }
        : conversation);
    } catch {
      alert('Could not send this message. The conversation may no longer accept messages.');
      return;
    }

    // Scroll only the message list to the newest message after send
    setTimeout(() => {
      scrollToNewestMessage(true);
    }, 30);
  };

  const handleBlockUser = async () => {
    setIsOptionsOpen(false);
    if (!activeConv || !user) return;
    const blocked = await MarketplaceService.blockUser(user.id, getOtherParticipant(activeConv, user.id).id);
    alert(blocked ? 'User has been blocked.' : 'Could not block this user. Try again.');
  };

  const handleReportChat = async () => {
    setIsOptionsOpen(false);
    if (activeConv && user) {
      const submitted = await MarketplaceService.createReport({
        reporter_id: user.id,
        reported_type: 'conversation',
        target_id: activeConv.id,
        reason: 'Suspicious or non-compliant communication',
      });
      alert(submitted ? 'Conversation reported to moderators.' : 'Could not submit this report. Try again.');
    }
  };

  if (authLoading || (!user && !isAuthenticated)) {
    return null;
  }

  // ==========================================
  // VIEW A: CHAT (/messages?id=...)
  // Chat root: flex column, height 100dvh, overflow hidden. Page itself must not scroll.
  // ==========================================
  if (requestedConvId) {
    if (!activeConv) {
      return (
        <div className="flex flex-col h-[100dvh] overflow-hidden bg-white w-full">
          <div className="shrink-0 bg-white border-b border-stone-200 z-10 px-3 py-2 flex items-center justify-between">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/messages"
                className="p-1 rounded text-stone-700 hover:text-[#D97745] transition-colors shrink-0"
                title="Back to Inbox"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="w-8 h-8 rounded-full bg-stone-200 animate-pulse shrink-0" />
              <div className="w-24 h-4 bg-stone-200 rounded animate-pulse" />
            </div>
          </div>
          <div className="flex-1 min-h-0 bg-stone-50/50 flex items-center justify-center text-xs text-stone-400">
            Loading conversation...
          </div>
        </div>
      );
    }

    const partner = getOtherParticipant(activeConv, user?.id);

    return (
      <div className="flex flex-col h-[100dvh] overflow-hidden bg-white w-full">
        {/* Header, item row and safety note: shrink-0 */}
        <div className="shrink-0 bg-white border-b border-stone-200 z-10">
          {/* Header row: shrink-0 */}
          <div className="shrink-0 px-3 py-2 flex items-center justify-between max-md:px-[var(--mobile-page-inset)] max-md:py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Link
                href="/messages"
                className="p-1 rounded text-stone-700 hover:text-[#D97745] transition-colors shrink-0"
                title="Back to Inbox"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>

              <UserAvatar
                name={partner.name}
                avatarKey={partner.profile?.avatar_key}
                avatarUrl={partner.profile?.avatar_url}
                size="w-8 h-8"
                textSize="text-[11px]"
              />

              <h2 className="mobile-page-title font-bold text-xs sm:text-sm text-[#242B32] truncate">
                {partner.name}
              </h2>
            </div>

            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsOptionsOpen(!isOptionsOpen)}
                className="p-1 rounded text-stone-400 hover:text-stone-700"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {isOptionsOpen && (
                <div className="absolute right-0 mt-1 w-32 bg-white border border-stone-200 rounded-lg shadow-md py-1 z-40 text-xs">
                  <button
                    type="button"
                    onClick={handleReportChat}
                    className="w-full text-left px-3 py-1.5 text-stone-700 hover:bg-stone-50"
                  >
                    Report Chat
                  </button>
                  <button
                    type="button"
                    onClick={handleBlockUser}
                    className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50"
                  >
                    Block User
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Item row: shrink-0 */}
          {activeConv.product && (
            <Link
              href={`/listings/${activeConv.product.id}`}
              className="shrink-0 px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border-t border-stone-100 flex items-center justify-between text-xs transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <img
                  src={getImageUrl(activeConv.product.images?.[0])}
                  alt={activeConv.product.title}
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = '/brand/uniplug-icon.png';
                  }}
                  className="w-7 h-7 rounded object-cover border border-stone-200 shrink-0"
                />
                <span className="font-medium text-[#242B32] truncate text-xs">
                  {activeConv.product.title}
                </span>
              </div>
              <span className="font-bold text-[#D97745] shrink-0 text-xs ml-2">
                {formatCurrency(activeConv.product.price)}
              </span>
            </Link>
          )}

          {/* Safety note: shrink-0 */}
          <p className="shrink-0 text-[11px] text-stone-500 text-center py-1 bg-stone-50/50 border-t border-stone-100">
            Always arrange meetups in public areas and inspect before payment.
          </p>
        </div>

        {/* Message list: flex-1, min-height 0, overflow-y auto. Only this area scrolls. */}
        <div
          ref={messageListRef}
          className="flex-1 min-h-0 overflow-y-auto p-3 max-md:p-[var(--mobile-page-inset)]"
        >
          {/* Anchor messages to the bottom with min-h-full, flex-col and justify-end */}
          <div className="min-h-full flex flex-col justify-end space-y-2.5 max-md:space-y-2">
            {messages.map((msg) => {
              const isMine = msg.sender_id === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed max-md:px-2.5 max-md:py-1.5 max-md:leading-snug ${
                      isMine
                        ? 'bg-[#D97745] text-white rounded-br-none'
                        : 'bg-stone-100 text-stone-800 rounded-bl-none'
                    }`}
                  >
                    {msg.content}
                  </div>
                  <span className="text-[9px] text-stone-400 mt-0.5 px-1">
                    {formatDate(msg.created_at)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Input bar: shrink-0 at the very bottom, with safe-area padding */}
        <form
          onSubmit={handleSendMessage}
          className="shrink-0 bg-white border-t border-stone-200 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex items-center gap-2 max-md:px-[var(--mobile-page-inset)] max-md:pt-1.5"
          style={{
            paddingBottom: 'max(0.625rem, env(safe-area-inset-bottom, 0px))',
          }}
        >
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a message..."
            value={newMessageText}
            onChange={(e) => setNewMessageText(e.target.value)}
            onFocus={handleInputFocus}
            className="flex-1 text-xs sm:text-sm p-2 px-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] max-md:min-w-0"
          />
          <button
            type="submit"
            disabled={!newMessageText.trim()}
            className="bg-[#D97745] hover:bg-[#C26332] text-white p-2 rounded-lg font-bold transition-colors disabled:opacity-40 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    );
  }

  // ==========================================
  // VIEW B: INBOX (/messages)
  // Simple "Messages" title, search, then full-width rows with thin dividers
  // ==========================================
  const filteredConversations = conversations.filter((c) => {
    const partner = getOtherParticipant(c, user?.id);
    const name = partner.name || '';
    const title = c.product?.title || '';
    const q = searchTerm.toLowerCase();
    return name.toLowerCase().includes(q) || title.toLowerCase().includes(q);
  });

  return (
    <div className="mobile-page mobile-stack mobile-with-bottom-bar w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 pb-24 md:pb-8 min-w-0">
      {/* Simple "Messages" title */}
      <h1 className="text-xl font-bold text-[#242B32]">
        Messages
      </h1>

      {/* Search Input */}
      <div className="relative">
        <input
          type="text"
          placeholder="Search chats..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full text-xs p-2 pl-7 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
        />
        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
      </div>

      {/* Full-width rows with thin dividers */}
      {loading ? (
        <div className="py-8 text-center text-xs text-stone-400">Loading messages...</div>
      ) : filteredConversations.length === 0 ? (
        <div className="py-12 text-center text-xs text-stone-500 space-y-1 max-md:py-6">
          <MessageSquare className="w-8 h-8 text-stone-300 mx-auto mb-1.5" />
          <p className="font-semibold text-stone-700">No messages yet</p>
          <p>Enquiries from buyers or sellers will appear here.</p>
        </div>
      ) : (
        <div className="divide-y divide-stone-200/80">
          {filteredConversations.map((conv) => {
            const partner = getOtherParticipant(conv, user?.id);

            return (
              <Link
                key={conv.id}
                href={`/messages?id=${conv.id}`}
                className="py-3 flex items-start gap-3 hover:bg-stone-50 px-1 transition-colors max-md:gap-2 max-md:py-2"
              >
                {/* Avatar with initials on orange circle fallback */}
                <UserAvatar
                  name={partner.name}
                  avatarKey={partner.profile?.avatar_key}
                  avatarUrl={partner.profile?.avatar_url}
                  size="w-11 h-11 max-md:w-9 max-md:h-9"
                  textSize="text-xs"
                />

                {/* Name & time, item title, one-line last message */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs sm:text-sm text-[#242B32] truncate">
                      {partner.name}
                    </span>
                    <span className="text-[10px] text-stone-400 shrink-0">
                      {formatDate(conv.last_message_at)}
                    </span>
                  </div>

                  {conv.product && (
                    <p className="text-xs font-medium text-[#D97745] truncate mt-0.5">
                      {conv.product.title}
                    </p>
                  )}

                  <p className="text-[11px] text-stone-500 truncate mt-0.5">
                    {conv.last_message_preview || 'New message'}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col h-[100dvh] overflow-hidden bg-white w-full">
          <div className="shrink-0 bg-white border-b border-stone-200 z-10 px-3 py-2 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-stone-200 animate-pulse shrink-0" />
            <div className="w-24 h-4 bg-stone-200 rounded animate-pulse" />
          </div>
          <div className="flex-1 min-h-0 bg-stone-50/50 flex items-center justify-center text-xs text-stone-400">
            Loading messages...
          </div>
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
