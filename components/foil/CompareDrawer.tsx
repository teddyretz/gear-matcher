'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button, Chip } from '@heroui/react';
import { useCompare } from './CompareContext';

export default function CompareDrawer() {
  const pathname = usePathname();
  const { compareFoils, removeFromCompare, clearCompare, allFoils } = useCompare();

  if (compareFoils.length === 0 || pathname.startsWith('/compare')) return null;

  const selectedFoils = compareFoils
    .map((slug) => allFoils.find((f) => f.slug === slug))
    .filter(Boolean);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Compare ({compareFoils.length}/3)
          </span>
          {selectedFoils.map((foil) =>
            foil ? (
              <Chip key={foil.slug} size="sm" variant="soft" className="gap-1.5">
                <span className="font-medium">
                  {foil.brand} {foil.model}
                </span>
                <button
                  type="button"
                  onClick={() => removeFromCompare(foil.slug)}
                  aria-label={`Remove ${foil.brand} ${foil.model} from compare`}
                  className="ml-0.5 text-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  ×
                </button>
              </Chip>
            ) : null,
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onPress={clearCompare}>
            Clear
          </Button>
          <Link
            href={`/compare?foils=${compareFoils.join(',')}`}
            className="inline-flex h-8 items-center rounded-full bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-foreground)] transition hover:opacity-90"
          >
            Compare side by side →
          </Link>
        </div>
      </div>
    </div>
  );
}
