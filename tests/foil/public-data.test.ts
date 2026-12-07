import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getAllFoilsSync } from '../../lib/foil/getFoils';
import { FOIL_MATCHUPS } from '../../lib/foil/matchups';
import { FoilSchema } from '../../lib/foil/schema';

const foils = getAllFoilsSync();

test('foil catalog has at least 40 valid, unique active foils', () => {
  assert.ok(foils.length >= 40, `Expected >= 40 foils, got ${foils.length}`);
  const slugs = new Set(foils.map((f) => f.slug));
  assert.equal(slugs.size, foils.length, 'Duplicate foil slugs detected');
  for (const f of foils) {
    assert.doesNotThrow(() => FoilSchema.parse(f));
  }
});

test('all curated FOIL_MATCHUPS reference real foil slugs and contain zero em dashes', () => {
  const slugSet = new Set(foils.map((f) => f.slug));
  for (const m of FOIL_MATCHUPS) {
    assert.ok(slugSet.has(m.foilA), `Missing foilA slug: ${m.foilA}`);
    assert.ok(slugSet.has(m.foilB), `Missing foilB slug: ${m.foilB}`);
    assert.equal(m.angle.includes('\u2014'), false, `Em dash found in matchup ${m.slug}`);
  }
});

test('zero em dashes across all data/foils JSON files', () => {
  const dir = path.join(process.cwd(), 'data', 'foils');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
  for (const file of files) {
    const raw = fs.readFileSync(path.join(dir, file), 'utf-8');
    assert.equal(raw.includes('\u2014'), false, `Em dash found in ${file}`);
  }
});

test('foil product photos exist locally on disk and cover the catalog', () => {
  let withPhoto = 0;
  for (const foil of foils) {
    if (foil.media?.photo_url) {
      withPhoto++;
      assert.ok(foil.media.photo_url.startsWith('/images/foils/'), `Unexpected photo path for ${foil.slug}`);
      const diskPath = path.join(process.cwd(), 'public', foil.media.photo_url.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(diskPath), `Missing image file on disk: ${diskPath}`);
      assert.ok(fs.statSync(diskPath).size > 1500, `Image file too small: ${diskPath}`);
    }
  }
  assert.ok(withPhoto >= 65, `Expected >= 65 foils with verified local photos, got ${withPhoto}/${foils.length}`);
});
