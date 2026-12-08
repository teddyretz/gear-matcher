import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllFoilsSync } from '../../lib/foil/getFoils';
import { FOIL_SCORECARD_CATEGORIES, getFoilScorecard } from '../../lib/foil/foilScorecard';

const foils = getAllFoilsSync();
const bySlug = new Map(foils.map((f) => [f.slug, f]));

test('every foil in the expanded 75-foil catalog produces a bounded 6-axis 1-10 scorecard', () => {
  assert.ok(foils.length >= 75, `Expected >= 75 foils, got ${foils.length}`);
  for (const foil of foils) {
    const sc = getFoilScorecard(foil);
    for (const cat of FOIL_SCORECARD_CATEGORIES) {
      const v = sc.scores[cat.key];
      assert.ok(v >= 3.5 && v <= 9.8, `${foil.slug}.${cat.key} out of range: ${v}`);
    }
  }
});

test('hydrodynamic scorecard separates giant pump gliders from high-speed compact carvers', () => {
  const sirus = getFoilScorecard(bySlug.get('gong-sirus-v2-xxl')!);
  const ha680 = getFoilScorecard(bySlug.get('armstrong-ha-680')!);
  const sk8750 = getFoilScorecard(bySlug.get('f-one-sk8-750')!);
  const ma1750 = getFoilScorecard(bySlug.get('armstrong-ma-1750')!);

  assert.ok(sirus.scores.pump_glide >= 9.0);
  assert.ok(sirus.scores.takeoff > ha680.scores.takeoff + 2.5);
  assert.ok(ha680.scores.speed > sirus.scores.speed + 3.0);
  assert.ok(sk8750.scores.carve > sirus.scores.carve + 3.0);
  assert.ok(ma1750.scores.forgiveness > ha680.scores.forgiveness + 3.0);
});

test('all 6 scorecard categories have at least 3.0 points of spread across the catalog', () => {
  for (const cat of FOIL_SCORECARD_CATEGORIES) {
    const vals = foils.map((f) => getFoilScorecard(f).scores[cat.key]);
    const spread = Math.max(...vals) - Math.min(...vals);
    assert.ok(spread >= 3.0, `Expected spread >= 3.0 for ${cat.key}, got ${spread.toFixed(1)}`);
  }
});
