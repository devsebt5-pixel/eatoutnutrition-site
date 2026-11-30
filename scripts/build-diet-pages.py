#!/usr/bin/env python3
"""
Build the per-brand diet landing pages.

Reads   source-data/nutrition-data.json     (Jersey Mike's, source of truth)
        source-data/chipotle-nutrition.json (Chipotle, source of truth)
Writes  <brand-folder>/<diet-slug>/index.html   — 10 static pages

These pages are read-only views of exactly the same numbers the calculators
compute: Jersey Mike's totals are the sum of the pool vectors for the
inclusion-0 rows of a product/size, which is what app.js does, and Chipotle
builds are the sum of ingredient vectors times quantity, which is what its
app.js does. Nothing here is written into data.js or app.js, and no page
loads either calculator's JS, so regenerating cannot affect the calculators.

Run:  python3 scripts/build-diet-pages.py
"""

import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://eatoutnutrition.com"

F = dict(cal=0, fat=1, satfat=2, transfat=3, chol=4, sodium=5, carb=6, fiber=7, sugar=8, protein=9)

# ---------------------------------------------------------------- helpers

def esc(s):
    return html.escape(str(s), quote=True)

def n0(v):
    return "{:,}".format(int(round(v)))

def n1(v):
    return ("%.1f" % v).rstrip("0").rstrip(".")

def load(name):
    with open(os.path.join(ROOT, "source-data", name), encoding="utf-8") as fh:
        return json.load(fh)

def write_page(folder, slug, markup):
    d = os.path.join(ROOT, folder, slug)
    os.makedirs(d, exist_ok=True)
    p = os.path.join(d, "index.html")
    with open(p, "w", encoding="utf-8") as fh:
        fh.write(markup)
    return "/%s/%s/" % (folder, slug)

# ---------------------------------------------------------------- Jersey Mike's

JM = load("nutrition-data.json")
JM_PROD, JM_POOL, JM_ING = JM["prod"], JM["pool"], JM["ing"]
JM_FOOD_CATS = {"Cold Subs", "Hot Subs", "Breakfast"}
SIZE_REGULAR, SIZE_BOWL, SIZE_MINI = 2, 20, 1
GF_BREAD_ID = 296

# "Meat" as a diet concept, not as the data's type code: the type-M list misses
# bacon and the generic add-ons, which sit under Toppings / Add-Ons.
JM_MEAT_NAMES = {v["n"] for v in JM_ING.values() if v["t"] == "M"} | {
    "Bacon", "Halal Turkey Bacon", "Pepperoni", "Meat",
}
JM_MEAT_NAMES.discard("Egg")  # egg is flagged separately, not disqualifying

def jm_size(p, size_id):
    for s in p["s"]:
        if s[0] == size_id:
            return s
    return None

def jm_totals(rows):
    t = [0.0] * 10
    for r in rows:
        if r[1] == 0:
            v = JM_POOL[r[2]]
            for k in range(10):
                t[k] += v[k]
    return t

def jm_default_ids(rows):
    return sorted({r[0] for r in rows if r[1] == 0})

def jm_link(pid, size_id, rows):
    ids = "-".join(str(i) for i in jm_default_ids(rows))
    return "../#b=%s.%s.%s" % (pid, size_id, ids)

def jm_items(size_id):
    """Every in-scope product at one size, as served."""
    out = []
    for pid, p in JM_PROD.items():
        if p["c"] not in JM_FOOD_CATS:
            continue
        s = jm_size(p, size_id)
        if not s:
            continue
        t = jm_totals(s[2])
        if not t[F["cal"]]:
            continue
        defaults = [r for r in s[2] if r[1] == 0]
        names = {JM_ING[str(r[0])]["n"] for r in defaults}
        allerg = set()
        for r in defaults:
            allerg |= set(JM_ING[str(r[0])].get("a") or [])
        out.append(dict(
            pid=pid, name=p["n"], cat=p["c"], size=s[1], sizeId=size_id,
            cal=t[F["cal"]], protein=t[F["protein"]], carb=t[F["carb"]],
            fiber=t[F["fiber"]], fat=t[F["fat"]], sodium=t[F["sodium"]],
            net=t[F["carb"]] - t[F["fiber"]],
            ppc=(t[F["protein"]] / t[F["cal"]] * 100) if t[F["cal"]] else 0,
            names=names, allerg=allerg,
            has_meat=bool(names & JM_MEAT_NAMES), has_egg="Egg" in names,
            link=jm_link(pid, size_id, s[2]),
        ))
    return out

JM_REG = jm_items(SIZE_REGULAR)
JM_BOWL = jm_items(SIZE_BOWL)
JM_REG_BY_PID = {i["pid"]: i for i in JM_REG}
JM_GF_BREAD_PIDS = {
    pid for pid, p in JM_PROD.items()
    if p["c"] in JM_FOOD_CATS and any(GF_BREAD_ID in [r[0] for r in s[2]] for s in p["s"])
}

# ---------------------------------------------------------------- Chipotle

CH = load("chipotle-nutrition.json")
CH_ING = CH["adult"]["ingredients"]
CH_FORMATS = {f["id"]: f for f in CH["adult"]["formats"]}

# Derived from the published ingredient list, not from an allergen chart:
# the flour tortillas are the only wheat-based items Chipotle lists.
CH_GLUTEN = {"tortilla-burrito", "tortilla-flour-taco"}
CH_MEAT = {"protein-chicken", "protein-steak", "protein-barbacoa", "protein-carnitas"}
CH_DAIRY = {"cheese", "sourcream", "queso"}
CH_NOT_VEGAN = CH_DAIRY | {"vinaigrette"}  # the vinaigrette is honey-based

def ch_totals(items):
    """items: list of (ingredient id, qty)"""
    t = [0.0] * 10
    for iid, q in items:
        v = CH_ING[iid]["v"]
        for k in range(10):
            t[k] += v[k] * q
    return t

def ch_link(fid, items, tortilla=None):
    parts = [fid]
    if tortilla:
        parts.append("t." + tortilla)
    parts += ["%s.%d" % (iid, q) for iid, q in items]
    return "../#b=" + "~".join(parts)

def ch_build(label, fid, items, note=""):
    f = CH_FORMATS[fid]
    full = [(i, 1) for i in f.get("includes", [])] + list(items)
    t = ch_totals(full)
    return dict(label=label, fid=fid, format=f["name"], items=full, note=note,
                cal=t[F["cal"]], protein=t[F["protein"]], carb=t[F["carb"]],
                fiber=t[F["fiber"]], net=t[F["carb"]] - t[F["fiber"]],
                fat=t[F["fat"]], sodium=t[F["sodium"]],
                ppc=(t[F["protein"]] / t[F["cal"]] * 100) if t[F["cal"]] else 0,
                link=ch_link(fid, full))

