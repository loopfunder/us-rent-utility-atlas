# US Metro Rent & Utility Atlas

Open, verifiable housing rent and residential electricity benchmarks across the 30 largest U.S. metropolitan areas (`m001` through `m030`).

**Live interactive atlas:** https://loopfunder.github.io/us-rent-utility-atlas/

## What Is Included

Each canonical record (`data/m001/data.json` through `data/m030/data.json`) combines freshly extracted values from three official U.S. federal datasets with exact source URLs, fetch dates, byte counts, and SHA-256 digests:

1. **U.S. Department of Housing and Urban Development (HUD) — FY 2026 Fair Market Rents:** Studio (0BR), 1BR, 2BR, 3BR, and 4BR FMR benchmarks per principal HUD Metro FMR Area from HUD's official eGIS FeatureServer (`HUD.Official.Content`).
2. **U.S. Energy Information Administration (EIA) — 2024 Average Monthly Bill - Residential (Table 5A, Forms EIA-861):** State-level average residential electricity price (cents/kWh), average monthly consumption (kWh), and average monthly bill (USD) for each metro's primary state.
3. **U.S. Census Bureau — 2024 American Community Survey (ACS) 1-Year Summary Files:** CBSA-level total population (`B01003`), median gross rent (`B25064`), median household income (`B19013`), and rent-burdened renter households spending 30% or more of household income on gross rent (`B25070`).

Full provenance URLs and SHA-256 hashes are listed in [docs/SOURCES.md](./docs/SOURCES.md).

## Reuse and Bulk Exports

- **Interactive site:** https://loopfunder.github.io/us-rent-utility-atlas/
  - Single metro deep link: `?view=single&metro=m001`
  - Multi-metro comparator deep link: `?view=compare&metros=m001,m002,m003`
- **Machine-readable exports:** `catalog.json`, `data.csv`, `data.ndjson`, `datapackage.json`, and `use.txt`.
- **Reproduce from official federal sources:**

```bash
python3 tools/fetch-public-data.py
node tools/build-atlas.mjs
npm run check -- --all
npm test
```

## Licence

- Data records (`data/`, `thumbs/`, `datapackage.json`, and bulk exports) are dedicated to the public domain under **CC0-1.0** (`LICENSE-ASSETS`).
- Code and scripts are licensed under **Apache-2.0** (`LICENSE`).
