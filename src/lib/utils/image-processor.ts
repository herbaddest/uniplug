/**
 * Client-side image processing & direct Cloudflare R2 upload
 * - Resizes images to max 1200px (listings) or 400px (avatars)
 * - Converts to WebP format
 * - Direct upload to Cloudflare R2 via presigned PUT URL
 * - Tracks upload progress & retries on transient network errors
 */

import { createClient } from '@/lib/supabase/client';

export interface UploadProgressCallback {
  (percentage: number): void;
}

export interface ProcessAndUploadOptions {
  type?: 'listing' | 'avatar';
  maxDimension?: number;
  quality?: number;
  onProgress?: UploadProgressCallback;
  maxRetries?: number;
}

/**
 * Resizes an image file using browser Canvas and exports as WebP Blob.
 */
export async function resizeImageToWebP(
  file: File,
  maxDimension: number,
  quality = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      let { width, height } = img;

      if (width > maxDimension || height > maxDimension) {
        if (width > height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Failed to get canvas 2d context for resizing.'));
      }

      // Smooth resizing
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            return reject(new Error('Canvas toBlob conversion failed.'));
          }
          resolve(blob);
        },
        'image/webp',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image file for processing.'));
    };

    img.src = objectUrl;
  });
}

/**
 * Uploads a WebP blob to a presigned URL using XMLHttpRequest with progress and retry.
 */
function uploadToPresignedUrl(
  url: string,
  blob: Blob,
  onProgress?: UploadProgressCallback
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    xhr.open('PUT', url, true);
    xhr.setRequestHeader('Content-Type', 'image/webp');

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage error (${xhr.status}): Could not save to bucket.`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Network error: Could not reach storage. Check your internet connection.'));
    };

    xhr.ontimeout = () => {
      reject(new Error('Upload timed out after 60s. Please retry.'));
    };

    xhr.timeout = 60000; // 60 seconds timeout
    xhr.send(blob);
  });
}

/**
 * Full pipeline:
 * 1. Resizes to WebP (max 1200px for listings, 400px for avatars)
 * 2. Fetches presigned URL from API (attaching Supabase session token)
 * 3. Uploads directly to R2 with retry
 */
export async function processAndUploadImage(
  file: File,
  options: ProcessAndUploadOptions = {}
): Promise<{ key: string; publicUrl: string }> {
  const {
    type = 'listing',
    maxDimension = type === 'avatar' ? 400 : 1200,
    quality = 0.85,
    onProgress,
    maxRetries = 3,
  } = options;

  // 1. Resize & convert to WebP
  if (onProgress) onProgress(5);
  const webpBlob = await resizeImageToWebP(file, maxDimension, quality);
  if (onProgress) onProgress(20);

  // 2. Request presigned URL from API, sending auth header if session exists
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.access_token) {
      headers['Authorization'] = `Bearer ${session.access_token}`;
    }
  } catch {}

  const presignRes = await fetch('/api/upload/presigned', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contentType: 'image/webp',
      size: webpBlob.size,
      type,
    }),
  });

  if (!presignRes.ok) {
    const err = await presignRes.json().catch(() => ({}));
    throw new Error(err.error || `Upload authorization failed with status ${presignRes.status}`);
  }

  const { uploadUrl, key, publicUrl } = await presignRes.json();
  if (onProgress) onProgress(30);

  // 3. Upload to R2 with automatic retry on transient failure
  let attempt = 0;
  let lastError: any = null;

  while (attempt < maxRetries) {
    try {
      await uploadToPresignedUrl(uploadUrl, webpBlob, (progress) => {
        if (onProgress) {
          // Scale progress between 30% and 100%
          const scaled = 30 + Math.round((progress * 70) / 100);
          onProgress(scaled);
        }
      });
      return { key, publicUrl };
    } catch (err) {
      lastError = err;
      attempt++;
      if (attempt < maxRetries) {
        // Exponential backoff
        await new Promise((r) => setTimeout(r, Math.pow(2, attempt) * 500));
      }
    }
  }

  throw lastError || new Error('Upload failed after retries.');
}