def ch_rows(exclude_groups=()):
    out = []
    for iid, v in CH_ING.items():
        if v.get("group") in exclude_groups:
            continue
        t = v["v"]
        out.append(dict(
            id=iid, name=v["n"], group=v.get("group", ""), portion=v.get("portion", ""),
            cal=t[F["cal"]], protein=t[F["protein"]], carb=t[F["carb"]],
            fiber=t[F["fiber"]], net=t[F["carb"]] - t[F["fiber"]],
            fat=t[F["fat"]], sodium=t[F["sodium"]],
            ppc=(t[F["protein"]] / t[F["cal"]] * 100) if t[F["cal"]] else 0,
        ))
    return out

CH_ALL = ch_rows()

# ---------------------------------------------------------------- markup

BRANDS = {
    "jm": dict(
        folder="jersey-mikes-nutrition-calculator", name="Jersey Mike's",
        theme="#0B6B58", extra_css="", other="chipotle-nutrition-calculator",
        other_name="Chipotle", captured=JM.get("fetched", ""),
        source="Jersey Mike's own published per-ingredient nutrition data",
    ),
    "ch": dict(
        folder="chipotle-nutrition-calculator", name="Chipotle",
        theme="#A6320B", extra_css='<link rel="stylesheet" href="../theme.css">',
        other="jersey-mikes-nutrition-calculator", other_name="Jersey Mike's",
        captured=CH.get("fetched", ""),
        source="Chipotle's own published nutrition facts chart",
    ),
}

DIETS = [
    ("low-carb", "Keto &amp; low-carb"),
    ("high-protein", "High protein"),
    ("low-sodium", "Low sodium"),
    ("gluten-free", "Gluten free"),
    ("vegetarian", "Vegetarian"),
]

def ld(obj):
    return ('<script type="application/ld+json">\n%s\n</script>'
            % json.dumps(obj, indent=2, ensure_ascii=False))

def page(brand, slug, title, desc, kicker, h1, lede, facts, sections, faqs, itemlist):
    b = BRANDS[brand]
    url = "%s/%s/%s/" % (SITE, b["folder"], slug)
    crumbs = {
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "EatOutNutrition", "item": SITE + "/"},
            {"@type": "ListItem", "position": 2, "name": "%s Nutrition Calculator" % b["name"],
             "item": "%s/%s/" % (SITE, b["folder"])},
            {"@type": "ListItem", "position": 3, "name": h1, "item": url},
        ],
    }
    blocks = [ld(crumbs)]
    if itemlist:
        blocks.append(ld({
            "@context": "https://schema.org", "@type": "ItemList",
            "name": h1, "url": url, "numberOfItems": len(itemlist),
            "itemListOrder": "https://schema.org/ItemListOrderAscending",
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": nm} for i, nm in enumerate(itemlist)
            ],
        }))
    if faqs:
        blocks.append(ld({
            "@context": "https://schema.org", "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": q,
                 "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faqs
            ],
        }))

    siblings = "".join(
        '<a class="chip-btn" href="../%s/">%s</a>' % (s, lbl)
        for s, lbl in DIETS if s != slug
    )

    faq_html = ""
    if faqs:
        faq_html = (
            '\n  <section id="faq" class="wrap" aria-labelledby="faq-h">\n'
            '    <div class="section-head"><h2 id="faq-h">Questions people actually ask</h2></div>\n'
            '    <div class="faq">\n' +
            "".join(
                '      <details><summary>%s</summary><p>%s</p></details>\n' % (esc(q), esc(a))
                for q, a in faqs
            ) +
            '    </div>\n  </section>\n'
        )

    facts_html = ""
    if facts:
        facts_html = ('    <ul class="hero-facts">\n' + "".join(
            '      <li><b>%s</b><span>%s</span></li>\n' % (v, k) for v, k in facts
        ) + '    </ul>\n')

    return """<!doctype html>
<html lang="en" data-subnav="true">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>%(title)s | EatOutNutrition</title>
<meta name="description" content="%(desc)s">
<meta name="robots" content="index, follow">
<link rel="canonical" href="%(url)s">
<meta name="theme-color" content="%(theme)s">

<!-- Open Graph / Twitter -->
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(desc)s">
<meta property="og:type" content="article">
<meta property="og:url" content="%(url)s">
<meta property="og:site_name" content="EatOutNutrition">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="%(site)s/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="EatOutNutrition — %(title)s">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="%(title)s">
<meta name="twitter:description" content="%(desc)s">
<meta name="twitter:image" content="%(site)s/og-image.png">
<meta name="twitter:image:alt" content="EatOutNutrition — %(title)s">

<!-- Icons -->
<link rel="icon" href="../../favicon.svg" type="image/svg+xml">
<link rel="icon" href="../../favicon.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="../../apple-touch-icon.png">
<link rel="manifest" href="../../manifest.webmanifest">

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Mono:wght@400;500&family=Public+Sans:wght@400;500;600&display=swap">
<link rel="stylesheet" href="../../styles.css">
%(extra_css)s
<script src="../../early.js"></script>

%(ld)s
</head>
<body>

<a class="skip" href="#ranked">Skip to the list</a>

<header class="site">
  <div class="wrap bar">
    <a class="brand" href="../../#top">
      <span class="brand-mark" aria-hidden="true"></span>
      <span class="brand-name">EatOut<em>Nutrition</em></span>
    </a>
    <nav class="nav" aria-label="Site">
      <a href="../../jersey-mikes-nutrition-calculator/">Jersey Mike's</a>
      <a href="../../chipotle-nutrition-calculator/">Chipotle</a>
      <a href="../../faq/">Calorie FAQ</a>
      <a href="../../about/">About</a>
    </nav>
  </div>
</header>

<nav class="subnav" aria-label="On this page">
  <div class="wrap subnav-inner">
    <a href="#ranked">The list</a>
    <a href="#how">How to order</a>
    <a href="#faq">FAQ</a>
    <a href="../">Calculator</a>
  </div>
</nav>

<main id="top">

  <section class="hero wrap">
    <div class="hero-glow" aria-hidden="true"></div>
    <p class="kicker">%(kicker)s</p>
    <h1>%(h1)s</h1>
    <p class="lede">%(lede)s</p>
%(facts)s  </section>

  <div
    class="ad-banner-728x90"
    style="
      min-height: 90px;
      display: flex;
      justify-content: center;
      align-items: center;
    "
  >
    <script type="text/javascript">
      atOptions = {
        key: "49843310905e7d6aaf13a47fb47e8623",
        format: "iframe",
        height: 90,
        width: 728,
        params: {},
      };
    </script>
    <script
      type="text/javascript"
      src="https://www.highrevenueformat.com/49843310905e7d6aaf13a47fb47e8623/invoke.js"
    ></script>
  </div>

%(sections)s
%(faq)s
  <section class="wrap" aria-labelledby="more-h">
    <div class="section-head">
      <h2 id="more-h">Other ways to filter this menu</h2>
      <p>Same data, different question. Or open the full calculator and build any order ingredient by ingredient.</p>
    </div>
    <div class="chiprow">%(siblings)s</div>
    <p class="tablenote"><a class="linkish" href="../">Open the %(brand)s calculator</a> &middot; <a class="linkish" href="../../%(other)s/%(slug)s/">The same list for %(other_name)s</a></p>
  </section>

  <div class="wrap ad-native-wrap" style="margin-block: 28px; text-align: center;">
    <script async="async" data-cfasync="false" src="https://pl31845987.profitableratecpmnetwork.com/4eab3cb91e63a2bbedc3d618261e8cb5/invoke.js"></script>
    <div id="container-4eab3cb91e63a2bbedc3d618261e8cb5"></div>
  </div>

  <section class="wrap" aria-labelledby="method-h">
    <div class="section-head"><h2 id="method-h">Where these numbers come from</h2></div>
    <p class="method">Every figure on this page is calculated from %(source)s, captured %(captured)s. Items are shown as normally served unless a build is spelled out. Real orders are assembled by hand, so treat these as close estimates rather than laboratory measurements &mdash; and if a number matters to you medically, confirm it with the restaurant.</p>
    <p class="disclaim">Independent tool. Not affiliated with, endorsed by, or connected to Jersey Mike's Franchise Systems, Inc. or Chipotle Mexican Grill, Inc. Nutrition information is general reference, not medical or dietary advice.</p>
  </section>

</main>

<footer class="site-foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand-col">
        <a class="brand" href="../../#top">
          <span class="brand-mark" aria-hidden="true"></span>
          <span class="brand-name">EatOut<em>Nutrition</em></span>
        </a>
        <p class="foot-tag">Restaurant nutrition, calculated properly &mdash; built from each chain's own published data, not a rough menu average.</p>
        <a class="foot-badge" href="https://twelve.tools" target="_blank"><img src="https://twelve.tools/badge0-white.svg" alt="Featured on Twelve Tools" width="148" height="40"></a>
      </div>

      <nav class="foot-col" aria-label="Calculators">
        <h3>Calculators</h3>
        <ul>
          <li><a href="../../jersey-mikes-nutrition-calculator/">Jersey Mike's</a></li>
          <li><a href="../../chipotle-nutrition-calculator/">Chipotle</a></li>
          <li><span class="foot-soon">More restaurants soon</span></li>
        </ul>
      </nav>

      <nav class="foot-col" aria-label="Ways to eat">
        <h3>Ways to eat</h3>
        <ul>
          <li><a href="../low-carb/">Keto &amp; low-carb</a></li>
          <li><a href="../high-protein/">High protein</a></li>
          <li><a href="../low-sodium/">Low sodium</a></li>
          <li><a href="../gluten-free/">Gluten free</a></li>
          <li><a href="../vegetarian/">Vegetarian</a></li>
        </ul>
      </nav>

      <div class="foot-col">
        <h3>Legal</h3>
        <p class="foot-legal">Independent tool. Not affiliated with, endorsed by, or connected to Jersey Mike's Franchise Systems, Inc. or Chipotle Mexican Grill, Inc. Nutrition info is general reference, not medical advice.</p>
      </div>
    </div>

    <div class="foot-bottom">
      <p>&copy; 2026 EatOutNutrition</p>
      <a href="#top" class="totop">Back to top <span aria-hidden="true">&uarr;</span></a>
    </div>
  </div>
</footer>

<button type="button" id="fab-top" class="fab-top" aria-label="Back to top" hidden>&uarr;</button>

<script src="../../ui.js"></script>
</body>
</html>
""" % dict(
        title=esc(title), desc=esc(desc), url=url, site=SITE, theme=b["theme"],
        extra_css=b["extra_css"], ld="\n".join(blocks),
        kicker=kicker, h1=h1, lede=lede, facts=facts_html,
        sections=sections, faq=faq_html, siblings=siblings,
        brand=b["name"], other=b["other"], other_name=b["other_name"], slug=slug,
        source=b["source"], captured=b["captured"],
    )

