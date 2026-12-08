'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Chip } from '@heroui/react';
import { HeroAlert } from '@/components/shared/HeroUIClient';
import {
  checkMastStiffnessWarning,
  closestMastLength,
  MAST_MATERIAL_LABEL,
  REAR_WING_FEEL_LABEL,
  recommendRigComponents,
} from '@/lib/foil/ecosystems';
import { primaryDisciplineForFoil, recommendFoilSpecs } from '@/lib/foil/matcher';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import type {
  Foil,
  FoilDiscipline,
  FoilRidingStyle,
  Mast,
  MastMaterial,
  RearWing,
  SkillLevel,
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

const VALID_STYLES = new Set<FoilRidingStyle>(['balanced', 'carve', 'glide', 'speed']);
const VALID_SKILLS = new Set<SkillLevel>(['beginner', 'intermediate', 'advanced']);

function materialBadgeColor(material: MastMaterial): 'default' | 'accent' | 'success' {
  if (material === 'hm-carbon') return 'success';
  if (material === 'standard-carbon') return 'accent';
  return 'default';
}

export default function CompleteRigPicker({ foil }: { foil: Foil }) {
  const { searchParams, hydrated } = useUrlSearchParams();

  const defaultDiscipline = primaryDisciplineForFoil(foil);
  const [discipline, setDiscipline] = useState<FoilDiscipline>(defaultDiscipline);
  const [riderWeightKg, setRiderWeightKg] = useState<number>(80);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('intermediate');
  const [ridingStyle, setRidingStyle] = useState<FoilRidingStyle>('balanced');
  const [showUniversalMasts, setShowUniversalMasts] = useState<boolean>(false);

  useEffect(() => {
    if (!hydrated) return;
    const d = searchParams.get('discipline') as FoilDiscipline | null;
    const w = Number(searchParams.get('weight'));
    const s = searchParams.get('skill') as SkillLevel | null;
    const st = searchParams.get('style') as FoilRidingStyle | null;
    if (d && VALID_DISCIPLINES.has(d)) setDiscipline(d);
    if (Number.isFinite(w) && w >= 45 && w <= 125) setRiderWeightKg(Math.round(w));
    if (s && VALID_SKILLS.has(s)) setSkillLevel(s);
    if (st && VALID_STYLES.has(st)) setRidingStyle(st);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const target = useMemo(
    () =>
      recommendFoilSpecs({
        discipline,
        riderWeightKg,
        skillLevel,
        condition: 'medium',
        ridingStyle,
      }),
    [discipline, riderWeightKg, skillLevel, ridingStyle],
  );

  const recommended = useMemo(
    () => recommendRigComponents(foil, target),
    [foil, target],
  );

  const [selectedRearWingId, setSelectedRearWingId] = useState<string | null>(
    recommended.rearWing?.id ?? null,
  );
  const [selectedMastId, setSelectedMastId] = useState<string | null>(
    recommended.mast?.id ?? null,
  );
  const [selectedLengthCm, setSelectedLengthCm] = useState<number>(
    recommended.mastLengthCm,
  );

  // Sync defaults whenever the foil or rider target recommendation changes
  useEffect(() => {
    if (recommended.rearWing) {
      setSelectedRearWingId(recommended.rearWing.id);
    }
    if (recommended.mast) {
      setSelectedMastId(recommended.mast.id);
      setSelectedLengthCm(recommended.mastLengthCm);
    }
  }, [recommended.rearWing, recommended.mast, recommended.mastLengthCm]);

  const availableMasts: Mast[] = useMemo(
    () =>
      showUniversalMasts
        ? [...recommended.nativeMasts, ...recommended.universalMasts]
        : recommended.nativeMasts,
    [showUniversalMasts, recommended.nativeMasts, recommended.universalMasts],
  );

  const selectedRearWing: RearWing | null = useMemo(
    () =>
      recommended.rearWingOptions.find((rw) => rw.id === selectedRearWingId) ??
      recommended.rearWing,
    [recommended.rearWingOptions, selectedRearWingId, recommended.rearWing],
  );

  const selectedMast: Mast | null = useMemo(() => {
    const allMasts = [...recommended.nativeMasts, ...recommended.universalMasts];
    return allMasts.find((m) => m.id === selectedMastId) ?? recommended.mast;
  }, [recommended.nativeMasts, recommended.universalMasts, selectedMastId, recommended.mast]);

  const handleSelectMast = (mast: Mast) => {
    setSelectedMastId(mast.id);
    const nextLength = mast.lengths_cm.includes(selectedLengthCm)
      ? selectedLengthCm
      : closestMastLength(mast, target.mastIdealCm);
    setSelectedLengthCm(nextLength);
  };

  const activeLengthCm = useMemo(() => {
    if (!selectedMast) return target.mastIdealCm;
    return selectedMast.lengths_cm.includes(selectedLengthCm)
      ? selectedLengthCm
      : closestMastLength(selectedMast, target.mastIdealCm);
  }, [selectedMast, selectedLengthCm, target.mastIdealCm]);

  const stiffnessStatus = useMemo(
    () =>
      selectedMast
        ? checkMastStiffnessWarning(foil, selectedMast)
        : { hasWarning: false, message: null },
    [foil, selectedMast],
  );

  const combinedMsrp =
    foil.price_front_wing +
    (selectedRearWing?.price_msrp ?? 0) +
    (selectedMast?.price_msrp ?? 0);

  return (
    <Card className="space-y-6 border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
      {/* Header + Quick Tuning Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border)] pb-4 lg:flex-row lg:items-end">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-ocean">
            3-Pillar Complete Rig Builder
          </p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[var(--foreground)]">
            Match Front Wing, Stabilizer &amp; Mast on {foil.ecosystem}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
            Pre-selected to the closest hydrodynamic match for your front wing. Click any rear wing, mast, or length to test stiffness clearance and estimate complete rig cost.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-1">
            {(['beginner', 'intermediate', 'advanced'] as SkillLevel[]).map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={skillLevel === lvl ? 'primary' : 'ghost'}
                onPress={() => setSkillLevel(lvl)}
                className="h-7 rounded-lg px-2.5 text-[11px] capitalize"
              >
                {lvl}
              </Button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-1">
            {(['balanced', 'carve', 'glide', 'speed'] as FoilRidingStyle[]).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={ridingStyle === st ? 'primary' : 'ghost'}
                onPress={() => setRidingStyle(st)}
                className="h-7 rounded-lg px-2.5 text-[11px] capitalize"
              >
                {st}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Pillar 1: Front Wing */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ocean text-xs font-bold tabular-nums text-white">
              1
            </span>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--foreground)]">
              Pillar 1: Front Wing
            </h3>
          </div>
          <Chip size="sm" variant="soft" color="accent" className="text-[11px] font-semibold">
            {foil.ecosystem}
          </Chip>
        </div>

        <div className="grid gap-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface-secondary)] p-4 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <div className="text-xs font-semibold text-ocean">{foil.brand}</div>
            <div className="text-base font-bold text-[var(--foreground)]">{foil.model}</div>
            <div className="mt-1 text-xs capitalize text-[var(--muted)]">
              {foil.construction.replace(/-/g, ' ')} · {foil.profile_thickness} section
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:col-span-2">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                Area
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--foreground)]">
                {foil.area_cm2} cm²
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                Aspect Ratio
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--foreground)]">
                AR {foil.aspect_ratio.toFixed(1)}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
              <div className="text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                Wingspan
              </div>
              <div className="mt-0.5 text-sm font-bold tabular-nums text-[var(--foreground)]">
                {foil.wingspan_cm} cm
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs text-[var(--muted)] sm:col-span-4">
            <span>
              Fuselage hint:{' '}
              <strong className="capitalize text-[var(--foreground)]">
                {target.fuselageLengthHint}
              </strong>{' '}
              · Shim starting point:{' '}
              <span className="text-[var(--foreground)]">{target.shimHint}</span>
            </span>
            <span className="font-bold tabular-nums text-[var(--foreground)]">
              ${foil.price_front_wing.toLocaleString()}
            </span>
          </div>
        </div>
      </section>

      {/* Pillar 2: Rear Wing (Stabilizer) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ocean text-xs font-bold tabular-nums text-white">
              2
            </span>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--foreground)]">
              Pillar 2: Rear Wing (Stabilizer)
            </h3>
          </div>
          <span className="text-xs tabular-nums text-[var(--muted)]">
            Target:{' '}
            <strong className="text-[var(--foreground)]">
              ~{recommended.rearWingTargetAreaCm2} cm²
            </strong>{' '}
            ·{' '}
            <strong className="text-[var(--foreground)]">
              AR {recommended.rearWingTargetArRange[0].toFixed(1)}-{recommended.rearWingTargetArRange[1].toFixed(1)}
            </strong>{' '}
            · {REAR_WING_FEEL_LABEL[target.stabilizerFeel]}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {recommended.rearWingOptions.map((rw) => {
            const isSelected = selectedRearWing?.id === rw.id;
            const isBestMatch = recommended.rearWing?.id === rw.id;
            return (
              <button
                key={rw.id}
                type="button"
                onClick={() => setSelectedRearWingId(rw.id)}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent)]/10 ring-1 ring-[var(--accent)]/40'
                    : 'border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[var(--foreground)]">{rw.model}</div>
                      <div className="text-[11px] text-[var(--muted)]">{rw.brand}</div>
                    </div>
                    {isBestMatch && (
                      <Chip size="sm" variant="soft" color="accent" className="shrink-0 text-[10px] font-semibold">
                        Best Match
                      </Chip>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums">
                    <span className="font-semibold text-[var(--foreground)]">{rw.area_cm2} cm²</span>
                    <span className="font-semibold text-ocean">AR {rw.aspect_ratio.toFixed(1)}</span>
                    <span className="text-[var(--muted)]">{rw.wingspan_cm} cm span</span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)]/70 pt-2">
                  <Chip size="sm" variant="soft" className="text-[10px] font-medium">
                    {REAR_WING_FEEL_LABEL[rw.feel]}
                  </Chip>
                  <span className="text-xs font-bold tabular-nums text-[var(--foreground)]">
                    ${rw.price_msrp.toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs leading-relaxed text-[var(--muted)]">
          {recommended.rearWingReason}
        </p>
      </section>

      {/* Pillar 3: Mast */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-ocean text-xs font-bold tabular-nums text-white">
              3
            </span>
            <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--foreground)]">
              Pillar 3: Mast (Length + Material)
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs tabular-nums text-[var(--muted)]">
              Target:{' '}
              <strong className="text-[var(--foreground)]">
                {target.mastMinCm}-{target.mastMaxCm} cm ({target.mastIdealCm} cm ideal)
              </strong>{' '}
              · {MAST_MATERIAL_LABEL[target.mastMaterialRecommended]}
            </span>

            {recommended.universalMasts.length > 0 && (
              <Button
                size="sm"
                variant={showUniversalMasts ? 'primary' : 'secondary'}
                onPress={() => setShowUniversalMasts((v) => !v)}
                className="h-7 rounded-lg px-2.5 text-[11px]"
              >
                {showUniversalMasts
                  ? `Showing +${recommended.universalMasts.length} Universal HM Masts`
                  : `+ Show Universal HM Masts (${recommended.universalMasts.length})`}
              </Button>
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {availableMasts.map((mast) => {
            const isSelected = selectedMast?.id === mast.id;
            const isRecommended = recommended.mast?.id === mast.id;
            const isUniversal = mast.ecosystem === 'universal-adapter';
            const underRated = mast.max_recommended_front_span_cm < foil.wingspan_cm;

            return (
              <button
                key={mast.id}
                type="button"
                onClick={() => handleSelectMast(mast)}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 text-left transition ${
                  isSelected
                    ? underRated
                      ? 'border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40'
                      : 'border-[var(--accent)] bg-[var(--accent)]/10 ring-1 ring-[var(--accent)]/40'
                    : 'border-[var(--border)] bg-[var(--surface-secondary)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[var(--foreground)]">{mast.model}</div>
                      <div className="text-[11px] text-[var(--muted)]">
                        {mast.brand}
                        {isUniversal ? ' (Universal Adapter)' : ''}
                      </div>
                    </div>
                    {isRecommended && (
                      <Chip size="sm" variant="soft" color="accent" className="shrink-0 text-[10px] font-semibold">
                        Recommended
                      </Chip>
                    )}
                    {isUniversal && !isRecommended && (
                      <Chip size="sm" variant="soft" color="success" className="shrink-0 text-[10px] font-semibold">
                        Aftermarket HM
                      </Chip>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Chip
                      size="sm"
                      variant="soft"
                      color={materialBadgeColor(mast.material)}
                      className="text-[10px] font-semibold"
                    >
                      {MAST_MATERIAL_LABEL[mast.material]}
                    </Chip>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={underRated ? 'warning' : 'success'}
                      className="text-[10px] font-semibold tabular-nums"
                    >
                      {underRated
                        ? `Max ${mast.max_recommended_front_span_cm} cm (Flex Risk)`
                        : `Rated to ${mast.max_recommended_front_span_cm} cm`}
                    </Chip>
                  </div>

                  <div className="text-[11px] tabular-nums text-[var(--muted)]">
                    Lengths: {mast.lengths_cm.join(' / ')} cm
                    {mast.chord_mm && mast.thickness_mm
                      ? ` · ${mast.chord_mm}×${mast.thickness_mm} mm`
                      : ''}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border)]/70 pt-2 text-xs">
                  <span className="text-[var(--muted)]">
                    {isUniversal ? 'Adapter required' : 'Native fit'}
                  </span>
                  <span className="font-bold tabular-nums text-[var(--foreground)]">
                    ${mast.price_msrp.toLocaleString()}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mast Length Selector */}
        {selectedMast && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-4 py-3">
            <div className="text-xs">
              <span className="font-semibold text-[var(--foreground)]">
                Select {selectedMast.brand} {selectedMast.model} length:
              </span>
              <span className="ml-2 text-[var(--muted)]">
                (ideal {target.mastIdealCm} cm for {discipline})
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedMast.lengths_cm.map((len) => (
                <Button
                  key={len}
                  size="sm"
                  variant={activeLengthCm === len ? 'primary' : 'tertiary'}
                  onPress={() => setSelectedLengthCm(len)}
                  className="h-7 min-w-[54px] rounded-lg px-2.5 text-xs font-semibold tabular-nums"
                >
                  {len} cm
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Live Stiffness Status */}
        {selectedMast && (
          <HeroAlert
            status={stiffnessStatus.hasWarning ? 'warning' : 'success'}
            title={
              stiffnessStatus.hasWarning
                ? `Mast Stiffness Warning: ${selectedMast.max_recommended_front_span_cm} cm limit vs ${foil.wingspan_cm} cm front wing`
                : `Stiffness Verified: ${MAST_MATERIAL_LABEL[selectedMast.material]} handles ${foil.wingspan_cm} cm wingspan`
            }
            description={
              stiffnessStatus.hasWarning
                ? stiffnessStatus.message
                : `${selectedMast.brand} ${selectedMast.model} at ${activeLengthCm} cm is rated up to ${selectedMast.max_recommended_front_span_cm} cm front wingspan, giving crisp roll and pump transfer.`
            }
          />
        )}
      </section>

      {/* Combined Complete Rig Summary & Estimated MSRP */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)] p-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ocean">
            Selected 3-Pillar Rig Build
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--foreground)]">
            <span className="font-semibold">
              {foil.brand} {foil.model} ({foil.area_cm2} cm², AR {foil.aspect_ratio.toFixed(1)})
            </span>
            <span className="text-[var(--muted)]">+</span>
            <span className="font-semibold">
              {selectedRearWing
                ? `${selectedRearWing.model} (${selectedRearWing.area_cm2} cm², AR ${selectedRearWing.aspect_ratio.toFixed(1)})`
                : 'Stabilizer TBD'}
            </span>
            <span className="text-[var(--muted)]">+</span>
            <span className="font-semibold">
              {selectedMast
                ? `${selectedMast.brand} ${selectedMast.model} ${activeLengthCm} cm (${MAST_MATERIAL_LABEL[selectedMast.material]})`
                : 'Mast TBD'}
            </span>
          </div>
          <p className="text-[11px] text-[var(--muted)]">
            Sum of Front Wing + Rear Wing + Mast individual MSRPs. Fuselage, hardware, and bundle discounts vary by retailer.
          </p>
        </div>

        <div className="shrink-0 text-left sm:text-right">
          <div className="text-[11px] font-medium uppercase tracking-wide text-[var(--muted)]">
            Est. 3-Pillar Rig MSRP
          </div>
          <div className="text-2xl font-extrabold tabular-nums text-[var(--foreground)]">
            ${combinedMsrp.toLocaleString()}
          </div>
        </div>
      </div>
    </Card>
  );
}
