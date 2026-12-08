import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllFoilsSync } from '../../lib/foil/getFoils';
import { brandCollectionJsonLd, foilFaqJsonLd, foilJsonLd, SITE_URL } from '../../lib/foil/seo';

const foils = getAllFoilsSync();

test('foilJsonLd outputs valid Schema.org Product metadata', () => {
  const foil = foils[0];
  const ld = foilJsonLd(foil);
  assert.equal(ld['@type'], 'Product');
  assert.equal(ld.url, `${SITE_URL}/foil/${foil.slug}`);
  assert.equal(ld.offers.lowPrice, foil.price_front_wing);
  assert.equal(ld.offers.highPrice, foil.price_complete);
  assert.ok(ld.additionalProperty.length >= 4);
});

test('foilFaqJsonLd outputs 4 structured Q&A entries', () => {
  const foil = foils[0];
  const faq = foilFaqJsonLd(foil);
  assert.equal(faq['@type'], 'FAQPage');
  assert.equal(faq.mainEntity.length, 4);
});

test('brandCollectionJsonLd lists all foils for a brand', () => {
  const armstrong = foils.filter((f) => f.brand === 'Armstrong');
  const ld = brandCollectionJsonLd('Armstrong', armstrong);
  assert.equal(ld['@type'], 'CollectionPage');
  assert.equal(ld.mainEntity.numberOfItems, armstrong.length);
  assert.equal(ld.url, `${SITE_URL}/brand/armstrong`);
});
