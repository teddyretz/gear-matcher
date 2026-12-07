'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import FoilMatcher from '@/components/foil/FoilMatcher';
import QuickFoilSearch from '@/components/foil/QuickFoilSearch';
import type { Foil } from '@/lib/foil/types';
import type { FoilSearchItem } from '@/lib/foil/foilSearch';

interface HomepageParallaxHeroProps {
  foils: Foil[];
  ecosystems: string[];
  searchItems: FoilSearchItem[];
  brandCount: number;
  disciplineCount: number;
}

const MATCHER_QUERY_KEYS = [
  'discipline',
  'weight',
  'skill',
  'condition',
  'style',
  'construction',
  'ecosystem',
  'budget',
];

export default function HomepageParallaxHero({
  foils,
  ecosystems,
  searchItems,
  brandCount,
  disciplineCount,
}: HomepageParallaxHeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoWrapRef = useRef<HTMLDivElement | null>(null);
  const veilRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const matcherRef = useRef<HTMLDivElement | null>(null);

  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Pick optimal orientation video (16:9 desktop vs 3:4 mobile) and respect reduced-motion
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setReducedMotion(prefersReduced);

    if (prefersReduced) {
      return;
    }

    const mediaQuery = window.matchMedia('(min-width: 768px)');
    const syncSource = () => {
      setVideoSrc(
        mediaQuery.matches
          ? '/videos/hero-wing-foil-wide.mp4'
          : '/videos/hero-wing-foil.mp4',
      );
    };

    syncSource();
    mediaQuery.addEventListener('change', syncSource);
    return () => mediaQuery.removeEventListener('change', syncSource);
  }, []);

  // Auto-play once source attaches
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc || reducedMotion) return;

    setVideoReady(false);
    video.load();
    const playPromise = video.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    }
  }, [videoSrc, reducedMotion]);

  // Auto-scroll straight to the matcher when arriving via a shared setup URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hasMatcherParams = MATCHER_QUERY_KEYS.some((key) => params.has(key));
    if (hasMatcherParams && matcherRef.current) {
      const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth';
      window.setTimeout(() => {
        matcherRef.current?.scrollIntoView({ behavior, block: 'start' });
      }, 80);
    }
  }, []);

  // Gentle scroll-linked parallax: light zoom and soft optical blur so the ocean shines through the liquid glass
  useEffect(() => {
    if (reducedMotion) return;

    let rafId = 0;

    const updateParallax = () => {
      rafId = 0;
      const section = sectionRef.current;
      const wrap = videoWrapRef.current;
      const veil = veilRef.current;
      if (!section || !wrap || !veil) return;

      const rect = section.getBoundingClientRect();
      const viewportH = Math.max(window.innerHeight, 1);
      const scrolled = Math.max(0, -rect.top);
      const progress = Math.min(1, scrolled / (viewportH * 0.9));

      const scale = 1 + progress * 0.05;
      const blurPx = progress * 4.5;
      const veilOpacity = 0.04 + progress * 0.24;

      wrap.style.transform = `scale(${scale.toFixed(4)})`;
      wrap.style.filter = blurPx > 0.2 ? `blur(${blurPx.toFixed(1)}px)` : 'none';
      veil.style.opacity = veilOpacity.toFixed(3);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().then(
        () => setIsPlaying(true),
        () => setIsPlaying(false),
      );
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const scrollToMatcher = () => {
    if (!matcherRef.current) return;
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth';
    matcherRef.current.scrollIntoView({ behavior, block: 'start' });
  };

  return (
    <section ref={sectionRef} className="relative border-b border-[var(--border)]">
      {/* Sticky full-bleed wing-foiling backdrop */}
      <div className="sticky top-16 z-0 h-[calc(100svh-4rem)] w-full overflow-hidden bg-slate-950">
        <div
          ref={videoWrapRef}
          className="absolute inset-0 h-full w-full will-change-transform"
        >
          {/* Instant zero-CLS poster backdrops for desktop (16:9) and mobile (3:4) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/videos/hero-wing-foil-wide-poster.jpg"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="hidden h-full w-full object-cover object-center md:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/videos/hero-wing-foil-poster.jpg"
            alt=""
            aria-hidden="true"
            fetchPriority="high"
            className="block h-full w-full object-cover object-center md:hidden"
          />

          {/* Responsive looping wing-foiling video */}
          {videoSrc && !reducedMotion && (
            <video
              ref={videoRef}
              src={videoSrc}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onCanPlay={() => setVideoReady(true)}
              aria-label="Wing foilers riding high on hydrofoils across open ocean swell"
              className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-700 ${
                videoReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </div>

        {/* Light directional readability scrim: keeps left typography legible while leaving the riders unobstructed */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/65 via-slate-950/22 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-slate-950/25 via-transparent to-slate-950/65"
        />

        {/* Subtle scroll-linked veil that keeps ocean colors luminous behind the liquid glass */}
        <div
          ref={veilRef}
          aria-hidden="true"
          style={{ opacity: 0.04 }}
          className="pointer-events-none absolute inset-0 bg-slate-950 will-change-[opacity]"
        />

        {/* Seamless fade into site background along the bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[var(--background)] to-transparent"
        />
      </div>

      {/* Foreground content flowing natively over the pinned wing-foiling canvas */}
      <div className="relative z-10 -mt-[calc(100svh-4rem)]">
        {/* Stage 1: Open full-viewport video showcase with left editorial copy & bottom hairline stats */}
        <div className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-between px-4 pb-8 pt-10 sm:px-6 sm:pb-10 sm:pt-14">
          <div className="my-auto max-w-xl py-8">
            <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-white drop-shadow-md sm:text-5xl lg:text-[56px]">
              Find your exact hydrofoil size
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/90 drop-shadow-sm sm:text-base">
              Pick your discipline, weight, skill, and conditions. Target front-wing area, aspect
              ratio, mast length, and rankings run strictly on hydrodynamic specs.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToMatcher}
                className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:bg-sky-50"
              >
                <span>Dial in your foil</span>
                <span aria-hidden="true">↓</span>
              </button>
              <Link
                href="/foils"
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/25"
              >
                Browse all {foils.length} foils
              </Link>
            </div>

            <div className="mt-5 max-w-md">
              <QuickFoilSearch items={searchItems} compact />
            </div>
          </div>

          {/* Editorial hairline stats strip + icon-only liquid-glass playback toggle */}
          <div className="flex items-end justify-between gap-6 border-t border-white/20 pt-5">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 sm:gap-x-9">
              <Link href="/foils" className="group flex flex-col">
                <strong className="text-2xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-[26px]">
                  {foils.length}
                </strong>
                <span className="text-xs font-medium text-white/75 transition-colors group-hover:text-white">
                  Verified front wings
                </span>
              </Link>
              <div className="h-7 w-px bg-white/20" aria-hidden="true" />
              <div className="flex flex-col">
                <strong className="text-2xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-[26px]">
                  {brandCount}
                </strong>
                <span className="text-xs font-medium text-white/75">Major foil brands</span>
              </div>
              <div className="h-7 w-px bg-white/20" aria-hidden="true" />
              <Link href="/quiver" className="group flex flex-col">
                <strong className="text-2xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-[26px]">
                  {ecosystems.length}
                </strong>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-200 transition-colors group-hover:text-white">
                  Mast ecosystems
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </span>
              </Link>
              <div className="h-7 w-px bg-white/20" aria-hidden="true" />
              <div className="flex flex-col">
                <strong className="text-2xl font-semibold tracking-tight tabular-nums text-white drop-shadow-sm sm:text-[26px]">
                  {disciplineCount}
                </strong>
                <span className="text-xs font-medium text-white/75">Foiling disciplines</span>
              </div>
            </div>

            {videoSrc && !reducedMotion && (
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={isPlaying ? 'Pause background video' : 'Play background video'}
                title={isPlaying ? 'Pause background video' : 'Play background video'}
                className="liquid-glass-pill inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/25"
              >
                {isPlaying ? (
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="5" width="4" height="14" rx="1" />
                    <rect x="14" y="5" width="4" height="14" rx="1" />
                  </svg>
                ) : (
                  <svg
                    className="h-3.5 w-3.5 translate-x-[1px]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8 5.5v13l11-6.5-11-6.5z" />
                  </svg>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Stage 2: Liquid-glass Foil Matcher gliding smoothly over the pinned ocean video */}
        <div
          id="matcher"
          ref={matcherRef}
          className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-16 pt-8 sm:px-6 sm:pb-24 sm:pt-12"
        >
          <FoilMatcher foils={foils} ecosystems={ecosystems} maxPreview={3} heroMode />

          {/* Liquid-glass quick-access strip below matcher */}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Link
              href="/compare"
              className="liquid-glass group rounded-2xl p-4 transition hover:border-[var(--accent)]"
            >
              <p className="text-xs font-bold text-[var(--foreground)] group-hover:text-ocean">
                Compare side by side →
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Stack up to 3 front wings with geometry deltas and ecosystem checks.
              </p>
            </Link>
            <Link
              href="/quiver"
              className="liquid-glass group rounded-2xl p-4 transition hover:border-[var(--accent)]"
            >
              <p className="text-xs font-bold text-[var(--foreground)] group-hover:text-ocean">
                Quiver &amp; mast planner →
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Verify mast compatibility, area step ratios, and span stiffness across wings.
              </p>
            </Link>
            <Link
              href="/foils"
              className="liquid-glass group rounded-2xl p-4 transition hover:border-[var(--accent)]"
            >
              <p className="text-xs font-bold text-[var(--foreground)] group-hover:text-ocean">
                Browse all {foils.length} foils →
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Filter by discipline, front-wing area, aspect ratio, and carbon layup.
              </p>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
