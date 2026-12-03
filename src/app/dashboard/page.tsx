'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  User,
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
  ShieldAlert,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { Product, ProductAvailability } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { useWishlist } from '@/context/wishlist-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductCard from '@/components/products/ProductCard';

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
  const [campusLocation, setCampusLocation] = useState(user?.campus_location || '');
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
      setCampusLocation(user.campus_location || '');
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
    if (confirm('Are you sure you want to delete this listing?')) {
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
      campus_location: campusLocation,
      bio,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 bg-white border border-[#E3DAC9] rounded-2xl text-center space-y-4 shadow-xs">
        <AlertCircle className="w-10 h-10 text-[#D97745] mx-auto" />
        <h2 className="text-lg font-bold text-[#242B32]">Account Login Required</h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          Sign in to manage your listings, saved items, and contact preferences.
        </p>
        <Link
          href="/auth/login"
          className="inline-block bg-[#D97745] text-white font-bold text-xs px-6 py-2.5 rounded-lg hover:bg-[#C26332] transition-colors"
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* 1. Profile Section Header */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={
              user.avatar_url ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
            }
            alt={user.full_name}
            className="w-12 h-12 rounded-xl object-cover border border-stone-200"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black text-[#242B32]">
                {user.full_name}
              </h1>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.2 rounded">
                Verified Seller
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              {user.email} {user.phone_number ? `• ${user.phone_number}` : ''} {user.campus_location ? `• ${user.campus_location}` : ''}
            </p>
            <div className="flex items-center gap-1 text-[11px] text-amber-700 font-bold mt-1">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>{user.rating || 4.9}</span>
              <span className="text-stone-400 font-normal">({user.reviews_count || 24} reviews)</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-stone-50 hover:bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200 transition-colors"
        >
          Edit Profile
        </button>
      </div>

      {/* 2. Primary Account Navigation Tabs */}
      <div className="flex items-center gap-1.5 border-b border-[#E3DAC9] pb-2 text-xs font-bold overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setActiveTab('listings')}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'listings'
              ? 'bg-[#D97745] text-white shadow-xs'
              : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>My Listings ({userProducts.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('saved')}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'saved'
              ? 'bg-[#D97745] text-white shadow-xs'
              : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
          }`}
        >
          <Heart className="w-4 h-4" />
          <span>Saved Items ({wishlistIds.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'settings'
              ? 'bg-[#D97745] text-white shadow-xs'
              : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Settings</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('security')}
          className={`px-3.5 py-2 rounded-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            activeTab === 'security'
              ? 'bg-[#D97745] text-white shadow-xs'
              : 'text-stone-600 hover:text-[#242B32] hover:bg-stone-100'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Privacy & Security</span>
        </button>

        <button
          type="button"
          onClick={logout}
          className="ml-auto text-xs text-red-600 hover:text-red-700 font-bold px-3 py-1.5 rounded-lg hover:bg-red-50 flex items-center gap-1 shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Logout</span>
        </button>
      </div>

      {/* 3. Tab Contents */}
      <main className="space-y-6">
        {/* TAB A: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="bg-white rounded-2xl border border-[#E3DAC9] p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
              <div>
                <h2 className="text-sm font-bold text-[#242B32]">My Listings</h2>
                <p className="text-xs text-stone-500">
                  Manage availability, edit prices, or mark items as sold.
                </p>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-semibold">
                {(['all', 'available', 'sold', 'unavailable'] as const).map((status) => (
                  <button
                    key={status}
                    onClick={() => setListingFilter(status)}
                    className={`px-2.5 py-1 rounded-lg capitalize transition-colors ${
                      listingFilter === status
                        ? 'bg-white text-[#D97745] font-bold shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {filteredListings.length === 0 ? (
              <div className="text-center py-8 text-xs text-stone-500">
                <Package className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                <p>No listings match this filter.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredListings.map((product) => (
                  <div
                    key={product.id}
                    className="p-3 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={product.images[0]?.image_url}
                        alt={product.title}
                        className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <span
                            className={`text-[9px] font-bold px-1.5 py-0.2 rounded capitalize ${
                              product.availability === 'available'
                                ? 'bg-emerald-100 text-emerald-800'
                                : product.availability === 'sold'
                                ? 'bg-stone-200 text-stone-700'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {product.availability}
                          </span>
                          <span className="text-[10px] text-stone-400">{product.condition}</span>
                        </div>
                        <Link
                          href={`/listings/${product.id}`}
                          className="font-bold text-[#242B32] hover:text-[#D97745] line-clamp-1"
                        >
                          {product.title}
                        </Link>
                        <span className="text-[#D97745] font-black">{formatCurrency(product.price)}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <div className="text-right text-[11px] text-stone-400 mr-2 hidden sm:block">
                        <span>{product.views_count} views</span>
                      </div>

                      {product.availability === 'available' ? (
                        <>
                          <button
                            onClick={() => handleStatusChange(product.id, 'sold')}
                            className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold text-[11px]"
                          >
                            Mark Sold
                          </button>
                          <button
                            onClick={() => handleStatusChange(product.id, 'unavailable')}
                            className="px-2 py-1 rounded bg-stone-100 text-stone-700 hover:bg-stone-200 font-bold text-[11px]"
                          >
                            Pause
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleStatusChange(product.id, 'available')}
                          className="px-2 py-1 rounded bg-[#D97745]/10 text-[#D97745] hover:bg-[#D97745]/20 font-bold text-[11px]"
                        >
                          Reactivate
                        </button>
                      )}

                      <Link
                        href={`/listings/${product.id}/edit`}
                        className="p-1 text-stone-500 hover:text-[#242B32] rounded hover:bg-stone-100"
                        title="Edit Listing"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Link>

                      <button
                        onClick={() => handleDeleteListing(product.id)}
                        className="p-1 text-stone-400 hover:text-red-600 rounded hover:bg-red-50"
                        title="Delete Listing"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB B: SAVED ITEMS */}
        {activeTab === 'saved' && (
          <div className="bg-white rounded-2xl border border-[#E3DAC9] p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">Saved Items ({savedProducts.length})</h2>
              <p className="text-xs text-stone-500">
                Products you have bookmarked while browsing.
              </p>
            </div>

            {savedProducts.length === 0 ? (
              <div className="text-center py-10 text-xs text-stone-500">
                <Heart className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                <p className="mb-3">You have no saved items yet.</p>
                <Link
                  href="/search"
                  className="inline-block bg-[#D97745] text-white font-bold text-xs px-4 py-2 rounded-lg"
                >
                  Explore Listings
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {savedProducts.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB C: SETTINGS */}
        {activeTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-[#E3DAC9] p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">Profile & Contact Preferences</h2>
              <p className="text-xs text-stone-500">
                Update your contact details and how buyers can reach you.
              </p>
            </div>

            {saveSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span>Profile updated successfully!</span>
              </div>
            )}

            <form onSubmit={handleSaveSettings} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Display Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="0712345678"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    placeholder="0712345678"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Campus / Hall Location</label>
                <input
                  type="text"
                  placeholder="e.g. Main Campus, Hall 9"
                  value={campusLocation}
                  onChange={(e) => setCampusLocation(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Bio / About Seller</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
                />
              </div>

              <div className="pt-2 border-t border-stone-100 space-y-2">
                <span className="font-bold text-[#242B32] uppercase tracking-wider text-[10px] block">
                  Buyer Contact Preferences
                </span>

                <label className="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                  <div>
                    <span className="font-bold text-[#242B32] block">Enable WhatsApp Contact</span>
                    <span className="text-[11px] text-stone-500">
                      Shows a prefilled WhatsApp inquiry button on your listings.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={allowWhatsapp}
                    onChange={(e) => setAllowWhatsapp(e.target.checked)}
                    className="w-4 h-4 rounded text-[#D97745]"
                  />
                </label>

                <label className="flex items-center justify-between p-2.5 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                  <div>
                    <span className="font-bold text-[#242B32] block">Enable Direct Phone Calls</span>
                    <span className="text-[11px] text-stone-500">
                      Allows buyers to call your phone number directly.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={allowPhoneCalls}
                    onChange={(e) => setAllowPhoneCalls(e.target.checked)}
                    className="w-4 h-4 rounded text-[#D97745]"
                  />
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold px-5 py-2 rounded-lg transition-colors text-xs"
                >
                  Save Settings
                </button>
              </div>
            </form>
          </div>
        )}

        {/* TAB D: PRIVACY & SECURITY */}
        {activeTab === 'security' && (
          <div className="bg-white rounded-2xl border border-[#E3DAC9] p-4 sm:p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">Privacy & Security</h2>
              <p className="text-xs text-stone-500">
                Manage your credentials and marketplace access.
              </p>
            </div>

            <div className="space-y-3 pt-1 text-xs">
              <div className="p-3.5 rounded-xl border border-stone-200 flex items-center justify-between">
                <div>
                  <span className="font-bold text-[#242B32] block">Account Verification</span>
                  <span className="text-stone-500 text-[11px]">Primary email: {user.email}</span>
                </div>
                <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded text-[10px] border border-emerald-200">
                  Verified
                </span>
              </div>

              {isAdmin && (
                <div className="p-3.5 rounded-xl bg-[#FAF8F5] border border-[#E3DAC9] flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#242B32] block">Administrator Access</span>
                    <span className="text-stone-500 text-[11px]">You have moderator permissions</span>
                  </div>
                  <Link
                    href="/admin"
                    className="text-xs font-bold text-[#D97745] hover:underline flex items-center gap-1"
                  >
                    <span>Open Admin Console</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              )}

              <div className="pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2 border border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out of Account</span>
                </button>
              </div>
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
