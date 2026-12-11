'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Users,
  Package,
  AlertTriangle,
  CheckCircle,
  Star,
  Trash2,
  Megaphone,
  Settings,
  ShieldCheck,
  Search,
  ArrowLeft,
  Sliders,
  Filter,
} from 'lucide-react';
import { Product, Profile, Report } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { getImageUrl } from '@/lib/r2/client';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { useCatalog } from '@/context/catalog-context';

export default function AdminPage() {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const { categories } = useCatalog();

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'listings' | 'reports' | 'categories' | 'settings'>('overview');
  const [metrics, setMetrics] = useState({
    totalUsers: 0,
    totalListings: 0,
    activeListings: 0,
    soldListings: 0,
    reportedListings: 0,
  });

  const [allUsers, setAllUsers] = useState<Profile[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allReports, setAllReports] = useState<Report[]>([]);
  const [announcementText, setAnnouncementText] = useState('');
  const [announcementSuccess, setAnnouncementSuccess] = useState(false);
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [searchListingQuery, setSearchListingQuery] = useState('');

  useEffect(() => {
    if (isAdmin) {
      loadAdminData();
    }
  }, [user, isAdmin]);

  async function loadAdminData() {
    const stats = await MarketplaceService.getAdminMetrics();
    setMetrics(stats);

    const users = await MarketplaceService.getAdminUsers();
    setAllUsers(users);

    const prods = await MarketplaceService.getAdminProducts();
    setAllProducts(prods);

    const reps = await MarketplaceService.getAdminReports();
    setAllReports(reps);
  }

  // Listing actions
  const handleToggleFeatured = async (product: Product) => {
    try {
      const updated = await MarketplaceService.updateProduct(product.id, { is_featured: !product.is_featured });
      if (updated) {
        setAllProducts((prev) => prev.map((item) => item.id === product.id ? updated : item));
        return;
      }
    } catch (error) {
      console.error('Could not feature listing:', error);
    }
    alert('Could not update this listing. Refresh and try again.');
  };

  const handleDeleteListing = async (productId: string) => {
    if (confirm('Permanently remove this listing for violating campus guidelines?')) {
      if (!(await MarketplaceService.deleteProduct(productId))) {
        alert('Could not remove this listing. Refresh and try again.');
        return;
      }
      setAllProducts((prev) => prev.filter((p) => p.id !== productId));
    }
  };

  // User actions
  const handleToggleSuspend = async (userId: string, currentSuspended: boolean) => {
    if (!(await MarketplaceService.toggleUserSuspension(userId, !currentSuspended))) {
      alert('Could not change this suspension. Administrator accounts cannot be suspended here.');
      return;
    }
    setAllUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_suspended: !currentSuspended } : u))
    );
  };

  // Report actions
  const handleResolveReport = async (reportId: string, action: 'dismissed' | 'action_taken') => {
    if (!(await MarketplaceService.updateReportStatus(reportId, action, 'Reviewed by campus admin.'))) {
      alert('Could not update this report. Refresh and try again.');
      return;
    }
    setAllReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: action } : r))
    );
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcementText.trim()) return;

    const created = await MarketplaceService.createNotification({
      user_id: user?.id || 'all',
      title: 'Official Campus Marketplace Announcement',
      message: announcementText.trim(),
      type: 'announcement',
    });
    if (!created) {
      alert('Could not post the announcement.');
      return;
    }

    setAnnouncementText('');
    setAnnouncementSuccess(true);
    setTimeout(() => setAnnouncementSuccess(false), 3000);
  };

  // RBAC Access Guard: Strictly blocks non-admin users without revealing controls
  if (!isAdmin) {
    return (
      <div className="mobile-page mobile-stack max-w-md mx-auto my-16 p-8 bg-white border border-stone-200 rounded-2xl text-center space-y-4 shadow-xs max-md:my-3">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="mobile-page-title text-xl font-bold text-[#242B32]">Administrative Access Required</h2>
        <p className="text-xs text-stone-500 leading-relaxed">
          This area is restricted to verified campus marketplace administrators. If you believe this is an error, please sign in with an authorized student moderator account.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-[#242B32] text-white text-xs font-bold px-5 py-2.5 rounded-lg hover:bg-black transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Public Marketplace</span>
          </Link>
        </div>
      </div>
    );
  }

  // Filtered lists for admin search
  const filteredUsers = allUsers.filter(
    (u) =>
      u.full_name.toLowerCase().includes(searchUserQuery.toLowerCase()) ||
      u.email.toLowerCase().includes(searchUserQuery.toLowerCase())
  );

  const filteredProducts = allProducts.filter(
    (p) =>
      p.title.toLowerCase().includes(searchListingQuery.toLowerCase()) ||
      p.county.toLowerCase().includes(searchListingQuery.toLowerCase()) ||
      (p.area && p.area.toLowerCase().includes(searchListingQuery.toLowerCase()))
  );

  return (
    <div className="mobile-page mobile-stack w-full max-w-screen-sm md:max-w-3xl mx-auto px-4 py-6 space-y-6 min-w-0">
      {/* Admin Title & Navigation Bar */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-5 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4 max-md:gap-3 max-md:p-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#D97745] mb-0.5">
            <ShieldCheck className="w-4 h-4 text-[#D97745]" />
            <span>UniPlug Administration</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32] tracking-tight">
            Moderator Control Panel
          </h1>
          <p className="text-xs text-stone-500">
            Administrator: <strong>{user?.full_name}</strong>
          </p>
        </div>

        {/* Tab Selector */}
        <div className="flex flex-wrap items-center gap-1 bg-stone-100 p-1 rounded-xl text-xs font-bold">
          {[
            { id: 'overview', label: 'Overview' },
            { id: 'listings', label: `Listings (${allProducts.length})` },
            { id: 'users', label: `Users (${allUsers.length})` },
            { id: 'reports', label: `Reports (${allReports.length})` },
            { id: 'categories', label: 'Categories' },
            { id: 'settings', label: 'Announcements' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-[#D97745] shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. OVERVIEW & ANALYTICS TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                Total Members
              </span>
              <p className="text-2xl font-black text-[#242B32] mt-1">{metrics.totalUsers}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                Total Listings
              </span>
              <p className="text-2xl font-black text-[#242B32] mt-1">{metrics.totalListings}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                Active For Sale
              </span>
              <p className="text-2xl font-black text-emerald-600 mt-1">{metrics.activeListings}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                Completed Sales
              </span>
              <p className="text-2xl font-black text-blue-600 mt-1">{metrics.soldListings}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-stone-200">
              <span className="text-[10px] font-bold text-stone-600 uppercase tracking-wider">
                Pending Reports
              </span>
              <p className="text-2xl font-black text-red-600 mt-1">{metrics.reportedListings}</p>
            </div>
          </div>

          {/* Urgent Moderation Queue */}
          <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h3 className="font-bold text-sm text-[#242B32] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D97745]" />
                <span>Pending Community Reports</span>
              </h3>
              <span className="text-xs text-stone-400">
                {allReports.filter((r) => r.status === 'pending').length} requiring review
              </span>
            </div>

            {allReports.length === 0 ? (
              <p className="text-xs text-stone-500 py-4">No reported items currently in queue.</p>
            ) : (
              <div className="space-y-2">
                {allReports.map((rep) => (
                  <div
                    key={rep.id}
                    className="p-3 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-red-600 uppercase text-[10px]">
                        [{rep.reported_type}] {rep.reason}
                      </span>
                      <p className="text-stone-700 font-medium mt-0.5">{rep.details || 'No details provided'}</p>
                      <span className="text-[10px] text-stone-400">Reported {formatDate(rep.created_at)} • Status: {rep.status}</span>
                    </div>

                    {rep.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleResolveReport(rep.id, 'dismissed')}
                          className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-lg font-bold"
                        >
                          Dismiss
                        </button>
                        <button
                          onClick={() => handleResolveReport(rep.id, 'action_taken')}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold"
                        >
                          Take Action
                        </button>
                      </div>
                    ) : (
                      <span className="text-emerald-700 font-bold capitalize text-[11px]">
                        Resolved ({rep.status})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. LISTING MODERATION TAB */}
      {activeTab === 'listings' && (
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">Manage Listings</h2>
              <p className="text-xs text-stone-500">
                Review, feature quality items, or remove non-compliant listings.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search listings..."
                value={searchListingQuery}
                onChange={(e) => setSearchListingQuery(e.target.value)}
                className="w-full text-xs p-2 pl-7 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-2">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl border border-stone-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={getImageUrl(p.images[0])}
                    alt={p.title}
                    className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0"
                  />
                  <div>
                    <Link
                      href={`/listings/${p.id}`}
                      className="font-bold text-[#242B32] hover:text-[#D97745] line-clamp-1"
                    >
                      {p.title}
                    </Link>
                    <p className="text-[#D97745] font-black">{formatCurrency(p.price)}</p>
                    <span className="text-[10px] text-stone-400">
                      Seller: {p.seller?.full_name || 'User'} • {p.area ? `${p.area}, ` : ''}{p.county} • Status: {p.availability}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <button
                    onClick={() => handleToggleFeatured(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${
                      p.is_featured
                        ? 'bg-[#E5B94B] text-[#242B32]'
                        : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span>{p.is_featured ? 'Featured' : 'Feature'}</span>
                  </button>

                  <button
                    onClick={() => handleDeleteListing(p.id)}
                    className="p-1.5 rounded-lg text-red-600 hover:bg-red-50"
                    title="Remove listing"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-stone-100">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">Member Accounts</h2>
              <p className="text-xs text-stone-500">
                View member profiles, verification status, and suspend offending accounts.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <input
                type="text"
                placeholder="Search members..."
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                className="w-full text-xs p-2 pl-7 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div className="space-y-2">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-xl border border-stone-200 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={u.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                    alt={u.full_name}
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="font-bold text-[#242B32]">{u.full_name}</h4>
                      {u.is_admin && (
                        <span className="text-[9px] font-bold bg-[#D97745] text-white px-1.5 py-0.2 rounded">
                          Admin
                        </span>
                      )}
                    </div>
                    <span className="text-stone-500 text-[11px]">{u.email}</span>
                    <span className="text-stone-400 text-[10px] block">
                      Joined {formatDate(u.created_at)}
                    </span>
                  </div>
                </div>

                <div>
                  <button
                    onClick={() => handleToggleSuspend(u.id, u.is_suspended)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                      u.is_suspended
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-stone-100 text-stone-700 hover:bg-red-50 hover:text-red-600'
                    }`}
                  >
                    {u.is_suspended ? 'Reactivate' : 'Suspend'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. REPORTS TAB */}
      {activeTab === 'reports' && (
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-4">
          <h2 className="text-sm font-bold text-[#242B32]">All Reports & Moderation History</h2>
          {allReports.length === 0 ? (
            <p className="text-xs text-stone-500 py-6">No reported items recorded.</p>
          ) : (
            <div className="space-y-2">
              {allReports.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-stone-200 space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-red-600 uppercase text-[10px]">{r.reason}</span>
                    <span className="text-[10px] font-semibold text-stone-400 uppercase">{r.status}</span>
                  </div>
                  <p className="text-stone-700">{r.details || 'No additional note provided'}</p>
                  <span className="text-[10px] text-stone-400 block">Reported: {formatDate(r.created_at)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 5. CATEGORY MANAGEMENT TAB */}
      {activeTab === 'categories' && (
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <div>
              <h2 className="text-sm font-bold text-[#242B32]">System Categories & Subcategories</h2>
              <p className="text-xs text-stone-500">The 8 core marketplace categories active on campus.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {categories.map((c) => (
              <div key={c.id} className="p-3.5 rounded-xl border border-stone-200 bg-stone-50">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="font-bold text-xs text-[#242B32]">{c.name}</h4>
                  <span className="text-[10px] text-stone-500 font-medium">{c.item_count} items</span>
                </div>
                <p className="text-[11px] text-stone-500">{c.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. ANNOUNCEMENTS & SETTINGS TAB */}
      {activeTab === 'settings' && (
        <div className="bg-white p-5 rounded-2xl border border-[#E3DAC9] space-y-5">
          <div>
            <h2 className="text-sm font-bold text-[#242B32]">Broadcast Marketplace Announcement</h2>
            <p className="text-xs text-stone-500">
              Send notifications to all registered members regarding safety or marketplace updates.
            </p>
          </div>

          {announcementSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 text-xs font-bold">
              Announcement broadcast to all active campus accounts!
            </div>
          )}

          <form onSubmit={handlePostAnnouncement} className="space-y-3">
            <textarea
              rows={3}
              placeholder="e.g. Safety reminder: Ensure daylight meetups at the Student Center. Never send advance deposits..."
              value={announcementText}
              onChange={(e) => setAnnouncementText(e.target.value)}
              className="w-full text-xs sm:text-sm p-3 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
            <button
              type="submit"
              className="bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg"
            >
              Broadcast Notification
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
