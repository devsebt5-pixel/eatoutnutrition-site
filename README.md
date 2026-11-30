# eatoutnutrition.com

Restaurant nutrition calculators. The homepage (`index.html`) is a hub that
links out to one full calculator per brand, plus two supporting pages:

- `/jersey-mikes-nutrition-calculator/` — subs, every size, ingredient-level
- `/chipotle-nutrition-calculator/` — bowls, burritos, salads, tacos, kids menu, scoop-level
- `/five-guys-nutrition-calculator/` — burgers, hot dogs, toppings, sauces and fries
- `/faq/` — general calorie/macro education (daily needs, weight loss, bulking, etc.), not restaurant-specific
- `/about/` — the site's mission and methodology

Each brand page is a self-contained app (its own `app.js`, plus a `data.js` for
Jersey Mike's and Chipotle — Five Guys' small hand-authored menu is inlined in
its own `app.js` instead); the homepage itself ships no calculator, just the
picker and a short site FAQ.

## Run it

No build step, no dependencies. Serve the folder from its root so the
relative paths between the hub and the brand pages resolve:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Deploy by uploading these files to any static host (Cloudflare Pages, Netlify, Vercel, plain nginx).

## Files

| File | What it is |
|---|---|
| `index.html` | Homepage hub — brand picker, short site FAQ, meta tags, JSON-LD (`WebSite` + `ItemList` + `FAQPage`) |
| `hub.css` | Brand-picker card styles, loaded after `styles.css` by the homepage and `/about/` |
| `faq/index.html` | General calorie/macro FAQ (21 Q&As, accordion + `FAQPage` JSON-LD), consolidated from ~500 raw keyword-research queries down to genuinely distinct, on-topic questions |
| `about/index.html` | Mission, methodology and roadmap — reuses `hub.css` for its own brand picker |
| `styles.css` | Shared design system: tokens, light theme, layout, shared site footer — used by every page |
| `early.js` | One line: captures `location.hash` before a brand page's `app.js` claims it. Kept as its own file (not inlined) so the CSP in `_headers` doesn't need `script-src 'unsafe-inline'` |
| `ui.js` | Shared UI polish only: scrollspy nav, scroll-reveal, back-to-top, deep-link restore — no calculator state. Used by every page |
| `jersey-mikes-nutrition-calculator/index.html`, `app.js`, `data.js` | Jersey Mike's calculator. `data.js` is a **build artifact** (`window.JM_DATA`); regenerate from `source-data/nutrition-data.json` |
| `chipotle-nutrition-calculator/index.html`, `app.js`, `data.js`, `theme.css` | Chipotle calculator. `data.js` is a **build artifact** (`window.CHIPOTLE_DATA`); regenerate from `source-data/chipotle-nutrition.json` via `scripts/build-chipotle-data.py`. `theme.css` overrides the accent color for the brand |
| `five-guys-nutrition-calculator/index.html`, `app.js`, `theme.css` | Five Guys calculator. Menu is small enough that it's hand-authored directly in `app.js` — no `data.js`/build step. `theme.css` overrides the accent color and adds the quantity-stepper and "worth knowing" components |
| `source-data/nutrition-data.json` | **Source of truth** for Jersey Mike's |
| `source-data/chipotle-nutrition.json` | **Source of truth** for Chipotle, transcribed from Chipotle's own published nutrition facts chart |
| `favicon.svg` / `favicon.png` / `apple-touch-icon.png` / `icon-192.png` / `icon-512.png` / `icon-512-maskable.png` | Site-wide brand mark, rasterized for every context that needs a real bitmap |
| `og-image.png` | 1200×630 social share card (Open Graph / Twitter), shared across pages |
| `manifest.webmanifest` | Add-to-home-screen metadata |
| `robots.txt` / `sitemap.xml` | Crawler access + the six indexable URLs (hub, Jersey Mike's, Chipotle, Five Guys, FAQ, About) |
| `_headers` | Security + caching headers, read by Netlify and Cloudflare Pages automatically (see **Deploying** below for nginx/Vercel) |
| `_redirects` | 301s each page's `*/index.html` duplicate onto its trailing-slash canonical URL, read by Netlify and Cloudflare Pages automatically |

Regenerate the icon/OG assets any time the brand mark or OG copy changes:
`python3 scripts/gen-icons.py` (needs a local Chrome/Chromium install, nothing else).

## Deploying

Static files, no build step — push the whole folder to any host.

1. **Domain check.** Every page's canonical + Open Graph/Twitter tags and JSON-LD,
   plus `robots.txt` and `sitemap.xml`, hardcode `https://eatoutnutrition.com/`. If
   that's not the real domain, update all five pages plus those two files before
   going live — a wrong canonical URL actively hurts indexing rather than doing
   nothing. (`grep -rl eatoutnutrition.com` finds every file that needs it.)
2. **Netlify / Cloudflare Pages** — drag-and-drop the folder or connect the repo.
   `_headers` (security headers + caching) and `_redirects` (collapses each page's
   `*/index.html` duplicate onto its trailing-slash canonical URL) are both picked
   up automatically.
3. **Vercel** — doesn't read `_headers` or `_redirects`; translate `_headers` to a
   `headers` block and `_redirects` to a `redirects` block in `vercel.json`.
4. **Plain nginx** — the `_headers` rules translate to roughly:
   ```nginx
   location / {
     add_header X-Content-Type-Options nosniff;
     add_header X-Frame-Options DENY;
     add_header Referrer-Policy strict-origin-when-cross-origin;
   }
   location ~* \.(css|js)$ { add_header Cache-Control "public, max-age=3600, must-revalidate"; }
   location ~* \.(png|svg)$ { add_header Cache-Control "public, max-age=604800, must-revalidate"; }
   location = /index.html { add_header Cache-Control "public, max-age=0, must-revalidate"; }
   ```
   and `_redirects` translates to one `return 301` per page:
   ```nginx
   location = /index.html { return 301 /; }
   location = /jersey-mikes-nutrition-calculator/index.html { return 301 /jersey-mikes-nutrition-calculator/; }
   location = /chipotle-nutrition-calculator/index.html { return 301 /chipotle-nutrition-calculator/; }
   location = /faq/index.html { return 301 /faq/; }
   location = /about/index.html { return 301 /about/; }
   ```
5. **After it's live:** submit `sitemap.xml` in Google Search Console / Bing Webmaster
   Tools, and spot-check the FAQ and WebApplication JSON-LD blocks in
   [Google's Rich Results Test](https://search.google.com/test/rich-results) — copy
   the deployed URL in, don't paste raw HTML, since the test also checks it's actually
   reachable and indexable.

## The data model

Jersey Mike's publishes per-ingredient nutrition, not just per-item totals. That's what
makes a real calculator possible — you can price a single topping, not just a whole sub.

```
prod[productId] = {
  n: "#13 The Original Italian",
  c: "Cold Subs",
  s: [ [sizeId, sizeName, [ [ingredientId, inclusion, poolIndex], ... ]], ... ]
}

inclusion:  0 = default (on the standard build)
            1 = add-on (available to add)
            2 = swap (alternative bread — replaces the default)

pool[poolIndex] = [cal, fat, satfat, transfat, chol, sodium, carb, fiber, sugar, protein]

ing[ingredientId] = { n: name, t: typeCode, a: [allergens] }
types: B=Bread C=Cheese F=Flavors M=Meat T=Toppings X=Add-Ons
```

A build's totals are the sum of the pool vectors for whichever ingredients are switched on.
That's the whole engine — about ten lines in `app.js`.

### One trap worth knowing

**The same ingredient has different amounts depending on the sub.** 134 of 466
ingredient/size combinations vary — "Meat" on a Big Kahuna is not "Meat" on a Number Four.

Nutrition is therefore keyed per **product + size + ingredient**, never globally per
ingredient. Keying it globally produces numbers that look plausible and are wrong by up
to 65%. If you refactor the data layer, this is the thing that will bite you.

### Verified against

| Sub (Regular, as served) | Calories | Protein | Sodium |
|---|---|---|---|
| #7 Turkey and Provolone | 817 | 45g | 1,976mg |
| #13 The Original Italian | 956 | 47g | 2,571mg |
| #8 Club Sub | 1,163 | 50g | 2,564mg |
| #9 Club Supreme | 1,191 | 59g | 2,051mg |
| #14 The Veggie | 954 | 39g | 1,310mg |
| #1 BLT | 788 | 29g | 1,633mg |

All six match Jersey Mike's published figures exactly.

## Refreshing the data

Menus change quarterly. The source is Jersey Mike's own nutrition endpoint:

```
GET https://subs.jerseymikes.com/nutrition/data          → categories + products + sizes
GET https://subs.jerseymikes.com/nutrition/{pid}/{sizeId} → per-ingredient nutrition
```

268 product/size combinations. Re-harvest, rebuild `source-data/nutrition-data.json`,
regenerate `jersey-mikes-nutrition-calculator/data.js`, and re-run the verification table above before
publishing. Bump the `fetched` date — it drives the "data captured" line on the page.

Chipotle's source is a hand-transcribed copy of the chain's own published nutrition
facts chart (see `source-data/chipotle-nutrition.json` for the exact PDF it came from).
When Chipotle updates that chart, edit the JSON and run
`python3 scripts/build-chipotle-data.py` to regenerate `chipotle-nutrition-calculator/data.js`.

## What's here vs. what's planned

Built: three full calculators (Jersey Mike's, Chipotle, Five Guys) and a homepage hub
that picks between them, plus the production/SEO layer (meta tags,
`FAQPage`/`WebApplication`/`WebSite`/`ItemList` JSON-LD, sitemap/robots, social share
image, manifest, security headers). Jersey Mike's and Chipotle additionally have a
compare tray, shareable URLs, guide content, and (Jersey Mike's) a sortable full-menu
table with diet and allergen filters — Five Guys is a simpler build-your-order tool
without those extras, since its menu is small enough not to need them.

Not yet built (see the site plan): per-item pages at `/jersey-mikes-nutrition-calculator/subs/<slug>/` and
`/chipotle-nutrition-calculator/<item>/`, `/calories/` and `/nutrition-facts/` pages, diet landing pages for
Five Guys, a `/changelog/`, and additional restaurant brands. Add each new page to
`sitemap.xml` as it ships.

## Legal

Independent tool. Not affiliated with, endorsed by, or connected to Jersey Mike's
Franchise Systems, Inc., Chipotle Mexican Grill, Inc. or Five Guys Enterprises, LLC. Nutrition figures are facts and
not copyrightable; each brand's data is restructured into an original schema rather than
republished as their compilation. Keep the disclaimer in each page's footer.
