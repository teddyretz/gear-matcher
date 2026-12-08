import rawEcosystems from '../../data/ecosystems.json';
import {
  EcosystemCatalogSchema,
  type EcosystemCatalog,
  type Foil,
  type Mast,
  type MastMaterial,
  type RearWing,
  type RearWingFeel,
} from './schema';
import type { TargetFoilSpecs } from './matcher';

export const MATERIAL_STIFFNESS_RANK: Record<MastMaterial, number> = {
  alloy: 0,
  'standard-carbon': 1,
  'hm-carbon': 2,
};

export const MAST_MATERIAL_LABEL: Record<MastMaterial, string> = {
  alloy: 'Alloy',
  'standard-carbon': 'Standard Carbon',
  'hm-carbon': 'HM Carbon',
};

export const REAR_WING_FEEL_LABEL: Record<RearWingFeel, string> = {
  'locked-in': 'Locked-in',
  balanced: 'Balanced',
  'loose-carve': 'Loose Carve',
  'glide-speed': 'Glide / Speed',
};

let cachedCatalog: EcosystemCatalog | null = null;

/**
 * Loads and validates data/ecosystems.json through EcosystemCatalogSchema.
 */
export function getEcosystemCatalog(): EcosystemCatalog {
  if (!cachedCatalog) {
    cachedCatalog = EcosystemCatalogSchema.parse(rawEcosystems);
  }
  return cachedCatalog;
}

/**
 * Returns all native rear wings (stabilizers) for an ecosystem, sorted by area then aspect ratio.
 */
export function getRearWingsForEcosystem(ecosystem: string): RearWing[] {
  return getEcosystemCatalog()
    .rear_wings.filter((rw) => rw.ecosystem === ecosystem)
    .sort((a, b) => a.area_cm2 - b.area_cm2 || a.aspect_ratio - b.aspect_ratio);
}

/**
 * Returns native ecosystem masts and compatible universal aftermarket HM masts separately.
 */
export function getMastsForEcosystem(ecosystem: string): {
  native: Mast[];
  universal: Mast[];
} {
  const { masts } = getEcosystemCatalog();

  const native = masts
    .filter((m) => m.ecosystem === ecosystem)
    .sort(
      (a, b) =>
        MATERIAL_STIFFNESS_RANK[a.material] - MATERIAL_STIFFNESS_RANK[b.material] ||
        a.price_msrp - b.price_msrp,
    );

  const universal = masts
    .filter(
      (m) =>
        m.ecosystem === 'universal-adapter' &&
        m.compatible_ecosystems.includes(ecosystem),
    )
    .sort(
      (a, b) =>
        b.max_recommended_front_span_cm - a.max_recommended_front_span_cm ||
        a.price_msrp - b.price_msrp,
    );

  return { native, universal };
}

/**
 * Evaluates whether a mast's maximum recommended front wingspan is below the foil's span.
 */
export function checkMastStiffnessWarning(
  foil: Pick<Foil, 'wingspan_cm' | 'brand' | 'model'>,
  mast: Mast,
): { hasWarning: boolean; message: string | null } {
  if (mast.max_recommended_front_span_cm < foil.wingspan_cm) {
    return {
      hasWarning: true,
      message: `${mast.brand} ${mast.model} (${MAST_MATERIAL_LABEL[mast.material]}) is rated up to ${mast.max_recommended_front_span_cm} cm front wingspan, below the ${foil.wingspan_cm} cm span of the ${foil.brand} ${foil.model}. Upgrade to a stiffer carbon or HM carbon mast to avoid torsional flex.`,
    };
  }
  return { hasWarning: false, message: null };
}

/**
 * Picks the mast length in cm closest to the target ideal mast length.
 */
export function closestMastLength(mast: Mast, idealCm: number): number {
  let best = mast.lengths_cm[0];
  let bestDiff = Math.abs(best - idealCm);
  for (const len of mast.lengths_cm) {
    const diff = Math.abs(len - idealCm);
    if (diff < bestDiff) {
      best = len;
      bestDiff = diff;
    }
  }
  return best;
}

