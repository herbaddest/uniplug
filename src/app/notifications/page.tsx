'use client';

import React from 'react';
import Link from 'next/link';
import { Bell, Check, MessageSquare, AlertCircle, Sparkles, CheckCircle2, ArrowLeft } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { useNotifications } from '@/context/notification-context';
import { useAuth } from '@/context/auth-context';

export default function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated || !user) {
    return (
      <div className="mobile-page mobile-stack max-w-md mx-auto my-16 p-8 bg-white border border-[#E3DAC9] rounded-2xl text-center space-y-4 max-md:my-3">
        <Bell className="w-12 h-12 text-[#D97745] mx-auto" />
        <h2 className="mobile-page-title text-xl font-bold text-[#242B32]">Sign In Required</h2>
        <p className="text-xs text-stone-500">
          Sign in to view your account notifications, new message alerts, and listing updates.
        </p>
        <Link
          href="/auth/login"
          className="mobile-action inline-block bg-[#D97745] text-white font-bold text-xs px-6 py-2.5 rounded-lg"
        >
          Sign In Now
        </Link>
      </div>
    );
  }

  return (
    <div className="mobile-page mobile-stack w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 pb-24 md:pb-8 min-w-0">
      <div className="flex items-center justify-between pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Back to Dashboard"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#D97745] mb-0.5">
              <Bell className="w-4 h-4" />
              <span>Activity Feed</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#242B32]">
              Notifications {unreadCount > 0 && `(${unreadCount} Unread)`}
            </h1>
          </div>
        </div>

        {notifications.length > 0 && (
          <button
            onClick={markAllAsRead}
            className="text-xs font-bold text-[#D97745] hover:underline flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Mark all as read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="py-12 text-center text-xs text-stone-600">
          <Bell className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <h3 className="font-bold text-sm text-[#242B32] mb-1">No notifications</h3>
          <p className="text-stone-600">
            You are all caught up! Updates, enquiries, and alerts will appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-stone-200/80">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markAsRead(notif.id)}
              className={`py-3 flex items-start gap-3 cursor-pointer transition-colors ${
                notif.is_read ? 'opacity-85' : 'bg-[#FAF8F5]/60'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  notif.type === 'message'
                    ? 'bg-blue-100 text-blue-700'
                    : notif.type === 'enquiry'
                    ? 'bg-[#D97745]/15 text-[#D97745]'
                    : notif.type === 'announcement'
                    ? 'bg-[#E5B94B]/20 text-[#242B32]'
                    : 'bg-emerald-100 text-emerald-700'
                }`}
              >
                {notif.type === 'message' && <MessageSquare className="w-4 h-4" />}
                {notif.type === 'enquiry' && <Sparkles className="w-4 h-4" />}
                {notif.type === 'announcement' && <AlertCircle className="w-4 h-4" />}
                {notif.type === 'listing_status' && <CheckCircle2 className="w-4 h-4" />}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between mb-0.5">
                  <h4 className="text-xs font-bold text-[#242B32]">{notif.title}</h4>
                  <span className="text-[10px] text-stone-500">
                    {formatDate(notif.created_at)}
                  </span>
                </div>
                <p className="text-xs text-stone-700 leading-relaxed">{notif.message}</p>
                {notif.link && (
                  <Link
                    href={notif.link}
                    className="inline-block mt-1 text-[11px] font-semibold text-[#D97745] hover:underline"
                  >
                    View Details →
                  </Link>
                )}
              </div>

              {!notif.is_read && (
                <div className="w-2 h-2 rounded-full bg-[#D97745] shrink-0 mt-2" />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