def table(headers, rows, note=""):
    th = "".join('<th scope="col"%s>%s</th>' % (' class="num"' if n else "", h) for h, n in headers)
    body = ""
    for r in rows:
        tds = ""
        for i, cell in enumerate(r):
            num = headers[i][1]
            if isinstance(cell, tuple):
                tds += '<td%s>%s</td>' % (' class="num"' if num else "", cell[0])
            else:
                tds += '<td%s>%s</td>' % (' class="num"' if num else "", cell)
        body += "<tr>%s</tr>\n" % tds
    n = ('<p class="tablenote">%s</p>' % note) if note else ""
    return ('<div class="table-scroll"><table class="menu"><thead><tr>%s</tr></thead>\n'
            '<tbody>\n%s</tbody></table></div>\n%s' % (th, body, n))

def sect(sid, h2, intro, body):
    return ('  <section id="%s" class="wrap" aria-labelledby="%s-h">\n'
            '    <div class="section-head"><h2 id="%s-h">%s</h2><p>%s</p></div>\n'
            '    %s\n  </section>\n' % (sid, sid, sid, h2, intro, body))

def jm_name_cell(it):
    return ('<a class="linkish" href="%s" style="font-weight:500">%s</a>'
            '<span class="cat">%s &middot; %s</span>' % (it["link"], esc(it["name"]), esc(it["cat"]), esc(it["size"])))

def ch_name_cell(r):
    return '<strong>%s</strong><span class="cat">%s</span>' % (esc(r["name"]), esc(r["portion"]))

def build_card(b):
    return (
        '<div class="guide in"><h3>%s</h3>'
        '<p class="tablenote">%s &mdash; %s</p>'
        '<ul class="hero-facts">'
        '<li><b>%s</b><span>calories</span></li>'
        '<li><b>%sg</b><span>protein</span></li>'
        '<li><b>%sg</b><span>net carbs</span></li>'
        '<li><b>%smg</b><span>sodium</span></li>'
        '</ul>'
        '<p class="tablenote"><a class="linkish" href="%s">Open this build in the calculator</a></p></div>'
        % (esc(b["label"]), esc(b["format"]), esc(b["note"]),
           n0(b["cal"]), n0(b["protein"]), n0(b["net"]), n0(b["sodium"]), b["link"])
    )

# ================================================================ JM pages

