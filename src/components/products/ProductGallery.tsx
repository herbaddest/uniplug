'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ProductImage } from '@/types';
import { getImageUrl } from '@/lib/r2/client';

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

const galleryFrame = 'relative h-[260px] w-full rounded-xl border border-[#E3DAC9] bg-white md:aspect-square md:h-auto md:bg-[#F6F1E8]/40';

export default function ProductGallery({ images, title }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef(0);

  const selectIndex = useCallback((idx: number) => {
    setSelectedIndex(idx);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: idx * scrollRef.current.clientWidth, behavior: 'smooth' });
    }
  }, []);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 50) {
      const next = delta < 0 ? Math.min(selectedIndex + 1, images.length - 1) : Math.max(selectedIndex - 1, 0);
      selectIndex(next);
    }
  };

  // Sync counter/dots when user manually scrolls
  const handleScroll = () => {
    if (!scrollRef.current) return;
    const idx = Math.round(scrollRef.current.scrollLeft / scrollRef.current.clientWidth);
    if (idx !== selectedIndex) setSelectedIndex(idx);
  };

  useEffect(() => {
    if (scrollRef.current && images.length > 1) {
      const el = scrollRef.current;
      el.addEventListener('scroll', handleScroll, { passive: true });
      return () => el.removeEventListener('scroll', handleScroll);
    }
  }, [images.length, selectedIndex]);

  if (!images || images.length === 0) {
    return (
      <div className={`${galleryFrame} flex items-center justify-center overflow-hidden text-xs text-stone-400`}>
        No photos available
      </div>
    );
  }

  const single = images.length === 1;
  const mainImageUrl = getImageUrl(images[selectedIndex] || images[0]);

  return (
    <div className="w-full">
      {/* Single photo: simple square */}
      {single && (
        <div className={`${galleryFrame} overflow-hidden`}>
          <img
            src={mainImageUrl}
            alt={title}
            className="w-full h-full object-contain md:object-cover"
            loading="eager"
          />
        </div>
      )}

      {/* Multiple photos: swipeable carousel */}
      {!single && (
        <>
          <div
            ref={scrollRef}
            className={`${galleryFrame} no-scrollbar snap-x snap-mandatory overflow-x-auto`}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <div className="flex h-full w-full">
              {images.map((img, idx) => (
                <div key={img.id || idx} className="min-w-full h-full snap-center">
                  <img
                    src={getImageUrl(img)}
                    alt={`${title} photo ${idx + 1}`}
                    className="w-full h-full object-contain md:object-cover"
                    loading={idx === 0 ? 'eager' : 'lazy'}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Counter badge */}
          <div className="mobile-secondary absolute top-3 right-3 z-10 bg-black/50 text-white text-xs px-2 py-1 rounded-full font-semibold">
            {selectedIndex + 1} / {images.length}
          </div>

          {/* Dots */}
          <div className="mt-1.5 flex items-center justify-center gap-1.5 md:mt-3">
            {images.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => selectIndex(idx)}
                className={`w-2 h-2 rounded-full transition-all ${
                  selectedIndex === idx
                    ? 'bg-[#D97745] scale-110'
                    : 'bg-stone-300 hover:bg-stone-400'
                }`}
                aria-label={`Go to photo ${idx + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
