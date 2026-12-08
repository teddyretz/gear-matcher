import type { Metadata } from 'next';
import { getActiveFoils, getAllBrands, getAllEcosystems } from '@/lib/foil/getFoils';
import BrowseFoilsContent from './BrowseFoilsContent';

export const metadata: Metadata = {
  title: 'Browse Hydrofoils',
  description:
    'Filter and sort verified hydrofoil front wings by discipline, area, aspect ratio, wingspan, carbon layup, brand, and mast/fuselage ecosystem.',
};

export default async function FoilsPage() {
  const [foils, brands, ecosystems] = await Promise.all([
    getActiveFoils(),
    getAllBrands(),
    getAllEcosystems(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">
          Full Hydrofoil Catalog
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--foreground)]">
          Browse all {foils.length} verified foils
        </h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Filter by discipline, brand, mast ecosystem, construction, or sort by front-wing area and aspect ratio.
        </p>
      </div>

      <BrowseFoilsContent foils={foils} brands={brands} ecosystems={ecosystems} />
    </div>
  );
}
