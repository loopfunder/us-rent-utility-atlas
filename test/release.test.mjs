import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { buildDataCatalog } from '../tools/remix/build-data-catalog.mjs';
import { buildRelease, readZipEntries } from '../tools/remix/build-release.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const TEST_SHA = '1111111111111111111111111111111111111111';

test('buildDataCatalog emits 30 records plus flattened CSV and NDJSON exports', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rent-atlas-cat-'));
  try {
    const catalog = buildDataCatalog({
      root: ROOT,
      siteDir: tmp,
      commit: TEST_SHA,
      creditsPath: path.join(ROOT, 'desk/credits.json'),
    });
    assert.equal(catalog.schema, 'loopfunder-data-catalog-v1');
    assert.equal(catalog.counts.records, 30);
    assert.equal(catalog.records.length, 30);
    assert.equal(catalog.records[0].maker, '~atlas-curator');

    const csv = fs.readFileSync(path.join(tmp, 'data.csv'), 'utf8');
    const lines = csv.trim().split('\n');
    assert.equal(lines.length, 31);
    assert.ok(lines[0].includes('hud_fmr_fmr_2br_usd'), 'CSV header should include flattened HUD 2BR FMR');
    assert.ok(lines[0].includes('eia_electricity_cents_per_kwh'), 'CSV header should include flattened EIA rate');
    assert.ok(lines[0].includes('census_acs_rent_burden_30pct_plus_pct'), 'CSV header should include flattened Census rent burden');

    const ndjson = fs.readFileSync(path.join(tmp, 'data.ndjson'), 'utf8').trim().split('\n');
    assert.equal(ndjson.length, 30);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('buildRelease produces a deterministic zip containing all 30 records, thumbs, and metadata', async () => {
  const tmp1 = fs.mkdtempSync(path.join(os.tmpdir(), 'rent-atlas-rel1-'));
  const tmp2 = fs.mkdtempSync(path.join(os.tmpdir(), 'rent-atlas-rel2-'));
  try {
    const creditsPath = path.join(ROOT, 'desk/credits.json');
    const r1 = await buildRelease({ root: ROOT, outDir: tmp1, commit: TEST_SHA, creditsPath });
    const r2 = await buildRelease({ root: ROOT, outDir: tmp2, commit: TEST_SHA, creditsPath });
    const b1 = fs.readFileSync(r1.zipPath);
    const b2 = fs.readFileSync(r2.zipPath);
    assert.equal(Buffer.compare(b1, b2), 0, 'release zip must be byte-deterministic for the same commit');

    const names = new Set(readZipEntries(b1).map((e) => e.name));
    const prefix = `us-rent-utility-atlas-${TEST_SHA.slice(0, 12)}`;
    assert.ok(names.has(`${prefix}/catalog.json`));
    assert.ok(names.has(`${prefix}/CREDITS.txt`));
    assert.ok(names.has(`${prefix}/use.txt`));
    assert.ok(names.has(`${prefix}/LICENSE`));
    assert.ok(names.has(`${prefix}/LICENSE-ASSETS`));
    assert.ok(names.has(`${prefix}/datapackage.json`));
    assert.ok(names.has(`${prefix}/data.csv`));
    assert.ok(names.has(`${prefix}/data.ndjson`));
    assert.ok(names.has(`${prefix}/data/m001/data.json`));
    assert.ok(names.has(`${prefix}/data/m030/data.json`));
    assert.ok(names.has(`${prefix}/thumbs/m001.svg`));
    assert.ok(names.has(`${prefix}/thumbs/m030.svg`));
  } finally {
    fs.rmSync(tmp1, { recursive: true, force: true });
    fs.rmSync(tmp2, { recursive: true, force: true });
  }
});
