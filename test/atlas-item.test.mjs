import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { verifySubmission } from '../tools/desk-check/data-file.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);

test('all 30 metro records pass deterministic desk-check verifier', () => {
  const dirs = fs.readdirSync(path.join(ROOT, 'data')).filter((n) => /^m\d{3}$/.test(n)).sort();
  assert.equal(dirs.length, 30, 'expected exactly 30 metro records m001..m030');
  for (const id of dirs) {
    const text = fs.readFileSync(path.join(ROOT, 'data', id, 'data.json'), 'utf8');
    const res = verifySubmission({ itemId: id, text });
    assert.equal(res.accepted, true, `${id} failed: ${res.reason}`);
  }
});

test('valid fixture passes and invalid fixture is rejected', () => {
  const validText = fs.readFileSync(path.join(ROOT, 'fixtures/valid/data.json'), 'utf8');
  const validRes = verifySubmission({ itemId: 'm001', text: validText });
  assert.equal(validRes.accepted, true, validRes.reason);

  const invalidText = fs.readFileSync(path.join(ROOT, 'fixtures/invalid/data.json'), 'utf8');
  const invalidRes = verifySubmission({ itemId: 'm001', text: invalidText });
  assert.equal(invalidRes.accepted, false);
});

test('rejects unsorted keys, disallowed host, bad rent burden, and non-CC0 licence', () => {
  const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/m001/data.json'), 'utf8'));

  // Non-CC0 licence
  const badLic = { ...base, licence: 'CC-BY-4.0' };
  assert.equal(verifySubmission({ itemId: 'm001', text: JSON.stringify(badLic, null, 2) + '\n' }).accepted, false);

  // Disallowed source host
  const badHost = structuredClone(base);
  badHost.source_url = 'https://example.com/fake.json';
  badHost.sources.hud_fmr.url = 'https://example.com/fake.json';
  assert.equal(verifySubmission({ itemId: 'm001', text: JSON.stringify(badHost, null, 2) + '\n' }).accepted, false);

  // Inconsistent rent burden percentage
  const badBurden = structuredClone(base);
  badBurden.census_acs.rent_burden_30pct_plus_pct = 90.0;
  assert.equal(verifySubmission({ itemId: 'm001', text: JSON.stringify(badBurden, null, 2) + '\n' }).accepted, false);

  // Unsorted keys
  const unsorted = '{\n  "title": "Unsorted",\n  "attested_original": true\n}\n';
  assert.equal(verifySubmission({ itemId: 'm001', text: unsorted }).accepted, false);
});
