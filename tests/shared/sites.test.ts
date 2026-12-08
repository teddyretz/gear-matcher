import test from 'node:test';
import assert from 'node:assert/strict';
import {
  inferSiteFromPath,
  isPreviewHost,
  resolveSiteFromHost,
  SITES,
  stripSitePrefix,
} from '../../lib/shared/sites';

test('resolveSiteFromHost maps production and www domains cleanly', () => {
  assert.equal(resolveSiteFromHost('findmykite.com'), 'kite');
  assert.equal(resolveSiteFromHost('www.findmykite.com'), 'kite');
  assert.equal(resolveSiteFromHost('FINDMYKITE.COM:443'), 'kite');
  assert.equal(resolveSiteFromHost('kitematch.com'), 'kite');
  assert.equal(resolveSiteFromHost('www.kitematch.com'), 'kite');
  assert.equal(resolveSiteFromHost('foilmatcher.com'), 'foil');
  assert.equal(resolveSiteFromHost('www.foilmatcher.com'), 'foil');
  assert.equal(resolveSiteFromHost('foil.localhost:3000'), 'foil');
  assert.equal(resolveSiteFromHost('kite.localhost:3000'), 'kite');
});

test('resolveSiteFromHost returns null for generic localhost and Vercel preview hosts', () => {
  assert.equal(resolveSiteFromHost('localhost:3000'), null);
  assert.equal(resolveSiteFromHost('127.0.0.1:3000'), null);
  assert.equal(resolveSiteFromHost('gear-matcher-git-main-teddyretz.vercel.app'), null);
  assert.equal(isPreviewHost('localhost:3000'), true);
  assert.equal(isPreviewHost('gear-matcher.vercel.app'), true);
  assert.equal(isPreviewHost('findmykite.com'), false);
  assert.equal(isPreviewHost('foilmatcher.com'), false);
});

test('inferSiteFromPath detects sport-specific routes for preview fallback', () => {
  assert.equal(inferSiteFromPath('/foils'), 'foil');
  assert.equal(inferSiteFromPath('/foils/wing'), 'foil');
  assert.equal(inferSiteFromPath('/foil/armstrong-ma-1000'), 'foil');
  assert.equal(inferSiteFromPath('/kites'), 'kite');
  assert.equal(inferSiteFromPath('/kites/big-air'), 'kite');
  assert.equal(inferSiteFromPath('/kite/duotone-evo-sls-2026'), 'kite');
  assert.equal(inferSiteFromPath('/deals'), 'kite');
  assert.equal(inferSiteFromPath('/compare'), null);
  assert.equal(inferSiteFromPath('/quiver'), null);
});

test('stripSitePrefix normalizes internal site-rewritten paths for nav matching', () => {
  assert.equal(stripSitePrefix('/sites/kite'), '/');
  assert.equal(stripSitePrefix('/sites/kite/kites'), '/kites');
  assert.equal(stripSitePrefix('/sites/foil'), '/');
  assert.equal(stripSitePrefix('/sites/foil/foils/wing'), '/foils/wing');
  assert.equal(stripSitePrefix('/compare'), '/compare');
});

test('site registry maintains distinct canonical URLs for FindMyKite and FoilMatcher', () => {
  assert.notEqual(SITES.kite.url, SITES.foil.url);
  assert.equal(SITES.kite.domain, 'findmykite.com');
  assert.equal(SITES.foil.domain, 'foilmatcher.com');
});
