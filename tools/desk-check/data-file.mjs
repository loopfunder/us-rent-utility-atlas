// Deterministic pure-Node verifier for canonical data-file submissions (stage: data-check).
import { parseStrictJson } from './lib/strict-json.mjs';
import { VENDOR_OR_MODEL_RE } from '../remix/lib.mjs';

export const STAGE = "data-check";
export const CHECKER_KIND = 'data-file';
export const ALLOWED_LICENCES = new Set(["CC0-1.0"]);
export const REQUIRE_ATTESTED_ORIGINAL = true;
export const MAX_BYTES = 65536;

const FORBIDDEN_TIMESTAMP_KEYS = new Set(['timestamp', 'created_at', 'updated_at', 'fetched_at', 'generated_at']);
const VALID_REGIONS = new Set(['Northeast', 'Midwest', 'South', 'West']);
const ALLOWED_SOURCE_HOSTS = new Set([
  'services.arcgis.com',
  'www.huduser.gov',
  'www.eia.gov',
  'www2.census.gov',
  'api.census.gov',
]);

const REQUIRED_TOP_KEYS = Object.freeze([
  'attested_original',
  'cbsa_code',
  'census_acs',
  'eia_electricity',
  'hud_fmr',
  'licence',
  'metro_id',
  'metro_name',
  'primary_state',
  'region',
  'source_bytes',
  'source_sha256',
  'source_url',
  'sources',
  'title',
]);

const REQUIRED_SOURCE_KEYS = Object.freeze([
  'census_acs_b01003',
  'census_acs_b19013',
  'census_acs_b25064',
  'census_acs_b25070',
  'census_acs_geos',
  'eia_electricity',
  'hud_fmr',
]);

const SHA256_RE = /^[0-9a-f]{64}$/;
const FETCH_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATE_ABBR_RE = /^[A-Z]{2}$/;
const CBSA_RE = /^\d{5}$/;
const METRO_ID_RE = /^m\d{3}$/;

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function checkSortedKeysRecursive(value, pathLabel) {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const err = checkSortedKeysRecursive(value[i], `${pathLabel}[${i}]`);
      if (err) return err;
    }
    return null;
  }
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  const sorted = [...keys].sort();
  if (!keys.every((k, idx) => k === sorted[idx])) {
    return `${pathLabel} keys must be sorted alphabetically for deterministic blind agreement`;
  }
  for (const k of keys) {
    if (FORBIDDEN_TIMESTAMP_KEYS.has(k)) {
      return `disallowed non-deterministic timestamp key '${k}' at ${pathLabel}`;
    }
    const err = checkSortedKeysRecursive(value[k], `${pathLabel}.${k}`);
    if (err) return err;
  }
  return null;
}

function checkNoForbiddenStrings(value, pathLabel) {
  if (typeof value === 'string') {
    if (VENDOR_OR_MODEL_RE.test(value)) {
      return `${pathLabel} contains disallowed AI vendor or model wording`;
    }
    return null;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      const err = checkNoForbiddenStrings(value[i], `${pathLabel}[${i}]`);
      if (err) return err;
    }
    return null;
  }
  if (isPlainObject(value)) {
    for (const [k, v] of Object.entries(value)) {
      const err = checkNoForbiddenStrings(v, `${pathLabel}.${k}`);
      if (err) return err;
    }
  }
  return null;
}

function checkHttpsGovUrl(raw, label) {
  if (typeof raw !== 'string' || !raw.startsWith('https://')) {
    return `${label} must be an https:// URL`;
  }
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return `${label} is not a valid URL`;
  }
  if (!ALLOWED_SOURCE_HOSTS.has(parsed.hostname)) {
    return `${label} host '${parsed.hostname}' is not an allowed official public-data host`;
  }
  return null;
}

function checkPositiveNumber(val, label, min, max) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < min || val > max) {
    return `${label} (${val}) must be a finite number in [${min}, ${max}]`;
  }
  return null;
}

