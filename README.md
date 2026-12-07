# GearMatcher

Unified multi-sport gear matching platform powering **FindMyKite** (`findmykite.com`) and **FoilMatcher** (`foilmatcher.com`) from a single Next.js 15 codebase and a single Vercel deployment.

## Architecture

- **Host-based multi-tenant routing (`middleware.ts` + `lib/shared/sites.ts`):**
  - `findmykite.com` and `www.findmykite.com` rewrite transparently to `/sites/kite/*`
  - `foilmatcher.com` and `www.foilmatcher.com` rewrite transparently to `/sites/foil/*`
  - Host-aware `/robots.txt` and `/sitemap.xml` routes serve strictly the active domain's SEO index
  - On `localhost:3000` or `*.vercel.app` preview deployments, use the header site switcher (or `/?site=foil` / `/?site=kite`) to preview both sports on one URL
- **Shared core (`lib/shared/`, `components/shared/`, `app/globals.css`):**
  - Shared Next.js 15 / React 19 / Tailwind v4 / HeroUI v3 stack, dark/light theme, liquid-glass design language, SSR-safe URL parameter state (`useUrlSearchParams`), `BaseGearSchema`, and Vercel Analytics
  - Sport-specific palettes scoped cleanly via `data-site="kite"` (Ocean + Sand) and `data-site="foil"` (Teal + Coral)
- **Decoupled sport engines:**
  - `lib/kite/` + `data/kites/` (89 kites, pure spec-only matcher, Big Air boosting/looping + Foil wave/boosting focus, calibrated sizing, independent reviews, used deals)
  - `lib/foil/` + `data/foils/` + `data/ecosystems.json` (75 foils, 16 ecosystems, 72 studio product photos, physics-based 3-pillar rig engine for front wing + rear wing + mast)

## Local Development

```bash
npm install
npm run dev
```

Visit `http://localhost:3000` (FindMyKite by default) and click **FoilMatcher** in the header (or visit `http://localhost:3000/?site=foil`) to switch to FoilMatcher locally.

## Verification

```bash
npm run validate   # Validates all kite and foil JSON catalogs, ecosystems, and foil photos
npx tsc --noEmit
npm run lint
npm test           # Runs shared multi-tenant + Kite + Foil test suites
npm run build
```

## Deploying Both Domains on One Vercel Project

1. Import `teddyretz/gear-matcher` into Vercel (Framework Preset: Next.js, locked via `vercel.json`).
2. Attach both custom domains in **Project Settings -> Domains**:
   - `findmykite.com` (+ `www.findmykite.com`)
   - `foilmatcher.com` (+ `www.foilmatcher.com`)
3. Copy any optional FindMyKite environment variables (such as `DATABASE_URL` for Neon user reviews or `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`) into the unified Vercel project.
