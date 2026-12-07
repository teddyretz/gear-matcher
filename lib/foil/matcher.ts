import type {
  ConditionLevel,
  Foil,
  FoilConstruction,
  FoilDiscipline,
  FoilRidingStyle,
  MastMaterial,
  MastStiffness,
  RearWingFeel,
  SkillLevel,
} from './types';

export type FuselageLengthHint = 'short' | 'standard' | 'long';

export interface FoilMatchProfile {
  discipline: FoilDiscipline;
  riderWeightKg: number;
  skillLevel: SkillLevel;
  condition: ConditionLevel;
  ridingStyle: FoilRidingStyle;
  construction?: FoilConstruction | 'all';
  ecosystem?: string | 'any';
  budget?: number;
}

export interface FoilSizingRecommendation {
  areaIdealCm2: number;
  areaMinCm2: number;
  areaMaxCm2: number;
  arMin: number;
  arMax: number;
  spanIdealCm: number;
  mastMinCm: number;
  mastIdealCm: number;
  mastMaxCm: number;
  mastMaterialNote: string;
  mastMaterialRecommended: MastMaterial;
  stiffnessNeeded: MastStiffness;
  stabilizerRangeCm2: [number, number];
  stabilizerArMin: number;
  stabilizerArMax: number;
  stabilizerFeel: RearWingFeel;
  fuselageLengthHint: FuselageLengthHint;
  shimHint: string;
  boardGuidance: string;
  physicsNote: string;
}

export type TargetFoilSpecs = FoilSizingRecommendation;

export interface FoilMatchResult {
  foil: Foil;
  score: number;
  reasons: string[];
  areaDeltaCm2: number;
}

export interface QuiverAnalysis {
  sameEcosystem: boolean;
  ecosystems: string[];
  minAreaCm2: number;
  maxAreaCm2: number;
  widestSpanCm: number;
  areaStepRatios: Array<{
    fromModel: string;
    toModel: string;
    ratio: number;
    verdict: 'overlap' | 'ideal' | 'gap';
  }>;
  minStallKt: number;
  maxTopSpeedKt: number;
  recommendedMastMaterial: MastMaterial;
  requiresHmCarbon: boolean;
  rearWingArRange: [number, number];
  rearWingAreaRangeCm2: [number, number];
  mastWarning: string | null;
  verdict: string;
}

// Baseline front-wing area (cm2) for an 80 kg intermediate rider in medium conditions
const BASE_AREA_80KG: Record<FoilDiscipline, number> = {
  wing: 1225,
  kite: 925,
  wake: 1325,
  prone: 1050,
  downwind: 1125,
  pump: 1700,
  parawing: 1150,
};

// Baseline aspect ratio range for an intermediate rider in balanced style
const BASE_AR: Record<FoilDiscipline, [number, number]> = {
  wing: [7.2, 9.8],
  kite: [5.8, 8.8],
  wake: [5.2, 7.8],
  prone: [7.2, 9.8],
  downwind: [9.8, 13.0],
  pump: [9.2, 12.2],
  parawing: [8.5, 11.2],
};

// Baseline rear-wing (stabilizer) aspect ratio range for an intermediate rider in balanced style
const BASE_STAB_AR: Record<FoilDiscipline, [number, number]> = {
  wing: [8.0, 10.2],
  kite: [7.4, 9.4],
  wake: [6.5, 8.4],
  prone: [7.6, 9.6],
  downwind: [10.4, 13.0],
  pump: [10.0, 12.6],
  parawing: [9.0, 11.4],
};

// Baseline mast length (min, ideal, max) in cm per discipline
const BASE_MAST_CM: Record<FoilDiscipline, [number, number, number]> = {
  wing: [75, 82, 90],
  kite: [85, 92, 102],
  wake: [70, 75, 82],
  prone: [72, 78, 85],
  downwind: [78, 82, 88],
  pump: [70, 75, 82],
  parawing: [75, 82, 88],
};

