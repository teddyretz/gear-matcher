'use client';

import { Chip } from '@heroui/react';
import {
  FOIL_SCORECARD_CATEGORIES,
  type ResolvedFoilScorecard,
} from '@/lib/foil/foilScorecard';

function scoreTone(val: number): { bar: string; text: string } {
  if (val >= 8.8) return { bar: 'bg-ocean', text: 'text-ocean' };
  if (val >= 7.4) return { bar: 'bg-[var(--accent)]/80', text: 'text-[var(--foreground)]' };
  if (val >= 6.0) return { bar: 'bg-[var(--foreground)]/45', text: 'text-[var(--foreground)]/85' };
  return { bar: 'bg-sand', text: 'text-[var(--muted)]' };
}

export default function FoilScorecard({ scorecard }: { scorecard: ResolvedFoilScorecard }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-secondary)]/70 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--foreground)]">
            Hydrodynamic Performance Scorecard
          </h2>
          <Chip size="sm" variant="soft" className="rounded-full text-[11px] font-semibold">
            {scorecard.sourceLabel}
          </Chip>
        </div>
        <span className="text-xs text-[var(--muted)]">
          6-axis avg{' '}
          <strong className="font-semibold tabular-nums text-[var(--foreground)]">
            {scorecard.overall.toFixed(1)}/10
          </strong>
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-x-7">
        {FOIL_SCORECARD_CATEGORIES.map((cat) => {
          const val = scorecard.scores[cat.key];
          const tone = scoreTone(val);
          return (
            <div key={cat.key} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--foreground)]">{cat.label}</span>
                <span className={`shrink-0 font-bold tabular-nums ${tone.text}`}>
                  {val.toFixed(1)}
                  <span className="font-normal text-[var(--muted)]">/10</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[var(--surface)]">
                <div
                  className={`h-full rounded-full ${tone.bar}`}
                  style={{ width: `${Math.min(100, Math.max(0, val * 10))}%` }}
                />
              </div>
              <p className="text-[11px] text-[var(--muted)]">{cat.description}</p>
            </div>
          );
        })}
      </div>

      <p className="mt-4 border-t border-[var(--border)] pt-3 text-[11px] leading-relaxed text-[var(--muted)]">
        {scorecard.sourceDetail}
      </p>
    </div>
  );
}
