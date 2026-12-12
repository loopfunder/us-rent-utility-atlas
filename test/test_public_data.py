"""Replay a two-metro refresh offline. Only the HTTP response bodies are substituted."""
from contextlib import redirect_stdout
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from xml.sax.saxutils import escape
from zipfile import ZipFile


SCRIPT = Path(__file__).resolve().parents[1] / "tools" / "fetch-public-data.py"


def workbook(year):
    rows = [
        [f"{year} Average Monthly Bill- Residential"],
        ["EIA-861"],
        ["State", "Customers", "Consumption", "Cents", "Bill"],
        ["New York", 7420214, 571.16, 24.43, 139.53],
        ["California", 1000000, 503.16, 31.97, 160.86],
    ]
    xml = ['<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>']
    for index, row in enumerate(rows, 1):
        xml.append("<row>")
        for letter, value in zip("ABCDE", row):
            kind = "str" if isinstance(value, str) else "n"
            xml.append(f'<c r="{letter}{index}" t="{kind}"><v>{escape(str(value))}</v></c>')
        xml.append("</row>")
    xml.append("</sheetData></worksheet>")
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as zip_file:
        zip_file.writestr("xl/worksheets/sheet1.xml", "".join(xml))
    return buffer.getvalue()


class PublicDataRefresh(unittest.TestCase):
    def setUp(self):
        workspace = tempfile.TemporaryDirectory()
        self.addCleanup(workspace.cleanup)
        self.root = Path(workspace.name)
        spec = importlib.util.spec_from_file_location("refresh", SCRIPT)
        self.refresh = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.refresh)
        self.refresh.ROOT = self.root
        self.refresh.FETCH_DATE = "2026-12-11"
        self.refresh.METROS = self.refresh.METROS[:2]

        (self.root / "desk/items").mkdir(parents=True)
        (self.root / "docs").mkdir()
        self.credits = self.root / "desk/credits.json"
        self.credits.write_text('{"items":{"m001":{"maker":"~first","makers":["~first","~second"]}}}\n')
        (self.root / "docs/SOURCES.md").write_text("Previously verified ledger\n")
        tables = {
            "census_acs_geos": "SUMLEVEL|COMPONENT|CBSA|GEO_ID|NAME\n310|00|35620|g1|New York, NY Metro Area\n310|00|31080|g2|Los Angeles, CA Metro Area\n",
            "census_acs_b01003": "GEO_ID|B01003_E001\ng1|19940274\ng2|12927614\n",
            "census_acs_b25064": "GEO_ID|B25064_E001\ng1|1851\ng2|2020\n",
            "census_acs_b19013": "GEO_ID|B19013_E001\ng1|99852\ng2|92000\n",
            "census_acs_b25070": "GEO_ID|B25070_E001|B25070_E007|B25070_E008|B25070_E009|B25070_E010|B25070_E011\ng1|110|10|20|5|17|10\ng2|210|20|40|10|40|10\n",
        }
        self.bodies = {self.refresh.CENSUS_URLS[name][0]: text.encode() for name, text in tables.items()}
        self.bodies[self.refresh.EIA_TABLE_5A_URL] = workbook(2024)
        for metro, _, code, *_ in self.refresh.METROS:
            dest = self.root / "data" / metro / "data.json"
            dest.parent.mkdir(parents=True)
            record = json.loads((SCRIPT.parents[1] / "data" / metro / "data.json").read_text())
            fmr = record["hud_fmr"]
            fields = {"FMR_CODE": code, "FMR_AREANAME": fmr["area_name"]}
            for size in range(5):
                fields[f"FMR_{size}BDR"] = fmr[f"fmr_{size}br_usd"]
            self.last_url = self.refresh.hud_query_url(code)
            body = json.dumps({"features": [{"attributes": fields}]}).encode()
            self.bodies[self.last_url] = body
            record["source_sha256"] = record["sources"]["hud_fmr"]["sha256"] = hashlib.sha256(body).hexdigest()
            record["source_bytes"] = record["sources"]["hud_fmr"]["bytes"] = len(body)
            dest.write_text(json.dumps(record))
            (self.root / f"desk/items/{metro}.json").write_text('{"points":7,"note":"retain"}\n')
        self.refresh.fetch_bytes = self.bodies.__getitem__

    def run_refresh(self):
        with redirect_stdout(io.StringIO()):
            self.refresh.main()

    def snapshot(self, folder=""):
        return {p: p.read_bytes() for p in (self.root / folder).rglob("*") if p.is_file()}

    def test_refresh_updates_data_without_replacing_contributor_credits_or_desk_metadata(self):
        desk = self.snapshot("desk")
        self.run_refresh()
        self.assertEqual(self.snapshot("desk"), desk)
        first = json.loads((self.root / "data/m001/data.json").read_text())
        self.assertEqual(first["census_acs"]["rent_burden_30pct_plus_pct"], 52)
        self.assertEqual(first["sources"]["eia_electricity"]["fetch_date"], "2026-12-11")
        self.assertIn("2026-12-11", (self.root / "docs/SOURCES.md").read_text())

    def test_mid_refresh_download_failure_keeps_the_previous_complete_vintage(self):
        del self.bodies[self.last_url]
        before = self.snapshot()
        with self.assertRaises(KeyError):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

    def test_new_eia_year_cannot_be_published_as_2024(self):
        self.bodies[self.refresh.EIA_TABLE_5A_URL] = workbook(2025)
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "2024"):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

    def test_changed_hud_values_cannot_inherit_the_recorded_fiscal_year(self):
        payload = json.loads(self.bodies[self.last_url])
        payload["features"][0]["attributes"]["FMR_4BDR"] += 100
        self.bodies[self.last_url] = json.dumps(payload).encode()
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "m002.*2026"):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

    def test_unexpected_hud_source_shape_needs_review(self):
        path = self.root / "data/m002/data.json"
        doc = json.loads(path.read_text())
        del doc["sources"]["hud_fmr"]["sha256"]
        path.write_text(json.dumps(doc))
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "m002.*2026"):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

    def test_missing_baseline_prevents_an_unversioned_hud_response_becoming_the_new_baseline(self):
        (self.root / "data/m002/data.json").unlink()
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "m002.*2026"):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

    def test_mismatched_nested_hud_byte_count_is_rejected(self):
        path = self.root / "data/m002/data.json"
        doc = json.loads(path.read_text())
        doc["sources"]["hud_fmr"]["bytes"] += 1
        path.write_text(json.dumps(doc))
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "m002.*2026"):
            self.run_refresh()
        self.assertEqual(self.snapshot(), before)

if __name__ == "__main__":
    unittest.main()
