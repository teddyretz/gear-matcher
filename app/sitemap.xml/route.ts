import type { NextRequest } from 'next/server';
import { DEFAULT_SITE, resolveSiteFromHost, SITES } from '@/lib/shared/sites';
import { getAllKites } from '@/lib/kite/getKites';
import { KITE_MATCHUPS } from '@/lib/kite/matchups';
import { STYLE_ZONES, brandSlug as kiteBrandSlug } from '@/lib/kite/seo';
import { getAllBrands as getAllFoilBrands, getAllFoils } from '@/lib/foil/getFoils';
import { FOIL_MATCHUPS } from '@/lib/foil/matchups';
import { brandSlug as foilBrandSlug, DISCIPLINES } from '@/lib/foil/types';

interface SitemapEntry {
  url: string;
  changeFrequency: 'daily' | 'weekly' | 'monthly';
  priority: number;
}

function renderXml(entries: SitemapEntry[], lastmod: string): string {
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${e.url}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${e.changeFrequency}</changefreq>\n    <priority>${e.priority.toFixed(2)}</priority>\n  </url>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function buildKiteEntries(siteUrl: string): Promise<SitemapEntry[]> {
  const kites = await getAllKites();
  const activeBrands = [
    ...new Set(kites.filter((k) => !k.discontinued).map((k) => kiteBrandSlug(k.brand))),
  ].sort();

  return [
    { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${siteUrl}/kites`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/quiver`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/deals`, changeFrequency: 'daily', priority: 0.9 },
    { url: `${siteUrl}/compare`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.4 },
    ...STYLE_ZONES.map((z) => ({
      url: `${siteUrl}/kites/${z.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
    ...KITE_MATCHUPS.map((m) => ({
      url: `${siteUrl}/compare/${m.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.85,
    })),
    ...activeBrands.map((b) => ({
      url: `${siteUrl}/brand/${b}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...kites.map((k) => ({
      url: `${siteUrl}/kite/${k.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
  ];
}

async function buildFoilEntries(siteUrl: string): Promise<SitemapEntry[]> {
  const [foils, brands] = await Promise.all([getAllFoils(), getAllFoilBrands()]);

  return [
    { url: `${siteUrl}/`, changeFrequency: 'weekly', priority: 1.0 },
    { url: `${siteUrl}/foils`, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${siteUrl}/compare`, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${siteUrl}/quiver`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.5 },
    ...DISCIPLINES.map((d) => ({
      url: `${siteUrl}/foils/${d.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.85,
    })),
    ...brands.map((brand) => ({
      url: `${siteUrl}/brand/${foilBrandSlug(brand)}`,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...FOIL_MATCHUPS.map((m) => ({
      url: `${siteUrl}/compare/${m.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...foils.map((foil) => ({
      url: `${siteUrl}/foil/${foil.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.75,
    })),
  ];
}

export async function GET(request: NextRequest) {
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const siteKey = resolveSiteFromHost(host) ?? DEFAULT_SITE;
  const site = SITES[siteKey];
  const lastmod = new Date().toISOString();

  const entries =
    siteKey === 'foil' ? await buildFoilEntries(site.url) : await buildKiteEntries(site.url);

  return new Response(renderXml(entries, lastmod), {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
