'use client';

import React, { useEffect, useState } from 'react';
import { Product } from '@/types';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import ProductGrid from '@/components/products/ProductGrid';

export default function RecentlyViewed() {
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadRecent() {
      try {
        const storedIdsStr = localStorage.getItem('campus_market_recent_views');
        if (storedIdsStr) {
          const ids: string[] = JSON.parse(storedIdsStr);
          if (ids && ids.length > 0) {
            const all = await MarketplaceService.getProducts();
            const matching = ids
              .map((id) => all.find((p) => p.id === id))
              .filter((p): p is Product => Boolean(p))
              .slice(0, 4);
            setRecentProducts(matching);
          }
        }
      } catch (e) {
        console.error('Error reading recent views:', e);
      } finally {
        setLoading(false);
      }
    }

    loadRecent();
  }, []);

  if (loading || recentProducts.length === 0) return null;

  return (
    <div className="my-8">
      <ProductGrid
        title="Recently Viewed by You"
        subtitle="Items you recently inspected while browsing campus listings"
        products={recentProducts}
      />
    </div>
  );
}
