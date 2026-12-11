'use client';

import React, { useState, useRef } from 'react';
import { X } from 'lucide-react';
import { ProductImage } from '@/types';
import { getImageUrl } from '@/lib/r2/client';

interface ProductGalleryProps {
  images: ProductImage[];
  title: string;
}

const galleryFrame = 'h-[300px] w-full bg-white md:aspect-square md:h-auto md:rounded-xl md:border md:border-brand-border md:bg-brand-ivory/40';

export default function ProductGallery({ images, title }: ProductGalleryProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDialogElement>(null);

  const selectIndex = (index: number) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: index * scrollRef.current.clientWidth, behavior: 'smooth' });
    }
  };

  const handleScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollLeft, clientWidth } = event.currentTarget;
    if (clientWidth) {
      const index = Math.round(scrollLeft / clientWidth);
      setSelectedIndex(Math.max(0, Math.min(index, images.length - 1)));
    }
  };

  const openPreview = (index: number) => {
    setPreviewIndex(index);
    previewRef.current?.showModal();
  };

  if (!images || images.length === 0) {
    return (
      <div className={`${galleryFrame} flex items-center justify-center overflow-hidden text-xs text-stone-400`}>
        No photos available
      </div>
    );
  }

  const hasMultiplePhotos = images.length > 1;
  const previewImage = previewIndex !== null ? images[previewIndex] : undefined;

  return (
    <div className="relative w-full">
      <div
        ref={scrollRef}
        onScroll={hasMultiplePhotos ? handleScroll : undefined}
        className={`${galleryFrame} no-scrollbar flex overflow-y-hidden ${hasMultiplePhotos ? 'snap-x snap-mandatory overflow-x-auto' : 'overflow-x-hidden'}`}
      >
        {images.map((image, index) => (
          <button
            key={image.id || index}
            type="button"
            onClick={() => openPreview(index)}
            aria-haspopup="dialog"
            aria-label={hasMultiplePhotos ? `View full photo ${index + 1} of ${images.length}` : 'View full photo'}
            className="h-full w-full shrink-0 snap-start cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-orange"
          >
            <img
              src={getImageUrl(image)}
              alt={hasMultiplePhotos ? `${title} photo ${index + 1}` : title}
              className="h-full w-full object-cover"
              loading={index === 0 ? 'eager' : 'lazy'}
            />
          </button>
        ))}
      </div>

      {hasMultiplePhotos && (
        <>
          <div className="mobile-secondary pointer-events-none absolute right-3 top-3 rounded-full bg-black/50 px-2 py-1 text-xs font-semibold text-white">
            {selectedIndex + 1} / {images.length}
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center md:static md:mt-3 md:gap-1.5">
            {images.map((image, index) => (
              <button
                key={image.id || index}
                type="button"
                onClick={() => selectIndex(index)}
                aria-label={`Go to photo ${index + 1}`}
                aria-current={selectedIndex === index ? 'true' : undefined}
                className="pointer-events-auto flex h-8 w-6 items-center justify-center md:h-2 md:w-2"
              >
                <span className={`h-2 w-2 rounded-full transition-colors ${selectedIndex === index ? 'scale-110 bg-brand-orange' : 'bg-white/80 md:bg-stone-300 md:hover:bg-stone-400'}`} />
              </button>
            ))}
          </div>
        </>
      )}

      <dialog
        ref={previewRef}
        onClose={() => setPreviewIndex(null)}
        aria-label="Full listing photo"
        className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none bg-brand-charcoal p-0 text-white"
      >
        <div className="flex h-full flex-col items-end pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]">
          <button
            type="button"
            onClick={() => previewRef.current?.close()}
            aria-label="Close photo"
            className="m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {previewImage && (
            <img src={getImageUrl(previewImage)} alt={title} className="min-h-0 w-full flex-1 object-contain" />
          )}
        </div>
      </dialog>
    </div>
  );
}
