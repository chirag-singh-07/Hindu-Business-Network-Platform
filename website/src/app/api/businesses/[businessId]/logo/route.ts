import { apiBaseUrl } from '@/lib/public-businesses';

export async function GET(
  _request: Request,
  context: { params: Promise<{ businessId: string }> },
) {
  const { businessId } = await context.params;
  if (!/^[a-f\d]{24}$/i.test(businessId)) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  try {
    const upstream = await fetch(`${apiBaseUrl()}/businesses/${businessId}/logo`, { cache: 'no-store' });
    if (!upstream.ok || !upstream.body) {
      return new Response(null, { status: upstream.status === 404 ? 404 : 503, headers: { 'Cache-Control': 'no-store' } });
    }
    const contentType = upstream.headers.get('content-type') || '';
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(contentType)) {
      return new Response(null, { status: 502, headers: { 'Cache-Control': 'no-store' } });
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response(null, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
