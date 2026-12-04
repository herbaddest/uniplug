'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  X,
  AlertCircle,
  ArrowLeft,
  Package,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { ProductCondition, ListingType } from '@/types';
import { useAuth } from '@/context/auth-context';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
import { KENYAN_COUNTIES } from '@/lib/data/counties';
import { MarketplaceService } from '@/lib/services/marketplace-service';

export default function SellPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  // Selection state: null (initial choice), 'product', or 'service'
  const [listingType, setListingType] = useState<ListingType | null>(null);

  // Common fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [county, setCounty] = useState('Nairobi');
  const [areaTown, setAreaTown] = useState('Westlands');
  const [showContactDirectly, setShowContactDirectly] = useState(true);
  const [keywords, setKeywords] = useState('');

  // Product-specific fields
  const [subcategoryId, setSubcategoryId] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [brand, setBrand] = useState('');

  // Service-specific fields
  const [workingHours, setWorkingHours] = useState('Mon - Sat: 9:00 AM - 6:00 PM');
  const [coverageArea, setCoverageArea] = useState('Mobile visits & in-studio');

  // Images state
  const [images, setImages] = useState<string[]>([]);
  const [imageError, setImageError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const conditions: ProductCondition[] = [
    'Brand New',
    'Like New',
    'Good',
    'Fair',
    'Refurbished',
  ];

  // Filter categories by type
  const productCategories = INITIAL_CATEGORIES.filter(
    (c) => c.type === 'product' || !c.type
  );
  const serviceCategories = INITIAL_CATEGORIES.filter(
    (c) => c.type === 'service'
  );

  const availableCategories =
    listingType === 'service' ? serviceCategories : productCategories;

  const availableSubcategories = INITIAL_SUBCATEGORIES.filter(
    (s) => s.category_id === categoryId
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError('');
    if (!e.target.files) return;

    const files = Array.from(e.target.files);
    if (images.length + files.length > 5) {
      setImageError('You can upload a maximum of 5 images per listing.');
      return;
    }

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setImageError('Please select valid image files only (PNG, JPG, JPEG).');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setImageError('Each image must be under 5MB.');
        return;
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!isAuthenticated || !user) {
      setFormError('Please sign in to publish a listing.');
      return;
    }

    if (!title.trim() || title.length < 5) {
      setFormError('Please provide a title with at least 5 characters.');
      return;
    }

    if (!categoryId) {
      setFormError('Please select a category for your listing.');
      return;
    }

    const numPrice = parseInt(price, 10);
    if (isNaN(numPrice) || numPrice < 0) {
      setFormError('Please enter a valid price in KSh.');
      return;
    }

    if (!description.trim() || description.length < 15) {
      setFormError('Please provide a description with at least 15 characters.');
      return;
    }

    if (!areaTown.trim()) {
      setFormError('Please specify your area or town.');
      return;
    }

    setIsSubmitting(true);
    try {
      const fallbackImage =
        listingType === 'service'
          ? 'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80'
          : 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&w=800&q=80';

      const finalImages =
        images.length > 0
          ? images.map((url, idx) => ({
              id: `img-${Date.now()}-${idx}`,
              product_id: '',
              image_url: url,
              display_order: idx,
              is_primary: idx === 0,
            }))
          : [
              {
                id: `img-${Date.now()}-0`,
                product_id: '',
                image_url: fallbackImage,
                display_order: 0,
                is_primary: true,
              },
            ];

      const splitKeywords = keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const combinedLocation = `${areaTown.trim()}, ${county}`;

      const created = await MarketplaceService.createProduct({
        seller_id: user.id,
        university_id: user.university_id,
        category_id: categoryId,
        subcategory_id: subcategoryId || null,
        title: title.trim(),
        description: description.trim(),
        price: numPrice,
        original_price: originalPrice ? parseInt(originalPrice, 10) : undefined,
        condition: listingType === 'service' ? undefined : condition,
        availability: 'available',
        pickup_location: combinedLocation,
        brand: listingType === 'service' ? (brand.trim() || user.full_name) : (brand.trim() || null),
        keywords: splitKeywords,
        is_featured: false,
        listing_type: listingType || 'product',
        working_hours: listingType === 'service' ? workingHours.trim() : undefined,
        coverage_area: listingType === 'service' ? `${coverageArea.trim()} (${combinedLocation})` : undefined,
        seller: {
          ...user,
          allow_whatsapp: showContactDirectly ? user.allow_whatsapp : false,
          allow_phone_calls: showContactDirectly ? user.allow_phone_calls : false,
        },
        images: finalImages,
      });

      router.push(`/listings/${created.id}`);
    } catch (err) {
      console.error('Error posting listing:', err);
      setFormError('Failed to publish listing. Please check your inputs and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // STEP 1: CHOICE SCREEN (What would you like to list?)
  if (!listingType) {
    return (
      <div className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 hover:text-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="space-y-1">
          <h1 className="text-xl font-bold text-[#242B32]">
            What would you like to list?
          </h1>
          <p className="text-xs text-stone-500">
            Select whether you are selling a physical product or offering a local service.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {/* Choice 1: Physical Product */}
          <button
            type="button"
            onClick={() => setListingType('product')}
            className="p-5 bg-white border border-stone-200 hover:border-[#D97745] rounded-xl text-left transition-all space-y-2 flex flex-col justify-between"
          >
            <div>
              <Package className="w-6 h-6 text-[#D97745] mb-2" />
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

          {/* Choice 2: Service or Skill */}
          <button
            type="button"
            onClick={() => setListingType('service')}
            className="p-5 bg-white border border-stone-200 hover:border-[#D97745] rounded-xl text-left transition-all space-y-2 flex flex-col justify-between"
          >
            <div>
              <Sparkles className="w-6 h-6 text-amber-500 mb-2" />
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

  // STEP 2: TAILORED FORM (Flat, open layout)
  return (
    <div className="max-w-xl mx-auto px-4 py-6 space-y-5">
      {/* Header with Switch Option */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-200">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setListingType(null)}
            className="p-1 rounded text-stone-600 hover:text-[#D97745] transition-colors"
            title="Change choice"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#242B32]">
              {listingType === 'service' ? 'List a Service' : 'List a Product'}
            </h1>
            <span className="text-[11px] text-stone-500">
              {listingType === 'service' ? 'Services & Skills' : 'Physical Goods'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setListingType(listingType === 'service' ? 'product' : 'service')}
          className="text-xs font-semibold text-[#D97745] hover:underline"
        >
          Switch to {listingType === 'service' ? 'Product' : 'Service'}
        </button>
      </div>

      {formError && (
        <div className="p-3 rounded-lg bg-red-50 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Form: Flat, open layout with thin dividers */}
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Section 1: Photos */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-stone-700">
              {listingType === 'service' ? 'Portfolio Photos (Up to 5)' : 'Product Photos (Up to 5)'}
            </span>
            <span className="text-[10px] text-stone-400">PNG, JPG up to 5MB</span>
          </div>

          {imageError && <p className="text-xs text-red-600 font-medium">{imageError}</p>}

          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {images.map((imgUrl, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-lg overflow-hidden border border-stone-200"
              >
                <img src={imgUrl} alt="Upload" className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute top-1 right-1 p-1 rounded-full bg-red-600 text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}

            {images.length < 5 && (
              <label className="aspect-square rounded-lg border border-dashed border-stone-300 hover:border-[#D97745] flex flex-col items-center justify-center p-2 text-center cursor-pointer transition-colors bg-white">
                <Upload className="w-4 h-4 text-[#D97745] mb-1" />
                <span className="text-[10px] font-semibold text-stone-700">Add Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        </div>

        {/* Section 2: Details */}
        <div className="pt-3 border-t border-stone-200/80 space-y-3">
          <div>
            <label className="block font-semibold text-stone-700 mb-1">
              {listingType === 'service' ? 'Service Name *' : 'Product Title *'}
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
              onChange={(e) => setTitle(e.target.value)}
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
                  onChange={(e) => setSubcategoryId(e.target.value)}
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
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            )}
          </div>

          {/* Pricing */}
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
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full text-xs p-2 pl-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            {listingType === 'product' ? (
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Original Price (Optional for discount)
                </label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-400 font-semibold">
                    KSh
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 2000"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full text-xs p-2 pl-10 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block font-semibold text-stone-700 mb-1">
                  Working Hours / Availability
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mon - Sat: 9:00 AM - 6:00 PM"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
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
                    onClick={() => setCondition(c)}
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
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
            />
          </div>
        </div>

        {/* Section 3: Required County (dropdown) & Area/Town (text) */}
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
                onChange={(e) => setCounty(e.target.value)}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
              >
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
                placeholder="e.g. Westlands, CBD, Parklands, Juja"
                value={areaTown}
                onChange={(e) => setAreaTown(e.target.value)}
                className="w-full text-xs p-2 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
              />
            </div>
          </div>

          {/* Opt-in to show phone & WhatsApp directly to buyers */}
          <div className="pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-stone-700">
              <input
                type="checkbox"
                checked={showContactDirectly}
                onChange={(e) => setShowContactDirectly(e.target.checked)}
                className="rounded text-[#D97745]"
              />
              <span>Show my phone number and WhatsApp contact on this listing</span>
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-2.5 rounded-lg text-xs shadow-2xs transition-colors disabled:opacity-50"
          >
            {isSubmitting
              ? 'Publishing...'
              : listingType === 'service'
              ? 'Publish Service'
              : 'Publish Product'}
          </button>
        </div>
      </form>
    </div>
  );
}
