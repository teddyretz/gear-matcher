'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { searchFoils, type FoilSearchItem } from '@/lib/foil/foilSearch';

export default function QuickFoilSearch({
  items,
  compact = false,
}: {
  items: FoilSearchItem[];
  compact?: boolean;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchFoils(items, query, 7), [items, query]);
  const totalMatches = useMemo(
    () => searchFoils(items, query, items.length).length,
    [items, query],
  );

  const goToFoil = (item: FoilSearchItem) => {
    setOpen(false);
    router.push(`/foil/${item.slug}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      router.push('/foils');
      return;
    }
    const target = results[activeIndex] ?? results[0];
    if (target) {
      goToFoil(target);
      return;
    }
    setOpen(false);
    router.push(`/foils?q=${encodeURIComponent(trimmed)}`);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && query.trim().length > 0;

  const dropdown = showDropdown ? (
    <div
      id="quick-foil-search-listbox"
      role="listbox"
      className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl"
    >
      {results.length === 0 ? (
        <div className="px-4 py-3 text-xs text-[var(--muted)]">
          No exact foil match for &ldquo;{query.trim()}&rdquo;.{' '}
          <Link href="/foils" className="font-semibold text-ocean hover:underline">
            Browse all foils →
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[var(--border)]">
            {results.map((item, idx) => (
              <li key={item.slug} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => goToFoil(item)}
                  className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                    idx === activeIndex
                      ? 'bg-[var(--surface-secondary)]'
                      : 'hover:bg-[var(--surface-secondary)]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--foreground)]">
                      {item.brand} {item.model}
                    </p>
                    <p className="truncate text-[11px] text-[var(--muted)]">{item.ecosystem}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-ocean">
                    {item.areaCm2} cm² · AR {item.aspectRatio}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {totalMatches > results.length && (
            <Link
              href={`/foils?q=${encodeURIComponent(query.trim())}`}
              onClick={() => setOpen(false)}
              className="block border-t border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5 text-xs font-semibold text-ocean hover:underline"
            >
              See all {totalMatches} matching foils →
            </Link>
          )}
        </>
      )}
    </div>
  ) : null;

  if (compact) {
    return (
      <div
        ref={containerRef}
        className="w-full"
        onBlur={(e) => {
          if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
            setOpen(false);
          }
        }}
      >
        <form onSubmit={handleSubmit} className="relative">
          <div className="liquid-glass-pill flex items-center gap-2 rounded-full px-4 py-2.5 transition-colors focus-within:border-white/70 focus-within:bg-slate-950/45">
            <svg
              className="h-4 w-4 shrink-0 text-white/75"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
              />
            </svg>
            <input
              id="quick-foil-search"
              type="text"
              role="combobox"
              aria-label="Search hydrofoils by brand, model, area, or ecosystem"
              aria-expanded={showDropdown}
              aria-controls="quick-foil-search-listbox"
              aria-autocomplete="list"
              autoComplete="off"
              value={query}
              onFocus={() => setOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(0);
                setOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder="Jump to a foil (HA 880, 850S, SK8...)"
              className="w-full bg-transparent text-xs text-white placeholder:text-white/75 focus:outline-none sm:text-sm"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear foil search"
                onClick={() => {
                  setQuery('');
                  setActiveIndex(0);
                }}
                className="rounded-full px-1 text-sm text-white/65 hover:text-white"
              >
                ×
              </button>
            )}
          </div>
          {dropdown}
        </form>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-md"
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <form onSubmit={handleSubmit} className="relative">
        <svg
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="m21 21-4.35-4.35M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z"
          />
        </svg>
        <input
          id="quick-foil-search"
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="quick-foil-search-listbox"
          aria-autocomplete="list"
          autoComplete="off"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder="Search foils (e.g. Armstrong HA 880, Code 850S, SK8...)"
          aria-label="Search hydrofoils by brand, model, area, or ecosystem"
          className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/25"
        />
        {dropdown}
      </form>
    </div>
  );
}
