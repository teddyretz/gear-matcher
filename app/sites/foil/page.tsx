import Link from 'next/link';
import HomepageParallaxHero from '@/components/foil/HomepageParallaxHero';
import { getActiveFoils, getAllBrands, getAllEcosystems } from '@/lib/foil/getFoils';
import { FOIL_MATCHUPS } from '@/lib/foil/matchups';
import { DISCIPLINES } from '@/lib/foil/types';

export default async function HomePage() {
  const [foils, brands, ecosystems] = await Promise.all([
    getActiveFoils(),
    getAllBrands(),
    getAllEcosystems(),
  ]);

  const searchItems = foils.map((f) => ({
    slug: f.slug,
    brand: f.brand,
    model: f.model,
    year: f.year,
    areaCm2: f.area_cm2,
    aspectRatio: f.aspect_ratio,
    ecosystem: f.ecosystem,
  }));

  const foilBySlug = new Map(foils.map((f) => [f.slug, f]));

  return (
    <div>
      {/* Full-Bleed Sticky Wing-Foiling Video Hero with Above-the-Fold Matcher */}
      <HomepageParallaxHero
        foils={foils}
        ecosystems={ecosystems}
        searchItems={searchItems}
        brandCount={brands.length}
        disciplineCount={DISCIPLINES.length}
      />

      <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 sm:py-14">
        {/* Explore by Discipline */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">
                Explore by discipline
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Jump directly into curated foil rankings for your primary riding style.
              </p>
            </div>
            <Link href="/foils" className="text-xs font-semibold text-ocean hover:underline">
              Browse all {foils.length} foils →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {DISCIPLINES.map((d) => {
              const count = foils.filter((f) => f.discipline_scores[d.key] >= 70).length;
              return (
                <Link
                  key={d.key}
                  href={`/foils/${d.slug}`}
                  className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/60"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--foreground)] group-hover:text-ocean">
                      {d.label}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--muted)]">{count} foils</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--muted)]">
                    {d.tagline}
                  </p>
                </Link>
              );
            })}
            <Link
              href="/quiver"
              className="group rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-ocean">Quiver &amp; Mast Planner</span>
                <span className="font-mono text-[11px] text-ocean">2-3 wings</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Check mast ecosystem compatibility, area step ratios, and span stiffness across your front wings.
              </p>
            </Link>
          </div>
        </section>

        {/* Popular Head-to-Head Comparisons */}
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[var(--foreground)]">
                Popular foil comparisons
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Side-by-side hydrodynamic geometry, mast ecosystem checks, and discipline breakdowns.
              </p>
            </div>
            <Link href="/compare" className="text-xs font-semibold text-ocean hover:underline">
              Build custom comparison →
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FOIL_MATCHUPS.slice(0, 6).map((m) => {
              const a = foilBySlug.get(m.foilA);
              const b = foilBySlug.get(m.foilB);
              if (!a || !b) return null;
              return (
                <Link
                  key={m.slug}
                  href={`/compare/${m.slug}`}
                  className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]/60"
                >
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ocean">
                    {m.category}
                  </span>
                  <div className="mt-1 text-sm font-bold text-[var(--foreground)] group-hover:text-ocean">
                    {a.brand} {a.model} vs {b.brand} {b.model}
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">{m.angle}</p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
