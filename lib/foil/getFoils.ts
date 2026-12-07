import fs from 'fs';
import path from 'path';
import { FoilSchema, type Foil } from './schema';

const FOILS_DIR = path.join(process.cwd(), 'data', 'foils');

let cachedFoils: Foil[] | null = null;

export function getAllFoilsSync(): Foil[] {
  if (cachedFoils && process.env.NODE_ENV === 'production') {
    return cachedFoils;
  }
  if (!fs.existsSync(FOILS_DIR)) return [];
  const files = fs
    .readdirSync(FOILS_DIR)
    .filter((f) => f.endsWith('.json'))
    .sort();

  const foils: Foil[] = files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(FOILS_DIR, file), 'utf-8'));
    return FoilSchema.parse(raw);
  });

  if (process.env.NODE_ENV === 'production') {
    cachedFoils = foils;
  }
  return foils;
}

export async function getAllFoils(): Promise<Foil[]> {
  return getAllFoilsSync();
}

export async function getActiveFoils(): Promise<Foil[]> {
  return getAllFoilsSync().filter((f) => f.active);
}

export async function getFoilBySlug(slug: string): Promise<Foil | null> {
  return getAllFoilsSync().find((f) => f.slug === slug) ?? null;
}

export async function getAllBrands(): Promise<string[]> {
  return Array.from(new Set(getAllFoilsSync().map((f) => f.brand))).sort();
}

export async function getAllEcosystems(): Promise<string[]> {
  return Array.from(new Set(getAllFoilsSync().map((f) => f.ecosystem))).sort();
}
