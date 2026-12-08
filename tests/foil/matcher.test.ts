import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getAllFoilsSync } from '../../lib/foil/getFoils';
import {
  analyzeFoilQuiver,
  getUnifiedMatches,
  recommendFoilSpecs,
  recommendSeriesSize,
} from '../../lib/foil/matcher';
import { DISCIPLINES, type FoilDiscipline } from '../../lib/foil/types';

const foils = getAllFoilsSync();

test('recommendFoilSpecs scales front-wing area monotonically with rider weight across all 7 disciplines', () => {
  for (const d of DISCIPLINES) {
    const light = recommendFoilSpecs({
      discipline: d.key,
      riderWeightKg: 60,
      skillLevel: 'intermediate',
      condition: 'medium',
      ridingStyle: 'balanced',
    });
    const heavy = recommendFoilSpecs({
      discipline: d.key,
      riderWeightKg: 100,
      skillLevel: 'intermediate',
      condition: 'medium',
      ridingStyle: 'balanced',
    });
    assert.ok(
      heavy.areaIdealCm2 > light.areaIdealCm2,
      `${d.key}: expected 100 kg (${heavy.areaIdealCm2}) > 60 kg (${light.areaIdealCm2})`,
    );
    assert.ok(light.areaMinCm2 < light.areaIdealCm2 && light.areaIdealCm2 < light.areaMaxCm2);
    assert.ok(light.arMin < light.arMax);
    assert.ok(light.spanIdealCm > 60 && light.spanIdealCm < 200);
    assert.ok(light.boardGuidance.length > 10);
  }
});

test('recommendFoilSpecs gives larger area & lower AR to beginners than advanced riders', () => {
  const beg = recommendFoilSpecs({
    discipline: 'wing',
    riderWeightKg: 80,
    skillLevel: 'beginner',
    condition: 'medium',
    ridingStyle: 'balanced',
  });
  const adv = recommendFoilSpecs({
    discipline: 'wing',
    riderWeightKg: 80,
    skillLevel: 'advanced',
    condition: 'medium',
    ridingStyle: 'balanced',
  });
  assert.ok(beg.areaIdealCm2 > adv.areaIdealCm2);
  assert.ok(beg.arMax < adv.arMax);
});

test('recommendFoilSpecs requires HM carbon mast for wide downwind / pump spans', () => {
  const pump = recommendFoilSpecs({
    discipline: 'pump',
    riderWeightKg: 90,
    skillLevel: 'intermediate',
    condition: 'medium',
    ridingStyle: 'glide',
  });
  assert.equal(pump.stiffnessNeeded, 'hm-carbon-required');
});

test('getUnifiedMatches returns relevant high-scoring foils for every discipline persona', () => {
  const personas: Array<{ discipline: FoilDiscipline; weight: number; skill: 'beginner' | 'intermediate' | 'advanced'; style: 'balanced' | 'carve' | 'glide' | 'speed' }> = [
    { discipline: 'wing', weight: 80, skill: 'intermediate', style: 'balanced' },
    { discipline: 'kite', weight: 75, skill: 'intermediate', style: 'carve' },
    { discipline: 'wake', weight: 82, skill: 'beginner', style: 'carve' },
    { discipline: 'prone', weight: 74, skill: 'advanced', style: 'carve' },
    { discipline: 'downwind', weight: 80, skill: 'advanced', style: 'glide' },
    { discipline: 'pump', weight: 78, skill: 'intermediate', style: 'glide' },
    { discipline: 'parawing', weight: 80, skill: 'intermediate', style: 'glide' },
  ];

  for (const p of personas) {
    const matches = getUnifiedMatches(foils, {
      discipline: p.discipline,
      riderWeightKg: p.weight,
      skillLevel: p.skill,
      condition: 'medium',
      ridingStyle: p.style,
    });
    assert.ok(matches.length >= 3, `${p.discipline}: expected at least 3 matches, got ${matches.length}`);
    assert.ok(matches[0].score >= 75, `${p.discipline}: expected top score >= 75, got ${matches[0].score}`);
    assert.ok(
      matches[0].foil.discipline_scores[p.discipline] >= 75,
      `${p.discipline}: expected top match to have strong discipline score`,
    );
  }
});

test('recommendSeriesSize picks closest available size in the same series', () => {
  const ha880 = foils.find((f) => f.slug === 'armstrong-ha-880');
  assert.ok(ha880);
  const res = recommendSeriesSize(ha880, {
    discipline: 'wing',
    riderWeightKg: 82,
    skillLevel: 'intermediate',
    condition: 'medium',
    ridingStyle: 'glide',
  });
  assert.ok(ha880.available_sizes_cm2.includes(res.recommendedCm2));
});

test('analyzeFoilQuiver detects shared vs mixed ecosystems and overlap/ideal/gap spacing', () => {
  const ha880 = foils.find((f) => f.slug === 'armstrong-ha-880')!;
  const ha1080 = foils.find((f) => f.slug === 'armstrong-ha-1080')!;
  const code850s = foils.find((f) => f.slug === 'code-850s')!;
  assert.ok(ha880 && ha1080 && code850s);

  const clean = analyzeFoilQuiver([ha880, ha1080]);
  assert.equal(clean.sameEcosystem, true);
  assert.equal(clean.areaStepRatios[0].verdict, 'ideal');

  const mixed = analyzeFoilQuiver([ha880, code850s]);
  assert.equal(mixed.sameEcosystem, false);
  assert.equal(mixed.areaStepRatios[0].verdict, 'overlap');
});

