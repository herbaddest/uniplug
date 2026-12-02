'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  PlusCircle,
  Heart,
  MessageSquare,
  Bell,
  Activity,
  Settings,
  Shield,
  Phone,
  CheckCircle,
  Trash2,
  Edit,
  ExternalLink,
  AlertCircle,
  Check,
  Eye,
  Store,
  ArrowRight,
  ArrowLeft,
  Star,
} from 'lucide-react';
import { Product, ProductAvailability } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useAuth } from '@/context/auth-context';
import { useWishlist } from '@/context/wishlist-context';
import { useNotifications } from '@/context/notification-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';

type DashboardTab =
  | 'overview'
  | 'listings'
  | 'activity'
  | 'settings'
  | 'security';

function DashboardContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isAuthenticated, updateProfile } = useAuth();
  const { wishlistIds } = useWishlist();
  const { notifications } = useNotifications();

  const [activeTab, setActiveTab] = useState<DashboardTab>(
    (searchParams.get('tab') as DashboardTab) || 'overview'
  );

  // User's own listings state
  const [userProducts, setUserProducts] = useState<Product[]>([]);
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
        <AlertCircle className="w-12 h-12 text-[#D97745] mx-auto" />
        <h2 className="text-xl font-bold text-[#242B32]">Sign In Required</h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          You need an active universal student account to view your dashboard, manage your listings, and update contact preferences.
        </p>
        <button
          onClick={() => router.push('/auth/login')}
          className="bg-[#D97745] text-white font-bold text-xs px-6 py-2.5 rounded-lg hover:bg-[#C26332] transition-colors"
        >
          Sign In / Demo Login
        </button>
      </div>
    );
  }

  const activeCount = userProducts.filter((p) => p.availability === 'available').length;
  const soldCount = userProducts.filter((p) => p.availability === 'sold').length;
  const totalViews = userProducts.reduce((sum, p) => sum + p.views_count, 0);
  const totalEnquiries = userProducts.reduce((sum, p) => sum + p.enquiries_count, 0);

  const filteredListings = userProducts.filter((p) => {
    if (listingFilter === 'all') return true;
    return p.availability === listingFilter;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">
      {/* 1. Dashboard User Header (Clean, dedicated workspace banner) */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <img
            src={
              user.avatar_url ||
              'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
            }
            alt={user.full_name}
            className="w-12 h-12 rounded-xl object-cover border border-stone-200 shadow-xs"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-[#242B32]">
                {user.full_name}
              </h1>
              <span className="text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                Verified Seller
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-stone-500 mt-0.5">
              <span>{user.email}</span>
              <span>•</span>
              <span className="flex items-center gap-1 text-amber-700 font-bold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {user.rating || 4.9} ({user.reviews_count || 24} reviews)
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/sell"
            className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post an Item</span>
          </Link>
          <Link
            href="/"
            className="text-stone-600 hover:text-[#242B32] text-xs font-semibold px-3 py-2 rounded-lg border border-stone-200 hover:bg-stone-50 transition-colors flex items-center gap-1"
          >
            <Store className="w-3.5 h-3.5 text-stone-500" />
            <span>Browse Store</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 2. Desktop Navigation Sidebar (3 cols) */}
        <aside className="lg:col-span-3 bg-white rounded-2xl border border-[#E3DAC9] p-3 shadow-xs space-y-1">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400">
            Universal Dashboard
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
              activeTab === 'overview'
                ? 'bg-[#D97745] text-white shadow-xs'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Overview</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-colors ${
              activeTab === 'listings'
                ? 'bg-[#D97745] text-white shadow-xs'
                : 'text-stone-700 hover:bg-stone-50'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Package className="w-4 h-4" />
              <span>My Listings</span>
            </div>
            <span
              className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${
                activeTab === 'listings' ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'
              }`}
            >
              {userProducts.length}
            </span>
          </button>

          <Link
            href="/sell"
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <PlusCircle className="w-4 h-4 text-[#D97745]" />
              <span className="text-[#D97745]">Post an Item</span>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-stone-400" />
          </Link>

          <Link
            href="/messages"
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="w-4 h-4 text-stone-500" />
              <span>Messages</span>
            </div>
            <span className="text-[10px] bg-[#E5B94B] text-[#242B32] font-bold px-1.5 py-0.2 rounded">
              1
            </span>
          </Link>

          <Link
            href="/wishlist"
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-stone-500" />
              <span>Wishlist</span>
            </div>
            <span className="text-[10px] bg-stone-100 text-stone-600 font-bold px-1.5 py-0.2 rounded">
              {wishlistIds.length}
            </span>
          </Link>

          <Link
            href="/notifications"
            className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold text-stone-700 hover:bg-stone-50 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-stone-500" />
              <span>Notifications</span>
            </div>
            <span className="text-[10px] bg-stone-100 text-stone-600 font-bold px-1.5 py-0.2 rounded">
              {notifications.filter((n) => !n.is_read).length}
            </span>
          </Link>

          <div className="pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setActiveTab('activity')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                activeTab === 'activity'
                  ? 'bg-[#D97745] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>My Activity</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2.5 transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#D97745] text-white shadow-xs'
                  : 'text-stone-700 hover:bg-stone-50'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Profile & Preferences</span>
            </button>
          </div>
        </aside>

        {/* 3. Main Dashboard Content (9 cols) */}
        <main className="lg:col-span-9 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Account Activity Summary Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Active Listings
                  </span>
                  <p className="text-2xl font-black text-[#242B32] mt-1">{activeCount}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Items Sold
                  </span>
                  <p className="text-2xl font-black text-emerald-600 mt-1">{soldCount}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Listing Views
                  </span>
                  <p className="text-2xl font-black text-[#D97745] mt-1">{totalViews}</p>
                </div>
                <div className="bg-white p-4 rounded-xl border border-stone-200">
                  <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                    Seller Rating
                  </span>
                  <p className="text-2xl font-black text-amber-600 mt-1 flex items-center gap-1">
                    <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                    <span>{user.rating || 4.9}</span>
                  </p>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-bold text-[#242B32]">Have something to sell?</h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    Post textbooks, laptops, phones, furniture, or hostel appliances in 60 seconds.
                  </p>
                </div>
                <Link
                  href="/sell"
                  className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2.5 rounded-lg flex items-center gap-1.5 transition-colors shrink-0"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Post an Item Free</span>
                </Link>
              </div>

              {/* Recent Activity Summary */}
              <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                  <h3 className="text-xs font-bold text-[#242B32] uppercase tracking-wider">
                    Recent Marketplace Activity
                  </h3>
                  <button
                    onClick={() => setActiveTab('activity')}
                    className="text-xs font-bold text-[#D97745] hover:underline"
                  >
                    View all activity →
                  </button>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#242B32] block">New enquiry from Faith Chebet</span>
                      <span className="text-stone-500 text-[11px]">Regarding HP EliteBook 840 G5</span>
                    </div>
                    <Link
                      href="/messages?id=conv-001"
                      className="text-xs font-bold text-[#D97745] hover:underline"
                    >
                      Reply
                    </Link>
                  </div>

                  <div className="p-3 rounded-xl bg-stone-50 border border-stone-100 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-[#242B32] block">Listing Published</span>
                      <span className="text-stone-500 text-[11px]">HP EliteBook 840 G5 is live on campus</span>
                    </div>
                    <span className="text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                      Active
                    </span>
                  </div>
                </div>
              </div>

              {/* Active Listings Preview (Clean Account Rows, NOT public cards!) */}
              <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-stone-100">
                  <h3 className="text-xs font-bold text-[#242B32] uppercase tracking-wider">
                    Your Active Listings ({activeCount})
                  </h3>
                  <button
                    onClick={() => setActiveTab('listings')}
                    className="text-xs font-bold text-[#D97745] hover:underline"
                  >
                    Manage all listings →
                  </button>
                </div>

                {userProducts.length === 0 ? (
                  <div className="text-center py-6 text-xs text-stone-500">
                    No active listings yet. Post your first item to start receiving buyer inquiries!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {userProducts.slice(0, 3).map((product) => (
                      <div
                        key={product.id}
                        className="p-3 rounded-xl border border-stone-200 flex items-center justify-between text-xs"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={product.images[0]?.image_url}
                            alt={product.title}
                            className="w-10 h-10 rounded-lg object-cover border border-stone-200 shrink-0"
                          />
                          <div>
                            <span className="font-bold text-[#242B32] block line-clamp-1">
                              {product.title}
                            </span>
                            <span className="text-[#D97745] font-black">
                              {formatCurrency(product.price)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-[11px] text-stone-400">
                            {product.views_count} views
                          </span>
                          <Link
                            href={`/listings/${product.id}/edit`}
                            className="text-stone-600 hover:text-[#D97745] p-1"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: MY LISTINGS (Full Management Suite) */}
          {activeTab === 'listings' && (
            <div className="bg-white rounded-2xl border border-[#E3DAC9] p-5 space-y-5">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
                <div>
                  <h2 className="text-sm font-bold text-[#242B32]">Manage Listings</h2>
                  <p className="text-xs text-stone-500">
                    Update prices, mark items as sold, pause availability, or remove listings.
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-semibold">
                  {(['all', 'available', 'sold', 'unavailable'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setListingFilter(status)}
                      className={`px-3 py-1 rounded-lg capitalize transition-colors ${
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
                <div className="text-center py-10 text-xs text-stone-500">
                  <Package className="w-8 h-8 text-stone-300 mx-auto mb-2" />
                  <p>No listings match this status filter.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredListings.map((product) => (
                    <div
                      key={product.id}
                      className="p-3.5 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={product.images[0]?.image_url}
                          alt={product.title}
                          className="w-14 h-14 rounded-xl object-cover border border-stone-200 shrink-0"
                        />
                        <div>
                          <div className="flex items-center gap-2 mb-0.5">
                            <span
                              className={`text-[9px] font-bold px-2 py-0.5 rounded capitalize ${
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

                      <div className="flex items-center gap-3 self-end sm:self-center">
                        <div className="text-right text-[11px] text-stone-500 mr-2">
                          <span className="font-bold text-stone-800 block">{product.views_count} views</span>
                          <span>{product.enquiries_count} enquiries</span>
                        </div>

                        {product.availability === 'available' ? (
                          <>
                            <button
                              onClick={() => handleStatusChange(product.id, 'sold')}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold"
                            >
                              Mark Sold
                            </button>
                            <button
                              onClick={() => handleStatusChange(product.id, 'unavailable')}
                              className="px-2.5 py-1.5 rounded-lg bg-stone-100 text-stone-700 hover:bg-stone-200 font-bold"
                            >
                              Pause
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(product.id, 'available')}
                            className="px-2.5 py-1.5 rounded-lg bg-[#D97745]/10 text-[#D97745] hover:bg-[#D97745]/20 font-bold"
                          >
                            Reactivate
                          </button>
                        )}

                        <Link
                          href={`/listings/${product.id}/edit`}
                          className="p-1.5 text-stone-500 hover:text-[#242B32] rounded-lg hover:bg-stone-100"
                          title="Edit Listing"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>

                        <button
                          onClick={() => handleDeleteListing(product.id)}
                          className="p-1.5 text-stone-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                          title="Delete Listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY ACTIVITY */}
          {activeTab === 'activity' && (
            <div className="bg-white rounded-2xl border border-[#E3DAC9] p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#242B32]">Marketplace Activity Log</h2>
                <p className="text-xs text-stone-500">
                  Chronological record of your campus interactions, enquiries, and listings.
                </p>
              </div>

              <div className="space-y-2.5 pt-2 text-xs">
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#242B32] block">Verified University Student</span>
                    <span className="text-stone-500 text-[11px]">Academic email authenticated at University of Nairobi</span>
                  </div>
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#242B32] block">Active Listings Published</span>
                    <span className="text-stone-500 text-[11px]">{activeCount} products active for discovery</span>
                  </div>
                  <span className="font-bold text-[#D97745]">{activeCount} items</span>
                </div>
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-[#242B32] block">Buyer Enquiries Received</span>
                    <span className="text-stone-500 text-[11px]">Student conversations regarding your items</span>
                  </div>
                  <span className="font-bold text-[#E5B94B]">{totalEnquiries} enquiries</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-2xl border border-[#E3DAC9] p-5 space-y-5">
              <div>
                <h2 className="text-sm font-bold text-[#242B32]">Profile & Contact Preferences</h2>
                <p className="text-xs text-stone-500">
                  Control how student buyers can reach you. Contact channels only show on listings when enabled.
                </p>
              </div>

              {saveSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Preferences saved successfully!</span>
                </div>
              )}

              <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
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
                  <label className="block font-bold text-stone-700 mb-1">Bio</label>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
                  />
                </div>

                <div className="pt-3 border-t border-stone-100 space-y-2.5">
                  <h4 className="font-bold text-[#242B32] uppercase tracking-wider text-[10px]">
                    Buyer Contact Controls
                  </h4>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                    <div>
                      <span className="font-bold text-[#242B32] block">Allow WhatsApp Contact</span>
                      <span className="text-[11px] text-stone-500">
                        Displays prefilled WhatsApp inquiry button on your listings.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={allowWhatsapp}
                      onChange={(e) => setAllowWhatsapp(e.target.checked)}
                      className="w-4 h-4 rounded text-[#D97745]"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-stone-200 cursor-pointer hover:bg-stone-50">
                    <div>
                      <span className="font-bold text-[#242B32] block">Allow Phone Calls</span>
                      <span className="text-[11px] text-stone-500">
                        Allows students to place direct phone calls to you.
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
                    className="bg-[#D97745] hover:bg-[#C26332] text-white font-bold px-5 py-2 rounded-lg transition-colors"
                  >
                    Save Preferences
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-4 py-16 text-center text-xs text-stone-500">
          Loading student dashboard...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
