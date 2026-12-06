import { NextResponse } from 'next/server';
import { ListObjectsV2Command, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { createAdminClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket } from '@/lib/r2/client';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    // Verify Vercel Cron secret if configured
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized cron request.' }, { status: 401 });
    }

    const supabase = createAdminClient();
    const r2 = getR2Client();
    const bucket = getR2Bucket();

    // 1. Fetch all active image keys from Postgres
    const { data: dbImages, error: dbError } = await supabase
      .from('product_images')
      .select('image_key');

    if (dbError) {
      throw new Error(`Database query failed: ${dbError.message}`);
    }

    const activeKeys = new Set((dbImages || []).map((img) => img.image_key));

    // Also include active avatar keys from profiles
    const { data: dbProfiles } = await supabase
      .from('profiles')
      .select('avatar_key')
      .not('avatar_key', 'is', null);

    (dbProfiles || []).forEach((p) => {
      if (p.avatar_key) activeKeys.add(p.avatar_key);
    });

    // 2. Scan R2 for objects
    const cutoffTime = Date.now() - 24 * 60 * 60 * 1000; // 24 hours ago
    const listCommand = new ListObjectsV2Command({
      Bucket: bucket,
      Prefix: 'listings/',
      MaxKeys: 1000,
    });

    const listed = await r2.send(listCommand);
    const unlinkedKeys: string[] = [];

    if (listed.Contents) {
      for (const obj of listed.Contents) {
        if (!obj.Key) continue;
        const lastModified = obj.LastModified ? new Date(obj.LastModified).getTime() : 0;

        // If older than 24 hours and not referenced in Postgres:
        if (lastModified < cutoffTime && !activeKeys.has(obj.Key)) {
          unlinkedKeys.push(obj.Key);
        }
      }
    }

    // 3. Delete unlinked objects in batches of 1000
    if (unlinkedKeys.length > 0) {
      await r2.send(
        new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: {
            Objects: unlinkedKeys.map((Key) => ({ Key })),
            Quiet: true,
          },
        })
      );
    }

    return NextResponse.json({
      success: true,
      scanned: listed.Contents?.length || 0,
      cleanedCount: unlinkedKeys.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    console.error('R2 cleanup error:', error);
    return NextResponse.json(
      { error: error.message || 'Cleanup cron failed.' },
      { status: 500 }
    );
  }
}
