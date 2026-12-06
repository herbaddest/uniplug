import React from 'react';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import HeroBanner from '@/components/home/HeroBanner';
import CategoryShowcase from '@/components/home/CategoryShowcase';
import ProductGrid from '@/components/products/ProductGrid';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { Product } from '@/types';

export const revalidate = 0; // Dynamic to reflect realtime updates

export default async function HomePage() {
  const allListings = await MarketplaceService.getProducts();

  // 1. Featured Listings (Curated items with is_featured flag)
  const featuredListings = allListings
    .filter((p) => p.is_featured)
    .slice(0, 4);
  const featuredIds = new Set(featuredListings.map((p) => p.id));

  // 2. Services & Skills (Dedicated discovery section)
  const serviceListings = allListings
    .filter((p) => p.listing_type === 'service' || p.id.startsWith('serv-'))
    .slice(0, 4);
  const serviceIds = new Set(serviceListings.map((p) => p.id));

  // 3. Recently Listed (Newest items strictly distinct from above)
  const recentListings = allListings
    .filter((p) => !featuredIds.has(p.id) && !serviceIds.has(p.id))
    .slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto px-4 py-2 sm:py-4 space-y-6 sm:space-y-8 pb-24 sm:pb-8">
      {/* 1. Compact Hero with Integrated Search */}
      <HeroBanner />

      {/* 2. Compact Category Discovery */}
      <CategoryShowcase />

      {/* 3. Real Listings or Clean Empty State for New Launch */}
      {allListings.length === 0 ? (
        <div className="py-12 px-4 text-center max-w-md mx-auto space-y-3">
          <div className="w-12 h-12 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-400">
            <PlusCircle className="w-6 h-6 text-[#D97745]" />
          </div>
          <h2 className="text-base font-bold text-[#242B32]">
            Welcome to UniPlug!
          </h2>
          <p className="text-xs text-stone-500 leading-relaxed">
            There are no listings posted yet. Be the first to sell a product or offer a service near you!
          </p>
          <Link
            href="/sell"
            className="inline-flex items-center gap-1.5 bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs px-5 py-2.5 rounded-lg transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post the First Listing</span>
          </Link>
        </div>
      ) : (
        <>
          {featuredListings.length > 0 && (
            <ProductGrid
              title="Featured Listings"
              viewAllLink="/search"
              products={featuredListings}
            />
          )}

          {serviceListings.length > 0 && (
            <ProductGrid
              title="Local Services & Skills"
              subtitle="Hairstylists, makeup artists, photographers, tech repairs & tutoring"
              viewAllLink="/search?type=service"
              products={serviceListings}
            />
          )}

          {recentListings.length > 0 && (
            <ProductGrid
              title="Recently Listed"
              viewAllLink="/search?sort=newest"
              products={recentListings}
            />
          )}
        </>
      )}
    </div>
  );
}
