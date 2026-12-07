'use client';

import { useState, useEffect, useRef } from 'react';

/**
 * Keeps a slider visually responsive while debouncing URL/filter commits.
 */
export function useDebouncedNumber(
  committed: number,
  onCommit: (next: number) => void,
  delay = 180,
): [number, (next: number) => void] {
  const [draft, setDraft] = useState(committed);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;

  useEffect(() => {
    setDraft(committed);
  }, [committed]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const set = (next: number) => {
    setDraft(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      onCommitRef.current(next);
    }, delay);
  };

  return [draft, set];
}
