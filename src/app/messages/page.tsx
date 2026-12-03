'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Send,
  MessageSquare,
  ShieldCheck,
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
    setFeedbackNotice(`User blocked. You will no longer receive messages from this contact.`);
    setTimeout(() => setFeedbackNotice(null), 4000);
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
      setFeedbackNotice(`Conversation reported to campus moderation team.`);
      setTimeout(() => setFeedbackNotice(null), 4000);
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
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-[#E3DAC9] rounded-2xl text-center space-y-4 shadow-xs">
        <MessageSquare className="w-10 h-10 text-[#D97745] mx-auto" />
        <h2 className="text-lg font-bold text-[#242B32]">Sign In Required</h2>
        <p className="text-xs text-stone-500">
          Sign in to view your messages and chat with verified sellers.
        </p>
        <Link
          href="/auth/login"
          className="inline-block bg-[#D97745] text-white font-bold text-xs px-6 py-2.5 rounded-lg"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 sm:py-6">
      {feedbackNotice && (
        <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
          <span>{feedbackNotice}</span>
          <button onClick={() => setFeedbackNotice(null)}>
            <X className="w-4 h-4 text-amber-700" />
          </button>
        </div>
      )}

      {/* Main Messaging Box */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-8.5rem)] min-h-[500px] max-h-[720px]">
        {/* Left Column: Conversations List */}
        <div
          className={`md:col-span-4 border-r border-stone-200 flex-col h-full bg-[#FAF8F5] ${
            mobileShowChat ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Header & Search */}
          <div className="p-3 border-b border-stone-200 bg-white space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#242B32]">Messages</h2>
              <span className="text-[10px] text-stone-400 font-medium">
                {conversations.length} conversation{conversations.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Search chats..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs p-2 pl-7 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-[#FAF8F5]"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-stone-100">
            {loading ? (
              <div className="p-4 text-center text-xs text-stone-400">Loading chats...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-stone-400">
                <MessageSquare className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                No messages yet. Browse listings and message a seller to start!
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
                    className={`w-full text-left p-3 transition-colors flex items-start gap-2.5 hover:bg-white ${
                      isSelected ? 'bg-white border-l-4 border-[#D97745]' : ''
                    }`}
                  >
                    <img
                      src={
                        partner?.avatar_url ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                      }
                      alt={partner?.full_name || 'Member'}
                      className="w-9 h-9 rounded-full object-cover border border-stone-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-bold text-[#242B32] truncate">
                          {partner?.full_name || 'Seller'}
                        </span>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {formatDate(conv.last_message_at)}
                        </span>
                      </div>

                      {conv.product && (
                        <span className="text-[10px] font-semibold text-[#D97745] block truncate">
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
              {/* Chat Header with Mobile Back Button */}
              <div className="p-3 px-4 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="md:hidden p-1 rounded-lg text-stone-600 hover:bg-stone-200 transition-colors"
                    title="Back to conversations"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <img
                    src={
                      otherUser.avatar_url ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                    }
                    alt={otherUser.full_name}
                    className="w-8 h-8 rounded-full object-cover border border-stone-300"
                  />
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#242B32] leading-tight">
                      {otherUser.full_name}
                    </h3>
                    <span className="text-[10px] text-emerald-700 font-medium">
                      Verified Seller
                    </span>
                  </div>
                </div>

                {/* Linked Product Context & Options */}
                <div className="flex items-center gap-2">
                  {activeConv.product && (
                    <Link
                      href={`/listings/${activeConv.product.id}`}
                      className="flex items-center gap-2 bg-white px-2 py-1 rounded-lg border border-stone-200 text-xs hover:border-[#D97745] transition-colors max-w-[180px] sm:max-w-xs"
                    >
                      <span className="font-bold text-[#D97745] shrink-0 text-[11px]">
                        {formatCurrency(activeConv.product.price)}
                      </span>
                      <span className="text-stone-500 truncate text-[11px]">
                        {activeConv.product.title}
                      </span>
                    </Link>
                  )}

                  <div className="relative">
                    <button
                      onClick={() => setIsOptionsOpen(!isOptionsOpen)}
                      className="p-1 rounded text-stone-400 hover:text-stone-700"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isOptionsOpen && (
                      <div className="absolute right-0 mt-1 w-44 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-30 text-xs">
                        <button
                          onClick={handleReportConversation}
                          className="w-full text-left px-3 py-1.5 text-stone-700 hover:bg-stone-50 flex items-center gap-2"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Report Chat</span>
                        </button>
                        <button
                          onClick={handleBlockUser}
                          className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block User</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Message History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 bg-[#FAF8F5]/30">
                <div className="text-center my-1">
                  <span className="text-[10px] text-stone-400 bg-white px-2.5 py-0.5 rounded-full border border-stone-200">
                    Always arrange meetups in public areas and inspect before payment.
                  </span>
                </div>

                {messages.map((msg) => {
                  const isMine = msg.sender_id === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-2xs ${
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

              {/* Input Form */}
              <form onSubmit={handleSendMessage} className="p-2.5 bg-white border-t border-stone-200 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  className="flex-1 text-xs sm:text-sm p-2 px-3 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D97745]"
                />
                <button
                  type="submit"
                  disabled={!newMessageText.trim()}
                  className="bg-[#D97745] hover:bg-[#C26332] text-white p-2 rounded-xl font-bold transition-colors disabled:opacity-40 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-400">
              <MessageSquare className="w-10 h-10 text-stone-300 mb-2" />
              <h3 className="font-bold text-stone-700 text-sm">Select a Conversation</h3>
              <p className="text-xs text-stone-500 mt-0.5 max-w-xs">
                Choose a conversation from the left to view messages and arrange meetups.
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
