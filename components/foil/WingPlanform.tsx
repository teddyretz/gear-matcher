import type { Foil } from '@/lib/foil/types';

interface WingPlanformProps {
  foil: Pick<Foil, 'wingspan_cm' | 'chord_cm' | 'aspect_ratio' | 'stabilizer_area_cm2' | 'area_cm2'>;
  size?: 'card' | 'detail' | 'compare';
  showLabels?: boolean;
}

/**
 * Proportional top-down hydrofoil silhouette rendered on a fixed 160 cm wingspan
 * reference scale so wide high-aspect downwind/pump gliders and compact surf/wake
 * wings are immediately visually comparable across cards and comparison tables.
 */
export default function WingPlanform({
  foil,
  size = 'card',
  showLabels = false,
}: WingPlanformProps) {
  // Normalized coordinate space: width 320 (represents 160 cm => 2 px/cm), height 110
  const pxPerCm = 1.9;
  const cx = 160;
  const wingY = 34;

  const halfSpan = Math.min(148, Math.max(46, (foil.wingspan_cm * pxPerCm) / 2));
  const rootChord = Math.min(40, Math.max(12, foil.chord_cm * pxPerCm));
  const tipChord = Math.max(4, rootChord * (foil.aspect_ratio >= 10 ? 0.24 : foil.aspect_ratio >= 7.5 ? 0.34 : 0.45));
  const sweep = Math.min(18, Math.max(5, halfSpan * 0.12));

  // Swept hydrofoil front wing path (smooth cubic Bezier leading + trailing edges)
  const leRootY = wingY - rootChord * 0.48;
  const teRootY = wingY + rootChord * 0.52;
  const tipY = wingY + sweep;
  const leTipY = tipY - tipChord * 0.45;
  const teTipY = tipY + tipChord * 0.55;

  const frontWingPath = [
    `M ${cx} ${leRootY.toFixed(1)}`,
    `C ${(cx + halfSpan * 0.42).toFixed(1)} ${leRootY.toFixed(1)}, ${(cx + halfSpan * 0.85).toFixed(1)} ${(leTipY - 2).toFixed(1)}, ${(cx + halfSpan).toFixed(1)} ${tipY.toFixed(1)}`,
    `C ${(cx + halfSpan * 0.94).toFixed(1)} ${(teTipY + 2).toFixed(1)}, ${(cx + halfSpan * 0.45).toFixed(1)} ${teRootY.toFixed(1)}, ${cx} ${teRootY.toFixed(1)}`,
    `C ${(cx - halfSpan * 0.45).toFixed(1)} ${teRootY.toFixed(1)}, ${(cx - halfSpan * 0.94).toFixed(1)} ${(teTipY + 2).toFixed(1)}, ${(cx - halfSpan).toFixed(1)} ${tipY.toFixed(1)}`,
    `C ${(cx - halfSpan * 0.85).toFixed(1)} ${(leTipY - 2).toFixed(1)}, ${(cx - halfSpan * 0.42).toFixed(1)} ${leRootY.toFixed(1)}, ${cx} ${leRootY.toFixed(1)}`,
    'Z',
  ].join(' ');

  // Proportional stabilizer based on stabilizer_area_cm2
  const stabHalfSpan = Math.min(46, Math.max(22, Math.sqrt(foil.stabilizer_area_cm2) * 2.15));
  const stabY = 88;
  const stabChord = Math.min(11, Math.max(5.5, foil.stabilizer_area_cm2 / 26));
  const stabPath = [
    `M ${cx} ${(stabY - stabChord * 0.45).toFixed(1)}`,
    `Q ${(cx + stabHalfSpan * 0.65).toFixed(1)} ${(stabY - stabChord * 0.3).toFixed(1)} ${(cx + stabHalfSpan).toFixed(1)} ${(stabY + 2.5).toFixed(1)}`,
    `Q ${(cx + stabHalfSpan * 0.55).toFixed(1)} ${(stabY + stabChord * 0.65).toFixed(1)} ${cx} ${(stabY + stabChord * 0.55).toFixed(1)}`,
    `Q ${(cx - stabHalfSpan * 0.55).toFixed(1)} ${(stabY + stabChord * 0.65).toFixed(1)} ${(cx - stabHalfSpan).toFixed(1)} ${(stabY + 2.5).toFixed(1)}`,
    `Q ${(cx - stabHalfSpan * 0.65).toFixed(1)} ${(stabY - stabChord * 0.3).toFixed(1)} ${cx} ${(stabY - stabChord * 0.45).toFixed(1)}`,
    'Z',
  ].join(' ');

  const heightClass =
    size === 'detail' ? 'h-32 sm:h-36' : size === 'compare' ? 'h-16' : 'h-20';

  return (
    <div className="w-full">
      <svg
        viewBox="0 0 320 108"
        role="img"
        aria-label={`Proportional wing planform: ${foil.wingspan_cm} cm wingspan, ${foil.chord_cm} cm chord, AR ${foil.aspect_ratio}`}
        className={`w-full ${heightClass}`}
      >
        {/* Subtle reference span guide */}
        {size !== 'compare' && (
          <line
            x1="12"
            y1={wingY}
            x2="308"
            y2={wingY}
            stroke="currentColor"
            strokeOpacity="0.1"
            strokeDasharray="3 4"
            strokeWidth="1"
          />
        )}

        {/* Fuselage spine */}
        <line
          x1={cx}
          y1={leRootY + 2}
          x2={cx}
          y2={stabY + 3}
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Mast socket marker */}
        <rect
          x={cx - 2.5}
          y={wingY + rootChord * 0.6 + 6}
          width="5"
          height="13"
          rx="2"
          fill="currentColor"
          fillOpacity="0.55"
        />

        {/* Stabilizer */}
        <path
          d={stabPath}
          fill="var(--accent)"
          fillOpacity="0.45"
          stroke="var(--accent)"
          strokeOpacity="0.8"
          strokeWidth="1"
        />

        {/* Front Wing */}
        <path
          d={frontWingPath}
          fill="var(--accent)"
          fillOpacity="0.24"
          stroke="var(--accent)"
          strokeWidth="1.75"
        />

        {/* Span width ticks on detail view */}
        {showLabels && (
          <g fill="currentColor" fillOpacity="0.7" fontSize="10" fontWeight="600">
            <line
              x1={(cx - halfSpan).toFixed(1)}
              y1="10"
              x2={(cx + halfSpan).toFixed(1)}
              y2="10"
              stroke="currentColor"
              strokeOpacity="0.35"
              strokeWidth="1"
            />
            <text x={cx} y="9" textAnchor="middle">
              {foil.wingspan_cm} cm span · {foil.chord_cm} cm chord · AR {foil.aspect_ratio.toFixed(1)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
