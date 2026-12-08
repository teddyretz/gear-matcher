import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card, HeroAlert } from '@/components/shared/HeroUIClient';
import FoilVisual from '@/components/foil/FoilVisual';
import { FOIL_SCORECARD_CATEGORIES, getFoilScorecard } from '@/lib/foil/foilScorecard';
import { getFoilBySlug } from '@/lib/foil/getFoils';
import { FOIL_MATCHUPS } from '@/lib/foil/matchups';
import { DISCIPLINES } from '@/lib/foil/types';

export function generateStaticParams() {
  return FOIL_MATCHUPS.map((m) => ({ matchup: m.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ matchup: string }>;
}): Promise<Metadata> {
  const { matchup: slug } = await params;
  const entry = FOIL_MATCHUPS.find((m) => m.slug === slug);
  if (!entry) return { title: 'Matchup Not Found' };
  const [a, b] = await Promise.all([getFoilBySlug(entry.foilA), getFoilBySlug(entry.foilB)]);
  if (!a || !b) return { title: 'Matchup Not Found' };
  return {
    title: `${a.brand} ${a.model} vs ${b.brand} ${b.model} Comparison`,
    description: `${entry.angle} Compare ${a.area_cm2} cm² (AR ${a.aspect_ratio}) vs ${b.area_cm2} cm² (AR ${b.aspect_ratio}) specs side by side.`,
  };
}

export default async function MatchupPage({
  params,
}: {
  params: Promise<{ matchup: string }>;
}) {
  const { matchup: slug } = await params;
  const entry = FOIL_MATCHUPS.find((m) => m.slug === slug);
  if (!entry) notFound();

  const [a, b] = await Promise.all([getFoilBySlug(entry.foilA), getFoilBySlug(entry.foilB)]);
  if (!a || !b) notFound();

  const sameEcosystem = a.ecosystem === b.ecosystem;
  const scA = getFoilScorecard(a);
  const scB = getFoilScorecard(b);

  const rows: Array<[string, string, string]> = [
    ['Front Wing Area', `${a.area_cm2} cm²`, `${b.area_cm2} cm²`],
    ['Aspect Ratio', `AR ${a.aspect_ratio.toFixed(1)}`, `AR ${b.aspect_ratio.toFixed(1)}`],
    ['Wingspan', `${a.wingspan_cm} cm`, `${b.wingspan_cm} cm`],
    ['Max Chord', `${a.chord_cm} cm`, `${b.chord_cm} cm`],
    ['Profile Thickness', a.profile_thickness, b.profile_thickness],
    ['Construction', a.construction.replace(/-/g, ' '), b.construction.replace(/-/g, ' ')],
    ['Mast Ecosystem', a.ecosystem, b.ecosystem],
    [
      'Ideal Mast Length',
      `${a.recommended_mast_cm.ideal} cm (${a.recommended_mast_cm.min}-${a.recommended_mast_cm.max} cm)`,
      `${b.recommended_mast_cm.ideal} cm (${b.recommended_mast_cm.min}-${b.recommended_mast_cm.max} cm)`,
    ],
    ['Ideal Stabilizer', `~${a.stabilizer_area_cm2} cm²`, `~${b.stabilizer_area_cm2} cm²`],
    ['Stall / Top Speed', `${a.stall_speed_kt}-${a.top_speed_kt} kt`, `${b.stall_speed_kt}-${b.top_speed_kt} kt`],
    ['Front Wing Price', `$${a.price_front_wing.toLocaleString()}`, `$${b.price_front_wing.toLocaleString()}`],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
          <Link href="/compare" className="hover:text-[var(--foreground)]">
            Compare
          </Link>
          <span>/</span>
          <span className="font-semibold text-ocean">{entry.category}</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-4xl">
          {a.brand} {a.model} vs {b.brand} {b.model}
        </h1>
        <p className="text-sm leading-relaxed text-[var(--muted)]">{entry.angle}</p>
      </div>

      {/* Proportional Side-by-Side Wing Planforms */}
      <div className="grid gap-4 sm:grid-cols-2">
        {[a, b].map((foil) => (
          <Card key={foil.slug} className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-4">
            <div className="flex items-baseline justify-between gap-2">
              <Link href={`/foil/${foil.slug}`} className="text-sm font-bold text-[var(--foreground)] hover:text-ocean">
                {foil.brand} {foil.model}
              </Link>
              <span className="font-mono text-xs text-[var(--muted)]">
                {foil.area_cm2} cm² · AR {foil.aspect_ratio.toFixed(1)}
              </span>
            </div>
            <FoilVisual foil={foil} variant="detail" />
          </Card>
        ))}
      </div>

      <HeroAlert
        status={sameEcosystem ? 'success' : 'warning'}
        title={
          sameEcosystem
            ? `Same Mast & Fuselage Ecosystem (${a.ecosystem})`
            : `Different Ecosystems (${a.ecosystem} vs ${b.ecosystem})`
        }
        description={
          sameEcosystem
            ? 'Both front wings share the exact same fuselage interface and can run on one mast.'
            : 'These two wings use incompatible fuselage sockets, so choose based on which mast ecosystem you want to build your quiver around.'
        }
      />

      {/* 6-Axis Hydrodynamic Scorecard Comparison */}
      <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
        <div>
          <h2 className="text-base font-bold text-[var(--foreground)]">
            Hydrodynamic Performance Scorecard (1-10)
          </h2>
          <p className="text-xs text-[var(--muted)]">
            {a.brand} {a.model} (teal) vs {b.brand} {b.model} (coral), estimated deterministically from physical specs.
          </p>
        </div>
        <div className="space-y-3">
          {FOIL_SCORECARD_CATEGORIES.map((cat) => {
            const va = scA.scores[cat.key];
            const vb = scB.scores[cat.key];
            return (
              <div key={cat.key} className="grid items-center gap-2 sm:grid-cols-12">
                <div className="text-xs font-semibold text-[var(--foreground)] sm:col-span-3">
                  {cat.label}
                </div>
                <div className="flex items-center gap-2 sm:col-span-4">
                  <span className="w-10 font-mono text-xs font-semibold text-ocean">{va.toFixed(1)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${va * 10}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:col-span-5">
                  <span className="w-10 font-mono text-xs font-semibold text-sand">{vb.toFixed(1)}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                    <div className="h-full rounded-full bg-sand" style={{ width: `${vb * 10}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="overflow-x-auto border border-[var(--border)] bg-[var(--surface)] p-0 md:overflow-clip">
        <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="w-48 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] md:sticky md:top-16 md:z-20">
                Metric
              </th>
              <th className="border-b border-l border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:sticky md:top-16 md:z-20">
                <Link href={`/foil/${a.slug}`} className="text-base font-bold text-[var(--foreground)] hover:text-ocean">
                  {a.brand} {a.model}
                </Link>
              </th>
              <th className="border-b border-l border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:sticky md:top-16 md:z-20">
                <Link href={`/foil/${b.slug}`} className="text-base font-bold text-[var(--foreground)] hover:text-ocean">
                  {b.brand} {b.model}
                </Link>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, valA, valB]) => (
              <tr key={label}>
                <td className="border-b border-[var(--border)] px-4 py-3 text-xs font-medium text-[var(--muted)]">
                  {label}
                </td>
                <td className="border-b border-l border-[var(--border)] px-4 py-3 font-mono text-xs capitalize text-[var(--foreground)]">
                  {valA}
                </td>
                <td className="border-b border-l border-[var(--border)] px-4 py-3 font-mono text-xs capitalize text-[var(--foreground)]">
                  {valB}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Discipline Comparison */}
      <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-bold text-[var(--foreground)]">Discipline Score Comparison</h2>
        <div className="space-y-3">
          {DISCIPLINES.map((d) => {
            const sa = a.discipline_scores[d.key];
            const sb = b.discipline_scores[d.key];
            return (
              <div key={d.key} className="grid items-center gap-2 sm:grid-cols-12">
                <div className="text-xs font-medium text-[var(--foreground)] sm:col-span-3">
                  {d.label}
                </div>
                <div className="flex items-center gap-2 sm:col-span-4">
                  <span className="w-10 font-mono text-xs text-ocean">{sa}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                    <div className="h-full rounded-full bg-[var(--accent)]" style={{ width: `${sa}%` }} />
                  </div>
                </div>
                <div className="flex items-center gap-2 sm:col-span-5">
                  <span className="w-10 font-mono text-xs text-sand">{sb}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                    <div className="h-full rounded-full bg-sand" style={{ width: `${sb}%` }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/compare?foils=${a.slug},${b.slug}`}
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-xs font-semibold text-[var(--accent-foreground)] transition hover:opacity-90"
        >
          Add a 3rd foil to this comparison →
        </Link>
        <Link
          href={`/quiver?f=${a.slug},${b.slug}`}
          className="text-xs font-semibold text-ocean hover:underline"
        >
          Check these wings in the Quiver Planner →
        </Link>
      </div>
    </div>
  );
}
