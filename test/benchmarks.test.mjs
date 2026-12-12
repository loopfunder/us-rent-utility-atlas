import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openPage } from './helpers/page.mjs';

// m001 has a $2,910 FY26 two-bedroom FMR and a $139.53 statewide bill.
// Adding them gives a misleading total of $3,049.53 (rounded to $3,050).
for (const [view, query] of [
  ['directory', ''],
  ['single metro', '?view=single&metro=m001'],
  ['comparator', '?view=compare&metros=m001,m002'],
]) {
  test(view + ' keeps state bills separate from HUD gross rents', () => {
    const { content } = openPage(query);
    assert.ok(content.includes('$2,910'), 'missing FY26 New York 2BR gross rent');
    assert.ok(!content.includes('$3,049.53') && !content.includes('$3,050'), 'electricity counted twice');
    assert.ok(content.includes('$139.53'), 'state bill missing or rounded to whole dollars');
  });
}

test('the published New York card retains the gross rent without another utility charge', () => {
  const svg = readFileSync(new URL('../thumbs/m001.svg', import.meta.url), 'utf8');
  assert.ok(svg.includes('$2,910') && svg.includes('$139.53'));
  assert.ok(!svg.includes('$3,050'), 'card counts electricity twice');
});

test('choosing four bedrooms shows the actual four-bedroom FMR in the chart and directory', () => {
  const page = openPage();
  assert.ok(page.content.includes('value="4br"'), 'four-bedroom option missing');
  page.element('bedroom-select').onchange({ target: { value: '4br' } });
  assert.equal(page.content.split('$3,959').length - 1, 2, 'missing m001 four-bedroom figure');
  assert.ok(!page.content.includes('$2,910'), 'fallback two-bedroom figure leaked into four-bedroom view');
});

test('the four-bedroom bars agree with the comparison matrix for the selected metros', () => {
  const page = openPage('?view=compare&metros=m001,m002');
  const [chart, table] = page.content.split('<table>');
  assert.ok(chart.includes('$3,959'), 'New York four-bedroom bar missing');
  assert.ok(table.includes('$3,959'), 'New York four-bedroom cell missing');
  assert.ok(table.includes('$139.53'), 'electricity should still be available as a separate metric');
});

test('a listing estimate uses entered amounts only and keeps them out of shared links', () => {
  const page = openPage('?view=single&metro=m001');
  const rent = page.element('listing-rent');
  const utilities = page.element('listing-utilities');
  const result = page.element('listing-result');
  assert.ok(rent && utilities && result, 'listing comparison unavailable');
  page.element('listing-size').value = '2br';
  rent.value = '2499.25';
  utilities.value = '119.75';
  utilities.oninput();
  assert.ok(result.textContent.includes('$2,619.00'), result.textContent);
  assert.ok(result.textContent.includes('$291.00 below'), result.textContent);
  assert.ok(!page.url.includes('2499') && !page.url.includes('119.75'));
  page.element('listing-size').value = '0br';
  page.element('listing-size').onchange();
  assert.ok(result.textContent.includes('$90.00 above'), result.textContent);
});

test('a blank utility amount is unknown and an explicit zero counts as included', () => {
  const page = openPage('?view=single&metro=m001');
  const rent = page.element('listing-rent');
  const utilities = page.element('listing-utilities');
  const result = page.element('listing-result');
  assert.ok(rent && utilities && result, 'listing comparison unavailable');
  page.element('listing-size').value = '2br';
  rent.value = '2910';
  utilities.value = '';
  rent.oninput();
  assert.ok(result.textContent.length && !result.textContent.includes('$'), result.textContent);
  utilities.value = '0';
  utilities.oninput();
  assert.ok(result.textContent.includes('$2,910.00') && result.textContent.includes('matches'), result.textContent);
  for (const invalid of ['-1', '0.005', '1e400']) {
    utilities.value = invalid;
    utilities.oninput();
    assert.ok(!result.textContent.includes('$'), result.textContent);
  }
});

test('rent burden uses the ACS household distribution, without dividing unrelated medians', () => {
  const { content } = openPage('?view=single&metro=m001');
  assert.ok(content.includes('1,801,195') && content.includes('3,465,378'));
  assert.ok(!content.includes('22.2%'), 'annual median rent divided by median income is not renter burden');
  assert.equal(content.split('52.0%').length - 1, 1, 'duplicated the burden percentage');
});

test('the reusable metro card includes every bedroom size', () => {
  const svg = readFileSync(new URL('../thumbs/m001.svg', import.meta.url), 'utf8');
  for (const amount of ['$2,529', '$2,655', '$2,910', '$3,644', '$3,959']) {
    assert.ok(svg.includes(amount), 'missing HUD benchmark ' + amount);
  }
});
