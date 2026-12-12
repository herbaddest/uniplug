import { whatsappDigits } from './phone';

interface SellerContact {
  whatsapp_number?: string | null;
  phone_number?: string | null;
  allow_whatsapp?: boolean | null;
  allow_phone_calls?: boolean | null;
}

/** Listing consent is independent of the account-wide opt-ins. */
export function listingContact(seller: SellerContact | null, listingOptIn: boolean) {
  if (!seller) return { whatsapp: null, phone: null };
  const whatsappNumber = seller.whatsapp_number?.trim() || (listingOptIn ? seller.phone_number : null);
  return {
    whatsapp: seller.allow_whatsapp || listingOptIn ? whatsappDigits(whatsappNumber) : null,
    phone: seller.allow_phone_calls || listingOptIn ? seller.phone_number?.trim() || null : null,
  };
}
