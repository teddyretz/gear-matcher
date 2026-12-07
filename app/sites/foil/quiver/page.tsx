import type { Metadata } from 'next';
import { getActiveFoils } from '@/lib/foil/getFoils';
import FoilQuiverClient from './FoilQuiverClient';

export const metadata: Metadata = {
  title: 'Foil Quiver & Mast Ecosystem Planner',
  description:
    'Build a 2- or 3-wing hydrofoil quiver and verify shared mast/fuselage ecosystem compatibility, front-wing area step ratios, and span stiffness.',
};

export default async function QuiverPage() {
  const foils = await getActiveFoils();

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">
          Multi-Wing Quiver Physics &amp; Ecosystem Check
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
          Foil Quiver &amp; Mast Planner
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
          Pick 2 or 3 front wings to check whether they share one mast and fuselage ecosystem, whether your size jumps hit the ideal 1.2x-1.6x spacing window, and whether your widest wing requires an HM carbon mast.
        </p>
      </div>

      <FoilQuiverClient foils={foils} />
    </div>
  );
}
