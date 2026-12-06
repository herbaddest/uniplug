import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket, getImageUrl } from '@/lib/r2/client';
import crypto from 'crypto';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized. You must be logged in to upload images.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { contentType, size, type = 'listing' } = body;

    if (!contentType || !ALLOWED_MIME_TYPES.has(contentType)) {
      return NextResponse.json(
        { error: 'Invalid content type. Only JPEG, PNG, and WebP are allowed.' },
        { status: 400 }
      );
    }

    if (typeof size === 'number' && size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds maximum limit of 5MB.' },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    const fileId = crypto.randomUUID();
    const key =
      type === 'avatar'
        ? `avatars/${userId}/${fileId}.webp`
        : `listings/${userId}/${fileId}.webp`;

    const r2 = getR2Client();
    const bucket = getR2Bucket();

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: 'image/webp',
    });

    const uploadUrl = await getSignedUrl(r2, command, { expiresIn: 300 });

    return NextResponse.json({
      uploadUrl,
      key,
      publicUrl: getImageUrl(key),
    });
  } catch (error: any) {
    console.error('Presigned URL generation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate upload URL.' },
      { status: 500 }
    );
  }
}