def jm_low_carb():
    bowls = sorted(JM_BOWL, key=lambda x: (x["net"], x["cal"]))[:30]
    pairs = [(b, JM_REG_BY_PID[b["pid"]]) for b in JM_BOWL if b["pid"] in JM_REG_BY_PID]
    drop_carb = sum(r["carb"] - b["carb"] for b, r in pairs) / len(pairs)
    drop_cal = sum(r["cal"] - b["cal"] for b, r in pairs) / len(pairs)
    under10 = sum(1 for b in JM_BOWL if b["net"] < 10)
    best = bowls[0]
    rows = [(jm_name_cell(i), n0(i["cal"]), n0(i["net"]), n0(i["carb"]), n0(i["protein"]),
             n0(i["fat"]), n0(i["sodium"])) for i in bowls]
    t = table([("Item", False), ("Cal", True), ("Net carbs", True), ("Total carbs", True),
               ("Protein", True), ("Fat", True), ("Sodium", True)], rows,
              "Net carbs are total carbohydrate minus fiber, the figure most low-carb plans count. "
              "Click any name to load that exact build into the calculator.")
    body = sect("ranked", "Every sub in a tub, ranked by net carbs",
                "A &ldquo;sub in a tub&rdquo; is the standard sub built in a bowl instead of on bread. "
                "That single swap is the whole low-carb story here.", t)
    body += sect("how", "How to order it",
                 "Three things decide whether a Jersey Mike's order is low-carb, and only one of them is the sandwich you pick.",
                 '<div class="guides">'
                 '<div class="guide in"><h3>Ask for it in a tub</h3><p>Ordering any sub as a bowl removes the bread and, averaged across the menu, takes off about <strong>%sg of carbohydrate</strong> and <strong>%s calories</strong>. Nothing else you can do comes close.</p></div>'
                 '<div class="guide in"><h3>Mike&rsquo;s Way is carb-neutral</h3><p>Onions, lettuce, tomatoes, oregano and the olive oil blend add calories, not carbohydrate. If you are counting carbs rather than calories, leave it on.</p></div>'
                 '<div class="guide in"><h3>Watch the sauces, not the meat</h3><p>Cold cuts and cheese are essentially carb-free. Barbecue sauce, teriyaki, honey mustard and ketchup are where sugar re-enters an otherwise clean order.</p></div>'
                 '</div>' % (n0(drop_carb), n0(drop_cal)))
    faqs = [
        ("Is a sub in a tub keto?",
         "In carbohydrate terms, yes for most builds. %d of the %d subs available as a bowl come in under 10g of net carbs as normally served, and the lowest is the %s at roughly %sg. Whether it fits your day depends on your own limit, and on skipping the sweet sauces."
         % (under10, len(JM_BOWL), best["name"], n0(best["net"]))),
        ("How many carbs does the bread add?",
         "Across the menu, ordering a sub as a bowl instead of on regular bread removes about %sg of carbohydrate and around %s calories on average. The exact figure depends on the sub, which is why every row above is calculated individually rather than averaged."
         % (n0(drop_carb), n0(drop_cal))),
        ("What is the lowest carb thing at Jersey Mike's?",
         "The %s ordered in a tub, at about %sg net carbs and %s calories. The full ranking is in the table above, and you can adjust any build in the calculator."
         % (best["name"], n0(best["net"]), n0(best["cal"]))),
    ]
    return page("jm", "low-carb",
        "Keto & Low-Carb at Jersey Mike's",
        "Every Jersey Mike's sub in a tub ranked by net carbs, calculated from Jersey Mike's own published data. See exactly what dropping the bread saves.",
        "Jersey Mike's &middot; low-carb", "Keto &amp; Low-Carb at Jersey Mike's",
        "There is really only one low-carb move at Jersey Mike's, and it is ordering your sub in a tub. Here is every sub ranked by net carbs when you do, with the exact saving against the same sub on bread.",
        [(n0(drop_carb) + "g", "average carbs saved"), (str(under10), "bowls under 10g net"),
         (n0(best["net"]) + "g", "lowest net carbs"), ("Free", "no signup")],
        body, faqs, [i["name"] for i in bowls])

def jm_high_protein():
    items = sorted(JM_REG, key=lambda x: (-x["ppc"], -x["protein"]))[:30]
    over30 = sum(1 for i in JM_REG if i["protein"] >= 30)
    best = items[0]
    most = max(JM_REG, key=lambda x: x["protein"])
    rows = [(jm_name_cell(i), n0(i["cal"]), n0(i["protein"]), n1(i["ppc"]), n0(i["carb"]),
             n0(i["fat"]), n0(i["sodium"])) for i in items]
    t = table([("Item", False), ("Cal", True), ("Protein", True), ("Protein / 100 cal", True),
               ("Carbs", True), ("Fat", True), ("Sodium", True)], rows,
              "Ranked by protein per 100 calories, as normally served at regular size. "
              "Click any name to load it into the calculator.")
    body = sect("ranked", "Ranked by protein per calorie",
                "Raw grams of protein is the wrong ranking here: %d of the %d subs on the menu already clear 30g at regular size. "
                "What separates them is how many calories come with it." % (over30, len(JM_REG)), t)
    body += sect("how", "How to order it",
                 "Getting the protein up is easy at Jersey Mike's. Keeping the calories down is the part that takes a decision.",
                 '<div class="guides">'
                 '<div class="guide in"><h3>Order a mini, add meat</h3><p>A mini with extra meat beats a regular on protein per calorie almost every time, because you are paying the bread tax once at half size.</p></div>'
                 '<div class="guide in"><h3>The oil is the calorie budget</h3><p>Mike&rsquo;s Way adds roughly 280 calories to a regular and almost none of it is protein. Ask for light oil and the whole ranking shifts in your favour.</p></div>'
                 '<div class="guide in"><h3>In a tub, if carbs matter too</h3><p>The same protein, minus the bread. The %s in a tub is the usual answer for anyone tracking both.</p></div>'
                 '</div>' % esc(most["name"]))
    faqs = [
        ("What is the highest protein sub at Jersey Mike's?",
         "By raw grams, the %s at regular size, with about %sg of protein for %s calories. By protein per calorie — usually the more useful measure — the %s leads at %s grams per 100 calories."
         % (most["name"], n0(most["protein"]), n0(most["cal"]), best["name"], n1(best["ppc"]))),
        ("Is Jersey Mike's good for building muscle?",
         "On protein, yes: %d of %d subs clear 30g at regular size without any modification. The things to watch are calories from the oil blend and sodium, which runs high across the whole menu."
         % (over30, len(JM_REG))),
        ("How do I get more protein without more calories?",
         "Order a smaller size and add extra meat rather than sizing up, ask for light oil, and skip mayo-based sauces. Each change is shown live in the calculator if you want to see the effect on a specific build."),
    ]
    return page("jm", "high-protein",
        "High-Protein Orders at Jersey Mike's",
        "Every Jersey Mike's sub ranked by protein per 100 calories, calculated from Jersey Mike's published per-ingredient data. Free, no signup.",
        "Jersey Mike's &middot; high protein", "High-Protein Orders at Jersey Mike's",
        "Almost everything on this menu is high protein, so the ranking that matters is protein per calorie. Here is the whole menu sorted that way, with the raw grams alongside.",
        [(n0(most["protein"]) + "g", "most protein"), (n1(best["ppc"]), "best protein / 100 cal"),
         ("%d of %d" % (over30, len(JM_REG)), "subs over 30g"), ("Free", "no signup")],
        body, faqs, [i["name"] for i in items])

