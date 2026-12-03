#!/usr/bin/env python3
"""Minify all source JS and CSS files into *.min.js and *.min.css using esbuild.

Run from the repository root after editing any source JS or CSS file:
    python3 scripts/minify.py
"""
import glob
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Source JS and CSS files relative to repository root.
JS_FILES = [
    "analytics.js",
    "early.js",
    "ui.js",
    "blog/blog.js",
    "chick-fil-a/cfa-data.js",
    "chipotle-nutrition-calculator/app.js",
    "chipotle-nutrition-calculator/data.js",
    "five-guys-nutrition-calculator/app.js",
    "jersey-mikes-nutrition-calculator/app.js",
    "jersey-mikes-nutrition-calculator/data.js",
]

CSS_FILES = [
    "styles.css",
    "hub.css",
    "blog/blog.css",
    "chick-fil-a/cfa.css",
    "chipotle-nutrition-calculator/theme.css",
    "five-guys-nutrition-calculator/theme.css",
]


def find_esbuild() -> str:
    """Locate an esbuild binary on PATH or in known local npm/npx locations."""
    found = shutil.which("esbuild")
    if found:
        return found

    candidates = [
        "/opt/homebrew/lib/node_modules/vercel/node_modules/.bin/esbuild",
        "/usr/local/lib/node_modules/vercel/node_modules/.bin/esbuild",
    ]
    npx_bins = sorted(
        glob.glob(str(pathlib.Path.home() / ".npm/_npx/*/node_modules/.bin/esbuild"))
    )
    candidates.extend(npx_bins)

    for path in candidates:
        if pathlib.Path(path).is_file():
            return path

    raise FileNotFoundError(
        "Could not find esbuild. Install it globally (`npm i -g esbuild`) or add it to PATH."
    )


def minify_file(esbuild: str, rel_path: str) -> tuple[int, int]:
    """Minify a single JS or CSS file to its .min.<ext> sibling."""
    src = ROOT / rel_path
    if not src.exists():
        raise FileNotFoundError(f"Missing source file: {src}")

    dst = src.with_name(f"{src.stem}.min{src.suffix}")
    before = src.stat().st_size

    subprocess.run(
        [
            esbuild,
            str(src),
            "--minify",
            "--charset=utf8",
            f"--outfile={dst}",
        ],
        check=True,
    )

    after = dst.stat().st_size
    return before, after


def main() -> int:
    try:
        esbuild = find_esbuild()
    except FileNotFoundError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1

    total_before = 0
    total_after = 0

    for rel_path in [*CSS_FILES, *JS_FILES]:
        before, after = minify_file(esbuild, rel_path)
        total_before += before
        total_after += after
        pct = ((before - after) / before * 100) if before else 0.0
        print(f"{rel_path} -> .min{pathlib.Path(rel_path).suffix}: {before:,}B -> {after:,}B (-{pct:.1f}%)")

    total_pct = ((total_before - total_after) / total_before * 100) if total_before else 0.0
    print(f"\nTotal: {total_before:,}B -> {total_after:,}B (-{total_pct:.1f}%)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
