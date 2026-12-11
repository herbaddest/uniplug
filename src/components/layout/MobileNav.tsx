'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Home, Grid, PlusCircle, MessageSquare, User } from 'lucide-react';

function MobileNavContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Bottom nav ONLY on Home, Categories, category pages, Search, Messages list and Account
  const isHome = pathname === '/';
  const isCategories = pathname === '/categories' || pathname.startsWith('/categories/');
  const isSearch = pathname === '/search' || pathname.startsWith('/search');
  const isMessagesList = pathname === '/messages' && !searchParams.get('id');
  const isAccount = pathname === '/dashboard' || pathname.startsWith('/dashboard');

  const shouldShow = isHome || isCategories || isSearch || isMessagesList || isAccount;

  if (!shouldShow) {
    return null;
  }

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Categories', href: '/categories', icon: Grid },
    { label: 'Sell', href: '/sell', icon: PlusCircle, isPrimary: true },
    { label: 'Messages', href: '/messages', icon: MessageSquare },
    { label: 'Account', href: '/dashboard', icon: User },
  ];

  return (
    <div className="mobile-bottom-bar md:hidden fixed bottom-0 left-0 right-0 z-40 w-full max-w-full bg-white border-t border-stone-200 py-1 px-1 sm:px-2 flex items-center justify-around shadow-lg">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === '/'
            ? pathname === '/'
            : pathname.startsWith(item.href);

        if (item.isPrimary) {
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center justify-center -mt-2 group"
            >
              <div className="w-9 h-9 rounded-full bg-[#D97745] text-white flex items-center justify-center shadow-md active:scale-90 transition-transform">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-semibold text-[#D97745] mt-0.5">
                {item.label}
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center py-0.5 px-2 transition-colors ${
              isActive ? 'text-[#D97745] font-semibold' : 'text-stone-500 hover:text-[#242B32]'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[11px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

export default function MobileNav() {
  return (
    <Suspense fallback={null}>
      <MobileNavContent />
    </Suspense>
  );
}
