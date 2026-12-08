'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Chip } from '@heroui/react';
import { HeroAlert } from '@/components/shared/HeroUIClient';
import FoilVisual from '@/components/foil/FoilVisual';
import { FOIL_SCORECARD_CATEGORIES, getFoilScorecard } from '@/lib/foil/foilScorecard';
import { FOIL_MATCHUPS } from '@/lib/foil/matchups';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import { brandSlug, DISCIPLINES, type Foil } from '@/lib/foil/types';

const DEFAULT_SLUGS = ['armstrong-ha-880', 'code-850s'];

interface SpecRow {
  label: string;
  values: (f: Foil) => string;
  isDifferent?: (selected: Foil[]) => boolean;
}

const SPEC_ROWS: SpecRow[] = [
  { label: 'Front Wing Area', values: (f) => `${f.area_cm2} cm²` },
  { label: 'Aspect Ratio', values: (f) => `AR ${f.aspect_ratio.toFixed(1)}` },
  { label: 'Wingspan', values: (f) => `${f.wingspan_cm} cm` },
  { label: 'Max Chord', values: (f) => `${f.chord_cm} cm` },
  { label: 'Profile Thickness', values: (f) => f.profile_thickness },
  { label: 'Construction', values: (f) => f.construction.replace(/-/g, ' ') },
  { label: 'Mast / Fuse Ecosystem', values: (f) => f.ecosystem },
  {
    label: 'Recommended Mast',
    values: (f) => `${f.recommended_mast_cm.min}-${f.recommended_mast_cm.max} cm (${f.recommended_mast_cm.ideal} cm ideal)`,
  },
  {
    label: 'Mast Stiffness',
    values: (f) =>
      f.mast_stiffness_requirement === 'hm-carbon-required'
        ? 'HM Carbon required'
        : f.mast_stiffness_requirement === 'carbon-recommended'
          ? 'Carbon recommended'
          : 'Alloy or Carbon OK',
  },
  { label: 'Ideal Stabilizer', values: (f) => `~${f.stabilizer_area_cm2} cm²` },
  { label: 'Stall Speed', values: (f) => `~${f.stall_speed_kt} kt` },
  { label: 'Top Speed', values: (f) => `~${f.top_speed_kt} kt` },
  { label: 'Pitch Stability', values: (f) => f.pitch_stability },
  ...FOIL_SCORECARD_CATEGORIES.map((cat) => ({
    label: `${cat.label} (/10)`,
    values: (f: Foil) => `${getFoilScorecard(f).scores[cat.key].toFixed(1)}/10`,
  })),
  {
    label: 'Rider Weight Range',
    values: (f) => `${f.rider_weight_range_kg.min}-${f.rider_weight_range_kg.max} kg`,
  },
  { label: 'Front Wing Price', values: (f) => `$${f.price_front_wing.toLocaleString()}` },
  { label: 'Complete Kit Price', values: (f) => `~$${f.price_complete.toLocaleString()}` },
];

