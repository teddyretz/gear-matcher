'use client';

import Link from 'next/link';
import { useCompare } from './CompareContext';

export default function CompareNavLink() {
  const { compareFoils } = useCompare();
  const href = compareFoils.length > 0 ? `/compare?foils=${compareFoils.join(',')}` : '/compare';

  return (
    <Link
      href={href}
      className="relative inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--muted)] transition hover:bg-[var(--surface-secondary)] hover:text-[var(--foreground)]"
    >
      <span>Compare</span>
      {compareFoils.length > 0 && (
        <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[10px] font-bold text-[var(--accent-foreground)]">
          {compareFoils.length}
        </span>
      )}
    </Link>
  );
}
