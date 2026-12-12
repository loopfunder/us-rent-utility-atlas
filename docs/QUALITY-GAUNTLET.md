# Reviewing a rent comparison

Start with the [New York comparison](../data/m001/data.json). A reader should be able to tell which figures describe the HUD area, which describe the metro, and which describe the entire state.

## Check the comparison by hand

1. Find the HUD code `METRO35620MM5600` in the record. Its two-bedroom benchmark is 2,910 dollars a month for FY 2026. Check the bedroom count before comparing it with a listing.
2. A rent of 2,499.25 dollars plus 119.75 dollars in separately paid eligible utilities gives a gross monthly cost of 2,619 dollars. The difference from the benchmark is −291 dollars. Use zero for fully included utilities and leave an unknown amount blank.
3. The 2024 EIA figure describes residential customers across New York State. Keep it separate from a listing and from the HUD gross rent. The 2024 ACS figures describe the metro area. Check the geography and period shown beside each figure.
4. For the burden calculation, divide 1,801,195 by 3,465,378 and round the percentage to one decimal place. The result is 52.0%. The denominator counts renter households with a computed share.

Check [the source list](SOURCES.md) and the original agency links in the record. Match each source URL, year, geography, byte count and digest independently. The top-level `source_sha256` identifies the HUD response. Other inputs have their own entries under `sources`. A changed digest calls for reviewing the underlying release.

## Reproduce the checks offline

```sh
npm run rubric -- data/m001/data.json
npm run check -- --all
npm run build
npm test
```

The rubric checks the JSON envelope, including sorted keys, the final newline, licensing and original-work attestation. Check the numbers separately. Only attest to work you can release under CC0. For a blind assignment, derive your result independently.

Switch bedrooms on a narrow screen, clear a utility figure and try sharing the comparison. The missing value should remove the calculated difference. Personal listing amounts should stay out of the link. See the [refresh instructions](../README.md) before replacing source files.
