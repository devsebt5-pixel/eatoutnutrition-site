#!/usr/bin/env python3
"""Regenerate chipotle/data.js from source-data/chipotle-nutrition.json.

Run this any time the source JSON changes:
    python3 scripts/build-chipotle-data.py
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "source-data" / "chipotle-nutrition.json"
OUT = ROOT / "chipotle" / "data.js"


def main():
    data = json.loads(SRC.read_text())
    payload = json.dumps(data, separators=(",", ":"))
    OUT.write_text("window.CHIPOTLE_DATA=" + payload + ";\n")
    print(f"Wrote {OUT} ({OUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
