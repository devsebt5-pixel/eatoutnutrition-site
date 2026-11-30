1# Nutrition Label SaaS — v1 Build Plan

2026-09-19 · @Someone

## The bet

A free, unlimited FDA Nutrition Facts label generator that converts to a paid account for saving, costing and exporting recipes. The nutrient math is commodity arithmetic over a free USDA database; the money is in storage, costing, allergen handling and print-ready export.

The buyer is a small food producer who cannot legally sell without a label: cottage-food bakers going wholesale, Amazon and Shopify grocery sellers, co-packers' clients, meal-prep businesses, spice and sauce brands. They buy under deadline, because a retailer or marketplace listing is blocked on the label.

Two things make this the right pick for Asad specifically. The nutrient-data pipeline from eatoutnutrition transfers almost directly — ingredient matching, per-100g nutrient scaling, serving math. And acquisition is an SEO problem, which is the existing business, not a paid-ads problem where an unfunded solo builder loses.

## The market and the wedge

Incumbent pricing sits between $29/mo and $225 per single product, which leaves a wide umbrella to price under.

| Product | Entry price | What you get | Ceiling |
| --- | --- | --- | --- |
| [ReciPal](https://www.recipal.com/pricing) | $59/mo ($49 annual) | 1 user, 50 recipes/mo, FDA + CFIA formats, costing | $129/mo, 5 users |
| [Food Label Maker](https://foodlabelmaker.com/pricing/) | $29/mo | Unlimited recipes, 500k ingredients, allergens, 10+ formats | $299/mo; costing gated at $99/mo |
| [LabelCalc](https://www.labelcalc.com/pricing/) | $225 per product | Pay-as-you-go single product | $3,250/yr unlimited |
| Genesis R&D, Nutritics | Quote-only | Full R&D suites | Enterprise |

The wedge is three gaps in that table. First, **the free tier is fake everywhere** — every competitor gates the label download, so the 1.1K/mo searching "nutrition label generator" hit a paywall at the moment of intent. Second, **recipe costing is a paid upsell** at Food Label Maker ($99/mo) and bundled at $25–30/mo extra at ReciPal, even though it is trivial arithmetic on top of the same recipe data. Third, **nobody serves the sub-$29 buyer**: the baker with four SKUs who needs four labels a year is priced into LabelCalc's $225-per-product lane or nothing.

Positioning: free unlimited labels with a small watermark-free-on-paid model, $19/mo for the working producer, $49/mo for multi-SKU brands. Undercut ReciPal by a third, beat Food Label Maker by including costing in the entry tier.

## What v1 is, and what it is not

V1 is one loop: build a recipe from ingredients, set the serving, get a compliant label image. Everything else waits.

**In scope**

1. Ingredient search against USDA FoodData Central, with quantity in g / oz / cup / tbsp / each
2. Recipe builder: ingredient rows, total yield weight, servings per container, serving size
3. Nutrient rollup with FDA rounding and %DV calculation
4. Label renderer: standard vertical, tabular, linear formats as SVG, exported PNG and PDF at 300 DPI
5. Ingredient statement generated in descending weight order, with the 9 major allergens flagged and a "Contains" line
6. Recipe costing: cost per ingredient unit, cost per batch, cost per serving, suggested price at a target margin
7. Accounts, saved recipes, Stripe subscription, label version history

**Explicitly out of v1**

- Canadian CFIA labels (v2 — it is a different DV table and a bilingual layout, worth a month on its own)
- Supplement Facts panels (v2, different regulation entirely)
- Nutrient content claims ("low fat", "good source of") — high legal exposure, low first-sale value
- Sub-recipes nested in recipes (v1.1; single-level only at launch)
- Team seats, inventory, production batches, barcode/UPC
- Lab-test upload and reconciliation

The discipline that keeps this at six weeks: **the label is an SVG, not a design tool.** No drag-and-drop, no custom fonts, no package artwork. Three FDA formats, rendered correctly, downloadable.

## The engine

This is the part that has to be right, and it is the only part where being wrong costs a customer a recall.

**Data source.** [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide) — free API key, 1,000 requests/hour, covering Foundation Foods, SR Legacy, FNDDS and Branded. Mirror it into Postgres rather than calling it live: pull the Foundation + SR Legacy sets once, index them for search, and cache Branded lookups on demand. This removes the rate limit, makes ingredient search instant, and is the same shape as the eatoutnutrition pipeline.

**The math.** Every ingredient is stored per 100 g. Convert the user's quantity to grams (volume units need each ingredient's density — USDA portion data carries gram weights for common household measures), sum each nutrient across ingredients, divide by servings, then round. Order matters: **sum unrounded, round once at the end, per serving.** Rounding intermediates is the classic bug that puts a label 10 calories off.

**Rounding rules**, from [21 CFR 101.9(c)](https://www.ecfr.gov/current/title-21/chapter-I/subchapter-B/part-101/subpart-A/section-101.9). Implement this table as a pure function per nutrient with unit tests — it is the core IP:

| Nutrient | Rule | Expressed as zero when |
| --- | --- | --- |
| Calories | Nearest 5 up to 50 cal; nearest 10 above 50 | < 5 cal |
| Total fat, saturated fat, trans fat | Nearest 0.5 g below 5 g; nearest 1 g above 5 g | < 0.5 g |
| Cholesterol | Nearest 5 mg | Not required below 2 mg |
| Sodium | Nearest 5 mg from 5–140 mg; nearest 10 mg above 140 mg | < 5 mg |
| Total carbohydrate, fiber, total sugars, added sugars, protein | Nearest 1 g; "less than 1 gram" permitted below 1 g | < 0.5 g |
| Vitamins and minerals (%DV) | Nearest 2% to 10%; nearest 5% from 10–50%; nearest 10% above 50% | Not required below 2% RDI |

**Mandatory nutrients** in the current format: calories, total fat, saturated fat, trans fat, cholesterol, sodium, total carbohydrate, dietary fiber, total sugars, added sugars, protein, vitamin D, calcium, iron, potassium. Vitamins A and C are no longer required. Vitamins and minerals must show both the absolute amount and the %DV. No %DV for trans fat, total sugars, or protein.

**Serving sizes** are not the user's choice — they must follow the RACC (Reference Amounts Customarily Consumed) table in 21 CFR 101.12 for the food category. Ship v1 with the RACC table as seed data and a category picker that sets the serving automatically, with a manual override. This is a genuine differentiator: most cheap tools let users type any serving size, which produces non-compliant labels.

**Allergens.** Nine major allergens under FALCPA plus sesame: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans, sesame. Map them at the ingredient level in the mirrored database, roll them up to the recipe, and generate the "Contains:" statement. Keep a manual override — allergen mapping from USDA descriptions is imperfect and the user is legally responsible.

**Ingredient statement.** Sorted by weight, descending, with sub-ingredients in parentheses. Generate it and let the user edit; do not treat generated text as final.

**Coming, worth tracking:** the FDA's front-of-pack "Nutrition Info box" proposed rule (January 2025) would add a saturated fat / sodium / added sugars low-medium-high box. It is [still not final as of 2026](https://www.packagingdigest.com/regulations-standards/fda-front-of-pack-labeling-rule-2026-status-and-timeline), with compliance three years after the effective date and a fourth year for businesses under $10M in food sales. That is a v2 feature and, more immediately, the best content hook on the site.

## Data model

Eight tables carry v1.

| Table | Key fields | Notes |
| --- | --- | --- |
| `foods` | fdc\_id, description, data\_type, nutrients jsonb (per 100g), density\_g\_per\_ml | USDA mirror; full-text index on description |
| `food_portions` | fdc\_id, measure\_unit, amount, gram\_weight | Powers cup/tbsp/each conversions |
| `allergen_map` | fdc\_id, allergen, confidence | Seeded by keyword rules, corrected over time |
| `recipes` | id, user\_id, name, yield\_g, servings, serving\_size\_g, serving\_description, racc\_category | serving\_size\_g derived from RACC unless overridden |
| `recipe_items` | recipe\_id, fdc\_id, custom\_food\_id, qty, unit, qty\_g, cost\_per\_unit | qty\_g is the resolved gram weight |
| `custom_foods` | user\_id, name, nutrients jsonb, source | User-entered ingredients not in USDA |
| `labels` | recipe\_id, format, rendered\_svg, computed jsonb, version, created\_at | Immutable versions; users need the label they printed last year |
| `racc_categories` | code, name, amount\_g, reference\_unit | Seed from 21 CFR 101.12 |

Two decisions worth locking now. Store the **computed nutrient object** on every label version, not just the recipe — when USDA updates a food's values, old labels must not silently change. And keep `qty_g` resolved at save time, so a density correction later does not retroactively alter a printed label.

## Stack and architecture

Next.js on Vercel with Supabase Postgres — the stack already in use, and the SEO requirement settles the argument: the free tools and the content library need server-rendered pages with fast TTFB, which is Next.js's strength and a Laravel VPS's extra work.

- **App**: Next.js App Router. Marketing pages and free tools statically generated; the builder client-side.
- **DB**: Supabase Postgres with `pg_trgm` for ingredient search. The USDA mirror is roughly 2 GB across Foundation, SR Legacy and FNDDS — comfortable on a paid Supabase tier.
- **Auth**: Supabase Auth, email plus Google.
- **Payments**: Stripe Checkout and the customer portal. No custom billing UI.
- **Label rendering**: generate SVG server-side from the computed nutrient object. Convert to PNG and PDF with `resvg` or Satori + Sharp at 300 DPI. Avoid headless Chrome — it is slow, fragile on serverless, and this layout does not need a browser.
- **The engine as a package**: keep nutrient math, rounding and RACC logic in a standalone TypeScript module with no framework imports. It gets the test suite, and later it can serve an API product or a WordPress/Shopify plugin without a rewrite.

One architectural rule: the free generator must work **without an account**. Anonymous recipes live in browser storage plus a server-side draft keyed by a cookie; signing up claims them. Forcing signup before the label is the exact mistake every competitor makes, and it is the whole SEO thesis.

## Pricing

Three tiers, priced to sit under every incumbent while including what they charge extra for.

| Tier | Price | Limits | Gate |
| --- | --- | --- | --- |
| Free | $0 | Unlimited labels, no account needed | PNG download at screen resolution, small footer credit, nothing saved |
| Starter | $19/mo or $190/yr | 25 saved recipes, 1 user | 300 DPI PNG + print PDF, no credit, costing, allergen statements, version history |
| Brand | $49/mo or $490/yr | Unlimited recipes, 3 users | Batch export, CSV import, sub-recipes, claim checks, priority support |

What drives the upgrade, in order of observed urgency: the **print-resolution download** (a 72 DPI PNG will not pass a printer or a co-packer), **saving a recipe** (they will revise it), and **costing** (the second visit is always "what does this cost me per jar"). Everything else is retention, not conversion.

A one-off option is worth testing against LabelCalc's $225-per-product lane: **$29 for a single label, forever, no subscription**. It converts the baker with four SKUs who would otherwise bounce, and it anchors the $19/mo as obviously better value at the second SKU.

Annual billing matters more here than in most SaaS — label work is bursty, so a monthly subscriber churns the month after their SKU ships. Push annual hard at checkout with two months free.

## SEO and GEO map

Ahrefs, US, September 2026. The pattern is unmistakable: the *template* and *generator* terms are nearly unguarded while the *software* terms are defended.

| Keyword | Volume | KD | Traffic potential | Page |
| --- | --- | --- | --- | --- |
| recipe nutrition calculator | 5,100 | 40 | 21,000 | Free tool (hub) |
| food cost calculator | 2,100 | 5 | 3,200 | Free tool |
| nutrition calculator for recipes | 1,000 | 24 | 32,000 | Variant of hub |
| nutrition facts template | 1,000 | 1 | 1,200 | Free tool + downloads |
| nutrition label generator | 1,100 | 28 | 8,200 | Home / main tool |
| recipe cost calculator | 700 | 28 | 600 | Free tool |
| nutrition facts label maker | 500 | 65 | 14,000 | Home (long game) |
| nutrition label template | 450 | 2 | 11,000 | Free tool + downloads |
| nutrition facts generator | 450 | 31 | 13,000 | Home variant |
| serving size calculator | 300 | 24 | 1,000 | Free tool (RACC lookup) |
| free nutrition label maker | 250 | 29 | 13,000 | Home |
| ingredient list generator | 150 | 23 | 45,000 | Free tool |
| food labeling software | 150 | 0 | 2,900 | Product page |
| supplement facts label generator | 150 | 1 | 80 | Free tool (v2 hook) |
| how to make a nutrition label | 150 | 28 | 13,000 | Guide |
| recipe yield calculator | 70 | 5 | 7,100 | Free tool |
| allergen statement example | 70 | 22 | 8,100 | Guide + generator |
| food label requirements | 80 | 4 | 1,800 | Guide hub |

**Build seven free tools, not one.** Each is a page that ranks on its own and funnels into the same account: nutrition label generator (home), recipe nutrition calculator, food cost calculator, recipe yield calculator, serving size / RACC lookup, ingredient list generator, allergen statement generator. Six of the seven are thin wrappers over engine code already written for the product — a day each after the engine exists.

**The template terms are the cheapest traffic on the list.** "nutrition facts template" at KD 1 and "nutrition label template" at KD 2, with 11–13K traffic potential, are searched by people who want a blank label to fill in. Give them exactly that — downloadable blank templates in PNG, SVG and Word — plus a one-line prompt that the generator fills it in with real numbers for free.

**Content library** (one article a week, each tied to a tool): FDA label requirements explained, cottage food labeling by state, Amazon grocery listing label requirements, what the front-of-pack Nutrition Info box will require, how to calculate added sugars, sesame allergen labeling since 2023, how much a nutrition label costs (lab vs software), RACC serving size tables by category.

**GEO.** These queries get asked of ChatGPT and Perplexity constantly — "how do I get a nutrition label for my product" is a conversation, not a search. Structure every guide with a direct answer in the first 40 words, a facts table the model can lift, explicit FDA citations, and Product / FAQ / HowTo schema. Get listed in the "best nutrition label generator" roundups early; those are what the models quote.

## Distribution beyond SEO

SEO is the engine but it takes months. Three channels carry the first ninety days.

**Communities where the buyer already asks.** r/Baking, r/smallbusiness, r/FoodTech, r/AmazonSeller, the Cottage Food Business Facebook groups, Etsy seller forums. The question "how do I get a nutrition label for my product" appears constantly and is answered with $225 quotes. Answer it with the free tool. Ten useful answers a week, no spam.

**Co-packers, kitchen incubators and food business consultants.** They field this question from every client. A referral link plus a 20% recurring cut converts them into a channel, and shared-use commercial kitchens each have dozens of member businesses.

**State cottage-food and extension programs.** University extension offices (Penn State, UC Davis, Cornell, NC State) publish food-business guides that rank well and link to tools. Getting listed in a handful is both traffic and authority.

**Marketplace adjacency.** Amazon requires nutrition facts imagery on grocery listings, and Shopify food stores need it too. A "label for your Amazon listing" landing page, plus eventually a Shopify app, sits directly on that need.

Order of operations: launch the free tool silently, get twenty strangers through it, fix what breaks, then start the community answers. Product Hunt is worth one shot but this audience is not on it — the food business forums are.

## Six-week build

Assumes roughly 25 focused hours a week alongside client work. The engine comes first because everything else is a view over it.

| Week | Build | Done when |
| --- | --- | --- |
| 1 | USDA mirror: import Foundation + SR Legacy + portions, search index, allergen keyword mapping, RACC seed table | Ingredient search returns correct per-100g nutrients in under 200 ms |
| 2 | The engine module: unit conversion, nutrient rollup, rounding functions, %DV, serving math — with a test suite built from published label examples | Ten known products reproduce their real labels exactly |
| 3 | Label renderer: SVG for vertical, tabular and linear formats; PNG and PDF export at 300 DPI | A printed label is visually indistinguishable from an FDA example |
| 4 | Recipe builder UI, anonymous drafts, ingredient statement, allergen rollup with override | A stranger can build a recipe and download a label without an account |
| 5 | Accounts, saved recipes, Stripe, label versioning, costing | A paid user can save, revise and re-export |
| 6 | Marketing site, the seven free tools, four cornerstone guides, schema, analytics | Every tool page is live, indexed and internally linked |

Weeks 2 and 3 are the risk. If the renderer slips, ship with the standard vertical format only — it covers the large majority of packages — and add tabular and linear in week 7.

After launch, the cadence that matters is one article and one tool improvement per week, indefinitely. This category rewards patience: the incumbents rank on age, not quality.

## Risks

| Risk | Why it bites | De-risk |
| --- | --- | --- |
| A wrong label reaches a shelf | Mislabeling triggers recalls; a user could come after you | Terms disclaiming compliance responsibility, "verify before printing" on every export, no nutrient content claims in v1, engine test suite against published labels |
| USDA data is incomplete for real ingredients | Branded and specialty ingredients are missing or inconsistent | Custom ingredient entry from day one; let users paste a supplier's spec sheet values |
| Volume conversions are wrong | Cups of flour vs cups of oil differ by density; a bad density means a bad label | Use USDA portion gram weights, not generic conversions; require grams where no portion data exists |
| Free tier cannibalises paid | People take the free label and leave | That is the model — conversion is print resolution and saving, not the label itself; track free-to-paid weekly and tighten the gate if it stays under 2% |
| Incumbents copy the free tier | ReciPal could unlock free labels | They won't quickly; it would cut their own revenue. Speed and SEO position are the moat, not the feature |
| SEO takes longer than runway | Six months to rank is normal | Communities and co-packer referrals carry months 1–3; the site is an asset either way |
| Attention splits with client work | The usual solo-builder failure | Ship the free generator at week 4 even if unpolished; a live tool creates its own pull |

The one thing that would make me reconsider: if ten minutes of searching turns up three well-built free generators already ranking, the wedge is gone. Worth checking the actual SERP for "nutrition label generator" before week 1 — Ahrefs says KD 28, but eyes on the page decide.
