import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card } from '@/components/shared/HeroUIClient';
import FoilCard from '@/components/foil/FoilCard';
import { getActiveFoils, getAllBrands } from '@/lib/foil/getFoils';
import { brandCollectionJsonLd } from '@/lib/foil/seo';
import { brandSlug } from '@/lib/foil/types';

export async function generateStaticParams() {
  const brands = await getAllBrands();
  return brands.map((b) => ({ brand: brandSlug(b) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ brand: string }>;
}): Promise<Metadata> {
  const { brand: slug } = await params;
  const brands = await getAllBrands();
  const brand = brands.find((b) => brandSlug(b) === slug);
  if (!brand) return { title: 'Brand Not Found' };
  return {
    title: `${brand} Hydrofoils: Specs, Sizing & Ecosystem`,
    description: `Browse verified ${brand} hydrofoil front wings, mast and fuselage ecosystem details, wing areas, and aspect ratios.`,
  };
}

export default async function BrandHubPage({
  params,
}: {
  params: Promise<{ brand: string }>;
}) {
  const { brand: slug } = await params;
  const [brands, allFoils] = await Promise.all([getAllBrands(), getActiveFoils()]);
  const brand = brands.find((b) => brandSlug(b) === slug);
  if (!brand) notFound();

  const foils = allFoils
    .filter((f) => f.brand === brand)
    .sort((a, b) => a.area_cm2 - b.area_cm2);

  const ecosystems = Array.from(new Set(foils.map((f) => f.ecosystem)));
  const minArea = Math.min(...foils.map((f) => f.area_cm2));
  const maxArea = Math.max(...foils.map((f) => f.area_cm2));

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(brandCollectionJsonLd(brand, foils)) }}
      />

      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <Link href="/foils" className="hover:text-[var(--foreground)]">
            All Foils
          </Link>
          <span>/</span>
          <span className="font-semibold text-ocean">{brand}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-4xl">
          {brand} Hydrofoils
        </h1>
        <p className="text-sm text-[var(--muted)]">
          {foils.length} verified front wings spanning {minArea}-{maxArea} cm² on{' '}
          <strong className="text-[var(--foreground)]">{ecosystems.join(', ')}</strong>.
        </p>
      </div>

      <Card className="grid gap-3 border border-[var(--border)] bg-[var(--surface)] p-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-[var(--muted)]">Ecosystem</div>
          <div className="mt-0.5 text-sm font-semibold text-[var(--foreground)]">
            {ecosystems.join(' / ')}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--muted)]">Front-Wing Area Spread</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--foreground)]">
            {minArea} to {maxArea} cm²
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--muted)]">Aspect Ratio Range</div>
          <div className="mt-0.5 font-mono text-sm font-semibold text-[var(--foreground)]">
            AR {Math.min(...foils.map((f) => f.aspect_ratio)).toFixed(1)} to{' '}
            {Math.max(...foils.map((f) => f.aspect_ratio)).toFixed(1)}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {foils.map((foil) => (
          <FoilCard key={foil.slug} foil={foil} />
        ))}
      </div>
    </div>
  );
}
