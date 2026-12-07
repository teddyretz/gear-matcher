import type { Metadata } from 'next';
import { getActiveFoils } from '@/lib/foil/getFoils';
import CompareFoilsContent from './CompareFoilsContent';

export const metadata: Metadata = {
  title: 'Compare Hydrofoils Side by Side',
  description:
    'Compare up to 3 hydrofoil front wings side by side on area, aspect ratio, wingspan, stall speed, mast ecosystem, and discipline scores.',
};

export default async function ComparePage() {
  const foils = await getActiveFoils();

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">
          Side-by-Side Hydrodynamic Spec Matrix
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
          Compare Hydrofoils
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Pick up to 3 front wings to inspect area, aspect ratio, wingspan, stall speed, mast stiffness, and ecosystem compatibility.
        </p>
      </div>

      <CompareFoilsContent foils={foils} />
    </div>
  );
}
