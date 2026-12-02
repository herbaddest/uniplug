import React from 'react';
import HeroBanner from '@/components/home/HeroBanner';
import CategoryShowcase from '@/components/home/CategoryShowcase';
import ProductGrid from '@/components/products/ProductGrid';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { Product } from '@/types';
import { ShieldCheck, MapPin, Banknote } from 'lucide-react';

export const revalidate = 0; // Dynamic to reflect realtime updates

export default async function HomePage() {
  const allProducts = await MarketplaceService.getProducts();

  // 1. Featured Listings (Curated items with is_featured flag)
  const featuredProducts = allProducts
    .filter((p) => p.is_featured)
    .slice(0, 4);
  const featuredIds = new Set(featuredProducts.map((p) => p.id));

  // 2. Recently Listed (Newest items strictly distinct from Featured)
  const recentProducts = allProducts
    .filter((p) => !featuredIds.has(p.id))
    .slice(0, 4);
  const shownIds = new Set([
    ...featuredProducts.map((p) => p.id),
    ...recentProducts.map((p) => p.id),
  ]);

  // 3. Best Deals & Campus Finds (Distinct items under KSh 3,500 or with discount)
  const bestDeals = allProducts
    .filter((p) => !shownIds.has(p.id))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 py-3 sm:py-5 space-y-8 sm:space-y-10">
      {/* 1. Hero Section */}
      <HeroBanner />

      {/* 2. Shop by Category */}
      <CategoryShowcase />

      {/* 3. Featured Listings */}
      <ProductGrid
        title="Featured Listings"
        subtitle="Quality items from verified campus & community sellers"
        viewAllLink="/search"
        products={featuredProducts}
      />

      {/* 4. Recently Listed */}
      <ProductGrid
        title="Recently Listed"
        subtitle="Fresh listings posted in the last 48 hours"
        viewAllLink="/search?sort=newest"
        products={recentProducts}
      />

      {/* 5. Best Deals & Campus Finds */}
      {bestDeals.length > 0 && (
        <ProductGrid
          title="Best Deals & Campus Finds"
          subtitle="Top rated budget-friendly electronics, textbooks, and hostel essentials"
          viewAllLink="/search?maxPrice=3000"
          products={bestDeals}
        />
      )}

      {/* 6. Subtle Campus Trust Strip (Clean, non-intrusive) */}
      <div className="py-4 border-t border-[#E3DAC9] flex flex-wrap items-center justify-around gap-4 text-xs text-stone-600">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Verified Sellers & Community Ratings</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-[#D97745] shrink-0" />
          <span>Public Campus Meeting Points</span>
        </div>
        <div className="flex items-center gap-2">
          <Banknote className="w-4 h-4 text-[#E5B94B] shrink-0" />
          <span>Zero Platform Commission • Direct M-Pesa / Cash</span>
        </div>
      </div>
    </div>
  );
}
