import { S3Client } from '@aws-sdk/client-s3';

export function getR2Client(): S3Client {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'Missing Cloudflare R2 credentials. Please set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY in environment variables.'
    );
  }

  return new S3Client({
    region: 'auto',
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
    throw new Error('Missing R2_BUCKET environment variable.');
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