function roundTo25(n: number): number {
  return Math.round(n / 25) * 25;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

/**
 * Pure physics-based hydrofoil sizing calculator.
 * Computes target front-wing area, aspect ratio, wingspan, mast length/stiffness,
 * stabilizer range, and board sizing purely from rider weight, skill, discipline,
 * conditions, and riding style.
 */
export function recommendFoilSpecs(profile: FoilMatchProfile): FoilSizingRecommendation {
  const weight = clamp(profile.riderWeightKg, 40, 135);
  const baseArea = BASE_AREA_80KG[profile.discipline];

  // Linearized hydrodynamic lift scaling (~1.15% area change per kg away from 80 kg)
  const weightFactor = 1 + (weight - 80) * 0.0115;

  const skillFactor =
    profile.skillLevel === 'beginner'
      ? 1.24
      : profile.skillLevel === 'advanced'
        ? 0.86
        : 1.0;

  const conditionFactor =
    profile.condition === 'light'
      ? 1.16
      : profile.condition === 'strong'
        ? 0.85
        : 1.0;

  const styleAreaFactor =
    profile.ridingStyle === 'speed'
      ? 0.88
      : profile.ridingStyle === 'carve'
        ? 0.96
        : profile.ridingStyle === 'glide'
          ? 1.06
          : 1.0;

  const rawIdeal = baseArea * weightFactor * skillFactor * conditionFactor * styleAreaFactor;
  const areaIdealCm2 = clamp(roundTo25(rawIdeal), 550, 2300);
  const areaMinCm2 = clamp(roundTo25(areaIdealCm2 * 0.88), 500, 2150);
  const areaMaxCm2 = clamp(roundTo25(areaIdealCm2 * 1.12), 625, 2500);

  // Target aspect ratio adjustments
  const [baseArMin, baseArMax] = BASE_AR[profile.discipline];
  let arShift = 0;
  if (profile.skillLevel === 'beginner') arShift -= 1.4;
  if (profile.skillLevel === 'advanced') arShift += 0.9;
  if (profile.ridingStyle === 'glide') arShift += 1.2;
  if (profile.ridingStyle === 'carve') arShift -= 0.7;
  if (profile.ridingStyle === 'speed') arShift += 0.5;

  const arMin = Number(clamp(baseArMin + arShift, 4.5, 12.5).toFixed(1));
  const arMax = Number(clamp(baseArMax + arShift, arMin + 1.4, 14.5).toFixed(1));
  const arMid = (arMin + arMax) / 2;

  // Wingspan from area & AR: span = sqrt(area * AR)
  const spanIdealCm = Math.round(Math.sqrt(areaIdealCm2 * arMid));

  // Mast length recommendation
  const [mMin, mIdeal, mMax] = BASE_MAST_CM[profile.discipline];
  const mastShift =
    profile.skillLevel === 'beginner'
      ? -5
      : profile.condition === 'strong'
        ? 3
        : 0;
  const mastMinCm = clamp(mMin + mastShift, 65, 95);
  const mastIdealCm = clamp(mIdeal + mastShift, 70, 100);
  const mastMaxCm = clamp(mMax + mastShift, 75, 108);

  // Mast stiffness requirement based on span, rider weight, and discipline
  let stiffnessNeeded: MastStiffness = 'standard-alloy-ok';
  let mastMaterialNote =
    'A stiff aluminum or standard carbon mast handles this span well.';
  if (spanIdealCm >= 104 || (spanIdealCm >= 96 && weight >= 88)) {
    stiffnessNeeded = 'hm-carbon-required';
    mastMaterialNote =
      'Span approaches or exceeds 100 cm: choose a high-modulus carbon mast to prevent torsional flex during pumps and turns.';
  } else if (spanIdealCm >= 88 || weight >= 90) {
    stiffnessNeeded = 'carbon-recommended';
    mastMaterialNote =
      'Standard carbon or thick-section alloy mast recommended to keep pitch and roll direct.';
  }

  let mastMaterialRecommended: MastMaterial = 'alloy';
  if (
    stiffnessNeeded === 'hm-carbon-required' ||
    profile.discipline === 'downwind' ||
    profile.discipline === 'pump' ||
    (profile.ridingStyle === 'glide' && spanIdealCm >= 100)
  ) {
    mastMaterialRecommended = 'hm-carbon';
  } else if (
    stiffnessNeeded === 'carbon-recommended' ||
    profile.skillLevel === 'advanced' ||
    (profile.discipline === 'prone' && weight >= 75)
  ) {
    mastMaterialRecommended = 'standard-carbon';
  }

  // Stabilizer area sizing scales roughly to 12%-22% of front wing area
  const stabRatioLow = profile.skillLevel === 'advanced' ? 0.12 : 0.15;
  const stabRatioHigh = profile.skillLevel === 'beginner' ? 0.22 : 0.19;
  const stabilizerRangeCm2: [number, number] = [
    clamp(Math.round((areaIdealCm2 * stabRatioLow) / 10) * 10, 120, 260),
    clamp(Math.round((areaIdealCm2 * stabRatioHigh) / 10) * 10, 150, 320),
  ];

  // Stabilizer aspect ratio range derived from discipline, skill, and riding style
  const [baseStabArMin, baseStabArMax] = BASE_STAB_AR[profile.discipline];
  let stabArShift = 0;
  if (profile.skillLevel === 'beginner') stabArShift -= 1.0;
  if (profile.skillLevel === 'advanced') stabArShift += 0.8;
  if (profile.ridingStyle === 'glide') stabArShift += 1.2;
  if (profile.ridingStyle === 'speed') stabArShift += 0.9;
  if (profile.ridingStyle === 'carve') stabArShift -= 0.8;

  const stabilizerArMin = Number(clamp(baseStabArMin + stabArShift, 5.5, 12.5).toFixed(1));
  const stabilizerArMax = Number(
    clamp(baseStabArMax + stabArShift, stabilizerArMin + 1.4, 14.5).toFixed(1),
  );

  // Target stabilizer feel
  let stabilizerFeel: RearWingFeel = 'balanced';
  if (profile.skillLevel === 'beginner') {
    stabilizerFeel = 'locked-in';
  } else if (profile.ridingStyle === 'carve') {
    stabilizerFeel = 'loose-carve';
  } else if (
    profile.ridingStyle === 'glide' ||
    profile.ridingStyle === 'speed' ||
    profile.discipline === 'downwind' ||
    profile.discipline === 'pump'
  ) {
    stabilizerFeel = 'glide-speed';
  }

  // Fuselage length guidance
  let fuselageLengthHint: FuselageLengthHint = 'standard';
  if (profile.skillLevel === 'beginner' || profile.discipline === 'pump') {
    fuselageLengthHint = 'long';
  } else if (
    profile.ridingStyle === 'carve' ||
    (profile.discipline === 'prone' && profile.skillLevel === 'advanced') ||
    profile.discipline === 'wake'
  ) {
    fuselageLengthHint = 'short';
  }

  // Concise stabilizer shim starting point (zero em dashes)
  const shimHint =
    stabilizerFeel === 'locked-in'
      ? 'Start at 0 deg neutral or +0.5 deg base shim for steady front-foot pressure and calm pitch.'
      : stabilizerFeel === 'loose-carve'
        ? 'Start at 0 deg neutral or -0.5 deg tail-down shim to loosen pitch and snap tighter turns.'
        : stabilizerFeel === 'glide-speed'
          ? 'Start at -0.5 deg to -1.0 deg de-powered tail shim to cut drag and extend glide.'
          : 'Start at 0 deg factory neutral, then try -0.5 deg if you want lighter front-foot pressure at speed.';

  // Discipline-specific board sizing guidance
  let boardGuidance = '';
  switch (profile.discipline) {
    case 'wing': {
      const volOffset =
        profile.skillLevel === 'beginner' ? 35 : profile.skillLevel === 'intermediate' ? 12 : -8;
      const vol = clamp(Math.round((weight + volOffset) / 5) * 5, 45, 145);
      boardGuidance = `${vol - 5} to ${vol + 10} L (${profile.skillLevel === 'beginner' ? 'rider weight + 35 L for non-foiling stability' : profile.skillLevel === 'intermediate' ? 'near rider weight + 10-15 L' : 'sinker or neutral volume'})`;
      break;
    }
    case 'kite': {
      const lenCm =
        profile.skillLevel === 'beginner' ? '130 to 145 cm' : profile.skillLevel === 'intermediate' ? '110 to 128 cm' : '95 to 112 cm';
      boardGuidance = `${lenCm} pocket foil board (15 to 25 L)`;
      break;
    }
    case 'wake': {
      const len =
        profile.skillLevel === 'beginner' ? '4\'6" to 5\'0" (30-42 L)' : '3\'10" to 4\'5" (18-30 L)';
      boardGuidance = `${len} wake foil board with fast-releasing rails`;
      break;
    }
    case 'prone': {
      const vol = clamp(Math.round(weight * (profile.skillLevel === 'beginner' ? 0.56 : profile.skillLevel === 'intermediate' ? 0.48 : 0.42)), 26, 56);
      boardGuidance = `${vol - 3} to ${vol + 4} L prone foil board (4'4" to 5'2")`;
      break;
    }
    case 'downwind': {
      const vol = clamp(Math.round((weight + (profile.skillLevel === 'beginner' ? 35 : 22)) / 5) * 5, 85, 150);
      boardGuidance = `${vol - 5} to ${vol + 10} L narrow downwind SUP (7'2" to 8'6", 18-20" wide)`;
      break;
    }
    case 'pump': {
      boardGuidance = '90 to 110 cm stiff, zero-flex carbon pump board (10 to 18 L)';
      break;
    }
    case 'parawing': {
      const vol = clamp(Math.round((weight + (profile.skillLevel === 'beginner' ? 20 : 8)) / 5) * 5, 60, 125);
      boardGuidance = `${vol - 5} to ${vol + 10} L mid-length board (5'8" to 6'8", 19-21" wide)`;
      break;
    }
  }

  const physicsNote =
    profile.ridingStyle === 'glide'
      ? `Prioritizing higher aspect ratio (${arMin}-${arMax}) lowers induced drag for longer glide and easier wave-to-wave pumping.`
      : profile.ridingStyle === 'carve'
        ? `Keeping aspect ratio moderate (${arMin}-${arMax}) tightens turning radius and speeds up tip-breach recovery.`
        : profile.ridingStyle === 'speed'
          ? `Trimming wing area toward ${areaMinCm2}-${areaIdealCm2} cm² with a thinner foil section raises top-end control without breach bounce.`
          : `Balancing ${areaMinCm2}-${areaMaxCm2} cm² area with ${arMin}-${arMax} AR gives predictable takeoff plus lively rail-to-rail carving.`;

  return {
    areaIdealCm2,
    areaMinCm2,
    areaMaxCm2,
    arMin,
    arMax,
    spanIdealCm,
    mastMinCm,
    mastIdealCm,
    mastMaxCm,
    mastMaterialNote,
    mastMaterialRecommended,
    stiffnessNeeded,
    stabilizerRangeCm2,
    stabilizerArMin,
    stabilizerArMax,
    stabilizerFeel,
    fuselageLengthHint,
    shimHint,
    boardGuidance,
    physicsNote,
  };
}

/**
 * Pure deterministic spec-only foil ranker.
 * Never reads buy_links, reviews, or brand identity.
 */
export function getUnifiedMatches(
  foils: Foil[],
  profile: FoilMatchProfile,
): FoilMatchResult[] {
  const target = recommendFoilSpecs(profile);
  const targetArMid = (target.arMin + target.arMax) / 2;

  const eligible = foils.filter((foil) => {
    if (!foil.active) return false;
    if (profile.construction && profile.construction !== 'all' && foil.construction !== profile.construction) {
      return false;
    }
    if (profile.ecosystem && profile.ecosystem !== 'any' && foil.ecosystem !== profile.ecosystem) {
      return false;
    }
    if (profile.budget && profile.budget < 2500 && foil.price_front_wing > profile.budget) {
      return false;
    }
    return foil.discipline_scores[profile.discipline] >= 35;
  });

  return eligible
    .map((foil) => {
      const reasons: string[] = [];

      // 1. Discipline suitability (0-32 pts)
      const discRaw = foil.discipline_scores[profile.discipline];
      const discPts = (discRaw / 100) * 32;
      if (discRaw >= 88) {
        reasons.push(`Purpose-built geometry for ${profile.discipline} foiling (${discRaw}/100)`);
      }

      // 2. Front wing area closeness to rider's physics target (0-30 pts)
      const areaDelta = foil.area_cm2 - target.areaIdealCm2;
      const areaPctOff = Math.abs(areaDelta) / target.areaIdealCm2;
      const areaPts = Math.max(0, 30 * (1 - areaPctOff / 0.45));
      if (foil.area_cm2 >= target.areaMinCm2 && foil.area_cm2 <= target.areaMaxCm2) {
        reasons.push(`${foil.area_cm2} cm² sits right inside your ${target.areaMinCm2}-${target.areaMaxCm2} cm² target window`);
      } else if (Math.abs(areaDelta) <= 220) {
        reasons.push(
          `${foil.area_cm2} cm² is close to target (${areaDelta > 0 ? '+' : ''}${areaDelta} cm² for ${areaDelta > 0 ? 'earlier lift' : 'higher top speed'})`,
        );
      }

      // 3. Aspect ratio alignment (0-16 pts)
      let arPts = 16;
      if (foil.aspect_ratio < target.arMin) {
        arPts = Math.max(0, 16 - (target.arMin - foil.aspect_ratio) * 5.2);
      } else if (foil.aspect_ratio > target.arMax) {
        arPts = Math.max(0, 16 - (foil.aspect_ratio - target.arMax) * 5.2);
      } else {
        const distFromMid = Math.abs(foil.aspect_ratio - targetArMid);
        arPts = Math.max(11, 16 - distFromMid * 1.4);
        reasons.push(`AR ${foil.aspect_ratio.toFixed(1)} matches your ${profile.ridingStyle} feel target`);
      }

      // 4. Skill & pitch stability fit (0-12 pts)
      let skillPts = foil.skill_levels.includes(profile.skillLevel) ? 10 : 3;
      if (profile.skillLevel === 'beginner' && foil.pitch_stability === 'forgiving') {
        skillPts += 2;
        reasons.push('Forgiving pitch stability for smooth progression');
      } else if (profile.skillLevel === 'advanced' && foil.pitch_stability !== 'forgiving') {
        skillPts += 2;
      } else if (profile.skillLevel === 'intermediate' && foil.pitch_stability === 'balanced') {
        skillPts += 2;
      }

      // 5. Riding style + condition envelope bonus (0-10 pts)
      let stylePts = 0;
      if (profile.ridingStyle === 'glide') {
        stylePts = (foil.pump_glide / 10) * 10;
        if (foil.pump_glide >= 9) reasons.push(`High pump and glide efficiency (${foil.pump_glide}/10)`);
      } else if (profile.ridingStyle === 'carve') {
        stylePts = ((foil.carve_turn * 0.6 + foil.breach_recovery * 0.4) / 10) * 10;
        if (foil.carve_turn >= 9) reasons.push(`Tight carving and tip-breach recovery (${foil.carve_turn}/10)`);
      } else if (profile.ridingStyle === 'speed') {
        const speedNorm = clamp((foil.top_speed_kt - 16) / 14, 0, 1);
        const thinBonus = foil.profile_thickness === 'thin' ? 2.5 : foil.profile_thickness === 'medium' ? 1 : 0;
        stylePts = Math.min(10, speedNorm * 7.5 + thinBonus);
        if (foil.top_speed_kt >= 24) reasons.push(`Fast low-drag top end (~${foil.top_speed_kt} kt)`);
      } else {
        stylePts = ((foil.pump_glide + foil.carve_turn + foil.breach_recovery) / 30) * 10;
      }

      // Weight range nudge (penalize extreme weight mismatch gently)
      let weightPenalty = 0;
      if (profile.riderWeightKg < foil.rider_weight_range_kg.min - 8) {
        weightPenalty = 6;
      } else if (profile.riderWeightKg > foil.rider_weight_range_kg.max + 8) {
        weightPenalty = 6;
      }

      const rawScore = discPts + areaPts + arPts + skillPts + stylePts - weightPenalty;
      const score = Math.round(clamp(rawScore, 0, 100));

      return {
        foil,
        score,
        reasons: reasons.slice(0, 3),
        areaDeltaCm2: areaDelta,
      };
    })
    .sort((a, b) => b.score - a.score || Math.abs(a.areaDeltaCm2) - Math.abs(b.areaDeltaCm2));
}

export function displayFitScore(score: number): number {
  return clamp(Math.round(score), 0, 99);
}

export function primaryDisciplineForFoil(foil: Foil): FoilDiscipline {
  const entries = Object.entries(foil.discipline_scores) as Array<[FoilDiscipline, number]>;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

/**
 * Picks the closest available front-wing size inside the same foil series
 * for a given rider profile.
 */
export function recommendSeriesSize(
  foil: Foil,
  profile: FoilMatchProfile,
): { recommendedCm2: number; target: FoilSizingRecommendation; note: string } {
  const target = recommendFoilSpecs(profile);
  const sorted = [...foil.available_sizes_cm2].sort((a, b) => a - b);
  let best = sorted[0];
  let bestDiff = Math.abs(best - target.areaIdealCm2);
  for (const sz of sorted) {
    const diff = Math.abs(sz - target.areaIdealCm2);
    if (diff < bestDiff) {
      best = sz;
      bestDiff = diff;
    }
  }

  const note =
    best >= target.areaMinCm2 && best <= target.areaMaxCm2
      ? `${best} cm² lands right inside your ideal ${target.areaMinCm2}-${target.areaMaxCm2} cm² window.`
      : best < target.areaMinCm2
        ? `${best} cm² is the closest size in the ${foil.series} range, running slightly smaller and faster than your ${target.areaIdealCm2} cm² target.`
        : `${best} cm² is the closest size in the ${foil.series} range, giving slightly earlier takeoff than your ${target.areaIdealCm2} cm² target.`;

  return { recommendedCm2: best, target, note };
}

/**
 * Analyzes a 2- or 3-wing foil quiver for mast/fuselage ecosystem compatibility,
 * area step spacing (overlap vs gap), and combined speed envelope.
 */
export function analyzeFoilQuiver(selectedFoils: Foil[]): QuiverAnalysis {
  const sorted = [...selectedFoils].sort((a, b) => a.area_cm2 - b.area_cm2);
  const ecosystems = Array.from(new Set(sorted.map((f) => f.ecosystem)));
  const sameEcosystem = ecosystems.length <= 1;

  const areaStepRatios: QuiverAnalysis['areaStepRatios'] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const small = sorted[i];
    const large = sorted[i + 1];
    const ratio = Number((large.area_cm2 / small.area_cm2).toFixed(2));
    const verdict: 'overlap' | 'ideal' | 'gap' =
      ratio < 1.18 ? 'overlap' : ratio > 1.7 ? 'gap' : 'ideal';
    areaStepRatios.push({
      fromModel: `${small.brand} ${small.model}`,
      toModel: `${large.brand} ${large.model}`,
      ratio,
      verdict,
    });
  }

  const maxSpan = sorted.reduce((acc, f) => Math.max(acc, f.wingspan_cm), 0);
  const requiresHmCarbon =
    maxSpan >= 104 || sorted.some((f) => f.mast_stiffness_requirement === 'hm-carbon-required');
  const recommendedMastMaterial: MastMaterial = requiresHmCarbon
    ? 'hm-carbon'
    : maxSpan >= 88 || sorted.some((f) => f.mast_stiffness_requirement === 'carbon-recommended')
      ? 'standard-carbon'
      : 'alloy';

  const mastWarning = requiresHmCarbon
    ? `Your widest wing spans ${maxSpan} cm. Pair this quiver with a high-modulus carbon mast to avoid flex on light-wind pumps.`
    : null;

  const rearWingAreaRangeCm2: [number, number] =
    sorted.length === 0
      ? [0, 0]
      : [
          Math.min(...sorted.map((f) => f.stabilizer_area_cm2)),
          Math.max(...sorted.map((f) => f.stabilizer_area_cm2)),
        ];

  const rearWingArRange: [number, number] =
    sorted.length === 0
      ? [0, 0]
      : (() => {
          const minFrontAr = Math.min(...sorted.map((f) => f.aspect_ratio));
          const maxFrontAr = Math.max(...sorted.map((f) => f.aspect_ratio));
          const low = Number(clamp(minFrontAr * 0.85, 6.2, 11.8).toFixed(1));
          const high = Number(clamp(maxFrontAr * 1.02 + 0.6, low + 1.2, 13.8).toFixed(1));
          return [low, high];
        })();

  const hasOverlap = areaStepRatios.some((s) => s.verdict === 'overlap');
  const hasGap = areaStepRatios.some((s) => s.verdict === 'gap');

  let verdict = 'Balanced wing spacing across light and strong conditions.';
  if (sorted.length < 2) {
    verdict = 'Add at least 2 front wings to analyze spacing and mast compatibility.';
  } else if (!sameEcosystem) {
    verdict = `Mixed ecosystems (${ecosystems.join(' + ')}): you will need separate masts and fuselages unless you match one ecosystem.`;
  } else if (hasOverlap) {
    verdict = 'Two wings are very close in area (ratio under 1.18x). Consider spreading sizes further apart.';
  } else if (hasGap) {
    verdict = 'Large jump in area between wings (ratio over 1.70x). You may feel a mid-condition gap.';
  } else {
    verdict = `Clean single-mast quiver on the ${ecosystems[0]} system with ideal 1.2x-1.6x size steps.`;
  }

  return {
    sameEcosystem,
    ecosystems,
    minAreaCm2: sorted[0]?.area_cm2 ?? 0,
    maxAreaCm2: sorted[sorted.length - 1]?.area_cm2 ?? 0,
    widestSpanCm: maxSpan,
    areaStepRatios,
    minStallKt: sorted.reduce((acc, f) => Math.min(acc, f.stall_speed_kt), 99),
    maxTopSpeedKt: sorted.reduce((acc, f) => Math.max(acc, f.top_speed_kt), 0),
    recommendedMastMaterial,
    requiresHmCarbon,
    rearWingArRange,
    rearWingAreaRangeCm2,
    mastWarning,
    verdict,
  };
}
