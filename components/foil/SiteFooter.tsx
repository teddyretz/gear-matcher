import Link from 'next/link';
import { DISCIPLINES } from '@/lib/foil/types';

export default function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--border)] bg-[var(--surface)]/50">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2 font-semibold text-[var(--foreground)]">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-xs font-bold text-[var(--accent-foreground)]">
                FM
              </span>
              <span>FoilMatcher</span>
            </Link>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Independent hydrofoil sizing and spec-only comparison across wing, kite, wake, prone surf, downwind, pump, and parawing setups.
            </p>
            <p className="text-xs text-[var(--muted)]">
              Also kiteboarding? Visit sister site{' '}
              <a
                href="https://findmykite.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ocean underline underline-offset-2 hover:opacity-80"
              >
                FindMyKite.com
              </a>
              .
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Disciplines
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--muted)]">
              {DISCIPLINES.map((d) => (
                <li key={d.key}>
                  <Link href={`/foils/${d.slug}`} className="hover:text-[var(--foreground)]">
                    {d.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Tools
            </h3>
            <ul className="space-y-1.5 text-xs text-[var(--muted)]">
              <li>
                <Link href="/" className="hover:text-[var(--foreground)]">
                  Foil Size & Match Calculator
                </Link>
              </li>
              <li>
                <Link href="/foils" className="hover:text-[var(--foreground)]">
                  Browse All Foils
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-[var(--foreground)]">
                  Side-by-Side Comparison
                </Link>
              </li>
              <li>
                <Link href="/quiver" className="hover:text-[var(--foreground)]">
                  Foil Quiver & Mast Planner
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[var(--foreground)]">
                  Physics Methodology
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)]">
              Spec Integrity
            </h3>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Every score is calculated deterministically from wing area, aspect ratio, wingspan, profile thickness, stall speed, and ecosystem compatibility. Zero paid placements or affiliate ranking bias.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-6 text-xs text-[var(--muted)]">
          <span>© {new Date().getFullYear()} FoilMatcher.com</span>
          <span>Specs sourced from published manufacturer hydrodynamic data.</span>
        </div>
      </div>
    </footer>
  );
}
