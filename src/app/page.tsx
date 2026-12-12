import React from 'react';
import Link from 'next/link';
import { PlusCircle } from 'lucide-react';
import HeroBanner from '@/components/home/HeroBanner';
import CategoryShowcase from '@/components/home/CategoryShowcase';
import ProductGrid from '@/components/products/ProductGrid';
import { MarketplaceService } from '@/lib/services/marketplace-service';

export const revalidate = 0; // Dynamic to reflect realtime updates

export default async function HomePage() {
  const allListings = await MarketplaceService.getProducts({ availability: 'available', sort: 'newest' });

  // 1. Featured listings (Curated items with is_featured flag)
  const featuredListings = allListings
    .filter((p) => p.is_featured)
    .slice(0, 4);
  const featuredIds = new Set(featuredListings.map((p) => p.id));

  // 2. Services & Skills (Dedicated discovery section)
  const serviceListings = allListings
    .filter((p) => p.listing_type === 'service')
    .slice(0, 4);
  const serviceIds = new Set(serviceListings.map((p) => p.id));
  const hasServiceSection = serviceListings.length >= 2;

  const desktopRecentListings = allListings
    .filter((p) => !featuredIds.has(p.id) && (!hasServiceSection || !serviceIds.has(p.id)))
    .slice(0, 4);
  const mobileRecentListings = allListings.slice(0, 8);

  return (
    <div className="mobile-page mobile-stack mobile-with-bottom-bar mx-auto w-full min-w-0 max-w-7xl space-y-4 px-3 pb-20 pt-3 md:space-y-6 md:px-6 md:pb-8 md:pt-6 lg:px-8">
      {/* 1. Hero Banner */}
      <HeroBanner />

      {/* 2. Category Discovery */}
      <CategoryShowcase />

      {/* 3. Real Listings or Clean Empty State for New Launch */}
      {allListings.length === 0 ? (
        <div className="mx-auto max-w-md space-y-3 px-3 py-6 text-center md:py-12">
          <div className="w-10 h-10 rounded-full border-2 border-[#D97745] flex items-center justify-center mx-auto text-[#D97745]">
            <PlusCircle className="w-6 h-6 text-[#D97745]" />
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#242B32]">
            Welcome to UniPlug!
          </h2>
          <p className="text-xs text-stone-500 leading-relaxed max-w-sm mx-auto">
            There are no listings posted yet. Be the first to sell a product or offer a service near you!
          </p>
          <Link
            href="/sell"
            className="mobile-action inline-flex items-center gap-1.5 bg-[#D97745] hover:bg-[#C26332] text-white font-bold text-xs px-5 py-2.5 rounded-lg transition-colors shadow-xs"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Post the First Listing</span>
          </Link>
        </div>
      ) : (
        <>
          {featuredListings.length >= 2 && (
            <ProductGrid
              title="Featured listings"
              viewAllLink="/search"
              products={featuredListings}
              mobileHomeProducts={featuredListings}
            />
          )}

          {serviceListings.length >= 2 && (
            <ProductGrid
              title="Local services"
              subtitle="Hairstylists, makeup artists, photographers, tech repairs & tutoring"
              viewAllLink="/search?type=service"
              products={serviceListings}
              mobileHomeProducts={serviceListings}
            />
          )}

          {(desktopRecentListings.length >= 2 || mobileRecentListings.length >= 2) && (
            <ProductGrid
              title="Recently listed"
              viewAllLink="/search?sort=newest"
              products={desktopRecentListings}
              mobileHomeProducts={mobileRecentListings}
            />
          )}
        </>
      )}
    </div>
  );
}
