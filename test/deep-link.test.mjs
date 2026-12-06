import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildAtlasUrl, combinedMonthlyUsd, parseAtlasUrl } from '../src/atlas-state.mjs';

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

test('computes combined monthly HUD FMR + EIA electricity benchmark accurately', () => {
  const m001 = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/m001/data.json'), 'utf8'));
  const expected = Math.round((m001.hud_fmr.fmr_2br_usd + m001.eia_electricity.avg_monthly_bill_usd) * 100) / 100;
  assert.equal(combinedMonthlyUsd(m001, '2br'), expected);
});
