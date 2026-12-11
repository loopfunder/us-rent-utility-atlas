#!/usr/bin/env python3
"""
Reproducible public government data fetcher for US Metro Rent & Utility Atlas.

Downloads official public datasets directly from three U.S. federal agencies:
  1. HUD (U.S. Department of Housing and Urban Development)
     FY 2026 Fair Market Rents (0BR/1BR/2BR/3BR/4BR) via official HUD eGIS
     ArcGIS REST FeatureServer (owner: HUD.Official.Content).
  2. U.S. Energy Information Administration (EIA)
     2024 Average Monthly Bill - Residential (Table 5A, Forms EIA-861)
     state-level residential electricity rate (cents/kWh), average monthly
     consumption (kWh), and average monthly bill (USD).
  3. U.S. Census Bureau
     2024 American Community Survey (ACS) 1-Year Table-Based Summary Files
     by CBSA: B01003 (population), B25064 (median gross rent), B19013 (median
     household income), and B25070 (gross rent as % of household income).

Emits:
  - data/m001/data.json .. data/m030/data.json (canonical sorted-key CC0-1.0 JSON)
  - desk/items/m001.json .. desk/items/m030.json (matching metro slot metadata)
  - desk/credits.json (verified contributor credit ledger for ~atlas-curator)
  - docs/SOURCES.md (full agency provenance ledger with URLs, bytes, and SHA-256)

Pure Python 3 standard library (no third-party dependencies).
"""

from __future__ import annotations

import datetime
import hashlib
import json
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FETCH_DATE = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")

HUD_BASE_URL = (
    "https://services.arcgis.com/VTyQ9soqVukalItT/ArcGIS/rest/services/"
    "Fair_Market_Rents/FeatureServer/0/query"
)
EIA_TABLE_5A_URL = "https://www.eia.gov/electricity/sales_revenue_price/xls/table_5A.xlsx"
CENSUS_BASE = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF"
CENSUS_URLS = {
    "census_acs_geos": (
        f"{CENSUS_BASE}/documentation/Geos20241YR.txt",
        "U.S. Census Bureau",
        "2024 ACS 1-Year Summary File Geography Reference (Geos20241YR.txt)",
    ),
    "census_acs_b01003": (
        f"{CENSUS_BASE}/data/1YRData/acsdt1y2024-b01003.dat",
        "U.S. Census Bureau",
        "2024 ACS 1-Year Table B01003 (Total Population)",
    ),
    "census_acs_b25064": (
        f"{CENSUS_BASE}/data/1YRData/acsdt1y2024-b25064.dat",
        "U.S. Census Bureau",
        "2024 ACS 1-Year Table B25064 (Median Gross Rent)",
    ),
    "census_acs_b19013": (
        f"{CENSUS_BASE}/data/1YRData/acsdt1y2024-b19013.dat",
        "U.S. Census Bureau",
        "2024 ACS 1-Year Table B19013 (Median Household Income)",
    ),
    "census_acs_b25070": (
        f"{CENSUS_BASE}/data/1YRData/acsdt1y2024-b25070.dat",
        "U.S. Census Bureau",
        "2024 ACS 1-Year Table B25070 (Gross Rent as a Percentage of Household Income)",
    ),
}

