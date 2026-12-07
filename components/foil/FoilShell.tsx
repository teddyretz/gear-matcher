'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CompareProvider } from '@/components/foil/CompareContext';
import CompareDrawer from '@/components/foil/CompareDrawer';
import CompareNavLink from '@/components/foil/CompareNavLink';
import SiteFooter from '@/components/foil/SiteFooter';
import SiteSwitcher from '@/components/shared/SiteSwitcher';
import ThemeToggle from '@/components/shared/ThemeToggle';
import { stripSitePrefix } from '@/lib/shared/sites';

export default function FoilShell({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const rawPathname = usePathname();
  const pathname = stripSitePrefix(rawPathname);

  const linkClass = (active: boolean, extra = '') =>
    `rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
      active
        ? 'bg-[var(--surface-secondary)] text-[var(--foreground)]'
        : 'text-[var(--muted)] hover:bg-[var(--surface-secondary)] hover:text-[var(--foreground)]'
    } ${extra}`.trim();

  return (
    <div data-site="foil" className="flex min-h-screen flex-col">
      <CompareProvider>
        <header className="sticky top-0 z-40 h-16 border-b border-[var(--border)] bg-[var(--background)]/85 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-bold tracking-tight text-[var(--foreground)]"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-foreground)]">
                  FM
                </span>
                <span className="text-base">FoilMatcher</span>
              </Link>
              <SiteSwitcher currentSite="foil" className="hidden lg:inline-flex" />
            </div>

            <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
              <Link
                href="/"
                className={linkClass(pathname === '/')}
                aria-current={pathname === '/' ? 'page' : undefined}
              >
                Matcher
              </Link>
              <Link
                href="/foils"
                className={linkClass(pathname === '/foils' || pathname.startsWith('/foils/'))}
                aria-current={pathname === '/foils' || pathname.startsWith('/foils/') ? 'page' : undefined}
              >
                Browse
              </Link>
              <CompareNavLink />
              <Link
                href="/quiver"
                className={linkClass(pathname === '/quiver', 'hidden sm:inline-flex')}
                aria-current={pathname === '/quiver' ? 'page' : undefined}
              >
                Quiver
              </Link>
              <Link
                href="/about"
                className={linkClass(pathname === '/about', 'hidden md:inline-flex')}
                aria-current={pathname === '/about' ? 'page' : undefined}
              >
                About
              </Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>

        <main className="flex-1">{children}</main>

        <SiteFooter />
        <CompareDrawer />
      </CompareProvider>
    </div>
  );
}
