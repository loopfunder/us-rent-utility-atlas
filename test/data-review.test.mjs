import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scoreSubmission } from '../tools/gauntlet-rubric.mjs';

test('the review guide points to an actual record and a working local rubric', () => {
  const guide = readFileSync('docs/QUALITY-GAUNTLET.md', 'utf8');
  const sample = guide.match(/^npm run rubric -- (data\/[a-z][0-9]{3}\/data\.json)$/m);
  assert.ok(sample, 'include the full rubric command with a checked-in record');
  assert.equal(scoreSubmission(sample[1]).score, 100);
  assert.match(guide, /npm run check -- --all/);
  assert.match(guide, /source_sha256/);
  assert.doesNotMatch(guide, /gauntlet-render|UV-unwrapped|Cycles preset/);
});
