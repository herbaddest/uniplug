'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Send,
  Share2,
  MessageSquare,
  ArrowLeft,
  Star,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  CheckCircle2,
  MoreHorizontal,
} from 'lucide-react';
import { Product, Review, Conversation } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductGallery from './ProductGallery';
import ContactSellerModal from './ContactSellerModal';
import ReportListingModal from './ReportListingModal';
import ProductGrid from './ProductGrid';
import ShowContactButton from './ShowContactButton';
import UserAvatar from '@/components/ui/UserAvatar';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  canShowContact?: boolean;
  canShowWhatsapp?: boolean | null;
}

const safetyNote = 'Inspect before you pay. Meet in a public spot.';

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
  canShowContact = false,
  canShowWhatsapp = null,
}: ProductDetailViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const saved = isInWishlist(product.id);

  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [showFullSpecs, setShowFullSpecs] = useState(false);
  const [openMenu, setOpenMenu] = useState<'report' | 'owner' | null>(null);
  const reportMenuRef = useRef<HTMLDivElement>(null);
  const ownerMenuRef = useRef<HTMLDivElement>(null);
  const messageButtonRef = useRef<HTMLButtonElement>(null);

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
  const [reviewNotice, setReviewNotice] = useState('');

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
          (c: Conversation) => c.product_id === product.id && c.seller_id === product.seller_id && c.buyer_id === user.id
        );
        setCanReview(hasConv);
      } catch {
        setCanReview(false);
      }
    }
    checkCanReview();
  }, [product.id, product.seller_id, user?.id, isOwnListing]);

  useEffect(() => {
    if (!openMenu) return;

    const menu = openMenu === 'report' ? reportMenuRef.current : ownerMenuRef.current;
    function handlePointerDown(event: PointerEvent) {
      if (menu && !menu.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        menu?.querySelector('button')?.focus();
      }
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [openMenu]);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareStatus('Link copied');
    } catch {
      setShareStatus('Could not copy link');
    }
    window.setTimeout(() => setShareStatus(''), 2500);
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

  const handleCloseContact = () => {
    setIsContactOpen(false);
    requestAnimationFrame(() => messageButtonRef.current?.focus({ preventScroll: true }));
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
    if (!canReview) {
      setReviewNotice('Start a conversation about this listing to unlock reviews.');
      return;
    }
    setReviewNotice('');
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
      setReviewNotice('Could not submit your review. You can review each listing once after contacting its seller.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const seller = product.seller;
  const sellerName = seller?.full_name || 'Seller';
  const sellerRating = seller?.rating || 5.0;
  const sellerReviewsCount = reviews.length || seller?.reviews_count || 0;
  const memberSince = seller?.created_at ? `Member since ${new Date(seller.created_at).getFullYear()}` : '';
  const reviewSummary = sellerReviewsCount > 0
    ? `${sellerRating.toFixed(1)} ★ (${sellerReviewsCount} ${sellerReviewsCount === 1 ? 'review' : 'reviews'})`
    : 'No reviews yet';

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

  const conditionText = product.condition || (isService ? 'Service' : 'Condition not specified');
  const statusText = isSold ? 'Sold' : product.availability === 'unavailable' ? 'Unavailable' : 'Available';
  const listedTime = `Listed ${formatRelativeTime(product.created_at)}`;
  const metaParts = [
    product.condition || (isService ? 'Service' : undefined),
    locationText,
    listedTime,
  ].filter(Boolean);

  const additionalSpecs: Array<{ label: string; value: string }> = [];
  if (product.brand) additionalSpecs.push({ label: 'Brand', value: product.brand });
  if (product.working_hours && isService) additionalSpecs.push({ label: 'Working Hours', value: product.working_hours });
  if (product.coverage_area && isService) additionalSpecs.push({ label: 'Coverage Area', value: product.coverage_area });
  if (product.service_pricing_type && isService) {
    const pricingType = product.service_pricing_type;
    additionalSpecs.push({ label: 'Price Type', value: pricingType === 'starting_at' ? 'Starting from' : pricingType === 'hourly' ? 'Per hour' : pricingType === 'fixed' ? 'Fixed' : 'Get a quote' });
  }
  if (product.keywords && product.keywords.length > 0) additionalSpecs.push({ label: 'Keywords', value: product.keywords.join(', ') });
  const visibleSpecs = [
    { label: 'Condition', value: product.condition || (isService ? 'Not applicable' : 'Not specified') },
    { label: 'Type', value: isService ? 'Service' : 'Product' },
    { label: 'Status', value: statusText },
    { label: 'Area', value: locationText },
    ...(showFullSpecs ? additionalSpecs : []),
  ];

  const handleBack = () => {
    const { navigation } = window as Window & { navigation?: { canGoBack: boolean } };
    const hasSameOriginReferrer = document.referrer.startsWith(`${window.location.origin}/`);
    const canGoBack = navigation?.canGoBack ?? (window.history.length > 1 && hasSameOriginReferrer);

    if (canGoBack) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  const showQuickMsg = !isOwnListing && !isSold;

  return (
    <div className="mobile-with-bottom-bar mx-auto w-full min-w-0 max-w-7xl max-md:flex max-md:flex-1 max-md:flex-col max-md:gap-2 max-md:bg-stone-100 md:space-y-3 md:px-6 md:pb-20 md:pt-4 lg:px-8">
      <header className="flex items-center justify-between gap-3 max-md:bg-white max-md:px-[var(--mobile-page-inset)]">
        <button
          type="button"
          onClick={handleBack}
          aria-label="Back"
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-stone-700 transition-colors hover:text-brand-orange max-md:h-11 max-md:w-11"
        >
          <ArrowLeft className="h-5 w-5 md:h-4 md:w-4" aria-hidden="true" />
          <span className="hidden md:inline">Back</span>
        </button>

        <div ref={reportMenuRef} className="relative md:hidden">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'report' ? null : 'report')}
            aria-label="More listing options"
            aria-expanded={openMenu === 'report'}
            aria-controls="listing-report-menu"
            className="flex h-11 w-11 items-center justify-center text-brand-charcoal"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden="true" />
          </button>
          <div
            id="listing-report-menu"
            hidden={openMenu !== 'report'}
            className="absolute right-0 top-full z-20 w-32 rounded-lg border border-stone-200 bg-white py-1 shadow-lg"
          >
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setIsReportOpen(true);
              }}
              className="w-full px-3 py-2.5 text-left text-stone-700 hover:bg-stone-50"
            >
              Report
            </button>
          </div>
        </div>

        <div className="hidden items-center gap-4 text-xs md:flex">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1 text-stone-600 hover:text-[#D97745] transition-colors font-medium"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{shareStatus || 'Share'}</span>
          </button>

          <button
            type="button"
            onClick={handleSaveClick}
            className="inline-flex items-center gap-1 text-stone-600 hover:text-[#D97745] transition-colors font-medium"
          >
            <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current text-[#D97745]' : ''}`} />
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsReportOpen(true)}
            className="text-stone-500 hover:text-red-600 hover:underline font-medium"
          >
            Report
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-2 md:grid-cols-2 md:gap-6 lg:gap-8">
        <div className="min-w-0">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        <div className="min-w-0 max-md:flex max-md:flex-col max-md:gap-2 md:space-y-3">
          <header className="space-y-1 max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:pt-2.5 max-md:pb-1">
            <h1 className="mobile-custom-heading line-clamp-2 break-words text-xl font-semibold leading-tight text-[#242B32] max-md:text-[15px] max-md:font-normal md:text-2xl md:leading-tight">
              {product.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-[18px] font-bold leading-tight text-brand-orange md:text-[28px]">
                {formatCurrency(product.price)}
              </span>
              {product.is_negotiable && (
                <span className="mobile-secondary text-xs font-semibold text-brand-orange md:rounded-full md:bg-brand-orange/10 md:px-2 md:py-0.5">
                  Negotiable
                </span>
              )}
            </div>
            <p className="hidden break-words text-[15px] leading-snug text-stone-500 md:block">
              {metaParts.join(' · ')}
            </p>
            <p className="text-[12px] leading-snug text-stone-500 md:hidden">{conditionText} · {statusText}</p>
            <p className="break-words text-[13px] leading-snug text-brand-charcoal md:hidden">
              Pick up at {product.area?.trim() || product.county || 'Kenya'}
            </p>
            <div className="flex items-center justify-between gap-2 md:hidden">
              <time dateTime={product.created_at} className="text-[12px] leading-snug text-stone-500">{listedTime}</time>
              <div className="flex shrink-0 items-center gap-1">
                <span role="status" className="text-[11px] text-stone-500">{shareStatus}</span>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share listing"
                  className="flex h-9 w-9 items-center justify-center rounded-md text-stone-600 hover:text-brand-orange"
                >
                  <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveClick}
                  aria-label="Save listing"
                  aria-pressed={saved}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-stone-600 hover:text-brand-orange"
                >
                  <Heart className={`h-[18px] w-[18px] ${saved ? 'fill-current text-brand-orange' : ''}`} aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>

          <Link
            href={`/sellers/${product.seller_id}`}
            className="flex items-center justify-between gap-2 transition-colors hover:bg-stone-50 max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:py-2.5 md:border-y md:border-stone-200 md:px-1 md:py-1.5"
          >
            <div className="flex min-w-0 items-center gap-2">
              <UserAvatar
                name={sellerName}
                avatarKey={seller?.avatar_key}
                avatarUrl={seller?.avatar_url}
                size="w-8 h-8"
                className="max-md:hidden"
                textSize="text-xs"
              />
              <div className="min-w-0">
                <p className="mb-1 text-[11px] font-semibold leading-tight text-stone-500 md:hidden">SELLER</p>
                <p className="truncate text-[13px] font-medium leading-tight text-brand-charcoal md:text-sm md:font-semibold">{sellerName}</p>
                <p className="mt-0.5 text-[11px] leading-tight text-stone-500 md:hidden">{[memberSince, reviewSummary].filter(Boolean).join(' · ')}</p>
                <div className="hidden flex-wrap items-center gap-x-2 gap-y-0.5 text-xs leading-tight text-stone-500 md:flex">
                  {sellerReviewsCount > 0 ? (
                    <span className="flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                      {sellerRating} ({sellerReviewsCount})
                    </span>
                  ) : (
                    <span className="font-semibold text-emerald-700">New</span>
                  )}
                  {memberSince && <span>{memberSince}</span>}
                </div>
              </div>
            </div>
            <span className="flex shrink-0 items-center gap-0.5 text-stone-500">
              <span className="text-[12px] font-semibold text-brand-orange md:hidden">View</span>
              <ChevronRight className="h-4 w-4 md:text-stone-400" aria-hidden="true" />
            </span>
          </Link>

          <div className="hidden md:block">
            <dl className="grid grid-cols-2 gap-x-3 gap-y-2">
              {visibleSpecs.map((spec) => (
                <div key={spec.label} className="min-w-0">
                  <dt className="text-xs font-medium leading-tight text-stone-500">{spec.label}</dt>
                  <dd className="break-words text-sm font-semibold leading-snug text-brand-charcoal">{spec.value}</dd>
                </div>
              ))}
            </dl>
            {additionalSpecs.length > 0 && (
              <button
                type="button"
                onClick={() => setShowFullSpecs(!showFullSpecs)}
                className="mt-1.5 inline-flex items-center gap-0.5 text-xs font-semibold text-brand-orange hover:underline"
              >
                {showFullSpecs ? 'Show less' : `Show ${additionalSpecs.length} more`}
                {showFullSpecs ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>

          <section className="space-y-1 max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:py-2.5">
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
            {additionalSpecs.length > 0 && (
              <details className="pt-1 md:hidden">
                <summary className="cursor-pointer font-semibold text-brand-orange">More details</summary>
                <dl className="mt-1 space-y-1">
                  {additionalSpecs.map((spec) => (
                    <div key={spec.label} className="flex flex-wrap items-baseline gap-x-2">
                      <dt className="text-[11px] text-stone-500">{spec.label}:</dt>
                      <dd className="min-w-0 max-w-full break-words font-medium text-brand-charcoal">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
            <p className="border-t border-stone-100 pt-2 text-[11px] text-stone-500 md:hidden">{safetyNote}</p>
          </section>

          {showQuickMsg && (
            <section className="hidden space-y-1.5 rounded-xl bg-stone-50 p-2.5 md:block">
              <h2 className="text-lg font-semibold leading-tight text-[#242B32]">Message {sellerName}</h2>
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
      <section className="max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:py-2.5 md:border-t md:border-stone-200 md:pt-2.5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold leading-tight text-[#242B32] md:text-lg">
            Reviews ({reviews.length})
          </h2>

          {!isOwnListing && (
            <button
              type="button"
              onClick={handleOpenReview}
              className="text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Leave a Review</span>
            </button>
          )}
        </div>

        {reviewNotice && (
          <p role="status" className="mb-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800">
            {reviewNotice}
          </p>
        )}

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
        <div className="space-y-2 max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:py-2.5">
          <h2 className="text-lg font-semibold leading-tight text-[#242B32]">
            Similar {isService ? 'Services' : 'Listings'}
          </h2>
          <ProductGrid products={relatedProducts} />
        </div>
      )}

      <div className="flex flex-col items-center gap-3 text-center max-md:bg-white max-md:px-[var(--mobile-page-inset)] max-md:py-2.5">
        <Link
          href={`/sell?category=${product.category_id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D97745] hover:underline"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Post a similar listing</span>
        </Link>
        <p className="hidden text-[13px] text-stone-500 md:block">{safetyNote}</p>
      </div>

      {isOwnListing && (
        <div className="rounded-lg border border-stone-200 bg-white p-3 text-xs text-stone-700" role="status">
          <p>{canShowWhatsapp === null
            ? 'WhatsApp visibility could not be checked right now.'
            : canShowWhatsapp
              ? 'WhatsApp contact is enabled for eligible buyers. You see owner controls instead of the buyer contact button.'
              : 'WhatsApp contact is not visible to buyers. Enable contact on this listing or in account settings, and add a valid number.'}</p>
          <div className="mt-1 flex gap-3">
            <Link href={`/listings/${product.id}/edit`} className="font-semibold text-[#A34B27] underline">Edit listing contact</Link>
            <Link href="/dashboard?tab=settings" className="font-semibold text-[#A34B27] underline">Account settings</Link>
          </div>
        </div>
      )}

      {/* Slim sticky contact bar */}
      <div className={`mobile-bottom-bar fixed bottom-0 left-0 right-0 z-30 items-center gap-2 border-t border-stone-200 bg-white px-3 py-2 shadow-lg max-md:px-[var(--mobile-page-inset)] ${isContactOpen ? 'hidden' : 'flex'}`}>
        {isOwnListing ? (
          <>
            <Link
              href={`/listings/${product.id}/edit`}
              className="mobile-action min-w-0 flex-1 rounded-lg bg-brand-orange px-3 py-2.5 text-center text-xs font-bold text-white max-md:h-11 max-md:px-2"
            >
              Edit Listing
            </Link>
            <button
              type="button"
              onClick={handleToggleSold}
              className="mobile-action min-w-0 flex-1 rounded-lg bg-stone-100 px-3 py-2.5 text-center text-xs font-bold text-stone-800 max-md:h-11 max-md:px-2"
            >
              {isSold ? 'Reactivate' : 'Mark Sold'}
            </button>
            {/* ⋯ menu */}
            <div className="relative" ref={ownerMenuRef}>
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'owner' ? null : 'owner')}
                className="rounded-lg bg-stone-100 p-2 text-stone-700 max-md:flex max-md:h-11 max-md:w-9 max-md:items-center max-md:justify-center max-md:p-0"
                aria-label="More owner actions"
                aria-expanded={openMenu === 'owner'}
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              {openMenu === 'owner' && (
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
            ref={messageButtonRef}
            type="button"
            onClick={() => setIsContactOpen(true)}
            aria-haspopup="dialog"
            className="mobile-action flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand-orange px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-orange-hover max-md:h-11"
          >
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
            <span className="md:hidden">Message Seller</span>
            <span className="hidden md:inline">{isService ? 'Request service' : 'Message Seller'}</span>
          </button>
          {canShowContact && <ShowContactButton productId={product.id} productTitle={product.title} />}
          </>
        )}
      </div>

      {/* Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full overflow-hidden shadow-xl border border-stone-200">
            <div className="p-3 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
              <h4 className="font-bold text-xs text-[#242B32]">Review {sellerName}</h4>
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
        onClose={handleCloseContact}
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
