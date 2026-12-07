import type { NextRequest } from 'next/server';
import { DEFAULT_SITE, resolveSiteFromHost, SITES } from '@/lib/shared/sites';

export function GET(request: NextRequest) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const siteKey = resolveSiteFromHost(host) ?? DEFAULT_SITE;
  const site = SITES[siteKey];

  const disallow =
    siteKey === 'kite' ? ['Disallow: /results', 'Disallow: /api/'] : ['Disallow: /api/'];

  const body = [
    'User-agent: *',
    'Allow: /',
    ...disallow,
    '',
    `Host: ${site.url}`,
    `Sitemap: ${site.url}/sitemap.xml`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
