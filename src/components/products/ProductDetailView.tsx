'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Heart,
  Share2,
  MapPin,
  MessageSquare,
  Phone,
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
    rating: 4.9,
    reviews_count: 24,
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

  // Description preview
  const isDescLong = product.description.length > 180;
  const displayDescription =
    !isDescLong || showFullDesc
      ? product.description
      : `${product.description.slice(0, 180)}...`;

  return (
    <div className="max-w-5xl mx-auto px-4 py-3 sm:py-5 space-y-5">
      {/* 1. Compact Header: Back, Share, Save, Report */}
      <div className="flex items-center justify-between pb-2.5 border-b border-stone-200">
        <button
          type="button"
          onClick={() => router.back()}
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
            onClick={() => toggleWishlist(product.id)}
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

      {/* 2. Flat Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Gallery (5 cols) */}
        <div className="lg:col-span-5">
          <ProductGallery images={product.images} title={product.title} />
        </div>

        {/* Right: Compact Details & Actions (7 cols) */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span className="font-semibold text-[#D97745]">
              {product.category?.name || (isService ? 'Service' : 'Product')}
            </span>
            <span className="text-stone-400 text-[11px]">
              Listed {formatDate(product.created_at)}
            </span>
          </div>

          <h1 className="text-lg sm:text-xl font-bold text-[#242B32] leading-snug">
            {product.title}
          </h1>

          {/* Pricing */}
          <div className="flex items-baseline gap-2 pb-2 border-b border-stone-100">
            {isService && (
              <span className="text-xs text-stone-500 font-medium">Starting from</span>
            )}
            <span className="text-xl sm:text-2xl font-black text-[#D97745]">
              {formatCurrency(product.price)}
            </span>
            {product.original_price && product.original_price > product.price && (
              <span className="text-xs text-stone-400 line-through">
                {formatCurrency(product.original_price)}
              </span>
            )}
          </div>

          {/* Condition / Working Hours (Plain text, no neon badges) */}
          <div className="text-xs text-stone-600 space-y-1">
            {!isService && product.condition && (
              <p>
                <span className="text-stone-400">Condition:</span>{' '}
                <span className="font-semibold text-[#242B32]">{product.condition}</span>
              </p>
            )}
            {isService && product.working_hours && (
              <p>
                <span className="text-stone-400">Hours:</span>{' '}
                <span className="font-semibold text-[#242B32]">{product.working_hours}</span>
              </p>
            )}
          </div>

          {/* Location Shown Once, in full, with inspect line */}
          <div className="py-2 text-xs border-y border-stone-100">
            <div className="flex items-center gap-1.5 font-semibold text-[#242B32]">
              <MapPin className="w-3.5 h-3.5 text-[#D97745] shrink-0" />
              <span>
                {product.area && product.county
                  ? `${product.area}, ${product.county}`
                  : product.pickup_location}
              </span>
            </div>
            <p className="text-[11px] text-stone-500 mt-0.5 pl-5">
              Inspect in person before you pay. Meet in a public spot.
            </p>
          </div>

          {/* Seller / Provider Info Row (Location not repeated here) */}
          <div className="flex items-center justify-between py-2 text-xs">
            <div className="flex items-center gap-2.5">
              <img
                src={
                  seller.avatar_url ||
                  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=100&q=80'
                }
                alt={seller.full_name}
                className="w-8 h-8 rounded-full object-cover border border-stone-200"
              />
              <div>
                <span className="font-bold text-[#242B32] block leading-tight">
                  {seller.full_name}
                </span>
                <span className="text-[11px] text-stone-500">
                  ★ {sellerRating} ({sellerReviewsCount} reviews)
                </span>
              </div>
            </div>
          </div>

          {/* Desktop Contact Buttons */}
          <div className="hidden sm:block space-y-2 pt-1">
            <button
              type="button"
              onClick={() => setIsContactOpen(true)}
              className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{isService ? 'Book / Inquire via Message' : 'Message Seller'}</span>
            </button>

            {(whatsappLink || (seller.allow_phone_calls && seller.phone_number)) && (
              <div className="flex gap-2">
                {whatsappLink && (
                  <a
                    href={whatsappLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-center"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {seller.allow_phone_calls && seller.phone_number && (
                  <a
                    href={`tel:${seller.phone_number}`}
                    className="flex-1 bg-stone-100 hover:bg-stone-200 text-[#242B32] font-semibold text-xs py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-colors text-center border border-stone-200"
                  >
                    <Phone className="w-3.5 h-3.5 text-stone-600" />
                    <span>Call</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Description Preview & Read More */}
          <div className="pt-2 border-t border-stone-100 text-xs">
            <span className="font-semibold text-stone-700 block mb-1">
              Description
            </span>
            <p className="text-stone-600 leading-relaxed whitespace-pre-line text-xs">
              {displayDescription}
            </p>
            {isDescLong && (
              <button
                type="button"
                onClick={() => setShowFullDesc(!showFullDesc)}
                className="mt-1 text-xs font-semibold text-[#D97745] hover:underline inline-flex items-center gap-0.5"
              >
                <span>{showFullDesc ? 'Show Less' : 'Read More'}</span>
                {showFullDesc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 3. Flat Reviews List with Dividers */}
      <div className="pt-5 border-t border-stone-200 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-[#242B32]">
              Customer Reviews
            </h3>
            <span className="text-xs text-stone-500">
              ★ {sellerRating} ({sellerReviewsCount})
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
                <span className="text-[10px] text-stone-400 block">
                  {formatDate(rev.created_at)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* More from Seller */}
      {sellerOtherProducts.length > 0 && (
        <div className="pt-5 border-t border-stone-200 space-y-3">
          <h3 className="text-sm font-bold text-[#242B32]">
            More from {seller.full_name}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-start">
            {sellerOtherProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Similar Items */}
      {relatedProducts.length > 0 && (
        <div className="pt-5 border-t border-stone-200 space-y-3">
          <h3 className="text-sm font-bold text-[#242B32]">
            Similar {isService ? 'Services' : 'Listings'}
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-start">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </div>
      )}

      {/* Mobile Sticky Contact Bar (Sticky Message button with smaller WhatsApp/Call above bottom nav) */}
      <div className="sm:hidden fixed bottom-12 left-0 right-0 z-30 bg-white border-t border-stone-200 p-2 flex items-center gap-2 shadow-md">
        <button
          type="button"
          onClick={() => setIsContactOpen(true)}
          className="flex-1 bg-[#D97745] text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center justify-center gap-1.5"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{isService ? 'Book / Message' : 'Message Seller'}</span>
        </button>

        {whatsappLink && (
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 bg-emerald-600 text-white rounded-lg flex items-center justify-center"
            title="WhatsApp"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
        )}

        {seller.allow_phone_calls && seller.phone_number && (
          <a
            href={`tel:${seller.phone_number}`}
            className="p-2.5 bg-[#242B32] text-white rounded-lg flex items-center justify-center"
            title="Call"
          >
            <Phone className="w-4 h-4" />
          </a>
        )}
      </div>

      {/* Review Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full overflow-hidden shadow-xl border border-stone-200">
            <div className="p-3.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between">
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
                    <button
                      type="button"
                      key={star}
                      onClick={() => setRatingInput(star)}
                      className="p-0.5"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= ratingInput ? 'fill-amber-400 text-amber-500' : 'text-stone-200'
                        }`}
                      />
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
