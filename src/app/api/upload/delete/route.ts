import { NextResponse } from 'next/server';
import { DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { getR2Client, getR2Bucket } from '@/lib/r2/client';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized.' },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const keys: unknown = body?.keys;

    if (!Array.isArray(keys) || keys.length === 0 || keys.length > 1000) {
      return NextResponse.json(
        { error: 'Provide between 1 and 1000 object keys.' },
        { status: 400 }
      );
    }

    const safeKeys = keys.filter(
      (key): key is string =>
        typeof key === 'string' &&
        (key.startsWith(`listings/${user.id}/`) || key.startsWith(`avatars/${user.id}/`))
    );

    if (safeKeys.length === 0) {
      return NextResponse.json({ deleted: 0 });
    }

    const { data, error } = await createAdminClient().rpc('find_unreferenced_r2_keys', { object_keys: safeKeys });
    if (error || !Array.isArray(data)) throw new Error('Could not verify R2 references.');
    const ownedKeys = new Set(safeKeys);
    const orphans = data.filter((key): key is string => typeof key === 'string' && ownedKeys.has(key));
    if (!orphans.length) return NextResponse.json({ deleted: 0 });

    const result = await getR2Client().send(
      new DeleteObjectsCommand({
        Bucket: getR2Bucket(),
        Delete: {
          Objects: orphans.map((Key) => ({ Key })),
        },
      })
    );

    if (result.Errors?.length) throw new Error('R2 did not delete every requested object.');
    return NextResponse.json({ success: true, deleted: result.Deleted?.length ?? 0 });
  } catch (error) {
    console.error('R2 deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete objects.' },
      { status: 500 }
    );
  }
}
