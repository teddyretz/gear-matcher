import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { getAllFoilsSync } from '../../lib/foil/getFoils';
import {
  checkMastStiffnessWarning,
  getEcosystemCatalog,
  getMastsForEcosystem,
  getRearWingsForEcosystem,
  recommendRigComponents,
} from '../../lib/foil/ecosystems';
import { primaryDisciplineForFoil, recommendFoilSpecs } from '../../lib/foil/matcher';

const foils = getAllFoilsSync();

test('every foil ecosystem has at least 1 rear wing and 1 native mast in data/ecosystems.json', () => {
  const catalog = getEcosystemCatalog();
  assert.ok(catalog.rear_wings.length >= 48, 'Expected broad rear wing coverage across ecosystems');
  assert.ok(catalog.masts.length >= 48, 'Expected broad mast coverage across ecosystems');

  const ecosystems = Array.from(new Set(foils.map((f) => f.ecosystem))).sort();
  assert.equal(ecosystems.length, 16, 'Expected 16 ecosystems across foil catalog');

  for (const eco of ecosystems) {
    const rearWings = getRearWingsForEcosystem(eco);
    const { native: nativeMasts } = getMastsForEcosystem(eco);
    assert.ok(rearWings.length >= 1, `${eco}: expected at least 1 rear wing`);
    assert.ok(nativeMasts.length >= 1, `${eco}: expected at least 1 native mast`);

    const widestInEco = Math.max(
      ...foils.filter((f) => f.ecosystem === eco).map((f) => f.wingspan_cm),
    );
    const maxNativeSpan = Math.max(
      ...nativeMasts.map((m) => m.max_recommended_front_span_cm),
    );
    assert.ok(
      maxNativeSpan >= widestInEco,
      `${eco}: widest foil (${widestInEco} cm) exceeds strongest native mast rating (${maxNativeSpan} cm)`,
    );
  }
});

test('universal aftermarket HM carbon masts (Project Cedrus, NoLimitz V2) are separated cleanly from native masts', () => {
  const { native, universal } = getMastsForEcosystem('Armstrong A+');
  assert.ok(native.every((m) => m.ecosystem === 'Armstrong A+'));
  assert.ok(universal.length >= 2);
  assert.ok(universal.some((m) => m.brand === 'Project Cedrus'));
  assert.ok(universal.some((m) => m.brand === 'NoLimitz'));
  assert.ok(universal.every((m) => m.material === 'hm-carbon'));
});

test('recommendRigComponents returns valid native rear wing, native mast, length, and MSRP for every foil', () => {
  for (const foil of foils) {
    const target = recommendFoilSpecs({
      discipline: primaryDisciplineForFoil(foil),
      riderWeightKg: 80,
      skillLevel: 'intermediate',
      condition: 'medium',
      ridingStyle: 'balanced',
    });
    const rec = recommendRigComponents(foil, target);

    assert.equal(rec.ecosystem, foil.ecosystem);
    assert.ok(rec.rearWing, `${foil.slug}: expected a recommended rear wing`);
    assert.equal(rec.rearWing.ecosystem, foil.ecosystem);
    assert.ok(rec.mast, `${foil.slug}: expected a recommended native mast`);
    assert.equal(rec.mast.ecosystem, foil.ecosystem);
    assert.ok(
      rec.mast.lengths_cm.includes(rec.mastLengthCm),
      `${foil.slug}: mastLengthCm (${rec.mastLengthCm}) must be in mast.lengths_cm`,
    );
    assert.equal(
      rec.stiffnessWarning,
      false,
      `${foil.slug}: auto-recommended native mast should clear ${foil.wingspan_cm} cm wingspan`,
    );
    assert.equal(
      rec.estimatedTotalMsrp,
      foil.price_front_wing + rec.rearWing.price_msrp + rec.mast.price_msrp,
    );
  }
});

test('stiffness warning triggers when an alloy mast is paired with a 130 cm+ span wing', () => {
  const wideFoils = foils.filter((f) => f.wingspan_cm >= 130);
  assert.ok(wideFoils.length >= 2, 'Expected at least 2 wings with 130 cm+ span in catalog');

  for (const wideFoil of wideFoils) {
    const { native } = getMastsForEcosystem(wideFoil.ecosystem);
    const alloyMast = native.find((m) => m.material === 'alloy');
    assert.ok(alloyMast, `${wideFoil.ecosystem}: expected an alloy mast option`);

    const check = checkMastStiffnessWarning(wideFoil, alloyMast);
    assert.equal(
      check.hasWarning,
      true,
      `${wideFoil.slug} (${wideFoil.wingspan_cm} cm) paired with ${alloyMast.model} (${alloyMast.max_recommended_front_span_cm} cm) must trigger stiffness warning`,
    );
    assert.ok(check.message && check.message.includes(String(wideFoil.wingspan_cm)));

    const recWithAlloy = recommendRigComponents(wideFoil, undefined, {
      overrideMast: alloyMast,
    });
    assert.equal(recWithAlloy.stiffnessWarning, true);
    assert.ok(recWithAlloy.stiffnessWarningMessage);
  }
});

test('zero em dashes in data/ecosystems.json and rig engine files', () => {
  const paths = [
    path.join(process.cwd(), 'data', 'ecosystems.json'),
    path.join(process.cwd(), 'lib', 'foil', 'ecosystems.ts'),
    path.join(process.cwd(), 'lib', 'foil', 'matcher.ts'),
    path.join(process.cwd(), 'components', 'foil', 'CompleteRigPicker.tsx'),
  ];
  for (const filePath of paths) {
    const raw = fs.readFileSync(filePath, 'utf-8');
    assert.equal(
      raw.includes('\u2014'),
      false,
      `Em dash (U+2014) found in ${path.relative(process.cwd(), filePath)}`,
    );
  }
});
