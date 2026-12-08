import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Card, Chip, HeroAlert } from '@/components/shared/HeroUIClient';
import CompleteRigPicker from '@/components/foil/CompleteRigPicker';
import FoilCard from '@/components/foil/FoilCard';
import FoilScorecard from '@/components/foil/FoilScorecard';
import FoilVisual from '@/components/foil/FoilVisual';
import FoilDetailClient from './FoilDetailClient';
import { getFoilScorecard } from '@/lib/foil/foilScorecard';
import { getActiveFoils, getAllFoils, getFoilBySlug } from '@/lib/foil/getFoils';
import { foilFaqJsonLd, foilJsonLd, SITE_URL } from '@/lib/foil/seo';
import { brandSlug, DISCIPLINES } from '@/lib/foil/types';

export async function generateStaticParams() {
  const foils = await getAllFoils();
  return foils.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const foil = await getFoilBySlug(slug);
  if (!foil) return { title: 'Foil Not Found' };
  const imageUrl = foil.media?.photo_url ? `${SITE_URL}${foil.media.photo_url}` : undefined;
  return {
    title: `${foil.brand} ${foil.model} (${foil.year}) Specs & Sizing`,
    description: `${foil.brand} ${foil.model}: ${foil.area_cm2} cm² front wing, AR ${foil.aspect_ratio}, ${foil.wingspan_cm} cm span on ${foil.ecosystem}. ${foil.summary}`,
    openGraph: imageUrl
      ? {
          images: [{ url: imageUrl, alt: foil.media!.photo_alt }],
        }
      : undefined,
  };
}

const STIFFNESS_COPY: Record<string, { label: string; status: 'default' | 'accent' | 'warning' }> = {
  'standard-alloy-ok': {
    label: 'Alloy or Standard Carbon mast OK',
    status: 'default',
  },
  'carbon-recommended': {
    label: 'Carbon mast recommended for direct pitch/roll response',
    status: 'accent',
  },
  'hm-carbon-required': {
    label: 'High-Modulus (HM) Carbon mast strongly recommended for this wingspan',
    status: 'warning',
  },
};

