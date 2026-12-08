'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { track } from '@vercel/analytics';
import { Button, Card, Chip, Separator } from '@heroui/react';
import FoilAdvisorControls, { type FoilAdvisorValues } from './FoilAdvisorControls';
import FoilCard from './FoilCard';
import { getUnifiedMatches, recommendFoilSpecs } from '@/lib/foil/matcher';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import {
  DISCIPLINE_BY_KEY,
  type ConditionLevel,
  type Foil,
  type FoilConstruction,
  type FoilDiscipline,
  type FoilRidingStyle,
  type SkillLevel,
} from '@/lib/foil/types';

const VALID_DISCIPLINES = new Set<FoilDiscipline>([
  'kite',
  'wing',
  'wake',
  'prone',
  'downwind',
  'pump',
  'parawing',
]);
const VALID_SKILLS = new Set<SkillLevel>(['beginner', 'intermediate', 'advanced']);
const VALID_CONDITIONS = new Set<ConditionLevel>(['light', 'medium', 'strong']);
const VALID_STYLES = new Set<FoilRidingStyle>(['balanced', 'carve', 'glide', 'speed']);
const VALID_CONSTRUCTIONS = new Set<FoilConstruction | 'all'>([
  'all',
  'fiberglass-carbon',
  'carbon',
  'high-modulus-carbon',
]);

const DEFAULT_VALUES: FoilAdvisorValues = {
  discipline: 'wing',
  riderWeightKg: 80,
  skillLevel: 'intermediate',
  condition: 'medium',
  ridingStyle: 'balanced',
  construction: 'all',
  ecosystem: 'any',
  budget: 2500,
};