def jm_low_sodium():
    regs = sorted(JM_REG, key=lambda x: x["sodium"])[:15]
    bowls = sorted(JM_BOWL, key=lambda x: x["sodium"])[:15]
    under = sum(1 for i in JM_REG if i["sodium"] < 1200)
    lowest_reg, lowest_bowl = regs[0], bowls[0]
    t1 = table([("Item", False), ("Sodium", True), ("% daily limit", True), ("Cal", True),
                ("Protein", True)],
               [(jm_name_cell(i), n0(i["sodium"]) + "mg", n0(i["sodium"] / 2300 * 100) + "%",
                 n0(i["cal"]), n0(i["protein"])) for i in regs],
               "Percentages are against the FDA's 2,300mg daily value. Regular size, as normally served.")
    t2 = table([("Item", False), ("Sodium", True), ("% daily limit", True), ("Cal", True),
                ("Protein", True)],
               [(jm_name_cell(i), n0(i["sodium"]) + "mg", n0(i["sodium"] / 2300 * 100) + "%",
                 n0(i["cal"]), n0(i["protein"])) for i in bowls],
               "The same subs built in a bowl. Removing the bread removes its sodium too.")
    body = sect("ranked", "The 15 lowest-sodium subs",
                "Starting with the honest part: <strong>%s</strong> of the %d subs on this menu comes in under 1,200mg at regular size. "
                "Cured meat, cheese and bread are all salt-heavy, and Jersey Mike's does not pretend otherwise. This is the least-bad end of the menu."
                % ("not one" if under == 0 else "only %d" % under, len(JM_REG)), t1)
    body += sect("how", "Ordering in a tub cuts the sodium too",
                 "Bread carries a surprising share of the salt. The same 15 subs, built in a bowl:", t2)
    faqs = [
        ("What is the lowest sodium sub at Jersey Mike's?",
         "The %s at regular size, around %smg — still roughly %s%% of the FDA's 2,300mg daily limit. Built in a tub, the %s comes in lowest overall at about %smg."
         % (lowest_reg["name"], n0(lowest_reg["sodium"]), n0(lowest_reg["sodium"] / 2300 * 100),
            lowest_bowl["name"], n0(lowest_bowl["sodium"]))),
        ("Can you eat at Jersey Mike's on a low-sodium diet?",
         "Not comfortably. %s regular sub is under 1,200mg, and most sit well above that. If you are on a medically restricted sodium intake, a mini in a tub with no cured meat is the only build worth considering, and it is worth confirming the numbers with the restaurant."
         % ("No" if under == 0 else "Only %d" % under)),
        ("Why is the sodium so high?",
         "Three sources stack: cured and deli meats, cheese, and the bread itself. Removing the bread helps, choosing a non-cured protein helps more, and the two together are the only meaningful lever on this menu."),
    ]
    return page("jm", "low-sodium",
        "Lowest-Sodium Orders at Jersey Mike's",
        "Every Jersey Mike's sub ranked by sodium, with the sub-in-a-tub version alongside. Calculated from Jersey Mike's published data.",
        "Jersey Mike's &middot; low sodium", "Lowest-Sodium Orders at Jersey Mike's",
        "Sodium is the hardest number to get down at Jersey Mike's, and no amount of ordering cleverness fixes it entirely. Here is the least-bad end of the menu, ranked honestly.",
        [(n0(lowest_reg["sodium"]) + "mg", "lowest regular sub"),
         (n0(lowest_bowl["sodium"]) + "mg", "lowest in a tub"),
         ("%d" % under, "subs under 1,200mg"), ("Free", "no signup")],
        body, faqs, [i["name"] for i in regs])

def jm_gluten_free():
    bowls = sorted(JM_BOWL, key=lambda x: x["cal"])[:30]
    wheat_free = [b for b in bowls if "wheat" not in b["allerg"]]
    gf_bread = len(JM_GF_BREAD_PIDS)
    rows = [(jm_name_cell(i), n0(i["cal"]), n0(i["protein"]), n0(i["carb"]), n0(i["sodium"]),
             ", ".join(sorted(i["allerg"])) or "none flagged") for i in wheat_free]
    t = table([("Item", False), ("Cal", True), ("Protein", True), ("Carbs", True),
               ("Sodium", True), ("Other allergens", False)], rows,
              "Built in a bowl, so no bread is involved at all. The allergen column lists every "
              "major allergen flagged on the remaining ingredients.")
    body = sect("ranked", "Bread-free builds, lightest first",
                "The simplest gluten-free order at Jersey Mike's is a sub in a tub: the same fillings, no bread. "
                "All %d of these builds are free of wheat-flagged ingredients." % len(wheat_free), t)
    body += sect("how", "The gluten-free bread option",
                 "Jersey Mike's also offers a gluten-free bread, available on %d of the subs in this data." % gf_bread,
                 '<div class="guides">'
                 '<div class="guide in"><h3>It is a real option</h3><p>Gluten-free bread is offered across most of the sub menu. Open any sub in the calculator and it appears as a bread swap, with the totals updating for it.</p></div>'
                 '<div class="guide in"><h3>It contains egg</h3><p>The gluten-free bread is flagged for egg rather than wheat. If you are avoiding both, the tub is the safer build.</p></div>'
                 '<div class="guide in"><h3>Cross-contact is the real question</h3><p>This data describes ingredients, not kitchens. Subs are assembled on shared surfaces with shared utensils. For coeliac disease rather than a preference, ask the store how they handle it before ordering.</p></div>'
                 '</div>')
    faqs = [
        ("Does Jersey Mike's have gluten-free bread?",
         "Yes. It appears as a bread option on %d of the subs in this data and is flagged for egg rather than wheat. Select it in the calculator to see the totals for any specific sub." % gf_bread),
        ("Is a sub in a tub gluten-free?",
         "Every bread-free build in the table above is free of wheat-flagged ingredients. That describes the ingredients only — subs are made on shared surfaces, so cross-contact is a separate question to ask in the store."),
        ("Is Jersey Mike's safe for coeliac disease?",
         "This page cannot answer that. It lists which builds contain no wheat-flagged ingredients, which is not the same as a gluten-free preparation process. Anyone with coeliac disease should confirm handling with the specific location."),
    ]
    return page("jm", "gluten-free",
        "Gluten-Free at Jersey Mike's",
        "Which Jersey Mike's builds contain no wheat-flagged ingredients, plus how the gluten-free bread option changes the numbers. Calculated from published data.",
        "Jersey Mike's &middot; gluten free", "Gluten-Free at Jersey Mike's",
        "Two routes here: the gluten-free bread, or skipping bread entirely with a sub in a tub. Below is every bread-free build with no wheat-flagged ingredients, plus what the gluten-free loaf actually is.",
        [(str(len(wheat_free)), "wheat-free builds"), (str(gf_bread), "subs offering GF bread"),
         ("Egg", "allergen in the GF loaf"), ("Free", "no signup")],
        body, faqs, [i["name"] for i in wheat_free])

