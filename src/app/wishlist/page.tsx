'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, PackageX, ShoppingBag, ArrowLeft } from 'lucide-react';
import { Product } from '@/types';
import { useWishlist } from '@/context/wishlist-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductCard from '@/components/products/ProductCard';

export default function WishlistPage() {
  const { wishlistIds } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWishlist() {
      setLoading(true);
      const all = await MarketplaceService.getProducts();
      const matching = all.filter((p) => wishlistIds.includes(p.id));
      setProducts(matching);
      setLoading(false);
    }

    loadWishlist();
  }, [wishlistIds]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] hover:border-[#D97745] transition-colors shrink-0"
            title="Back to Marketplace"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D97745] mb-0.5">
              <Heart className="w-4 h-4 fill-current" />
              <span>Saved Listings</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-[#242B32] tracking-tight">
              My Wishlist ({products.length})
            </h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Keep track of items and deals you're interested in purchasing.
            </p>
          </div>
        </div>

        <Link
          href="/search"
          className="bg-white border border-stone-200 hover:border-[#D97745] text-[#242B32] text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors"
        >
          <ShoppingBag className="w-4 h-4 text-[#D97745]" />
          <span>Explore More Listings</span>
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-8">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="animate-pulse bg-white border border-stone-200 rounded-xl aspect-3/4" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E3DAC9] rounded-2xl p-12 text-center max-w-md mx-auto my-8">
          <div className="w-16 h-16 rounded-full bg-[#F6F1E8] text-[#D97745] flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-stone-800 text-base mb-1">
            Your Wishlist is Empty
          </h3>
          <p className="text-xs text-stone-500 leading-relaxed mb-6">
            Click the heart icon on any listing while browsing to save it here for quick reference.
          </p>
          <Link
            href="/search"
            className="inline-block bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-6 py-2.5 rounded-lg transition-colors"
          >
            Start Browsing Campus Deals
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
