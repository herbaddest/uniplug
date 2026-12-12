'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  X,
  AlertCircle,
  ArrowLeft,
  Package,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { ProductCondition, ListingType } from '@/types';
import { useAuth } from '@/context/auth-context';
import { useCatalog } from '@/context/catalog-context';
import { KENYAN_COUNTIES } from '@/lib/data/counties';
import { hasRequiredProfilePhone } from '@/lib/auth/profile-completion';
import { MarketplaceService } from '@/lib/services/marketplace-service';
import { processAndUploadImage } from '@/lib/utils/image-processor';

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
  key?: string;
  uploading: boolean;
  progress: number;
  error?: string;
}

export default function SellPage() {
  const router = useRouter();
  const { user, session, isAuthenticated, loading: authLoading } = useAuth();
  const { categories, subcategories, loading: loadingCategories, error: catalogError } = useCatalog();

  // Selection state: null (initial choice), 'product', or 'service'
  const [listingType, setListingType] = useState<ListingType | null>(null);

  // Common fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [county, setCounty] = useState('');
  const [areaTown, setAreaTown] = useState('');
  const [mapPin, setMapPin] = useState('');
  const [showContactDirectly, setShowContactDirectly] = useState(false); // Unticked by default
  const [keywords, setKeywords] = useState('');

  // Product-specific fields
  const [subcategoryId, setSubcategoryId] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [brand, setBrand] = useState('');

  // Service-specific fields
  const [workingHours, setWorkingHours] = useState('Mon - Sat: 9:00 AM - 6:00 PM');
  const [negotiable, setNegotiable] = useState(false);
  const [servicePriceType, setServicePriceType] = useState<'fixed' | 'starting_at' | 'hourly' | 'quote'>('starting_at');
  const [visitType, setVisitType] = useState<'come_to_you' | 'visit_me' | 'both'>('both');
  const [coverageArea, setCoverageArea] = useState('Mobile visits & in-studio');

  // Cloudflare R2 uploaded photos state
  const [photoItems, setPhotoItems] = useState<PhotoItem[]>([]);
  const [imageError, setImageError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Redirect only after auth initialization completes AND no session exists.
  // Using `session` (Supabase's actual session) as the source of truth, NOT the
  // profile state, so that a slow/failing profile fetch never causes a false redirect.
  useEffect(() => {
    if (!authLoading && !session && !isAuthenticated) {
      router.replace('/auth/login?returnUrl=/sell');
    }
  }, [authLoading, session, isAuthenticated, router]);
  useEffect(() => {
    if (!authLoading && user && !hasRequiredProfilePhone(user)) {
      router.replace(`/auth/complete-profile?returnUrl=${encodeURIComponent('/sell')}`);
    }
  }, [authLoading, router, user]);

  // Restore draft if session ended or refreshed
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('uniplug_sell_draft');
      if (saved) {
        const d = JSON.parse(saved);
        if (d.listingType) setListingType(d.listingType);
        if (d.title) setTitle(d.title);
        if (d.description) setDescription(d.description);
        if (d.categoryId) setCategoryId(d.categoryId);
        if (d.subcategoryId) setSubcategoryId(d.subcategoryId);
        if (d.price) setPrice(d.price);
        if (d.county) setCounty(d.county);
        if (d.areaTown) setAreaTown(d.areaTown);
        if (d.mapPin) setMapPin(d.mapPin);
        if (d.condition) setCondition(d.condition);
        if (d.brand) setBrand(d.brand);
        if (d.workingHours) setWorkingHours(d.workingHours);
        if (d.coverageArea) setCoverageArea(d.coverageArea);
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Prefill County and Area/Town from the seller's last listing if no draft was saved
  useEffect(() => {
    async function prefillLastLocation() {
      const uid = session?.user?.id || user?.id;
      if (!uid) return;
      try {
        const saved = sessionStorage.getItem('uniplug_sell_draft');
        if (saved) return; // Keep draft if available

        const sellerProducts = await MarketplaceService.getSellerProducts(uid);
        if (sellerProducts.length > 0) {
          const last = sellerProducts[0];
          if (last.county) setCounty(last.county);
          if (last.area) setAreaTown(last.area);
        }
      } catch (err) {
        console.error('Error prefilling location:', err);
      }
    }
    prefillLastLocation();
  }, [session, user]);

  const saveDraft = (fields: Record<string, any>) => {
    try {
      const current = {
        listingType,
        title,
        description,
        categoryId,
        subcategoryId,
        price,
        county,
        areaTown,
        mapPin,
        condition,
        brand,
        workingHours,
        coverageArea,
        ...fields,
      };
      sessionStorage.setItem('uniplug_sell_draft', JSON.stringify(current));
    } catch (e) {
      console.error(e);
    }
  };

  const conditions: ProductCondition[] = [
    'Brand New',
    'Like New',
    'Good',
    'Fair',
    'Refurbished',
  ];

  const productCategories = categories.filter(
    (c) => c.type === 'product' || !c.type
  );
  const serviceCategories = categories.filter(
    (c) => c.type === 'service'
  );

  const availableCategories =
    listingType === 'service' ? serviceCategories : productCategories;

  const availableSubcategories = subcategories.filter(
    (s) => s.category_id === categoryId
  );

  const uploadSinglePhoto = async (item: PhotoItem) => {
    setPhotoItems((prev) =>
      prev.map((p) => (p.id === item.id ? { ...p, uploading: true, error: undefined, progress: 10 } : p))
    );

    try {
      const { key, publicUrl } = await processAndUploadImage(item.file, {
        type: 'listing',
        onProgress: (pct) => {
          setPhotoItems((prev) =>
            prev.map((p) => (p.id === item.id ? { ...p, progress: pct } : p))
          );
        },
      });

      setPhotoItems((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? { ...p, key, previewUrl: publicUrl, uploading: false, progress: 100 }
            : p
        )
      );
    } catch (err: any) {
      setPhotoItems((prev) =>
        prev.map((p) =>
          p.id === item.id
            ? { ...p, uploading: false, error: err.message || 'Upload failed' }
            : p
        )
      );
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    if (photoItems.length + files.length > 5) {
      setImageError('You can upload a maximum of 5 images per listing.');
      return;
    }

    const newItems: PhotoItem[] = [];

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setImageError('Please select valid image files only (PNG, JPG, WebP).');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setImageError('Each image must be under 10MB.');
        return;
      }

      const item: PhotoItem = {
        id: `photo-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
        uploading: true,
        progress: 10,
      };
      newItems.push(item);
    });

    setPhotoItems((prev) => [...prev, ...newItems]);
    newItems.forEach((item) => uploadSinglePhoto(item));
  };

  const removeImage = (id: string) => {
    const item = photoItems.find((p) => p.id === id);
    if (item?.key) {
      fetch('/api/upload/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: [item.key] }),
      }).catch(() => {});
    }
    setPhotoItems((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Use session as the auth source of truth, not just profile state
    const currentUserId = session?.user?.id || user?.id;
    if (!currentUserId) {
      router.push('/auth/login?returnUrl=/sell');
      return;
    }

    if (!hasRequiredProfilePhone(user)) {
      setFormError('Complete your profile with a phone number before posting a listing.');
      router.push(`/auth/complete-profile?returnUrl=${encodeURIComponent('/sell')}`);
      return;
    }

    if (photoItems.length === 0 || photoItems.filter((p) => p.key).length === 0) {
      setFormError('Please add at least one photo for your listing.');
      return;
    }

    if (photoItems.some((p) => p.uploading)) {
      setFormError('Please wait for all photos to finish uploading.');
      return;
    }

    if (photoItems.some((p) => p.error)) {
      setFormError('Please remove or retry any failed photo uploads before submitting.');
      return;
    }

    if (!title.trim() || title.trim().length < 5) {
      setFormError('Please provide a title with at least 5 characters.');
      return;
    }

    if (title.trim().length > 100) {
      setFormError('Title must be 100 characters or fewer.');
      return;
    }

    if (loadingCategories || catalogError) {
      setFormError(catalogError ? 'Could not load categories. Refresh and try again.' : 'Wait for categories to finish loading.');
      return;
    }

    if (!availableCategories.some((category) => category.id === categoryId)) {
      setFormError('Please select a category for your listing.');
      return;
    }

    const numPrice = parseInt(price, 10);
    if (isNaN(numPrice) || numPrice <= 0) {
      setFormError('Please enter a valid positive price in KSh.');
      return;
    }

    if (!description.trim() || description.trim().length < 15) {
      setFormError('Please provide a description with at least 15 characters.');
      return;
    }

    if (description.trim().length > 2000) {
      setFormError('Description must be 2000 characters or fewer.');
      return;
    }

    if (!county) {
      setFormError('Please select your county.');
      return;
    }

    if (!areaTown.trim()) {
      setFormError('Please specify your area or town.');
      return;
    }

    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const photoKeys = photoItems.flatMap((photo) => photo.key ? [photo.key] : []);

      const splitKeywords = keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const listingId = await MarketplaceService.createProduct({
        category_id: categoryId,
        subcategory_id: availableSubcategories.some((subcategory) => subcategory.id === subcategoryId) ? subcategoryId : null,
        title: title.trim(),
        description: description.trim(),
        price: numPrice,
        condition: listingType === 'service' ? null : condition,
        area: areaTown.trim(),
        county,
        brand: listingType === 'service' ? (brand.trim() || user?.full_name || '') : (brand.trim() || null),
        keywords: splitKeywords,
        listing_type: listingType || 'product',
        service_pricing_type: listingType === 'service' ? servicePriceType : null,
        is_negotiable: negotiable,
        show_contact_directly: showContactDirectly,
        working_hours: listingType === 'service' ? workingHours.trim() : null,
        coverage_area: listingType === 'service' ? `${coverageArea.trim()} | ${visitType === 'come_to_you' ? 'I come to you' : visitType === 'visit_me' ? 'Visit me' : 'Both'} | ${areaTown.trim()}, ${county}` : null,
        photoKeys,
      });

      sessionStorage.removeItem('uniplug_sell_draft');
      router.push(`/listings/${listingId}`);
    } catch (err: any) {
      console.error('Error posting listing:', err);
      setFormError(err.message || 'Failed to publish listing. Please check your inputs and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Loading state while verifying authentication session
  if (authLoading) {
    return (
      <div className="mobile-page w-full max-w-2xl mx-auto px-4 py-24 text-center text-xs text-stone-500">
        <Loader2 className="w-6 h-6 animate-spin text-[#D97745] mx-auto mb-2" />
        <p>Checking login status...</p>
      </div>
    );
  }

  // STEP 1: CHOICE SCREEN (What would you like to list?)
  if (!listingType) {
    return (
      <div className="mobile-page mobile-stack w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-6 min-w-0">
        <button
          type="button"
          onClick={() => router.push('/')}
          className="mobile-action inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </button>

        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#242B32]">
            What would you like to list?
          </h1>
          <p className="mobile-secondary text-xs text-stone-500">
            Select whether you are selling a physical product or offering a service.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-md:gap-2.5 max-md:pt-0">
          {/* Choice 1: Product */}
          <button
            type="button"
            onClick={() => {
              setListingType('product');
              saveDraft({ listingType: 'product' });
            }}
            className="p-5 bg-white border border-stone-200 hover:border-[#D97745] rounded-xl text-left transition-all space-y-2 flex flex-col justify-between max-md:p-3"
          >
            <div>
              <Package className="w-6 h-6 text-[#D97745] mb-2 max-md:h-5 max-md:w-5 max-md:mb-1.5" />
              <h3 className="font-bold text-sm text-[#242B32]">
                Product
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Sell a physical item (clothes, phones, laptops, books, room essentials, furniture).
              </p>
            </div>
            <span className="text-xs font-bold text-[#D97745] inline-flex items-center gap-1 pt-1">
              <span>List Item</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Choice 2: Service */}
          <button
            type="button"
            onClick={() => {
              setListingType('service');
              saveDraft({ listingType: 'service' });
            }}
            className="p-5 bg-white border border-stone-200 hover:border-[#D97745] rounded-xl text-left transition-all space-y-2 flex flex-col justify-between max-md:p-3"
          >
            <div>
              <Sparkles className="w-6 h-6 text-amber-500 mb-2 max-md:h-5 max-md:w-5 max-md:mb-1.5" />
              <h3 className="font-bold text-sm text-[#242B32]">
                Service
              </h3>
              <p className="text-xs text-stone-500 mt-1 leading-relaxed">
                Offer a service or skill (hair braiding, makeup, photography, repairs, tutoring).
              </p>
            </div>
            <span className="text-xs font-bold text-[#D97745] inline-flex items-center gap-1 pt-1">
              <span>Offer Service</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>
    );
  }

  // STEP 2: TAILORED FORM (Flat, open layout, no outer box, no struck-through/original price)
  return (
    <div className="mobile-page mobile-stack w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-5 pb-28 sm:pb-8 min-w-0">
      {/* Header: One back arrow and title, no outer box */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200 max-md:pb-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setListingType(null)}
            className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
            title="Change choice"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <h1 className="text-lg font-bold text-[#242B32]">
            {listingType === 'service' ? 'Offer a Service' : 'List an Item'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextType = listingType === 'service' ? 'product' : 'service';
            setListingType(nextType);
            setCategoryId('');
            setSubcategoryId('');
            saveDraft({ listingType: nextType, categoryId: '', subcategoryId: '' });
          }}
          className="mobile-action text-xs font-semibold text-[#D97745] hover:underline"
        >
          Switch to {listingType === 'service' ? 'Product' : 'Service'}
        </button>
      </div>

      {formError && (
        <div className="p-2.5 rounded-lg bg-red-50 text-xs text-red-600 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Flat open form (No outer box!) */}
      <form onSubmit={handleSubmit} className="mobile-stack space-y-4 text-xs">
        {/* Section 1: Photos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-stone-700">
              {listingType === 'service' ? 'Portfolio Photos (Up to 5)' : 'Product Photos (Up to 5)'}
            </span>
            <span className="text-[10px] text-stone-400">WebP, PNG, JPG up to 10MB</span>
          </div>

          {imageError && <p className="text-xs text-red-600 font-medium">{imageError}</p>}

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {photoItems.map((item) => (
              <div
                key={item.id}
                className="relative aspect-square rounded-lg overflow-hidden border border-stone-200 bg-stone-50 flex flex-col items-center justify-center"
              >
                <img
                  src={item.previewUrl}
                  alt="Upload preview"
                  className={`w-full h-full object-cover ${item.uploading ? 'opacity-40' : ''}`}
                />

                {item.uploading && (
                  <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center p-2 text-white">
                    <Loader2 className="w-4 h-4 animate-spin mb-1" />
                    <div className="w-full bg-white/30 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#D97745] h-full transition-all duration-150"
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-bold mt-0.5">{item.progress}%</span>
                  </div>
                )}

                {item.error && !item.uploading && (
                  <div className="absolute inset-0 bg-red-950/70 flex flex-col items-center justify-center p-1 text-white text-center">
                    <span className="text-[9px] text-red-200 line-clamp-2 mb-1">{item.error}</span>
                    <button
                      type="button"
                      onClick={() => uploadSinglePhoto(item)}
                      className="px-1.5 py-0.5 rounded bg-white text-stone-900 font-bold text-[9px] flex items-center gap-0.5 hover:bg-stone-100"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>Retry</span>
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => removeImage(item.id)}
                  className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white hover:bg-red-600 transition-colors z-10"
                  title="Remove"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {photoItems.length < 5 && (
              <label className="aspect-square rounded-lg border border-dashed border-stone-300 hover:border-[#D97745] flex flex-col items-center justify-center p-2 text-center cursor-pointer transition-colors bg-white">
                <Upload className="w-4 h-4 text-[#D97745] mb-1" />
                <span className="text-[10px] font-semibold text-stone-700">Add Photo</span>
                <span className="text-[9px] text-stone-400">({photoItems.length}/5)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Detailed Photo Upload Failure Explanation */}
          {photoItems.some((p) => p.error) && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-600 space-y-1">
              <span className="font-semibold block">Photo upload issues:</span>
              {photoItems.filter((p) => p.error).map((p, idx) => (
                <p key={p.id} className="text-[11px] leading-relaxed">
                  • Photo {idx + 1}: {p.error}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Section 2: Details */}
        <div className="pt-3 border-t border-stone-200/80 space-y-3">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {listingType === 'service' ? 'Service Name *' : 'Title *'}
            </label>
            <input
              type="text"
              required
              placeholder={
                listingType === 'service'
                  ? 'e.g. Knotless Braids or Graduation Photography'
                  : 'e.g. Casio Scientific Calculator or HP EliteBook'
              }
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                saveDraft({ title: e.target.value });
              }}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                  saveDraft({ categoryId: e.target.value, subcategoryId: '' });
                }}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
              >
                <option value="">Select Category</option>
                {availableCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {listingType === 'product' && (
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Subcategory (Optional)
                </label>
                <select
                  value={subcategoryId}
                  disabled={!categoryId}
                  onChange={(e) => {
                    setSubcategoryId(e.target.value);
                    saveDraft({ subcategoryId: e.target.value });
                  }}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer disabled:bg-stone-100"
                >
                  <option value="">All Subcategories</option>
                  {availableSubcategories.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {listingType === 'service' && (
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Brand / Studio Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Faith Hair Lounge"
                  value={brand}
                  onChange={(e) => {
                    setBrand(e.target.value);
                    saveDraft({ brand: e.target.value });
                  }}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            )}
          </div>

          {/* Pricing (No Original Price or struck-through prices!) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                {listingType === 'service' ? 'Starting Price (KSh) *' : 'Price (KSh) *'}
              </label>
              <div className="relative">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 font-semibold">
                  KSh
                </span>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 1500"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    saveDraft({ price: e.target.value });
                  }}
                  className="w-full text-xs p-2 pl-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            {listingType === 'service' && (
              <>
              {/* Service Price Type */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Price Type
                </label>
                <select
                  value={servicePriceType}
                  onChange={(e) => setServicePriceType(e.target.value as any)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
                >
                  <option value="fixed">Fixed price</option>
                  <option value="starting_at">Starting from</option>
                  <option value="hourly">Per hour</option>
                  <option value="quote">Get a quote</option>
                </select>
              </div>

              {/* Visit Type */}
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Service Location
                </label>
                <select
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value as any)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
                >
                  <option value="come_to_you">I come to you</option>
                  <option value="visit_me">Visit me</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Working Hours / Availability
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mon - Sat: 9:00 AM - 6:00 PM"
                  value={workingHours}
                  onChange={(e) => {
                    setWorkingHours(e.target.value);
                    saveDraft({ workingHours: e.target.value });
                  }}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
              </>
            )}
          </div>

          {/* Condition: Products only */}
          {listingType === 'product' && (
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Condition *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {conditions.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => {
                      setCondition(c);
                      saveDraft({ condition: c });
                    }}
                    className={`py-1 px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                      condition === c
                        ? 'bg-[#242B32] text-white border-[#242B32]'
                        : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              Description *
            </label>
            <textarea
              required
              rows={3}
              placeholder={
                listingType === 'service'
                  ? 'Describe your service, portfolio, pricing packages, and how to book...'
                  : 'Describe item condition, usage duration, and specifications...'
              }
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                saveDraft({ description: e.target.value });
              }}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
            />
          </div>
        </div>

        {/* Section 3: County, Area/Town, and optional map pin */}
        <div className="pt-3 border-t border-stone-200/80 space-y-3">
          <span className="font-semibold text-stone-800 block text-xs">
            Location
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-stone-600 mb-1 font-medium">
                County *
              </label>
              <select
                required
                value={county}
                onChange={(e) => {
                  setCounty(e.target.value);
                  saveDraft({ county: e.target.value });
                }}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
              >
                <option value="">Select County *</option>
                {KENYAN_COUNTIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-stone-600 mb-1 font-medium">
                Area / Town *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Westlands, CBD, Kilimani"
                value={areaTown}
                onChange={(e) => {
                  setAreaTown(e.target.value);
                  saveDraft({ areaTown: e.target.value });
                }}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>
          </div>

          <div>
            <label className="block text-stone-600 mb-1 font-medium">
              Landmark / Map pin (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Near Sarit Centre / Opposite Shell"
              value={mapPin}
              onChange={(e) => {
                setMapPin(e.target.value);
                saveDraft({ mapPin: e.target.value });
              }}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          {/* Negotiable checkbox */}
          <div className="pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-stone-700 select-none">
              <input
                type="checkbox"
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                className="rounded text-[#D97745]"
              />
              <span>Price is negotiable</span>
            </label>
          </div>

          {/* Phone / WhatsApp opt-in (Unticked by default!) */}
          <div className="pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-stone-700 select-none">
              <input
                type="checkbox"
                checked={showContactDirectly}
                onChange={(e) => setShowContactDirectly(e.target.checked)}
                className="rounded text-[#D97745]"
              />
              <span>Show my phone number and WhatsApp contact on this listing</span>
            </label>
            <p className="mt-1 text-[11px] text-stone-500">Eligible buyers can reveal these details. You can change this later by editing the listing. Account-wide contact permissions also apply.</p>
          </div>
        </div>

        {/* Buttons: Kept fully above bottom nav and Sell button */}
        <div className="pt-3 border-t border-stone-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => router.push('/')}
            className="mobile-action px-4 py-2 border border-stone-200 rounded-lg text-xs font-semibold text-stone-600 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || photoItems.some((p) => p.uploading)}
            className="px-5 py-2.5 bg-[#D97745] hover:bg-[#C26332] text-white font-bold rounded-lg text-xs shadow-2xs transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>
              {isSubmitting
                ? 'Publishing listing...'
                : listingType === 'service'
                ? 'Publish Service'
                : 'Publish Listing'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
