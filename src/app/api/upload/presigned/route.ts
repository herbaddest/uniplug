import { NextResponse } from 'next/server';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket, getImageUrl } from '@/lib/r2/client';
import crypto from 'crypto';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export async function POST(request: Request) {
  try {
    const supabase = await createClient();

    // 1. Authenticate user from cookie or Authorization header
    let user = null;
    const authHeader = request.headers.get('authorization');
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const { data: tokenUser } = await supabase.auth.getUser(token);
      if (tokenUser?.user) {
        user = tokenUser.user;
      }
    }

    if (!user) {
      const { data: cookieUser } = await supabase.auth.getUser();
      if (cookieUser?.user) {
        user = cookieUser.user;
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized: You must be logged in to upload photos. Please sign in and try again.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const { contentType, size, type = 'listing' } = body ?? {};

    if (contentType !== 'image/webp' || (type !== 'listing' && type !== 'avatar')) {
      return NextResponse.json(
        { error: 'Expected a WebP image for a listing or an avatar.' },
        { status: 400 }
      );
    }

    if (typeof size !== 'number' || !Number.isSafeInteger(size) || size < 1 || size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'Image size must be between 1 byte and 10 MB.' },
        { status: 400 }
      );
    }

    const userId = user.id;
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
      ContentType: contentType,
      ContentLength: size,
    });

    const uploadUrl = await getSignedUrl(r2, command, {
      expiresIn: 300,
      signableHeaders: new Set(['content-length', 'content-type']),
    });

    return NextResponse.json({
      uploadUrl,
      key,
      publicUrl: getImageUrl(key),
    });
  } catch (error) {
    console.error('Presigned URL generation error:', error);
    return NextResponse.json(
      { error: 'Storage error while preparing upload.' },
      { status: 500 }
    );
  }
}
