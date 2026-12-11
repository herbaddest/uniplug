'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Send,
  Share2,
  MessageSquare,
  Phone,
  ArrowLeft,
  Star,
  Plus,
  X,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Edit,
  CheckCircle2,
  MoreHorizontal,
} from 'lucide-react';
import { Product, Profile, Review, Conversation } from '@/types';
import { formatCurrency, formatDate, generateWhatsAppLink } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductGallery from './ProductGallery';
import ContactSellerModal from './ContactSellerModal';
import ReportListingModal from './ReportListingModal';
import ProductCard from './ProductCard';
import UserAvatar from '@/components/ui/UserAvatar';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  sellerOtherProducts: Product[];
}

// Helper: format relative time like "5m ago", "2h ago", "3d ago", "1w ago"
function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  const w = Math.floor(d / 7);
  return `${w}w ago`;
}

export default function ProductDetailView({
  product,
  relatedProducts,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const saved = isInWishlist(product.id);

  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [showFullSpecs, setShowFullSpecs] = useState(false);
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const ownerMenuRef = useRef<HTMLDivElement>(null);

  // Quick message state (not owner)
  const [quickMsg, setQuickMsg] = useState('Hi, is this still available?');
  const [quickSending, setQuickSending] = useState(false);
  const [quickSent, setQuickSent] = useState(false);
  const [quickError, setQuickError] = useState('');

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [canReview, setCanReview] = useState(false);

  const isService = product.listing_type === 'service';
  const isOwnListing = Boolean(user && user.id === product.seller_id);
  const isSold = product.availability === 'sold';

  useEffect(() => {
    try {
      const stored = localStorage.getItem('uniplug_recent_views');
      let ids: string[] = stored ? JSON.parse(stored) : [];
      ids = [product.id, ...ids.filter((id) => id !== product.id)].slice(0, 8);
      localStorage.setItem('uniplug_recent_views', JSON.stringify(ids));
    } catch {}

    async function loadReviews() {
      const revs = await MarketplaceService.getSellerReviews(product.seller_id);
      setReviews(revs);
    }
    loadReviews();

    async function checkCanReview() {
      if (!user || isOwnListing) {
        setCanReview(false);
        return;
      }
      try {
        const convs = await MarketplaceService.getConversations(user.id);
        const hasConv = convs.some(
          (c: Conversation) => c.seller_id === product.seller_id && c.buyer_id === user.id
        );
        setCanReview(hasConv);
      } catch {
        setCanReview(false);
      }
    }
    checkCanReview();

    // Close owner menu on outside click
    function handleClickOutside(e: MouseEvent) {
      if (ownerMenuRef.current && !ownerMenuRef.current.contains(e.target as Node)) {
        setOwnerMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [product.id, product.seller_id, user?.id, isOwnListing]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleSaveClick = () => {
    if (!user) {
      if (typeof window !== 'undefined') {
        router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      }
      return;
    }
    toggleWishlist(product.id);
  };

  const handleInitiateMessage = () => {
    if (!user) {
      if (typeof window !== 'undefined') {
        router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      }
      return;
    }
    setIsContactOpen(true);
  };

  // Quick message send
  const handleQuickSend = async () => {
    if (!user || !quickMsg.trim() || quickSending) return;
    setQuickSending(true);
    setQuickError('');
    try {
      const conv = await MarketplaceService.getOrCreateConversation(
        product.id,
        user.id,
        product.seller_id
      );
      await MarketplaceService.sendMessage(conv.id, user.id, quickMsg.trim());
      setQuickSent(true);
    } catch (err: any) {
      setQuickError(err?.message || 'Failed to send message.');
    } finally {
      setQuickSending(false);
    }
  };

  const handleToggleSold = async () => {
    const newStatus = isSold ? 'available' : 'sold';
    if (!isSold) {
      if (!window.confirm('Are you sure you want to mark this listing as sold?')) return;
    }
    await MarketplaceService.updateProduct(product.id, { availability: newStatus });
    window.location.reload();
  };

  const handleMarkUnavailable = async () => {
    await MarketplaceService.updateProduct(product.id, { availability: 'unavailable' });
    window.location.reload();
  };

  const handleDeleteListing = async () => {
    if (!window.confirm('Permanently delete this listing? This cannot be undone.')) return;
    if (!(await MarketplaceService.deleteProduct(product.id))) {
      alert('Could not remove this listing. Refresh and try again.');
      return;
    }
    router.push('/dashboard');
  };

  const handleOpenReview = () => {
    if (!user) {
      if (typeof window !== 'undefined') {
        router.push(`/auth/login?returnUrl=${encodeURIComponent(window.location.pathname)}`);
      }
      return;
    }
    setIsReviewModalOpen(true);
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim() || !user) return;
    setReviewSubmitting(true);
    try {
      const newRev = await MarketplaceService.addReview({
        seller_id: product.seller_id,
        reviewer_id: user.id,
        reviewer_name: user.full_name || 'Verified Buyer',
        reviewer_avatar: user.avatar_url || null,
        rating: ratingInput,
        comment: commentInput.trim(),
        product_id: product.id,
        product_title: product.title,
      });
      setReviews((prev) => [newRev, ...prev]);
      setCommentInput('');
      setIsReviewModalOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setReviewSubmitting(false);
    }
  };

  const seller: Profile = product.seller || {
    id: product.seller_id,
    full_name: 'Seller',
    email: '',
    allow_whatsapp: true,
    allow_phone_calls: true,
    phone_number: null,
    whatsapp_number: null,
    is_verified_seller: true,
    rating: 5.0,
    reviews_count: 0,
    is_suspended: false,
    is_admin: false,
    created_at: '',
    updated_at: '',
  };

  const sellerRating = seller.rating || 5.0;
  const sellerReviewsCount = reviews.length > 0 ? reviews.length : seller.reviews_count || 0;

  const whatsappLink =
    seller.allow_whatsapp && seller.whatsapp_number
      ? generateWhatsAppLink(
          seller.whatsapp_number,
          product.title,
          product.price,
          typeof window !== 'undefined' ? window.location.href : undefined
        )
      : null;

  // Description preview (4 lines ≈ 180 chars)
  const isDescLong = product.description.length > 180;
  const displayDescription =
    !isDescLong || showFullDesc
      ? product.description
      : `${product.description.slice(0, 180)}...`;

  const locationText =
    product.area && product.county
      ? `${product.area}, ${product.county}`
      : product.county || product.area || 'Kenya';

  // Meta line: "Like New · Dekut, Nyeri · Listed 5m ago"
  const metaParts = [
    product.condition || (isService ? 'Service' : undefined),
    locationText,
    `Listed ${formatRelativeTime(product.created_at)}`,
  ].filter(Boolean);

  // Specs grid data
  const specs: Array<{ label: string; value: string }> = [];
  if (product.brand) specs.push({ label: 'Brand', value: product.brand });
  if (product.condition && !isService) specs.push({ label: 'Condition', value: product.condition });
  if (product.working_hours && isService) specs.push({ label: 'Working Hours', value: product.working_hours });
  if (product.coverage_area && isService) specs.push({ label: 'Coverage Area', value: product.coverage_area });
  if (product.service_pricing_type && isService) {
    const pt = product.service_pricing_type;
    specs.push({ label: 'Price Type', value: pt === 'starting_at' ? 'Starting from' : pt === 'hourly' ? 'Per hour' : pt === 'fixed' ? 'Fixed' : 'Get a quote' });
  }
  if (product.listing_type) specs.push({ label: 'Type', value: product.listing_type === 'service' ? 'Service' : 'Product' });
  if (product.availability) specs.push({ label: 'Status', value: product.availability === 'sold' ? 'Sold' : product.availability === 'unavailable' ? 'Unavailable' : 'Available' });
  if (product.keywords && product.keywords.length > 0) specs.push({ label: 'Keywords', value: product.keywords.join(', ') });
  specs.push({ label: 'Area', value: locationText });
  const visibleSpecs = showFullSpecs ? specs : specs.slice(0, 4);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const isSelling = product.availability === 'available';
  const showQuickMsg = !isOwnListing && !isSold;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-6 space-y-4 pb-24 sm:pb-8 min-w-0">
      {/* Top bar: Back, Share, Save, Report */}
      <div className="flex items-center justify-between pb-2">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-4 text-xs">
          <button
            onClick={handleShare}
            className="inline-flex items-center gap-1 text-stone-600 hover:text-[#D97745] transition-colors font-medium"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>

          <button
            onClick={handleSaveClick}
            className="inline-flex items-center gap-1 text-stone-600 hover:text-[#D97745] transition-colors font-medium"
          >
            <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#D97745]' : ''}`} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            onClick={() => setIsReportOpen(true)}
            className="text-stone-500 hover:text-red-600 hover:underline font-medium"
          >
            Report
          </button>
        </div>
      </div>

      {/* 1. Gallery */}
      <ProductGallery images={product.images} title={product.title} />

      {/* 2. Title */}
      <h1 className="text-[20px] font-semibold text-[#242B32] leading-snug line-clamp-2">
        {product.title}
      </h1>

      {/* 3. Price (4px gap below title) */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[22px] font-bold text-[#D97745]">
          {formatCurrency(product.price)}
        </span>
        {product.is_negotiable && (
          <span className="text-xs font-semibold text-[#D97745] bg-[#D97745]/10 px-2 py-0.5 rounded-full">
            Negotiable
          </span>
        )}
      </div>

      {/* 4. Meta line (8px below price) */}
      <p className="text-sm text-stone-500 mt-2">
        {metaParts.join(' · ')}
      </p>

      {/* 5. Thin divider */}
      <div className="border-t border-stone-200" />

      {/* 6. Seller row (12px vertical padding, chevron, links to profile) */}
      <Link
        href={`/sellers/${seller.id}`}
        className="flex items-center justify-between gap-3 py-3 hover:bg-stone-50 transition-colors rounded-lg px-1"
      >
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar
            name={seller.full_name}
            avatarKey={seller.avatar_key}
            avatarUrl={seller.avatar_url}
            size="w-10 h-10"
            textSize="text-xs"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#242B32] truncate">{seller.full_name}</p>
            <div className="flex items-center gap-2 text-[11px] text-stone-500">
              {sellerReviewsCount > 0 ? (
                <span className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  {sellerRating} ({sellerReviewsCount})
                </span>
              ) : (
                <span className="font-semibold text-emerald-700">New</span>
              )}
              {seller.created_at && (
                <span>Member since {new Date(seller.created_at).getFullYear()}</span>
              )}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-stone-400 shrink-0" />
      </Link>

      {/* 7. Specs grid */}
      {specs.length > 0 && (
        <div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {visibleSpecs.map((spec, idx) => (
              <div key={idx} className="min-w-0">
                <p className="text-[11px] text-stone-500 font-medium">{spec.label}</p>
                <p className="text-xs text-[#242B32] font-semibold truncate">{spec.value}</p>
              </div>
            ))}
          </div>
          {specs.length > 4 && (
            <button
              type="button"
              onClick={() => setShowFullSpecs(!showFullSpecs)}
              className="mt-2 text-xs font-semibold text-[#D97745] hover:underline inline-flex items-center gap-0.5"
            >
              {showFullSpecs ? 'Show less' : `Show ${specs.length - 4} more`}
              {showFullSpecs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
      )}

      {/* 8. Description */}
      <div>
        <h2 className="text-base font-semibold text-[#242B32] mb-1">Description</h2>
        <p className="text-[15px] text-stone-600 leading-relaxed whitespace-pre-line">
          {displayDescription}
        </p>
        {isDescLong && (
          <button
            type="button"
            onClick={() => setShowFullDesc(!showFullDesc)}
            className="mt-1 text-xs font-semibold text-[#D97745] hover:underline inline-flex items-center gap-0.5"
          >
            <span>{showFullDesc ? 'Read less' : 'Read more'}</span>
            {showFullDesc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        )}
      </div>

      {/* 9. Quick message box (not owner) */}
      {showQuickMsg && (
        <div className="bg-stone-50 rounded-xl p-3 space-y-2">
          <p className="text-xs font-semibold text-[#242B32]">Message {seller.full_name}</p>
          {quickSent ? (
            <div className="flex items-center gap-2 text-xs text-emerald-700 bg-emerald-50 rounded-lg p-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Message sent! Check your Messages tab.
            </div>
          ) : (
            <>
              <textarea
                rows={2}
                value={quickMsg}
                onChange={(e) => setQuickMsg(e.target.value)}
                className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
                placeholder="Type your message..."
              />
              {quickError && (
                <p className="text-xs text-red-600">{quickError}</p>
              )}
              <button
                type="button"
                onClick={handleQuickSend}
                disabled={quickSending || !quickMsg.trim()}
                className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{quickSending ? 'Sending...' : 'Send'}</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* 10. Reviews */}
      <div className="border-t border-stone-200 pt-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-[#242B32]">
            Reviews ({reviews.length})
          </h2>

          {canReview && (
            <button
              onClick={handleOpenReview}
              className="text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Leave a Review</span>
            </button>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-stone-500 py-2">No reviews yet.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-2.5 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#242B32]">{rev.reviewer_name}</span>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-2.5 h-2.5 ${
                          i < rev.rating ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-stone-600 text-xs leading-relaxed">{rev.comment}</p>
                <div className="flex items-center justify-between text-[10px] text-stone-400 pt-0.5">
                  <span>Re: {rev.product_title || product.title}</span>
                  <span>{formatDate(rev.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 11. Similar listings */}
      {relatedProducts.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-[#242B32] mb-3">
            Similar {isService ? 'Services' : 'Listings'}
          </h2>
          <div className="grid grid-cols-2 gap-3 items-start">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Post a similar listing */}
      <div className="text-center pt-2">
        <Link
          href={`/sell?category=${product.category_id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97745] hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Post a similar listing</span>
        </Link>
      </div>

      {/* Safety note (13px grey just above contact bar) */}
      <p className="text-[13px] text-stone-500 text-center py-1">
        Inspect before you pay. Meet in a public spot.
      </p>

      {/* Slim sticky contact bar */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-stone-200 px-3 py-2 flex items-center gap-2 shadow-lg">
        {isOwnListing ? (
          <>
            <Link
              href={`/listings/${product.id}/edit`}
              className="flex-1 bg-[#D97745] text-white font-bold text-xs py-2.5 px-3 rounded-lg text-center"
            >
              Edit Listing
            </Link>
            <button
              type="button"
              onClick={handleToggleSold}
              className="flex-1 bg-stone-100 text-stone-800 font-bold text-xs py-2.5 px-3 rounded-lg text-center"
            >
              {isSold ? 'Reactivate' : 'Mark Sold'}
            </button>
            {/* ⋯ menu */}
            <div className="relative" ref={ownerMenuRef}>
              <button
                type="button"
                onClick={() => setOwnerMenuOpen(!ownerMenuOpen)}
                className="p-2 bg-stone-100 text-stone-700 rounded-lg"
                title="More options"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {ownerMenuOpen && (
                <div className="absolute bottom-full right-0 mb-1 w-40 bg-white border border-stone-200 rounded-lg shadow-lg py-1 text-xs z-40">
                  <button
                    type="button"
                    onClick={handleMarkUnavailable}
                    className="w-full text-left px-3 py-1.5 text-stone-700 hover:bg-stone-50"
                  >
                    Mark unavailable
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteListing}
                    className="w-full text-left px-3 py-1.5 text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={handleInitiateMessage}
              className="flex-1 bg-[#D97745] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isService ? 'Request service' : 'Message Seller'}</span>
            </button>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-emerald-600 text-white rounded-lg flex items-center justify-center shrink-0"
                title="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            )}

            {seller.allow_phone_calls && seller.phone_number && (
              <a
                href={`tel:${seller.phone_number}`}
                className="p-2.5 bg-[#242B32] text-white rounded-lg flex items-center justify-center shrink-0"
                title="Call"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
          </>
        )}
      </div>

      {/* Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full overflow-hidden shadow-xl border border-stone-200">
            <div className="p-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
              <h4 className="font-bold text-xs text-[#242B32]">Review {seller.full_name}</h4>
              <button onClick={() => setIsReviewModalOpen(false)}>
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>
            <form onSubmit={handleAddReview} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Rating</label>
                <div className="flex items-center gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button type="button" key={star} onClick={() => setRatingInput(star)} className="p-0.5">
                      <Star className={`w-5 h-5 ${star <= ratingInput ? 'fill-amber-400 text-amber-500' : 'text-stone-200'}`} />
                    </button>
                  ))}
                  <span className="font-semibold text-stone-600 ml-2">{ratingInput} / 5</span>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-stone-700 mb-1">Feedback</label>
                <textarea
                  required
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share details about your experience..."
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-3 py-1.5 border border-stone-200 rounded-lg text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-3 py-1.5 bg-[#D97745] text-white font-bold rounded-lg"
                >
                  {reviewSubmitting ? 'Posting...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contact Seller Modal */}
      <ContactSellerModal
        product={product}
        isOpen={isContactOpen}
        onClose={() => setIsContactOpen(false)}
      />

      {/* Report Modal */}
      <ReportListingModal
        product={product}
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
      />
    </div>
  );
}