# Top 30 most populous U.S. Metropolitan Statistical Areas in 2024 ACS 1-Year
# Estimates, paired with their principal HUD FY 2026 FMR area code, primary
# state, and official U.S. Census Bureau region.
METROS = [
    ("m001", "35620", "METRO35620MM5600", "NY", "New York", "Northeast"),
    ("m002", "31080", "METRO31080MM4480", "CA", "California", "West"),
    ("m003", "16980", "METRO16980M16980", "IL", "Illinois", "Midwest"),
    ("m004", "19100", "METRO19100M19100", "TX", "Texas", "South"),
    ("m005", "26420", "METRO26420M26420", "TX", "Texas", "South"),
    ("m006", "33100", "METRO33100MM5000", "FL", "Florida", "South"),
    ("m007", "47900", "METRO47900M47900", "DC", "District of Columbia", "South"),
    ("m008", "12060", "METRO12060M12060", "GA", "Georgia", "South"),
    ("m009", "37980", "METRO37980M37980", "PA", "Pennsylvania", "Northeast"),
    ("m010", "38060", "METRO38060M38060", "AZ", "Arizona", "West"),
    ("m011", "14460", "METRO14460MM1120", "MA", "Massachusetts", "Northeast"),
    ("m012", "40140", "METRO40140M40140", "CA", "California", "West"),
    ("m013", "41860", "METRO41860MM7360", "CA", "California", "West"),
    ("m014", "19820", "METRO19820M19820", "MI", "Michigan", "Midwest"),
    ("m015", "42660", "METRO42660MM7600", "WA", "Washington", "West"),
    ("m016", "33460", "METRO33460M33460", "MN", "Minnesota", "Midwest"),
    ("m017", "45300", "METRO45300M45300", "FL", "Florida", "South"),
    ("m018", "41740", "METRO41740M41740", "CA", "California", "West"),
    ("m019", "19740", "METRO19740M19740", "CO", "Colorado", "West"),
    ("m020", "36740", "METRO36740M36740", "FL", "Florida", "South"),
    ("m021", "16740", "METRO16740M16740", "NC", "North Carolina", "South"),
    ("m022", "12580", "METRO12580M12580", "MD", "Maryland", "South"),
    ("m023", "41180", "METRO41180M41180", "MO", "Missouri", "Midwest"),
    ("m024", "41700", "METRO41700M41700", "TX", "Texas", "South"),
    ("m025", "12420", "METRO12420M12420", "TX", "Texas", "South"),
    ("m026", "38900", "METRO38900M38900", "OR", "Oregon", "West"),
    ("m027", "40900", "METRO40900M40900", "CA", "California", "West"),
    ("m028", "38300", "METRO38300M38300", "PA", "Pennsylvania", "Northeast"),
    ("m029", "29820", "METRO29820M29820", "NV", "Nevada", "West"),
    ("m030", "17140", "METRO17140M17140", "OH", "Ohio", "Midwest"),
]


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "us-rent-utility-atlas-fetcher/1.0 (+https://github.com/loopfunder/us-rent-utility-atlas)"},
    )
    with urllib.request.urlopen(req, timeout=45) as resp:
        return resp.read()