export default async function FoilDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const foil = await getFoilBySlug(slug);
  if (!foil) notFound();

  const allFoils = await getActiveFoils();
  const scorecard = getFoilScorecard(foil);
  const alternatives = allFoils
    .filter((f) => f.slug !== foil.slug)
    .map((f) => ({
      foil: f,
      diff:
        Math.abs(f.area_cm2 - foil.area_cm2) / 300 +
        Math.abs(f.aspect_ratio - foil.aspect_ratio) * 0.7,
    }))
    .sort((a, b) => a.diff - b.diff)
    .slice(0, 3)
    .map((x) => x.foil);

  const stiffness = STIFFNESS_COPY[foil.mast_stiffness_requirement];

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(foilJsonLd(foil)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(foilFaqJsonLd(foil)) }}
      />

      {/* Breadcrumbs & Title */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
          <Link href="/foils" className="hover:text-[var(--foreground)]">
            All Foils
          </Link>
          <span>/</span>
          <Link href={`/brand/${brandSlug(foil.brand)}`} className="hover:text-[var(--foreground)]">
            {foil.brand}
          </Link>
          <span>/</span>
          <span className="font-semibold text-ocean">{foil.model}</span>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Chip size="sm" variant="soft" color="accent" className="font-mono text-[11px]">
                {foil.ecosystem}
              </Chip>
              <Chip size="sm" variant="soft" className="font-mono text-[11px]">
                {foil.year} · {foil.series}
              </Chip>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-4xl">
              {foil.brand} {foil.model}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--muted)]">
              {foil.summary}
            </p>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <div className="font-mono text-2xl font-bold text-[var(--foreground)]">
              ${foil.price_front_wing.toLocaleString()}
            </div>
            <div className="text-xs text-[var(--muted)]">
              Front wing · ~${foil.price_complete.toLocaleString()} complete kit
            </div>
          </div>
        </div>
      </div>

      {/* Product Photo + Proportional Planform Toggle */}
      <Card className="border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <FoilVisual foil={foil} variant="detail" />
      </Card>

      <FoilScorecard scorecard={scorecard} />

      {/* Interactive Size Calculator & Compare Action */}
      <FoilDetailClient foil={foil} />

      {/* 3-Pillar Complete Rig Builder (Front Wing, Rear Wing, Mast) */}
      <CompleteRigPicker foil={foil} />

      {/* Core Hydrodynamic Specs */}
      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-[var(--foreground)]">Hydrodynamic Specifications</h2>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              ['Front Wing Area', `${foil.area_cm2} cm²`],
              ['Wingspan', `${foil.wingspan_cm} cm`],
              ['Aspect Ratio', `AR ${foil.aspect_ratio.toFixed(1)}`],
              ['Max Chord', `${foil.chord_cm} cm`],
              ['Profile Thickness', foil.profile_thickness],
              ['Construction', foil.construction.replace(/-/g, ' ')],
              ['Stall Speed', `~${foil.stall_speed_kt} kt`],
              ['Top Speed', `~${foil.top_speed_kt} kt`],
              ['Ideal Stabilizer', `~${foil.stabilizer_area_cm2} cm²`],
              [
                'Mast Length',
                `${foil.recommended_mast_cm.min}-${foil.recommended_mast_cm.max} cm (${foil.recommended_mast_cm.ideal} cm ideal)`,
              ],
              ['Pitch Stability', foil.pitch_stability],
              [
                'Rider Weight Range',
                `${foil.rider_weight_range_kg.min}-${foil.rider_weight_range_kg.max} kg`,
              ],
            ].map(([label, val]) => (
              <div
                key={label}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] p-3"
              >
                <dt className="text-[11px] text-[var(--muted)]">{label}</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold capitalize text-[var(--foreground)]">
                  {val}
                </dd>
              </div>
            ))}
          </dl>

          <HeroAlert
            status={stiffness.status}
            title={`Ecosystem: ${foil.ecosystem}`}
            description={`${stiffness.label}. Board mount: ${foil.mast_mount_type.replace(/-/g, ' ')}.`}
          />
        </Card>

        {/* Handling & Discipline Scores */}
        <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">Discipline Suitability</h2>
          <div className="space-y-2.5">
            {DISCIPLINES.map((d) => {
              const score = foil.discipline_scores[d.key];
              return (
                <div key={d.key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <Link href={`/foils/${d.slug}`} className="font-medium text-[var(--foreground)] hover:text-ocean">
                      {d.shortLabel}
                    </Link>
                    <span className="font-mono text-[var(--muted)]">{score}/100</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[var(--surface-secondary)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)]"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-center">
            <div className="rounded-lg bg-[var(--surface-secondary)] p-2">
              <div className="font-mono text-base font-bold text-ocean">{foil.pump_glide}/10</div>
              <div className="text-[10px] text-[var(--muted)]">Pump/Glide</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-secondary)] p-2">
              <div className="font-mono text-base font-bold text-ocean">{foil.carve_turn}/10</div>
              <div className="text-[10px] text-[var(--muted)]">Carve/Turn</div>
            </div>
            <div className="rounded-lg bg-[var(--surface-secondary)] p-2">
              <div className="font-mono text-base font-bold text-ocean">{foil.breach_recovery}/10</div>
              <div className="text-[10px] text-[var(--muted)]">Breach Rec.</div>
            </div>
          </div>
        </Card>
      </section>

      {/* Strengths, Tradeoffs, Buy Links */}
      <section className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">Strengths &amp; Ideal Rider</h2>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            <strong className="text-[var(--foreground)]">Best for:</strong> {foil.ideal_for}
          </p>
          <ul className="space-y-1.5 text-sm text-[var(--foreground)]">
            {foil.strengths.map((s) => (
              <li key={s} className="flex items-start gap-2">
                <span className="text-ocean">+</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">Tradeoffs &amp; Official Links</h2>
          <ul className="space-y-1.5 text-sm text-[var(--muted)]">
            {foil.tradeoffs.map((t) => (
              <li key={t} className="flex items-start gap-2">
                <span className="text-sand">-</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
          {foil.buy_links.length > 0 && (
            <div className="flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
              {foil.buy_links.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)]"
                >
                  {link.retailer} ↗
                </a>
              ))}
            </div>
          )}
        </Card>
      </section>

      {/* Similar Geometry Alternatives */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-bold text-[var(--foreground)]">
              Closest spec alternatives
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Foils with similar front-wing area and aspect ratio across ecosystems.
            </p>
          </div>
          <Link
            href={`/compare?foils=${[foil.slug, alternatives[0]?.slug].filter(Boolean).join(',')}`}
            className="text-xs font-semibold text-ocean hover:underline"
          >
            Compare side by side →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {alternatives.map((alt) => (
            <FoilCard key={alt.slug} foil={alt} />
          ))}
        </div>
      </section>
    </div>
  );
}
