'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Share2,
  AlertTriangle,
  MapPin,
  Clock,
  ShieldCheck,
  MessageSquare,
  Phone,
  CheckCircle,
  ArrowLeft,
  Star,
  Plus,
  X,
  MessageCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Product, Profile, Review } from '@/types';
import { formatCurrency, formatDate, generateWhatsAppLink } from '@/lib/utils';
import { useWishlist } from '@/context/wishlist-context';
import { useAuth } from '@/context/auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductGallery from './ProductGallery';
import ContactSellerModal from './ContactSellerModal';
import ReportListingModal from './ReportListingModal';
import ProductCard from './ProductCard';

interface ProductDetailViewProps {
  product: Product;
  relatedProducts: Product[];
  sellerOtherProducts: Product[];
}

export default function ProductDetailView({
  product,
  relatedProducts,
  sellerOtherProducts,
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

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const isService =
    product.listing_type === 'service' || product.id.startsWith('serv-');

  useEffect(() => {
    try {
      const stored = localStorage.getItem('campus_market_recent_views');
      let ids: string[] = stored ? JSON.parse(stored) : [];
      ids = [product.id, ...ids.filter((id) => id !== product.id)].slice(0, 8);
      localStorage.setItem('campus_market_recent_views', JSON.stringify(ids));
    } catch (e) {
      console.error('Failed to update recent views:', e);
    }

    async function loadReviews() {
      const revs = await MarketplaceService.getSellerReviews(product.seller_id);
      setReviews(revs);
    }
    loadReviews();
  }, [product.id, product.seller_id]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;

    setReviewSubmitting(true);
    const newRev = await MarketplaceService.addReview({
      seller_id: product.seller_id,
      reviewer_id: user?.id || 'guest-buyer',
      reviewer_name: user?.full_name || 'Verified Buyer',
      reviewer_avatar: user?.avatar_url || null,
      rating: ratingInput,
      comment: commentInput.trim(),
      product_id: product.id,
      product_title: product.title,
    });

    setReviews((prev) => [newRev, ...prev]);
    setCommentInput('');
    setIsReviewModalOpen(false);
    setReviewSubmitting(false);
  };

  const seller: Profile = product.seller || {
    id: product.seller_id,
    full_name: 'Verified Seller',
    email: 'seller@campus.ac.ke',
    allow_whatsapp: true,
    allow_phone_calls: true,
    phone_number: '0712345678',
    whatsapp_number: '0712345678',
    is_verified_seller: true,
    is_verified_student: true,
    rating: 4.9,
    reviews_count: 24,
    is_suspended: false,
    is_admin: false,
    created_at: '',
    updated_at: '',
  };

  const sellerRating = seller.rating || 4.9;
  const sellerReviewsCount = reviews.length > 0 ? reviews.length : seller.reviews_count || 18;

  const whatsappLink =
    seller.allow_whatsapp && seller.whatsapp_number
      ? generateWhatsAppLink(
          seller.whatsapp_number,
          product.title,
          product.price,
          typeof window !== 'undefined' ? window.location.href : undefined
        )
      : null;

  // Description preview logic
  const isDescLong = product.description.length > 200;
  const displayDescription =
    !isDescLong || showFullDesc
      ? product.description
      : `${product.description.slice(0, 200)}...`;

  return (
    <div className="max-w-5xl mx-auto px-4 py-4 sm:py-6 space-y-6">
      {/* Back Button Navigation */}
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-2xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Listings</span>
        </button>
      </div>

      {/* Two-Column Layout (Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start bg-white border border-[#E3DAC9] rounded-2xl p-4 sm:p-6 shadow-2xs">
        {/* Left Column: Gallery (5 cols) */}
        <div className="lg:col-span-5">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        {/* Right Column: Compact Details & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-3.5">
          {/* Header Meta: Category & Listing Type */}
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-semibold text-[#D97745]">
              {product.category?.name || (isService ? 'Service' : 'Product')}
            </span>
            <span className="text-stone-400 text-[11px]">
              Listed {formatDate(product.created_at)}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-lg sm:text-xl font-bold text-[#242B32] leading-snug">
            {product.title}
          </h1>

          {/* Pricing Row */}
          <div className="flex items-baseline gap-2.5 pb-2.5 border-b border-stone-100">
            {isService && (
              <span className="text-xs text-stone-500 font-medium">Starting from</span>
            )}
            <span className="text-xl sm:text-2xl font-black text-[#D97745]">
              {formatCurrency(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-stone-400 line-through">
                  {formatCurrency(product.original_price)}
                </span>
                <span className="text-[10px] font-bold text-[#D97745] bg-[#D97745]/10 px-1.5 py-0.2 rounded">
                  Save {formatCurrency(product.original_price - product.price)}
                </span>
              </div>
            )}
          </div>

          {/* Attributes Row: Plain text with subtle styling (No neon badge clutter!) */}
          <div className="grid grid-cols-2 gap-2 text-xs py-1">
            {!isService ? (
              <div className="text-stone-600">
                <span className="text-stone-400 block text-[11px]">Condition</span>
                <span className="font-semibold text-[#242B32]">{product.condition || 'Pre-owned'}</span>
              </div>
            ) : (
              <div className="text-stone-600">
                <span className="text-stone-400 block text-[11px]">Working Hours</span>
                <span className="font-semibold text-[#242B32]">{product.working_hours || 'Mon - Sat: 9 AM - 6 PM'}</span>
              </div>
            )}

            <div className="text-stone-600">
              <span className="text-stone-400 block text-[11px]">{isService ? 'Service Coverage' : 'Location'}</span>
              <div className="flex items-center gap-1 font-semibold text-[#242B32] truncate">
                <MapPin className="w-3.5 h-3.5 text-[#E5B94B] shrink-0" />
                <span className="truncate">{product.coverage_area || product.pickup_location}</span>
              </div>
            </div>
          </div>

          {/* Compact Seller / Provider Info Row */}
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
            <div className="flex items-center gap-2">
              <img
                src={
                  seller.avatar_url ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                }
                alt={seller.full_name}
                className="w-8 h-8 rounded-full object-cover border border-stone-200"
              />
              <div>
                <span className="font-bold text-[#242B32] block leading-tight">
                  {seller.full_name}
                </span>
                <span className="text-[10px] text-stone-500">
                  Verified Seller • ★ {sellerRating} ({sellerReviewsCount})
                </span>
              </div>
            </div>

            <span className="text-[10px] text-stone-400">
              {seller.campus_location || 'Campus Area'}
            </span>
          </div>

          {/* Contact Action Buttons */}
          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isService ? 'Book / Inquire via Message' : 'Message Seller'}</span>
            </button>

            <div className="flex gap-2">
              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}

              {seller.allow_phone_calls && seller.phone_number && (
                <a
                  href={`tel:${seller.phone_number}`}
                  className="flex-1 bg-[#242B32] hover:bg-black text-white font-bold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-center"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              )}
            </div>
          </div>

          {/* Description with Preview & Read More */}
          <div className="pt-2 border-t border-stone-100 text-xs">
            <span className="font-bold text-stone-500 uppercase tracking-wider text-[10px] block mb-1">
              About this {isService ? 'Service' : 'Item'}
            </span>
            <p className="text-stone-700 leading-relaxed whitespace-pre-line text-xs">
              {displayDescription}
            </p>
            {isDescLong && (
              <button
                type="button"
                onClick={() => setShowFullDesc(!showFullDesc)}
                className="mt-1 text-xs font-bold text-[#D97745] hover:underline inline-flex items-center gap-0.5"
              >
                <span>{showFullDesc ? 'Show Less' : 'Read More'}</span>
                {showFullDesc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>

          {/* Action Row: Wishlist, Share, Report */}
          <div className="flex items-center justify-between pt-2 border-t border-stone-100 text-xs">
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`flex items-center gap-1.5 font-semibold py-1 px-2.5 rounded-lg border transition-colors ${
                saved
                  ? 'bg-[#D97745] text-white border-[#D97745]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-[#D97745]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleShare}
                className="flex items-center gap-1 text-stone-600 hover:text-[#D97745] py-1 px-2 rounded-lg border border-stone-200 bg-white"
                title="Copy share link"
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>

              <button
                onClick={() => setIsReportOpen(true)}
                className="text-stone-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50"
                title="Report Listing"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Seller Reviews & Ratings */}
      <div className="bg-white border border-[#E3DAC9] rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#242B32]">
              Reviews for {seller.full_name}
            </h3>
            <span className="text-xs text-stone-500 font-medium">
              ★ {sellerRating} ({sellerReviewsCount} reviews)
            </span>
          </div>

          <button
            onClick={() => setIsReviewModalOpen(true)}
            className="text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1"
          >
            <Plus className="w-3 h-3" />
            <span>Leave a Review</span>
          </button>
        </div>

        {reviews.length === 0 ? (
          <p className="text-xs text-stone-500 py-2">No reviews yet for this seller.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-2.5 rounded-xl border border-stone-200 text-xs space-y-1 bg-stone-50/50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#242B32]">{rev.reviewer_name}</span>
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
                <p className="text-stone-600 text-[11px] leading-relaxed">{rev.comment}</p>
                <span className="text-[10px] text-stone-400 block pt-0.5">
                  {formatDate(rev.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* More from Seller */}
      {sellerOtherProducts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#242B32]">
            More from {seller.full_name}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {sellerOtherProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Similar Items */}
      {relatedProducts.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-[#242B32]">
            Similar {isService ? 'Services' : 'Listings'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Leave Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl border border-stone-200">
            <div className="p-3.5 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between">
              <h4 className="font-bold text-xs sm:text-sm text-[#242B32]">Review {seller.full_name}</h4>
              <button onClick={() => setIsReviewModalOpen(false)}>
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>

            <form onSubmit={handleAddReview} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Rating</label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRatingInput(star)}
                      className="p-1 text-amber-500"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= ratingInput ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="font-bold text-stone-700 ml-2">{ratingInput} / 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Feedback</label>
                <textarea
                  required
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Share details about meetup, communication, and service/item quality..."
                  className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-3 py-1.5 border border-stone-200 rounded-lg font-semibold text-stone-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="px-4 py-1.5 bg-[#D97745] hover:bg-[#C26332] text-white font-bold rounded-lg transition-colors"
                >
                  {reviewSubmitting ? 'Posting...' : 'Submit Review'}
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
