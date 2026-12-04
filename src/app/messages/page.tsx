'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Send,
  MessageSquare,
  MoreVertical,
  X,
  AlertTriangle,
  Ban,
  Search,
  ArrowLeft,
  ChevronLeft,
} from 'lucide-react';
import { Conversation, Message, Profile } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';

function MessagesContent() {
  const searchParams = useSearchParams();
  const requestedConvId = searchParams.get('id');
  const { user, isAuthenticated } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(requestedConvId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(Boolean(requestedConvId));

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadConversations() {
      if (!user) return;
      setLoading(true);
      const convs = await MarketplaceService.getConversations(user.id);
      setConversations(convs);

      if (convs.length > 0) {
        if (requestedConvId && convs.some((c) => c.id === requestedConvId)) {
          setActiveConvId(requestedConvId);
          setMobileShowChat(true);
        } else if (!activeConvId) {
          setActiveConvId(convs[0].id);
        }
      }
      setLoading(false);
    }

    loadConversations();
  }, [user, requestedConvId]);

  useEffect(() => {
    async function loadActiveMessages() {
      if (!activeConvId) {
        setMessages([]);
        return;
      }
      const msgs = await MarketplaceService.getMessages(activeConvId);
      setMessages(msgs);
      scrollToBottom();
    }

    loadActiveMessages();
  }, [activeConvId]);

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim() || !activeConvId || !user) return;

    const text = newMessageText.trim();
    setNewMessageText('');

    const sent = await MarketplaceService.sendMessage(activeConvId, user.id, text);
    setMessages((prev) => [...prev, sent]);

    // Update conversation last message preview
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConvId
          ? {
              ...c,
              last_message_preview: text,
              last_message_at: sent.created_at,
            }
          : c
      )
    );

    scrollToBottom();
  };

  const activeConv = conversations.find((c) => c.id === activeConvId);

  const otherUser: Profile | undefined =
    activeConv && user
      ? activeConv.buyer_id === user.id
        ? activeConv.seller
        : activeConv.buyer
      : undefined;

  const handleBlockUser = () => {
    setIsOptionsOpen(false);
    setFeedbackNotice(`User blocked.`);
    setTimeout(() => setFeedbackNotice(null), 3000);
  };

  const handleReportConversation = () => {
    setIsOptionsOpen(false);
    if (activeConv) {
      MarketplaceService.createReport({
        reporter_id: user?.id || 'user',
        reported_type: 'conversation',
        target_id: activeConv.id,
        reason: 'Suspicious or non-compliant communication',
      });
      setFeedbackNotice(`Conversation reported to moderation.`);
      setTimeout(() => setFeedbackNotice(null), 3000);
    }
  };

  const filteredConversations = conversations.filter((c) => {
    const name = c.buyer_id === user?.id ? c.seller?.full_name : c.buyer?.full_name;
    const title = c.product?.title || '';
    const q = searchTerm.toLowerCase();
    return (name && name.toLowerCase().includes(q)) || title.toLowerCase().includes(q);
  });

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 text-center space-y-3">
        <MessageSquare className="w-8 h-8 text-[#D97745] mx-auto" />
        <h2 className="text-base font-bold text-[#242B32]">Sign In Required</h2>
        <p className="text-xs text-stone-500">
          Sign in to view your messages and chat with sellers.
        </p>
        <Link
          href="/auth/login"
          className="inline-block bg-[#D97745] text-white font-bold text-xs px-5 py-2 rounded-lg"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-2 sm:py-4">
      {feedbackNotice && (
        <div className="mb-2 p-2.5 rounded-lg bg-amber-50 text-xs text-amber-900 flex items-center justify-between">
          <span>{feedbackNotice}</span>
          <button onClick={() => setFeedbackNotice(null)}>
            <X className="w-4 h-4 text-amber-700" />
          </button>
        </div>
      )}

      {/* Flat Open Chat Interface (No outer boxed card!) */}
      <div className="border border-stone-200 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100dvh-13rem)] sm:h-[calc(100dvh-9rem)] min-h-[460px]">
        {/* Left Column: Conversations List */}
        <div
          className={`md:col-span-4 border-r border-stone-200 flex-col h-full bg-[#FAF8F5] ${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Header & Search */}
          <div className="p-2.5 border-b border-stone-200 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-[#242B32]">Messages</span>
              <span className="text-[10px] text-stone-500">
                {conversations.length}
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Search chats..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs p-1.5 pl-6 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-[#FAF8F5]"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {loading ? (
              <div className="p-4 text-center text-xs text-stone-400">Loading...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-stone-500 space-y-1">
                <MessageSquare className="w-6 h-6 text-stone-300 mx-auto" />
                <p>No messages yet.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const partner = conv.buyer_id === user.id ? conv.seller : conv.buyer;
                const isSelected = conv.id === activeConvId;

                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setActiveConvId(conv.id);
                      setMobileShowChat(true);
                    }}
                    className={`w-full text-left p-2.5 transition-colors flex items-start gap-2.5 hover:bg-white ${
                      isSelected ? 'bg-white border-l-4 border-[#D97745]' : ''
                    }`}
                  >
                    <img
                      src={
                        partner?.avatar_url ||
                        'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'
                      }
                      alt={partner?.full_name || 'Member'}
                      className="w-8 h-8 rounded-full object-cover shrink-0 border border-stone-200"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-semibold text-[#242B32] truncate">
                          {partner?.full_name || 'Seller'}
                        </span>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {formatDate(conv.last_message_at)}
                        </span>
                      </div>

                      {conv.product && (
                        <span className="text-[10px] text-[#D97745] block truncate font-medium">
                          {conv.product.title}
                        </span>
                      )}

                      <p className="text-[11px] text-stone-500 truncate mt-0.5">
                        {conv.last_message_preview || 'New message'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Conversation Thread */}
        <div
          className={`md:col-span-8 flex-col h-full bg-white ${
            mobileShowChat ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeConv && otherUser ? (
            <>
              {/* Compact One-Row Header: back, avatar, name, then item and price underneath */}
              <div className="p-2.5 px-3 bg-white border-b border-stone-200 flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="md:hidden p-1 rounded hover:bg-stone-100 text-stone-600 shrink-0"
                    title="Back to conversations"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <img
                    src={
                      otherUser.avatar_url ||
                      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'
                    }
                    alt={otherUser.full_name}
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-stone-200"
                  />

                  <div className="min-w-0">
                    <h3 className="font-bold text-xs sm:text-sm text-[#242B32] leading-tight truncate">
                      {otherUser.full_name}
                    </h3>
                    {activeConv.product && (
                      <p className="text-[11px] text-stone-600 truncate mt-0.5">
                        <Link
                          href={`/listings/${activeConv.product.id}`}
                          className="hover:text-[#D97745] hover:underline"
                        >
                          {activeConv.product.title}
                        </Link>
                        <span className="mx-1">•</span>
                        <span className="font-bold text-[#D97745]">
                          {formatCurrency(activeConv.product.price)}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="relative shrink-0 ml-2">
                  <button
                    onClick={() => setIsOptionsOpen(!isOptionsOpen)}
                    className="p-1 rounded text-stone-400 hover:text-stone-700"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>

                  {isOptionsOpen && (
                    <div className="absolute right-0 mt-1 w-36 bg-white border border-stone-200 rounded-lg shadow-md py-1 z-30 text-xs">
                      <button
                        onClick={handleReportConversation}
                        className="w-full text-left px-3 py-1.5 text-stone-700 hover:bg-stone-50"
                      >
                        Report Chat
                      </button>
                      <button
                        onClick={handleBlockUser}
                        className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50"
                      >
                        Block User
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-3.5 space-y-2 bg-[#FAF8F5]/30">
                {/* Safety Note: Plain centred text, NOT a bordered pill */}
                <p className="text-[11px] text-stone-500 text-center my-1.5">
                  Always arrange meetups in public areas and inspect before payment.
                </p>

                {messages.map((msg) => {
                  const isMine = msg.sender_id === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-xl px-3 py-1.5 text-xs leading-relaxed ${
                          isMine
                            ? 'bg-[#D97745] text-white rounded-br-none'
                            : 'bg-white text-[#242B32] border border-stone-200 rounded-bl-none'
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
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input: Kept fully visible above mobile bottom nav */}
              <form
                onSubmit={handleSendMessage}
                className="p-2 sm:p-2.5 bg-white border-t border-stone-200 flex items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  className="flex-1 text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
                <button
                  type="submit"
                  disabled={!newMessageText.trim()}
                  className="bg-[#D97745] hover:bg-[#C26332] text-white p-2 rounded-lg font-bold transition-colors disabled:opacity-40 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-stone-400">
              <MessageSquare className="w-8 h-8 text-stone-300 mb-1" />
              <p className="text-xs text-stone-500">
                Select a conversation to view messages.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
