'use client';

import { useState } from 'react';
import WingPlanform from './WingPlanform';
import type { Foil } from '@/lib/foil/types';

interface FoilVisualProps {
  foil: Foil;
  variant?: 'card' | 'detail' | 'compare';
}

function sourceHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'source';
  }
}

export default function FoilVisual({ foil, variant = 'card' }: FoilVisualProps) {
  const [mode, setMode] = useState<'photo' | 'planform'>('photo');
  const [imgFailed, setImgFailed] = useState(false);

  const hasPhoto = Boolean(foil.media?.photo_url) && !imgFailed;
  const isTransparent = foil.media?.photo_aspect === 'transparent';
  const stageClass = isTransparent
    ? 'bg-[var(--surface-secondary)]/75'
    : 'bg-white';

  if (variant === 'card') {
    if (!hasPhoto) {
      return (
        <div className="rounded-xl border border-[var(--border)]/70 bg-[var(--surface-secondary)]/60 px-2 py-1.5 transition group-hover:border-[var(--accent)]/35">
          <WingPlanform foil={foil} size="card" />
        </div>
      );
    }

    return (
      <div
        className={`relative flex h-36 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)]/70 p-2.5 transition group-hover:border-[var(--accent)]/40 ${stageClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={foil.media!.photo_url}
          alt={foil.media!.photo_alt}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (variant === 'compare') {
    if (!hasPhoto) {
      return <WingPlanform foil={foil} size="card" />;
    }

    return (
      <div className="space-y-2">
        <div
          className={`flex h-24 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)]/70 p-2 ${stageClass}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={foil.media!.photo_url}
            alt={foil.media!.photo_alt}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="max-h-full max-w-full object-contain"
          />
        </div>
        <WingPlanform foil={foil} size="card" />
      </div>
    );
  }

  // Detail variant: dual toggle between studio photo and 160 cm true-scale planform blueprint
  if (!hasPhoto) {
    return <WingPlanform foil={foil} size="detail" showLabels />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Foil visual view mode"
          className="inline-flex rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] p-0.5 text-xs font-semibold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'photo'}
            onClick={() => setMode('photo')}
            className={`rounded-full px-3 py-1 transition-colors ${
              mode === 'photo'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            Product Photo
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'planform'}
            onClick={() => setMode('planform')}
            className={`rounded-full px-3 py-1 transition-colors ${
              mode === 'planform'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--muted)] hover:text-[var(--foreground)]'
            }`}
          >
            True-Scale Planform (160 cm ref)
          </button>
        </div>

        {mode === 'photo' && foil.media?.photo_source_url && (
          <a
            href={foil.media.photo_source_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] text-[var(--muted)] hover:text-ocean hover:underline"
          >
            Photo source: {sourceHost(foil.media.photo_source_url)} ↗
          </a>
        )}
      </div>

      {mode === 'photo' ? (
        <div
          className={`flex h-64 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border)]/70 p-4 sm:h-72 ${stageClass}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={foil.media!.photo_url}
            alt={foil.media!.photo_alt}
            fetchPriority="high"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : (
        <WingPlanform foil={foil} size="detail" showLabels />
      )}
    </div>
  );
}