export function verifySubmission({ itemId, files, text, bundleSha256 = '' }) {
  const fail = (reason) => ({ stage: STAGE, item_id: itemId, bundle_sha256: bundleSha256, accepted: false, reason });
  const raw = typeof text === 'string' ? text : (Array.isArray(files) && files.length === 1 ? files[0].text : null);
  if (typeof raw !== 'string' || raw.length === 0) return fail('submission file is empty');
  const bytes = Buffer.byteLength(raw, 'utf8');
  if (bytes > MAX_BYTES) return fail(`file size ${bytes} exceeds cap ${MAX_BYTES} bytes`);
  if (raw.includes('\r')) return fail('canonical file must use LF line endings (no CR)');
  if (!raw.endsWith('\n') || raw.endsWith('\n\n')) return fail('canonical file must end with a single trailing LF newline');

  let doc;
  try { doc = parseStrictJson(raw, { maxDepth: 10, maxLength: MAX_BYTES }); } catch (err) {
    return fail(`invalid strict JSON (${err.message})`);
  }
  if (!isPlainObject(doc)) return fail('root JSON value must be an object');

  const sortErr = checkSortedKeysRecursive(doc, 'root');
  if (sortErr) return fail(sortErr);

  const keys = Object.keys(doc);
  const missing = REQUIRED_TOP_KEYS.filter((k) => !Object.prototype.hasOwnProperty.call(doc, k));
  const extra = keys.filter((k) => !REQUIRED_TOP_KEYS.includes(k));
  if (missing.length || extra.length) {
    return fail(`top-level keys mismatch: missing [${missing.join(', ')}], unexpected [${extra.join(', ')}]`);
  }

  if (typeof doc.licence !== 'string' || !ALLOWED_LICENCES.has(doc.licence)) {
    return fail(`licence '${doc.licence ?? 'missing'}' is not allowed (expected ${[...ALLOWED_LICENCES].join(' or ')})`);
  }
  if (REQUIRE_ATTESTED_ORIGINAL && doc.attested_original !== true) {
    return fail('attested_original must be boolean true');
  }

  if (typeof doc.metro_id !== 'string' || !METRO_ID_RE.test(doc.metro_id)) {
    return fail('metro_id must match ^m\\d{3}$');
  }
  if (itemId && doc.metro_id !== itemId) {
    return fail(`metro_id '${doc.metro_id}' does not match slot '${itemId}'`);
  }
  if (typeof doc.metro_name !== 'string' || doc.metro_name.trim().length < 3) {
    return fail('metro_name must be a non-empty string');
  }
  if (typeof doc.title !== 'string' || doc.title.trim().length < 3) {
    return fail('title must be a non-empty string');
  }
  if (typeof doc.cbsa_code !== 'string' || !CBSA_RE.test(doc.cbsa_code)) {
    return fail('cbsa_code must be a 5-digit CBSA code');
  }
  if (typeof doc.primary_state !== 'string' || !STATE_ABBR_RE.test(doc.primary_state)) {
    return fail('primary_state must be a 2-letter uppercase state/DC abbreviation');
  }
  if (!VALID_REGIONS.has(doc.region)) {
    return fail(`region '${doc.region}' must be one of Northeast, Midwest, South, West`);
  }

  // Validate top-level provenance
  const topUrlErr = checkHttpsGovUrl(doc.source_url, 'source_url');
  if (topUrlErr) return fail(topUrlErr);
  if (typeof doc.source_sha256 !== 'string' || !SHA256_RE.test(doc.source_sha256)) {
    return fail('source_sha256 must be a 64-character lowercase hex digest');
  }
  if (!Number.isInteger(doc.source_bytes) || doc.source_bytes <= 0) {
    return fail('source_bytes must be a positive integer');
  }

  // Validate hud_fmr
  if (!isPlainObject(doc.hud_fmr)) return fail('hud_fmr must be an object');
  const fmr = doc.hud_fmr;
  if (!Number.isInteger(fmr.fy) || fmr.fy < 2024 || fmr.fy > 2030) return fail('hud_fmr.fy out of range');
  if (typeof fmr.area_name !== 'string' || !fmr.area_name.trim()) return fail('hud_fmr.area_name required');
  if (typeof fmr.fmr_code !== 'string' || !fmr.fmr_code.startsWith('METRO')) return fail('hud_fmr.fmr_code invalid');
  for (const k of ['fmr_0br_usd', 'fmr_1br_usd', 'fmr_2br_usd', 'fmr_3br_usd', 'fmr_4br_usd']) {
    const err = checkPositiveNumber(fmr[k], `hud_fmr.${k}`, 300, 12000);
    if (err) return fail(err);
  }
  if (!(fmr.fmr_0br_usd <= fmr.fmr_1br_usd && fmr.fmr_1br_usd <= fmr.fmr_2br_usd && fmr.fmr_2br_usd <= fmr.fmr_3br_usd)) {
    return fail('hud_fmr rents must be non-decreasing from 0BR through 3BR');
  }

  // Validate eia_electricity
  if (!isPlainObject(doc.eia_electricity)) return fail('eia_electricity must be an object');
  const eia = doc.eia_electricity;
  if (typeof eia.state !== 'string' || !eia.state.trim()) return fail('eia_electricity.state required');
  if (eia.state_abbr !== doc.primary_state) return fail('eia_electricity.state_abbr must match primary_state');
  if (typeof eia.period !== 'string' || !eia.period.trim()) return fail('eia_electricity.period required');
  if (typeof eia.geography_note !== 'string' || !eia.geography_note.toLowerCase().includes('state')) {
    return fail('eia_electricity.geography_note must clearly label state-level scope');
  }
  for (const [k, min, max] of [
    ['cents_per_kwh', 5, 80],
    ['avg_monthly_bill_usd', 40, 600],
    ['avg_monthly_kwh', 200, 2500],
    ['customers', 10000, 30000000],
  ]) {
    const err = checkPositiveNumber(eia[k], `eia_electricity.${k}`, min, max);
    if (err) return fail(err);
  }

  // Validate census_acs
  if (!isPlainObject(doc.census_acs)) return fail('census_acs must be an object');
  const acs = doc.census_acs;
  if (!Number.isInteger(acs.year) || acs.year < 2022 || acs.year > 2028) return fail('census_acs.year out of range');
  if (typeof acs.acs_geo_id !== 'string' || !acs.acs_geo_id.endsWith(doc.cbsa_code)) {
    return fail('census_acs.acs_geo_id must end with cbsa_code');
  }
  for (const [k, min, max] of [
    ['population', 50000, 40000000],
    ['median_gross_rent_usd', 400, 8000],
    ['median_household_income_usd', 20000, 350000],
    ['renter_households_computed', 1000, 10000000],
    ['renter_households_30pct_plus', 100, 10000000],
    ['rent_burden_30pct_plus_pct', 10, 95],
  ]) {
    const err = checkPositiveNumber(acs[k], `census_acs.${k}`, min, max);
    if (err) return fail(err);
  }
  const expectedPct = Math.round((1000 * acs.renter_households_30pct_plus) / acs.renter_households_computed) / 10;
  if (Math.abs(expectedPct - acs.rent_burden_30pct_plus_pct) > 0.15) {
    return fail(`census_acs.rent_burden_30pct_plus_pct (${acs.rent_burden_30pct_plus_pct}) inconsistent with computed ratio (${expectedPct})`);
  }

  // Validate sources
  if (!isPlainObject(doc.sources)) return fail('sources must be an object');
  for (const sk of REQUIRED_SOURCE_KEYS) {
    const s = doc.sources[sk];
    if (!isPlainObject(s)) return fail(`sources.${sk} missing or invalid`);
    const uErr = checkHttpsGovUrl(s.url, `sources.${sk}.url`);
    if (uErr) return fail(uErr);
    if (typeof s.fetch_date !== 'string' || !FETCH_DATE_RE.test(s.fetch_date)) {
      return fail(`sources.${sk}.fetch_date must be YYYY-MM-DD`);
    }
    if (!Number.isInteger(s.bytes) || s.bytes <= 0) {
      return fail(`sources.${sk}.bytes must be a positive integer`);
    }
    if (typeof s.sha256 !== 'string' || !SHA256_RE.test(s.sha256)) {
      return fail(`sources.${sk}.sha256 must be a 64-character lowercase hex digest`);
    }
  }
  if (doc.sources.hud_fmr.sha256 !== doc.source_sha256 || doc.sources.hud_fmr.url !== doc.source_url) {
    return fail('top-level source_url/source_sha256 must match sources.hud_fmr');
  }

  const wordingErr = checkNoForbiddenStrings(doc, 'root');
  if (wordingErr) return fail(wordingErr);

  return {
    stage: STAGE,
    item_id: itemId,
    bundle_sha256: bundleSha256,
    accepted: true,
    summary: `${itemId}: ${doc.metro_name} (2BR FMR $${fmr.fmr_2br_usd}, ACS rent $${acs.median_gross_rent_usd}, EIA ${eia.cents_per_kwh}c/kWh, ${bytes} B)`,
    stats: { keys: keys.length, bytes },
  };
}
