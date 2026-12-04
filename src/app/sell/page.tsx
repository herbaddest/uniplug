'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  X,
  PlusCircle,
  AlertCircle,
  MapPin,
  ShieldCheck,
  ArrowLeft,
  Package,
  Sparkles,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { ProductCondition, ListingType } from '@/types';
import { useAuth } from '@/context/auth-context';
import { INITIAL_CATEGORIES, INITIAL_SUBCATEGORIES } from '@/lib/data/categories';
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
  const [location, setLocation] = useState('Main Campus, Student Center Area');
  const [keywords, setKeywords] = useState('');

  // Product-specific fields
  const [subcategoryId, setSubcategoryId] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Good');
  const [brand, setBrand] = useState('');

  // Service-specific fields
  const [workingHours, setWorkingHours] = useState('Mon - Sat: 9:00 AM - 6:00 PM');
  const [coverageArea, setCoverageArea] = useState('Hostels, Campus & Mobile Visits');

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

  const samplePickupLocations = [
    'Main Campus, Student Center Ground Floor',
    'Main Campus, Taifa Hall Walkway',
    'Main Campus, JKML Library Main Gate',
    'Hostels Area & Surrounding Estates',
    'Chiromo Campus, Science Complex Gate',
  ];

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

    if (!location.trim()) {
      setFormError('Please specify your location or service coverage area.');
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
        pickup_location: location.trim(),
        brand: listingType === 'service' ? (brand.trim() || user.full_name) : (brand.trim() || null),
        keywords: splitKeywords,
        is_featured: false,
        is_student_business: listingType === 'service',
        listing_type: listingType || 'product',
        working_hours: listingType === 'service' ? workingHours.trim() : undefined,
        coverage_area: listingType === 'service' ? coverageArea.trim() : undefined,
        seller: user,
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
      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 hover:text-[#D97745] bg-white border border-stone-200 px-3 py-1.5 rounded-lg shadow-2xs hover:border-[#D97745] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>

        <div className="text-center space-y-2 pb-2">
          <h1 className="text-xl sm:text-2xl font-black text-[#242B32]">
            What would you like to list?
          </h1>
          <p className="text-xs text-stone-500 max-w-md mx-auto">
            Choose whether you are selling a physical item or offering a local skill/service.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Choice 1: Physical Product */}
          <button
            type="button"
            onClick={() => setListingType('product')}
            className="group p-5 bg-white border-2 border-stone-200 hover:border-[#D97745] rounded-2xl text-left shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-[#F6F1E8] text-[#D97745] flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Package className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-[#242B32] group-hover:text-[#D97745] transition-colors">
                Physical Product
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed mt-1">
                Sell physical items like textbooks, laptops, phones, furniture, clothes, mattresses, or room appliances.
              </p>
            </div>
            <div className="text-xs font-bold text-[#D97745] flex items-center gap-1 pt-2">
              <span>List a Product</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          {/* Choice 2: Service or Skill */}
          <button
            type="button"
            onClick={() => setListingType('service')}
            className="group p-5 bg-white border-2 border-stone-200 hover:border-[#D97745] rounded-2xl text-left shadow-2xs hover:shadow-xs transition-all space-y-3 flex flex-col justify-between"
          >
            <div>
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-base text-[#242B32] group-hover:text-[#D97745] transition-colors">
                Service or Skill
              </h3>
              <p className="text-xs text-stone-500 leading-relaxed mt-1">
                Offer a service like hair braiding, makeup, photography, laptop repair, tutoring, laundry, or graphic design.
              </p>
            </div>
            <div className="text-xs font-bold text-[#D97745] flex items-center gap-1 pt-2">
              <span>Offer a Service</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      </div>
    );
  }

  // STEP 2: TAILORED FORM (Product or Service)
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      {/* Header with Switch Option */}
      <div className="flex items-center justify-between pb-3 border-b border-[#E3DAC9]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setListingType(null)}
            className="p-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-[#D97745] transition-colors"
            title="Change listing type"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#242B32]">
              {listingType === 'service' ? 'List a Service or Skill' : 'List a Physical Item'}
            </h1>
            <span className="text-[11px] text-stone-400">
              {listingType === 'service' ? 'Services & Professional Skills' : 'Physical Marketplace Goods'}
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
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Section 1: Images */}
        <div className="bg-white p-4 rounded-xl border border-[#E3DAC9] space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#242B32]">
              {listingType === 'service' ? 'Portfolio / Work Photos (Up to 5)' : 'Product Photos (Up to 5)'}
            </label>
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
              <label className="aspect-square rounded-lg border-2 border-dashed border-stone-300 hover:border-[#D97745] flex flex-col items-center justify-center p-2 text-center cursor-pointer transition-colors bg-stone-50">
                <Upload className="w-5 h-5 text-[#D97745] mb-1" />
                <span className="text-[10px] font-bold text-stone-700">Add Photo</span>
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

        {/* Section 2: Core Details */}
        <div className="bg-white p-4 rounded-xl border border-[#E3DAC9] space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {listingType === 'service' ? 'Service Name *' : 'Item Title *'}
            </label>
            <input
              type="text"
              required
              placeholder={
                listingType === 'service'
                  ? 'e.g. Knotless Braids & Twists or Graduation Portrait Photography'
                  : 'e.g. Casio ClassWiz FX-991EX or HP EliteBook 840 G5'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                Category *
              </label>
              <select
                required
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setSubcategoryId('');
                }}
                className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer"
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
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Subcategory (Optional)
                </label>
                <select
                  value={subcategoryId}
                  disabled={!categoryId}
                  onChange={(e) => setSubcategoryId(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] bg-white cursor-pointer disabled:bg-stone-100"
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
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Brand / Studio Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Faith Hair Lounge"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            )}
          </div>

          {/* Pricing Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                {listingType === 'service' ? 'Starting Price (KSh) *' : 'Selling Price (KSh) *'}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                  KSh
                </span>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="e.g. 1500"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 pl-11 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            {listingType === 'product' ? (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Original Price (Optional for -% discount)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400">
                    KSh
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 2000"
                    value={originalPrice}
                    onChange={(e) => setOriginalPrice(e.target.value)}
                    className="w-full text-xs sm:text-sm p-2.5 pl-11 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  Working Hours / Availability
                </label>
                <input
                  type="text"
                  placeholder="e.g. Mon - Sat: 9:00 AM - 6:00 PM"
                  value={workingHours}
                  onChange={(e) => setWorkingHours(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
                />
              </div>
            )}
          </div>

          {/* Condition: Products only! */}
          {listingType === 'product' && (
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                Item Condition *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {conditions.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setCondition(c)}
                    className={`py-1 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      condition === c
                        ? 'bg-[#242B32] text-white border-[#242B32]'
                        : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              Description *
            </label>
            <textarea
              required
              rows={3}
              placeholder={
                listingType === 'service'
                  ? 'Describe your service, portfolio, pricing packages, and how appointments work...'
                  : 'Describe item condition, usage duration, accessories included, and specifications...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745] resize-none"
            />
          </div>
        </div>

        {/* Section 3: Location & Coverage */}
        <div className="bg-white p-4 rounded-xl border border-[#E3DAC9] space-y-3">
          <div>
            <label className="block text-xs font-bold text-stone-700 mb-1">
              {listingType === 'service' ? 'Service Location / Coverage Area *' : 'Pickup Location *'}
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full text-xs sm:text-sm p-2.5 border border-stone-200 rounded-lg focus:outline-none focus:border-[#D97745]"
            />
            {listingType === 'product' && (
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {samplePickupLocations.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setLocation(loc)}
                    className="text-[10px] bg-stone-100 hover:bg-stone-200 text-stone-600 px-2 py-0.5 rounded"
                  >
                    {loc.split(',')[0]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-[#D97745] hover:bg-[#C26332] text-white font-bold py-3 rounded-xl text-xs sm:text-sm shadow-xs transition-colors disabled:opacity-50"
        >
          {isSubmitting
            ? 'Publishing...'
            : listingType === 'service'
            ? 'Publish Service Listing'
            : 'Publish Product Listing'}
        </button>
      </form>
    </div>
  );
}