export interface RigComponentRecommendation {
  ecosystem: string;
  rearWing: RearWing | null;
  rearWingOptions: RearWing[];
  rearWingTargetAreaCm2: number;
  rearWingTargetArRange: [number, number];
  rearWingReason: string;
  mast: Mast | null;
  mastLengthCm: number;
  nativeMasts: Mast[];
  universalMasts: Mast[];
  stiffnessWarning: boolean;
  stiffnessWarningMessage: string | null;
  mastReason: string;
  estimatedTotalMsrp: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function desiredMaterialRankForFoil(foil: Foil, target?: TargetFoilSpecs): number {
  const foilRank =
    foil.wingspan_cm >= 104 || foil.mast_stiffness_requirement === 'hm-carbon-required'
      ? 2
      : foil.wingspan_cm >= 88 || foil.mast_stiffness_requirement === 'carbon-recommended'
        ? 1
        : 0;

  const targetRank = target ? MATERIAL_STIFFNESS_RANK[target.mastMaterialRecommended] : 0;
  return Math.max(foilRank, targetRank);
}

/**
 * Recommends the best-matched native rear wing (scored on area + AR closeness + feel),
 * best-matched native mast (scored on length + material + span stiffness),
 * universal HM mast alternatives, and stiffness warning status for a front wing.
 */
export function recommendRigComponents(
  foil: Foil,
  target?: TargetFoilSpecs,
  options?: { overrideMast?: Mast; overrideRearWing?: RearWing },
): RigComponentRecommendation {
  const rearWingOptions = getRearWingsForEcosystem(foil.ecosystem);
  const { native: nativeMasts, universal: universalMasts } = getMastsForEcosystem(foil.ecosystem);

  // Target stabilizer area blends front-wing designer spec with rider sizing target
  const targetAreaCm2 = target
    ? Math.round(
        foil.stabilizer_area_cm2 * 0.55 +
          ((target.stabilizerRangeCm2[0] + target.stabilizerRangeCm2[1]) / 2) * 0.45,
      )
    : foil.stabilizer_area_cm2;

  const derivedArLow = Number(clamp(foil.aspect_ratio * 0.82, 6.2, 11.4).toFixed(1));
  const derivedArHigh = Number(clamp(foil.aspect_ratio * 1.05 + 0.4, derivedArLow + 1.4, 13.6).toFixed(1));
  const rearWingTargetArRange: [number, number] = target
    ? [target.stabilizerArMin, target.stabilizerArMax]
    : [derivedArLow, derivedArHigh];
  const targetArMid = (rearWingTargetArRange[0] + rearWingTargetArRange[1]) / 2;

  // Score native rear wings (lower penalty = better match)
  let bestRearWing: RearWing | null = options?.overrideRearWing ?? null;
  if (!bestRearWing && rearWingOptions.length > 0) {
    const scoredRear = rearWingOptions.map((rw) => {
      const areaPenalty = (Math.abs(rw.area_cm2 - targetAreaCm2) / Math.max(targetAreaCm2, 100)) * 55;
      const arPenalty = Math.abs(rw.aspect_ratio - targetArMid) * 9;
      const feelBonus = target && rw.feel === target.stabilizerFeel ? -6 : 0;
      return { rw, penalty: areaPenalty + arPenalty + feelBonus };
    });
    scoredRear.sort((a, b) => a.penalty - b.penalty);
    bestRearWing = scoredRear[0].rw;
  }

  const rearWingReason = bestRearWing
    ? `${bestRearWing.area_cm2} cm² and AR ${bestRearWing.aspect_ratio.toFixed(1)} closely match your ${targetAreaCm2} cm² / AR ${rearWingTargetArRange[0].toFixed(1)}-${rearWingTargetArRange[1].toFixed(1)} target (${REAR_WING_FEEL_LABEL[bestRearWing.feel].toLowerCase()} feel).`
    : 'No native stabilizer listed for this ecosystem.';

  // Score native masts on length closeness, material stiffness, and span clearance
  const idealMastCm = target ? target.mastIdealCm : foil.recommended_mast_cm.ideal;
  const desiredMatRank = desiredMaterialRankForFoil(foil, target);

  let bestMast: Mast | null = options?.overrideMast ?? null;
  if (!bestMast && nativeMasts.length > 0) {
    const scoredMasts = nativeMasts.map((mast) => {
      const closestLen = closestMastLength(mast, idealMastCm);
      const lenPenalty = Math.abs(closestLen - idealMastCm) * 1.2;
      const spanInsufficientPenalty =
        mast.max_recommended_front_span_cm < foil.wingspan_cm ? 60 : 0;
      const matRank = MATERIAL_STIFFNESS_RANK[mast.material];
      const matPenalty =
        matRank < desiredMatRank
          ? (desiredMatRank - matRank) * 24
          : (matRank - desiredMatRank) * 6;
      return {
        mast,
        penalty: spanInsufficientPenalty + matPenalty + lenPenalty,
      };
    });
    scoredMasts.sort((a, b) => a.penalty - b.penalty);
    bestMast = scoredMasts[0].mast;
  }

  const mastLengthCm = bestMast ? closestMastLength(bestMast, idealMastCm) : idealMastCm;
  const stiffnessCheck = bestMast
    ? checkMastStiffnessWarning(foil, bestMast)
    : { hasWarning: false, message: null };

  const mastReason = bestMast
    ? stiffnessCheck.hasWarning
      ? stiffnessCheck.message!
      : `${MAST_MATERIAL_LABEL[bestMast.material]} at ${mastLengthCm} cm clears the ${foil.wingspan_cm} cm front wingspan (rated up to ${bestMast.max_recommended_front_span_cm} cm).`
    : 'No native mast listed for this ecosystem.';

  const estimatedTotalMsrp =
    foil.price_front_wing +
    (bestRearWing?.price_msrp ?? 0) +
    (bestMast?.price_msrp ?? 0);

  return {
    ecosystem: foil.ecosystem,
    rearWing: bestRearWing,
    rearWingOptions,
    rearWingTargetAreaCm2: targetAreaCm2,
    rearWingTargetArRange,
    rearWingReason,
    mast: bestMast,
    mastLengthCm,
    nativeMasts,
    universalMasts,
    stiffnessWarning: stiffnessCheck.hasWarning,
    stiffnessWarningMessage: stiffnessCheck.message,
    mastReason,
    estimatedTotalMsrp,
  };
}
