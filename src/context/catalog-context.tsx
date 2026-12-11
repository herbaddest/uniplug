'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import type { Category, Subcategory } from '@/types';

const initialCatalog = { categories: [] as Category[], subcategories: [] as Subcategory[], loading: true, error: false };
const CatalogContext = createContext(initialCatalog);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [catalog, setCatalog] = useState(initialCatalog);

  useEffect(() => {
    let cancelled = false;
    Promise.all([MarketplaceService.getCategories(), MarketplaceService.getSubcategories()])
      .then(([categories, subcategories]) => {
        if (!cancelled) setCatalog({ categories, subcategories, loading: false, error: false });
      })
      .catch((error) => {
        console.error('Could not load categories:', error);
        if (!cancelled) setCatalog({ ...initialCatalog, loading: false, error: true });
      });
    return () => { cancelled = true; };
  }, []);

  return <CatalogContext.Provider value={catalog}>{children}</CatalogContext.Provider>;
}

export function useCatalog() {
  return useContext(CatalogContext);
}