def jm_vegetarian():
    veg_reg = sorted([i for i in JM_REG if not i["has_meat"]], key=lambda x: x["cal"])
    veg_bowl = sorted([i for i in JM_BOWL if not i["has_meat"]], key=lambda x: x["cal"])
    rows = [(jm_name_cell(i), n0(i["cal"]), n0(i["protein"]), n0(i["carb"]), n0(i["fat"]),
             n0(i["sodium"]), "contains egg" if i["has_egg"] else "&mdash;")
            for i in veg_reg + veg_bowl]
    t = table([("Item", False), ("Cal", True), ("Protein", True), ("Carbs", True), ("Fat", True),
               ("Sodium", True), ("Note", False)], rows,
              "Builds whose standard ingredients include no meat, poultry, fish or bacon. "
              "Cheese and egg are flagged rather than excluded.")
    body = sect("ranked", "What is actually vegetarian as served",
                "The short answer is: not much. %d builds on this menu contain no meat as normally served. "
                "That is the honest count, and it is why the second half of this page matters more than the first."
                % len(rows), t)
    body += sect("how", "Building your own vegetarian order",
                 "The menu is thin, but the line is flexible. Any sub can be ordered without its meat, and the calculator will price the result exactly.",
                 '<div class="guides">'
                 '<div class="guide in"><h3>Start from a sub, remove the meat</h3><p>Open any sub in the calculator and switch off the meat rows. You keep the cheese, the toppings and Mike&rsquo;s Way, and you see the real totals rather than guessing.</p></div>'
                 '<div class="guide in"><h3>Add back the substantial toppings</h3><p>Grilled portabella mushroom, avocado, extra cheese and the pepper strips are the add-ons that make a meatless sub worth eating. Each one is a single click in the calculator.</p></div>'
                 '<div class="guide in"><h3>Protein is the weak point</h3><p>Without meat, protein comes almost entirely from cheese. If that matters to you, double the cheese and check the number rather than assuming.</p></div>'
                 '</div>')
    faqs = [
        ("Does Jersey Mike's have vegetarian options?",
         "As normally served, %d builds on the menu contain no meat, poultry, fish or bacon. Beyond those, any sub can be ordered without its meat, which the calculator will total exactly for you." % len(rows)),
        ("Is there a vegan option at Jersey Mike's?",
         "Nothing on the menu is vegan as served — the meatless builds still include cheese, and several include egg or mayo. A vegan order means starting from a sub, removing the meat, cheese and mayo-based sauces, and checking the result in the calculator."),
        ("What is the highest protein vegetarian order?",
         "Without meat, protein comes almost entirely from cheese, so a double-cheese build is the practical answer. Build it in the calculator to see the exact figure for the sub you want."),
    ]
    return page("jm", "vegetarian",
        "Vegetarian Options at Jersey Mike's",
        "Which Jersey Mike's builds contain no meat as served, and how to build a vegetarian order from any sub. Calculated from published per-ingredient data.",
        "Jersey Mike's &middot; vegetarian", "Vegetarian Options at Jersey Mike's",
        "Jersey Mike's is a meat menu, and a vegetarian page that pretended otherwise would be useless. Here is what is genuinely meat-free as served, followed by how to build your own.",
        [(str(len(rows)), "meat-free builds"), ("0", "vegan as served"),
         ("Any sub", "can drop its meat"), ("Free", "no signup")],
        body, faqs, [i["name"] for i in veg_reg + veg_bowl])

# ================================================================ Chipotle pages

def ch_table(rows, cols, note):
    return table(cols, rows, note)

def ch_low_carb():
    rows = sorted(CH_ALL, key=lambda r: (r["net"], r["cal"]))
    body_rows = [(ch_name_cell(r), n0(r["cal"]), n1(r["net"]), n1(r["carb"]), n0(r["protein"]),
                  n0(r["sodium"])) for r in rows]
    t = ch_table(body_rows, [("Ingredient", False), ("Cal", True), ("Net carbs", True),
                             ("Total carbs", True), ("Protein", True), ("Sodium", True)],
                 "Every ingredient at Chipotle's standard portion, lowest net carbs first. "
                 "Net carbs are total carbohydrate minus fiber.")
    keto = ch_build("The keto bowl", "bowl",
                    [("protein-chicken", 1), ("veg-fajita", 1), ("salsa-tomato", 1),
                     ("cheese", 1), ("sourcream", 1), ("guac", 1), ("lettuce-romaine", 1)],
                    "chicken, fajita veg, fresh tomato salsa, cheese, sour cream, guac, romaine")
    keto_lean = ch_build("Lower-calorie keto bowl", "bowl",
                         [("protein-steak", 1), ("veg-fajita", 1), ("salsa-green", 1),
                          ("cheese", 1), ("lettuce-romaine", 1)],
                         "steak, fajita veg, green chili salsa, cheese, romaine")
    tort = CH_ING["tortilla-burrito"]
    rice = CH_ING["rice-white"]
    beans = CH_ING["beans-black"]
    body = sect("ranked", "Every ingredient, ranked by net carbs",
                "Chipotle has no fixed low-carb menu, so the useful view is ingredient by ingredient. "
                "Skip the top three lines of your build and everything else is close to free.", t)
    body += sect("how", "Two builds that work",
                 "Both are calculated from the same ingredient vectors as the table. Open either one in the calculator to change it.",
                 '<div class="guides">%s%s</div>' % (build_card(keto), build_card(keto_lean)))
    faqs = [
        ("What should I order at Chipotle on keto?",
         "A bowl with no rice and no beans. The build above lands at about %sg net carbs and %s calories with chicken, fajita vegetables, fresh tomato salsa, cheese, sour cream and guacamole."
         % (n0(keto["net"]), n0(keto["cal"]))),
        ("How many carbs are in a Chipotle bowl?",
         "It depends entirely on the base. White rice adds %sg of carbohydrate per 4oz portion and black beans another %sg, of which %sg is fiber. Leave both out and the rest of a typical bowl totals single digits."
         % (n0(rice["v"][F["carb"]]), n0(beans["v"][F["carb"]]), n0(beans["v"][F["fiber"]]))),
        ("Is the burrito tortilla the problem?",
         "Largely, yes. The burrito-size flour tortilla alone carries %sg of carbohydrate and %s calories before anything goes in it. A bowl removes all of it."
         % (n0(tort["v"][F["carb"]]), n0(tort["v"][F["cal"]]))),
    ]
    return page("ch", "low-carb",
        "Keto & Low-Carb at Chipotle",
        "Every Chipotle ingredient ranked by net carbs, plus two keto bowl builds with exact totals. Calculated from Chipotle's published nutrition chart.",
        "Chipotle &middot; low-carb", "Keto &amp; Low-Carb at Chipotle",
        "Chipotle is one of the easiest chains to eat low-carb at, because you choose every scoop. Here is every ingredient ranked by net carbs, and two complete builds with the real numbers.",
        [(n0(keto["net"]) + "g", "net carbs, keto bowl"), (n0(keto["protein"]) + "g", "protein in it"),
         (n0(tort["v"][F["carb"]]) + "g", "carbs in the tortilla"), ("Free", "no signup")],
        body, faqs, [r["name"] for r in rows[:15]])

