'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Grid, PlusCircle, MessageSquare, User } from 'lucide-react';

export default function MobileNav() {
  const pathname = usePathname();

  // Hide on Admin
  if (pathname.startsWith('/admin')) {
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
    <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-[#E3DAC9] py-1 px-2 flex items-center justify-around shadow-lg">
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
              className="flex flex-col items-center justify-center -mt-4 group"
            >
              <div className="w-11 h-11 rounded-full bg-[#D97745] text-white flex items-center justify-center shadow-md active:scale-90 transition-transform">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-bold text-[#D97745] mt-0.5">
                {item.label}
              </span>
            </Link>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center py-1 px-2 transition-colors ${
              isActive ? 'text-[#D97745] font-bold' : 'text-stone-500 hover:text-[#242B32]'
            }`}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] mt-0.5">{item.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
