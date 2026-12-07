import { z } from 'zod';

export const FoilDisciplineSchema = z.enum([
  'kite',
  'wing',
  'wake',
  'prone',
  'downwind',
  'pump',
  'parawing',
]);

export const SkillLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const FoilConstructionSchema = z.enum([
  'fiberglass-carbon',
  'carbon',
  'high-modulus-carbon',
]);

export const ProfileThicknessSchema = z.enum(['thin', 'medium', 'thick']);

export const PitchStabilitySchema = z.enum(['forgiving', 'balanced', 'loose']);

export const MastStiffnessSchema = z.enum([
  'standard-alloy-ok',
  'carbon-recommended',
  'hm-carbon-required',
]);

export const MastMountSchema = z.enum(['us-track-90mm', 'tuttle', 'both']);

export const BuyLinkSchema = z.object({
  retailer: z.string().min(1),
  url: z.string().url(),
  region: z.string().default('US'),
});

export const FoilMediaSchema = z.object({
  photo_url: z.string().min(1),
  photo_aspect: z.enum(['studio-light', 'studio-dark', 'transparent', 'action']).default('studio-light'),
  photo_source_url: z.string().url(),
  photo_alt: z.string().min(10),
  verified_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const FoilSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  series: z.string().min(1),
  year: z.number().int().min(2022).max(2027),
  active: z.boolean().default(true),
  ecosystem: z.string().min(1),
  mast_mount_type: MastMountSchema,
  price_front_wing: z.number().int().positive(),
  price_complete: z.number().int().positive(),

  // Hydrodynamic geometry
  area_cm2: z.number().int().min(400).max(2800),
  wingspan_cm: z.number().min(55).max(160),
  aspect_ratio: z.number().min(3.5).max(17),
  chord_cm: z.number().min(8).max(32),
  profile_thickness: ProfileThicknessSchema,
  construction: FoilConstructionSchema,
  recommended_mast_cm: z.object({
    min: z.number().int().min(60).max(110),
    ideal: z.number().int().min(65).max(110),
    max: z.number().int().min(70).max(120),
  }),
  mast_stiffness_requirement: MastStiffnessSchema,
  stabilizer_area_cm2: z.number().int().min(100).max(360),
  available_sizes_cm2: z.array(z.number().int().positive()).min(1),

  // Performance envelope & handling
  stall_speed_kt: z.number().min(4).max(15),
  top_speed_kt: z.number().min(12).max(36),
  pump_glide: z.number().int().min(1).max(10),
  carve_turn: z.number().int().min(1).max(10),
  breach_recovery: z.number().int().min(1).max(10),
  pitch_stability: PitchStabilitySchema,
  rider_weight_range_kg: z.object({
    min: z.number().int().min(35).max(140),
    max: z.number().int().min(50).max(150),
  }),
  skill_levels: z.array(SkillLevelSchema).min(1),
  discipline_scores: z.object({
    kite: z.number().int().min(0).max(100),
    wing: z.number().int().min(0).max(100),
    wake: z.number().int().min(0).max(100),
    prone: z.number().int().min(0).max(100),
    downwind: z.number().int().min(0).max(100),
    pump: z.number().int().min(0).max(100),
    parawing: z.number().int().min(0).max(100),
  }),

  // Editorial notes (zero em dashes, never used in scoring)
  summary: z.string().min(20),
  strengths: z.array(z.string().min(4)).min(2),
  tradeoffs: z.array(z.string().min(4)).min(1),
  ideal_for: z.string().min(10),
  buy_links: z.array(BuyLinkSchema).default([]),
  media: FoilMediaSchema.optional(),
});

export const RearWingFeelSchema = z.enum([
  'locked-in',
  'balanced',
  'loose-carve',
  'glide-speed',
]);

export const RearWingSchema = z.object({
  id: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  ecosystem: z.string().min(1),
  area_cm2: z.number().int().min(90).max(360),
  aspect_ratio: z.number().min(4.5).max(16),
  wingspan_cm: z.number().min(22).max(58),
  feel: RearWingFeelSchema,
  price_msrp: z.number().int().positive(),
});

export const MastMaterialSchema = z.enum([
  'alloy',
  'standard-carbon',
  'hm-carbon',
]);

export const MastSchema = z.object({
  id: z.string().min(1),
  brand: z.string().min(1),
  model: z.string().min(1),
  ecosystem: z.string().min(1),
  compatible_ecosystems: z.array(z.string().min(1)).default([]),
  lengths_cm: z.array(z.number().int().min(55).max(120)).min(1),
  material: MastMaterialSchema,
  chord_mm: z.number().min(90).max(170).optional(),
  thickness_mm: z.number().min(10).max(22).optional(),
  max_recommended_front_span_cm: z.number().min(85).max(165),
  price_msrp: z.number().int().positive(),
});

export const EcosystemCatalogSchema = z.object({
  rear_wings: z.array(RearWingSchema).min(1),
  masts: z.array(MastSchema).min(1),
});

export type Foil = z.infer<typeof FoilSchema>;
export type FoilMedia = z.infer<typeof FoilMediaSchema>;
export type FoilDiscipline = z.infer<typeof FoilDisciplineSchema>;
export type SkillLevel = z.infer<typeof SkillLevelSchema>;
export type FoilConstruction = z.infer<typeof FoilConstructionSchema>;
export type ProfileThickness = z.infer<typeof ProfileThicknessSchema>;
export type PitchStability = z.infer<typeof PitchStabilitySchema>;
export type MastStiffness = z.infer<typeof MastStiffnessSchema>;
export type RearWingFeel = z.infer<typeof RearWingFeelSchema>;
export type RearWing = z.infer<typeof RearWingSchema>;
export type MastMaterial = z.infer<typeof MastMaterialSchema>;
export type Mast = z.infer<typeof MastSchema>;
export type EcosystemCatalog = z.infer<typeof EcosystemCatalogSchema>;