def ch_high_protein():
    rows = sorted([r for r in CH_ALL if r["protein"] > 0], key=lambda r: -r["ppc"])
    body_rows = [(ch_name_cell(r), n0(r["cal"]), n0(r["protein"]), n1(r["ppc"]), n0(r["carb"]),
                  n0(r["sodium"])) for r in rows]
    t = ch_table(body_rows, [("Ingredient", False), ("Cal", True), ("Protein", True),
                             ("Protein / 100 cal", True), ("Carbs", True), ("Sodium", True)],
                 "Ranked by protein per 100 calories at Chipotle's standard portion.")
    dbl = ch_build("Double chicken bowl", "bowl",
                   [("protein-chicken", 2), ("rice-white", 1), ("beans-black", 1),
                    ("veg-fajita", 1), ("salsa-tomato", 1), ("lettuce-romaine", 1)],
                   "double chicken, white rice, black beans, fajita veg, fresh tomato salsa, romaine")
    lean = ch_build("Lean high-protein bowl", "bowl",
                    [("protein-chicken", 2), ("beans-black", 1), ("veg-fajita", 1),
                     ("salsa-green", 1), ("lettuce-romaine", 1)],
                    "double chicken, black beans, fajita veg, green chili salsa, romaine")
    chicken = CH_ING["protein-chicken"]
    body = sect("ranked", "Every ingredient by protein per calorie",
                "Chicken is the efficiency winner and it is not close. Everything below it is there to make the bowl worth eating, not to add protein.", t)
    body += sect("how", "Two builds that work",
                 "Double protein is a real counter option and is simply the 4oz portion twice, which is how both builds below are calculated.",
                 '<div class="guides">%s%s</div>' % (build_card(dbl), build_card(lean)))
    faqs = [
        ("What is the highest protein order at Chipotle?",
         "A double-chicken bowl. Chicken carries %sg of protein per 4oz portion for only %s calories, which is %s grams of protein per 100 calories — the best ratio on the menu by a wide margin."
         % (n0(chicken["v"][F["protein"]]), n0(chicken["v"][F["cal"]]),
            n1(chicken["v"][F["protein"]] / chicken["v"][F["cal"]] * 100))),
        ("How much protein is in a Chipotle bowl?",
         "The build above reaches about %sg of protein for %s calories. A single-protein bowl typically lands near half that, depending on which protein and whether beans are included."
         % (n0(dbl["protein"]), n0(dbl["cal"]))),
        ("Which Chipotle protein is best for macros?",
         "Chicken for protein per calorie, steak if you want the lowest calories per portion, and sofritas only if you need it plant-based — it carries noticeably less protein than the meat options."),
    ]
    return page("ch", "high-protein",
        "High-Protein Orders at Chipotle",
        "Every Chipotle ingredient ranked by protein per 100 calories, plus two high-protein bowl builds with exact totals.",
        "Chipotle &middot; high protein", "High-Protein Orders at Chipotle",
        "Chipotle is one of the best high-protein chains in the country if you order it right. Here is every ingredient by protein per calorie, and two complete bowls with the real totals.",
        [(n0(dbl["protein"]) + "g", "protein, double chicken bowl"),
         (n0(dbl["cal"]), "calories in it"),
         (n1(chicken["v"][F["protein"]] / chicken["v"][F["cal"]] * 100), "chicken protein / 100 cal"),
         ("Free", "no signup")],
        body, faqs, [r["name"] for r in rows[:15]])

def ch_low_sodium():
    rows = sorted(CH_ALL, key=lambda r: r["sodium"])
    body_rows = [(ch_name_cell(r), n0(r["sodium"]) + "mg", n0(r["sodium"] / 2300 * 100) + "%",
                  n0(r["cal"]), n0(r["protein"])) for r in rows]
    t = ch_table(body_rows, [("Ingredient", False), ("Sodium", True), ("% daily limit", True),
                             ("Cal", True), ("Protein", True)],
                 "Sodium per standard portion, against the FDA's 2,300mg daily value.")
    low = ch_build("Lowest-sodium bowl worth eating", "bowl",
                   [("protein-chicken", 1), ("rice-brown", 1), ("veg-fajita", 1),
                    ("lettuce-romaine", 1), ("guac", 1)],
                   "chicken, brown rice, fajita veg, romaine, guacamole — no salsa, no cheese")
    typical = ch_build("A typical burrito, for comparison", "burrito",
                       [("protein-chicken", 1), ("rice-white", 1), ("beans-black", 1),
                        ("salsa-tomato", 1), ("cheese", 1), ("sourcream", 1)],
                       "chicken, white rice, black beans, fresh tomato salsa, cheese, sour cream")
    salsa = CH_ING["salsa-tomato"]
    tort = CH_ING["tortilla-burrito"]
    body = sect("ranked", "Every ingredient by sodium",
                "The surprise on this menu is the salsa. Fresh tomato salsa carries %smg — more than the chicken — "
                "and the burrito tortilla adds another %smg before anything goes inside it."
                % (n0(salsa["v"][F["sodium"]]), n0(tort["v"][F["sodium"]])), t)
    body += sect("how", "What a low-sodium order looks like",
                 "Both builds are calculated from the same ingredient vectors as the table above.",
                 '<div class="guides">%s%s</div>' % (build_card(low), build_card(typical)))
    faqs = [
        ("How much sodium is in a Chipotle bowl?",
         "A typical build runs high: the comparison burrito above reaches about %smg, roughly %s%% of the FDA's daily limit. Ordered carefully, the same chain can produce a bowl near %smg."
         % (n0(typical["sodium"]), n0(typical["sodium"] / 2300 * 100), n0(low["sodium"]))),
        ("Which Chipotle ingredient has the most sodium?",
         "Per standard portion, the chipotle-honey vinaigrette and the burrito tortilla lead, with fresh tomato salsa close behind at %smg — far more than most people expect from a fresh salsa."
         % n0(salsa["v"][F["sodium"]])),
        ("How do I order low sodium at Chipotle?",
         "Choose a bowl over a burrito, skip the salsas or ask for green chili in place of tomato, skip the cheese, and take guacamole instead of queso. The build above shows what that adds up to."),
    ]
    return page("ch", "low-sodium",
        "Lowest-Sodium Orders at Chipotle",
        "Every Chipotle ingredient ranked by sodium, with a low-sodium bowl build and a typical burrito for comparison.",
        "Chipotle &middot; low sodium", "Lowest-Sodium Orders at Chipotle",
        "Sodium at Chipotle hides in places most people do not check — the salsa and the tortilla, not the meat. Here is every ingredient ranked, and what a genuinely low-sodium order looks like.",
        [(n0(low["sodium"]) + "mg", "low-sodium bowl"), (n0(typical["sodium"]) + "mg", "typical burrito"),
         (n0(salsa["v"][F["sodium"]]) + "mg", "in the tomato salsa"), ("Free", "no signup")],
        body, faqs, [r["name"] for r in rows[:15]])

