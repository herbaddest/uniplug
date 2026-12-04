import React from 'react';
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
    <div className="max-w-7xl mx-auto px-4 py-2 sm:py-4 space-y-6 sm:space-y-8">
      {/* 1. Compact Hero with Integrated Search */}
      <HeroBanner />

      {/* 2. Compact Category Discovery */}
      <CategoryShowcase />

      {/* 3. Featured Products & Services */}
      <ProductGrid
        title="Featured Listings"
        subtitle="Handpicked quality goods and verified services"
        viewAllLink="/search"
        products={featuredListings}
      />

      {/* 4. Local Services & Skills Showcase */}
      {serviceListings.length > 0 && (
        <ProductGrid
          title="Local Services & Skills"
          subtitle="Hairstylists, makeup artists, photographers, tech repairs & tutoring"
          viewAllLink="/search?type=service"
          products={serviceListings}
        />
      )}

      {/* 5. Recently Listed */}
      <ProductGrid
        title="Recently Listed"
        subtitle="Fresh products and services posted across the community"
        viewAllLink="/search?sort=newest"
        products={recentListings}
      />
    </div>
  );
}
