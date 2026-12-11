import { S3Client } from '@aws-sdk/client-s3';

export function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    const missing: string[] = [];
    if (!accountId) missing.push('R2_ACCOUNT_ID');
    if (!accessKeyId) missing.push('R2_ACCESS_KEY_ID');
    if (!secretAccessKey) missing.push('R2_SECRET_ACCESS_KEY');

    throw new Error(
      `Cloudflare R2 setup error: Missing ${missing.join(', ')} in environment variables. Please add them in Vercel Project Settings -> Environment Variables.`
    );
  }

  return new S3Client({
    region: 'auto',
    requestChecksumCalculation: 'WHEN_REQUIRED',
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function getR2Bucket(): string {
  const bucket = process.env.R2_BUCKET;
  if (!bucket) {
    throw new Error(
      'Cloudflare R2 setup error: Missing R2_BUCKET in environment variables (e.g. uniplug). Please add it in Vercel.'
    );
  }
  return bucket;
}

export function getR2PublicBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_R2_URL || process.env.R2_PUBLIC_URL || '';
  return url.replace(/\/+$/, '');
}

/**
 * Resolves an image key, URL, or image object to a public URL.
 */
export function getImageUrl(
  imageSource?: string | { image_key?: string | null; image_url?: string | null } | null,
  fallback = '/placeholder-listing.png'
): string {
  if (!imageSource) return fallback;

  let keyOrUrl = '';
  if (typeof imageSource === 'string') {
    keyOrUrl = imageSource;
  } else {
    keyOrUrl = imageSource.image_key || imageSource.image_url || '';
  }

  if (!keyOrUrl) return fallback;

  // Already a full URL
  if (keyOrUrl.startsWith('http://') || keyOrUrl.startsWith('https://')) {
    return keyOrUrl;
  }

  const base = getR2PublicBaseUrl();
  if (!base) {
    return `/${keyOrUrl.replace(/^\/+/, '')}`;
  }

  return `${base}/${keyOrUrl.replace(/^\/+/, '')}`;
}
