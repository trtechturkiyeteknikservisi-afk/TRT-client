import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { getLocalizedUrl } from '@/lib/localized-routes';

export async function POST(request: NextRequest) {
  const authorization = request.headers.get('authorization');
  if (!authorization?.startsWith('Bearer ')) return NextResponse.json({ message: 'Authorization required' }, { status: 401 });
  try {
    const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
    const permission = await fetch(`${api}/service-areas/admin`, { headers: { authorization }, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!permission.ok) return NextResponse.json({ message: 'Unable to refresh service areas' }, { status: [401,403].includes(permission.status) ? permission.status : 503 });
    revalidateTag('service-areas', { expire: 0 });
    for (const locale of ['ar','tr','en']) {
      revalidatePath(`/${locale}/service-areas`);
      revalidatePath(getLocalizedUrl('/service-areas', locale));
    }
    return NextResponse.json({ revalidated: true });
  } catch { return NextResponse.json({ message: 'Unable to refresh service areas' }, { status: 503 }); }
}
