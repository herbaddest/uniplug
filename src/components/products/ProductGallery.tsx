'use client';

import React, { useState } from 'react';
import { ProductImage } from '@/types';
import { getImageUrl } from '@/lib/r2/client';

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

export default function ProductGallery({ images, title }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (!images || images.length === 0) {
    return (
      <div className="relative aspect-4/3 max-h-[340px] sm:max-h-[380px] w-full bg-[#F6F1E8]/40 rounded-xl border border-[#E3DAC9] overflow-hidden flex items-center justify-center text-stone-400 text-xs">
        No photos available
      </div>
    );
  }

  const mainImageUrl = getImageUrl(images[selectedIndex] || images[0]);

  return (
    <div className="flex flex-col gap-2.5">
      {/* Main Image */}
      <div className="relative aspect-4/3 max-h-[340px] sm:max-h-[380px] w-full bg-[#F6F1E8]/40 rounded-xl border border-[#E3DAC9] overflow-hidden flex items-center justify-center">
        <img
          src={mainImageUrl}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-200"
        />
      </div>

      {/* Thumbnails */}
      {images.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
          {images.map((img, idx) => (
            <button
              key={img.id || idx}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`relative w-12 h-12 rounded-lg border-2 overflow-hidden bg-white shrink-0 transition-all ${
                selectedIndex === idx
                  ? 'border-[#D97745]'
                  : 'border-stone-200 opacity-60 hover:opacity-100'
              }`}
            >
              <img
                src={getImageUrl(img)}
                alt={`${title} thumbnail ${idx + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

