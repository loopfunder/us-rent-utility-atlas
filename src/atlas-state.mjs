// Pure URL state and calculation helpers for US Metro Rent & Utility Atlas.

export const DEFAULT_COMPARE_IDS = Object.freeze(['m001', 'm002', 'm003', 'm025']);
export const MAX_COMPARE = 6;
export const METRO_ID_RE = /^m\d{3}$/;

export function parseAtlasUrl(search, validIds = null) {
  const params = new URLSearchParams(search || '');
  const validSet = validIds ? new Set(validIds) : null;
  const isKnown = (id) => METRO_ID_RE.test(id) && (!validSet || validSet.has(id));

  const rawView = (params.get('view') || '').toLowerCase();
  const rawMetro = (params.get('metro') || '').toLowerCase();
  const rawMetros = (params.get('metros') || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s, idx, arr) => s && isKnown(s) && arr.indexOf(s) === idx)
    .slice(0, MAX_COMPARE);

  const region = params.get('region') || 'All';
  const state = params.get('state') || 'All';

  if (rawView === 'single' && isKnown(rawMetro)) {
    return {
      view: 'single',
      metro: rawMetro,
      compareIds: rawMetros.length ? rawMetros : [...DEFAULT_COMPARE_IDS],
      region,
      state,
    };
  }
  if (rawView === 'compare') {
    return {
      view: 'compare',
      metro: isKnown(rawMetro) ? rawMetro : 'm001',
      compareIds: rawMetros.length >= 2 ? rawMetros : [...DEFAULT_COMPARE_IDS],
      region,
      state,
    };
  }
  return {
    view: 'atlas',
    metro: isKnown(rawMetro) ? rawMetro : 'm001',
    compareIds: rawMetros.length ? rawMetros : [...DEFAULT_COMPARE_IDS],
    region,
    state,
  };
}

export function buildAtlasUrl(state, baseHref = '') {
  const params = new URLSearchParams();
  if (state.view === 'single' && METRO_ID_RE.test(state.metro || '')) {
    params.set('view', 'single');
    params.set('metro', state.metro);
  } else if (state.view === 'compare') {
    params.set('view', 'compare');
    const ids = (state.compareIds || DEFAULT_COMPARE_IDS)
      .filter((id) => METRO_ID_RE.test(id))
      .slice(0, MAX_COMPARE);
    params.set('metros', (ids.length ? ids : DEFAULT_COMPARE_IDS).join(','));
  } else {
    if (state.region && state.region !== 'All') params.set('region', state.region);
    if (state.state && state.state !== 'All') params.set('state', state.state);
  }
  const qs = params.toString();
  const cleanBase = baseHref ? baseHref.split('?')[0].split('#')[0] : '';
  return qs ? `${cleanBase}?${qs}` : cleanBase || './';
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
