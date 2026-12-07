'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Package,
  Heart,
  Settings,
  Shield,
  AlertCircle,
  ExternalLink,
  Star,
  Check,
  Trash2,
  Edit,
  LogOut,
  ChevronRight,
} from 'lucide-react';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { useWishlist } from '@/context/wishlist-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductCard from '@/components/products/ProductCard';
import { getImageUrl } from '@/lib/r2/client';
import UserAvatar from '@/components/ui/UserAvatar';
import { Product, ProductAvailability } from '@/types';

type AccountTab = 'listings' | 'saved' | 'settings' | 'security';

function AccountContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, logout, updateProfile } = useAuth();
  const { wishlistIds } = useWishlist();

  const tabParam = searchParams.get('tab') as AccountTab;
  const [activeTab, setActiveTab] = useState<AccountTab>(
    tabParam === 'saved' || tabParam === 'settings' || tabParam === 'security'
      ? tabParam
      : 'listings'
  );

  // User's own listings & saved items
  const [userProducts, setUserProducts] = useState<Product[]>([]);
  const [savedProducts, setSavedProducts] = useState<Product[]>([]);
  const [listingFilter, setListingFilter] = useState<'all' | 'available' | 'sold' | 'unavailable'>('all');
  const [loading, setLoading] = useState(true);

  // Settings form state
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || '');
  const [whatsappNumber, setWhatsappNumber] = useState(user?.whatsapp_number || '');
  const [allowWhatsapp, setAllowWhatsapp] = useState(user?.allow_whatsapp ?? true);
  const [allowPhoneCalls, setAllowPhoneCalls] = useState(user?.allow_phone_calls ?? true);
  const [area, setArea] = useState(user?.area || '');
  const [county, setCounty] = useState(user?.county || 'Nairobi');
  const [bio, setBio] = useState(user?.bio || '');
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (tabParam) {
      if (['listings', 'saved', 'settings', 'security'].includes(tabParam)) {
        setActiveTab(tabParam);
      }
    }
  }, [tabParam]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setPhoneNumber(user.phone_number || '');
      setWhatsappNumber(user.whatsapp_number || user.phone_number || '');
      setAllowWhatsapp(user.allow_whatsapp);
      setAllowPhoneCalls(user.allow_phone_calls);
      setArea(user.area || '');
      setCounty(user.county || 'Nairobi');
      setBio(user.bio || '');

      loadData();
    }
  }, [user]);

  async function loadData() {
    if (!user) return;
    setLoading(true);
    const myProducts = await MarketplaceService.getSellerProducts(user.id);
    setUserProducts(myProducts);

    const all = await MarketplaceService.getProducts();
    const saved = all.filter((p) => wishlistIds.includes(p.id));
    setSavedProducts(saved);
    setLoading(false);
  }

  const handleStatusChange = async (productId: string, newStatus: ProductAvailability) => {
    await MarketplaceService.updateProduct(productId, { availability: newStatus });
    setUserProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, availability: newStatus } : p))
    );
  };

  const handleDeleteListing = async (productId: string) => {
    if (window.confirm('Are you sure you want to permanently delete this listing? This action cannot be undone.')) {
      await MarketplaceService.deleteProduct(productId);
      setUserProducts((prev) => prev.filter((p) => p.id !== productId));
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      full_name: fullName,
      phone_number: phoneNumber,
      whatsapp_number: whatsappNumber,
      allow_whatsapp: allowWhatsapp,
      allow_phone_calls: allowPhoneCalls,
      area,
      county,
      bio,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto my-16 p-6 text-center space-y-3">
        <AlertCircle className="w-8 h-8 text-[#D97745] mx-auto" />
        <h2 className="text-base font-bold text-[#242B32]">Account Login Required</h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Sign in to manage your listings, saved items, and account preferences.
        </p>
        <Link
          href="/auth/login"
          className="inline-block bg-[#D97745] text-white font-bold text-xs px-5 py-2 rounded-lg hover:bg-[#C26332] transition-colors"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const filteredListings = userProducts.filter((p) => {
    if (listingFilter === 'all') return true;
    return p.availability === listingFilter;
  });

  const locationText = user.area && user.county ? `${user.area}, ${user.county}` : (user.county || user.area || 'Kenya');
  const hasReviews = Boolean(user.reviews_count && user.reviews_count > 0);

  return (
    <div className="w-full max-w-screen-sm md:max-w-3xl mx-auto px-4 py-3 sm:py-5 space-y-4 pb-24 md:pb-8 min-w-0">
      {/* Page Title */}
      <h1 className="text-xl font-bold text-[#242B32]">Account</h1>

      {/* 1. Compact Profile Section Header */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-stone-200">
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar
            name={user.full_name}
            avatarKey={user.avatar_key}
            avatarUrl={user.avatar_url}
            size="w-11 h-11"
            textSize="text-xs"
          />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#242B32] truncate">
              {user.full_name}
            </h2>
            <p className="text-[11px] text-stone-500 truncate">
              {locationText} • {hasReviews ? `★ ${user.rating || 5.0} (${user.reviews_count} reviews)` : <span className="font-semibold text-emerald-700">New</span>}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-white px-2.5 py-1 rounded-lg border border-stone-200 transition-colors"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={logout}
            className="text-xs font-semibold text-red-600 hover:text-red-700 bg-red-50/50 px-2.5 py-1 rounded-lg border border-red-200/60 transition-colors"
            title="Sign out"
          >
            Logout
          </button>
        </div>
      </div>

      {/* 2. Compact Grid Tabs (Fits 100% width on all phones without horizontal sprawl) */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-stone-100 rounded-xl text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`py-1.5 rounded-lg text-center transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'listings'
              ? 'bg-white text-[#D97745] shadow-xs font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span className="truncate">Listings ({userProducts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`py-1.5 rounded-lg text-center transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'saved'
              ? 'bg-white text-[#D97745] shadow-xs font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span className="truncate">Saved ({savedProducts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`py-1.5 rounded-lg text-center transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'settings'
              ? 'bg-white text-[#D97745] shadow-xs font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span className="truncate">Profile</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`py-1.5 rounded-lg text-center transition-colors flex items-center justify-center gap-1 ${
            activeTab === 'security'
              ? 'bg-white text-[#D97745] shadow-xs font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span className="truncate">Security</span>
        </button>
      </div>

      {/* 3. Tab Contents */}
      <main className="space-y-4">
        {/* TAB A: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="space-y-3">
            {/* Status Filter Bar */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-100 text-xs">
              <span className="text-stone-500 text-[11px] font-medium">Filter status:</span>
              <div className="flex items-center gap-1">
                {(['all', 'available', 'sold', 'unavailable'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setListingFilter(status)}
                    className={`px-2 py-0.5 rounded capitalize text-[11px] transition-colors ${
                      listingFilter === status
                        ? 'bg-stone-200 text-stone-900 font-bold'
                        : 'text-stone-500 hover:text-stone-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredListings.length === 0 ? (
              <div className="text-center py-8 text-xs text-stone-500 space-y-2">
                <Package className="w-8 h-8 text-stone-300 mx-auto" />
                <p>No listings match this filter.</p>
                <Link
                  href="/sell"
                  className="inline-block px-3 py-1.5 bg-[#D97745] text-white rounded-lg font-bold text-xs hover:bg-[#C26332] transition-colors"
                >
                  Post a Listing
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {filteredListings.map((product) => {
                  const isService = product.listing_type === 'service';

                  return (
                    <div key={product.id} className="py-2.5 space-y-2">
                      <div className="flex items-start gap-2.5">
                        <img
                          src={getImageUrl(product.images[0])}
                          alt={product.title}
                          className="w-14 h-14 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wide">
                              {isService ? 'Service' : product.condition || 'Product'}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                product.availability === 'sold'
                                  ? 'bg-red-50 text-red-600'
                                  : product.availability === 'unavailable'
                                  ? 'bg-stone-100 text-stone-600'
                                  : 'bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              {product.availability === 'sold'
                                ? 'Sold'
                                : product.availability === 'unavailable'
                                ? 'Paused'
                                : 'Active'}
                            </span>
                          </div>
                          <Link
                            href={`/listings/${product.id}`}
                            className="font-semibold text-xs sm:text-sm text-[#242B32] hover:text-[#D97745] truncate block"
                          >
                            {product.title}
                          </Link>
                          <span className="font-bold text-[#D97745] text-xs">
                            {formatCurrency(product.price)}
                          </span>
                        </div>
                      </div>

                      {/* Action Buttons: Unified, tidy row below item info */}
                      <div className="flex items-center gap-1.5 pt-1 border-t border-stone-100 text-xs">
                        {!isService && product.availability === 'available' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, 'sold')}
                            className="flex-1 py-1 px-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-semibold text-center transition-colors"
                          >
                            Mark Sold
                          </button>
                        )}

                        {product.availability === 'available' ? (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, 'unavailable')}
                            className="flex-1 py-1 px-2 rounded-md bg-stone-100 hover:bg-stone-200 text-stone-600 text-[11px] font-semibold text-center transition-colors"
                          >
                            Pause
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(product.id, 'available')}
                            className="flex-1 py-1 px-2 rounded-md bg-[#D97745]/10 hover:bg-[#D97745]/20 text-[#D97745] text-[11px] font-semibold text-center transition-colors"
                          >
                            Reactivate
                          </button>
                        )}

                        <Link
                          href={`/listings/${product.id}/edit`}
                          className="py-1 px-2.5 rounded-md border border-stone-200 text-stone-600 hover:text-[#242B32] hover:bg-stone-50 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Edit className="w-3 h-3" />
                          <span>Edit</span>
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleDeleteListing(product.id)}
                          className="p-1 rounded-md text-stone-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Delete listing"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB B: SAVED ITEMS */}
        {activeTab === 'saved' && (
          <div className="space-y-3">
            <span className="text-xs font-semibold text-stone-500 block pb-1 border-b border-stone-100">
              {savedProducts.length} Saved {savedProducts.length === 1 ? 'Item' : 'Items'}
            </span>

            {savedProducts.length === 0 ? (
              <div className="text-center py-8 text-xs text-stone-500 space-y-2">
                <Heart className="w-8 h-8 text-stone-300 mx-auto" />
                <p>No saved items yet.</p>
                <Link
                  href="/search"
                  className="inline-block text-xs font-bold text-[#D97745] hover:underline"
                >
                  Browse Marketplace
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {savedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB C: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="space-y-4 max-w-xl">
            <span className="text-xs font-semibold text-stone-500 block pb-1 border-b border-stone-100">
              Profile & Contact Information
            </span>

            {saveSuccess && (
              <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-800 text-xs font-medium flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Preferences updated successfully!</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="0712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-stone-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    placeholder="0712345678"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">Area / Town</label>
                  <input
                    type="text"
                    placeholder="e.g. Westlands, Kilimani, CBD"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-stone-700 mb-1">County</label>
                  <input
                    type="text"
                    placeholder="e.g. Nairobi, Kiambu, Mombasa"
                    value={county}
                    onChange={(e) => setCounty(e.target.value)}
                    className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">About / Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
                />
              </div>

              <div className="pt-2 border-t border-stone-100 space-y-2">
                <span className="font-semibold text-stone-600 text-[11px] block">
                  Buyer Contact Permissions
                </span>

                <label className="flex items-center justify-between p-2 rounded-lg border border-stone-200 cursor-pointer">
                  <span className="text-stone-700 text-xs">Enable WhatsApp Contact Button on Listings</span>
                  <input
                    type="checkbox"
                    checked={allowWhatsapp}
                    onChange={(e) => setAllowWhatsapp(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-[#D97745]"
                  />
                </label>

                <label className="flex items-center justify-between p-2 rounded-lg border border-stone-200 cursor-pointer">
                  <span className="text-stone-700 text-xs">Enable Direct Phone Calls from Buyers</span>
                  <input
                    type="checkbox"
                    checked={allowPhoneCalls}
                    onChange={(e) => setAllowPhoneCalls(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-[#D97745]"
                  />
                </label>
              </div>

              <button
                type="submit"
                className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold px-4 py-2 rounded-lg transition-colors text-xs"
              >
                Save Settings
              </button>
            </form>
          </div>
        )}

        {/* TAB D: PRIVACY & SECURITY */}
        {activeTab === 'security' && (
          <div className="space-y-3 max-w-md text-xs">
            <span className="font-semibold text-stone-500 block pb-1 border-b border-stone-100">
              Account Credentials
            </span>

            <div className="py-2 space-y-1">
              <span className="text-stone-400 block text-[11px]">Primary Email</span>
              <span className="font-semibold text-[#242B32]">{user.email}</span>
            </div>

            {isAdmin && (
              <div className="py-2">
                <Link
                  href="/admin"
                  className="text-xs font-bold text-[#D97745] hover:underline inline-flex items-center gap-1"
                >
                  <span>Open Admin Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              </div>
            )}

            {/* Legal & Safety Policies */}
            <div className="pt-3 border-t border-stone-100 space-y-2">
              <span className="font-semibold text-stone-500 block text-[11px]">
                Safety & Policies
              </span>
              <div className="flex flex-col gap-1.5 text-xs">
                <Link href="/safety" className="text-stone-700 hover:text-[#D97745] hover:underline flex items-center justify-between py-1">
                  <span>Safety Tips & Guidelines</span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                </Link>
                <Link href="/terms" className="text-stone-700 hover:text-[#D97745] hover:underline flex items-center justify-between py-1">
                  <span>Terms of Service</span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                </Link>
                <Link href="/privacy" className="text-stone-700 hover:text-[#D97745] hover:underline flex items-center justify-between py-1">
                  <span>Privacy Policy</span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                </Link>
              </div>
            </div>

            <div className="pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={logout}
                className="text-red-600 hover:text-red-700 font-bold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-4xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading account...
        </div>
      }
    >
      <AccountContent />
    </Suspense>
  );
}
