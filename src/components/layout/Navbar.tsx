'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import SearchSuggest from '@/components/search/SearchSuggest';
import {
  Search,
  MessageSquare,
  PlusCircle,
  ChevronDown,
  LogOut,
  Package,
  Settings,
  ShieldAlert,
  ArrowLeft,
  Store,
  Heart,
  Shield,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import UserAvatar from '@/components/ui/UserAvatar';

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const mobileLogo = <img src="/brand/uniplug-mark.png" alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-lg md:hidden" />;

  // Close menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push('/search');
    }
  };

  // 1. DEDICATED ADMIN HEADER
  if (pathname.startsWith('/admin')) {
    return (
      <header className="sticky top-0 z-40 w-full bg-[#242B32] text-white border-b border-stone-800 shadow-xs">
        <div className="w-full max-w-screen-sm md:max-w-3xl mx-auto px-4 py-2.5 flex items-center justify-between min-w-0">
          <Link href="/" className="flex items-center gap-2 group">
            {mobileLogo}
            <div className="hidden w-8 h-8 rounded-lg bg-[#D97745] items-center justify-center text-white font-black text-sm md:flex">
              UP
            </div>
            <span className="font-bold text-sm sm:text-base text-white tracking-tight">
              UniPlug <span className="text-[#E5B94B] font-semibold text-xs ml-1 px-2 py-0.5 rounded bg-stone-800 border border-stone-700">Admin</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white px-3 py-1.5 rounded-lg border border-stone-700 hover:border-stone-500 transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-[#D97745]" />
              <span>Marketplace</span>
            </Link>

            {user && (
              <span className="text-xs font-semibold text-stone-400 hidden md:inline border-l border-stone-700 pl-3">
                {user.full_name}
              </span>
            )}
          </div>
        </div>
      </header>
    );
  }

  // 2. PAGES WITH COMPACT/INTERNAL HEADERS:
  // Login, Sign up, Sell, Edit, Chat, Listing detail, Terms, Privacy, Safety, Seller profile, Messages list, Account/Dashboard
  const isMinimalPage =
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/sell') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/safety') ||
    pathname.startsWith('/sellers/') ||
    pathname.startsWith('/messages') ||
    pathname.startsWith('/dashboard') ||
    (pathname.startsWith('/listings/') && !pathname.includes('/edit')) ||
    pathname.includes('/edit');

  if (isMinimalPage) {
    return null;
  }

  // 3. PUBLIC MARKETPLACE HEADER (Home, Categories, Category pages, Search)
  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-2xs border-b border-stone-200">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-3 py-2 max-md:px-[var(--mobile-page-inset)] max-md:py-1.5 md:px-6 md:py-3 lg:px-8">
        <div className="flex items-center justify-between gap-2 md:gap-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            {mobileLogo}
            <div className="hidden w-9 h-9 rounded-lg bg-[#D97745] items-center justify-center text-white font-black text-lg shadow-xs group-hover:bg-[#C26332] transition-colors md:flex">
              UP
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold leading-none tracking-tight text-[#242B32] max-md:text-[16px] md:text-xl">
                Uni<span className="text-[#D97745]">Plug</span>
              </span>
              <span className="mobile-secondary mt-0.5 text-xs font-medium text-stone-500 md:text-[10px]">
                The Campus Plug
              </span>
            </div>
          </Link>

          {/* Desktop Search Bar with Suggestions */}
          <div className="relative flex-1 max-w-xl hidden md:block">
            <SearchSuggest />
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Messages Shortcut (Desktop only) */}
            <Link
              href="/messages"
              className="hidden md:flex relative p-2 text-[#242B32] hover:text-[#D97745] transition-colors rounded-lg hover:bg-stone-50"
              title="Messages"
            >
              <MessageSquare className="w-5 h-5" />
            </Link>

            {/* Account Menu */}
            <div ref={menuRef} className="relative">
              {isAuthenticated && user ? (
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-stone-100 transition-colors border border-stone-200 max-md:p-0.5"
                >
                  <UserAvatar
                    name={user.full_name}
                    avatarKey={user.avatar_key}
                    avatarUrl={user.avatar_url}
                    size="w-7 h-7 max-md:w-8 max-md:h-8"
                    textSize="text-[10px]"
                  />
                  <span className="text-xs font-bold text-[#242B32] hidden lg:inline max-w-[90px] truncate">
                    {user.full_name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500 hidden sm:block" />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className="mobile-action text-xs font-bold text-stone-700 hover:text-[#D97745] px-2.5 py-1.5 rounded-lg border border-stone-200 hover:border-stone-300 transition-colors"
                  >
                    Sign In
                  </Link>
                </div>
              )}

              {/* User Dropdown */}
              {isUserMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-[#E3DAC9] py-1 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-150">
                  <div className="px-3 py-2 border-b border-stone-100 flex items-center gap-2">
                    <UserAvatar
                      name={user.full_name}
                      avatarKey={user.avatar_key}
                      avatarUrl={user.avatar_url}
                      size="w-8 h-8"
                      textSize="text-xs"
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-[#242B32] truncate text-xs">{user.full_name}</p>
                      <p className="text-[11px] text-stone-500 truncate">{user.email}</p>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/dashboard"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-[#FAF8F5] hover:text-[#D97745]"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>My Listings</span>
                    </Link>

                    <Link
                      href="/dashboard?tab=saved"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-[#FAF8F5] hover:text-[#D97745]"
                    >
                      <Heart className="w-3.5 h-3.5" />
                      <span>Saved Items</span>
                    </Link>

                    <Link
                      href="/dashboard?tab=settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-[#FAF8F5] hover:text-[#D97745]"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>Settings</span>
                    </Link>

                    <Link
                      href="/dashboard?tab=security"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-1.5 text-stone-700 hover:bg-[#FAF8F5] hover:text-[#D97745]"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Privacy & Security</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-3 py-1.5 text-[#D97745] font-bold hover:bg-[#FAF8F5]"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Admin Portal</span>
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-stone-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-1.5 text-red-600 hover:bg-red-50 text-left font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Sell Button */}
            <Link
              href="/sell"
              className="hidden md:flex bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs px-3.5 py-2 rounded-lg items-center gap-1.5 shadow-xs transition-colors shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Sell an Item</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar with Suggestions */}
        <div className="mt-1.5 md:hidden">
          <SearchSuggest compact />
        </div>
      </div>
    </header>
  );
}

export default function Navbar() {
  return (
    <Suspense fallback={null}>
      <NavbarContent />
    </Suspense>
  );
}
