import { NextResponse } from 'next/server';
import { paginateListObjectsV2, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { createAdminClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket } from '@/lib/r2/client';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret || request.headers.get('authorization') !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized cron request.' }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const r2 = getR2Client();
    const bucket = getR2Bucket();
    const dryRun = process.env.R2_CLEANUP_DELETE_ENABLED !== 'true';
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    let scanned = 0;
    let orphanCount = 0;
    let cleanedCount = 0;

    for (const prefix of ['listings/', 'avatars/']) {
      const pages = paginateListObjectsV2({ client: r2, pageSize: 1000 }, { Bucket: bucket, Prefix: prefix });
      for await (const page of pages) {
        const objects = page.Contents ?? [];
        scanned += objects.length;
        const keys = objects.flatMap(({ Key, LastModified }) =>
          Key && LastModified && LastModified.getTime() < cutoff ? [Key] : []
        );
        if (!keys.length) continue;

        const { data, error } = await supabase.rpc('find_unreferenced_r2_keys', { object_keys: keys });
        if (error || !Array.isArray(data)) throw new Error('Could not verify R2 references.');

        const candidates = new Set(keys);
        const orphans = data.filter((key): key is string => typeof key === 'string' && candidates.has(key));
        orphanCount += orphans.length;
        if (dryRun || !orphans.length) continue;

        const result = await r2.send(new DeleteObjectsCommand({
          Bucket: bucket,
          Delete: { Objects: orphans.map((Key) => ({ Key })) },
        }));
        if (result.Errors?.length) throw new Error('R2 did not delete every orphan.');
        cleanedCount += result.Deleted?.length ?? 0;
      }
    }

    return NextResponse.json({ success: true, dryRun, scanned, orphanCount, cleanedCount });
  } catch (error) {
    console.error('R2 cleanup error:', error);
    return NextResponse.json({ error: 'Cleanup cron failed.' }, { status: 500 });
  }
}
