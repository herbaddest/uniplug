'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Star, MapPin } from 'lucide-react';
import { Product, PublicProfile, Review } from '@/types';
import { formatDate } from '@/lib/utils';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductCard from '@/components/products/ProductCard';
import UserAvatar from '@/components/ui/UserAvatar';

export default function SellerProfilePage() {
  const router = useRouter();
  const params = useParams();
  const sellerId = params?.id as string;

  const [seller, setSeller] = useState<PublicProfile | null>(null);
  const [listings, setListings] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSellerData() {
      if (!sellerId) return;
      setLoading(true);

      const foundSeller = await MarketplaceService.getSellerProfile(sellerId);
      if (foundSeller) setSeller(foundSeller);

      const sellerListings = await MarketplaceService.getSellerProducts(sellerId);
      setListings(sellerListings);

      const sellerReviews = await MarketplaceService.getSellerReviews(sellerId);
      setReviews(sellerReviews);

      setLoading(false);
    }

    loadSellerData();
  }, [sellerId]);

  if (loading) {
    return <div className="mobile-page max-w-4xl mx-auto px-4 py-12 text-center text-xs text-stone-500">Loading seller profile...</div>;
  }

  if (!seller) {
    return (
      <div className="mobile-page max-w-md mx-auto my-12 p-6 text-center text-xs text-stone-600 space-y-2 max-md:my-3">
        <p>Seller not found.</p>
        <Link href="/" className="text-[#D97745] font-semibold hover:underline">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const rating = seller.rating || 5.0;
  const reviewsCount = reviews.length;

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 2 && document.referrer && document.referrer.includes(window.location.host)) {
      router.back();
    } else {
      router.push('/');
    }
  };

  return (
    <div className="mobile-page mobile-stack w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 pb-28 sm:pb-8 min-w-0">
      {/* Header: Back arrow and short title */}
      <div className="flex items-center gap-2.5 pb-2.5 border-b border-stone-200">
        <button
          type="button"
          onClick={handleBack}
          className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
          title="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-[#242B32]">
          Seller Profile
        </h1>
      </div>

      {/* Seller Header Info (Flat open layout) */}
      <div className="flex items-center gap-3.5 pb-4 border-b border-stone-200">
        <UserAvatar
          name={seller.full_name}
          avatarKey={seller.avatar_key}
          avatarUrl={seller.avatar_url}
          size="w-14 h-14"
          textSize="text-sm"
        />
        <div className="space-y-0.5">
          <h2 className="text-base sm:text-lg font-bold text-[#242B32]">
            {seller.full_name}
          </h2>
          <p className="text-xs text-stone-600">
            {listings[0]?.county ? `${listings[0].area ? `${listings[0].area}, ` : ''}${listings[0].county}` : 'Kenya'}
          </p>
          <div className="pt-0.5">
            {reviewsCount > 0 ? (
              <div className="flex items-center gap-1 text-xs text-amber-700 font-semibold">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                <span>{rating}</span>
                <span className="text-stone-400 font-normal">({reviewsCount} reviews)</span>
              </div>
            ) : (
              <span className="text-xs font-semibold text-emerald-700">New Seller</span>
            )}
          </div>
          {seller.bio && (
            <p className="text-xs text-stone-600 pt-1 leading-relaxed max-w-lg">
              {seller.bio}
            </p>
          )}
        </div>
      </div>

      {/* Listings by this seller */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#242B32]">
          Listings by {seller.full_name} ({listings.length})
        </h3>
        {listings.length === 0 ? (
          <p className="text-xs text-stone-500 py-3">No active listings by this seller.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-4 items-start">
            {listings.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>

      {/* Reviews for this seller */}
      <div className="pt-4 border-t border-stone-200 space-y-3">
        <h3 className="text-sm font-bold text-[#242B32]">
          Buyer Reviews ({reviews.length})
        </h3>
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
    </div>
  );
}
