import { z } from 'zod';

/**
 * Shared base gear schema (~75% common identity, commercial, and review contract)
 * across sports in GearMatcher. Sport-specific catalogs (kite, foil, future ski)
 * keep their domain physics and geometry fields cleanly isolated in their own
 * schema modules while sharing these core identity invariants.
 */
export const BaseSkillLevelSchema = z.enum(['beginner', 'intermediate', 'advanced']);

export const BaseGearSchema = z.object({
  id: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, 'slug must be lowercase kebab-case'),
  brand: z.string().min(1),
  model: z.string().min(1),
  year: z.number().int().min(2015).max(2030),
  discontinued: z.boolean().optional(),
  summary: z.string().min(10),
  best_for: z.string().min(4),
  price_new: z.number().min(0).max(20000).optional(),
  skill_level: z.array(BaseSkillLevelSchema).min(1),
});

export type BaseGear = z.infer<typeof BaseGearSchema>;
