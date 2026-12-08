import fs from 'fs';
import path from 'path';
import { EcosystemCatalogSchema, FoilSchema } from '../../lib/foil/schema';

const FOILS_DIR = path.join(process.cwd(), 'data', 'foils');
const ECOSYSTEMS_FILE = path.join(process.cwd(), 'data', 'ecosystems.json');

if (!fs.existsSync(FOILS_DIR)) {
  console.error('Missing data/foils directory.');
  process.exit(1);
}

const files = fs.readdirSync(FOILS_DIR).filter((f) => f.endsWith('.json')).sort();
if (files.length === 0) {
  console.error('No foil JSON files found in data/foils.');
  process.exit(1);
}

const seenSlugs = new Set<string>();
const usedEcosystems = new Map<string, number>();
let errors = 0;

for (const file of files) {
  const fullPath = path.join(FOILS_DIR, file);
  try {
    const raw = fs.readFileSync(fullPath, 'utf-8');
    if (raw.includes('\u2014')) {
      console.error(`Em dash found in ${file}`);
      errors++;
    }
    const parsed = FoilSchema.parse(JSON.parse(raw));
    if (`${parsed.slug}.json` !== file) {
      console.error(`Filename mismatch: ${file} vs slug ${parsed.slug}`);
      errors++;
    }
    if (seenSlugs.has(parsed.slug)) {
      console.error(`Duplicate slug: ${parsed.slug}`);
      errors++;
    }
    seenSlugs.add(parsed.slug);
    const prevMaxSpan = usedEcosystems.get(parsed.ecosystem) ?? 0;
    usedEcosystems.set(parsed.ecosystem, Math.max(prevMaxSpan, parsed.wingspan_cm));

    if (parsed.media?.photo_url.startsWith('/')) {
      const diskPath = path.join(process.cwd(), 'public', parsed.media.photo_url.replace(/^\/+/, ''));
      if (!fs.existsSync(diskPath) || fs.statSync(diskPath).size === 0) {
        console.error(`Missing or empty foil photo for ${file}: ${parsed.media.photo_url}`);
        errors++;
      }
    }
  } catch (err) {
    console.error(`Validation failed for ${file}:`, err);
    errors++;
  }
}

// Validate data/ecosystems.json
let rearWingCount = 0;
let mastCount = 0;
if (!fs.existsSync(ECOSYSTEMS_FILE)) {
  console.error('Missing data/ecosystems.json.');
  errors++;
} else {
  try {
    const rawEco = fs.readFileSync(ECOSYSTEMS_FILE, 'utf-8');
    if (rawEco.includes('\u2014')) {
      console.error('Em dash found in data/ecosystems.json');
      errors++;
    }
    const catalog = EcosystemCatalogSchema.parse(JSON.parse(rawEco));
    rearWingCount = catalog.rear_wings.length;
    mastCount = catalog.masts.length;

    const seenRearIds = new Set<string>();
    for (const rw of catalog.rear_wings) {
      if (seenRearIds.has(rw.id)) {
        console.error(`Duplicate rear wing id: ${rw.id}`);
        errors++;
      }
      seenRearIds.add(rw.id);
    }

    const seenMastIds = new Set<string>();
    for (const m of catalog.masts) {
      if (seenMastIds.has(m.id)) {
        console.error(`Duplicate mast id: ${m.id}`);
        errors++;
      }
      seenMastIds.add(m.id);
    }

    for (const [eco, maxSpanCm] of Array.from(usedEcosystems.entries()).sort((a, b) =>
      a[0].localeCompare(b[0]),
    )) {
      const rws = catalog.rear_wings.filter((rw) => rw.ecosystem === eco);
      const nativeMasts = catalog.masts.filter((m) => m.ecosystem === eco);
      if (rws.length === 0) {
        console.error(`Ecosystem "${eco}" has zero rear wings in data/ecosystems.json`);
        errors++;
      }
      if (nativeMasts.length === 0) {
        console.error(`Ecosystem "${eco}" has zero native masts in data/ecosystems.json`);
        errors++;
      } else {
        const maxMastSpan = Math.max(...nativeMasts.map((m) => m.max_recommended_front_span_cm));
        if (maxMastSpan < maxSpanCm) {
          console.error(
            `Ecosystem "${eco}" widest foil (${maxSpanCm} cm) exceeds max native mast rating (${maxMastSpan} cm)`,
          );
          errors++;
        }
      }
    }
  } catch (err) {
    console.error('Validation failed for data/ecosystems.json:', err);
    errors++;
  }
}

if (errors > 0) {
  process.exit(1);
}

console.log(
  `✓ ${files.length} foil file(s) validated + ${rearWingCount} rear wings & ${mastCount} masts across ${usedEcosystems.size} ecosystems`,
);
