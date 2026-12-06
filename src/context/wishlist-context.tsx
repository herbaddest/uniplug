'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './auth-context';
import { MarketplaceService } from '@/lib/services/marketplace-service';

interface WishlistContextType {
  wishlistIds: string[];
  wishlistCount: number;
  isInWishlist: (productId: string) => boolean;
  toggleWishlist: (productId: string) => void;
  removeFromWishlist: (productId: string) => void;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);

  useEffect(() => {
    async function loadWishlist() {
      if (user) {
        const items = await MarketplaceService.getWishlist(user.id);
        setWishlistIds(items);
      } else {
        setWishlistIds([]);
      }
    }
    loadWishlist();
  }, [user]);

  const isInWishlist = (productId: string): boolean => {
    return wishlistIds.includes(productId);
  };

  const toggleWishlist = async (productId: string) => {
    if (!user) {
      if (typeof window !== 'undefined') {
        window.location.href = `/auth/login?returnUrl=${encodeURIComponent(
          window.location.pathname + window.location.search
        )}`;
      }
      return;
    }
    const result = await MarketplaceService.toggleWishlist(user.id, productId);
    setWishlistIds(result.items);
  };

  const removeFromWishlist = async (productId: string) => {
    if (!user) return;
    const result = await MarketplaceService.toggleWishlist(user.id, productId);
    setWishlistIds(result.items);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        isInWishlist,
        toggleWishlist,
        removeFromWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
}
