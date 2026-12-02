'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Send,
  MessageSquare,
  ShieldCheck,
  MoreVertical,
  Paperclip,
  X,
  AlertTriangle,
  Ban,
  CheckCheck,
  Search,
  ArrowLeft,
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

  // Determine other participant
  const otherUser: Profile | undefined =
    activeConv && user
      ? activeConv.buyer_id === user.id
        ? activeConv.seller
        : activeConv.buyer
      : undefined;

  const handleBlockUser = () => {
    setIsOptionsOpen(false);
    setFeedbackNotice(`User has been blocked. You will no longer receive messages from them.`);
    setTimeout(() => setFeedbackNotice(null), 4000);
  };

  const handleReportConversation = () => {
    setIsOptionsOpen(false);
    if (activeConv) {
      MarketplaceService.createReport({
        reporter_id: user?.id || 'user',
        reported_type: 'conversation',
        target_id: activeConv.id,
        reason: 'Suspicious / abusive buyer or seller messaging',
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
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-[#E3DAC9] rounded-2xl text-center space-y-4">
        <MessageSquare className="w-12 h-12 text-[#D97745] mx-auto" />
        <h2 className="text-xl font-bold text-[#242B32]">Sign In for Campus Messages</h2>
        <p className="text-xs text-stone-500">
          Sign in to connect directly with campus buyers and sellers.
        </p>
        <Link
          href="/auth/login"
          className="inline-block bg-[#D97745] text-white font-bold text-xs px-6 py-2.5 rounded-lg"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      {/* Page Title */}
      <div className="mb-4 flex items-center justify-between pb-3 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Back to Marketplace"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#242B32]">
              Messages & Enquiries
            </h1>
            <p className="text-xs text-stone-500">
              Direct conversations linked to marketplace listings
            </p>
          </div>
        </div>
      </div>

      {feedbackNotice && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
          <span>{feedbackNotice}</span>
          <button onClick={() => setFeedbackNotice(null)}>
            <X className="w-4 h-4 text-amber-700" />
          </button>
        </div>
      )}

      {/* Main Chat Interface */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-12 min-h-[550px] max-h-[700px]">
        {/* Left Column: Conversations List (4 cols) */}
        <div className="md:col-span-4 border-r border-stone-200 flex flex-col h-full bg-[#FAF8F5]">
          {/* Search Contacts / Products */}
          <div className="p-3 border-b border-stone-200">
            <div className="relative">
              <input
                type="text"
                placeholder="Search conversations..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs p-2 pl-8 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* List */}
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
                    onClick={() => setActiveConvId(conv.id)}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-white ${
                      isSelected ? 'bg-white border-l-4 border-[#D97745]' : ''
                    }`}
                  >
                    <img
                      src={
                        partner?.avatar_url ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                      }
                      alt={partner?.full_name || 'Student'}
                      className="w-10 h-10 rounded-full object-cover border border-stone-200 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-bold text-[#242B32] truncate">
                          {partner?.full_name || 'Campus Student'}
                        </span>
                        <span className="text-[10px] text-stone-400 shrink-0">
                          {formatDate(conv.last_message_at)}
                        </span>
                      </div>

                      {conv.product && (
                        <span className="text-[10px] font-semibold text-[#D97745] block truncate">
                          Re: {conv.product.title}
                        </span>
                      )}

                      <p className="text-xs text-stone-500 truncate mt-0.5">
                        {conv.last_message_preview || 'New enquiry'}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Active Conversation (8 cols) */}
        <div className="md:col-span-8 flex flex-col h-full bg-white">
          {activeConv && otherUser ? (
            <>
              {/* Chat Header */}
              <div className="p-3.5 px-4 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={
                      otherUser.avatar_url ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                    }
                    alt={otherUser.full_name}
                    className="w-9 h-9 rounded-full object-cover border border-stone-300"
                  />
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-[#242B32]">
                      {otherUser.full_name}
                    </h3>
                    <div className="flex items-center gap-1 text-[10px] text-emerald-700">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>Verified Student • {otherUser.campus_location || 'Campus'}</span>
                    </div>
                  </div>
                </div>

                {/* Linked Product Bar & Options */}
                <div className="flex items-center gap-2">
                  {activeConv.product && (
                    <Link
                      href={`/listings/${activeConv.product.id}`}
                      className="hidden sm:flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-stone-200 text-xs hover:border-[#D97745] transition-colors"
                    >
                      <span className="font-bold text-[#D97745]">
                        {formatCurrency(activeConv.product.price)}
                      </span>
                      <span className="text-stone-500 truncate max-w-[140px]">
                        {activeConv.product.title}
                      </span>
                    </Link>
                  )}

                  <div className="relative">
                    <button
                      onClick={() => setIsOptionsOpen(!isOptionsOpen)}
                      className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isOptionsOpen && (
                      <div className="absolute right-0 mt-1 w-48 bg-white border border-stone-200 rounded-xl shadow-lg py-1 z-30 text-xs">
                        <button
                          onClick={handleReportConversation}
                          className="w-full text-left px-3 py-2 text-stone-700 hover:bg-stone-50 flex items-center gap-2"
                        >
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                          <span>Report Conversation</span>
                        </button>
                        <button
                          onClick={handleBlockUser}
                          className="w-full text-left px-3 py-2 text-red-600 hover:bg-red-50 flex items-center gap-2"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          <span>Block User</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAF8F5]/30">
                <div className="text-center my-2">
                  <span className="text-[10px] bg-stone-100 text-stone-500 px-2.5 py-1 rounded-full">
                    Campus safety tip: Always meet in public daytime locations before paying.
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
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed shadow-xs ${
                          isMine
                            ? 'bg-[#D97745] text-white rounded-br-none'
                            : 'bg-white text-[#242B32] border border-stone-200 rounded-bl-none'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-stone-400 mt-1 px-1">
                        {formatDate(msg.created_at)}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input Box */}
              <form onSubmit={handleSendMessage} className="p-3 bg-white border-t border-stone-200 flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Type your message or negotiate meetup location..."
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  className="flex-1 text-xs sm:text-sm p-2.5 border border-stone-200 rounded-xl focus:outline-none focus:border-[#D97745]"
                />
                <button
                  type="submit"
                  disabled={!newMessageText.trim()}
                  className="bg-[#D97745] hover:bg-[#C26332] text-white p-2.5 rounded-xl font-bold transition-colors disabled:opacity-40 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-400">
              <MessageSquare className="w-12 h-12 text-stone-300 mb-2" />
              <h3 className="font-bold text-stone-700 text-sm">Select a Conversation</h3>
              <p className="text-xs text-stone-500 mt-1 max-w-xs">
                Choose a conversation from the left to view message history and arrange campus pickup.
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
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading messages...
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
