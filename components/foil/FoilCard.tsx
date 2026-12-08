'use client';

import Link from 'next/link';
import { Card, Chip } from '@heroui/react';
import { useCompare } from './CompareContext';
import FoilVisual from './FoilVisual';
import { brandSlug, DISCIPLINE_BY_KEY, type Foil, type FoilDiscipline } from '@/lib/foil/types';
import { displayFitScore, primaryDisciplineForFoil } from '@/lib/foil/matcher';

interface FoilCardProps {
  foil: Foil;
  fitScore?: number;
  reasons?: string[];
  activeDiscipline?: FoilDiscipline;
  riderWeightKg?: number;
  compact?: boolean;
}

const CONSTRUCTION_LABEL: Record<Foil['construction'], string> = {
  'fiberglass-carbon': 'Composite',
  carbon: 'Carbon',
  'high-modulus-carbon': 'HM Carbon',
};

export default function FoilCard({
  foil,
  fitScore,
  reasons,
  activeDiscipline,
  riderWeightKg,
  compact = false,
}: FoilCardProps) {
  const { isInCompare, addToCompare, removeFromCompare, compareFoils } = useCompare();
  const inCompare = isInCompare(foil.slug);
  const compareFull = !inCompare && compareFoils.length >= 3;

  const primaryDisc = activeDiscipline ?? primaryDisciplineForFoil(foil);
  const primaryDiscMeta = DISCIPLINE_BY_KEY[primaryDisc];

  const detailParams = new URLSearchParams();
  if (activeDiscipline) detailParams.set('discipline', activeDiscipline);
  if (riderWeightKg) detailParams.set('weight', String(riderWeightKg));
  const detailHref = detailParams.toString()
    ? `/foil/${foil.slug}?${detailParams.toString()}`
    : `/foil/${foil.slug}`;

  return (
    <Card className="group flex h-full flex-col justify-between gap-4 border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--accent)]/50">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <Link
                href={`/brand/${brandSlug(foil.brand)}`}
                className="font-semibold uppercase tracking-wider text-ocean hover:underline"
              >
                {foil.brand}
              </Link>
              <span className="text-[var(--muted)]">·</span>
              <span className="text-[var(--muted)]">{foil.year}</span>
              {typeof fitScore === 'number' && (
                <Chip size="sm" variant="soft" color="accent" className="ml-1 font-mono text-[11px] font-bold">
                  {displayFitScore(fitScore)}% match
                </Chip>
              )}
            </div>
            <Link href={detailHref} className="mt-1 block">
              <h3 className="text-lg font-bold tracking-tight text-[var(--foreground)] group-hover:text-ocean">
                {foil.model}
              </h3>
            </Link>
          </div>

          <button
            type="button"
            disabled={compareFull}
            onClick={() => (inCompare ? removeFromCompare(foil.slug) : addToCompare(foil.slug))}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
              inCompare
                ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                : compareFull
                  ? 'cursor-not-allowed border-[var(--border)] text-[var(--muted)] opacity-50'
                  : 'border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--foreground)] hover:border-[var(--accent)]'
            }`}
          >
            {inCompare ? '✓ Added' : '+ Compare'}
          </button>
        </div>

        {/* Studio foil photo with automatic proportional planform fallback */}
        <Link href={detailHref} className="block">
          <FoilVisual foil={foil} variant="card" />
        </Link>

        {/* Core hydrodynamic geometry pills */}
        <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
          <span className="rounded-md bg-[var(--surface-secondary)] px-2 py-1 font-semibold text-[var(--foreground)]">
            {foil.area_cm2} cm²
          </span>
          <span className="rounded-md bg-[var(--surface-secondary)] px-2 py-1 font-semibold text-[var(--foreground)]">
            AR {foil.aspect_ratio.toFixed(1)}
          </span>
          <span className="rounded-md bg-[var(--surface-secondary)] px-2 py-1 text-[var(--muted)]">
            {foil.wingspan_cm} cm span
          </span>
          <span className="rounded-md bg-[var(--surface-secondary)] px-2 py-1 text-[var(--muted)]">
            {CONSTRUCTION_LABEL[foil.construction]}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
          <span>
            System: <strong className="font-medium text-[var(--foreground)]">{foil.ecosystem}</strong>
          </span>
          <span className="font-mono text-[var(--foreground)]">
            ${foil.price_front_wing.toLocaleString()} wing
          </span>
        </div>

        {!compact && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">{foil.summary}</p>
        )}

        {reasons && reasons.length > 0 && (
          <ul className="space-y-1 border-t border-[var(--border)] pt-2.5 text-xs text-[var(--muted)]">
            {reasons.map((r) => (
              <li key={r} className="flex items-start gap-1.5">
                <span className="mt-0.5 text-ocean" aria-hidden>
                  •
                </span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
        <span className="text-[11px] font-medium text-[var(--muted)]">
          {primaryDiscMeta.shortLabel}: {foil.discipline_scores[primaryDisc]}/100
        </span>
        <Link
          href={detailHref}
          className="text-xs font-semibold text-ocean transition hover:underline"
        >
          View specs &amp; sizing →
        </Link>
      </div>
    </Card>
  );
}
