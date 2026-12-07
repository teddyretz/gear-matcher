import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { FoilSchema, type Foil } from '../../lib/foil/schema';

interface SuggestProduct {
  title: string;
  url: string;
  image?: string | null;
}

interface ShopifyVariant {
  id: number;
  title: string;
  featured_image?: { src?: string } | null;
}

interface ShopifyImage {
  id: number;
  src: string;
  alt?: string | null;
  width?: number;
  height?: number;
}

interface ShopifyProduct {
  title: string;
  handle: string;
  vendor?: string;
  product_type?: string;
  variants?: ShopifyVariant[];
  images?: ShopifyImage[];
}

const FOILS_DIR = path.join(process.cwd(), 'data', 'foils');
const IMAGES_DIR = path.join(process.cwd(), 'public', 'images', 'foils');
const TMP_DIR = path.join('/tmp', 'foil-matcher-img-fetch');
const TODAY = new Date().toISOString().slice(0, 10);

const BRAND_DOMAINS: Record<string, string[]> = {
  Armstrong: ['www.armstrongfoils.com', 'www.realwatersports.com', 'www.greenhatkiteboarding.com'],
  Axis: ['axisfoils.com', 'www.realwatersports.com', 'www.greenhatkiteboarding.com'],
  Cabrinha: ['www.cabrinha.com', 'www.greenhatkiteboarding.com', 'www.realwatersports.com', 'www.silentsports.com'],
  'Code Foils': ['www.greenhatkiteboarding.com', 'www.houstonkiteboarding.com', 'www.realwatersports.com', 'www.windance.com'],
  Duotone: ['www.realwatersports.com', 'www.greenhatkiteboarding.com', 'www.silentsports.com', 'www.windance.com', 'www.houstonkiteboarding.com', 'www.forcekiteandwake.com'],
  'F-One': ['www.realwatersports.com', 'www.greenhatkiteboarding.com', 'www.windance.com', 'www.silentsports.com'],
  Gong: ['www.gong-galaxy.com'],
  'KT Foiling': ['www.greenhatkiteboarding.com', 'www.silentsports.com', 'www.houstonkiteboarding.com', 'www.realwatersports.com', 'www.windance.com'],
  Lift: ['liftfoils.com', 'www.realwatersports.com', 'www.greenhatkiteboarding.com'],
  North: ['northkb.com', 'www.realwatersports.com', 'www.greenhatkiteboarding.com', 'www.silentsports.com'],
  Omen: ['omenfoils.com', 'www.greenhatkiteboarding.com', 'www.houstonkiteboarding.com'],
  Sabfoil: ['www.greenhatkiteboarding.com', 'www.silentsports.com', 'www.windance.com', 'www.houstonkiteboarding.com', 'www.forcekiteandwake.com'],
  Slingshot: ['www.slingshotsports.com', 'www.realwatersports.com', 'www.greenhatkiteboarding.com', 'www.windance.com'],
  Unifoil: ['www.uni-foil.com', 'www.greenhatkiteboarding.com', 'www.realwatersports.com'],
  AFS: ['www.houstonkiteboarding.com', 'www.greenhatkiteboarding.com', 'www.windance.com', 'www.forcekiteandwake.com'],
};

const NEGATIVE_KEYWORDS = [
  'stabilizer',
  'stab ',
  'rear wing',
  'back wing',
  'tail wing',
  'mast',
  'fuselage',
  'cover',
  'bag',
  'screw',
  'hardware',
  'shim',
  'adapter',
  'tee',
  'shirt',
  'hoodie',
  'belt',
  'pedal',
  'board',
  'used',
  'demo',
  'blem',
  'refurb',
  'leashes',
  'leash',
  'wing foil package',
  'complete wing foil',
];

const POSITIVE_WING_WORDS = ['front wing', 'front foil', 'frontwing', 'foil wing', 'fw ', 'fw-', 'front'];

