'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Card, Chip } from '@heroui/react';
import { HeroAlert } from '@/components/shared/HeroUIClient';
import {
  getMastsForEcosystem,
  getRearWingsForEcosystem,
  MAST_MATERIAL_LABEL,
  REAR_WING_FEEL_LABEL,
} from '@/lib/foil/ecosystems';
import { analyzeFoilQuiver } from '@/lib/foil/matcher';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import type { Foil } from '@/lib/foil/types';

const DEFAULT_QUIVER = ['armstrong-ha-880', 'armstrong-ha-1080'];

export default function FoilQuiverClient({ foils }: { foils: Foil[] }) {
  const { searchParams, setSearchParams, hydrated } = useUrlSearchParams();
  const [slugs, setSlugs] = useState<string[]>(DEFAULT_QUIVER);
  const [copied, setCopied] = useState(false);

  const foilBySlug = useMemo(() => new Map(foils.map((f) => [f.slug, f])), [foils]);

  useEffect(() => {
    if (!hydrated) return;
    const raw = searchParams.get('f');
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
    if (clean.length > 0) p.set('f', clean.join(','));
    setSearchParams(p);
  };

  const selected = useMemo(
    () =>
      slugs
        .map((s) => foilBySlug.get(s))
        .filter((f): f is Foil => Boolean(f))
        .sort((a, b) => a.area_cm2 - b.area_cm2),
    [slugs, foilBySlug],
  );

  const analysis = useMemo(() => analyzeFoilQuiver(selected), [selected]);

  const sharedEcosystemRig = useMemo(() => {
    if (!analysis.sameEcosystem || analysis.ecosystems.length !== 1) return null;
    const eco = analysis.ecosystems[0];
    const masts = getMastsForEcosystem(eco);
    const rearWings = getRearWingsForEcosystem(eco);
    const qualifiedNativeMasts = masts.native.filter(
      (m) => m.max_recommended_front_span_cm >= analysis.widestSpanCm,
    );
    const matchingRearWings = rearWings.filter(
      (rw) =>
        rw.aspect_ratio >= analysis.rearWingArRange[0] - 0.8 &&
        rw.aspect_ratio <= analysis.rearWingArRange[1] + 0.8,
    );
    return {
      ecosystem: eco,
      qualifiedNativeMasts:
        qualifiedNativeMasts.length > 0 ? qualifiedNativeMasts : masts.native.slice(-1),
      universalHmMasts: masts.universal.filter(
        (m) => m.max_recommended_front_span_cm >= analysis.widestSpanCm,
      ),
      matchingRearWings:
        matchingRearWings.length > 0 ? matchingRearWings : rearWings.slice(0, 3),
    };
  }, [analysis]);

  const groupedFoils = useMemo(() => {
    const map = new Map<string, Foil[]>();
    for (const f of foils) {
      if (slugs.includes(f.slug)) continue;
      const list = map.get(f.brand) ?? [];
      list.push(f);
      map.set(f.brand, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [foils, slugs]);

  const copyQuiverUrl = async () => {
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
    <div className="space-y-6">
      <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {selected.map((foil) => (
              <Chip key={foil.slug} variant="soft" color="accent" className="gap-1.5 font-medium">
                <span>
                  {foil.brand} {foil.model} ({foil.area_cm2} cm²)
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
          <Button size="sm" variant="tertiary" onPress={copyQuiverUrl} className="text-xs">
            {copied ? '✓ Quiver link copied' : 'Copy quiver link'}
          </Button>
        </div>

        {selected.length < 3 && (
          <select
            aria-label="Add front wing to quiver"
            value=""
            onChange={(e) => {
              if (e.target.value) updateSlugs([...slugs, e.target.value]);
            }}
            className="h-10 w-full rounded-xl border border-[var(--border)] px-3 text-xs sm:max-w-md"
          >
            <option value="">+ Add front wing ({selected.length}/3)...</option>
            {groupedFoils.map(([brand, list]) => (
              <optgroup key={brand} label={brand}>
                {list.map((f) => (
                  <option key={f.slug} value={f.slug}>
                    {f.brand} {f.model} ({f.area_cm2} cm² · {f.ecosystem})
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}
      </Card>

      {/* Verdict Alerts */}
      <div className="space-y-3">
        <HeroAlert
          status={!analysis.sameEcosystem ? 'warning' : selected.length >= 2 ? 'success' : 'default'}
          title={
            analysis.sameEcosystem
              ? `Single-Mast Quiver (${analysis.ecosystems[0] ?? 'None'})`
              : `Mixed Ecosystems (${analysis.ecosystems.join(' + ')})`
          }
          description={analysis.verdict}
        />

        {analysis.mastWarning && (
          <HeroAlert
            status="warning"
            title="High-Span Mast Stiffness Check: HM Carbon Required"
            description={analysis.mastWarning}
          />
        )}
      </div>

      {/* Quiver Metrics */}
      {selected.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--muted)]">Area Coverage</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-[var(--foreground)]">
              {analysis.minAreaCm2} to {analysis.maxAreaCm2} cm²
            </div>
          </Card>
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--muted)]">Speed Envelope</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-[var(--foreground)]">
              {analysis.minStallKt} to {analysis.maxTopSpeedKt} kt
            </div>
          </Card>
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--muted)]">Mast Compatibility</div>
            <div className="mt-1 text-base font-bold text-ocean">
              {analysis.sameEcosystem ? '100% Shared' : '2+ Masts Needed'}
            </div>
          </Card>
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between gap-1 text-xs text-[var(--muted)]">
              <span>Rec. Mast Material</span>
              {analysis.requiresHmCarbon && (
                <Chip size="sm" variant="soft" color="warning" className="text-[10px] font-semibold">
                  HM Req.
                </Chip>
              )}
            </div>
            <div className="mt-1 text-base font-bold text-[var(--foreground)]">
              {MAST_MATERIAL_LABEL[analysis.recommendedMastMaterial]}
            </div>
            <div className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
              Widest wing: {analysis.widestSpanCm} cm
            </div>
          </Card>
          <Card className="border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--muted)]">Rear-Wing AR Range</div>
            <div className="mt-1 text-lg font-bold tabular-nums text-[var(--foreground)]">
              AR {analysis.rearWingArRange[0].toFixed(1)}-{analysis.rearWingArRange[1].toFixed(1)}
            </div>
            <div className="mt-0.5 text-[11px] tabular-nums text-[var(--muted)]">
              {analysis.rearWingAreaRangeCm2[0]}-{analysis.rearWingAreaRangeCm2[1]} cm² tail range
            </div>
          </Card>
        </div>
      )}

      {/* Shared Ecosystem 3-Pillar Rig Recommendations */}
      {sharedEcosystemRig && selected.length > 0 && (
        <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--foreground)]">
                Shared {sharedEcosystemRig.ecosystem} Mast &amp; Stabilizer Plan
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Hardware rated for your {analysis.widestSpanCm} cm widest front wing and AR {analysis.rearWingArRange[0].toFixed(1)}-{analysis.rearWingArRange[1].toFixed(1)} tail envelope.
              </p>
            </div>
            <Chip
              size="sm"
              variant="soft"
              color={analysis.requiresHmCarbon ? 'warning' : 'success'}
              className="text-[11px] font-semibold"
            >
              {analysis.requiresHmCarbon
                ? `HM Carbon Required (${analysis.widestSpanCm} cm max span)`
                : `${MAST_MATERIAL_LABEL[analysis.recommendedMastMaterial]} Recommended`}
            </Chip>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wide text-ocean">
                Rear Wings in AR {analysis.rearWingArRange[0].toFixed(1)}-{analysis.rearWingArRange[1].toFixed(1)} Window
              </div>
              <div className="space-y-2">
                {sharedEcosystemRig.matchingRearWings.slice(0, 3).map((rw) => (
                  <div
                    key={rw.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--foreground)]">
                        {rw.brand} {rw.model}
                      </div>
                      <div className="tabular-nums text-[var(--muted)]">
                        {rw.area_cm2} cm² · AR {rw.aspect_ratio.toFixed(1)} · {REAR_WING_FEEL_LABEL[rw.feel]}
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-[var(--foreground)]">
                      ${rw.price_msrp.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wide text-ocean">
                Span-Verified Masts ({analysis.widestSpanCm} cm+ Rating)
              </div>
              <div className="space-y-2">
                {sharedEcosystemRig.qualifiedNativeMasts.map((mast) => (
                  <div
                    key={mast.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--foreground)]">
                        {mast.brand} {mast.model}
                      </div>
                      <div className="tabular-nums text-[var(--muted)]">
                        {MAST_MATERIAL_LABEL[mast.material]} · up to {mast.max_recommended_front_span_cm} cm span · {mast.lengths_cm.join('/')} cm
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-[var(--foreground)]">
                      ${mast.price_msrp.toLocaleString()}
                    </span>
                  </div>
                ))}
                {sharedEcosystemRig.universalHmMasts.slice(0, 1).map((mast) => (
                  <div
                    key={mast.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-[var(--foreground)]">
                        {mast.brand} {mast.model}{' '}
                        <span className="font-normal text-[var(--muted)]">(Universal HM)</span>
                      </div>
                      <div className="tabular-nums text-[var(--muted)]">
                        HM Carbon · up to {mast.max_recommended_front_span_cm} cm span · {mast.lengths_cm.join('/')} cm
                      </div>
                    </div>
                    <span className="font-bold tabular-nums text-[var(--foreground)]">
                      ${mast.price_msrp.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Area Step Ratios */}
      {analysis.areaStepRatios.length > 0 && (
        <Card className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">Front-Wing Step Spacing</h2>
          <div className="space-y-2.5">
            {analysis.areaStepRatios.map((step) => (
              <div
                key={`${step.fromModel}-${step.toModel}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3 text-xs"
              >
                <span className="font-medium text-[var(--foreground)]">
                  {step.fromModel} → {step.toModel}
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold tabular-nums text-[var(--foreground)]">{step.ratio}x</span>
                  <Chip
                    size="sm"
                    variant="soft"
                    color={step.verdict === 'ideal' ? 'success' : 'warning'}
                    className="capitalize"
                  >
                    {step.verdict}
                  </Chip>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Quiver Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {selected.map((foil) => (
          <Card key={foil.slug} className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-ocean">
                {foil.brand}
              </span>
              <span className="font-mono text-xs text-[var(--muted)]">{foil.ecosystem}</span>
            </div>
            <Link
              href={`/foil/${foil.slug}`}
              className="block text-base font-bold text-[var(--foreground)] hover:text-ocean"
            >
              {foil.model}
            </Link>
            <div className="font-mono text-xs tabular-nums text-[var(--muted)]">
              {foil.area_cm2} cm² · AR {foil.aspect_ratio} · {foil.wingspan_cm} cm span
            </div>
            <div className="text-xs tabular-nums text-[var(--muted)]">
              Stall ~{foil.stall_speed_kt} kt · Top ~{foil.top_speed_kt} kt
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
