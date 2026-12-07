'use client';

import { useEffect, useState } from 'react';
import { isPreviewHost, SITES, type SiteKey } from '@/lib/shared/sites';

/**
 * Subtle cross-sport switcher linking FindMyKite and FoilMatcher.
 * In production it links directly to the sister domain; on localhost or Vercel
 * preview deployments it switches via `/?site=<target>` so both sports can be
 * tested seamlessly on a single preview URL.
 */
export default function SiteSwitcher({
  currentSite,
  className = '',
}: {
  currentSite: SiteKey;
  className?: string;
}) {
  const targetKey: SiteKey = currentSite === 'kite' ? 'foil' : 'kite';
  const target = SITES[targetKey];
  const [href, setHref] = useState<string>(target.url);

  useEffect(() => {
    if (typeof window !== 'undefined' && isPreviewHost(window.location.host)) {
      setHref(`/?site=${targetKey}`);
    }
  }, [targetKey]);

  return (
    <a
      href={href}
      className={`inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary/70 px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:border-accent hover:text-foreground ${className}`.trim()}
      title={`Switch to ${target.name} (${target.domain})`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
      <span>{target.name}</span>
      <span aria-hidden="true" className="text-[10px] opacity-70">
        ↗
      </span>
    </a>
  );
}
