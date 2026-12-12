import test from 'node:test';
import assert from 'node:assert/strict';
import { openPage } from './helpers/page.mjs';

test('the published directory restores a specific four-bedroom comparison from a link', () => {
  const page = openPage('?region=West&state=CA&sort=fmr&bedroom=4br&q=Angeles&metros=m002,m013');
  assert.ok(page.content.includes('$3,672'), 'missing Los Angeles four-bedroom rent');
  assert.ok(!page.content.includes('data-open-metro="m013"'), 'search filter lost');
  assert.equal(page.element('compare-badge').textContent, '2');
  page.element('tab-compare').onclick();
  const link = new URL(page.url);
  assert.equal(link.searchParams.get('metros'), 'm002,m013');
  assert.equal(link.searchParams.get('q'), 'Angeles');
  const reopened = openPage(link.search);
  reopened.element('tab-atlas').onclick();
  assert.equal(reopened.content, openPage('?region=West&state=CA&sort=fmr&bedroom=4br&q=Angeles&metros=m002,m013').content);
});

test('opening the comparator keeps an individual selection until a second metro is added', () => {
  const page = openPage('?metros=m006');
  page.element('open-compare-cta').onclick();
  assert.equal(new URL(page.url).searchParams.get('metros'), 'm006');
  assert.ok(!page.content.includes('<table>'), 'incomplete comparison should wait for a choice');
  page.element('add-compare-select').onchange({ target: { value: 'm002' } });
  assert.equal(new URL(page.url).searchParams.get('metros'), 'm006,m002');
  assert.ok(page.content.includes('<table>'));
});

test('search strings round-trip as text even with quotes and angle brackets', () => {
  const phrase = '"><img src="x">';
  const view = openPage('?q=' + encodeURIComponent(phrase));
  assert.equal(new URL(view.url).searchParams.get('q'), phrase);
  assert.ok(!view.content.includes('<img'), 'unescaped markup in the directory');
});

test('lowest-first links rank rents for the selected bedroom size and can be reversed', () => {
  const page = openPage('?sort=fmr&bedroom=4br&dir=asc');
  const first = () => page.content.match(/data-open-metro="(m\d{3})"/)?.[1];
  assert.equal(first(), 'm028', 'Pittsburgh has the lowest 4BR FMR');
  assert.equal(new URL(page.url).searchParams.get('dir'), 'asc');
  page.element('sort-direction').onclick();
  assert.equal(first(), 'm018', 'San Diego has the highest 4BR FMR');
  assert.equal(new URL(page.url).searchParams.has('dir'), false);
});

test('the summary follows the same locations and bedroom size as the visible rows', () => {
  const page = openPage('?q=Angeles&state=CA&bedroom=4br');
  const totals = page.element('kpi-strip').innerHTML;
  assert.ok(totals.includes('$3,672'), 'summary ignored the Los Angeles filter');
  assert.ok(!totals.includes('$1,218') && !totals.includes('$3,604'));
  page.element('bedroom-select').onchange({ target: { value: '0br' } });
  assert.ok(page.element('kpi-strip').innerHTML.includes('$1,863'));
});

test('clear filters recovers from zero results without losing the chosen size or comparison', () => {
  const page = openPage('?q=XXXX&region=West&state=CA&bedroom=0br&metros=m003,m011');
  assert.ok(page.element('kpi-strip').hidden, 'empty result set shows unrelated summary values');
  page.element('clear-filters').onclick();
  assert.ok(page.content.includes('data-open-metro="m001"'));
  assert.ok(!page.element('kpi-strip').hidden);
  const params = new URL(page.url).searchParams;
  for (const key of ['q', 'state', 'region']) assert.equal(params.has(key), false);
  assert.equal(params.get('bedroom'), '0br');
  assert.equal(params.get('metros'), 'm003,m011');
});

test('comparison shortcuts identify the actual ends of the bill and bedroom distributions', () => {
  const page = openPage('?view=compare&bedroom=4br');
  const choices = [...page.content.matchAll(/data-preset="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(choices.includes('m019,m003,m022,m011'), 'missing the two lowest and two highest state bills');
  assert.ok(choices.includes('m028,m023,m013,m018'), 'four-bedroom cost extremes not offered');
  assert.ok(choices.includes('m028,m023,m020,m006'), 'rent burden extremes not offered');
  const changed = openPage('?view=compare&bedroom=0br').content;
  assert.ok(changed.includes('m023,m030,m013,m001'), 'studio shortcut should use studio values');
});

test('region counts reflect the current search and primary state, including DC', () => {
  const page = openPage('?state=CA&q=Angeles');
  const text = page.content.replace(/<[^>]+>/g, '');
  assert.ok(text.includes('West (1)'), 'regional totals ignored filters');
  assert.ok(text.includes('South (0)'));
  assert.ok(!page.element('kpi-strip').innerHTML.includes('DC'));
  const all = openPage();
  assert.ok(all.element('kpi-strip').innerHTML.includes('19 states') && all.element('kpi-strip').innerHTML.includes('DC'));
});
