import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number): string {
  return `KSh ${new Intl.NumberFormat('en-KE').format(Math.round(amount))}`;
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;

    return new Intl.DateTimeFormat('en-KE', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    }).format(date);
  } catch {
    return dateString;
  }
}

export function truncateText(text: string, maxLength: number): string {
  if (!text || text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).trim()}...`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-');
}

export function generateWhatsAppLink(
  phoneNumber: string,
  productTitle: string,
  price: number,
  productUrl?: string
): string {
  const cleaned = phoneNumber.replace(/[^0-9]/g, '');
  // Format for Kenya if starts with 07 or 01: replace leading 0 with 254
  let normalized = cleaned;
  if (normalized.startsWith('0')) {
    normalized = '254' + normalized.slice(1);
  } else if (!normalized.startsWith('254') && normalized.length === 9) {
    normalized = '254' + normalized;
  }

  const message = `Hello! I saw your listing for "${productTitle}" on Campus Market for ${formatCurrency(
    price
  )}.${productUrl ? ` Link: ${productUrl}` : ''} Is this item still available for pickup on campus?`;

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}