const productCache = new Map<string, ShopifyProduct | null>();

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'FoilMatcherBot/1.0 (+https://foilmatcher.com)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function searchDomain(domain: string, query: string): Promise<SuggestProduct[]> {
  const url = `https://${domain}/search/suggest.json?q=${encodeURIComponent(query)}&resources[type]=product&resources[limit]=8`;
  const data = await fetchJson<{ resources?: { results?: { products?: SuggestProduct[] } } }>(url);
  return data?.resources?.results?.products ?? [];
}

async function fetchProductByUrl(domain: string, relUrl: string): Promise<ShopifyProduct | null> {
  const cleanPath = relUrl.split('?')[0].replace(/\/+$/, '');
  if (!cleanPath.startsWith('/products/')) return null;
  const cacheKey = `${domain}${cleanPath}`;
  if (productCache.has(cacheKey)) return productCache.get(cacheKey) ?? null;

  const data = await fetchJson<{ product?: ShopifyProduct }>(`https://${domain}${cleanPath}.json`);
  const product = data?.product ?? null;
  productCache.set(cacheKey, product);
  return product;
}

function normalizeTokens(str: string): string[] {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function extractSizeToken(foil: Foil): string {
  const match = foil.model.match(/\b(\d{3,4}[a-z]?)\b/i);
  if (match) return match[1].toLowerCase();
  return String(foil.area_cm2);
}

const DIRECT_OVERRIDES: Record<string, { domain: string; path: string }> = {
  'code-720s': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-s-series-front-wings' },
  'code-770s': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-s-series-front-wings' },
  'code-850s': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-s-series-front-wings' },
  'code-1130s': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-s-series-front-wings' },
  'code-960r': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-r-series-front-wings' },
  'code-1075r': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-r-series-front-wings' },
  'code-1250r': { domain: 'www.greenhatkiteboarding.com', path: '/products/code-r-series-front-wings' },
  'kt-atlas-1340': { domain: 'www.greenhatkiteboarding.com', path: '/products/kt-atlas-front-wing' },
  'gong-sirus-v2-xxl': { domain: 'www.gong-galaxy.com', path: '/products/gong-foil-front-wing-sirus-atmo-carbon' },
  'lift-180-hax': { domain: 'www.houstonkiteboarding.com', path: '/products/lift-180-high-aspect-x-front-wing' },
};

function scoreCandidate(foil: Foil, title: string, domain: string, isOfficial: boolean): number {
  const lower = title.toLowerCase();
  const brandLower = foil.brand.toLowerCase();
  const brandFirst = brandLower.split(/\s+/)[0];

  // Must mention brand unless searching the brand's own official store
  if (!isOfficial && !lower.includes(brandFirst)) {
    return -1000;
  }

  for (const bad of NEGATIVE_KEYWORDS) {
    if (lower.includes(bad)) {
      return -500;
    }
  }

  let score = isOfficial ? 25 : 0;

  // Reject complete kits strongly so front-wing pages win
  if (lower.includes('complete') || lower.includes('package') || lower.includes('combo') || lower.includes('kit')) {
    score -= 80;
  }

  // Positive signal for front wing
  if (POSITIVE_WING_WORDS.some((w) => lower.includes(w))) {
    score += 40;
  } else if (lower.includes('wing') || lower.includes('foil')) {
    score += 12;
  }

  // Match model & series tokens
  const modelTokens = normalizeTokens(foil.model);
  const seriesTokens = normalizeTokens(foil.series);
  const sizeToken = extractSizeToken(foil);
  const sizeDigits = sizeToken.replace(/[a-z]+$/i, '');

  let matchedModelTokens = 0;
  for (const tok of modelTokens) {
    if (tok.length === 1 && !['s', 'r', 'l', 'm', 'x'].includes(tok)) continue;
    const regex = new RegExp(`\\b${tok}\\b`, 'i');
    if (regex.test(lower) || (tok.length >= 3 && lower.includes(tok))) {
      matchedModelTokens++;
      score += tok === sizeToken || tok === sizeDigits ? 35 : 22;
    }
  }

  // Check series match
  let seriesMatched = false;
  for (const tok of seriesTokens) {
    if (tok.length <= 1 || tok === 'series' || tok === 'foil' || tok === 'foils') continue;
    if (lower.includes(tok)) {
      seriesMatched = true;
      score += 18;
    }
  }

  // Brand-specific strict disambiguation
  if (foil.brand === 'Code Foils') {
    const isR = foil.model.toUpperCase().endsWith('R');
    const isS = foil.model.toUpperCase().endsWith('S');
    if (isR && !/\br\b|\br[\s-]series|code r|\d+r\b/i.test(lower)) return -400;
    if (isS && !/\bs\b|\bs[\s-]series|code s|\d+s\b/i.test(lower)) return -400;
  }

  if (foil.brand === 'Armstrong') {
    const prefix = foil.model.split(/\s+/)[0].toLowerCase(); // ha, ma, cf, uha
    const regex = new RegExp(`\\b${prefix}\\b|\\b${prefix}\\d`, 'i');
    if (!regex.test(lower)) return -400;
  }

  if (foil.brand === 'Axis') {
    const key = foil.model.toLowerCase().includes('spitfire')
      ? 'spitfire'
      : foil.model.toLowerCase().includes('art pro')
        ? 'art pro'
        : foil.model.toLowerCase().includes('png')
          ? 'png'
          : 'bsc';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'F-One') {
    const key = foil.model.toLowerCase().includes('sk8')
      ? 'sk8'
      : foil.model.toLowerCase().includes('eagle')
        ? 'eagle'
        : foil.model.toLowerCase().includes('seven seas')
          ? 'seven seas'
          : 'gravity';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Duotone') {
    const key = foil.model.toLowerCase().includes('carve')
      ? 'carve'
      : foil.model.toLowerCase().includes('glide')
        ? 'glide'
        : 'free';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'KT Foiling') {
    const key = foil.model.toLowerCase().includes('atlas') ? 'atlas' : 'nomad';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'AFS') {
    const key = foil.model.toLowerCase().includes('silk') ? 'silk' : 'enduro';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Cabrinha') {
    const key = foil.model.toLowerCase().includes('x-series') ? 'x-series' : 'h-series';
    if (!lower.includes(key) && !lower.includes(key.replace('-', ' '))) return -400;
  }

  if (foil.brand === 'North') {
    const key = foil.model.toLowerCase().includes('sf')
      ? 'sf'
      : foil.model.toLowerCase().includes('ha')
        ? 'ha'
        : 'ma';
    const regex = new RegExp(`\\b${key}\\b|\\b${key}\\d`, 'i');
    if (!regex.test(lower)) return -400;
  }

  if (foil.brand === 'Unifoil') {
    const key = foil.model.toLowerCase().includes('evolution') ? 'evolution' : 'progression';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Omen') {
    const key = foil.model.split(/\s+/)[0].toLowerCase();
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Slingshot') {
    const key = foil.model.toLowerCase().includes('ease')
      ? 'ease'
      : foil.model.toLowerCase().includes('glide')
        ? 'glide'
        : 'kite';
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Gong') {
    const key = foil.model.split(/\s+/)[0].toLowerCase(); // curve, fluid, sirus, veloce
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Sabfoil') {
    const key = foil.model.split(/\s+/)[0].toLowerCase(); // balz, leviathan, medusa, razor
    if (!lower.includes(key)) return -400;
  }

  if (foil.brand === 'Lift') {
    const key = foil.model.toLowerCase().includes('ha-x')
      ? 'ha-x'
      : foil.model.toLowerCase().includes('vario')
        ? 'vario'
        : foil.model.toLowerCase().includes('surf')
          ? 'surf'
          : 'high aspect';
    const alt = key === 'high aspect' ? 'ha' : key;
    if (!lower.includes(key) && !new RegExp(`\\b${alt}\\b`, 'i').test(lower)) return -400;
  }

  if (matchedModelTokens === 0 && !seriesMatched) {
    return -200;
  }

  // Slight preference for realwatersports / greenhat / official domains
  if (domain.includes('realwatersports') || domain.includes('greenhat')) score += 5;

  return score;
}

function pickBestImageFromProduct(foil: Foil, product: ShopifyProduct): string | null {
  const sizeToken = extractSizeToken(foil);
  const sizeDigits = sizeToken.replace(/[a-z]+$/i, '');

  // 1. Exact variant featured image matching size
  if (product.variants?.length) {
    for (const v of product.variants) {
      const vt = v.title.toLowerCase();
      if (
        (vt.includes(sizeToken) || vt.includes(sizeDigits)) &&
        v.featured_image?.src
      ) {
        return v.featured_image.src;
      }
    }
  }

  // 2. Image filename or alt matching exact size
  if (product.images?.length) {
    for (const img of product.images) {
      const hay = `${img.src} ${img.alt ?? ''}`.toLowerCase();
      if (hay.includes(sizeToken) || hay.includes(sizeDigits)) {
        return img.src;
      }
    }
    // 3. First clean product studio image
    return product.images[0].src;
  }

  return null;
}

function buildQueries(foil: Foil): string[] {
  const brandShort = foil.brand.replace(' Foils', '').replace(' Foiling', '');
  const cleanModel = foil.model.replace(/\(.*?\)/g, '').trim();
  const sizeToken = extractSizeToken(foil);
  const seriesShort = foil.series.replace(/Series/i, '').trim();
  const queries = [
    `${brandShort} ${cleanModel} front wing`,
    `${cleanModel} front`,
    `${brandShort} ${cleanModel}`,
    `${brandShort} ${seriesShort} front wing`,
    `${seriesShort} ${sizeToken}`,
  ];
  return Array.from(new Set(queries));
}

async function downloadAndConvert(
  imageUrl: string,
  slug: string,
): Promise<{ aspect: 'studio-light' | 'transparent'; bytes: number } | null> {
  const urlClean = imageUrl.startsWith('//') ? `https:${imageUrl}` : imageUrl;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(urlClean, {
      signal: controller.signal,
      headers: { 'User-Agent': 'FoilMatcherBot/1.0 (+https://foilmatcher.com)' },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 3000) return null;

    fs.mkdirSync(TMP_DIR, { recursive: true });
    fs.mkdirSync(IMAGES_DIR, { recursive: true });

    const extMatch = urlClean.split('?')[0].match(/\.(png|jpe?g|webp|avif)$/i);
    const ext = extMatch ? extMatch[1].toLowerCase() : 'img';
    const tmpIn = path.join(TMP_DIR, `${slug}.${ext}`);
    const outWebp = path.join(IMAGES_DIR, `${slug}.webp`);
    fs.writeFileSync(tmpIn, buf);

    // Probe dimensions and pixel format
    const probeRaw = execFileSync(
      'ffprobe',
      [
        '-v',
        'error',
        '-select_streams',
        'v:0',
        '-show_entries',
        'stream=width,height,pix_fmt',
        '-of',
        'csv=p=0',
        tmpIn,
      ],
      { encoding: 'utf-8' },
    ).trim();

    const [wStr, hStr, pixFmt = ''] = probeRaw.split(',');
    const width = Number(wStr);
    const height = Number(hStr);
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 320 || height < 140) {
      return null;
    }

    const hasAlpha = pixFmt.includes('a') || pixFmt.includes('rgba') || pixFmt.includes('pal8');

    // Convert to optimized local WebP (max 900px wide, preserve transparency if present)
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        tmpIn,
        '-vf',
        "scale='min(900,iw)':-2",
        '-c:v',
        'libwebp',
        '-quality',
        '82',
        '-compression_level',
        '5',
        outWebp,
      ],
      { stdio: 'ignore' },
    );

    const bytes = fs.statSync(outWebp).size;
    if (bytes < 1500) {
      fs.unlinkSync(outWebp);
      return null;
    }

    return { aspect: hasAlpha ? 'transparent' : 'studio-light', bytes };
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function main() {
  const onlyMissing = process.argv.includes('--missing-only');
  const slugsArg = process.argv.find((a) => a.startsWith('--slugs='));
  const targetSlugs = slugsArg ? new Set(slugsArg.replace('--slugs=', '').split(',').map((s) => s.trim())) : null;
  const files = fs.readdirSync(FOILS_DIR).filter((f) => f.endsWith('.json')).sort();

  let matched = 0;
  let skipped = 0;
  const missed: string[] = [];

  for (const file of files) {
    const fullPath = path.join(FOILS_DIR, file);
    const foil = FoilSchema.parse(JSON.parse(fs.readFileSync(fullPath, 'utf-8')));

    if (targetSlugs && !targetSlugs.has(foil.slug)) {
      skipped++;
      continue;
    }

    if (onlyMissing && foil.media?.photo_url) {
      const diskPath = path.join(process.cwd(), 'public', foil.media.photo_url.replace(/^\/+/, ''));
      if (fs.existsSync(diskPath) && fs.statSync(diskPath).size > 0) {
        skipped++;
        continue;
      }
    }

    let best: {
      score: number;
      domain: string;
      url: string;
      title: string;
      fallbackImage?: string | null;
    } | null = null;

    const override = DIRECT_OVERRIDES[foil.slug];
    if (override) {
      best = {
        score: 200,
        domain: override.domain,
        url: override.path,
        title: `${foil.brand} ${foil.model} (direct)`,
      };
    } else {
      const domains = BRAND_DOMAINS[foil.brand] ?? [
        'www.realwatersports.com',
        'www.greenhatkiteboarding.com',
        'www.silentsports.com',
      ];
      const queries = buildQueries(foil);

      for (let dIdx = 0; dIdx < domains.length; dIdx++) {
        const domain = domains[dIdx];
        const isOfficial =
          dIdx === 0 &&
          !['realwatersports', 'greenhat', 'silentsports', 'windance', 'houston', 'forcekite'].some((shop) =>
            domain.includes(shop),
          );

        for (const q of queries) {
          const results = await searchDomain(domain, q);
          for (const item of results) {
            const score = scoreCandidate(foil, item.title, domain, isOfficial);
            if (score > 20 && (!best || score > best.score)) {
              best = {
                score,
                domain,
                url: item.url,
                title: item.title,
                fallbackImage: item.image,
              };
            }
          }
          if (best && best.score >= 95) break;
        }
        if (best && best.score >= 95) break;
      }
    }

    if (!best) {
      missed.push(`${foil.slug} (${foil.brand} ${foil.model})`);
      console.log(`✗ MISS  ${foil.slug}`);
      continue;
    }

    const product = await fetchProductByUrl(best.domain, best.url);
    if (product?.product_type && /board|apparel|shirt|hat|hardware/i.test(product.product_type)) {
      missed.push(`${foil.slug} (rejected product_type: ${product.product_type})`);
      console.log(`✗ TYPE  ${foil.slug} (${product.product_type})`);
      continue;
    }
    const imageUrl = (product ? pickBestImageFromProduct(foil, product) : null) ?? best.fallbackImage;
    if (!imageUrl) {
      missed.push(`${foil.slug} (${foil.brand} ${foil.model} - no image on ${best.domain})`);
      console.log(`✗ NOIMG ${foil.slug}`);
      continue;
    }

    const converted = await downloadAndConvert(imageUrl, foil.slug);
    if (!converted) {
      missed.push(`${foil.slug} (${foil.brand} ${foil.model} - download/convert failed)`);
      console.log(`✗ CONV  ${foil.slug}`);
      continue;
    }

    const cleanProductUrl = `https://${best.domain}${best.url.split('?')[0]}`;
    const updated: Foil = {
      ...foil,
      media: {
        photo_url: `/images/foils/${foil.slug}.webp`,
        photo_aspect: converted.aspect,
        photo_source_url: cleanProductUrl,
        photo_alt: `${foil.brand} ${foil.model} hydrofoil front wing`,
        verified_at: TODAY,
      },
    };

    FoilSchema.parse(updated);
    fs.writeFileSync(fullPath, `${JSON.stringify(updated, null, 2)}\n`);
    matched++;
    console.log(
      `✓ OK    ${foil.slug} (${(converted.bytes / 1024).toFixed(1)} KB, ${converted.aspect}) <- ${best.domain} [${best.title}]`,
    );
  }

  console.log('\n=== SUMMARY ===');
  console.log(`Matched: ${matched}, Skipped: ${skipped}, Missed: ${missed.length}`);
  if (missed.length > 0) {
    console.log('Missed foils:');
    for (const m of missed) console.log(`  - ${m}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
