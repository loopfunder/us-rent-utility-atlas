#!/usr/bin/env python3
"""Render real desktop (1600x1000) and mobile (800x1000) JPEG cover shots from index.html."""
from pathlib import Path
import glob
import os
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "shots"
SHOTS.mkdir(exist_ok=True)
URL = "file://" + str(ROOT / "index.html")


def find_chromium_executable() -> str | None:
    patterns = [
        os.path.expanduser("~/Library/Caches/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell"),
        os.path.expanduser("~/.cache/ms-playwright/chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell"),
    ]
    for pat in patterns:
        matches = sorted(glob.glob(pat), reverse=True)
        for m in matches:
            if os.access(m, os.X_OK):
                return m
    return None


def main() -> int:
    exe = find_chromium_executable()
    with sync_playwright() as p:
        kwargs = {"headless": True}
        if exe:
            kwargs["executable_path"] = exe
        browser = p.chromium.launch(**kwargs)
        try:
            # Desktop 1600x1000 (viewport 1280x800 @ 1.25x -> crisp 1600x1000 JPEG)
            page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1.25)
            errs = []
            page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append(str(e)))
            page.goto(URL, wait_until="load")
            page.wait_for_timeout(300)
            page.screenshot(path=str(SHOTS / "world.jpg"), type="jpeg", quality=92)

            # Mobile 800x1000 (viewport 400x500 @ 2x -> crisp 800x1000 JPEG)
            mpage = browser.new_page(viewport={"width": 400, "height": 500}, device_scale_factor=2)
            merrs = []
            mpage.on("console", lambda m: merrs.append(m.text) if m.type == "error" else None)
            mpage.on("pageerror", lambda e: merrs.append(str(e)))
            mpage.goto(URL, wait_until="load")
            mpage.wait_for_timeout(300)
            mpage.screenshot(path=str(SHOTS / "world-mobile.jpg"), type="jpeg", quality=92)

            if errs or merrs:
                print("Console errors:", errs, merrs, file=sys.stderr)
                return 1
        finally:
            browser.close()

    from PIL import Image
    for name in ("world.jpg", "world-mobile.jpg"):
        p_out = SHOTS / name
        im = Image.open(p_out)
        print(f"SHOT OK: {name} {im.size[0]}x{im.size[1]} ({p_out.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