export default function FoilMatcher({
  foils,
  ecosystems,
  maxPreview = 3,
  heroMode = false,
  className = '',
}: {
  foils: Foil[];
  ecosystems: string[];
  maxPreview?: number;
  heroMode?: boolean;
  className?: string;
}) {
  const router = useRouter();
  const { searchParams, setSearchParams, hydrated } = useUrlSearchParams();
  const [values, setValues] = useState<FoilAdvisorValues>(DEFAULT_VALUES);
  const [copied, setCopied] = useState(false);

  // Hydrate initial controls from URL parameters once mounted
  useEffect(() => {
    if (!hydrated) return;
    const d = searchParams.get('discipline') as FoilDiscipline | null;
    const w = Number(searchParams.get('weight'));
    const s = searchParams.get('skill') as SkillLevel | null;
    const c = searchParams.get('condition') as ConditionLevel | null;
    const st = searchParams.get('style') as FoilRidingStyle | null;
    const co = searchParams.get('construction') as FoilConstruction | 'all' | null;
    const eco = searchParams.get('ecosystem');
    const b = Number(searchParams.get('budget'));

    setValues({
      discipline: d && VALID_DISCIPLINES.has(d) ? d : DEFAULT_VALUES.discipline,
      riderWeightKg: Number.isFinite(w) && w >= 45 && w <= 125 ? Math.round(w) : DEFAULT_VALUES.riderWeightKg,
      skillLevel: s && VALID_SKILLS.has(s) ? s : DEFAULT_VALUES.skillLevel,
      condition: c && VALID_CONDITIONS.has(c) ? c : DEFAULT_VALUES.condition,
      ridingStyle: st && VALID_STYLES.has(st) ? st : DEFAULT_VALUES.ridingStyle,
      construction: co && VALID_CONSTRUCTIONS.has(co) ? co : DEFAULT_VALUES.construction,
      ecosystem: eco && ecosystems.includes(eco) ? eco : DEFAULT_VALUES.ecosystem,
      budget: Number.isFinite(b) && b >= 500 && b <= 2500 ? Math.round(b) : DEFAULT_VALUES.budget,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const buildParams = (next: FoilAdvisorValues) => {
    const p = new URLSearchParams();
    p.set('discipline', next.discipline);
    p.set('weight', String(next.riderWeightKg));
    p.set('skill', next.skillLevel);
    p.set('condition', next.condition);
    p.set('style', next.ridingStyle);
    if (next.construction !== 'all') p.set('construction', next.construction);
    if (next.ecosystem !== 'any') p.set('ecosystem', next.ecosystem);
    if (next.budget < 2500) p.set('budget', String(next.budget));
    return p;
  };

  const handleChange = (updates: Partial<FoilAdvisorValues>) => {
    setValues((prev) => {
      const next = { ...prev, ...updates };
      setSearchParams(buildParams(next));
      if (updates.discipline && updates.discipline !== prev.discipline) {
        track('matcher_discipline_change', { discipline: updates.discipline });
      }
      return next;
    });
  };

  const target = useMemo(() => recommendFoilSpecs(values), [values]);
  const matches = useMemo(() => getUnifiedMatches(foils, values), [foils, values]);
  const discMeta = DISCIPLINE_BY_KEY[values.discipline];
  const resultsHref = `/results?${buildParams(values).toString()}`;

  const copySetupLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}/?${buildParams(values).toString()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  };

  const openResults = () => {
    router.push(resultsHref);
  };

  if (heroMode) {
    const topMatches = matches.slice(0, maxPreview);
    return (
      <div
        role="region"
        aria-label="Interactive Hydrofoil Size & Match Calculator"
        className={`liquid-glass rounded-3xl p-5 sm:p-7 ${className}`.trim()}
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <Chip size="sm" variant="soft" color="accent" className="mb-1.5 rounded-full font-semibold">
              Foil matcher
            </Chip>
            <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">
              Dial in your foil specs
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="tertiary"
              onPress={copySetupLink}
              className="rounded-full text-xs font-semibold"
            >
              {copied ? 'Copied ✓' : 'Copy setup link'}
            </Button>
            <div className="liquid-glass-tile rounded-xl px-3 py-1.5 text-right">
              <p className="font-mono text-xl font-bold tabular-nums leading-none text-[var(--foreground)]">
                {matches.length}
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-[var(--muted)]">eligible</p>
            </div>
          </div>
        </div>

        <Separator className="mb-4 opacity-50" />

        <FoilAdvisorControls
          {...values}
          ecosystems={ecosystems}
          onChange={handleChange}
          progressiveDisclosure
        />

        <Separator className="my-4 opacity-50" />

        {/* Compact Target Foil Geometry Strip */}
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="liquid-glass-tile rounded-2xl p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Front Wing Area
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[var(--foreground)]">
              {target.areaMinCm2}-{target.areaMaxCm2} cm²
            </p>
            <p className="text-[11px] font-medium text-ocean">Ideal ~{target.areaIdealCm2} cm²</p>
          </div>
          <div className="liquid-glass-tile rounded-2xl p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Target Aspect Ratio
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[var(--foreground)]">
              AR {target.arMin.toFixed(1)}-{target.arMax.toFixed(1)}
            </p>
            <p className="text-[11px] text-[var(--muted)]">Span ~{target.spanIdealCm} cm</p>
          </div>
          <div className="liquid-glass-tile rounded-2xl p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              Mast &amp; Stabilizer
            </p>
            <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[var(--foreground)]">
              {target.mastIdealCm} cm mast
            </p>
            <p className="text-[11px] text-[var(--muted)]">
              {target.stabilizerRangeCm2[0]}-{target.stabilizerRangeCm2[1]} cm² stab
            </p>
          </div>
          <div className="liquid-glass-tile rounded-2xl p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--muted)]">
              {discMeta.boardAdviceLabel}
            </p>
            <p className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-[var(--foreground)]">
              {target.boardGuidance}
            </p>
          </div>
        </div>

        {/* Compact Top 3 Foil Preview */}
        <div className="mt-4">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--foreground)]">
              Top {Math.min(maxPreview, topMatches.length)} {discMeta.label.toLowerCase()} preview
            </p>
            <p className="text-xs text-[var(--muted)]">Click any foil for specs &amp; compatibility</p>
          </div>

          {topMatches.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-3">
              {topMatches.map((match) => (
                <Link
                  key={match.foil.slug}
                  href={`/foil/${match.foil.slug}`}
                  className="group block"
                >
                  <div className="liquid-glass-tile h-full min-w-0 rounded-2xl p-3 transition-colors group-hover:border-[var(--accent)]">
                    <div className="flex items-baseline justify-between gap-1">
                      <p className="font-mono text-sm font-bold tabular-nums text-ocean">
                        {Math.round(match.score)}% match
                      </p>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--foreground)]">
                        {match.foil.area_cm2} cm²
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-bold text-[var(--foreground)] group-hover:text-ocean">
                      {match.foil.model}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted)]">{match.foil.brand}</p>
                    <p className="mt-1.5 truncate font-mono text-[10px] tabular-nums text-[var(--muted)]">
                      AR {match.foil.aspect_ratio} · {match.foil.wingspan_cm} cm · {match.foil.ecosystem}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="liquid-glass-tile flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 text-xs text-[var(--muted)]">
              <span>No foils match that exact combination of ecosystem, carbon, and budget filters.</span>
              <Button
                size="sm"
                variant="secondary"
                onPress={() => handleChange({ construction: 'all', ecosystem: 'any', budget: 2500 })}
              >
                Reset filters
              </Button>
            </div>
          )}
        </div>

        <Button
          variant="primary"
          size="lg"
          fullWidth
          onPress={openResults}
          className="mt-5 rounded-2xl font-semibold shadow-lg"
        >
          View {matches.length} ranked foils →
        </Button>
      </div>
    );
  }

  return (
    <section className="space-y-6" aria-label="Interactive Hydrofoil Size & Match Calculator">
      <Card className="border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--foreground)]">
              Dial in your foil specs
            </h2>
            <p className="text-xs text-[var(--muted)]">{discMeta.tagline}</p>
          </div>
          <Button size="sm" variant="tertiary" onPress={copySetupLink} className="text-xs">
            {copied ? '✓ Link copied' : 'Copy setup link'}
          </Button>
        </div>

        <FoilAdvisorControls
          {...values}
          ecosystems={ecosystems}
          onChange={handleChange}
          progressiveDisclosure
        />
      </Card>

      {/* Physics Target Foil Geometry Readout */}
      <Card className="border border-[var(--accent)]/35 bg-[var(--surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Chip size="sm" color="accent" variant="soft" className="font-mono text-[11px] font-semibold">
              TARGET FOIL GEOMETRY
            </Chip>
            <span className="text-xs text-[var(--muted)]">
              {discMeta.label} · {values.riderWeightKg} kg ({Math.round(values.riderWeightKg * 2.20462)} lbs) · {values.skillLevel}
            </span>
          </div>
          <span className="font-mono text-xs text-ocean">
            Ideal front wing: {target.areaIdealCm2} cm²
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
              Front Wing Area
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[var(--foreground)]">
              {target.areaMinCm2}-{target.areaMaxCm2} cm²
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--muted)]">
              Sweet spot ~{target.areaIdealCm2} cm²
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
              Target Aspect Ratio
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[var(--foreground)]">
              AR {target.arMin.toFixed(1)}-{target.arMax.toFixed(1)}
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--muted)]">
              Est. span ~{target.spanIdealCm} cm
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
              Mast &amp; Stabilizer
            </div>
            <div className="mt-1 font-mono text-lg font-bold text-[var(--foreground)]">
              {target.mastIdealCm} cm mast
            </div>
            <div className="mt-0.5 text-[11px] text-[var(--muted)]">
              Range {target.mastMinCm}-{target.mastMaxCm} cm · {target.stabilizerRangeCm2[0]}-{target.stabilizerRangeCm2[1]} cm² stab
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
              {discMeta.boardAdviceLabel}
            </div>
            <div className="mt-1 text-sm font-semibold leading-snug text-[var(--foreground)]">
              {target.boardGuidance}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-2 text-xs text-[var(--muted)] sm:grid-cols-2">
          <p>
            <strong className="text-[var(--foreground)]">Hydrodynamics:</strong> {target.physicsNote}
          </p>
          <p>
            <strong className="text-[var(--foreground)]">Mast stiffness:</strong> {target.mastMaterialNote}
          </p>
        </div>
      </Card>

      {/* Top Matched Foils */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">
              Top {discMeta.label} matches ({matches.length} eligible)
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Ranked purely by hydrodynamic closeness to your {target.areaIdealCm2} cm² / AR {target.arMin.toFixed(1)}-{target.arMax.toFixed(1)} target.
            </p>
          </div>
          {matches.length > maxPreview && (
            <Link
              href={resultsHref}
              className="text-sm font-semibold text-ocean hover:underline"
            >
              See all {matches.length} ranked foils →
            </Link>
          )}
        </div>

        {matches.length === 0 ? (
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
            <p className="text-sm font-medium text-[var(--foreground)]">
              No foils match that exact combination of ecosystem, construction, and budget filters.
            </p>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onPress={() => handleChange({ construction: 'all', ecosystem: 'any', budget: 2500 })}
            >
              Reset advanced filters
            </Button>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {matches.slice(0, maxPreview).map((match) => (
              <FoilCard
                key={match.foil.slug}
                foil={match.foil}
                fitScore={match.score}
                reasons={match.reasons}
                activeDiscipline={values.discipline}
                riderWeightKg={values.riderWeightKg}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
