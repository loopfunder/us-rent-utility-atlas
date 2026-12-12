#!/usr/bin/env node
/**
 * Builds derived atlas artifacts from verified data/mNNN/data.json:
 * - thumbs/m001.svg..m030.svg
 * - data/all.ndjson
 * - data/index.json (via tools/registry/registry-format.mjs)
 * - datapackage.json (Frictionless Data Package v1)
 * - index.html (self-contained interactive Single Metro + Multi-Metro Comparator)
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildAtlasUrl, compareListing, DEFAULT_COMPARE_IDS, MAX_COMPARE,
  METRO_ID_RE, parseAtlasUrl, REGIONS, SORT_KEYS,
} from '../src/atlas-state.mjs';
import { buildIndexData } from './registry/registry-format.mjs';

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex');
}

function escapeXml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function fmtUsd(n, decimals = 0) {
  return '$' + Number(n).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function fmtPop(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  return `${Math.round(n / 1000).toLocaleString('en-US')}K`;
}

function shortMetroTitle(name) {
  const commaIdx = name.indexOf(',');
  if (commaIdx < 0) return name;
  const cities = name.slice(0, commaIdx).split('-');
  const states = name.slice(commaIdx + 1).trim();
  const lead = cities.slice(0, 2).join('-');
  const candidate = `${lead}, ${states}`;
  return candidate.length <= 30 ? candidate : `${cities[0]}, ${states}`;
}

function renderThumbSvg(m) {
  const fmr = m.hud_fmr;
  const acs = m.census_acs;
  const eia = m.eia_electricity;
  const eyebrow = `${m.metro_id.toUpperCase()} · ${m.region.toUpperCase()} · CBSA ${m.cbsa_code}`;
  const headline = shortMetroTitle(m.metro_name);
  const sub = `Population ${fmtPop(acs.population)} · 2024 Census ACS`;

  const rows = [
    ['HUD FY26 · Studio / 1BR', `${fmtUsd(fmr.fmr_0br_usd)} / ${fmtUsd(fmr.fmr_1br_usd)}`],
    ['HUD FY26 · 3BR / 4BR', `${fmtUsd(fmr.fmr_3br_usd)} / ${fmtUsd(fmr.fmr_4br_usd)}`],
    ['Census 2024 · Median gross rent', `${fmtUsd(acs.median_gross_rent_usd)}/mo`],
    ['Rent burden (≥30%)', `${acs.rent_burden_30pct_plus_pct.toFixed(1)}% · Med. Inc ${fmtUsd(acs.median_household_income_usd)}`],
    [`EIA 2024 · ${eia.state_abbr} electricity`, `${eia.cents_per_kwh.toFixed(2)}¢/kWh · ${fmtUsd(eia.avg_monthly_bill_usd, 2)}/mo`],
  ];

  const rowsMarkup = rows
    .map(([label, value], idx) => {
      const y = 148 + idx * 31;
      const divider = idx > 0
        ? `  <line x1="36" y1="${y - 20}" x2="444" y2="${y - 20}" stroke="#eeece6" stroke-width="1"/>\n`
        : '';
      return (
        divider +
        `  <text x="36" y="${y}" fill="#4b5563" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="12" font-weight="600">${escapeXml(label)}</text>\n` +
        `  <text x="444" y="${y}" text-anchor="end" fill="#0f2b38" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="12.5" font-weight="700">${escapeXml(value)}</text>\n`
      );
    })
    .join('');

  const burdenColor = acs.rent_burden_30pct_plus_pct >= 58 ? '#b8442a' : (acs.rent_burden_30pct_plus_pct >= 52 ? '#c97a16' : '#0d7377');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360" role="img" aria-labelledby="metro-title"><title id="metro-title">${escapeXml(m.metro_name)} · FY 2026 rent and 2024 utility benchmarks</title>\n` +
    `  <rect width="480" height="360" fill="#f7f6f2"/>\n` +
    `  <rect width="480" height="92" fill="#0f2b38"/>\n` +
    `  <rect x="356" y="20" width="104" height="52" rx="8" fill="#173e50" stroke="#2f667d" stroke-width="1.2"/>\n` +
    `  <text x="408" y="38" text-anchor="middle" fill="#8ed6ce" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.5">2BR HUD FMR</text>\n` +
    `  <text x="408" y="61" text-anchor="middle" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="18" font-weight="700">${escapeXml(fmtUsd(fmr.fmr_2br_usd))}</text>\n` +
    `  <text x="22" y="27" fill="#8ed6ce" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10.5" font-weight="700" letter-spacing="0.6">${escapeXml(eyebrow)}</text>\n` +
    `  <text x="22" y="55" fill="#ffffff" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="19" font-weight="700">${escapeXml(headline)}</text>\n` +
    `  <text x="22" y="77" fill="#c9d9e0" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11" font-weight="500">${escapeXml(sub)}</text>\n` +
    `  <rect x="20" y="106" width="440" height="196" rx="10" fill="#ffffff" stroke="#dfddd6" stroke-width="1.5"/>\n` +
    `  <text x="36" y="124" fill="#6b7280" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10" font-weight="700" letter-spacing="0.5">FEDERAL BENCHMARKS</text>\n` +
    `  <circle cx="321" cy="120" r="4" fill="${burdenColor}"/>\n` +
    `  <text x="444" y="124" text-anchor="end" fill="#6b7280" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="10" font-weight="700" letter-spacing="0.5">HUD · CENSUS · EIA</text>\n` +
    rowsMarkup +
    `  <rect x="20" y="314" width="440" height="32" rx="7" fill="#efeae0" stroke="#d5ccb8" stroke-width="1"/>\n` +
    `  <text x="240" y="334" text-anchor="middle" fill="#3a3323" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="11" font-weight="600">US Metro Rent &amp; Utility Atlas · Verified Public Federal Data · CC0-1.0</text>\n` +
    `</svg>\n`
  );
}

function buildHtml(metros) {
  const payload = JSON.stringify(metros).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>US Metro Rent &amp; Utility Atlas</title>
<meta name="description" content="Compare HUD FY 2026 Fair Market Rents, U.S. Census 2024 ACS 1-Year rent and rent burden, and EIA 2024 residential electricity costs across 30 major U.S. metros.">
<link rel="icon" type="image/svg+xml" href="./favicon.svg">
<style>
  :root {
    --bg: #f7f6f2;
    --surface: #ffffff;
    --surface-muted: #f1efe8;
    --ink: #0f2b38;
    --ink-soft: #4b5563;
    --border: #dfdcd3;
    --teal: #0d7377;
    --teal-soft: #e6f4f4;
    --amber: #c97a16;
    --amber-soft: #fdf3e3;
    --rust: #b8442a;
    --rust-soft: #fbece8;
    --navy: #0f2b38;
    --navy-light: #194154;
    --radius: 12px;
    --shadow: 0 2px 10px rgba(15, 43, 56, 0.06);
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; line-height: 1.45; }
  a { color: var(--teal); text-decoration: none; }
  a:hover { text-decoration: underline; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-variant-numeric: tabular-nums; }
  .num { font-variant-numeric: tabular-nums; }

  .hero { background: linear-gradient(135deg, #0f2b38 0%, #163d4f 65%, #1c4e60 100%); color: #fff; padding: 26px 20px 22px; border-bottom: 3px solid var(--amber); }
  .wrap { max-width: 1240px; margin: 0 auto; }
  .hero-top { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 16px; }
  .eyebrow { font-size: 11px; letter-spacing: 0.09em; text-transform: uppercase; color: #8ed6ce; font-weight: 700; margin-bottom: 6px; }
  h1 { margin: 0 0 8px; font-size: clamp(24px, 3vw, 34px); letter-spacing: -0.02em; line-height: 1.15; }
  .subtitle { margin: 0; color: #d1e2e8; max-width: 720px; font-size: 14.5px; }

  .nav-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
  .tab-btn { appearance: none; border: 1px solid rgba(255,255,255,0.22); background: rgba(255,255,255,0.08); color: #eaf4f7; padding: 8px 14px; border-radius: 8px; font-size: 13.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  .tab-btn:hover { background: rgba(255,255,255,0.16); }
  .tab-btn.active { background: #ffffff; color: var(--navy); border-color: #ffffff; }
  .badge-count { background: var(--amber); color: #fff; font-size: 11px; font-weight: 700; padding: 1px 6px; border-radius: 99px; }

  .downloads { margin-top: 14px; color: #d1e2e8; }
  .downloads summary { width: fit-content; font-size: 13px; font-weight: 600; cursor: pointer; }
  .downloads summary:hover { color: white; }
  .download-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 14px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.14); font-size: 12.5px; color: #b8d0d9; }
  .dl-link { color: #fff; background: rgba(255,255,255,0.11); border: 1px solid rgba(255,255,255,0.2); padding: 4px 10px; border-radius: 6px; font-weight: 600; font-size: 12px; }
  .dl-link:hover { background: rgba(255,255,255,0.22); text-decoration: none; }

  main { padding: 20px 20px 44px; }
  .kpi-grid[hidden] { display: none; }
  .kpi-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 18px; }
  .kpi { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 14px 16px; box-shadow: var(--shadow); }
  .kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink-soft); font-weight: 700; }
  .kpi-val { font-size: 21px; font-weight: 800; color: var(--ink); margin: 4px 0 2px; letter-spacing: -0.02em; }
  .kpi-sub { font-size: 12px; color: var(--ink-soft); }

  .panel { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px 18px; box-shadow: var(--shadow); margin-bottom: 18px; }
  .panel-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 12px; }
  .panel-title { margin: 0; font-size: 16px; font-weight: 700; }
  .panel-note { font-size: 12.5px; color: var(--ink-soft); }

  .controls { min-width: 0; max-width: 100%; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 12px; }
  .search-input, .select-input { max-width: 100%; border: 1px solid var(--border); background: #fff; color: var(--ink); border-radius: 8px; padding: 8px 11px; font-size: 13.5px; }
  .search-input { flex: 1 1 220px; min-width: 180px; }
  .filter-count { font-size: 13px; color: var(--ink-soft); margin: 0; }
  .pill-row { display: flex; flex-wrap: wrap; gap: 6px; }
  .pill { border: 1px solid var(--border); background: var(--surface-muted); color: var(--ink); padding: 6px 11px; border-radius: 99px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
  .pill.active { background: var(--navy); color: #fff; border-color: var(--navy); }

  .btn { appearance: none; border: 1px solid var(--border); background: #fff; color: var(--ink); padding: 7px 12px; border-radius: 8px; font-size: 13px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  .btn:hover { background: var(--surface-muted); }
  .btn-primary { background: var(--teal); color: #fff; border-color: var(--teal); }
  .btn-primary:hover { background: #0a5c5f; }
  .btn-sm { padding: 4px 9px; font-size: 12px; border-radius: 6px; }
  .btn-selected { background: var(--teal-soft); border-color: var(--teal); color: var(--teal); }

  .metric-row { display: grid; width: 100%; grid-template-columns: minmax(170px, 1fr) minmax(130px, 2fr) minmax(170px, 1.35fr); gap: 28px; padding: 10px 8px; align-items: center; border: 0; border-top: 1px solid #eceae2; background: transparent; color: var(--ink); font: inherit; font-size: 13px; text-align: left; font-variant-numeric: tabular-nums; }
  .metric-head { color: var(--ink-soft); font-size: 12px; font-weight: 600; border: 0; }
  button.metric-row { cursor: pointer; }
  button.metric-row:hover, button.metric-row:focus-visible { background: #f4faf9; }
  .metric-city { font-weight: 650; }
  .metric-value { display: grid; grid-template-columns: 1fr 65px; gap: 10px; align-items: center; text-align: right; }
  .metric-track { display: block; height: 10px; background: var(--teal-soft); border-radius: 3px; }
  .metric-track span { display: block; height: 100%; background: var(--teal); border-radius: inherit; }
  .bill .metric-track { background: #f9f0e1; }
  .bill .metric-track span { background: #ae6615; }
  .chart-foot { margin: 12px 8px 0; }
  .metric-caption { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (max-width: 700px) {
    .metric-row { grid-template-columns: 1fr; gap: 5px; padding: 12px 4px; }
    .metric-head { display: none; }
    .metric-value { grid-template-columns: 98px 1fr 60px; gap: 8px; }
    .metric-caption { position: static; width: auto; height: auto; clip-path: none; text-align: left; color: var(--ink-soft); font-size: 12px; }
  }
  .chart-wrap { width: 100%; overflow-x: auto; }
  .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 12px; color: var(--ink-soft); margin-bottom: 8px; }
  .legend-item { display: inline-flex; align-items: center; gap: 6px; }
  .swatch { width: 11px; height: 11px; border-radius: 3px; display: inline-block; }

  .table-wrap { width: 100%; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { padding: 10px 10px; border-bottom: 1px solid #eceae2; text-align: left; vertical-align: middle; }
  th { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--ink-soft); font-weight: 700; background: #faf9f5; white-space: nowrap; }
  td.num, th.num { text-align: right; white-space: nowrap; }
  tbody tr:hover { background: #faf9f5; }
  .metro-link { font-weight: 700; color: var(--ink); cursor: pointer; background: none; border: 0; padding: 0; text-align: left; font-size: 13.5px; }
  .metro-link:hover { color: var(--teal); text-decoration: underline; }
  .sub-meta { font-size: 11.5px; color: var(--ink-soft); margin-top: 2px; }

  .tag { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 99px; }
  .tag-high { background: var(--rust-soft); color: var(--rust); }
  .tag-mid { background: var(--amber-soft); color: #8c520a; }
  .tag-low { background: var(--teal-soft); color: var(--teal); }

  .compare-bar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 12px; }
  .chip { display: inline-flex; align-items: center; gap: 6px; background: var(--navy); color: #fff; padding: 5px 10px; border-radius: 99px; font-size: 12.5px; font-weight: 600; }
  .chip button { background: none; border: 0; color: #9fd8d2; cursor: pointer; font-weight: 700; padding: 0 2px; font-size: 14px; line-height: 1; }
  .chip button:hover { color: #fff; }

  .detail-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; margin-bottom: 18px; }
  .bar-row { display: grid; grid-template-columns: 90px 1fr 78px; align-items: center; gap: 10px; margin: 8px 0; font-size: 13px; }
  .bar-track { height: 12px; background: var(--surface-muted); border-radius: 99px; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 99px; background: var(--teal); }
  .bar-fill.amber { background: var(--amber); }
  .bar-fill.rust { background: var(--rust); }

  .listing-fields { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; margin-block: 14px; }
  .listing-fields label { display: grid; align-content: end; gap: 5px; min-width: 0; color: var(--ink-soft); font-size: 12px; font-weight: 600; }
  .listing-fields input, .listing-fields select { width: 100%; min-width: 0; font-size: 16px; }
  #listing-result { display: block; border-radius: 8px; padding: 12px; background: var(--teal-soft); font-size: 14px; font-weight: 650; }
  @media (max-width: 560px) {
    .listing-fields { grid-template-columns: 1fr 1fr; }
    .listing-fields label:first-child { grid-column: 1 / -1; }
  }
  .kv-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 8px; }
  .kv { background: #faf9f5; border: 1px solid #eceae2; border-radius: 8px; padding: 10px 12px; }
  .kv-k { font-size: 11px; color: var(--ink-soft); text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700; }
  .kv-v { font-size: 17px; font-weight: 800; color: var(--ink); margin-top: 2px; }
  .kv-s { font-size: 11.5px; color: var(--ink-soft); margin-top: 2px; }

  .notice { background: #f6f3e8; border: 1px solid #dfd5b7; color: #473a15; border-radius: 8px; padding: 10px 13px; font-size: 12.5px; margin-top: 10px; }
  .sha-cell { font-size: 11px; color: var(--ink-soft); word-break: break-all; max-width: 240px; }

  footer { border-top: 1px solid var(--border); padding: 18px 20px 30px; color: var(--ink-soft); font-size: 12.5px; }
  .toast { position: fixed; right: 18px; bottom: 18px; background: var(--navy); color: #fff; padding: 10px 14px; border-radius: 8px; font-size: 13px; font-weight: 600; box-shadow: 0 6px 20px rgba(0,0,0,0.22); opacity: 0; pointer-events: none; transition: opacity 0.2s ease; }
  .toast.show { opacity: 1; }

  @media (max-width: 900px) {
    .kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .detail-grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 560px) {
    .hero { padding: 14px 12px 12px; }
    .eyebrow { font-size: 10px; margin-bottom: 3px; }
    h1 { font-size: clamp(18px, 5vw, 21px); margin-bottom: 0; }
    .subtitle { display: none; }
    .hero-top { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
    .downloads { margin-top: 10px; }
    .downloads summary { font-size: 12px; }
    .nav-tabs .tab-btn { flex: auto; justify-content: center; }
    .kpi-label { font-size: 10px; letter-spacing: .04em; }
    .kpi-val { line-height: 1.25; }
    .panel-title { font-size: 15px; }
    .filter-count { font-size: 12px; }
    .filter-count span { display: none; }
    .filter-tools { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
    .filter-tools input { grid-column: 1 / -1; font-size: 16px; }
    .filter-tools select { min-width: 0; padding-inline: 6px; }
    .region-row .pill { padding: 7px 8px; font-size: 12px; }
    .region-row .region-count { display: none; }
    #open-compare-cta { width: 100%; }
    #clear-filters { font-size: 12px; padding: 6px 8px; }
    .nav-tabs { margin-top: 10px; gap: 6px; }
    .tab-btn { padding: 6px 10px; font-size: 12px; }
    .download-bar { margin-top: 10px; padding-top: 8px; gap: 5px; font-size: 11px; }
    .dl-link { padding: 3px 7px; font-size: 11px; }
    main { padding: 12px 10px 28px; }
    .kpi-grid { grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
    .kpi { padding: 9px 10px; }
    .kpi-val { font-size: 16px; }
    .kpi-sub { font-size: 11px; }
    .panel { padding: 12px 11px; margin-bottom: 12px; }
    .kv-list { grid-template-columns: 1fr; }
    th, td { padding: 8px 6px; font-size: 12px; }
  }
</style>
  <link rel="stylesheet" href="./src/studio/theme.css">
</head>
<body>
  <nav class="lf-nav" aria-label="Loopfunder">
  <div class="lf-inner">
    <a class="lf-brand" href="https://loopfunder.com/"><svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44" fill="none">
  <rect width="44" height="44" rx="13" fill="#114a3b"/>
  <g transform="rotate(-29 22 22)" stroke="#f9f7ef" stroke-width="3.5" stroke-linecap="round">
    <path d="M22 22c-3-5-5-8-9-8a8 8 0 0 0 0 16c4.5 0 6.3-3.7 9-8s5-8 9-8a8 8 0 0 1 0 16c-2.4 0-4.3-1.1-5.8-3.2"/>
    <circle cx="31" cy="22" r="2.4" stroke="none" fill="#ffd56b"/>
  </g>
</svg>Loopfunder</a>
    <a class="lf-browse" href="https://loopfunder.com/help-build">All projects</a>
    <a class="lf-board" href="https://loopfunder.com/help-build/us-rent-utility-atlas">Project board <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13 13 3M4 3h9v9"/></svg></a>
  </div>
</nav>
<header class="hero">
    <div class="atlas-splash"><div class="wrap"><div class="atlas-intro"><div class="hero-top">
      <div>
        <div class="eyebrow">HUD FY 2026 · Census and EIA 2024</div>
        <h1>US rents &amp; utilities</h1>
        <p class="subtitle">Compare gross rents, rent burden and electricity bills across 30 metro areas. Check a listing against local figures.</p>
      </div>
    </div></div></div></div>
    <div class="wrap"><div class="atlas-nav"><nav class="nav-tabs" aria-label="Atlas views">
      <button id="tab-atlas" class="tab-btn active" type="button">Directory</button>
      <button id="tab-compare" class="tab-btn" type="button">Compare <span id="compare-badge" class="badge-count">4</span></button>
      <button id="tab-single" class="tab-btn" type="button">Metro details</button>
    </nav><button id="copy-link-top" class="tab-btn" type="button" aria-label="Copy link with search and filters" title="Includes your current search and filters">Copy link</button></div>
    <details class="downloads">
      <summary>Data downloads and sources</summary>
      <div class="download-bar">
      <a class="dl-link" href="./data.csv" download>data.csv</a>
      <a class="dl-link" href="./data.ndjson" download>data.ndjson</a>
      <a class="dl-link" href="./catalog.json">catalog.json</a>
      <a class="dl-link" href="./datapackage.json">datapackage.json</a>
      <a class="dl-link" href="./use.txt">use.txt</a>
      <a class="dl-link" href="./docs/SOURCES.md">Sources &amp; SHA-256</a>
      </div>
    </details></div>
  </header>

<main class="wrap">
  <section id="kpi-strip" class="kpi-grid" aria-label="Summary of matching metros"></section>
  <div id="app-root"></div>
</main>

<footer class="wrap">
  <div><strong>Data Provenance &amp; Methodology:</strong> HUD Fair Market Rents (FY 2026, 40th percentile gross rent including essential utilities) from the official HUD eGIS FeatureServer; U.S. Census Bureau 2024 ACS 1-Year Summary Files (B01003, B25064, B19013, B25070) at the CBSA level; EIA 2024 Residential Average Monthly Bill (Table 5A, Forms EIA-861) reported at the primary state level for each metro.</div>
  <div style="margin-top:6px;">Data records and exports are dedicated to the public domain under <a href="./LICENSE-ASSETS">CC0-1.0</a>. Code is <a href="./LICENSE">Apache-2.0</a>. Repository: <a href="https://github.com/loopfunder/us-rent-utility-atlas">loopfunder/us-rent-utility-atlas</a>.</div>
</footer>

<div id="toast" class="toast" role="status" aria-live="polite"></div>

<script id="atlas-data" type="application/json">${payload}</script>
<script>
(() => {
  // Keep the offline viewer and the importable helpers on the same URL contract.
  const DEFAULT_COMPARE_IDS = ${JSON.stringify(DEFAULT_COMPARE_IDS)};
  const MAX_COMPARE = ${MAX_COMPARE};
  const METRO_ID_RE = ${METRO_ID_RE};
  const REGIONS = ${JSON.stringify(REGIONS)};
  const SORT_KEYS = ${JSON.stringify(SORT_KEYS)};
  ${parseAtlasUrl.toString()}
  ${buildAtlasUrl.toString()}
  ${compareListing.toString()}

  const METROS = JSON.parse(document.getElementById('atlas-data').textContent);
  const BY_ID = new Map(METROS.map((m) => [m.metro_id, m]));
  const STATES = ['All', ...Array.from(new Set(METROS.map((m) => m.primary_state))).sort()];

  const fmtUsd = (n, d = 0) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const fmtInt = (n) => Number(n).toLocaleString('en-US');
  const fmtPop = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : Math.round(n / 1e3) + 'K');
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const shortName = (name) => {
    const i = name.indexOf(',');
    if (i < 0) return name;
    const city = name.slice(0, i).split('-')[0];
    const st = name.slice(i + 1).trim();
    return city + ', ' + st;
  };
  const fmrValue = (m, br) => ({
    '0br': m.hud_fmr.fmr_0br_usd,
    '1br': m.hud_fmr.fmr_1br_usd,
    '2br': m.hud_fmr.fmr_2br_usd,
    '3br': m.hud_fmr.fmr_3br_usd,
    '4br': m.hud_fmr.fmr_4br_usd,
  }[br] ?? m.hud_fmr.fmr_2br_usd);

  const state = parseAtlasUrl(window.location.search, BY_ID.keys(), STATES);
  const buildShareUrl = () => buildAtlasUrl(state, window.location.href);

  function syncHistory() {
    try {
      const next = buildShareUrl();
      if (next !== window.location.href) window.history.replaceState(null, '', next);
    } catch (_) {}
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  async function copyShareLink() {
    const link = buildShareUrl();
    try {
      await navigator.clipboard.writeText(link);
      showToast('Link copied to clipboard');
    } catch (_) {
      showToast(link);
    }
  }

  function renderKpis(list) {
    const strip = document.getElementById('kpi-strip');
    strip.hidden = list.length === 0;
    if (!list.length) {
      strip.innerHTML = '';
      return;
    }
    const rents = list.map((m) => fmrValue(m, state.bedroom)).sort((a, b) => a - b);
    const middle = Math.floor(rents.length / 2);
    const median = rents.length % 2 ? rents[middle] : (rents[middle - 1] + rents[middle]) / 2;
    const burdens = list.map((m) => m.census_acs.rent_burden_30pct_plus_pct);
    const rates = list.map((m) => m.eia_electricity.cents_per_kwh);
    const range = (values, format) => {
      const low = Math.min(...values);
      const high = Math.max(...values);
      return low === high ? format(low) : format(low) + ' – ' + format(high);
    };
    const primary = new Set(list.map((m) => m.primary_state));
    const dc = primary.delete('DC');
    const stateCount = primary.size === 1 ? '1 state' : primary.size + ' states';
    const coverage = dc ? (primary.size ? stateCount + ' and DC' : 'District of Columbia') : stateCount;
    const stats = [
      ['Matching metros', list.length + ' of ' + METROS.length, coverage],
      [state.bedroom.toUpperCase() + ' HUD gross rent', range(rents, (v) => fmtUsd(v)), 'Median ' + fmtUsd(median, Number.isInteger(median) ? 0 : 2)],
      ['Rent burden ≥30%', range(burdens, (v) => v.toFixed(1) + '%'), 'Share of renters'],
      ['Electric rate', range(rates, (v) => v.toFixed(2) + '¢'), 'State average per kWh'],
    ];
    strip.innerHTML = stats.map(([label, value, note]) =>
      '<div class="kpi"><div class="kpi-label">' + label + '</div><div class="kpi-val num">' + value +
      '</div><div class="kpi-sub">' + note + '</div></div>'
    ).join('');
  }

  function filteredMetros() {
    const q = state.search.trim().toLowerCase();
    const list = METROS.filter((m) => {
      if (state.state !== 'All' && m.primary_state !== state.state) return false;
      if (q) {
        const hay = (m.metro_name + ' ' + m.primary_state + ' ' + m.cbsa_code + ' ' + m.region + ' ' + m.eia_electricity.state).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const keyFn = {
      population: (m) => m.census_acs.population,
      fmr: (m) => fmrValue(m, state.bedroom),
      acs_rent: (m) => m.census_acs.median_gross_rent_usd,
      burden: (m) => m.census_acs.rent_burden_30pct_plus_pct,
      elec_rate: (m) => m.eia_electricity.cents_per_kwh,
      elec_bill: (m) => m.eia_electricity.avg_monthly_bill_usd,
    }[state.sortBy] || ((m) => m.census_acs.population);
    list.sort((a, b) => (keyFn(b) - keyFn(a)) * (state.ascending ? -1 : 1));
    return list;
  }

  function renderAtlasOverviewChart(list) {
    const subset = list.slice(0, 12);
    if (!subset.length) return '<div class="panel-note">No metros match the active filters.</div>';
    const maxRent = Math.max(...subset.map((m) => fmrValue(m, state.bedroom)));
    const maxBill = Math.max(...subset.map((m) => m.eia_electricity.avg_monthly_bill_usd));
    const rentLabel = state.bedroom.toUpperCase() + ' gross rent';
    const rows = subset.map((m) => {
      const rent = fmrValue(m, state.bedroom);
      const bill = m.eia_electricity.avg_monthly_bill_usd;
      const stateLabel = esc(m.primary_state) + ' electric bill';
      return '<button type="button" class="metric-row" data-open-metro="' + m.metro_id + '">' +
        '<span class="metric-city">' + esc(shortName(m.metro_name)) + '</span>' +
        '<span class="metric-value"><span class="metric-caption">' + rentLabel + '</span>' +
        '<span class="metric-track" aria-hidden="true"><span style="width:' + (100 * rent / maxRent) + '%"></span></span>' +
        '<strong>' + fmtUsd(rent) + '</strong></span>' +
        '<span class="metric-value bill"><span class="metric-caption">' + stateLabel + '</span>' +
        '<span class="metric-track" aria-hidden="true"><span style="width:' + (100 * bill / maxBill) + '%"></span></span>' +
        '<strong>' + fmtUsd(bill, 2) + '</strong></span>' +
        '</button>';
    }).join('');
    return '<div class="metric-row metric-head" aria-hidden="true">' +
      '<span>Metro · First ' + subset.length + '</span><span>HUD FY 2026 · ' + rentLabel + '</span>' +
      '<span>EIA 2024 · State electric bill</span></div>' + rows +
      '<div class="panel-note chart-foot">Each column has its own scale. Select a metro to see all bedroom sizes and sources.</div>';
  }

  function burdenBadge(pct) {
    const cls = pct >= 58 ? 'tag-high' : (pct >= 52 ? 'tag-mid' : 'tag-low');
    return '<span class="tag ' + cls + '">' + pct.toFixed(1) + '%</span>';
  }

  function renderAtlasView() {
    const matches = filteredMetros();
    const list = state.region === 'All' ? matches : matches.filter((m) => m.region === state.region);
    renderKpis(list);
    const brLabel = state.bedroom.toUpperCase();
    const regionPills = REGIONS.map((r) => {
      const count = r === 'All' ? matches.length : matches.filter((m) => m.region === r).length;
      return '<button type="button" id="filter-' + r + '" aria-pressed="' + (state.region === r) + '" class="pill ' + (state.region === r ? 'active' : '') + '" data-region="' + r + '">' + r + '<span class="region-count"> (' + count + ')</span></button>';
    }).join('');
    const stateOpts = STATES.map((st) => '<option value="' + st + '"' + (state.state === st ? ' selected' : '') + '>' + (st === 'All' ? 'All states' : st) + '</option>').join('');

    const rowsHtml = list.map((m) => {
      const inCmp = state.compareIds.includes(m.metro_id);
      return (
        '<tr>' +
        '<td><button type="button" class="metro-link" data-open-metro="' + m.metro_id + '">' + esc(m.metro_name) + '</button>' +
        '<div class="sub-meta">' + esc(m.region) + ' · CBSA <span class="mono">' + m.cbsa_code + '</span> · Pop. ' + fmtPop(m.census_acs.population) + '</div></td>' +
        '<td class="num mono"><strong>' + fmtUsd(fmrValue(m, state.bedroom)) + '</strong></td>' +
        '<td class="num mono">' + fmtUsd(m.census_acs.median_gross_rent_usd) + '</td>' +
        '<td class="num">' + burdenBadge(m.census_acs.rent_burden_30pct_plus_pct) + '</td>' +
        '<td class="num mono">' + esc(m.primary_state) + ' · ' + m.eia_electricity.cents_per_kwh.toFixed(2) + '¢</td>' +
        '<td class="num mono">' + fmtUsd(m.eia_electricity.avg_monthly_bill_usd, 2) + '</td>' +
        '<td class="num"><button type="button" aria-pressed="' + inCmp + '" class="btn btn-sm ' + (inCmp ? 'btn-selected' : '') + '" data-toggle-compare="' + m.metro_id + '">' + (inCmp ? 'In Compare' : '+ Compare') + '</button> ' +
        '<button type="button" class="btn btn-sm" data-open-metro="' + m.metro_id + '">Details</button></td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">Find and rank metros</h2>' +
      '<div class="controls filter-count"><span role="status">' + list.length + ' of ' + METROS.length + ' metros</span>' +
      '<button class="btn" type="button" id="clear-filters">Clear filters</button></div></div>' +
      '<div class="controls filter-tools">' +
      '<input id="search-box" class="search-input" type="search" aria-label="Search metro, state or CBSA code" placeholder="Search metro, state or CBSA code" value="' + esc(state.search) + '">' +
      '<select id="state-select" class="select-input" aria-label="Filter by primary state">' + stateOpts + '</select>' +
      '<select id="sort-select" class="select-input" aria-label="Rank metros by">' +
      '<option value="population"' + (state.sortBy === 'population' ? ' selected' : '') + '>Population</option>' +
      '<option value="fmr"' + (state.sortBy === 'fmr' ? ' selected' : '') + '>' + brLabel + ' HUD rent</option>' +
      '<option value="acs_rent"' + (state.sortBy === 'acs_rent' ? ' selected' : '') + '>Median rent</option>' +
      '<option value="burden"' + (state.sortBy === 'burden' ? ' selected' : '') + '>Rent burden</option>' +
      '<option value="elec_rate"' + (state.sortBy === 'elec_rate' ? ' selected' : '') + '>Electric rate</option>' +
      '<option value="elec_bill"' + (state.sortBy === 'elec_bill' ? ' selected' : '') + '>Electric bill</option>' +
      '</select>' +
      '<button type="button" class="btn" id="sort-direction" title="Reverse sort direction">' + (state.ascending ? '↑ Lowest first' : '↓ Highest first') + '</button>' +
      '<select id="bedroom-select" class="select-input" aria-label="HUD FMR bedroom size">' +
      '<option value="0br"' + (state.bedroom === '0br' ? ' selected' : '') + '>Studio (0BR)</option>' +
      '<option value="1br"' + (state.bedroom === '1br' ? ' selected' : '') + '>1 bedroom</option>' +
      '<option value="2br"' + (state.bedroom === '2br' ? ' selected' : '') + '>2 bedrooms</option>' +
      '<option value="3br"' + (state.bedroom === '3br' ? ' selected' : '') + '>3 bedrooms</option>' +
      '<option value="4br"' + (state.bedroom === '4br' ? ' selected' : '') + '>4 bedrooms</option>' +
      '</select>' +
      '</div>' +
      '<div class="controls" style="justify-content:space-between;margin-bottom:4px;">' +
      '<div class="pill-row region-row">' + regionPills + '</div>' +
      '<button type="button" class="btn btn-primary" id="open-compare-cta">Compare selected metros (' + state.compareIds.length + ')</button>' +
      '</div>' +
      '</section>' +

      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">Monthly rent and electricity</h2>' +
      '<span class="panel-note">HUD gross rent includes essential utilities. Read the statewide electric bill separately.</span></div>' +
      renderAtlasOverviewChart(list) +
      '</section>' +

      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">Metro Comparison Directory</h2><span class="panel-note">HUD FY 2026 FMR · Census 2024 ACS 1-Year · EIA 2024 Table 5A</span></div>' +
      '<div class="table-wrap"><table><thead><tr>' +
      '<th>Metro area</th><th class="num">' + brLabel + ' FMR</th><th class="num">ACS gross rent</th>' +
      '<th class="num">Burden ≥30%</th><th class="num">State ¢/kWh</th><th class="num">State bill</th><th class="num">Actions</th>' +
      '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>' +
      '<div class="notice">HUD values cover the named fair market rent area. Census medians cover the metro as a whole. Electric rates and bills are averages for the primary state.</div>' +
      '</section>'
    );
  }

  function renderCompareChart(selected) {
    const width = 900;
    const height = 270;
    const padL = 56;
    const padB = 54;
    const padT = 18;
    const padR = 16;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxVal = Math.max(...selected.map((m) => m.hud_fmr.fmr_4br_usd), 2000);
    const step = Math.ceil(maxVal / 4 / 500) * 500;
    const yMax = step * 4;

    let grid = '';
    for (let v = 0; v <= yMax; v += step) {
      const y = padT + plotH - (v / yMax) * plotH;
      grid += '<line x1="' + padL + '" y1="' + y + '" x2="' + (width - padR) + '" y2="' + y + '" stroke="#e9e6dc" stroke-width="1"/>';
      grid += '<text x="' + (padL - 8) + '" y="' + (y + 4) + '" text-anchor="end" fill="#6b7280" font-size="11">' + fmtUsd(v) + '</text>';
    }

    const groupW = plotW / selected.length;
    const barW = Math.min(24, Math.max(10, Math.floor((groupW - 22) / 5)));
    const series = [
      { key: (m) => m.hud_fmr.fmr_0br_usd, color: '#6ba8a9', label: '0BR Studio FMR' },
      { key: (m) => m.hud_fmr.fmr_1br_usd, color: '#0d7377', label: '1BR FMR' },
      { key: (m) => m.hud_fmr.fmr_2br_usd, color: '#0f2b38', label: '2BR FMR' },
      { key: (m) => m.hud_fmr.fmr_3br_usd, color: '#3b6d8c', label: '3BR FMR' },
      { key: (m) => m.hud_fmr.fmr_4br_usd, color: '#a65d18', label: '4BR FMR' },
    ];

    const groups = selected.map((m, gi) => {
      const cx = padL + gi * groupW + groupW / 2;
      const totalBarsW = series.length * (barW + 2);
      const startX = cx - totalBarsW / 2;
      const rects = series.map((s, si) => {
        const val = s.key(m);
        const bh = Math.max(2, (val / yMax) * plotH);
        const x = startX + si * (barW + 2);
        const y = padT + plotH - bh;
        return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW + '" height="' + bh.toFixed(1) + '" rx="2" fill="' + s.color + '"><title>' + esc(shortName(m.metro_name)) + ' — ' + s.label + ': ' + fmtUsd(val) + '</title></rect>';
      }).join('');
      return rects + '<text x="' + cx.toFixed(1) + '" y="' + (height - 26) + '" text-anchor="middle" fill="#0f2b38" font-size="11.5" font-weight="700">' + esc(shortName(m.metro_name)) + '</text>' +
        '<text x="' + cx.toFixed(1) + '" y="' + (height - 10) + '" text-anchor="middle" fill="#6b7280" font-size="10.5">Burden ' + m.census_acs.rent_burden_30pct_plus_pct.toFixed(1) + '%</text>';
    }).join('');

    const legend = series.map((s) => '<span class="legend-item"><span class="swatch" style="background:' + s.color + '"></span>' + s.label + '</span>').join('');
    return '<div class="legend">' + legend + '</div><div class="chart-wrap"><svg aria-hidden="true" viewBox="0 0 ' + width + ' ' + height + '" width="100%" style="min-width:' + Math.max(460, selected.length * 175) + 'px;display:block">' + grid + groups + '</svg></div>';
  }

  function renderCompareView() {
    const selected = state.compareIds.map((id) => BY_ID.get(id)).filter(Boolean);
    const chips = selected.map((m) =>
      '<span class="chip">' + esc(shortName(m.metro_name)) +
      (selected.length > 2 ? '<button type="button" data-remove-compare="' + m.metro_id + '" aria-label="Remove ' + esc(m.metro_name) + '">×</button>' : '') +
      '</span>'
    ).join('');

    const addOpts = METROS.filter((m) => !state.compareIds.includes(m.metro_id))
      .map((m) => '<option value="' + m.metro_id + '">' + esc(m.metro_name) + ' (' + m.region + ')</option>')
      .join('');

    const headers = selected.map((m) =>
      '<th class="num"><button type="button" class="metro-link" data-open-metro="' + m.metro_id + '">' + esc(shortName(m.metro_name)) + '</button><div class="sub-meta">CBSA ' + m.cbsa_code + ' · ' + esc(m.region) + '</div></th>'
    ).join('');

    const metricRows = [
      ['2024 Population (ACS)', (m) => fmtInt(m.census_acs.population)],
      ['HUD FY26 Studio (0BR) FMR', (m) => fmtUsd(m.hud_fmr.fmr_0br_usd)],
      ['HUD FY26 1-Bedroom FMR', (m) => fmtUsd(m.hud_fmr.fmr_1br_usd)],
      ['HUD FY26 2-Bedroom FMR', (m) => '<strong>' + fmtUsd(m.hud_fmr.fmr_2br_usd) + '</strong>'],
      ['HUD FY26 3-Bedroom FMR', (m) => fmtUsd(m.hud_fmr.fmr_3br_usd)],
      ['HUD FY26 4-Bedroom FMR', (m) => fmtUsd(m.hud_fmr.fmr_4br_usd)],
      ['Census 2024 · Median gross rent', (m) => fmtUsd(m.census_acs.median_gross_rent_usd)],
      ['Census 2024 Median Household Income', (m) => fmtUsd(m.census_acs.median_household_income_usd)],
      ['Rent burden ≥30%', (m) => burdenBadge(m.census_acs.rent_burden_30pct_plus_pct)],
      ['EIA State Electric Rate (2024)', (m) => m.eia_electricity.cents_per_kwh.toFixed(2) + '¢/kWh (' + esc(m.eia_electricity.state_abbr) + ')'],
      ['EIA Avg Monthly Consumption', (m) => fmtInt(Math.round(m.eia_electricity.avg_monthly_kwh)) + ' kWh'],
      ['EIA Avg Monthly Electric Bill', (m) => fmtUsd(m.eia_electricity.avg_monthly_bill_usd, 2)],
      ['Canonical JSON Record', (m) => '<a href="./data/' + m.metro_id + '/data.json" download="' + m.metro_id + '-data.json">data/' + m.metro_id + '/data.json</a>'],
    ].map(([label, fn]) => '<tr><td><strong>' + label + '</strong></td>' + selected.map((m) => '<td class="num mono">' + fn(m) + '</td>').join('') + '</tr>').join('');

    // Pick one representative per primary state when comparing state averages.
    const byPopulation = [...METROS].sort((a, b) => b.census_acs.population - a.census_acs.population);
    const states = byPopulation.filter((m, i) => byPopulation.findIndex((x) => x.primary_state === m.primary_state) === i);
    const extremes = (list, value) => {
      const ranked = [...list].sort((a, b) => value(a) - value(b));
      return [...new Set([...ranked.slice(0, 2), ...ranked.slice(-2)])];
    };
    const presets = [
      ['Largest populations', byPopulation.slice(0, 5)],
      [state.bedroom.toUpperCase() + ' rent · low and high', extremes(METROS, (m) => fmrValue(m, state.bedroom))],
      ['State bills · low and high', extremes(states, (m) => m.eia_electricity.avg_monthly_bill_usd)],
      ['Rent burden · low and high', extremes(METROS, (m) => m.census_acs.rent_burden_30pct_plus_pct)],
    ].map(([label, metros]) =>
      '<button type="button" class="pill" data-preset="' + metros.map((m) => m.metro_id).join(',') + '">' + label + '</button>'
    ).join('');

    const controls =
      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">Multi-Metro Rent &amp; Utility Comparator (up to 6 metros)</h2>' +
      '<button type="button" class="btn btn-primary" id="copy-compare-link">Copy Compare Link</button></div>' +
      '<div class="compare-bar">' + chips +
      (selected.length < MAX_COMPARE ? '<select id="add-compare-select" class="select-input" aria-label="Add metro to comparison"><option value="">+ Add metro...</option>' + addOpts + '</select>' : '') +
      '</div>' +
      '<div class="pill-row">' + presets + '</div>' +
      '</section>';
    if (selected.length < 2) {
      const prompt = selected.length ? 'Choose one more metro to compare.' : 'Choose at least two metros to compare.';
      return controls + '<div class="panel" role="status">' + prompt + '</div>';
    }
    return (
      controls +
      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">HUD gross rent by bedroom count</h2><span class="panel-note">Figures for all five sizes are listed below</span></div>' +
      renderCompareChart(selected) +
      '</section>' +

      '<section class="panel">' +
      '<div class="panel-head"><h2 class="panel-title">Side-by-Side Metric Matrix</h2><span class="panel-note">Verified HUD FY26 · Census 2024 ACS 1-Year · EIA 2024 Table 5A</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Metric</th>' + headers + '</tr></thead><tbody>' + metricRows + '</tbody></table></div>' +
      '<div class="notice">HUD gross rent already includes essential utilities. Adding the statewide electric bill would count electricity twice.</div>' +
      '</section>'
    );
  }

  function renderSingleView() {
    const m = BY_ID.get(state.metro) || METROS[0];
    const fmr = m.hud_fmr;
    const acs = m.census_acs;
    const eia = m.eia_electricity;
    const inCmp = state.compareIds.includes(m.metro_id);
    const maxFmr = Math.max(fmr.fmr_4br_usd, 1);

    const metroSelect = METROS.map((x) =>
      '<option value="' + x.metro_id + '"' + (x.metro_id === m.metro_id ? ' selected' : '') + '>' + x.metro_id.toUpperCase() + ' — ' + esc(x.metro_name) + '</option>'
    ).join('');

    const sizeOptions = ['Studio', '1 bedroom', '2 bedrooms', '3 bedrooms', '4 bedrooms'].map((label, i) =>
      '<option value="' + i + 'br"' + (state.bedroom === i + 'br' ? ' selected' : '') + '>' + label + '</option>'
    ).join('');
    const fmrLadder = [
      ['Studio (0BR)', fmr.fmr_0br_usd],
      ['1-Bedroom', fmr.fmr_1br_usd],
      ['2-Bedroom', fmr.fmr_2br_usd],
      ['3-Bedroom', fmr.fmr_3br_usd],
      ['4-Bedroom', fmr.fmr_4br_usd],
    ].map(([lbl, val]) =>
      '<div class="bar-row"><span>' + lbl + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.round((val / maxFmr) * 100) + '%"></div></div><strong class="num mono">' + fmtUsd(val) + '</strong></div>'
    ).join('');

    const sourceRows = Object.entries(m.sources).sort(([a], [b]) => a.localeCompare(b)).map(([k, s]) =>
      '<tr>' +
      '<td class="mono">' + esc(k) + '</td>' +
      '<td>' + esc(s.agency) + '<div class="sub-meta">' + esc(s.dataset) + '</div></td>' +
      '<td class="mono">' + esc(s.fetch_date) + '</td>' +
      '<td class="num mono">' + fmtInt(s.bytes) + ' B</td>' +
      '<td class="mono sha-cell">' + esc(s.sha256) + '</td>' +
      '<td><a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Official Source</a></td>' +
      '</tr>'
    ).join('');

    return (
      '<section class="panel">' +
      '<div class="panel-head">' +
      '<div><div class="sub-meta mono">' + m.metro_id.toUpperCase() + ' · CBSA ' + m.cbsa_code + ' · ' + esc(m.region) + ' · Primary State: ' + esc(m.primary_state) + '</div>' +
      '<h2 class="panel-title" style="font-size:21px;margin-top:2px;">' + esc(m.metro_name) + '</h2></div>' +
      '<div class="controls" style="margin:0;">' +
      '<select id="single-metro-select" class="select-input" aria-label="Switch metro">' + metroSelect + '</select>' +
      '<button id="single-compare" type="button" aria-pressed="' + inCmp + '" class="btn ' + (inCmp ? 'btn-selected' : '') + '" data-toggle-compare="' + m.metro_id + '">' + (inCmp ? 'In Compare' : '+ Add to Compare') + '</button>' +
      '<a class="btn" href="./data/' + m.metro_id + '/data.json" download="' + m.metro_id + '-data.json">Download JSON</a>' +
      '<button type="button" class="btn btn-primary" id="copy-single-link">Copy Link</button>' +
      '</div></div>' +
      '</section>' +

      '<div class="detail-grid">' +
      '<section class="panel" style="margin:0;">' +
      '<h3 class="panel-title">HUD FY ' + fmr.fy + ' Fair Market Rents</h3>' +
      '<div class="panel-note" style="margin-bottom:10px;">' + esc(fmr.area_name) + ' (<span class="mono">' + esc(fmr.fmr_code) + '</span>)</div>' +
      fmrLadder +
      '</section>' +

      '<section class="panel" style="margin:0;">' +
      '<h3 class="panel-title">U.S. Census ' + acs.year + ' ACS 1-Year</h3>' +
      '<div class="panel-note" style="margin-bottom:8px;">CBSA GEOID <span class="mono">' + esc(acs.acs_geo_id) + '</span> · Population ' + fmtInt(acs.population) + '</div>' +
      '<div class="kv-list">' +
      '<div class="kv"><div class="kv-k">Median Gross Rent</div><div class="kv-v num">' + fmtUsd(acs.median_gross_rent_usd) + '/mo</div><div class="kv-s">Table B25064</div></div>' +
      '<div class="kv"><div class="kv-k">Median Household Income</div><div class="kv-v num">' + fmtUsd(acs.median_household_income_usd) + '/yr</div><div class="kv-s">Table B19013 · All households</div></div>' +
      '<div class="kv" style="grid-column:1 / -1;"><div class="kv-k">Renters spending at least 30% of income on gross rent</div>' +
      '<div class="kv-v num">' + acs.rent_burden_30pct_plus_pct.toFixed(1) + '%</div>' +
      '<div class="bar-track" style="margin:6px 0;"><div class="bar-fill ' + (acs.rent_burden_30pct_plus_pct >= 58 ? 'rust' : 'amber') + '" style="width:' + Math.min(100, acs.rent_burden_30pct_plus_pct) + '%"></div></div>' +
      '<div class="kv-s">' + fmtInt(acs.renter_households_30pct_plus) + ' of ' + fmtInt(acs.renter_households_computed) + ' renter households with a reported rent-to-income share (Table B25070)</div></div>' +
      '</div></section>' +

      '<section class="panel" style="margin:0;">' +
      '<h3 class="panel-title">EIA Residential Electricity (' + esc(eia.state) + ')</h3>' +
      '<div class="panel-note" style="margin-bottom:8px;">' + esc(eia.geography_note) + ' · ' + esc(eia.period) + '</div>' +
      '<div class="kv-list">' +
      '<div class="kv"><div class="kv-k">Average Rate</div><div class="kv-v num">' + eia.cents_per_kwh.toFixed(2) + ' ¢/kWh</div><div class="kv-s">' + esc(eia.state) + ' statewide residential average</div></div>' +
      '<div class="kv"><div class="kv-k">Average Monthly Bill</div><div class="kv-v num">' + fmtUsd(eia.avg_monthly_bill_usd, 2) + '/mo</div><div class="kv-s">' + fmtInt(Math.round(eia.avg_monthly_kwh)) + ' kWh/mo avg usage</div></div>' +
      '<div class="kv" style="grid-column:1 / -1;"><div class="kv-k">Residential Utility Customers (' + esc(eia.state_abbr) + ')</div><div class="kv-v num">' + fmtInt(eia.customers) + '</div><div class="kv-s">Source: EIA Table 5A (Forms EIA-861)</div></div>' +
      '</div></section>' +

      '<section class="panel" style="margin:0;">' +
      '<h3 class="panel-title">Compare a listing</h3>' +
      '<p class="panel-note" id="listing-note">HUD gross rent includes essential utilities. Enter monthly rent and only the essential utilities billed separately. Enter 0 if all are included. The state bill is a separate reference.</p>' +
      '<div class="listing-fields">' +
      '<label>Unit size<select class="select-input" id="listing-size">' + sizeOptions + '</select></label>' +
      '<label>Rent ($)<input class="search-input" id="listing-rent" inputmode="decimal" type="number" step="0.01" min="0" autocomplete="off" aria-describedby="listing-note"></label>' +
      '<label>Utilities ($)<input class="search-input" id="listing-utilities" inputmode="decimal" type="number" step="0.01" min="0" autocomplete="off" aria-describedby="listing-note"></label>' +
      '</div>' +
      '<output id="listing-result" class="num" for="listing-rent listing-utilities listing-size" aria-live="polite">Enter both amounts to compare with the FY 2026 HUD rent.</output>' +
      '<p class="panel-note">Amounts stay in this view and are excluded from shared links.</p>' +
      '</section>' +
      '</div>' +

      '<section class="panel">' +
      '<div class="panel-head"><h3 class="panel-title">Verified Source Provenance &amp; SHA-256 Checksums</h3><a class="btn btn-sm" href="./thumbs/' + m.metro_id + '.svg" target="_blank">View SVG Card</a></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Key</th><th>Agency &amp; Dataset</th><th>Fetched</th><th class="num">Bytes</th><th>SHA-256 Digest</th><th>Link</th></tr></thead><tbody>' + sourceRows + '</tbody></table></div>' +
      '</section>'
    );
  }

  function render() {
    const activeId = document.activeElement?.id;
    document.getElementById('tab-atlas').classList.toggle('active', state.view === 'atlas');
    document.getElementById('tab-compare').classList.toggle('active', state.view === 'compare');
    document.getElementById('tab-single').classList.toggle('active', state.view === 'single');
    document.getElementById('compare-badge').textContent = String(state.compareIds.length);
    syncHistory();

    const root = document.getElementById('app-root');
    document.getElementById('kpi-strip').hidden = state.view !== 'atlas';
    if (state.view === 'compare') root.innerHTML = renderCompareView();
    else if (state.view === 'single') root.innerHTML = renderSingleView();
    else root.innerHTML = renderAtlasView();
    bindViewEvents();
    if (activeId) document.getElementById(activeId)?.focus({ preventScroll: true });
  }

  function toggleCompare(id) {
    if (!BY_ID.has(id)) return;
    if (state.compareIds.includes(id)) {
      if (state.compareIds.length <= 2 && state.view === 'compare') {
        showToast('Keep at least 2 metros in comparator');
        return;
      }
      state.compareIds = state.compareIds.filter((x) => x !== id);
    } else {
      if (state.compareIds.length >= MAX_COMPARE) {
        showToast('Comparator holds up to 6 metros');
        return;
      }
      state.compareIds = [...state.compareIds, id];
    }
    // Keep the active listing in the DOM. Its numbers never enter shareable state.
    if (state.view === 'single') {
      const toggle = document.getElementById('single-compare');
      const included = state.compareIds.includes(id);
      toggle.classList.toggle('btn-selected', included);
      toggle.textContent = included ? 'In Compare' : '+ Add to Compare';
      toggle.setAttribute('aria-pressed', String(included));
      document.getElementById('compare-badge').textContent = String(state.compareIds.length);
      syncHistory();
      return;
    }
    render();
  }

  function bindViewEvents() {
    const root = document.getElementById('app-root');
    root.querySelectorAll('[data-open-metro]').forEach((el) => {
      el.addEventListener('click', () => {
        state.metro = el.getAttribute('data-open-metro');
        state.view = 'single';
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    root.querySelectorAll('[data-toggle-compare]').forEach((el) => {
      el.addEventListener('click', () => toggleCompare(el.getAttribute('data-toggle-compare')));
    });
    root.querySelectorAll('[data-remove-compare]').forEach((el) => {
      el.addEventListener('click', () => toggleCompare(el.getAttribute('data-remove-compare')));
    });
    root.querySelectorAll('[data-region]').forEach((el) => {
      el.addEventListener('click', () => {
        state.region = el.getAttribute('data-region');
        render();
      });
    });
    root.querySelectorAll('[data-preset]').forEach((el) => {
      el.addEventListener('click', () => {
        state.compareIds = el.getAttribute('data-preset').split(',').filter((id) => BY_ID.has(id));
        render();
      });
    });

    const searchBox = document.getElementById('search-box');
    if (searchBox) {
      searchBox.addEventListener('input', (e) => {
        state.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.getElementById('search-box');
        if (next) { next.focus(); next.setSelectionRange(pos, pos); }
      });
    }
    const clear = document.getElementById('clear-filters');
    if (clear) clear.addEventListener('click', () => {
      Object.assign(state, { search: '', region: 'All', state: 'All' });
      render();
    });
    const direction = document.getElementById('sort-direction');
    if (direction) direction.addEventListener('click', () => { state.ascending = !state.ascending; render(); });
    const stateSel = document.getElementById('state-select');
    if (stateSel) stateSel.addEventListener('change', (e) => { state.state = e.target.value; render(); });
    const sortSel = document.getElementById('sort-select');
    if (sortSel) sortSel.addEventListener('change', (e) => { state.sortBy = e.target.value; render(); });
    const brSel = document.getElementById('bedroom-select');
    if (brSel) brSel.addEventListener('change', (e) => { state.bedroom = e.target.value; render(); });
    const openCmp = document.getElementById('open-compare-cta');
    if (openCmp) openCmp.addEventListener('click', () => {
      state.view = 'compare';
      render();
    });
    const addCmp = document.getElementById('add-compare-select');
    if (addCmp) addCmp.addEventListener('change', (e) => {
      if (e.target.value) toggleCompare(e.target.value);
    });
    const listing = document.getElementById('listing-result');
    if (listing) {
      const size = document.getElementById('listing-size');
      const rent = document.getElementById('listing-rent');
      const utilities = document.getElementById('listing-utilities');
      const recalculate = () => {
        const result = compareListing(BY_ID.get(state.metro), size.value, rent.value, utilities.value);
        if (!result) {
          listing.textContent = 'Enter both amounts as nonnegative dollars with up to two decimal places.';
          return;
        }
        const diff = result.differenceUsd;
        const comparison = diff === 0 ? ' matches' : ' is ' + fmtUsd(Math.abs(diff), 2) + (diff > 0 ? ' above' : ' below');
        listing.textContent = fmtUsd(result.totalUsd, 2) + ' a month' + comparison + ' the HUD benchmark of ' + fmtUsd(result.referenceUsd) + '.';
      };
      rent.addEventListener('input', recalculate);
      utilities.addEventListener('input', recalculate);
      size.addEventListener('change', recalculate);
    }
    const singleSel = document.getElementById('single-metro-select');
    if (singleSel) singleSel.addEventListener('change', (e) => { state.metro = e.target.value; render(); });
    const copyCmp = document.getElementById('copy-compare-link');
    if (copyCmp) copyCmp.addEventListener('click', copyShareLink);
    const copySingle = document.getElementById('copy-single-link');
    if (copySingle) copySingle.addEventListener('click', copyShareLink);
  }

  document.getElementById('tab-atlas').addEventListener('click', () => { state.view = 'atlas'; render(); });
  document.getElementById('tab-compare').addEventListener('click', () => {
    state.view = 'compare';
    render();
  });
  document.getElementById('tab-single').addEventListener('click', () => { state.view = 'single'; render(); });
  document.getElementById('copy-link-top').addEventListener('click', copyShareLink);

  render();
})();
</script>
</body>
</html>
`;
}

const root = process.cwd();
const dataDir = path.join(root, 'data');
const thumbsDir = path.join(root, 'thumbs');
fs.mkdirSync(thumbsDir, { recursive: true });

const slotDirs = fs
  .readdirSync(dataDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && /^m\d{3}$/.test(e.name))
  .map((e) => e.name)
  .sort();

if (slotDirs.length === 0) {
  console.error('No data/mNNN/data.json records found. Run python3 tools/fetch-public-data.py first.');
  process.exit(1);
}

const entries = slotDirs.map((id) => {
  const rel = `data/${id}/data.json`;
  const raw = fs.readFileSync(path.join(root, rel));
  const data = JSON.parse(raw.toString('utf8'));
  return { id, rel, bytes: raw.length, sha256: sha256(raw), data };
});

// 1. Write thumbs/m001.svg..m030.svg
for (const e of entries) {
  fs.writeFileSync(path.join(thumbsDir, `${e.id}.svg`), renderThumbSvg(e.data), 'utf8');
}

// 2. Write data/all.ndjson
const ndjsonText = entries.map((e) => JSON.stringify({ id: e.id, ...e.data })).join('\n') + '\n';
fs.writeFileSync(path.join(dataDir, 'all.ndjson'), ndjsonText, 'utf8');

// 3. Write data/index.json
const indexData = buildIndexData(root, { local: false });
fs.writeFileSync(path.join(dataDir, 'index.json'), JSON.stringify(indexData, null, 2) + '\n', 'utf8');

// 4. Write datapackage.json (Frictionless Data Package v1)
const ndjsonBuf = Buffer.from(ndjsonText, 'utf8');
const datapackage = {
  profile: 'tabular-data-package',
  name: 'us-rent-utility-atlas',
  title: 'US Metro Rent & Utility Atlas',
  description: 'Canonical CC0-1.0 records combining HUD FY 2026 Fair Market Rents, U.S. Census 2024 ACS 1-Year rent and income metrics, and EIA 2024 state residential electricity prices across 30 major U.S. metro areas.',
  homepage: 'https://loopfunder.github.io/us-rent-utility-atlas/',
  licenses: [
    {
      name: 'CC0-1.0',
      title: 'Creative Commons Zero v1.0 Universal',
      path: 'https://creativecommons.org/publicdomain/zero/1.0/',
    },
  ],
  sources: [
    {
      title: 'HUD FY 2026 Fair Market Rents (eGIS FeatureServer)',
      path: 'https://services.arcgis.com/VTyQ9soqVukalItT/ArcGIS/rest/services/Fair_Market_Rents/FeatureServer/0',
    },
    {
      title: 'EIA 2024 Average Monthly Bill - Residential (Table 5A, Forms EIA-861)',
      path: 'https://www.eia.gov/electricity/sales_revenue_price/xls/table_5A.xlsx',
    },
    {
      title: 'U.S. Census Bureau 2024 ACS 1-Year Summary Files (B01003, B19013, B25064, B25070)',
      path: 'https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/',
    },
  ],
  resources: [
    {
      name: 'all-metros-ndjson',
      path: 'data/all.ndjson',
      mediatype: 'application/x-ndjson',
      bytes: ndjsonBuf.length,
      hash: `sha256:${sha256(ndjsonBuf)}`,
    },
    ...entries.map((e) => ({
      name: e.id,
      title: e.data.metro_name,
      path: e.rel,
      mediatype: 'application/json',
      bytes: e.bytes,
      hash: `sha256:${e.sha256}`,
    })),
  ],
};
fs.writeFileSync(path.join(root, 'datapackage.json'), JSON.stringify(datapackage, null, 2) + '\n', 'utf8');

// 5. Write index.html
fs.writeFileSync(path.join(root, 'index.html'), buildHtml(entries.map((e) => e.data)), 'utf8');

console.log(`ATLAS BUILT: ${entries.length} thumbs, data/all.ndjson, data/index.json, datapackage.json, index.html`);
