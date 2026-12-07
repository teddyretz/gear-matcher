export type {
  Foil,
  FoilMedia,
  FoilDiscipline,
  SkillLevel,
  FoilConstruction,
  ProfileThickness,
  PitchStability,
  MastStiffness,
  RearWingFeel,
  RearWing,
  MastMaterial,
  Mast,
  EcosystemCatalog,
} from './schema';

import type { FoilDiscipline } from './schema';

export type ConditionLevel = 'light' | 'medium' | 'strong';
export type FoilRidingStyle = 'balanced' | 'carve' | 'glide' | 'speed';

export interface DisciplineMeta {
  key: FoilDiscipline;
  label: string;
  shortLabel: string;
  slug: string;
  tagline: string;
  conditionLabel: string;
  conditionOptions: Record<ConditionLevel, { label: string; hint: string }>;
  boardAdviceLabel: string;
}

export const DISCIPLINES: DisciplineMeta[] = [
  {
    key: 'wing',
    label: 'Wing Foil',
    shortLabel: 'Wing',
    slug: 'wing',
    tagline: 'Hand-wing freeride, swell riding, freestyle, and lightwind cruising.',
    conditionLabel: 'Typical wind',
    conditionOptions: {
      light: { label: 'Light (10-14 kt)', hint: 'Early takeoff and low-end lift' },
      medium: { label: 'Medium (15-22 kt)', hint: 'All-around daily driver speed' },
      strong: { label: 'Strong (23+ kt)', hint: 'Smaller, faster, high-wind control' },
    },
    boardAdviceLabel: 'Wing board volume',
  },
  {
    key: 'kite',
    label: 'Kite Foil',
    shortLabel: 'Kite',
    slug: 'kite',
    tagline: 'Lightwind cruising, carving swell, and high-speed upwind sessions.',
    conditionLabel: 'Typical wind',
    conditionOptions: {
      light: { label: 'Light (7-11 kt)', hint: 'Early planing on small kites' },
      medium: { label: 'Medium (12-18 kt)', hint: 'Balanced carve and cruise' },
      strong: { label: 'Strong (19+ kt)', hint: 'Compact wing for speed and swell' },
    },
    boardAdviceLabel: 'Pocket board length',
  },
  {
    key: 'wake',
    label: 'Wake / Boat Foil',
    shortLabel: 'Wake',
    slug: 'wake',
    tagline: 'Boat wake carving, pumping back to 2nd and 3rd rollers, and tow sessions.',
    conditionLabel: 'Wake size',
    conditionOptions: {
      light: { label: 'Small wake / pontoon', hint: 'Extra lift for smaller rollers' },
      medium: { label: 'Standard surf boat', hint: 'Balanced pump and surfy carve' },
      strong: { label: 'Big ballast / ocean tow', hint: 'Faster wing with high breach recovery' },
    },
    boardAdviceLabel: 'Wake foil board',
  },
  {
    key: 'prone',
    label: 'Prone Surf Foil',
    shortLabel: 'Prone Surf',
    slug: 'prone',
    tagline: 'Paddling into ocean waves, carving pocket lines, and pumping back out.',
    conditionLabel: 'Wave size',
    conditionOptions: {
      light: { label: 'Knee-waist mush', hint: 'Low stall speed and easy pump' },
      medium: { label: 'Waist-chest waves', hint: 'Fluid carving and wave linking' },
      strong: { label: 'Head-high+ swell', hint: 'Fast, loose, breach-tolerant wing' },
    },
    boardAdviceLabel: 'Prone board volume',
  },
  {
    key: 'downwind',
    label: 'Downwind / SUP Foil',
    shortLabel: 'Downwind',
    slug: 'downwind',
    tagline: 'Open-ocean bump linking, paddle-ups, and long-distance glide runs.',
    conditionLabel: 'Ocean bumps',
    conditionOptions: {
      light: { label: 'Small / flatwater paddle-up', hint: 'High span and maximum early lift' },
      medium: { label: 'Medium wind-swell (15-22 kt)', hint: 'High-aspect glide and speed match' },
      strong: { label: 'Big open-ocean runs (25+ kt)', hint: 'Fast, nimble high-aspect wing' },
    },
    boardAdviceLabel: 'Downwind SUP board',
  },
  {
    key: 'pump',
    label: 'Pump / Dock Start',
    shortLabel: 'Pump',
    slug: 'pump',
    tagline: 'Flat-water dock starts, beach starts, and endurance pumping efficiency.',
    conditionLabel: 'Run goal',
    conditionOptions: {
      light: { label: 'First dock starts / easiest lift', hint: 'Large area and forgiving stall' },
      medium: { label: '2+ min endurance pumping', hint: 'High-aspect span efficiency' },
      strong: { label: 'Fast cadence / freestyle pump', hint: 'Quicker mid-large HA wing' },
    },
    boardAdviceLabel: 'Pump board length',
  },
  {
    key: 'parawing',
    label: 'Parawing / Foil Drive',
    shortLabel: 'Parawing',
    slug: 'parawing',
    tagline: 'Stowable parawing downwinders and e-assist Foil Drive wave linking.',
    conditionLabel: 'Typical wind / swell',
    conditionOptions: {
      light: { label: 'Light (12-16 kt / small bumps)', hint: 'Early lift on mid-length boards' },
      medium: { label: 'Medium (17-24 kt / clean swell)', hint: 'Glide and surf-carve balance' },
      strong: { label: 'Strong (25+ kt / fast bumps)', hint: 'Smaller high-aspect speed control' },
    },
    boardAdviceLabel: 'Mid-length board volume',
  },
];

export const DISCIPLINE_BY_KEY: Record<FoilDiscipline, DisciplineMeta> = Object.fromEntries(
  DISCIPLINES.map((d) => [d.key, d]),
) as Record<FoilDiscipline, DisciplineMeta>;

export function brandSlug(brand: string): string {
  return brand.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
