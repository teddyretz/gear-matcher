import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import FoilCard from '@/components/foil/FoilCard';
import { getActiveFoils } from '@/lib/foil/getFoils';
import { DISCIPLINES, DISCIPLINE_BY_KEY, type FoilDiscipline } from '@/lib/foil/types';

export function generateStaticParams() {
  return DISCIPLINES.map((d) => ({ discipline: d.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ discipline: string }>;
}): Promise<Metadata> {
  const { discipline } = await params;
  const meta = DISCIPLINES.find((d) => d.slug === discipline);
  if (!meta) return { title: 'Discipline Not Found' };
  return {
    title: `Best ${meta.label} Wings & Sizing Guide`,
    description: `Compare verified ${meta.label.toLowerCase()} front wings by area, aspect ratio, wingspan, stall speed, and mast ecosystem. ${meta.tagline}`,
  };
}

export default async function DisciplineHubPage({
  params,
}: {
  params: Promise<{ discipline: string }>;
}) {
  const { discipline } = await params;
  const meta = DISCIPLINES.find((d) => d.slug === discipline);
  if (!meta) notFound();

  const key = meta.key as FoilDiscipline;
  const allFoils = await getActiveFoils();
  const foils = allFoils
    .filter((f) => f.discipline_scores[key] >= 65)
    .sort((a, b) => b.discipline_scores[key] - a.discipline_scores[key] || a.area_cm2 - b.area_cm2);

  const areaRange =
    foils.length > 0
      ? `${Math.min(...foils.map((f) => f.area_cm2))}-${Math.max(...foils.map((f) => f.area_cm2))} cm²`
      : 'N/A';

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl space-y-2">
          <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
            <Link href="/foils" className="hover:text-[var(--foreground)]">
              All Foils
            </Link>
            <span>/</span>
            <span className="font-semibold text-ocean">{meta.label}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-4xl">
            {meta.label} Foils
          </h1>
          <p className="text-sm leading-relaxed text-[var(--muted)]">{meta.tagline}</p>
          <p className="font-mono text-xs text-[var(--muted)]">
            {foils.length} strong matches · Typical front-wing spread: {areaRange}
          </p>
        </div>

        <Link
          href={`/?discipline=${meta.key}`}
          className="inline-flex h-10 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-foreground)] transition hover:opacity-90"
        >
          Dial in your {meta.shortLabel} setup →
        </Link>
      </div>

      {/* Discipline quick switch */}
      <div className="flex flex-wrap gap-2">
        {DISCIPLINES.map((d) => {
          const active = d.key === key;
          return (
            <Link
              key={d.key}
              href={`/foils/${d.slug}`}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--foreground)]'
              }`}
            >
              {DISCIPLINE_BY_KEY[d.key].shortLabel}
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {foils.map((foil) => (
          <FoilCard key={foil.slug} foil={foil} activeDiscipline={key} />
        ))}
      </div>
    </div>
  );
}
