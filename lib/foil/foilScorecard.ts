import type { Foil } from './types';

export type FoilScoreKey =
  | 'takeoff'
  | 'pump_glide'
  | 'carve'
  | 'speed'
  | 'breach'
  | 'forgiveness';

export type FoilCategoryScores = Record<FoilScoreKey, number>;

export interface FoilScoreMeta {
  key: FoilScoreKey;
  label: string;
  description: string;
}

export const FOIL_SCORECARD_CATEGORIES: FoilScoreMeta[] = [
  {
    key: 'takeoff',
    label: 'Takeoff & Low-End',
    description: 'Early lift, low stall speed, and marginal wind or wave starts.',
  },
  {
    key: 'pump_glide',
    label: 'Pump & Glide',
    description: 'Efficiency between bumps, wave linking, and flat-water dock starts.',
  },
  {
    key: 'carve',
    label: 'Carve & Turning',
    description: 'Rail-to-rail roll agility and tight pocket turns.',
  },
  {
    key: 'speed',
    label: 'Top-End Speed',
    description: 'High-speed drag reduction and open-ocean bump tracking.',
  },
  {
    key: 'breach',
    label: 'Breach Recovery',
    description: 'Tip ventilation control and smooth re-entry after breaches.',
  },
  {
    key: 'forgiveness',
    label: 'Progression & Stability',
    description: 'Predictable pitch stability and approachable stall behavior.',
  },
];

export interface ResolvedFoilScorecard {
  scores: FoilCategoryScores;
  overall: number;
  sourceLabel: string;
  sourceDetail: string;
}

function clamp10(v: number): number {
  return Math.round(Math.max(3.5, Math.min(9.8, v)) * 10) / 10;
}

/**
 * Pure deterministic 1.0-10.0 hydrofoil scorecard derived strictly from published
 * hydrodynamic geometry and performance envelope specs (zero commercial bias).
 */
export function getFoilScorecard(foil: Foil): ResolvedFoilScorecard {
  // 1. Takeoff & Low-End: lower stall speed + larger area + thicker section lift earlier
  const stallNorm = (10.5 - foil.stall_speed_kt) / 5.5; // ~0 at 10.5kt, ~1 at 5kt
  const areaNorm = Math.min(1, Math.max(0, (foil.area_cm2 - 600) / 1100));
  const thicknessBoost =
    foil.profile_thickness === 'thick' ? 0.55 : foil.profile_thickness === 'medium' ? 0.15 : -0.3;
  const takeoff = clamp10(4.2 + stallNorm * 3.4 + areaNorm * 1.9 + thicknessBoost);

  // 2. Pump & Glide: pump_glide rating + aspect ratio + wingspan efficiency
  const arNorm = Math.min(1, Math.max(0, (foil.aspect_ratio - 5) / 8.5));
  const pump_glide = clamp10(2.4 + foil.pump_glide * 0.56 + arNorm * 1.8);

  // 3. Carve & Turning: carve_turn rating + tighter span agility bonus
  const spanPenalty = Math.max(0, (foil.wingspan_cm - 95) * 0.035);
  const carve = clamp10(2.6 + foil.carve_turn * 0.67 - spanPenalty + (foil.aspect_ratio < 9 ? 0.35 : 0));

  // 4. Top-End Speed: top_speed_kt + thin profile + HM carbon stiffness
  const speedNorm = Math.min(1, Math.max(0, (foil.top_speed_kt - 16) / 14));
  const speed = clamp10(
    4.0 +
      speedNorm * 4.5 +
      (foil.profile_thickness === 'thin' ? 0.75 : foil.profile_thickness === 'thick' ? -0.5 : 0.15) +
      (foil.construction === 'high-modulus-carbon' ? 0.35 : 0),
  );

  // 5. Breach Recovery: breach_recovery rating + pitch stability - ultra-wide span ventilation penalty
  const wideSpanBreachPenalty = Math.max(0, (foil.wingspan_cm - 105) * 0.028);
  const breach = clamp10(
    1.6 +
      foil.breach_recovery * 0.78 +
      (foil.pitch_stability === 'forgiving' ? 0.35 : foil.pitch_stability === 'loose' ? -0.3 : 0.1) -
      wideSpanBreachPenalty,
  );

  // 6. Progression & Forgiveness: pitch stability + skill levels + stall forgiveness
  const hasBeginner = foil.skill_levels.includes('beginner');
  const advancedOnly = foil.skill_levels.length === 1 && foil.skill_levels[0] === 'advanced';
  const forgiveness = clamp10(
    6.4 +
      (foil.pitch_stability === 'forgiving' ? 1.7 : foil.pitch_stability === 'balanced' ? 0.45 : -0.95) +
      (hasBeginner ? 1.1 : 0) +
      (advancedOnly ? -1.4 : 0) +
      (foil.stall_speed_kt <= 6.8 ? 0.35 : -0.25),
  );

  const scores: FoilCategoryScores = {
    takeoff,
    pump_glide,
    carve,
    speed,
    breach,
    forgiveness,
  };

  const overall =
    Math.round(
      ((takeoff + pump_glide + carve + speed + breach + forgiveness) / 6) * 10,
    ) / 10;

  return {
    scores,
    overall,
    sourceLabel: 'Estimated from Hydrodynamic Specs',
    sourceDetail:
      'Derived deterministically from front-wing area, wingspan, aspect ratio, profile thickness, stall/top speed, and pitch stability on a 1-10 scale.',
  };
}
