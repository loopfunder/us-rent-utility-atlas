import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { VENDOR_OR_MODEL_RE } from '../tools/remix/lib.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const FORBIDDEN_PUBLIC_RE = /\btokens?\b|\bwaves?\b|\bmuseum-grade\b|\bstunning\b|\bworld-class\b|\bbount(?:y|ies)\b|\bprizes?\b|\brewards?\b/i;

test('public docs, HTML, and SVG cards contain zero AI vendor names or forbidden wording', () => {
  const files = [
    'README.md',
    'use.txt',
    'LICENSE',
    'LICENSE-ASSETS',
    'datapackage.json',
    'docs/SOURCES.md',
    'index.html',
  ];
  for (const rel of files) {
    const raw = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    const text = rel === 'index.html'
      ? raw.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '')
      : raw;
    assert.equal(VENDOR_OR_MODEL_RE.test(text), false, `${rel} matched AI vendor/model regex`);
    assert.equal(FORBIDDEN_PUBLIC_RE.test(text), false, `${rel} matched forbidden public wording regex`);
  }
  const thumbs = fs.readdirSync(path.join(ROOT, 'thumbs')).filter((n) => n.endsWith('.svg'));
  assert.equal(thumbs.length, 30);
  for (const name of thumbs) {
    const svg = fs.readFileSync(path.join(ROOT, 'thumbs', name), 'utf8');
    assert.equal(VENDOR_OR_MODEL_RE.test(svg), false, `thumbs/${name} matched AI vendor/model regex`);
    assert.equal(FORBIDDEN_PUBLIC_RE.test(svg), false, `thumbs/${name} matched forbidden public wording`);
  }
});

test('index.html has zero external script or stylesheet CDN dependencies', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(/<script[^>]+src=["']https?:/i.test(html), false, 'index.html must not load external scripts');
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false, 'index.html must not load external stylesheets');
});
