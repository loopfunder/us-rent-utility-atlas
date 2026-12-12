# US Metro Rent & Utility Atlas

Open, verifiable housing rent and residential electricity benchmarks across the 30 largest U.S. metropolitan areas (`m001` through `m030`).

**Live interactive atlas:** https://loopfunder.github.io/us-rent-utility-atlas/

[Review a worked example](docs/QUALITY-GAUNTLET.md) and check its source, arithmetic and presentation.

## What Is Included

Each canonical record (`data/m001/data.json` through `data/m030/data.json`) combines freshly extracted values from three official U.S. federal datasets with exact source URLs, fetch dates, byte counts, and SHA-256 digests:

1. **U.S. Department of Housing and Urban Development (HUD) — FY 2026 Fair Market Rents:** Studio (0BR), 1BR, 2BR, 3BR, and 4BR FMR benchmarks per principal HUD Metro FMR Area from HUD's official eGIS FeatureServer (`HUD.Official.Content`).
2. **U.S. Energy Information Administration (EIA) — 2024 Average Monthly Bill - Residential (Table 5A, Forms EIA-861):** State-level average residential electricity price (cents/kWh), average monthly consumption (kWh), and average monthly bill (USD) for each metro's primary state.
3. **U.S. Census Bureau — 2024 American Community Survey (ACS) 1-Year Summary Files:** CBSA-level total population (`B01003`), median gross rent (`B25064`), median household income (`B19013`), and rent-burdened renter households spending 30% or more of household income on gross rent (`B25070`).

Full provenance URLs and SHA-256 hashes are listed in [docs/SOURCES.md](./docs/SOURCES.md).

## Compare a listing

[HUD Fair Market Rents](https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol4/pdf/CFR-2025-title24-vol4-sec888-113.pdf) include essential utilities. The [EIA electricity bill](https://www.eia.gov/electricity/sales_revenue_price/pdf/table_5A.pdf) is an independent residential average for the metro’s primary state. Adding the two would count electricity twice.

Choose a metro and bedroom size. Enter a monthly asking rent and any essential utilities the tenant pays separately. Enter zero if the rent covers those utilities. A blank field leaves the comparison open. Amounts stay in the current view and are excluded from shared links. For example, $2,499.25 in rent plus $119.75 in separate utilities is $2,619 a month. That is $291 below the New York HUD area's FY 2026 two-bedroom benchmark of $2,910.

For reuse, `compareListing(record, bedroom, rent, utilities)` in `src/atlas-state.mjs` replaces `combinedMonthlyUsd`. It returns the listing total, signed difference and HUD reference in dollars, or `null` for incomplete or invalid inputs.

The rent burden share comes from [ACS B25070](https://api.census.gov/data/2024/acs/acs1/groups/B25070.html). Its denominator excludes households without a computed share. Median rent and median household income are separate statistics.

## Reuse and Bulk Exports

- **Interactive site:** https://loopfunder.github.io/us-rent-utility-atlas/
  - Single metro deep link: `?view=single&metro=m001`
  - Multi-metro comparator deep link: `?view=compare&metros=m001,m002,m003`
  - [Lowest four-bedroom rents in the West](https://loopfunder.github.io/us-rent-utility-atlas/?region=West&sort=fmr&dir=asc&bedroom=4br)
  - Shared links include the search text (`q`), primary state, region, sort, direction, bedroom count and selected metros. An explicit empty `metros=` preserves a cleared selection. Clearing the location filters keeps the chosen bedroom size and comparison.
  - Comparison shortcuts use all metros. The state bill shortcut uses one metro per primary state, choosing the most populous representative. The low and high shortcuts show the two smallest and two largest values in ascending order.
- **Machine-readable exports:** `catalog.json`, `data.csv`, `data.ndjson`, `datapackage.json`, and `use.txt`.

## Reproduce this edition

For an offline rebuild, use Node 20+ with the checked-in records. Run the refresh tests with Python 3.10+ and its standard library.

```sh
npm run check -- --all
npm run build
npm test
python3 -B test/test_public_data.py -v
```

To compare against live federal sources, run `python3 tools/fetch-public-data.py` in a disposable checkout that includes the current records. A successful run regenerates the 30 records and `docs/SOURCES.md`, including fresh fetch dates. Review the differences and repeat the offline checks. Credits and desk item definitions remain unchanged.

The [HUD service](https://services.arcgis.com/VTyQ9soqVukalItT/ArcGIS/rest/services/Fair_Market_Rents/FeatureServer/0) returns area codes and rents without a fiscal year field. This edition checks each response URL, SHA-256 and byte count against the corresponding FY 2026 record. The [EIA workbook](https://www.eia.gov/electricity/sales_revenue_price/xls/table_5A.xlsx) must identify the 2024 residential table. A source change or incomplete download stops the refresh before output is written.

If a check fails, compare the returned source with the [dated HUD schedules](https://www.huduser.gov/portal/datasets/fmr.html) and [EIA releases](https://www.eia.gov/electricity/sales_revenue_price/). Review differences before updating a source digest. A new year requires a deliberate revision to the data, labels and tests together.

## Licence

- Data records (`data/`, `thumbs/`, `datapackage.json`, and bulk exports) are dedicated to the public domain under **CC0-1.0** (`LICENSE-ASSETS`).
- Code and scripts are licensed under **Apache-2.0** (`LICENSE`).
