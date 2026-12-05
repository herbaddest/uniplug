'use client';

import React, { useState, useRef, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  Search,
  MessageSquare,
  User,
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

function NavbarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-8 h-8 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-sm">
              UP
            </div>
            <span className="font-bold text-sm sm:text-base text-white tracking-tight">
              UniPlug <span className="text-[#E5B94B] font-semibold text-xs ml-1 px-2 py-0.5 rounded bg-stone-800 border border-stone-700">Admin Portal</span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white px-3 py-1.5 rounded-lg border border-stone-700 hover:border-stone-500 transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-[#D97745]" />
              <span>Exit to Marketplace</span>
            </Link>

            {user && (
              <span className="text-xs font-semibold text-stone-400 hidden sm:inline border-l border-stone-700 pl-3">
                {user.full_name}
              </span>
            )}
          </div>
        </div>
      </header>
    );
  }

  // 2. PAGES WITH DEDICATED COMPACT HEADERS (Just back arrow & short title inside page):
  // Login, Sign up, Sell, Edit, Chat, Listing detail, Terms, Privacy, Safety, Seller profile
  const isMinimalPage =
    pathname.startsWith('/auth/') ||
    pathname.startsWith('/sell') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/safety') ||
    pathname.startsWith('/sellers/') ||
    (pathname.startsWith('/listings/') && !pathname.includes('/edit')) ||
    pathname.includes('/edit') ||
    (pathname === '/messages' && Boolean(searchParams.get('id')));

  if (isMinimalPage) {
    return null;
  }

  // 3. DEDICATED MESSAGES LIST HEADER
  if (pathname === '/messages' && !searchParams.get('id')) {
    return (
      <header className="sticky top-0 z-40 w-full bg-white border-b border-stone-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
              title="Back to Marketplace"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-xs">
                UP
              </div>
              <span className="font-bold text-sm text-[#242B32]">
                Uni<span className="text-[#D97745]">Plug</span>
                <span className="text-stone-400 font-normal text-xs ml-1.5">/ Messages</span>
              </span>
            </Link>
          </div>

          <Link
            href="/"
            className="text-xs font-semibold text-stone-600 hover:text-[#D97745] px-2.5 py-1 rounded-lg border border-stone-200 transition-colors"
          >
            Marketplace
          </Link>
        </div>
      </header>
    );
  }

  // 4. DEDICATED ACCOUNT TOPBAR (`/dashboard`)
  if (pathname.startsWith('/dashboard')) {
    return (
      <header className="sticky top-0 z-40 w-full bg-white border-b border-stone-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
              title="Back to Marketplace"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-xs">
                UP
              </div>
              <span className="font-bold text-sm text-[#242B32]">
                Uni<span className="text-[#D97745]">Plug</span>
                <span className="text-stone-400 font-normal text-xs ml-1.5">/ Account</span>
              </span>
            </Link>
          </div>

          <Link
            href="/"
            className="text-xs font-semibold text-stone-600 hover:text-[#D97745] px-2.5 py-1 rounded-lg border border-stone-200 transition-colors"
          >
            Marketplace
          </Link>
        </div>
      </header>
    );
  }

  // 5. PUBLIC MARKETPLACE HEADER (Home, Categories, Category pages, Search)
  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-2xs border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-3 sm:gap-6">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <div className="w-9 h-9 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-lg shadow-xs group-hover:bg-[#C26332] transition-colors">
              UP
            </div>
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-bold tracking-tight text-[#242B32] leading-none">
                Uni<span className="text-[#D97745]">Plug</span>
              </span>
              <span className="text-[10px] font-medium text-stone-500 mt-0.5">
                The Campus Plug
              </span>
            </div>
          </Link>

          {/* Search Bar */}
          <div className="relative flex-1 max-w-xl hidden md:block">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border border-[#D97745] rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#D97745]/20 shadow-xs"
            >
              <input
                type="text"
                placeholder="Search goods and services"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-2 px-3 text-xs sm:text-sm text-[#242B32] placeholder-stone-500 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#D97745] hover:bg-[#C26332] text-white px-4 py-2 font-semibold text-xs flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>
            </form>
          </div>

          {/* Header Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Messages Shortcut (Desktop only; on mobile it's in bottom nav) */}
            <Link
              href="/messages"
              className="hidden sm:flex relative p-2 text-[#242B32] hover:text-[#D97745] transition-colors rounded-lg hover:bg-stone-50"
              title="Messages"
            >
              <MessageSquare className="w-5 h-5" />
              <span className="absolute top-1 right-1 bg-[#E5B94B] text-[#242B32] text-[9px] font-bold rounded-full h-3.5 w-3.5 flex items-center justify-center">
                1
              </span>
            </Link>

            {/* Account Menu (Dropdown: Profile, My Listings, Saved Items, Settings, Privacy & Security, Logout) */}
            <div ref={menuRef} className="relative">
              {isAuthenticated && user ? (
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-stone-100 transition-colors border border-stone-200"
                >
                  <img
                    src={
                      user.avatar_url ||
                      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=80&q=80'
                    }
                    alt={user.full_name}
                    className="w-7 h-7 rounded-full object-cover border border-stone-300"
                  />
                  <span className="text-xs font-bold text-[#242B32] hidden lg:inline max-w-[90px] truncate">
                    {user.full_name.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3 h-3 text-stone-500" />
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#242B32] hover:text-[#D97745] border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </Link>
              )}

              {/* Exact Account Menu Structure: Profile, My Listings, Saved Items, Settings, Privacy & Security, Logout */}
              {isUserMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-stone-200 rounded-xl shadow-xl py-2 z-50 text-xs">
                  <div className="px-4 py-2 border-b border-stone-100">
                    <p className="font-bold text-[#242B32] truncate">{user.full_name}</p>
                    <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/dashboard?tab=profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8]"
                    >
                      <User className="w-4 h-4 text-stone-400" />
                      <span>Profile</span>
                    </Link>
                    <Link
                      href="/dashboard?tab=listings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8]"
                    >
                      <Package className="w-4 h-4 text-stone-400" />
                      <span>My Listings</span>
                    </Link>
                    <Link
                      href="/dashboard?tab=saved"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8]"
                    >
                      <Heart className="w-4 h-4 text-stone-400" />
                      <span>Saved Items</span>
                    </Link>
                    <Link
                      href="/dashboard?tab=settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8]"
                    >
                      <Settings className="w-4 h-4 text-stone-400" />
                      <span>Settings</span>
                    </Link>
                    <Link
                      href="/dashboard?tab=security"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8]"
                    >
                      <Shield className="w-4 h-4 text-stone-400" />
                      <span>Privacy & Security</span>
                    </Link>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2 text-[#D97745] font-bold hover:bg-[#F6F1E8] border-t border-stone-100"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        <span>Admin Console</span>
                      </Link>
                    )}
                  </div>

                  <div className="border-t border-stone-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Sell Button */}
            <Link
              href="/sell"
              className="hidden md:flex bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs px-3.5 py-2 rounded-lg items-center gap-1.5 shadow-xs transition-colors shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Sell an Item</span>
            </Link>
          </div>
        </div>

        {/* Compact Mobile Search Bar (Only on public shopping routes!) */}
        <div className="mt-2 md:hidden">
          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search goods and services"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-1.5 pl-8 pr-3 text-xs bg-stone-100 border border-stone-200 rounded-lg text-[#242B32] placeholder-stone-500 focus:bg-white focus:outline-none focus:border-[#D97745]"
              />
              <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              className="ml-2 bg-[#D97745] text-white text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0"
            >
              Search
            </button>
          </form>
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
