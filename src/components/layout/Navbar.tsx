'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search,
  Heart,
  MessageSquare,
  User,
  PlusCircle,
  MapPin,
  ShieldCheck,
  ChevronDown,
  LogOut,
  LayoutDashboard,
  Package,
  Settings,
  ShieldAlert,
  ArrowLeft,
  Store,
} from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useWishlist } from '@/context/wishlist-context';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, logout, switchUser, availableUsers } = useAuth();
  const { wishlistCount } = useWishlist();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSuggestionsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSuggestionsOpen(false);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    router.push(`/search?${params.toString()}`);
  };

  const sampleSuggestions = [
    'HP EliteBook',
    'Casio FX-991EX Calculator',
    'High density mattress',
    'Campus Hoodie',
    'iPhone 12',
    'Ramtons kettle',
    'Study desk',
    'JBL Bluetooth speaker',
  ].filter((item) =>
    searchQuery.trim() ? item.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  // 1. DEDICATED ADMIN HEADER (Completely separates Admin experience)
  if (pathname.startsWith('/admin')) {
    return (
      <header className="sticky top-0 z-40 w-full bg-[#242B32] text-white border-b border-stone-800 shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-sm">
                UP
              </div>
              <span className="font-bold text-base text-white tracking-tight">
                UniPlug <span className="text-[#E5B94B] font-semibold text-xs ml-1 px-2 py-0.5 rounded bg-stone-800 border border-stone-700">Admin Portal</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs text-stone-300 hover:text-white px-3 py-1.5 rounded-lg border border-stone-700 hover:border-stone-500 transition-colors"
            >
              <Store className="w-3.5 h-3.5 text-[#D97745]" />
              <span>Back to Marketplace</span>
            </Link>

            {user && (
              <div className="flex items-center gap-2 pl-2 border-l border-stone-700 text-xs">
                <img
                  src={user.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80'}
                  alt={user.full_name}
                  className="w-7 h-7 rounded-full object-cover border border-stone-500"
                />
                <span className="font-bold text-white hidden sm:inline">{user.full_name.split(' ')[0]} (Admin)</span>
              </div>
            )}
          </div>
        </div>
      </header>
    );
  }

  // 2. DEDICATED USER DASHBOARD TOPBAR (Separates Dashboard experience)
  if (pathname.startsWith('/dashboard')) {
    return (
      <header className="sticky top-0 z-40 w-full bg-white border-b border-[#E3DAC9] shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-[#D97745] flex items-center justify-center text-white font-black text-sm shadow-xs">
                UP
              </div>
              <span className="font-bold text-base text-[#242B32] tracking-tight">
                Uni<span className="text-[#D97745]">Plug</span>
                <span className="text-stone-400 font-medium text-xs ml-2">/ Dashboard</span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] px-3 py-1.5 rounded-lg border border-stone-200 hover:border-[#D97745] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Marketplace</span>
            </Link>

            <Link
              href="/sell"
              className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Post an Item</span>
            </Link>
          </div>
        </div>
      </header>
    );
  }

  // 3. PUBLIC MARKETPLACE HEADER (Default for visitors and shoppers)
  return (
    <header className="sticky top-0 z-40 w-full bg-white shadow-xs border-b border-[#E3DAC9]">
      {/* Top Utility Bar */}
      <div className="bg-[#242B32] text-xs text-stone-200 py-1.5 px-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#E5B94B]" />
            <span className="font-semibold text-white">Campus:</span>
            <span className="text-stone-300">University of Nairobi (Main Campus & Chiromo)</span>
          </div>
          <div className="hidden sm:flex items-center gap-5 text-stone-300">
            <span className="flex items-center gap-1.5 text-stone-200">
              <ShieldCheck className="w-3.5 h-3.5 text-[#E5B94B]" />
              Safe Community & Campus Trading
            </span>
            <Link href="/safety" className="hover:text-white transition-colors">
              Safety Guidelines
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="max-w-7xl mx-auto px-4 py-3 sm:py-3.5">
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
              <span className="text-[9px] tracking-wider uppercase font-semibold text-stone-400 mt-0.5">
                The Campus Plug
              </span>
            </div>
          </Link>

          {/* Search Bar with Category Selector */}
          <div ref={searchRef} className="relative flex-1 max-w-2xl hidden md:block">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center border border-[#D97745] rounded-lg overflow-hidden bg-white focus-within:ring-2 focus-within:ring-[#D97745]/20 shadow-xs"
            >
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="bg-stone-50 text-xs font-medium text-[#242B32] py-2 px-3 border-r border-stone-200 focus:outline-none cursor-pointer hover:bg-stone-100"
              >
                <option value="">All Categories</option>
                {INITIAL_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Search textbooks, laptops, phones, furniture, mattresses..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSuggestionsOpen(true);
                  }}
                  onFocus={() => setIsSuggestionsOpen(true)}
                  className="w-full py-2 px-3 text-xs sm:text-sm text-[#242B32] placeholder-stone-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="bg-[#D97745] hover:bg-[#C26332] text-white px-5 py-2 font-medium text-xs sm:text-sm flex items-center gap-1.5 transition-colors shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </form>

            {/* Live Search Suggestions Dropdown */}
            {isSuggestionsOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-stone-200 rounded-lg shadow-lg py-2 z-50">
                <div className="px-3 py-1 text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                  Popular Searches Near Campus
                </div>
                {sampleSuggestions.slice(0, 5).map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setSearchQuery(item);
                      setIsSuggestionsOpen(false);
                      router.push(`/search?q=${encodeURIComponent(item)}`);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-[#242B32] hover:bg-[#F6F1E8] flex items-center gap-2"
                  >
                    <Search className="w-3.5 h-3.5 text-stone-400" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Action Icons & Universal Account Button */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Wishlist Shortcut */}
            <Link
              href="/wishlist"
              className="relative p-2 text-[#242B32] hover:text-[#D97745] transition-colors rounded-lg hover:bg-stone-50"
              title="Saved Items"
            >
              <Heart className="w-5 h-5" />
              {wishlistCount > 0 && (
                <span className="absolute top-1 right-1 bg-[#D97745] text-white text-[9px] font-bold rounded-full h-3.5 w-3.5 flex items-center justify-center">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Messages Shortcut */}
            <Link
              href="/messages"
              className="relative p-2 text-[#242B32] hover:text-[#D97745] transition-colors rounded-lg hover:bg-stone-50"
              title="Campus Messages"
            >
              <MessageSquare className="w-5 h-5" />
              <span className="absolute top-1 right-1 bg-[#E5B94B] text-[#242B32] text-[9px] font-bold rounded-full h-3.5 w-3.5 flex items-center justify-center">
                1
              </span>
            </Link>

            {/* Universal User Profile / Account Menu */}
            <div ref={menuRef} className="relative">
              {isAuthenticated && user ? (
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-stone-100 transition-colors border border-stone-200"
                >
                  <img
                    src={
                      user.avatar_url ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80'
                    }
                    alt={user.full_name}
                    className="w-7 h-7 rounded-full object-cover border border-stone-300"
                  />
                  <div className="hidden lg:flex flex-col text-left">
                    <span className="text-xs font-bold text-[#242B32] leading-tight">
                      {user.full_name.split(' ')[0]}
                    </span>
                    <span className="text-[10px] text-stone-500">Account</span>
                  </div>
                  <ChevronDown className="w-3 h-3 text-stone-500 hidden sm:block" />
                </button>
              ) : (
                <Link
                  href="/auth/login"
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#242B32] hover:text-[#D97745] border border-stone-200 rounded-lg hover:bg-stone-50 transition-colors"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign In</span>
                </Link>
              )}

              {/* Account Dropdown */}
              {isUserMenuOpen && user && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-stone-200 rounded-xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2.5 border-b border-stone-100">
                    <p className="text-xs font-bold text-[#242B32]">{user.full_name}</p>
                    <p className="text-[11px] text-stone-500 truncate">{user.email}</p>
                    <div className="mt-1 flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                      <ShieldCheck className="w-3 h-3" />
                      Verified Seller Account
                    </div>
                  </div>

                  <div className="py-1 text-xs">
                    <Link
                      href="/dashboard"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8] font-medium"
                    >
                      <LayoutDashboard className="w-4 h-4 text-stone-500" />
                      Dashboard Overview
                    </Link>
                    <Link
                      href="/dashboard?tab=listings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8] font-medium"
                    >
                      <Package className="w-4 h-4 text-stone-500" />
                      My Listings
                    </Link>
                    <Link
                      href="/dashboard?tab=settings"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-[#242B32] hover:bg-[#F6F1E8] font-medium"
                    >
                      <Settings className="w-4 h-4 text-stone-500" />
                      Profile & Contact Settings
                    </Link>

                    {/* ONLY visible if current user is an authorized admin */}
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-[#D97745] font-bold hover:bg-[#F6F1E8]"
                      >
                        <ShieldAlert className="w-4 h-4" />
                        Admin Dashboard
                      </Link>
                    )}
                  </div>

                  {/* Switch Demo Student Profile (Fast Testing) */}
                  <div className="border-t border-stone-100 px-4 py-2 bg-stone-50">
                    <p className="text-[10px] font-semibold uppercase text-stone-400 mb-1">
                      Switch Demo Persona
                    </p>
                    <div className="space-y-1">
                      {availableUsers.map((u) => (
                        <button
                          key={u.id}
                          onClick={() => {
                            switchUser(u.id);
                            setIsUserMenuOpen(false);
                          }}
                          className={`w-full text-left text-[11px] px-2 py-1 rounded flex items-center justify-between ${
                            user.id === u.id
                              ? 'bg-[#D97745] text-white font-semibold'
                              : 'text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          <span className="truncate">{u.full_name}</span>
                          <span className="text-[9px] opacity-75">
                            {u.is_admin ? 'Admin' : 'Student'}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsUserMenuOpen(false);
                      }}
                      className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Clear "Sell an item" Action */}
            <Link
              href="/sell"
              className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs sm:text-sm px-3.5 sm:px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-xs transition-transform active:scale-95 shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Sell an Item</span>
            </Link>
          </div>
        </div>

        {/* Mobile Search Bar (Compact & accessible) */}
        <div className="mt-2 md:hidden">
          <form onSubmit={handleSearchSubmit} className="flex items-center">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Search campus marketplace..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full py-1.5 pl-8 pr-3 text-xs bg-stone-100 border border-stone-200 rounded-lg text-[#242B32] focus:bg-white focus:outline-none focus:border-[#D97745]"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            </div>
            <button
              type="submit"
              className="ml-2 bg-[#D97745] text-white text-xs font-semibold px-3 py-1.5 rounded-lg"
            >
              Search
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
