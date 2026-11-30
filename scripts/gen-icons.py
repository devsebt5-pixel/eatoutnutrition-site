#!/usr/bin/env python3
"""Regenerate favicon.svg's raster derivatives + og-image.png.

Uses headless Chrome as the renderer (no ImageMagick/Pillow/etc. required —
this repo has no build step, and this script shouldn't need one either).
Run it after changing the brand mark's shape or colors, or the OG copy:

    python3 scripts/gen-icons.py
"""
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ACCENT = "#0B6B58"

CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "google-chrome", "google-chrome-stable", "chromium", "chromium-browser",
]


def find_chrome():
    for c in CHROME_CANDIDATES:
        if os.path.isabs(c):
            if os.path.exists(c):
                return c
        elif shutil.which(c):
            return shutil.which(c)
    sys.exit("No Chrome/Chromium found — install one or edit CHROME_CANDIDATES.")


def shoot(chrome, tmpdir, html, out_path, w, h, transparent=False, scale=1, wait_ms=1500):
    tmp_html = os.path.join(tmpdir, os.path.basename(out_path) + ".html")
    with open(tmp_html, "w") as f:
        f.write(html)
    args = [
        chrome, "--headless", "--disable-gpu",
        f"--window-size={w},{h}",
        f"--force-device-scale-factor={scale}",
        f"--virtual-time-budget={wait_ms}",
        f"--screenshot={out_path}",
    ]
    if transparent:
        args.append("--default-background-color=00000000")
    args.append("file://" + tmp_html)
    r = subprocess.run(args, capture_output=True, text=True)
    ok = os.path.exists(out_path)
    print(("OK  " if ok else "FAIL"), os.path.relpath(out_path, ROOT))
    if not ok:
        print(r.stderr[-2000:])


def icon_html(size, edge_to_edge, inset_ratio=0.1875, stroke_ratio=0.1, radius_ratio=0.25):
    """Rounded-square + inset-ring brand mark (same shape as favicon.svg), at `size` px."""
    rx = 0 if edge_to_edge else size * radius_ratio
    inset = size * inset_ratio
    ring_size = size - inset * 2
    ring_rx = ring_size * (4.5 / 20)
    stroke = size * stroke_ratio * 0.85
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
      html,body{{margin:0;padding:0;width:{size}px;height:{size}px;background:transparent;}}
      .box{{width:{size}px;height:{size}px;background:{ACCENT};border-radius:{rx}px;
            display:flex;align-items:center;justify-content:center;box-sizing:border-box;}}
      .ring{{width:{ring_size}px;height:{ring_size}px;border-radius:{ring_rx}px;border:{stroke}px solid #fff;box-sizing:border-box;}}
    </style></head><body>
      <div class="box"><div class="ring"></div></div>
    </body></html>"""


def og_html():
    return f"""<!doctype html><html><head><meta charset="utf-8">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Public+Sans:wght@400;500;600&family=DM+Mono:wght@500&display=swap">
    <style>
      html,body{{margin:0;width:1200px;height:630px;background:#F4F5F1;
        font-family:'Public Sans',sans-serif;overflow:hidden;position:relative;}}
      .glow{{position:absolute;inset:-200px -10% auto -10%;height:900px;
        background:
          radial-gradient(560px 380px at 14% 22%, rgba(11,107,88,.28), transparent 70%),
          radial-gradient(480px 340px at 80% 8%, rgba(200,95,31,.20), transparent 70%),
          radial-gradient(420px 300px at 55% 60%, rgba(92,91,176,.16), transparent 70%);
      }}
      .wrap{{position:relative;padding:80px 90px;box-sizing:border-box;height:100%;
        display:flex;flex-direction:column;justify-content:space-between;}}
      .brand{{display:flex;align-items:center;gap:14px;}}
      .mark{{width:44px;height:44px;border-radius:13px;background:{ACCENT};
        box-shadow:inset 0 0 0 7px #F4F5F1, inset 0 0 0 10.5px {ACCENT};}}
      .brandname{{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:30px;
        letter-spacing:-0.03em;color:#151A16;}}
      .brandname em{{font-style:normal;font-weight:600;color:#4C5450;}}
      .kicker{{font-family:'DM Mono',monospace;font-size:18px;letter-spacing:.14em;text-transform:uppercase;
        color:{ACCENT};margin:0 0 16px;display:flex;align-items:center;gap:10px;}}
      .kicker::before{{content:"";width:9px;height:9px;border-radius:50%;background:{ACCENT};}}
      h1{{font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:58px;line-height:1.08;
        letter-spacing:-0.03em;color:#151A16;margin:0 0 22px;max-width:920px;}}
      .lede{{font-size:24px;line-height:1.5;color:#4C5450;max-width:820px;margin:0;}}
      .lede b{{color:#151A16;font-weight:600;}}
      .stats{{display:flex;gap:16px;}}
      .stat{{background:#fff;border:1px solid #DDE1D8;border-radius:14px;padding:16px 22px;min-width:120px;}}
      .stat b{{display:block;font-family:'Bricolage Grotesque',sans-serif;font-weight:800;font-size:30px;color:#151A16;}}
      .stat span{{font-size:14px;color:#7C847E;}}
    </style></head><body>
      <div class="glow"></div>
      <div class="wrap">
        <div class="brand"><div class="mark"></div><div class="brandname">EatOut<em>Nutrition</em></div></div>
        <div>
          <p class="kicker">Jersey Mike&rsquo;s</p>
          <h1>Jersey Mike&rsquo;s Nutrition&nbsp;Calculator</h1>
          <p class="lede">See exact <b>calories, protein, carbs, fat and sodium</b> for any order &mdash; free, no signup.</p>
        </div>
        <div class="stats">
          <div class="stat"><b>85</b><span>menu items</span></div>
          <div class="stat"><b>20</b><span>sizes &amp; formats</span></div>
          <div class="stat"><b>193</b><span>ingredients tracked</span></div>
        </div>
      </div>
    </body></html>"""


def main():
    chrome = find_chrome()
    with tempfile.TemporaryDirectory() as tmpdir:
        # legacy favicon fallback — rounded, transparent corners
        shoot(chrome, tmpdir, icon_html(48, edge_to_edge=False),
              os.path.join(ROOT, "favicon.png"), 48, 48, transparent=True, scale=2)

        # apple touch icon — edge to edge; iOS applies its own corner rounding
        shoot(chrome, tmpdir, icon_html(180, edge_to_edge=True, inset_ratio=0.20, stroke_ratio=0.11),
              os.path.join(ROOT, "apple-touch-icon.png"), 180, 180)

        # manifest icons — edge to edge square, purpose "any"
        shoot(chrome, tmpdir, icon_html(192, edge_to_edge=True, inset_ratio=0.20, stroke_ratio=0.11),
              os.path.join(ROOT, "icon-192.png"), 192, 192)
        shoot(chrome, tmpdir, icon_html(512, edge_to_edge=True, inset_ratio=0.20, stroke_ratio=0.11),
              os.path.join(ROOT, "icon-512.png"), 512, 512)

        # maskable icon — extra safe-zone padding for Android adaptive icons
        shoot(chrome, tmpdir, icon_html(512, edge_to_edge=True, inset_ratio=0.34, stroke_ratio=0.075),
              os.path.join(ROOT, "icon-512-maskable.png"), 512, 512)

        # OG / Twitter share image
        shoot(chrome, tmpdir, og_html(), os.path.join(ROOT, "og-image.png"), 1200, 630, wait_ms=2000)


if __name__ == "__main__":
    main()
