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
  Calendar,
  Eye,
  MessageSquare,
  Phone,
  Tag,
  CheckCircle,
  HelpCircle,
  ArrowLeft,
  Star,
  Plus,
  X,
  MessageCircle,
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
  const { user, isAuthenticated } = useAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const saved = isInWishlist(product.id);

  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  // Store in recently viewed and load reviews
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

  return (
    <div className="max-w-7xl mx-auto px-4 py-4 sm:py-6 space-y-8">
      {/* Back Button Navigation */}
      <div>
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Listings</span>
        </button>
      </div>

      {/* Product Main Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Images Gallery (5 cols) */}
        <div className="lg:col-span-5">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        {/* Center: Details & Pricing (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Category & Status */}
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-semibold text-[#D97745]">
              {product.category?.name || 'Item for Sale'}
            </span>
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Verified Seller Listing
            </span>
          </div>

          {/* Title */}
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32] leading-snug">
            {product.title}
          </h1>

          {/* Price & Discount */}
          <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E3DAC9] flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-black text-[#D97745]">
              {formatCurrency(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-stone-400 line-through">
                  {formatCurrency(product.original_price)}
                </span>
                <span className="text-xs font-bold text-white bg-[#D97745] px-2 py-0.5 rounded">
                  Save {formatCurrency(product.original_price - product.price)}
                </span>
              </div>
            )}
          </div>

          {/* Key Attributes */}
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <span className="text-stone-400 block text-[11px]">Condition</span>
              <span className="font-bold text-[#242B32]">{product.condition}</span>
            </div>
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <span className="text-stone-400 block text-[11px]">Availability</span>
              <span className="font-bold text-emerald-700 capitalize">
                {product.availability}
              </span>
            </div>
            {product.brand && (
              <div className="p-2.5 rounded-lg bg-white border border-stone-200">
                <span className="text-stone-400 block text-[11px]">Brand</span>
                <span className="font-bold text-[#242B32]">{product.brand}</span>
              </div>
            )}
            <div className="p-2.5 rounded-lg bg-white border border-stone-200">
              <span className="text-stone-400 block text-[11px]">Listed Date</span>
              <span className="font-bold text-[#242B32]">{formatDate(product.created_at)}</span>
            </div>
          </div>

          {/* Campus Pickup Spot */}
          <div className="p-3 rounded-xl bg-white border border-stone-200 flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#E5B94B] shrink-0 mt-0.5" />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
                Pickup Location
              </span>
              <p className="text-xs font-bold text-[#242B32] mt-0.5">
                {product.pickup_location}
              </p>
            </div>
          </div>

          {/* Full Description */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Description
            </h3>
            <div className="bg-white p-3.5 rounded-xl border border-stone-200 text-xs sm:text-sm text-stone-700 leading-relaxed whitespace-pre-line">
              {product.description}
            </div>
          </div>

          {/* Tags */}
          {product.keywords && product.keywords.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 pt-1">
              {product.keywords.map((kw, idx) => (
                <span
                  key={idx}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 font-medium"
                >
                  #{kw}
                </span>
              ))}
            </div>
          )}

          {/* Action Row: Wishlist, Share, Report */}
          <div className="flex items-center justify-between pt-3 border-t border-stone-200 text-xs">
            <button
              onClick={() => toggleWishlist(product.id)}
              className={`flex items-center gap-1.5 font-bold py-1.5 px-3 rounded-lg border transition-colors ${
                saved
                  ? 'bg-[#D97745] text-white border-[#D97745]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-[#D97745]'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              <span>{saved ? 'Saved' : 'Save Item'}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={handleShare}
                className="flex items-center gap-1 text-stone-600 hover:text-[#D97745] py-1.5 px-3 rounded-lg border border-stone-200 bg-white"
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

        {/* Right: Seller Profile Card & Contact Actions (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white border border-[#E3DAC9] rounded-2xl p-5 shadow-xs space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
              Seller Profile
            </span>

            <div className="flex items-center gap-3">
              <img
                src={
                  seller.avatar_url ||
                  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'
                }
                alt={seller.full_name}
                className="w-12 h-12 rounded-xl object-cover border border-stone-200"
              />
              <div>
                <h4 className="font-bold text-sm text-[#242B32]">{seller.full_name}</h4>
                <div className="flex items-center gap-1 text-[11px] text-emerald-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Verified Seller</span>
                </div>
                {/* Rating display */}
                <div className="flex items-center gap-1 text-xs text-amber-700 font-bold mt-0.5">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                  <span>{sellerRating}</span>
                  <span className="text-stone-400 font-normal">({sellerReviewsCount} reviews)</span>
                </div>
              </div>
            </div>

            {seller.bio && (
              <p className="text-xs text-stone-500 italic bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                "{seller.bio}"
              </p>
            )}

            {/* Direct Contact Actions */}
            <div className="space-y-2 pt-2 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setIsContactOpen(true)}
                className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message Seller</span>
              </button>

              {whatsappLink && (
                <a
                  href={whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors text-center"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Contact on WhatsApp</span>
                </a>
              )}

              {seller.allow_phone_calls && seller.phone_number && (
                <a
                  href={`tel:${seller.phone_number}`}
                  className="w-full bg-[#242B32] hover:bg-black text-white font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors text-center"
                >
                  <Phone className="w-4 h-4" />
                  <span>Call {seller.phone_number}</span>
                </a>
              )}
            </div>

            <div className="pt-2 text-[11px] text-stone-400 space-y-1">
              <div className="flex justify-between">
                <span>Views:</span>
                <span className="font-semibold text-stone-600">{product.views_count}</span>
              </div>
              <div className="flex justify-between">
                <span>Enquiries:</span>
                <span className="font-semibold text-stone-600">{product.enquiries_count}</span>
              </div>
            </div>
          </div>

          {/* Safety Reminder */}
          <div className="bg-[#FAF7F2] border border-[#E3DAC9] rounded-2xl p-4 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-[#242B32]">
              <HelpCircle className="w-3.5 h-3.5 text-[#D97745]" />
              <span>Safe Meetup Advice</span>
            </div>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Meet in a public venue (Student Center, Library, or Cafeteria). Inspect and test the item before making payment.
            </p>
          </div>
        </div>
      </div>

      {/* Seller Reviews & Ratings Section */}
      <div className="pt-6 border-t border-stone-200">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[#242B32] flex items-center gap-2">
              <span>Customer Reviews & Seller Rating</span>
              <span className="inline-flex items-center gap-1 text-sm font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {sellerRating} / 5.0
              </span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              Verified feedback from buyers who transacted with {seller.full_name}
            </p>
          </div>

          <button
            onClick={() => setIsReviewModalOpen(true)}
            className="bg-white border border-[#D97745] text-[#D97745] hover:bg-[#D97745] hover:text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Leave a Review</span>
          </button>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white p-6 rounded-xl border border-stone-200 text-center text-xs text-stone-500">
            No reviews yet for this seller. Be the first to leave feedback after transacting!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white p-3.5 rounded-xl border border-stone-200 shadow-xs space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img
                      src={
                        rev.reviewer_avatar ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80'
                      }
                      alt={rev.reviewer_name}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                    <span className="font-bold text-[#242B32]">{rev.reviewer_name}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`w-3 h-3 ${
                          i < rev.rating ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-stone-700 leading-relaxed text-[11px]">{rev.comment}</p>

                <div className="flex items-center justify-between text-[10px] text-stone-400 pt-1 border-t border-stone-100">
                  <span>Re: {rev.product_title || product.title}</span>
                  <span>{formatDate(rev.created_at)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Seller's other listings */}
      {sellerOtherProducts.length > 0 && (
        <div className="pt-6 border-t border-stone-200">
          <ProductCardGridSection
            title={`More listings by ${seller.full_name}`}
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
            <div className="p-4 bg-[#FAF8F5] border-b border-[#E3DAC9] flex items-center justify-between">
              <h4 className="font-bold text-sm text-[#242B32]">Review {seller.full_name}</h4>
              <button onClick={() => setIsReviewModalOpen(false)}>
                <X className="w-4 h-4 text-stone-500" />
              </button>
            </div>

            <form onSubmit={handleAddReview} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-stone-700 mb-1">Rating (Stars)</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRatingInput(star)}
                      className="p-1 text-amber-500 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= ratingInput ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="font-bold text-stone-700 ml-2">{ratingInput} of 5 Stars</span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-stone-700 mb-1">Your Feedback</label>
                <textarea
                  required
                  rows={3}
                  value={commentInput}
                  onChange={(e) => setCommentInput(e.target.value)}
                  placeholder="Describe your meetup experience, communication, item condition, etc..."
                  className="w-full text-xs p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="px-3 py-1.5 border border-stone-200 rounded-lg font-bold text-stone-600 hover:bg-stone-50"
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
      <h3 className="text-base sm:text-lg font-bold text-[#242B32] mb-3">{title}</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