def sha256_hex(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()


def parse_xlsx_first_sheet(xlsx_bytes: bytes) -> list[list[str | float | None]]:
    """Minimal stdlib XLSX reader for EIA Table 5A (sharedStrings + sheet1)."""
    import io

    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(io.BytesIO(xlsx_bytes)) as zf:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in zf.namelist():
            root_ss = ET.fromstring(zf.read("xl/sharedStrings.xml"))
            for si in root_ss.findall("s:si", ns):
                texts = [t.text or "" for t in si.findall(".//s:t", ns)]
                shared.append("".join(texts))

        sheet_name = "xl/worksheets/sheet1.xml"
        root_sh = ET.fromstring(zf.read(sheet_name))
        rows: list[list[str | float | None]] = []
        for row_el in root_sh.findall(".//s:sheetData/s:row", ns):
            row_vals: dict[int, str | float | None] = {}
            max_col = -1
            for c_el in row_el.findall("s:c", ns):
                ref = c_el.attrib.get("r", "")
                col_letters = "".join(ch for ch in ref if ch.isalpha())
                col_idx = 0
                for ch in col_letters:
                    col_idx = col_idx * 26 + (ord(ch.upper()) - ord("A") + 1)
                col_idx -= 1
                max_col = max(max_col, col_idx)
                t_attr = c_el.attrib.get("t")
                v_el = c_el.find("s:v", ns)
                if v_el is None or v_el.text is None:
                    row_vals[col_idx] = None
                elif t_attr == "s":
                    row_vals[col_idx] = shared[int(v_el.text)]
                elif t_attr in ("str", "inlineStr"):
                    row_vals[col_idx] = v_el.text
                else:
                    try:
                        row_vals[col_idx] = float(v_el.text)
                    except ValueError:
                        row_vals[col_idx] = v_el.text
            if max_col >= 0:
                rows.append([row_vals.get(i) for i in range(max_col + 1)])
        return rows


def parse_eia_table_5a(xlsx_bytes: bytes) -> tuple[str, dict[str, dict]]:
    rows = parse_xlsx_first_sheet(xlsx_bytes)
    title_line = str(rows[0][0] or "").strip() if rows else ""
    subtitle_line = str(rows[1][0] or "").strip() if len(rows) > 1 else ""
    period = "2024 Annual (EIA Table 5A, Forms EIA-861)"
    if "2024" not in title_line:
        period = f"{title_line} {subtitle_line}".strip()
    by_state: dict[str, dict] = {}
    for row in rows[3:]:
        if len(row) < 5 or not isinstance(row[0], str):
            continue
        state = row[0].strip()
        if not state or not isinstance(row[2], (int, float)) or not isinstance(row[3], (int, float)) or not isinstance(row[4], (int, float)):
            continue
        by_state[state] = {
            "customers": int(round(float(row[1]))),
            "avg_monthly_kwh": round(float(row[2]), 2),
            "cents_per_kwh": round(float(row[3]), 2),
            "avg_monthly_bill_usd": round(float(row[4]), 2),
        }
    return period, by_state


def parse_pipe_table(raw_bytes: bytes, key_col: str) -> dict[str, dict[str, str]]:
    text = raw_bytes.decode("utf-8")
    lines = text.splitlines()
    header = lines[0].split("|")
    idx = header.index(key_col)
    out: dict[str, dict[str, str]] = {}
    for line in lines[1:]:
        parts = line.split("|")
        if len(parts) == len(header):
            out[parts[idx]] = dict(zip(header, parts))
    return out


def hud_query_url(fmr_code: str) -> str:
    params = urllib.parse.urlencode(
        {
            "where": f"FMR_CODE='{fmr_code}'",
            "outFields": "FMR_CODE,FMR_AREANAME,FMR_0BDR,FMR_1BDR,FMR_2BDR,FMR_3BDR,FMR_4BDR",
            "returnGeometry": "false",
            "f": "json",
        }
    )
    return f"{HUD_BASE_URL}?{params}"


def canonical_json(obj: object) -> str:
    return json.dumps(obj, indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def normalize_spaces(s: str) -> str:
    return re.sub(r"\s+", " ", s.strip())


def main() -> int:
    print(f"Fetching official federal datasets (fetch_date={FETCH_DATE})...")

    # 1. Fetch EIA Table 5A
    eia_raw = fetch_bytes(EIA_TABLE_5A_URL)
    eia_meta = {
        "agency": "U.S. Energy Information Administration (EIA)",
        "bytes": len(eia_raw),
        "dataset": "2024 Average Monthly Bill - Residential (Table 5A, Forms EIA-861)",
        "fetch_date": FETCH_DATE,
        "sha256": sha256_hex(eia_raw),
        "url": EIA_TABLE_5A_URL,
    }
    eia_period, eia_by_state = parse_eia_table_5a(eia_raw)
    print(f"  EIA Table 5A: {len(eia_raw):,} bytes, sha256={eia_meta['sha256'][:16]}..., {len(eia_by_state)} geographies")

    # 2. Fetch Census ACS 2024 1-Year Summary Files
    census_raw: dict[str, bytes] = {}
    census_meta: dict[str, dict] = {}
    for key, (url, agency, dataset) in CENSUS_URLS.items():
        raw = fetch_bytes(url)
        census_raw[key] = raw
        census_meta[key] = {
            "agency": agency,
            "bytes": len(raw),
            "dataset": dataset,
            "fetch_date": FETCH_DATE,
            "sha256": sha256_hex(raw),
            "url": url,
        }
        print(f"  Census {key}: {len(raw):,} bytes, sha256={census_meta[key]['sha256'][:16]}...")

    # Parse Census tables
    geos_by_cbsa: dict[str, tuple[str, str]] = {}
    geo_lines = census_raw["census_acs_geos"].decode("utf-8").splitlines()
    geo_header = geo_lines[0].split("|")
    for line in geo_lines[1:]:
        parts = line.split("|")
        if len(parts) != len(geo_header):
            continue
        row = dict(zip(geo_header, parts))
        if row["SUMLEVEL"] == "310" and row["COMPONENT"] == "00":
            geos_by_cbsa[row["CBSA"]] = (row["GEO_ID"], row["NAME"])

    pop_tbl = parse_pipe_table(census_raw["census_acs_b01003"], "GEO_ID")
    rent_tbl = parse_pipe_table(census_raw["census_acs_b25064"], "GEO_ID")
    inc_tbl = parse_pipe_table(census_raw["census_acs_b19013"], "GEO_ID")
    bur_tbl = parse_pipe_table(census_raw["census_acs_b25070"], "GEO_ID")

    # 3. Fetch per-metro HUD FY 2026 FMR JSON and assemble all 30 canonical records
    credits_items: dict[str, dict] = {}
    hud_provenance_rows: list[tuple[str, str, str, int, str, str]] = []

    for metro_id, cbsa_code, fmr_code, state_abbr, state_name, region in METROS:
        if cbsa_code not in geos_by_cbsa:
            raise RuntimeError(f"CBSA {cbsa_code} missing from Census Geos20241YR.txt")
        geo_id, raw_msa_name = geos_by_cbsa[cbsa_code]
        metro_name = re.sub(r"\s+Metro Area$", "", raw_msa_name).strip()

        if state_name not in eia_by_state:
            raise RuntimeError(f"State '{state_name}' missing from EIA Table 5A")
        eia_state = eia_by_state[state_name]

        # Census metrics
        pop = int(pop_tbl[geo_id]["B01003_E001"])
        med_rent = int(rent_tbl[geo_id]["B25064_E001"])
        med_inc = int(inc_tbl[geo_id]["B19013_E001"])
        b_row = bur_tbl[geo_id]
        renter_total = int(b_row["B25070_E001"])
        renter_not_computed = int(b_row["B25070_E011"])
        renter_computed = renter_total - renter_not_computed
        renter_30plus = (
            int(b_row["B25070_E007"])
            + int(b_row["B25070_E008"])
            + int(b_row["B25070_E009"])
            + int(b_row["B25070_E010"])
        )
        burden_pct = round((100.0 * renter_30plus) / renter_computed, 1)

        # HUD FY 2026 FMR per-metro query
        h_url = hud_query_url(fmr_code)
        h_raw = fetch_bytes(h_url)
        h_sha = sha256_hex(h_raw)
        h_doc = json.loads(h_raw.decode("utf-8"))
        feats = h_doc.get("features") or []
        if len(feats) != 1:
            raise RuntimeError(f"Expected 1 HUD FMR feature for {fmr_code}, got {len(feats)}")
        attrs = feats[0]["attributes"]
        area_name = normalize_spaces(str(attrs["FMR_AREANAME"]))

        hud_meta = {
            "agency": "U.S. Department of Housing and Urban Development (HUD)",
            "bytes": len(h_raw),
            "dataset": "HUD FY 2026 Fair Market Rents (eGIS Fair_Market_Rents FeatureServer)",
            "fetch_date": FETCH_DATE,
            "sha256": h_sha,
            "url": h_url,
        }
        hud_provenance_rows.append((metro_id, metro_name, fmr_code, len(h_raw), h_sha, h_url))

        record = {
            "attested_original": True,
            "cbsa_code": cbsa_code,
            "census_acs": {
                "acs_geo_id": geo_id,
                "median_gross_rent_usd": med_rent,
                "median_household_income_usd": med_inc,
                "population": pop,
                "rent_burden_30pct_plus_pct": burden_pct,
                "renter_households_30pct_plus": renter_30plus,
                "renter_households_computed": renter_computed,
                "year": 2024,
            },
            "eia_electricity": {
                "avg_monthly_bill_usd": eia_state["avg_monthly_bill_usd"],
                "avg_monthly_kwh": eia_state["avg_monthly_kwh"],
                "cents_per_kwh": eia_state["cents_per_kwh"],
                "customers": eia_state["customers"],
                "geography_note": "State-level EIA residential average for primary state",
                "period": eia_period,
                "state": state_name,
                "state_abbr": state_abbr,
            },
            "hud_fmr": {
                "area_name": area_name,
                "fmr_0br_usd": int(attrs["FMR_0BDR"]),
                "fmr_1br_usd": int(attrs["FMR_1BDR"]),
                "fmr_2br_usd": int(attrs["FMR_2BDR"]),
                "fmr_3br_usd": int(attrs["FMR_3BDR"]),
                "fmr_4br_usd": int(attrs["FMR_4BDR"]),
                "fmr_code": str(attrs["FMR_CODE"]),
                "fy": 2026,
            },
            "licence": "CC0-1.0",
            "metro_id": metro_id,
            "metro_name": metro_name,
            "primary_state": state_abbr,
            "region": region,
            "source_bytes": len(h_raw),
            "source_sha256": h_sha,
            "source_url": h_url,
            "sources": {
                "census_acs_b01003": census_meta["census_acs_b01003"],
                "census_acs_b19013": census_meta["census_acs_b19013"],
                "census_acs_b25064": census_meta["census_acs_b25064"],
                "census_acs_b25070": census_meta["census_acs_b25070"],
                "census_acs_geos": census_meta["census_acs_geos"],
                "eia_electricity": eia_meta,
                "hud_fmr": hud_meta,
            },
            "title": metro_name,
        }

        out_dir = ROOT / "data" / metro_id
        out_dir.mkdir(parents=True, exist_ok=True)
        out_path = out_dir / "data.json"
        out_path.write_text(canonical_json(record), encoding="utf-8", newline="\n")

        # Update matching desk/items/mNNN.json metadata
        slot_path = ROOT / "desk" / "items" / f"{metro_id}.json"
        slot_doc = {
            "item_id": metro_id,
            "title": metro_name,
            "points": 3,
            "agree": 2,
            "slot_path": f"data/{metro_id}/data.json",
            "detail": {
                "summary": f"Extract canonical HUD FY 2026 FMR, EIA 2024 residential electricity, and Census 2024 ACS 1-Year rent metrics for {metro_name} (CBSA {cbsa_code}).",
                "effort": "light",
                "tier": "starter" if int(metro_id[1:]) <= 10 else ("mid" if int(metro_id[1:]) <= 20 else "final"),
                "cbsa_code": cbsa_code,
                "primary_state": state_abbr,
                "region": region,
                "measures": [
                    "canonical data.json",
                    "blind agreement = 2",
                    "CC0-1.0 only",
                    "attested_original: true",
                ],
            },
            "spec": {
                "tier": "starter" if int(metro_id[1:]) <= 10 else ("mid" if int(metro_id[1:]) <= 20 else "final"),
                "agree": 2,
                "canonical_file": "data.json",
                "allowed_licences": ["CC0-1.0"],
                "require_attested_original": True,
                "limits": {
                    "max_bytes": 65536,
                    "sorted_keys": True,
                    "no_timestamps": True,
                },
            },
        }
        slot_path.write_text(json.dumps(slot_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n")

        credits_items[metro_id] = {
            "maker": "~atlas-curator",
            "makers": ["~atlas-curator"],
        }
        print(
            f"  {metro_id} | {metro_name:44s} | 2BR FMR=${attrs['FMR_2BDR']:4d} | "
            f"ACS Rent=${med_rent:4d} | Burden={burden_pct:4.1f}% | "
            f"Elec={eia_state['cents_per_kwh']:5.2f}c (${eia_state['avg_monthly_bill_usd']:6.2f})"
        )

    # Write desk/credits.json
    credits_doc = {
        "schema": "loopfunder-desk-credits-v1",
        "slug": "us-rent-utility-atlas",
        "source": "https://loopfunder.com/api/desk?action=board&project=us-rent-utility-atlas",
        "items": credits_items,
    }
    (ROOT / "desk" / "credits.json").write_text(
        json.dumps(credits_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8", newline="\n"
    )

    # Write docs/SOURCES.md with full provenance & SHA-256 ledger
    sources_md_lines = [
        "# Verified Public Government Data Sources",
        "",
        f"Every record in **US Metro Rent & Utility Atlas** (`data/m001/data.json` through `data/m030/data.json`) is extracted programmatically by `tools/fetch-public-data.py` on `{FETCH_DATE}` from official U.S. federal government datasets. No values are estimated or hand-entered.",
        "",
        "## Shared National Datasets (EIA & U.S. Census Bureau)",
        "",
        "| Source Key | Agency | Dataset | Fetch Date | Bytes | SHA-256 | URL |",
        "| --- | --- | --- | --- | ---: | --- | --- |",
        f"| `eia_electricity` | {eia_meta['agency']} | {eia_meta['dataset']} | `{eia_meta['fetch_date']}` | {eia_meta['bytes']:,} | `{eia_meta['sha256']}` | {eia_meta['url']} |",
    ]
    for key in sorted(census_meta.keys()):
        m = census_meta[key]
        sources_md_lines.append(
            f"| `{key}` | {m['agency']} | {m['dataset']} | `{m['fetch_date']}` | {m['bytes']:,} | `{m['sha256']}` | {m['url']} |"
        )
    sources_md_lines.extend(
        [
            "",
            "## Per-Metro HUD FY 2026 Fair Market Rent Queries",
            "",
            "Endpoint: Official U.S. Department of Housing and Urban Development eGIS FeatureServer (`HUD.Official.Content`, `Fair_Market_Rents/FeatureServer/0`, FY 2026 schedule effective Oct 1, 2025).",
            "",
            "| Slot | Metro | HUD FMR Code | Bytes | SHA-256 | Query URL |",
            "| --- | --- | --- | ---: | --- | --- |",
        ]
    )
    for mid, mname, fcode, nbytes, fsha, furl in hud_provenance_rows:
        sources_md_lines.append(f"| `{mid}` | {mname} | `{fcode}` | {nbytes:,} | `{fsha}` | [HUD JSON]({furl}) |")
    sources_md_lines.extend(
        [
            "",
            "## Methodology Notes",
            "",
            "- **Metro Selection:** Top 30 most populous U.S. Metropolitan Statistical Areas in the 2024 ACS 1-Year Estimates (`B01003_E001`).",
            "- **HUD Fair Market Rents (FY 2026):** HUD defines Fair Market Rents as the 40th percentile of gross rents (shelter rent plus essential utilities, excluding telephone, cable, and internet) for standard-quality rental units. For multi-division CBSAs where HUD publishes distinct HUD Metro FMR Areas, the principal central metro FMR area is used and named explicitly in `hud_fmr.area_name` and `hud_fmr.fmr_code`.",
            "- **EIA Residential Electricity (2024 Annual, Table 5A):** Reported at the **state level** for each metro's primary state (`eia_electricity.state`). Figures come from Forms EIA-861 (schedules 4A-D, EIA-861S, and EIA-861U).",
            "- **U.S. Census Bureau ACS 1-Year (2024):** Metro-level (`SUMLEVEL=310`) Median Gross Rent (`B25064_E001`), Median Household Income (`B19013_E001`), and Rent-Burdened Renter Households paying 30% or more of household income on gross rent (`(B25070_E007 + B25070_E008 + B25070_E009 + B25070_E010) / (B25070_E001 - B25070_E011)`).",
            "- **Reading the benchmarks.** [HUD gross rent](https://www.govinfo.gov/content/pkg/CFR-2025-title24-vol4/pdf/CFR-2025-title24-vol4-sec888-113.pdf) includes essential utilities. The [EIA residential bill](https://www.eia.gov/electricity/sales_revenue_price/pdf/table_5A.pdf) is a separate state average. Adding it to HUD gross rent would count electricity twice.",
            "",
        ]
    )
    (ROOT / "docs" / "SOURCES.md").write_text("\n".join(sources_md_lines), encoding="utf-8", newline="\n")
    print(f"OK: wrote 30 canonical records, desk/items/m001..m030.json, desk/credits.json, and docs/SOURCES.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())
