// Pure URL state and calculation helpers for US Metro Rent & Utility Atlas.

export const DEFAULT_COMPARE_IDS = Object.freeze(['m001', 'm002', 'm003', 'm025']);
export const MAX_COMPARE = 6;
export const METRO_ID_RE = /^m\d{3}$/;

export const REGIONS = Object.freeze(['All', 'Northeast', 'Midwest', 'South', 'West']);
export const SORT_KEYS = Object.freeze(['population', 'fmr', 'acs_rent', 'burden', 'elec_rate', 'elec_bill']);

export function parseAtlasUrl(search, validIds = null, validStates = null) {
  const params = new URLSearchParams(search || '');
  const knownIds = validIds ? new Set(validIds) : null;
  const known = (id) => METRO_ID_RE.test(id) && (!knownIds || knownIds.has(id));
  const requestedView = (params.get('view') || '').toLowerCase();
  const metro = (params.get('metro') || '').toLowerCase();
  const view = requestedView === 'single' && known(metro)
    ? 'single' : requestedView === 'compare' ? 'compare' : 'atlas';
  const metros = params.get('metros');
  const ids = (metros || '').split(',').map((id) => id.trim().toLowerCase()).filter(known);
  const region = params.get('region');
  const state = (params.get('state') || '').toUpperCase();
  const bedroom = (params.get('bedroom') || '').toLowerCase();
  const sortBy = params.get('sort');
  return {
    view,
    metro: known(metro) ? metro : 'm001',
    compareIds: ids.length || metros === '' ? [...new Set(ids)].slice(0, MAX_COMPARE) : DEFAULT_COMPARE_IDS.filter(known),
    region: REGIONS.includes(region) ? region : 'All',
    state: /^[A-Z]{2}$/.test(state) && (!validStates || validStates.includes(state)) ? state : 'All',
    search: params.get('q') || '',
    bedroom: /^[0-4]br$/.test(bedroom) ? bedroom : '2br',
    sortBy: SORT_KEYS.includes(sortBy) ? sortBy : 'population',
    ascending: params.get('dir') === 'asc',
  };
}

export function buildAtlasUrl(state, baseHref = '') {
  const params = new URLSearchParams();
  const hasMetro = METRO_ID_RE.test(state.metro || '');
  if (state.view === 'single' && hasMetro) params.set('view', 'single');
  if (state.view === 'compare') params.set('view', 'compare');
  if (hasMetro && (state.view === 'single' || state.metro !== 'm001')) params.set('metro', state.metro);
  const ids = [...new Set(state.compareIds || DEFAULT_COMPARE_IDS)]
    .filter((id) => METRO_ID_RE.test(id)).slice(0, MAX_COMPARE).join(',');
  if (state.view === 'compare' || ids !== DEFAULT_COMPARE_IDS.join(',')) params.set('metros', ids);
  if (REGIONS.includes(state.region) && state.region !== 'All') params.set('region', state.region);
  if (/^[A-Z]{2}$/.test(state.state || '')) params.set('state', state.state);
  if (state.search) params.set('q', state.search);
  if (SORT_KEYS.includes(state.sortBy) && state.sortBy !== 'population') params.set('sort', state.sortBy);
  if (state.ascending) params.set('dir', 'asc');
  if (/^[0134]br$/.test(state.bedroom || '')) params.set('bedroom', state.bedroom);
  const qs = params.toString();
  const cleanBase = baseHref ? baseHref.split('?')[0].split('#')[0] : '';
  return qs ? cleanBase + '?' + qs : cleanBase || './';
}

// A HUD FMR already includes essential utilities. Compare a particular listing
// with that benchmark, using only charges the reader supplies, in whole cents.
export function compareListing(record, bedroom, rent, utilities) {
  const referenceUsd = record.hud_fmr['fmr_' + bedroom + '_usd'];
  if (!Number.isFinite(referenceUsd)) return null;
  const cents = (value) => {
    const amount = String(value).trim();
    if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(amount)) return NaN;
    return Math.round(Number(amount) * 100);
  };
  const total = cents(rent) + cents(utilities);
  if (!Number.isSafeInteger(total)) return null;
  return { totalUsd: total / 100, differenceUsd: (total - referenceUsd * 100) / 100, referenceUsd };
}
