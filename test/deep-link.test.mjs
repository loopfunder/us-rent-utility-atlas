import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildAtlasUrl, compareListing, parseAtlasUrl } from '../src/atlas-state.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const VALID_IDS = Array.from({ length: 30 }, (_, i) => `m${String(i + 1).padStart(3, '0')}`);

test('parses single metro deep links cleanly', () => {
  const s = parseAtlasUrl('?view=single&metro=m025', VALID_IDS);
  assert.equal(s.view, 'single');
  assert.equal(s.metro, 'm025');
  assert.equal(buildAtlasUrl(s, 'https://loopfunder.github.io/us-rent-utility-atlas/'), 'https://loopfunder.github.io/us-rent-utility-atlas/?view=single&metro=m025');
});

test('parses compare deep links, deduplicates, strips unknown IDs, and caps at 6', () => {
  const s = parseAtlasUrl('?view=compare&metros=m001,m002,m001,bad,m003,m004,m005,m006,m007', VALID_IDS);
  assert.equal(s.view, 'compare');
  assert.deepEqual(s.compareIds, ['m001', 'm002', 'm003', 'm004', 'm005', 'm006']);
  assert.equal(
    buildAtlasUrl(s, 'https://loopfunder.github.io/us-rent-utility-atlas/'),
    'https://loopfunder.github.io/us-rent-utility-atlas/?view=compare&metros=m001%2Cm002%2Cm003%2Cm004%2Cm005%2Cm006',
  );
});

test('falls back to atlas view when single metro ID is invalid', () => {
  const s = parseAtlasUrl('?view=single&metro=m999', VALID_IDS);
  assert.equal(s.view, 'atlas');
  assert.equal(s.metro, 'm001');
});

test('the lease total compares only entered dollars with the selected HUD bedroom benchmark', () => {
  const m001 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/m001/data.json'), 'utf8'));
  assert.deepEqual(compareListing(m001, '4br', '3900.01', '60.00'), {
    totalUsd: 3960.01, differenceUsd: 1.01, referenceUsd: 3959,
  });
  assert.equal(compareListing(m001, '4br', '4000', ''), null);
  assert.equal(compareListing(m001, '7br', '4000', '3'), null);
});

test('share links preserve the active directory and custom comparison across all three views', () => {
  const base = 'https://example.org/atlas/';
  for (const view of ['atlas', 'compare', 'single']) {
    const selection = {
      view, metro: 'm006', compareIds: ['m004', 'm005'], region: 'South',
      state: 'TX', search: 'Dallas & Plano', ascending: true, sortBy: 'fmr', bedroom: '4br',
    };
    const url = new URL(buildAtlasUrl(selection, base + '?stale=1#old'));
    assert.equal(url.searchParams.get('q'), 'Dallas & Plano', 'search lost');
    assert.equal(url.searchParams.has('stale'), false);
    assert.deepEqual(parseAtlasUrl(url.search, VALID_IDS), selection);
  }
});

test('explicitly cleared and partial selections survive a round trip', () => {
  for (const compareIds of [[], ['m010']]) {
    const link = buildAtlasUrl({ view: 'compare', compareIds }, 'https://example.org/');
    assert.deepEqual(parseAtlasUrl(new URL(link).search, VALID_IDS).compareIds, compareIds);
  }
});

test('invalid query controls reset without changing valid selections', () => {
  const parsed = parseAtlasUrl('?view=compare&metros=m011,m010&state=ZZ&region=NE&sort=__proto__&bedroom=9br',
    VALID_IDS, ['NY','IL']);
  assert.equal(parsed.state, 'All');
  assert.equal(parsed.region, 'All');
  assert.equal(parsed.sortBy, 'population');
  assert.equal(parsed.bedroom, '2br');
  assert.deepEqual(parsed.compareIds, ['m011', 'm010']);
});
