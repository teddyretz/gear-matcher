'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button, Card } from '@heroui/react';
import FoilCard from '@/components/foil/FoilCard';
import { useUrlSearchParams } from '@/lib/shared/useUrlParams';
import {
  DISCIPLINES,
  type Foil,
  type FoilConstruction,
  type FoilDiscipline,
} from '@/lib/foil/types';

type SortKey = 'area-asc' | 'area-desc' | 'ar-desc' | 'price-asc' | 'discipline-desc';

const VALID_DISCIPLINES = new Set<FoilDiscipline>([
  'kite',
  'wing',
  'wake',
  'prone',
  'downwind',
  'pump',
  'parawing',
]);

export default function BrowseFoilsContent({
  foils,
  brands,
  ecosystems,
}: {
  foils: Foil[];
  brands: string[];
  ecosystems: string[];
}) {
  const { searchParams, setSearchParams, hydrated } = useUrlSearchParams();
  const [query, setQuery] = useState('');
  const [discipline, setDiscipline] = useState<FoilDiscipline | 'all'>('all');
  const [brand, setBrand] = useState<string>('all');
  const [ecosystem, setEcosystem] = useState<string>('all');
  const [construction, setConstruction] = useState<FoilConstruction | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortKey>('area-asc');

  useEffect(() => {
    if (!hydrated) return;
    const q = searchParams.get('q') ?? '';
    const d = searchParams.get('discipline') as FoilDiscipline | null;
    const b = searchParams.get('brand') ?? 'all';
    const e = searchParams.get('ecosystem') ?? 'all';
    const c = (searchParams.get('construction') as FoilConstruction | 'all' | null) ?? 'all';
    const s = (searchParams.get('sort') as SortKey | null) ?? 'area-asc';

    setQuery(q);
    setDiscipline(d && VALID_DISCIPLINES.has(d) ? d : 'all');
    setBrand(brands.includes(b) ? b : 'all');
    setEcosystem(ecosystems.includes(e) ? e : 'all');
    setConstruction(c);
    setSortBy(s);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated]);

  const syncUrl = (next: {
    query: string;
    discipline: FoilDiscipline | 'all';
    brand: string;
    ecosystem: string;
    construction: FoilConstruction | 'all';
    sortBy: SortKey;
  }) => {
    const p = new URLSearchParams();
    if (next.query.trim()) p.set('q', next.query.trim());
    if (next.discipline !== 'all') p.set('discipline', next.discipline);
    if (next.brand !== 'all') p.set('brand', next.brand);
    if (next.ecosystem !== 'all') p.set('ecosystem', next.ecosystem);
    if (next.construction !== 'all') p.set('construction', next.construction);
    if (next.sortBy !== 'area-asc') p.set('sort', next.sortBy);
    setSearchParams(p);
  };

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const list = foils.filter((foil) => {
      if (discipline !== 'all' && foil.discipline_scores[discipline] < 65) return false;
      if (brand !== 'all' && foil.brand !== brand) return false;
      if (ecosystem !== 'all' && foil.ecosystem !== ecosystem) return false;
      if (construction !== 'all' && foil.construction !== construction) return false;
      if (tokens.length > 0) {
        const hay =
          `${foil.brand} ${foil.model} ${foil.series} ${foil.area_cm2} ${foil.ecosystem} ${foil.summary}`.toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'area-asc':
          return a.area_cm2 - b.area_cm2;
        case 'area-desc':
          return b.area_cm2 - a.area_cm2;
        case 'ar-desc':
          return b.aspect_ratio - a.aspect_ratio;
        case 'price-asc':
          return a.price_front_wing - b.price_front_wing;
        case 'discipline-desc':
          if (discipline !== 'all') {
            return b.discipline_scores[discipline] - a.discipline_scores[discipline];
          }
          return b.aspect_ratio - a.aspect_ratio;
      }
    });
  }, [foils, query, discipline, brand, ecosystem, construction, sortBy]);

  const hasFilters =
    query.trim() !== '' ||
    discipline !== 'all' ||
    brand !== 'all' ||
    ecosystem !== 'all' ||
    construction !== 'all';

  const resetAll = () => {
    setQuery('');
    setDiscipline('all');
    setBrand('all');
    setEcosystem('all');
    setConstruction('all');
    setSortBy('area-asc');
    setSearchParams(new URLSearchParams());
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4 border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={discipline === 'all' ? 'primary' : 'tertiary'}
            onPress={() => {
              setDiscipline('all');
              syncUrl({ query, discipline: 'all', brand, ecosystem, construction, sortBy });
            }}
            className="rounded-xl text-xs"
          >
            All disciplines
          </Button>
          {DISCIPLINES.map((d) => (
            <Button
              key={d.key}
              size="sm"
              variant={discipline === d.key ? 'primary' : 'tertiary'}
              onPress={() => {
                setDiscipline(d.key);
                syncUrl({ query, discipline: d.key, brand, ecosystem, construction, sortBy });
              }}
              className="rounded-xl text-xs"
            >
              {d.shortLabel}
            </Button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={query}
            onChange={(e) => {
              const nextQ = e.target.value;
              setQuery(nextQ);
              syncUrl({ query: nextQ, discipline, brand, ecosystem, construction, sortBy });
            }}
            placeholder="Filter by model, area, notes..."
            aria-label="Filter foils by keyword"
            className="h-9 rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)] px-3 text-xs text-[var(--foreground)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
          />

          <select
            aria-label="Filter by brand"
            value={brand}
            onChange={(e) => {
              setBrand(e.target.value);
              syncUrl({ query, discipline, brand: e.target.value, ecosystem, construction, sortBy });
            }}
            className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs"
          >
            <option value="all">All brands ({brands.length})</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by mast ecosystem"
            value={ecosystem}
            onChange={(e) => {
              setEcosystem(e.target.value);
              syncUrl({ query, discipline, brand, ecosystem: e.target.value, construction, sortBy });
            }}
            className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs"
          >
            <option value="all">All ecosystems ({ecosystems.length})</option>
            {ecosystems.map((eco) => (
              <option key={eco} value={eco}>
                {eco}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by construction"
            value={construction}
            onChange={(e) => {
              const nextC = e.target.value as FoilConstruction | 'all';
              setConstruction(nextC);
              syncUrl({ query, discipline, brand, ecosystem, construction: nextC, sortBy });
            }}
            className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs"
          >
            <option value="all">All layups</option>
            <option value="fiberglass-carbon">Composite</option>
            <option value="carbon">Standard Carbon</option>
            <option value="high-modulus-carbon">High-Modulus Carbon</option>
          </select>

          <select
            aria-label="Sort foils"
            value={sortBy}
            onChange={(e) => {
              const nextS = e.target.value as SortKey;
              setSortBy(nextS);
              syncUrl({ query, discipline, brand, ecosystem, construction, sortBy: nextS });
            }}
            className="h-9 rounded-xl border border-[var(--border)] px-3 text-xs"
          >
            <option value="area-asc">Area: Smallest first</option>
            <option value="area-desc">Area: Largest first</option>
            <option value="ar-desc">Aspect ratio: Highest first</option>
            <option value="price-asc">Front-wing price: Lowest first</option>
            {discipline !== 'all' && <option value="discipline-desc">Best discipline score</option>}
          </select>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--muted)]">
          <span>
            Showing <strong className="text-[var(--foreground)]">{filtered.length}</strong> of {foils.length} foils
          </span>
          {hasFilters && (
            <button type="button" onClick={resetAll} className="font-semibold text-ocean hover:underline">
              Clear filters
            </button>
          )}
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm font-medium text-[var(--foreground)]">
            No foils match your active filters.
          </p>
          <Button size="sm" variant="secondary" onPress={resetAll} className="mt-3">
            Reset all filters
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((foil) => (
            <FoilCard
              key={foil.slug}
              foil={foil}
              activeDiscipline={discipline === 'all' ? undefined : discipline}
            />
          ))}
        </div>
      )}
    </div>
  );
}
