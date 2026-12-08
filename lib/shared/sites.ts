export type SiteKey = 'kite' | 'foil';

export interface SiteConfig {
  key: SiteKey;
  name: string;
  shortMark: string;
  domain: string;
  url: string;
  tagline: string;
}

export const SITES: Record<SiteKey, SiteConfig> = {
  kite: {
    key: 'kite',
    name: 'FindMyKite',
    shortMark: 'FMK',
    domain: 'findmykite.com',
    url: process.env.NEXT_PUBLIC_KITE_SITE_URL?.replace(/\/$/, '') || 'https://findmykite.com',
    tagline: 'Specs, sizing, and independent kite reviews',
  },
  foil: {
    key: 'foil',
    name: 'FoilMatcher',
    shortMark: 'FM',
    domain: 'foilmatcher.com',
    url: process.env.NEXT_PUBLIC_FOIL_SITE_URL?.replace(/\/$/, '') || 'https://foilmatcher.com',
    tagline: 'Physics-based hydrofoil sizing and 3-pillar rig matching',
  },
};

export const SITE_KEYS: SiteKey[] = ['kite', 'foil'];
export const DEFAULT_SITE: SiteKey = 'kite';
export const PREVIEW_SITE_COOKIE = 'gm-site';

export function isValidSiteKey(value: string | null | undefined): value is SiteKey {
  return value === 'kite' || value === 'foil';
}

export function normalizeHost(rawHost: string | null | undefined): string {
  if (!rawHost) return '';
  return rawHost.trim().toLowerCase().replace(/:\d+$/, '');
}

/**
 * Returns true for local development hosts and Vercel preview deployments
 * where switching between sports via ?site=foil / cookie / path is helpful.
 */
export function isPreviewHost(rawHost: string | null | undefined): boolean {
  const host = normalizeHost(rawHost);
  if (!host) return true;
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost')) {
    return !host.startsWith('foil.') && !host.startsWith('kite.');
  }
  return host.endsWith('.vercel.app');
}

/**
 * Resolves the target sport site from an HTTP Host header.
 * Returns null when the host is a generic preview domain (localhost / *.vercel.app)
 * so middleware can fall back to path hints or the preview cookie.
 */
export function resolveSiteFromHost(rawHost: string | null | undefined): SiteKey | null {
  const host = normalizeHost(rawHost);
  if (!host) return null;

  if (
    host === 'foilmatcher.com' ||
    host === 'www.foilmatcher.com' ||
    host.endsWith('.foilmatcher.com') ||
    host === 'foil.localhost' ||
    host.includes('foilmatcher')
  ) {
    return 'foil';
  }

  if (
    host === 'findmykite.com' ||
    host === 'www.findmykite.com' ||
    host.endsWith('.findmykite.com') ||
    host === 'kitematch.com' ||
    host === 'www.kitematch.com' ||
    host.endsWith('.kitematch.com') ||
    host === 'kite.localhost' ||
    host.includes('findmykite') ||
    host.includes('kitematch') ||
    host.includes('kite-matcher')
  ) {
    return 'kite';
  }

  return null;
}

/**
 * Infers a sport site from unmistakably sport-specific paths when running on a
 * shared preview host (localhost or *.vercel.app).
 */
export function inferSiteFromPath(pathname: string): SiteKey | null {
  if (pathname === '/foils' || pathname.startsWith('/foils/') || pathname.startsWith('/foil/')) {
    return 'foil';
  }
  if (
    pathname === '/kites' ||
    pathname.startsWith('/kites/') ||
    pathname.startsWith('/kite/') ||
    pathname === '/deals' ||
    pathname.startsWith('/deals/')
  ) {
    return 'kite';
  }
  return null;
}

/**
 * Strips an internal `/sites/<site>` prefix so nav active-state checks work
 * identically under middleware rewrites and direct `/sites/...` navigation.
 */
export function stripSitePrefix(pathname: string): string {
  const match = pathname.match(/^\/sites\/(?:kite|foil)(\/.*)?$/);
  if (!match) return pathname;
  return match[1] || '/';
}
