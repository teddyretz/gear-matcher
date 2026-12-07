import type { Metadata } from 'next';
import Link from 'next/link';
import { Card } from '@/components/shared/HeroUIClient';

export const metadata: Metadata = {
  title: 'About FoilMatcher & Sizing Methodology',
  description:
    'How FoilMatcher calculates front-wing area, aspect ratio, mast length, stabilizer sizing, and foil match scores purely from hydrodynamic specifications.',
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">
          Pure Hydrodynamic Methodology
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--foreground)] sm:text-4xl">
          How FoilMatcher calculates your ideal hydrofoil
        </h1>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          FoilMatcher is an independent sizing calculator and spec-only comparison tool built for riders navigating hydrofoils across wing, kite, wake, prone surf, downwind, pump, and parawing setups.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">1. Front-Wing Lift Scaling</h2>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Every discipline starts from a calibrated 80 kg intermediate baseline area (from ~925 cm² on kite foil up to ~1,700 cm² on flat-water dock-start pump foil), scaled linearly at roughly 1.15% per kg of rider weight and adjusted for skill level, wind/wave energy, and riding priority.
          </p>
        </Card>

        <Card className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">2. Aspect Ratio &amp; Wingspan</h2>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Aspect ratio governs the tradeoff between induced drag (pump/glide efficiency) and roll agility (carving and tip-breach recovery). From your target area and AR, we derive expected wingspan via <code className="font-mono text-ocean">span = sqrt(area × AR)</code> to determine whether alloy, carbon, or high-modulus carbon mast stiffness is required.
          </p>
        </Card>

        <Card className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">3. Zero Commercial Bias</h2>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Our scoring engine in <code className="font-mono text-ocean">lib/matcher.ts</code> is 100% deterministic and strictly decoupled from retailer links, brand sponsorships, or marketing claims. Two wings with identical geometry receive identical hydrodynamic scores.
          </p>
        </Card>

        <Card className="space-y-2 border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-base font-bold text-[var(--foreground)]">4. Ecosystem &amp; Quiver Math</h2>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Because masts and fuselages rarely cross between brands, FoilMatcher tracks native ecosystems (Armstrong A+, Axis Black/Red, F-One Titan, Code Foils, Duotone 3BS, Lift M2, KT, AFS, North Sonar, Sabfoil Kraken, Slingshot One-Lock, Cabrinha Fusion) and checks quiver size jumps against the ideal 1.2x-1.6x spacing window.
          </p>
        </Card>
      </div>

      <Card className="space-y-3 border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-base font-bold text-[var(--foreground)]">Sister Project</h2>
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          FoilMatcher shares its open, spec-first architecture with{' '}
          <a
            href="https://findmykite.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-ocean underline underline-offset-2"
          >
            FindMyKite.com
          </a>
          , our independent kitesurfing kite matcher and quiver planner.
        </p>
        <div className="pt-1">
          <Link
            href="/"
            className="inline-flex rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-foreground)] transition hover:opacity-90"
          >
            Open the Foil Matcher →
          </Link>
        </div>
      </Card>
    </div>
  );
}