test('recommendFoilSpecs produces valid stabilizer AR range, feel, fuselage hint, and zero-em-dash shim hint', () => {
  const skills = ['beginner', 'intermediate', 'advanced'] as const;
  const styles = ['balanced', 'carve', 'glide', 'speed'] as const;

  for (const d of DISCIPLINES) {
    for (const skillLevel of skills) {
      for (const ridingStyle of styles) {
        const rec = recommendFoilSpecs({
          discipline: d.key,
          riderWeightKg: 80,
          skillLevel,
          condition: 'medium',
          ridingStyle,
        });
        assert.ok(
          rec.stabilizerArMin < rec.stabilizerArMax,
          `${d.key}/${skillLevel}/${ridingStyle}: expected stabilizerArMin (${rec.stabilizerArMin}) < stabilizerArMax (${rec.stabilizerArMax})`,
        );
        assert.ok(rec.stabilizerArMin >= 5.5 && rec.stabilizerArMax <= 14.5);
        assert.ok(['locked-in', 'balanced', 'loose-carve', 'glide-speed'].includes(rec.stabilizerFeel));
        assert.ok(['short', 'standard', 'long'].includes(rec.fuselageLengthHint));
        assert.ok(rec.shimHint.length > 15);
        assert.equal(rec.shimHint.includes('\u2014'), false, 'shimHint must not contain em dashes');
      }
    }
  }
});

test('mastMaterialRecommended is monotonic across disciplines and rider weights', () => {
  const rank = { alloy: 0, 'standard-carbon': 1, 'hm-carbon': 2 } as const;

  const kiteLight = recommendFoilSpecs({
    discipline: 'kite',
    riderWeightKg: 70,
    skillLevel: 'beginner',
    condition: 'medium',
    ridingStyle: 'balanced',
  });
  const wingMid = recommendFoilSpecs({
    discipline: 'wing',
    riderWeightKg: 80,
    skillLevel: 'intermediate',
    condition: 'medium',
    ridingStyle: 'balanced',
  });
  const downwindMid = recommendFoilSpecs({
    discipline: 'downwind',
    riderWeightKg: 80,
    skillLevel: 'intermediate',
    condition: 'medium',
    ridingStyle: 'glide',
  });
  const pumpMid = recommendFoilSpecs({
    discipline: 'pump',
    riderWeightKg: 80,
    skillLevel: 'intermediate',
    condition: 'medium',
    ridingStyle: 'glide',
  });

  assert.equal(kiteLight.mastMaterialRecommended, 'alloy');
  assert.equal(downwindMid.mastMaterialRecommended, 'hm-carbon');
  assert.equal(pumpMid.mastMaterialRecommended, 'hm-carbon');
  assert.ok(
    rank[kiteLight.mastMaterialRecommended] <= rank[wingMid.mastMaterialRecommended] &&
      rank[wingMid.mastMaterialRecommended] <= rank[downwindMid.mastMaterialRecommended] &&
      rank[downwindMid.mastMaterialRecommended] <= rank[pumpMid.mastMaterialRecommended],
    'Expected mastMaterialRecommended rank to increase from kite -> wing -> downwind -> pump',
  );

  for (const d of DISCIPLINES) {
    const light = recommendFoilSpecs({
      discipline: d.key,
      riderWeightKg: 55,
      skillLevel: 'intermediate',
      condition: 'medium',
      ridingStyle: 'balanced',
    });
    const heavy = recommendFoilSpecs({
      discipline: d.key,
      riderWeightKg: 105,
      skillLevel: 'intermediate',
      condition: 'medium',
      ridingStyle: 'balanced',
    });
    assert.ok(
      rank[light.mastMaterialRecommended] <= rank[heavy.mastMaterialRecommended],
      `${d.key}: expected heavier rider mast material (${heavy.mastMaterialRecommended}) >= lighter rider (${light.mastMaterialRecommended})`,
    );
  }
});

test('analyzeFoilQuiver reports mast material, HM carbon requirement, and rear-wing AR range', () => {
  const ha880 = foils.find((f) => f.slug === 'armstrong-ha-880')!;
  const ha1080 = foils.find((f) => f.slug === 'armstrong-ha-1080')!;
  const res = analyzeFoilQuiver([ha880, ha1080]);
  assert.equal(res.requiresHmCarbon, true);
  assert.equal(res.recommendedMastMaterial, 'hm-carbon');
  assert.ok(res.rearWingArRange[0] < res.rearWingArRange[1]);
  assert.ok(res.rearWingAreaRangeCm2[0] <= res.rearWingAreaRangeCm2[1]);
});

test('scoring engine purity: lib/matcher.ts never reads commercial or media fields', () => {
  const matcherSrc = fs
    .readFileSync(path.join(process.cwd(), 'lib', 'foil', 'matcher.ts'), 'utf-8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
  assert.equal(matcherSrc.includes('buy_links'), false, 'lib/matcher.ts must never reference buy_links');
  assert.equal(matcherSrc.includes('photo_url'), false, 'lib/matcher.ts must never reference photo_url');
  assert.equal(matcherSrc.includes('.media'), false, 'lib/matcher.ts must never reference foil.media');
});
