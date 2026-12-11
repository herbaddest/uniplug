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
import ProductGrid from './ProductGrid';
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
  const statusText = isSold ? 'Sold' : product.availability === 'unavailable' ? 'Unavailable' : 'Available';
  const specs: Array<{ label: string; value: string }> = [
    { label: 'Condition', value: product.condition || (isService ? 'Not applicable' : 'Not specified') },
    { label: 'Type', value: isService ? 'Service' : 'Product' },
    { label: 'Status', value: statusText },
    { label: 'Area', value: locationText },
  ];
  if (product.brand) specs.push({ label: 'Brand', value: product.brand });
  if (product.working_hours && isService) specs.push({ label: 'Working Hours', value: product.working_hours });
  if (product.coverage_area && isService) specs.push({ label: 'Coverage Area', value: product.coverage_area });
  if (product.service_pricing_type && isService) {
    const pt = product.service_pricing_type;
    specs.push({ label: 'Price Type', value: pt === 'starting_at' ? 'Starting from' : pt === 'hourly' ? 'Per hour' : pt === 'fixed' ? 'Fixed' : 'Get a quote' });
  }
  if (product.keywords && product.keywords.length > 0) specs.push({ label: 'Keywords', value: product.keywords.join(', ') });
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
    <div className="mobile-page mobile-stack mobile-with-bottom-bar mx-auto w-full min-w-0 max-w-7xl space-y-3 px-3 pb-20 pt-3 md:px-6 md:pt-4 lg:px-8">
      {/* Top bar: Back, Share, Save, Report */}
      <div className="flex items-center justify-between gap-3">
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

      <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 md:gap-6 lg:gap-8">
        <div className="relative min-w-0">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        <div className="min-w-0 space-y-3">
          <header className="space-y-1">
            <h1 className="mobile-custom-heading line-clamp-2 break-words text-xl font-semibold leading-tight text-[#242B32] max-md:text-[15px] max-md:font-normal md:text-2xl md:leading-tight">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[18px] font-bold leading-tight text-[#D97745] md:text-[28px]">
                {formatCurrency(product.price)}
              </span>
              {product.is_negotiable && (
                <span className="mobile-secondary rounded-full bg-[#D97745]/10 px-2 py-0.5 text-xs font-semibold text-[#D97745]">
                  Negotiable
                </span>
              )}
            </div>
            <p className="break-words text-[12px] leading-snug text-stone-500 md:text-[15px]">
              {metaParts.join(' · ')}
            </p>
          </header>

          <Link
            href={`/sellers/${seller.id}`}
            className="flex items-center justify-between gap-2 border-y border-stone-200 px-1 py-1.5 transition-colors hover:bg-stone-50"
          >
            <div className="flex min-w-0 items-center gap-2">
              <UserAvatar
                name={seller.full_name}
                avatarKey={seller.avatar_key}
                avatarUrl={seller.avatar_url}
                size="w-9 h-9 md:w-8 md:h-8"
                textSize="text-xs"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-[#242B32] max-md:font-medium">{seller.full_name}</p>
                <div className="mobile-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-tight text-stone-500">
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
            <ChevronRight className="h-4 w-4 shrink-0 text-stone-400" />
          </Link>

          {specs.length > 0 && (
            <div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 max-md:gap-y-1.5">
                {visibleSpecs.map((spec) => (
                  <div key={spec.label} className="min-w-0">
                    <dt className="mobile-secondary text-xs font-medium leading-tight text-stone-500">{spec.label}</dt>
                    <dd className="break-words text-sm font-semibold leading-snug text-[#242B32] max-md:font-medium">{spec.value}</dd>
                  </div>
                ))}
              </dl>
              {specs.length > 4 && (
                <button
                  type="button"
                  onClick={() => setShowFullSpecs(!showFullSpecs)}
                  className="mt-1.5 inline-flex items-center gap-0.5 text-xs font-semibold text-[#D97745] hover:underline"
                >
                  {showFullSpecs ? 'Show less' : `Show ${specs.length - 4} more`}
                  {showFullSpecs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
              )}
            </div>
          )}

          <section className="space-y-1">
            <h2 className="text-base font-semibold leading-tight text-[#242B32] md:text-lg">Description</h2>
            <p className="whitespace-pre-line break-words text-sm leading-normal text-stone-600 md:text-base">
              {displayDescription}
            </p>
            {isDescLong && (
              <button
                type="button"
                onClick={() => setShowFullDesc(!showFullDesc)}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#D97745] hover:underline"
              >
                <span>{showFullDesc ? 'Read less' : 'Read more'}</span>
                {showFullDesc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </section>

          {showQuickMsg && (
            <section className="space-y-1.5 rounded-xl bg-stone-50 p-2.5 max-md:p-2">
              <h2 className="text-lg font-semibold leading-tight text-[#242B32]">Message {seller.full_name}</h2>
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
                    className="block w-full resize-none rounded-lg border border-stone-200 p-2 text-sm focus:border-[#D97745] focus:outline-none"
                    placeholder="Type your message..."
                  />
                  {quickError && (
                    <p className="text-xs text-red-600">{quickError}</p>
                  )}
                  <button
                    type="button"
                    onClick={handleQuickSend}
                    disabled={quickSending || !quickMsg.trim()}
                    className="mobile-action w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs py-2 rounded-lg transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{quickSending ? 'Sending...' : 'Send'}</span>
                  </button>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      {/* 10. Reviews */}
      <section className="border-t border-stone-200 pt-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold leading-tight text-[#242B32] md:text-lg">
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
          <p className="text-sm text-stone-500">No reviews yet.</p>
        ) : (
          <div className="divide-y divide-stone-100">
            {reviews.map((rev) => (
              <div key={rev.id} className="py-2 text-xs space-y-1 max-md:py-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#242B32]">{rev.reviewer_name}</span>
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
                <p className="text-sm leading-normal text-stone-600 md:leading-relaxed">{rev.comment}</p>
                <div className="flex items-center justify-between text-[10px] text-stone-400 pt-0.5">
                  <span>Re: {rev.product_title || product.title}</span>
                  <span>{formatDate(rev.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 11. Similar listings */}
      {relatedProducts.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold leading-tight text-[#242B32]">
            Similar {isService ? 'Services' : 'Listings'}
          </h2>
          <ProductGrid products={relatedProducts} />
        </div>
      )}

      <div className="flex flex-col items-center gap-3 text-center">
        <Link
          href={`/sell?category=${product.category_id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97745] hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Post a similar listing</span>
        </Link>
        <p className="mobile-secondary text-[13px] text-stone-500">
          Inspect before you pay. Meet in a public spot.
        </p>
      </div>

      {/* Slim sticky contact bar */}
      <div className="mobile-bottom-bar fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-stone-200 px-3 py-2 flex items-center gap-2 shadow-lg max-md:px-[var(--mobile-page-inset)]">
        {isOwnListing ? (
          <>
            <Link
              href={`/listings/${product.id}/edit`}
              className="mobile-action flex-1 bg-[#D97745] text-white font-bold text-xs py-2.5 px-3 rounded-lg text-center"
            >
              Edit Listing
            </Link>
            <button
              type="button"
              onClick={handleToggleSold}
              className="mobile-action flex-1 bg-stone-100 text-stone-800 font-bold text-xs py-2.5 px-3 rounded-lg text-center"
            >
              {isSold ? 'Reactivate' : 'Mark Sold'}
            </button>
            {/* ⋯ menu */}
            <div className="relative" ref={ownerMenuRef}>
              <button
                type="button"
                onClick={() => setOwnerMenuOpen(!ownerMenuOpen)}
                className="p-2 bg-stone-100 text-stone-700 rounded-lg max-md:flex max-md:h-9 max-md:w-9 max-md:items-center max-md:justify-center max-md:p-0"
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
              className="mobile-action flex-1 bg-[#D97745] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isService ? 'Request service' : 'Message Seller'}</span>
            </button>

            {whatsappLink && (
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-emerald-600 text-white rounded-lg flex items-center justify-center shrink-0 max-md:h-9 max-md:w-9 max-md:p-0"
                title="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            )}

            {seller.allow_phone_calls && seller.phone_number && (
              <a
                href={`tel:${seller.phone_number}`}
                className="p-2.5 bg-[#242B32] text-white rounded-lg flex items-center justify-center shrink-0 max-md:h-9 max-md:w-9 max-md:p-0"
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
