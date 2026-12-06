import { NextResponse } from 'next/server';
import { DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { createClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket } from '@/lib/r2/client';

export async function POST(request: Request) {
  try {
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { keys } = body;

    if (!Array.isArray(keys) || keys.length === 0) {
      return NextResponse.json(
        { error: 'Keys array is required.' },
        { status: 400 }
      );
    }

    const userId = session.user.id;

    // Verify ownership: keys must start with listings/{userId}/ or avatars/{userId}/
    const safeKeys = keys.filter(
      (k: string) =>
        typeof k === 'string' &&
        (k.startsWith(`listings/${userId}/`) || k.startsWith(`avatars/${userId}/`))
    );

    if (safeKeys.length === 0) {
      return NextResponse.json({ deleted: 0 });
    }

    const r2 = getR2Client();
    const bucket = getR2Bucket();

    await r2.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: safeKeys.map((Key: string) => ({ Key })),
          Quiet: true,
        },
      })
    );

    return NextResponse.json({ success: true, deleted: safeKeys.length });
  } catch (error: any) {
    console.error('R2 deletion error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete objects.' },
      { status: 500 }
    );
  }
}