export default function CompareFoilsContent({ foils }: { foils: Foil[] }) {
  const { searchParams, setSearchParams, hydrated } = useUrlSearchParams();
  const [slugs, setSlugs] = useState<string[]>(DEFAULT_SLUGS);
  const [diffOnly, setDiffOnly] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const foilBySlug = useMemo(() => new Map(foils.map((f) => [f.slug, f])), [foils]);

  useEffect(() => {
    if (!hydrated) return;
    const raw = searchParams.get('foils');
    if (raw) {
      const parsed = raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => foilBySlug.has(s))
        .slice(0, 3);
      if (parsed.length > 0) setSlugs(parsed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const updateSlugs = (next: string[]) => {
    const clean = next.slice(0, 3);
    setSlugs(clean);
    const p = new URLSearchParams();
    if (clean.length > 0) p.set('foils', clean.join(','));
    setSearchParams(p);
  };

  const selected = useMemo(
    () => slugs.map((s) => foilBySlug.get(s)).filter((f): f is Foil => Boolean(f)),
    [slugs, foilBySlug],
  );

  const ecosystems = Array.from(new Set(selected.map((f) => f.ecosystem)));
  const sameEcosystem = ecosystems.length <= 1;

  const availableByBrand = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const map = new Map<string, Foil[]>();
    for (const f of foils) {
      if (slugs.includes(f.slug)) continue;
      if (q && !`${f.brand} ${f.model} ${f.area_cm2} ${f.ecosystem}`.toLowerCase().includes(q)) {
        continue;
      }
      const list = map.get(f.brand) ?? [];
      list.push(f);
      map.set(f.brand, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [foils, slugs, pickerQuery]);

  const visibleRows = useMemo(() => {
    if (!diffOnly || selected.length < 2) return SPEC_ROWS;
    return SPEC_ROWS.filter((row) => {
      const vals = selected.map((f) => row.values(f));
      return new Set(vals).size > 1;
    });
  }, [diffOnly, selected]);

  const copyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures.
    }
  };

  return (
    <div className="space-y-8">
      {/* Selector & Toolbar */}
      <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {selected.map((foil) => (
              <Chip key={foil.slug} variant="soft" color="accent" className="gap-1.5 font-medium">
                <span>
                  {foil.brand} {foil.model}
                </span>
                <button
                  type="button"
                  onClick={() => updateSlugs(slugs.filter((s) => s !== foil.slug))}
                  aria-label={`Remove ${foil.brand} ${foil.model}`}
                  className="ml-0.5 opacity-75 hover:opacity-100"
                >
                  ×
                </button>
              </Chip>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={diffOnly ? 'primary' : 'tertiary'}
              onPress={() => setDiffOnly((d) => !d)}
              className="text-xs"
            >
              {diffOnly ? 'Showing differences' : 'Differences only'}
            </Button>
            <Button size="sm" variant="tertiary" onPress={copyLink} className="text-xs">
              {copied ? '✓ Copied' : 'Copy link'}
            </Button>
          </div>
        </div>

        {selected.length < 3 && (
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="search"
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder="Filter foils to add (brand, model, area)..."
              aria-label="Filter foils to add to comparison"
              className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)]"
            />
            <select
              aria-label="Add a foil to compare"
              value=""
              onChange={(e) => {
                if (e.target.value) {
                  updateSlugs([...slugs, e.target.value]);
                  setPickerQuery('');
                }
              }}
              className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs"
            >
              <option value="">+ Add foil to comparison ({selected.length}/3)...</option>
              {availableByBrand.map(([brand, list]) => (
                <optgroup key={brand} label={brand}>
                  {list.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.brand} {f.model} ({f.area_cm2} cm² · AR {f.aspect_ratio})
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        )}

        {selected.length >= 2 && (
          <HeroAlert
            status={sameEcosystem ? 'success' : 'warning'}
            title={
              sameEcosystem
                ? `Shared mast & fuselage ecosystem: ${ecosystems[0]}`
                : `Different mast ecosystems: ${ecosystems.join(' vs ')}`
            }
            description={
              sameEcosystem
                ? 'These front wings bolt onto the same mast and fuselage system without adapters.'
                : 'Switching between these wings requires separate masts and fuselages unless you use a third-party adapter.'
            }
          />
        )}
      </Card>

      {/* Sticky Spec Comparison Table (md:overflow-clip + border-separate prevents overlap) */}
      {selected.length > 0 && (
        <Card className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] p-0 md:overflow-clip">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr>
                <th className="w-48 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] md:sticky md:top-16 md:z-20">
                  Specification
                </th>
                {selected.map((foil) => (
                  <th
                    key={foil.slug}
                    className="border-b border-l border-[var(--border)] bg-[var(--surface)] px-4 py-4 align-top md:sticky md:top-16 md:z-20"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={`/brand/${brandSlug(foil.brand)}`}
                          className="text-[11px] font-semibold uppercase tracking-wider text-ocean hover:underline"
                        >
                          {foil.brand}
                        </Link>
                        <Link
                          href={`/foil/${foil.slug}`}
                          className="mt-0.5 block text-base font-bold text-[var(--foreground)] hover:text-ocean"
                        >
                          {foil.model}
                        </Link>
                        <div className="mt-1 font-mono text-xs text-[var(--muted)]">
                          {foil.area_cm2} cm² · AR {foil.aspect_ratio}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => updateSlugs(slugs.filter((s) => s !== foil.slug))}
                        aria-label={`Remove ${foil.brand} ${foil.model}`}
                        className="rounded-md px-1.5 py-0.5 text-xs text-[var(--muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--foreground)]"
                      >
                        ×
                      </button>
                    </div>
                    <div className="mt-2">
                      <FoilVisual foil={foil} variant="compare" />
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.label} className="hover:bg-[var(--surface-secondary)]/50">
                  <td className="border-b border-[var(--border)] px-4 py-3 text-xs font-medium text-[var(--muted)]">
                    {row.label}
                  </td>
                  {selected.map((foil) => (
                    <td
                      key={`${row.label}-${foil.slug}`}
                      className="border-b border-l border-[var(--border)] px-4 py-3 font-mono text-xs capitalize text-[var(--foreground)]"
                    >
                      {row.values(foil)}
                    </td>
                  ))}
                </tr>
              ))}

              {/* Discipline scores block */}
              {DISCIPLINES.map((d) => {
                const scores = selected.map((f) => f.discipline_scores[d.key]);
                if (diffOnly && new Set(scores).size <= 1) return null;
                const best = Math.max(...scores);
                return (
                  <tr key={d.key} className="hover:bg-[var(--surface-secondary)]/50">
                    <td className="border-b border-[var(--border)] px-4 py-3 text-xs font-medium text-[var(--muted)]">
                      {d.shortLabel} Score
                    </td>
                    {selected.map((foil) => {
                      const val = foil.discipline_scores[d.key];
                      const isBest = selected.length > 1 && val === best && best > 0;
                      return (
                        <td
                          key={`${d.key}-${foil.slug}`}
                          className="border-b border-l border-[var(--border)] px-4 py-3"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-xs font-semibold ${
                                isBest ? 'text-ocean' : 'text-[var(--foreground)]'
                              }`}
                            >
                              {val}/100
                            </span>
                            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                              <div
                                className="h-full rounded-full bg-[var(--accent)]"
                                style={{ width: `${val}%` }}
                              />
                            </div>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}

      {/* Curated Matchups */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--foreground)]">Popular head-to-head matchups</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FOIL_MATCHUPS.map((m) => {
            const a = foilBySlug.get(m.foilA);
            const b = foilBySlug.get(m.foilB);
            if (!a || !b) return null;
            return (
              <Link
                key={m.slug}
                href={`/compare/${m.slug}`}
                className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/60"
              >
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ocean">
                  {m.category}
                </span>
                <div className="mt-1 text-sm font-bold text-[var(--foreground)] group-hover:text-ocean">
                  {a.brand} {a.model} vs {b.brand} {b.model}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-[var(--muted)]">{m.angle}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