def ch_gluten_free():
    safe = sorted([r for r in CH_ALL if r["id"] not in CH_GLUTEN], key=lambda r: r["name"])
    gluten = [CH_ING[i] for i in sorted(CH_GLUTEN)]
    rows = [(ch_name_cell(r), n0(r["cal"]), n0(r["protein"]), n0(r["carb"]), n0(r["sodium"]))
            for r in safe]
    t = ch_table(rows, [("Ingredient", False), ("Cal", True), ("Protein", True), ("Carbs", True),
                        ("Sodium", True)],
                 "Every ingredient on the published list other than the two flour tortillas.")
    gf = ch_build("A gluten-free bowl", "bowl",
                  [("protein-chicken", 1), ("rice-white", 1), ("beans-black", 1),
                   ("salsa-tomato", 1), ("cheese", 1), ("guac", 1), ("lettuce-romaine", 1)],
                  "chicken, white rice, black beans, fresh tomato salsa, cheese, guac, romaine")
    tacos = ch_build("Crispy corn tacos", "tacos",
                     [("protein-chicken", 1), ("salsa-tomato", 1), ("cheese", 1),
                      ("lettuce-romaine", 1)],
                     "three crispy corn tortillas, chicken, tomato salsa, cheese, romaine")
    body = sect("ranked", "What contains gluten, and what does not",
                "On Chipotle's published ingredient list the wheat sits in exactly two places: "
                "the %s and the %s. Everything else — every protein, rice, bean, salsa and topping — is listed below."
                % (esc(gluten[0]["n"]), esc(gluten[1]["n"])), t)
    body += sect("how", "Two builds without wheat",
                 "A bowl avoids tortillas entirely; tacos work if you choose the crispy corn shells over the soft flour ones.",
                 '<div class="guides">%s%s</div>' % (build_card(gf), build_card(tacos)))
    faqs = [
        ("Is Chipotle gluten-free?",
         "Most of the menu is. On the published ingredient list, the only wheat-based items are the burrito-size flour tortilla and the soft flour taco tortilla. A bowl or salad avoids both, and the crispy corn tortilla is a corn product."),
        ("Can I have tacos at Chipotle if I avoid gluten?",
         "Choose the crispy corn tortillas rather than the soft flour ones. The build above totals about %s calories for three."
         % n0(tacos["cal"])),
        ("Is Chipotle safe for coeliac disease?",
         "This page describes ingredients, not kitchen procedure. Chipotle assembles orders on a shared line with shared utensils, so cross-contact is a real consideration that ingredient data cannot answer. Ask staff about handling before ordering."),
    ]
    return page("ch", "gluten-free",
        "Gluten-Free at Chipotle",
        "Which Chipotle ingredients contain gluten and which do not, with two wheat-free builds and exact totals.",
        "Chipotle &middot; gluten free", "Gluten-Free at Chipotle",
        "Almost all of Chipotle is naturally wheat-free — the gluten sits in two items, both of them tortillas. Here is the full ingredient list without them, and two complete builds.",
        [("2", "items containing wheat"), (str(len(safe)), "ingredients without"),
         (n0(gf["cal"]), "calories, GF bowl"), ("Free", "no signup")],
        body, faqs, [r["name"] for r in safe[:15]])

def ch_vegetarian():
    veg = [r for r in CH_ALL if r["id"] not in CH_MEAT]
    rows = [(ch_name_cell(r),
             "Vegan" if r["id"] not in CH_NOT_VEGAN else "Vegetarian",
             n0(r["cal"]), n0(r["protein"]), n0(r["carb"]), n0(r["sodium"]))
            for r in sorted(veg, key=lambda r: (r["id"] in CH_NOT_VEGAN, r["name"]))]
    t = ch_table(rows, [("Ingredient", False), ("Suits", False), ("Cal", True), ("Protein", True),
                        ("Carbs", True), ("Sodium", True)],
                 "Classification is derived from Chipotle's published ingredient names: the four meat "
                 "proteins are excluded, dairy is marked vegetarian, and the chipotle-honey vinaigrette "
                 "is honey-based rather than vegan.")
    sof = ch_build("Sofritas bowl", "bowl",
                   [("protein-sofritas", 1), ("rice-brown", 1), ("beans-black", 1),
                    ("salsa-tomato", 1), ("veg-fajita", 1), ("guac", 1), ("lettuce-romaine", 1)],
                   "sofritas, brown rice, black beans, tomato salsa, fajita veg, guac, romaine — vegan as built")
    veg_bowl = ch_build("Cheese-and-beans bowl", "bowl",
                        [("beans-black", 1), ("rice-white", 1), ("veg-fajita", 1),
                         ("salsa-corn", 1), ("cheese", 1), ("sourcream", 1), ("guac", 1)],
                        "black beans, white rice, fajita veg, corn salsa, cheese, sour cream, guac")
    sofritas = CH_ING["protein-sofritas"]
    body = sect("ranked", "What is vegetarian, and what is vegan",
                "Chipotle is unusually good here: the protein line has a plant-based option in sofritas, "
                "and the beans carry real protein of their own. The column marks which ingredients are also vegan.", t)
    body += sect("how", "Two builds that work",
                 "The sofritas build is vegan as written. Both are calculated from the same ingredient vectors as the table.",
                 '<div class="guides">%s%s</div>' % (build_card(sof), build_card(veg_bowl)))
    faqs = [
        ("Is sofritas vegan?",
         "Yes — it is a braised tofu, and at Chipotle's 4oz portion it carries %sg of protein for %s calories. A sofritas bowl is vegan as long as you skip cheese, sour cream, queso and the honey-based vinaigrette."
         % (n0(sofritas["v"][F["protein"]]), n0(sofritas["v"][F["cal"]]))),
        ("How much protein is in a vegetarian Chipotle bowl?",
         "The sofritas build above reaches about %sg, most of it from the sofritas and black beans together. A meat-free bowl built on beans alone lands lower, nearer %sg."
         % (n0(sof["protein"]), n0(veg_bowl["protein"]))),
        ("What can vegans order at Chipotle?",
         "Sofritas, both rices, both beans, all four salsas, fajita vegetables, romaine and guacamole. Guacamole is famously free on a vegetarian or vegan bowl — worth asking about at the counter."),
    ]
    return page("ch", "vegetarian",
        "Vegetarian & Vegan at Chipotle",
        "Every Chipotle ingredient marked vegetarian or vegan, with a sofritas bowl and a cheese-and-beans bowl calculated exactly.",
        "Chipotle &middot; vegetarian", "Vegetarian &amp; Vegan at Chipotle",
        "Chipotle is one of the few chains where a plant-based order is not an afterthought. Here is every ingredient marked vegetarian or vegan, and two complete builds with the real numbers.",
        [(n0(sof["protein"]) + "g", "protein, sofritas bowl"), (n0(sof["cal"]), "calories in it"),
         (str(sum(1 for r in veg if r["id"] not in CH_NOT_VEGAN)), "vegan ingredients"),
         ("Free", "no signup")],
        body, faqs, [r["name"] for r in veg[:15]])

# ================================================================ main

PAGES = [
    ("jm", "low-carb", jm_low_carb), ("jm", "high-protein", jm_high_protein),
    ("jm", "low-sodium", jm_low_sodium), ("jm", "gluten-free", jm_gluten_free),
    ("jm", "vegetarian", jm_vegetarian),
    ("ch", "low-carb", ch_low_carb), ("ch", "high-protein", ch_high_protein),
    ("ch", "low-sodium", ch_low_sodium), ("ch", "gluten-free", ch_gluten_free),
    ("ch", "vegetarian", ch_vegetarian),
]

def main():
    urls = []
    for brand, slug, fn in PAGES:
        markup = fn()
        url = write_page(BRANDS[brand]["folder"], slug, markup)
        urls.append(url)
        print("  wrote %-58s %6d bytes" % (url, len(markup)))
    print("\n%d pages written. Add these to sitemap.xml if they are new:" % len(urls))
    for u in urls:
        print("  %s%s" % (SITE, u))

if __name__ == "__main__":
    main()
