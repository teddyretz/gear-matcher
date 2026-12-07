import { NextResponse, type NextRequest } from 'next/server';
import {
  DEFAULT_SITE,
  inferSiteFromPath,
  isPreviewHost,
  isValidSiteKey,
  PREVIEW_SITE_COOKIE,
  resolveSiteFromHost,
  type SiteKey,
} from '@/lib/shared/sites';

export function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // Never rewrite internal Next assets, API endpoints, static media, SEO handlers, or direct /sites/* routes.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/sites') ||
    pathname.startsWith('/videos') ||
    pathname.startsWith('/images') ||
    pathname === '/robots.txt' ||
    pathname === '/sitemap.xml' ||
    pathname === '/favicon.ico' ||
    /\.(?:svg|png|jpe?g|gif|webp|avif|mp4|webm|ico|woff2?|ttf|eot|css|js|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const hostSite = resolveSiteFromHost(host);

  // On localhost / *.vercel.app previews, support `?site=foil` or `?site=kite` to switch preview site cleanly.
  const siteQuery = searchParams.get('site');
  if (!hostSite && isPreviewHost(host) && isValidSiteKey(siteQuery)) {
    const cleanUrl = request.nextUrl.clone();
    cleanUrl.searchParams.delete('site');
    const response = NextResponse.redirect(cleanUrl);
    response.cookies.set(PREVIEW_SITE_COOKIE, siteQuery, {
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      sameSite: 'lax',
    });
    return response;
  }

  let site: SiteKey;
  if (hostSite) {
    site = hostSite;
  } else {
    const pathSite = inferSiteFromPath(pathname);
    const cookieSite = request.cookies.get(PREVIEW_SITE_COOKIE)?.value;
    site = pathSite ?? (isValidSiteKey(cookieSite) ? cookieSite : DEFAULT_SITE);
  }

  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = pathname === '/' ? `/sites/${site}` : `/sites/${site}${pathname}`;

  const response = NextResponse.rewrite(rewriteUrl);
  response.headers.set('x-gear-site', site);
  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|videos/|images/|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|mp4|webm|ico|woff|woff2)$).*)',
  ],
};
