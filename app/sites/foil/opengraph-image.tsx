import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'FoilMatcher | Hydrofoil Sizing & Spec-Only Matcher';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #07131c 0%, #0d2636 52%, #0a1924 100%)',
          color: '#f8fafc',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: '#38bdf8',
              color: '#07131c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            FM
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: '-0.02em' }}>
            FoilMatcher.com
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 920 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: '-0.03em',
            }}
          >
            Find the right hydrofoil size for your weight and discipline.
          </div>
          <div style={{ fontSize: 26, color: '#cbd5e1', lineHeight: 1.4 }}>
            Pure hydrodynamic sizing, proportional wing silhouettes, mast ecosystem checks, and unbiased spec comparisons across 7 disciplines.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 28,
            borderTop: '1px solid rgba(255,255,255,0.16)',
            paddingTop: 24,
            fontSize: 22,
            color: '#94a3b8',
          }}
        >
          <span>Wing</span>
          <span>Kite</span>
          <span>Wake</span>
          <span>Prone Surf</span>
          <span>Downwind</span>
          <span>Pump</span>
          <span>Parawing</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
