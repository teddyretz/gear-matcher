'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Foil } from '@/lib/foil/types';

interface CompareContextType {
  compareFoils: string[];
  addToCompare: (slug: string) => void;
  removeFromCompare: (slug: string) => void;
  clearCompare: () => void;
  isInCompare: (slug: string) => boolean;
  allFoils: Foil[];
  foilsLoading: boolean;
}

const CompareContext = createContext<CompareContextType | undefined>(undefined);

const STORAGE_KEY = 'foilmatcher:compare:v1';
const MAX_COMPARE = 3;

function readStoredSlugs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((s): s is string => typeof s === 'string').slice(0, MAX_COMPARE);
  } catch {
    return [];
  }
}

export function CompareProvider({ children }: { children: ReactNode }) {
  const [compareFoils, setCompareFoils] = useState<string[]>([]);
  const [allFoils, setAllFoils] = useState<Foil[]>([]);
  const [foilsLoading, setFoilsLoading] = useState(true);

  useEffect(() => {
    setCompareFoils(readStoredSlugs());
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compareFoils));
    } catch {
      // Ignore private browsing storage errors.
    }
  }, [compareFoils]);

  useEffect(() => {
    fetch('/api/foils')
      .then((res) => res.json())
      .then((data: Foil[]) => {
        setAllFoils(data);
        setFoilsLoading(false);
      })
      .catch(() => setFoilsLoading(false));
  }, []);

  const addToCompare = useCallback((slug: string) => {
    setCompareFoils((prev) => {
      if (prev.length >= MAX_COMPARE || prev.includes(slug)) return prev;
      return [...prev, slug];
    });
  }, []);

  const removeFromCompare = useCallback((slug: string) => {
    setCompareFoils((prev) => prev.filter((s) => s !== slug));
  }, []);

  const clearCompare = useCallback(() => setCompareFoils([]), []);

  const value = useMemo<CompareContextType>(
    () => ({
      compareFoils,
      addToCompare,
      removeFromCompare,
      clearCompare,
      isInCompare: (slug: string) => compareFoils.includes(slug),
      allFoils,
      foilsLoading,
    }),
    [compareFoils, allFoils, foilsLoading, addToCompare, removeFromCompare, clearCompare],
  );

  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare() {
  const context = useContext(CompareContext);
  if (!context) throw new Error('useCompare must be used within CompareProvider');
  return context;
}
