export function getSafeReturnUrl(value: string | null, fallback: string): string {
  if (!value?.startsWith('/') || value.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(value)) {
    return fallback;
  }

  const origin = 'https://marketplace.invalid';
  const target = new URL(value, origin);
  if (target.origin !== origin || target.pathname.startsWith('//')) return fallback;
  return `${target.pathname}${target.search}${target.hash}`;
}
