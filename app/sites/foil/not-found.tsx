import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-ocean">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--foreground)]">
        Foil page not found
      </h1>
      <p className="mt-3 text-sm text-[var(--muted)]">
        That hydrofoil model or comparison route does not exist in our current catalog.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-foreground)] transition hover:opacity-90"
        >
          Open Foil Matcher
        </Link>
        <Link
          href="/foils"
          className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 text-sm font-semibold text-[var(--foreground)] transition hover:border-[var(--accent)]"
        >
          Browse all foils
        </Link>
      </div>
    </main>
  );
}
