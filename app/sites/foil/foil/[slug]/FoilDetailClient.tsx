'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Card, Chip, Label, Slider } from '@heroui/react';
import { useCompare } from '@/components/foil/CompareContext';
import { primaryDisciplineForFoil, recommendSeriesSize } from '@/lib/foil/matcher';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import {
  DISCIPLINES,
  DISCIPLINE_BY_KEY,
  type ConditionLevel,
  type Foil,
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

export default function FoilDetailClient({ foil }: { foil: Foil }) {
  const { isInCompare, addToCompare, removeFromCompare, compareFoils } = useCompare();
  const { searchParams, hydrated } = useUrlSearchParams();

  const defaultDiscipline = primaryDisciplineForFoil(foil);
  const [discipline, setDiscipline] = useState<FoilDiscipline>(defaultDiscipline);
  const [riderWeightKg, setRiderWeightKg] = useState<number>(80);
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('intermediate');
  const [condition, setCondition] = useState<ConditionLevel>('medium');
  const [ridingStyle, setRidingStyle] = useState<FoilRidingStyle>('balanced');
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');

  useEffect(() => {
    if (!hydrated) return;
    const d = searchParams.get('discipline') as FoilDiscipline | null;
    const w = Number(searchParams.get('weight'));
    if (d && VALID_DISCIPLINES.has(d)) setDiscipline(d);
    if (Number.isFinite(w) && w >= 45 && w <= 125) setRiderWeightKg(Math.round(w));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const sizing = useMemo(
    () =>
      recommendSeriesSize(foil, {
        discipline,
        riderWeightKg,
        skillLevel,
        condition,
        ridingStyle,
      }),
    [foil, discipline, riderWeightKg, skillLevel, condition, ridingStyle],
  );

  const inCompare = isInCompare(foil.slug);
  const compareFull = !inCompare && compareFoils.length >= 3;
  const discMeta = DISCIPLINE_BY_KEY[discipline];
  const formatWeight = (kg: number) =>
    weightUnit === 'kg' ? `${kg} kg` : `${Math.round(kg * 2.20462)} lbs`;

  const topDisciplines = DISCIPLINES.filter((d) => foil.discipline_scores[d.key] >= 50);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={inCompare ? 'primary' : 'secondary'}
          isDisabled={compareFull}
          onPress={() => (inCompare ? removeFromCompare(foil.slug) : addToCompare(foil.slug))}
        >
          {inCompare ? '✓ In comparison' : '+ Add to compare'}
        </Button>
      </div>

      {/* Interactive Series Size Calculator */}
      <Card className="space-y-4 border border-[var(--accent)]/35 bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--foreground)]">
              Which {foil.brand} {foil.series} size fits you?
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Adjust your weight, discipline, and conditions to find the closest size in the {foil.series} range.
            </p>
          </div>
          <Chip color="accent" variant="soft" className="font-mono text-xs font-bold">
            Recommended: {sizing.recommendedCm2} cm²
          </Chip>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Slider
              minValue={45}
              maxValue={125}
              step={1}
              value={riderWeightKg}
              onChange={(val) => setRiderWeightKg(Array.isArray(val) ? val[0] : val)}
              className="w-full"
            >
              <div className="col-span-full mb-1 flex items-center justify-between gap-2">
                <Label className="text-xs font-medium text-[var(--muted)]">Rider weight</Label>
                <div className="flex items-center gap-2">
                  <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-ocean">
                    {() => formatWeight(riderWeightKg)}
                  </Slider.Output>
                  <button
                    type="button"
                    onClick={() => setWeightUnit((u) => (u === 'kg' ? 'lbs' : 'kg'))}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    {weightUnit === 'kg' ? 'lbs' : 'kg'}
                  </button>
                </div>
              </div>
              <Slider.Track>
                <Slider.Fill />
                <Slider.Thumb />
              </Slider.Track>
            </Slider>
            <div className="mt-1 flex justify-between text-[11px] tabular-nums text-[var(--muted)]">
              <span>{formatWeight(45)}</span>
              <span>{formatWeight(125)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="detail-discipline" className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Discipline
              </label>
              <select
                id="detail-discipline"
                value={discipline}
                onChange={(e) => setDiscipline(e.target.value as FoilDiscipline)}
                className="h-9 w-full rounded-xl border border-[var(--border)] px-2.5 text-xs"
              >
                {(topDisciplines.length > 0 ? topDisciplines : DISCIPLINES).map((d) => (
                  <option key={d.key} value={d.key}>
                    {d.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="detail-skill" className="mb-1 block text-xs font-medium text-[var(--muted)]">
                Skill level
              </label>
              <select
                id="detail-skill"
                value={skillLevel}
                onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                className="h-9 w-full rounded-xl border border-[var(--border)] px-2.5 text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex flex-wrap gap-1.5">
            {(['light', 'medium', 'strong'] as ConditionLevel[]).map((lvl) => (
              <Button
                key={lvl}
                size="sm"
                variant={condition === lvl ? 'primary' : 'tertiary'}
                onPress={() => setCondition(lvl)}
                className="flex-1 rounded-xl text-[11px]"
              >
                {discMeta.conditionOptions[lvl].label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['balanced', 'carve', 'glide', 'speed'] as FoilRidingStyle[]).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={ridingStyle === st ? 'primary' : 'tertiary'}
                onPress={() => setRidingStyle(st)}
                className="flex-1 rounded-xl text-[11px] capitalize"
              >
                {st}
              </Button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[var(--foreground)]">Available {foil.series} sizes:</span>
            {foil.available_sizes_cm2.map((sz) => {
              const isRec = sz === sizing.recommendedCm2;
              const isCurrent = sz === foil.area_cm2;
              return (
                <span
                  key={sz}
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    isRec
                      ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                      : isCurrent
                        ? 'border border-[var(--accent)] text-ocean'
                        : 'bg-[var(--surface)] text-[var(--muted)]'
                  }`}
                >
                  {sz} cm²
                </span>
              );
            })}
          </div>
          <p className="mt-2 leading-relaxed text-[var(--muted)]">{sizing.note}</p>
          <p className="mt-1 text-[var(--muted)]">
            Suggested mast: <strong className="text-[var(--foreground)]">{sizing.target.mastIdealCm} cm</strong> · Stabilizer:{' '}
            <strong className="text-[var(--foreground)]">
              {sizing.target.stabilizerRangeCm2[0]}-{sizing.target.stabilizerRangeCm2[1]} cm²
            </strong>
          </p>
        </div>
      </Card>
    </div>
  );
}
