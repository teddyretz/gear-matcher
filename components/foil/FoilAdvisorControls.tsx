'use client';

import { useState } from 'react';
import { Button, Chip, Label, Separator, Slider } from '@heroui/react';
import {
  DISCIPLINES,
  DISCIPLINE_BY_KEY,
  type ConditionLevel,
  type FoilConstruction,
  type FoilDiscipline,
  type FoilRidingStyle,
  type SkillLevel,
} from '@/lib/foil/types';

export interface FoilAdvisorValues {
  discipline: FoilDiscipline;
  riderWeightKg: number;
  skillLevel: SkillLevel;
  condition: ConditionLevel;
  ridingStyle: FoilRidingStyle;
  construction: FoilConstruction | 'all';
  ecosystem: string | 'any';
  budget: number;
}

interface FoilAdvisorControlsProps extends FoilAdvisorValues {
  ecosystems: string[];
  onChange: (updates: Partial<FoilAdvisorValues>) => void;
  progressiveDisclosure?: boolean;
}

const LEVELS: Array<{ value: SkillLevel; label: string }> = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const STYLES: Array<{ value: FoilRidingStyle; label: string }> = [
  { value: 'balanced', label: 'Balanced' },
  { value: 'carve', label: 'Surf / Carve' },
  { value: 'glide', label: 'Pump / Glide' },
  { value: 'speed', label: 'Speed' },
];

const CONSTRUCTIONS: Array<{ value: FoilConstruction | 'all'; label: string }> = [
  { value: 'all', label: 'Any' },
  { value: 'fiberglass-carbon', label: 'Composite' },
  { value: 'carbon', label: 'Carbon' },
  { value: 'high-modulus-carbon', label: 'HM Carbon' },
];

const KG_TO_LBS = 2.20462;

function SegmentedGroup<T extends string>({
  label,
  value,
  options,
  onSelect,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string; hint?: string }>;
  onSelect: (next: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-xs font-medium text-[var(--muted)]">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = value === option.value;
          return (
            <Button
              key={option.value}
              size="sm"
              variant={active ? 'primary' : 'tertiary'}
              aria-pressed={active}
              onPress={() => onSelect(option.value)}
              className="min-w-fit flex-1 whitespace-nowrap rounded-xl px-3 text-xs font-semibold"
            >
              {option.label}
            </Button>
          );
        })}
      </div>
    </fieldset>
  );
}

function UnitPill<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: readonly T[];
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <span
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] p-0.5 text-[10px] font-semibold"
    >
      {options.map((opt) => (
        <button
          key={opt}
          type="button"
          aria-pressed={value === opt}
          onClick={() => onChange(opt)}
          className={`rounded-md px-1.5 py-0.5 transition-colors ${
            value === opt
              ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
              : 'text-[var(--muted)] hover:text-[var(--foreground)]'
          }`}
        >
          {opt}
        </button>
      ))}
    </span>
  );
}

