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
    <div className="mobile-page mobile-stack w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6 pb-24 md:pb-8 min-w-0">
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
            <div key={i} className="animate-pulse bg-stone-100 rounded-lg aspect-3/4" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="p-8 text-center max-w-sm mx-auto my-6 space-y-2 text-xs text-stone-600 max-md:my-3 max-md:p-3">
          <Heart className="w-8 h-8 text-stone-400 mx-auto mb-2" />
          <h3 className="font-bold text-stone-800 text-sm">
            Your saved items list is empty
          </h3>
          <p className="leading-relaxed">
            Click the heart icon on any listing while browsing to save it here for quick reference.
          </p>
          <div className="pt-2">
            <Link
              href="/search"
              className="mobile-action inline-block bg-[#D97745] hover:bg-[#C26332] text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
            >
              Start Browsing
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
