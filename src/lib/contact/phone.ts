/** Digits for WhatsApp's international wa.me URLs. Local numbers are Kenyan. */
export function whatsappDigits(value: string | null | undefined): string | null {
  if (!value || !/^\+?[\d\s()-]+$/.test(value.trim())) return null;
  let digits = value.trim().replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) {
    if (!/^0[17]\d{8}$/.test(digits)) return null;
    digits = `254${digits.slice(1)}`;
  }
  if (digits.startsWith('254')) return /^254[17]\d{8}$/.test(digits) ? digits : null;
  return /^[1-9]\d{9,14}$/.test(digits) ? digits : null;
}