export default function FoilAdvisorControls({
  discipline,
  riderWeightKg,
  skillLevel,
  condition,
  ridingStyle,
  construction,
  ecosystem,
  budget,
  ecosystems,
  onChange,
  progressiveDisclosure = true,
}: FoilAdvisorControlsProps) {
  const [weightUnit, setWeightUnit] = useState<'kg' | 'lbs'>('kg');
  const [advancedOpen, setAdvancedOpen] = useState(!progressiveDisclosure);

  const discMeta = DISCIPLINE_BY_KEY[discipline];
  const conditionOptions: Array<{ value: ConditionLevel; label: string }> = [
    { value: 'light', label: discMeta.conditionOptions.light.label },
    { value: 'medium', label: discMeta.conditionOptions.medium.label },
    { value: 'strong', label: discMeta.conditionOptions.strong.label },
  ];

  const activeAdvancedCount = [
    construction !== 'all',
    ecosystem !== 'any',
    budget < 2500,
  ].filter(Boolean).length;

  const formatWeight = (kg: number) =>
    weightUnit === 'kg' ? `${kg} kg` : `${Math.round(kg * KG_TO_LBS)} lbs`;

  return (
    <div className="space-y-4">
      <SegmentedGroup
        label="Discipline"
        value={discipline}
        options={DISCIPLINES.map((d) => ({ value: d.key, label: d.shortLabel }))}
        onSelect={(next) => onChange({ discipline: next })}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Slider
            minValue={45}
            maxValue={125}
            step={1}
            value={riderWeightKg}
            onChange={(val) => onChange({ riderWeightKg: Array.isArray(val) ? val[0] : val })}
            className="w-full"
          >
            <div className="col-span-full mb-1 flex items-center justify-between gap-2">
              <Label className="text-xs font-medium text-[var(--muted)]">Rider weight</Label>
              <div className="flex items-center gap-2">
                <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-ocean">
                  {() => formatWeight(riderWeightKg)}
                </Slider.Output>
                <UnitPill
                  value={weightUnit}
                  options={['kg', 'lbs'] as const}
                  onChange={setWeightUnit}
                  ariaLabel="Weight unit"
                />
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

        <SegmentedGroup
          label="Skill level"
          value={skillLevel}
          options={LEVELS}
          onSelect={(next) => onChange({ skillLevel: next })}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <SegmentedGroup
          label={discMeta.conditionLabel}
          value={condition}
          options={conditionOptions}
          onSelect={(next) => onChange({ condition: next })}
        />

        <SegmentedGroup
          label="Riding priority"
          value={ridingStyle}
          options={STYLES}
          onSelect={(next) => onChange({ ridingStyle: next })}
        />
      </div>

      {progressiveDisclosure && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setAdvancedOpen((prev) => !prev)}
            aria-expanded={advancedOpen}
            className="inline-flex items-center gap-2 text-xs font-semibold text-ocean hover:underline"
          >
            <span>{advancedOpen ? 'Hide advanced tuning' : 'Advanced tuning (mast ecosystem, carbon, budget)'}</span>
            {activeAdvancedCount > 0 && (
              <Chip size="sm" variant="soft" color="accent" className="text-[10px]">
                {activeAdvancedCount} active
              </Chip>
            )}
          </button>
        </div>
      )}

      {advancedOpen && (
        <div className="space-y-4 pt-2">
          <Separator />
          <div className="grid gap-4 sm:grid-cols-3">
            <SegmentedGroup
              label="Construction"
              value={construction}
              options={CONSTRUCTIONS}
              onSelect={(next) => onChange({ construction: next })}
            />

            <div>
              <label
                htmlFor="ecosystem-select"
                className="mb-2 block text-xs font-medium text-[var(--muted)]"
              >
                Mast / fuselage ecosystem
              </label>
              <select
                id="ecosystem-select"
                value={ecosystem}
                onChange={(e) => onChange({ ecosystem: e.target.value })}
                className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--foreground)]"
              >
                <option value="any">Any ecosystem</option>
                {ecosystems.map((eco) => (
                  <option key={eco} value={eco}>
                    {eco}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Slider
                minValue={500}
                maxValue={2500}
                step={50}
                value={budget}
                onChange={(val) => onChange({ budget: Array.isArray(val) ? val[0] : val })}
                className="w-full"
              >
                <div className="col-span-full mb-1 flex items-center justify-between gap-2">
                  <Label className="text-xs font-medium text-[var(--muted)]">Max front-wing price</Label>
                  <Slider.Output className="font-mono text-xs font-semibold tabular-nums text-ocean">
                    {() => (budget >= 2500 ? 'No limit' : `$${budget.toLocaleString()}`)}
                  </Slider.Output>
                </div>
                <Slider.Track>
                  <Slider.Fill />
                  <Slider.Thumb />
                </Slider.Track>
              </Slider>
              <div className="mt-1 flex justify-between text-[11px] tabular-nums text-[var(--muted)]">
                <span>$500</span>
                <span>$2,500+</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
