'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Package,
  Heart,
  Settings,
  Shield,
  Trash2,
  Edit,
  AlertCircle,
  Check,
  Star,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { Product, ProductAvailability } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { useWishlist } from '@/context/wishlist-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductCard from '@/components/products/ProductCard';
import { getImageUrl } from '@/lib/r2/client';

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

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 sm:py-6 space-y-6 pb-24 sm:pb-8">
      {/* 1. Profile Section Header (Clean open layout, no oversized box!) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <img
            src={
              getImageUrl(user.avatar_key || user.avatar_url, 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80')
            }
            alt={user.full_name}
            className="w-12 h-12 rounded-full object-cover border border-stone-200"
          />
          <div>
            <h1 className="text-base sm:text-lg font-bold text-[#242B32] leading-tight">
              {user.full_name}
            </h1>
            <p className="text-xs text-stone-600 mt-1">
              {user.email}
            </p>
            <p className="text-xs text-stone-600 mt-0.5">
              {locationText}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-amber-700 font-medium mt-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>{user.rating || 5.0}</span>
              <span className="text-stone-400">({user.reviews_count || 0} reviews)</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-white px-3 py-1.5 rounded-lg border border-stone-200 transition-colors"
        >
          Edit Profile
        </button>
      </div>

      {/* 2. Account Tabs */}
      <div className="flex items-center gap-1 border-b border-stone-200 pb-1 text-xs font-semibold overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
            activeTab === 'listings'
              ? 'bg-[#242B32] text-white font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>My Listings ({userProducts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
            activeTab === 'saved'
              ? 'bg-[#242B32] text-white font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Saved Items ({wishlistIds.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
            activeTab === 'settings'
              ? 'bg-[#242B32] text-white font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
            activeTab === 'security'
              ? 'bg-[#242B32] text-white font-bold'
              : 'text-stone-600 hover:text-[#242B32]'
          }`}
        >
          <Shield className="w-3.5 h-3.5" />
          <span>Privacy & Security</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="ml-auto text-xs text-red-600 hover:text-red-700 font-semibold px-2.5 py-1 rounded hover:bg-red-50 flex items-center gap-1 shrink-0 whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* 3. Tab Contents (Open clean surface, no card-in-card nesting!) */}
      <main className="space-y-4">
        {/* TAB A: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-stone-100">
              <span className="text-xs font-semibold text-stone-500">
                Manage your active goods and service listings
              </span>

              {/* Status Filter */}
              <div className="flex items-center gap-1 text-xs">
                {(['all', 'available', 'sold', 'unavailable'] as const).map((status) => (
                  <button
                    key={status}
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
              <div className="text-center py-8 text-xs text-stone-500">
                <Package className="w-7 h-7 text-stone-300 mx-auto mb-1.5" />
                <p>No listings match this filter.</p>
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {filteredListings.map((product) => {
                  const isService = product.listing_type === 'service';

                  return (
                    <div
                      key={product.id}
                      className="py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={getImageUrl(product.images[0])}
                          alt={product.title}
                          className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2 text-[11px] text-stone-500 mb-0.5">
                            <span className="font-semibold text-stone-700 capitalize">
                              {isService ? 'Service' : (product.condition || 'Product')}
                            </span>
                            <span>•</span>
                            <span className={product.availability === 'sold' ? 'text-red-600 font-bold uppercase' : 'text-stone-500'}>
                              {product.availability === 'sold' ? 'Sold' : 'Active'}
                            </span>
                          </div>
                          <Link
                            href={`/listings/${product.id}`}
                            className="font-semibold text-[#242B32] hover:text-[#D97745] line-clamp-1 text-xs sm:text-sm"
                          >
                            {product.title}
                          </Link>
                          <span className="text-[#D97745] font-bold">{formatCurrency(product.price)}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span className="text-[11px] text-stone-400 mr-2 hidden sm:block">
                          {product.views_count} views
                        </span>

                        {!isService && product.availability === 'available' && (
                          <button
                            onClick={() => handleStatusChange(product.id, 'sold')}
                            className="px-2 py-1 rounded bg-stone-100 text-stone-700 hover:bg-stone-200 font-semibold text-[11px]"
                          >
                            Mark Sold
                          </button>
                        )}

                        {product.availability === 'available' ? (
                          <button
                            onClick={() => handleStatusChange(product.id, 'unavailable')}
                            className="px-2 py-1 rounded bg-stone-100 text-stone-600 hover:bg-stone-200 text-[11px]"
                          >
                            Pause
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(product.id, 'available')}
                            className="px-2 py-1 rounded bg-[#D97745]/10 text-[#D97745] font-semibold text-[11px]"
                          >
                            Reactivate
                          </button>
                        )}

                        <Link
                          href={`/listings/${product.id}/edit`}
                          className="p-1 text-stone-400 hover:text-[#242B32]"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </Link>

                        <button
                          onClick={() => handleDeleteListing(product.id)}
                          className="p-1 text-stone-400 hover:text-red-600"
                          title="Delete"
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
          <div className="space-y-4">
            <span className="text-xs font-semibold text-stone-500 block pb-1 border-b border-stone-100">
              {savedProducts.length} Saved {savedProducts.length === 1 ? 'Item' : 'Items'}
            </span>

            {savedProducts.length === 0 ? (
              <div className="text-center py-8 text-xs text-stone-500">
                <Heart className="w-7 h-7 text-stone-300 mx-auto mb-1.5" />
                <p className="mb-2">No saved items yet.</p>
                <Link
                  href="/search"
                  className="text-xs font-bold text-[#D97745] hover:underline"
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
                  <span>Terms of Service (Draft)</span>
                  <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
                </Link>
                <Link href="/privacy" className="text-stone-700 hover:text-[#D97745] hover:underline flex items-center justify-between py-1">
                  <span>Privacy Policy (Draft)</span>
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
