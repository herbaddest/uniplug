'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Share2,
  AlertTriangle,
  MapPin,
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
  const isDescLong = product.description.length > 220;
  const displayDescription =
    !isDescLong || showFullDesc
      ? product.description
      : `${product.description.slice(0, 220)}...`;

  return (
    <div className="max-w-6xl mx-auto px-4 py-4 sm:py-6 space-y-8">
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

      {/* Product Hero: Clean Two-Column Layout (Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Column: Gallery (6 cols) */}
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        {/* Right Column: Compact Product Information & Actions (6 cols) */}
        <div className="lg:col-span-6 space-y-4">
          {/* Breadcrumb & Condition */}
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#D97745]">
              {product.category?.name || 'Item for Sale'}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-stone-100 text-stone-700 border border-stone-200">
                {product.condition}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 capitalize">
                {product.availability}
              </span>
            </div>
          </div>

          {/* Title */}
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32] leading-snug">
            {product.title}
          </h1>

          {/* Price & Genuine Discount */}
          <div className="flex items-baseline gap-3 pb-3 border-b border-stone-100">
            <span className="text-2xl sm:text-3xl font-black text-[#D97745]">
              {formatCurrency(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-stone-400 line-through">
                  {formatCurrency(product.original_price)}
                </span>
                <span className="text-[11px] font-bold text-white bg-[#D97745] px-2 py-0.5 rounded">
                  Save {formatCurrency(product.original_price - product.price)}
                </span>
              </div>
            )}
          </div>

          {/* Compact Info Row: Pickup Spot & Listed Date */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-stone-600 bg-stone-50 p-2.5 rounded-xl border border-stone-200">
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E5B94B] shrink-0" />
              <span className="font-medium text-[#242B32]">{product.pickup_location}</span>
            </div>
            <span className="text-stone-300">•</span>
            <span className="text-stone-400 text-[11px]">
              Listed {formatDate(product.created_at)}
            </span>
          </div>

          {/* Compact Seller Card */}
          <div className="p-3 rounded-xl border border-stone-200 bg-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  seller.avatar_url ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'
                }
                alt={seller.full_name}
                className="w-10 h-10 rounded-full object-cover border border-stone-200"
              />
              <div>
                <span className="font-bold text-xs sm:text-sm text-[#242B32] block leading-tight">
                  {seller.full_name}
                </span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] text-emerald-700 font-semibold flex items-center gap-0.5">
                    <ShieldCheck className="w-2.5 h-2.5" />
                    Verified Seller
                  </span>
                  <span className="text-stone-300">•</span>
                  <div className="flex items-center gap-0.5 text-amber-700 font-bold text-[10px]">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                    <span>{sellerRating}</span>
                    <span className="text-stone-400 font-normal">({sellerReviewsCount})</span>
                  </div>
                </div>
              </div>
            </div>

            <span className="text-[10px] text-stone-400">
              {seller.campus_location || 'Campus'}
            </span>
          </div>

          {/* Contact Seller Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-2xs transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Message Seller</span>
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
                  <span>Call Seller</span>
                </a>
              )}
            </div>
          </div>

          {/* Description with Preview & Read More */}
          <div className="pt-2 border-t border-stone-100 text-xs">
            <span className="font-bold text-stone-500 uppercase tracking-wider text-[10px] block mb-1">
              Description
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
          <div className="flex items-center justify-between pt-3 border-t border-stone-100 text-xs">
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`flex items-center gap-1.5 font-bold py-1.5 px-3 rounded-lg border transition-colors ${
                saved
                  ? 'bg-[#D97745] text-white border-[#D97745]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-[#D97745]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? 'Saved' : 'Save for Later'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleShare}
                className="flex items-center gap-1 text-stone-600 hover:text-[#D97745] py-1.5 px-2.5 rounded-lg border border-stone-200 bg-white"
                title="Copy share link"
              >
                {copied ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Copied!</span>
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
                className="text-stone-400 hover:text-red-600 p-1.5 rounded-lg hover:bg-red-50"
                title="Report Listing"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Seller Reviews & Ratings Section */}
      <div className="pt-6 border-t border-stone-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm sm:text-base font-bold text-[#242B32]">
              Reviews for {seller.full_name}
            </h3>
            <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
              {sellerRating} ({sellerReviewsCount})
            </span>
          </div>

          <button
            onClick={() => setIsReviewModalOpen(true)}
            className="bg-white border border-[#D97745] text-[#D97745] hover:bg-[#D97745] hover:text-white text-xs font-bold px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Leave a Review</span>
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white p-4 rounded-xl border border-stone-200 text-center text-xs text-stone-500">
            No reviews yet for this seller.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white p-3 rounded-xl border border-stone-200 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src={
                        rev.reviewer_avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80'
                      }
                      alt={rev.reviewer_name}
                      className="w-6 h-6 rounded-full object-cover"
                    />
                    <span className="font-bold text-[#242B32]">{rev.reviewer_name}</span>
                  </div>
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

      {/* Seller's other listings */}
      {sellerOtherProducts.length > 0 && (
        <div className="pt-6 border-t border-stone-200">
          <ProductCardGridSection
            title={`More from ${seller.full_name}`}
            products={sellerOtherProducts}
          />
        </div>
      )}

      {/* Similar products */}
      {relatedProducts.length > 0 && (
        <div className="pt-6 border-t border-stone-200">
          <ProductCardGridSection
            title="Similar Items"
            products={relatedProducts}
          />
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
                  placeholder="Share details about meetup, communication, and item condition..."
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

function ProductCardGridSection({ title, products }: { title: string; products: Product[] }) {
  return (
    <div>
      <h3 className="text-sm sm:text-base font-bold text-[#242B32] mb-3">{title}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
