import type { Metadata } from 'next';
import FoilMatcher from '@/components/foil/FoilMatcher';
import { getActiveFoils, getAllEcosystems } from '@/lib/foil/getFoils';

export const metadata: Metadata = {
  title: 'Ranked Foil Matches',
  description:
    'Complete ranked list of hydrofoils matching your weight, discipline, skill level, and riding conditions.',
};

export default async function ResultsPage() {
  const [foils, ecosystems] = await Promise.all([getActiveFoils(), getAllEcosystems()]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">
          Full Spec Ranking
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
          All Ranked Hydrofoil Matches
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Fine-tune your weight, conditions, mast ecosystem, or budget to re-rank every eligible wing in real time.
        </p>
      </div>

      <FoilMatcher foils={foils} ecosystems={ecosystems} maxPreview={60} />
    </div>
  );
}
