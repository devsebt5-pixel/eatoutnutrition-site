/* EatOutNutrition — Chipotle calculator
   Data: window.CHIPOTLE_DATA (see data.js, built from source-data/chipotle-nutrition.json)

   Unlike Jersey Mike's, Chipotle publishes one fixed nutrition value per
   ingredient regardless of which entrée it goes in — no per-product keying
   needed. A build is just: format (burrito/bowl/salad/tacos/kids) + a set of
   ingredient picks, each with a quantity (0, 1 or 2 scoops for the five
   "extra"-able items; 0/1 for everything else).
*/
(function () {
  'use strict';

  var D = window.CHIPOTLE_DATA;
  if (!D) return;

  var F = { cal: 0, fat: 1, satfat: 2, transfat: 3, chol: 4, sodium: 5, carb: 6, fiber: 7, sugar: 8, protein: 9 };
  var DV = { fat: 78, satfat: 20, chol: 300, sodium: 2300, carb: 275, fiber: 28, protein: 50 };

  var GROUP_LABEL = {
    protein: 'Protein', rice: 'Rice', beans: 'Beans', salsa: 'Salsa',
    toppings: 'Toppings', guac: 'Guacamole', queso: 'Queso Blanco',
    vinaigrette: 'Dressing', tortilla: 'Tortillas', base: 'Base',
    topping: 'Toppings', side: 'Side', drink: 'Drink'
  };
  var EXCLUSIVE_GROUPS = { protein: 1, rice: 1, beans: 1, guac: 1, queso: 1, tortilla: 1, side: 1, drink: 1 };
  var STEPPER_GROUPS = { protein: 1, rice: 1, beans: 1, guac: 1, queso: 1 };
  var GROUP_ORDER = ['protein', 'guac', 'queso', 'rice', 'beans', 'salsa', 'toppings', 'topping', 'vinaigrette', 'tortilla', 'side', 'drink'];

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  var round = function (n, p) { var f = Math.pow(10, p || 0); return Math.round(n * f) / f; };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  /* ---------- format index ---------- */

  var ADULT_FORMATS = D.adult.formats;
  var KIDS_FORMATS = D.kids.formats;
  var ALL_FORMATS = ADULT_FORMATS.concat(KIDS_FORMATS);

  function isKids(fid) { return fid === 'kids-byo' || fid === 'kids-quesadilla'; }
  function ingTable(fid) { return isKids(fid) ? D.kids.ingredients : D.adult.ingredients; }
  function formatOf(fid) { for (var i = 0; i < ALL_FORMATS.length; i++) if (ALL_FORMATS[i].id === fid) return ALL_FORMATS[i]; return null; }

  /* every selectable ingredient id available for the current format, grouped.
     "base" items (tortilla-burrito, supergreens, k-tortilla-quesadilla) are
     auto-included by baseRows() instead, so they're excluded here. */
  function idsForFormat(fid) {
    var table = ingTable(fid);
    var ids = Object.keys(table).filter(function (id) { return table[id].group !== 'base'; });
    if (fid === 'kids-quesadilla') {
      // no separate taco tortilla choice on a quesadilla
      ids = ids.filter(function (id) { return table[id].group !== 'tortilla'; });
    }
    return ids;
  }

  /* ---------- builder state ---------- */
  var state = { fid: 'bowl', qty: {} };
  var compare = [];

  var PRESETS = {
    'kids-quesadilla': { 'k-cheese': 1 }
  };
  function resetSelection() {
    state.qty = {};
    var preset = PRESETS[state.fid];
    if (preset) { for (var k in preset) state.qty[k] = preset[k]; }
  }

  function selectFormat(fid, keep) {
    state.fid = fid;
    if (!keep) resetSelection();
    renderAll();
  }

  function baseRows() {
    var fmtDef = formatOf(state.fid);
    var rows = [];
    if (!fmtDef) return rows;
    if (fmtDef.includes) {
      fmtDef.includes.forEach(function (id) { rows.push([id, 1]); });
    }
    if (state.fid === 'tacos') {
      var tortId = state.qty.__tortilla || fmtDef.tortillaOptions[0];
      rows.push([tortId, fmtDef.tortillaCount]);
    }
    if (state.fid === 'kids-quesadilla') {
      rows.push(['k-tortilla-quesadilla', 1]);
    }
    return rows;
  }

  function selectionRows() {
    var table = ingTable(state.fid);
    var rows = baseRows();
    Object.keys(state.qty).forEach(function (id) {
      if (id.charAt(0) === '_' && id.charAt(1) === '_') return; // internal keys
      var q = state.qty[id];
      if (q > 0 && table[id]) rows.push([id, q]);
    });
    return rows;
  }

  function totals() {
    var t = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    var table = ingTable(state.fid);
    selectionRows().forEach(function (r) {
      var ing = table[r[0]];
      if (!ing) return;
      for (var k = 0; k < 10; k++) t[k] += ing.v[k] * r[1];
    });
    return t;
  }

  /* ---------- rendering: format tabs ---------- */

  function renderFormatTabs() {
    var box = $('f-format');
    box.innerHTML = '';
    ADULT_FORMATS.forEach(function (f) { box.appendChild(formatBtn(f)); });
    var kbox = $('f-format-kids');
    kbox.innerHTML = '';
    KIDS_FORMATS.forEach(function (f) { kbox.appendChild(formatBtn(f)); });
  }
  function formatBtn(f) {
    var b = el('button', 'chip-btn', f.name);
    b.type = 'button';
    b.setAttribute('aria-pressed', f.id === state.fid ? 'true' : 'false');
    b.addEventListener('click', function () { selectFormat(f.id, false); });
    return b;
  }
  function syncFormatTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('#f-format .chip-btn, #f-format-kids .chip-btn'), function (b) {
      var f = ALL_FORMATS.filter(function (x) { return x.name === b.textContent; })[0];
      if (f) b.setAttribute('aria-pressed', f.id === state.fid ? 'true' : 'false');
    });
  }

  /* ---------- rendering: ingredient groups ---------- */

  function ingName(table, id) { return table[id] ? table[id].n : id; }

  function qtyControl(id, max) {
    var wrap = el('span', 'qty');
    var minus = el('button', 'qbtn', '−');
    minus.type = 'button';
    var count = el('span', 'qcount', String(state.qty[id] || 0));
    var plus = el('button', 'qbtn', '+');
    plus.type = 'button';
    function set(v) {
      v = Math.max(0, Math.min(max, v));
      if (v === 0) delete state.qty[id]; else state.qty[id] = v;
      count.textContent = String(v);
      renderResults(); writeHash();
    }
    minus.addEventListener('click', function () { set((state.qty[id] || 0) - 1); });
    plus.addEventListener('click', function () { set((state.qty[id] || 0) + 1); });
    wrap.appendChild(minus); wrap.appendChild(count); wrap.appendChild(plus);
    return wrap;
  }

  function renderGroups() {
    var box = $('groups');
    box.innerHTML = '';
    var table = ingTable(state.fid);
    var fmtDef = formatOf(state.fid);
    var ids = idsForFormat(state.fid);

    var byGroup = {};
    ids.forEach(function (id) {
      var g = table[id].group;
      (byGroup[g] = byGroup[g] || []).push(id);
    });

    /* tacos: tortilla choice group, rendered manually since it's not a per-item id in state.qty */
    if (state.fid === 'tacos') {
      var g = el('div', 'group');
      g.appendChild(el('h4', null, 'Tortillas (×3)'));
      var opts = el('div', 'opts');
      fmtDef.tortillaOptions.forEach(function (tid) {
        var lab = el('label', 'opt');
        var inp = document.createElement('input');
        inp.type = 'radio'; inp.name = 'taco-tortilla';
        inp.checked = (state.qty.__tortilla || fmtDef.tortillaOptions[0]) === tid;
        inp.addEventListener('change', function () { state.qty.__tortilla = tid; renderResults(); writeHash(); });
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(table[tid].n));
        lab.appendChild(el('span', 'kcal', '+' + Math.round(table[tid].v[0] * fmtDef.tortillaCount)));
        opts.appendChild(lab);
      });
      g.appendChild(opts);
      box.appendChild(g);
    }

    var order = GROUP_ORDER.filter(function (g) { return byGroup[g]; });
    order.forEach(function (gname) {
      var groupIds = byGroup[gname].slice().sort(function (a, b) { return table[b].v[0] - table[a].v[0]; });
      var g = el('div', 'group');
      var label = GROUP_LABEL[gname] || gname;
      if (gname === 'protein' && state.fid === 'kids-byo') label = 'Meat, guacamole or queso';
      g.appendChild(el('h4', null, label));
      var opts = el('div', 'opts');
      var exclusive = !!EXCLUSIVE_GROUPS[gname];
      var stepper = !!STEPPER_GROUPS[gname];

      if (exclusive && !stepper) {
        var noneLab = el('label', 'opt');
        var noneInp = document.createElement('input');
        noneInp.type = 'radio'; noneInp.name = 'grp-' + gname;
        var anyChecked = groupIds.some(function (id) { return (state.qty[id] || 0) > 0; });
        noneInp.checked = !anyChecked;
        noneInp.addEventListener('change', function () {
          groupIds.forEach(function (id) { delete state.qty[id]; });
          renderGroups(); renderResults(); writeHash();
        });
        noneLab.appendChild(noneInp);
        noneLab.appendChild(document.createTextNode('None'));
        opts.appendChild(noneLab);
      }

      groupIds.forEach(function (id) {
        var ing = table[id];
        var lab = el('label', 'opt');
        if (stepper) {
          lab.className = 'opt stepper';
          var on = (state.qty[id] || 0) > 0;
          if (on) lab.classList.add('is-checked');
          var nameSpan = el('span', null, ing.n + ' · ' + ing.portion);
          lab.appendChild(nameSpan);
          lab.appendChild(el('span', 'kcal', '+' + Math.round(ing.v[0])));
          lab.appendChild(qtyControl(id, ing.maxQty || 2));
        } else {
          var inp = document.createElement('input');
          inp.type = exclusive ? 'radio' : 'checkbox';
          if (exclusive) inp.name = 'grp-' + gname;
          inp.checked = (state.qty[id] || 0) > 0;
          inp.addEventListener('change', function () {
            if (exclusive) { groupIds.forEach(function (o) { delete state.qty[o]; }); if (inp.checked) state.qty[id] = 1; }
            else { if (inp.checked) state.qty[id] = 1; else delete state.qty[id]; }
            if (exclusive) renderGroups();
            renderResults(); writeHash();
          });
          lab.appendChild(inp);
          lab.appendChild(document.createTextNode(ing.n));
          lab.appendChild(el('span', 'kcal', '+' + Math.round(ing.v[0])));
        }
        opts.appendChild(lab);
      });
      g.appendChild(opts);
      box.appendChild(g);
    });
  }

  /* ---------- rendering: results ---------- */

  function setArc(node, frac, offsetFrac) {
    var C = 2 * Math.PI * 46;
    node.setAttribute('stroke-dasharray', (C * frac).toFixed(2) + ' ' + (C * (1 - frac)).toFixed(2));
    node.setAttribute('stroke-dashoffset', (-C * offsetFrac).toFixed(2));
  }

  function buildSummaryLine() {
    var table = ingTable(state.fid);
    var parts = [];
    selectionRows().forEach(function (r) {
      var ing = table[r[0]];
      if (!ing) return;
      parts.push(ing.n + (r[1] > 1 ? ' ×' + r[1] : ''));
    });
    return parts.length ? parts.join(', ') : 'Nothing selected yet — pick a protein or a topping below.';
  }

  function renderResults() {
    var fmtDef = formatOf(state.fid);
    var t = totals();

    $('r-name').textContent = fmtDef.name;
    $('r-sub').textContent = buildSummaryLine();
    $('r-cal').textContent = fmt(t[F.cal]);

    var pc = t[F.protein] * 4, cc = t[F.carb] * 4, fc = t[F.fat] * 9;
    var tot = pc + cc + fc || 1;
    var fp = pc / tot, fc2 = cc / tot, ff = fc / tot;
    setArc($('arc-p'), fp, 0);
    setArc($('arc-c'), fc2, fp);
    setArc($('arc-f'), ff, fp + fc2);

    $('r-protein').textContent = round(t[F.protein], 1) + 'g';
    $('r-carb').textContent = round(t[F.carb], 1) + 'g';
    $('r-fat').textContent = round(t[F.fat], 1) + 'g';
    $('r-protein-pc').textContent = Math.round(fp * 100) + '%';
    $('r-carb-pc').textContent = Math.round(fc2 * 100) + '%';
    $('r-fat-pc').textContent = Math.round(ff * 100) + '%';

    var na = t[F.sodium], naPct = Math.round(na / DV.sodium * 100);
    var flag = $('sodium-flag');
    if (naPct >= 75) {
      flag.hidden = false;
      flag.className = 'flag' + (naPct >= 100 ? ' is-crit' : '');
      flag.textContent = naPct >= 100
        ? 'This build has ' + fmt(na) + 'mg of sodium — ' + naPct + '% of the 2,300mg daily value, in one order.'
        : 'Sodium is ' + fmt(na) + 'mg, ' + naPct + '% of the daily value. Easing off queso, cheese or double salsa is the quickest fix.';
    } else {
      flag.hidden = true;
    }

    var rows = [
      ['Calories', fmt(t[F.cal]), '', true],
      ['Total fat', round(t[F.fat], 1) + 'g', Math.round(t[F.fat] / DV.fat * 100) + '%'],
      ['Saturated fat', round(t[F.satfat], 1) + 'g', Math.round(t[F.satfat] / DV.satfat * 100) + '%'],
      ['Trans fat', round(t[F.transfat], 1) + 'g', ''],
      ['Cholesterol', Math.round(t[F.chol]) + 'mg', Math.round(t[F.chol] / DV.chol * 100) + '%'],
      ['Sodium', fmt(t[F.sodium]) + 'mg', naPct + '%'],
      ['Total carbohydrate', round(t[F.carb], 1) + 'g', Math.round(t[F.carb] / DV.carb * 100) + '%'],
      ['Dietary fiber', round(t[F.fiber], 1) + 'g', Math.round(t[F.fiber] / DV.fiber * 100) + '%'],
      ['Sugars', round(t[F.sugar], 1) + 'g', ''],
      ['Protein', round(t[F.protein], 1) + 'g', Math.round(t[F.protein] / DV.protein * 100) + '%', true],
      ['Net carbs', round(Math.max(0, t[F.carb] - t[F.fiber]), 1) + 'g', '']
    ];
    var tb = $('nutri-body');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = el('tr', r[3] ? 'major' : null);
      tr.appendChild(el('td', null, r[0]));
      tr.appendChild(el('td', null, r[1]));
      tr.appendChild(el('td', null, r[2]));
      tb.appendChild(tr);
    });

    var containsDairy = selectionRows().some(function (r) { return /Cheese|Sour Cream|Queso/.test(ingTable(state.fid)[r[0]].n); });
    var containsGluten = selectionRows().some(function (r) { return /Flour Tortilla/.test(ingTable(state.fid)[r[0]].n); });
    var bits = [];
    if (containsGluten) bits.push('wheat (flour tortilla)');
    if (containsDairy) bits.push('milk (cheese, sour cream or queso)');
    $('r-allergens').textContent = bits.length ? 'Contains: ' + bits.join(', ') + '.' : 'No flour tortilla or dairy in this build — check chipotle.com/allergens for the full breakdown.';
  }

  function renderAll() {
    syncFormatTabs();
    renderGroups();
    renderResults();
    writeHash();
  }

  /* ---------- URL state ---------- */

  var hashLock = false;
  function writeHash() {
    if (hashLock) return;
    var parts = [state.fid];
    if (state.qty.__tortilla) parts.push('t.' + state.qty.__tortilla);
    Object.keys(state.qty).forEach(function (id) {
      if (id === '__tortilla') return;
      parts.push(id + '.' + state.qty[id]);
    });
    history.replaceState(null, '', '#b=' + encodeURIComponent(parts.join('~')));
  }
  function readHash() {
    var m = /(?:^|#|&)b=([^&]+)/.exec(location.hash);
    if (!m) return false;
    var parts = decodeURIComponent(m[1]).split('~');
    var fid = parts.shift();
    if (!formatOf(fid)) return false;
    state.fid = fid;
    state.qty = {};
    parts.forEach(function (p) {
      var bits = p.split('.');
      if (bits[0] === 't') { state.qty.__tortilla = bits[1]; return; }
      var id = bits[0], q = parseInt(bits[1], 10);
      if (id && q > 0) state.qty[id] = q;
    });
    return true;
  }

  /* ---------- compare ---------- */

  function renderCompare() {
    var box = $('compare');
    if (!compare.length) { box.hidden = true; return; }
    box.hidden = false;
    var tbl = $('cmp-table');
    tbl.innerHTML = '';

    var thead = el('thead'), hr = el('tr');
    hr.appendChild(el('th', null, ''));
    compare.forEach(function (c, i) {
      var th = el('th');
      th.appendChild(document.createTextNode(c.label));
      var rm = el('button', 'rm', '×');
      rm.type = 'button';
      rm.title = 'Remove';
      rm.setAttribute('aria-label', 'Remove ' + c.label);
      rm.addEventListener('click', function () { compare.splice(i, 1); renderCompare(); });
      th.appendChild(rm);
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    tbl.appendChild(thead);

    var metrics = [
      ['Calories', F.cal, 'low', 0],
      ['Protein', F.protein, 'high', 1, 'g'],
      ['Carbs', F.carb, 'low', 1, 'g'],
      ['Net carbs', -1, 'low', 1, 'g'],
      ['Fat', F.fat, 'low', 1, 'g'],
      ['Sat fat', F.satfat, 'low', 1, 'g'],
      ['Sodium', F.sodium, 'low', 0, 'mg'],
      ['Fiber', F.fiber, 'high', 1, 'g'],
      ['Protein / 100 cal', -2, 'high', 1, 'g']
    ];
    var tb = el('tbody');
    metrics.forEach(function (m) {
      var tr = el('tr');
      tr.appendChild(el('td', null, m[0]));
      var vals = compare.map(function (c) {
        if (m[1] === -1) return Math.max(0, c.t[F.carb] - c.t[F.fiber]);
        if (m[1] === -2) return c.t[F.cal] ? c.t[F.protein] / c.t[F.cal] * 100 : 0;
        return c.t[m[1]];
      });
      var best = m[2] === 'low' ? Math.min.apply(null, vals) : Math.max.apply(null, vals);
      vals.forEach(function (v) {
        var td = el('td', vals.length > 1 && v === best ? 'best' : null,
          (m[3] ? round(v, m[3]) : fmt(v)) + (m[4] || ''));
        tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    tbl.appendChild(tb);
  }

  /* ---------- sides & drinks table ---------- */

  var sdSort = { key: 'cal', dir: 1 };

  function sidesDrinksRows() {
    var size = $('sd-size').value;
    var q = $('sd-search').value.trim().toLowerCase();
    var out = [];
    D.sides.forEach(function (s) {
      if (q && s.n.toLowerCase().indexOf(q) < 0) return;
      out.push({ name: s.n, note: s.portion, cal: s.v[F.cal], protein: s.v[F.protein], carb: s.v[F.carb], fat: s.v[F.fat], sodium: s.v[F.sodium] });
    });
    D.drinks.forEach(function (d) {
      if (q && d.n.toLowerCase().indexOf(q) < 0) return;
      var v = d[size];
      out.push({ name: d.n, note: size + ' fl oz · ' + (d.line === 'both' ? 'all locations' : d.line === 'coke' ? 'Coke lineup' : 'Pepsi lineup'), cal: v[F.cal], protein: v[F.protein], carb: v[F.carb], fat: v[F.fat], sodium: v[F.sodium] });
    });
    out.sort(function (a, b) {
      var k = sdSort.key;
      if (k === 'name') return a.name.localeCompare(b.name, 'en', { numeric: true }) * sdSort.dir;
      return (a[k] - b[k]) * sdSort.dir;
    });
    return out;
  }

  function renderSidesDrinks() {
    var rows = sidesDrinksRows();
    var tb = $('sd-body');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = el('tr');
      var td0 = el('td');
      td0.appendChild(document.createTextNode(r.name));
      td0.appendChild(el('span', 'cat', r.note));
      tr.appendChild(td0);
      tr.appendChild(el('td', 'num', fmt(r.cal)));
      tr.appendChild(el('td', 'num', round(r.protein, 0) + 'g'));
      tr.appendChild(el('td', 'num', round(r.carb, 0) + 'g'));
      tr.appendChild(el('td', 'num', round(r.fat, 0) + 'g'));
      tr.appendChild(el('td', 'num' + (r.sodium > DV.sodium ? ' hi' : ''), fmt(r.sodium) + 'mg'));
      tb.appendChild(tr);
    });
    $('sd-count').textContent = rows.length + ' item' + (rows.length === 1 ? '' : 's') + ' shown.';
    Array.prototype.forEach.call(document.querySelectorAll('#sd-table th.sortable'), function (th) {
      if (th.dataset.sort === sdSort.key) th.setAttribute('aria-sort', sdSort.dir === 1 ? 'ascending' : 'descending');
      else th.removeAttribute('aria-sort');
    });
  }

  /* ---------- guide tables ---------- */

  function tbl(node, head, rows) {
    node.innerHTML = '';
    var th = el('thead'), tr = el('tr');
    head.forEach(function (h) { tr.appendChild(el('th', null, h)); });
    th.appendChild(tr); node.appendChild(th);
    var tb = el('tbody');
    rows.forEach(function (r) {
      var t = el('tr');
      r.forEach(function (c) {
        var td = el('td', (typeof c === 'object' && c.em) ? 'em' : null, typeof c === 'object' ? c.v : c);
        t.appendChild(td);
      });
      tb.appendChild(t);
    });
    node.appendChild(tb);
  }

  function proteinRow(id) { return D.adult.ingredients[id]; }

  function buildGuides() {
    /* protein comparison: 4oz scoop, cal/fat/sodium/protein */
    var proteinIds = ['protein-sofritas', 'protein-steak', 'protein-barbacoa', 'protein-chicken', 'protein-carnitas'];
    var proteinRows = proteinIds.map(function (id) {
      var v = proteinRow(id).v;
      return [proteinRow(id).n, v[F.cal], round(v[F.protein], 0) + 'g', round(v[F.fat], 1) + 'g', v[F.sodium] + 'mg'];
    });
    tbl($('protein-table'), ['Protein (4 oz)', 'Cal', 'Protein', 'Fat', 'Sodium'], proteinRows);

    /* burrito vs bowl vs salad vs tacos — same fillings, different container */
    var fillings = totalsOf(['protein-chicken', 'rice-white', 'beans-black', 'salsa-tomato', 'cheese']);
    var containerRows = [
      ['Bowl (no tortilla)', fmt(fillings[F.cal]), round(fillings[F.carb], 0) + 'g'],
      ['Burrito (+flour tortilla)', fmt(fillings[F.cal] + 320), round(fillings[F.carb] + 50, 0) + 'g'],
      ['Salad (+supergreens, no rice typical)', fmt(fillings[F.cal] - 210 + 15), round(fillings[F.carb] - 40 + 3, 0) + 'g'],
      ['Tacos ×3, soft flour', fmt(fillings[F.cal] + 240), round(fillings[F.carb] + 39, 0) + 'g'],
      ['Tacos ×3, crispy corn', fmt(fillings[F.cal] + 210), round(fillings[F.carb] + 30, 0) + 'g']
    ];
    tbl($('container-table'), ['Format (same chicken/rice/beans/salsa/cheese)', 'Calories', 'Carbs'], containerRows);

    /* sodium bars across single-scoop items */
    var sodiumItems = ['protein-barbacoa', 'salsa-tomato', 'salsa-red', 'queso', 'vinaigrette', 'tortilla-burrito'].map(function (id) {
      var i = D.adult.ingredients[id];
      return { name: i.n, na: i.v[F.sodium] };
    });
    sodiumItems.sort(function (a, b) { return b.na - a.na; });
    var max = Math.max.apply(null, sodiumItems.map(function (x) { return x.na; }));
    var bars = $('sodium-chart');
    bars.innerHTML = '';
    sodiumItems.forEach(function (x) {
      var row = el('div', 'bar-row');
      var left = el('div');
      left.appendChild(el('p', 'bar-name', x.name));
      var track = el('div', 'bar-track');
      var fill = el('div', 'bar-fill' + (x.na > 800 ? ' over' : ''));
      fill.style.width = (x.na / max * 100).toFixed(1) + '%';
      track.appendChild(fill);
      left.appendChild(track);
      row.appendChild(left);
      row.appendChild(el('div', 'bar-val', fmt(x.na) + 'mg'));
      bars.appendChild(row);
    });
    bars.appendChild(el('p', 'bar-dv', 'Daily value: 2,300mg · single standard scoop of each'));

    /* double-up cost */
    var doubleRows = [
      ['Double protein (any)', '+' + fmt(D.adult.ingredients['protein-chicken'].v[F.cal]) + '–' + fmt(D.adult.ingredients['protein-carnitas'].v[F.cal]) + ' cal'],
      ['Double rice', '+210 cal, +40g carbs'],
      ['Double beans', '+130 cal, +7–8g fiber'],
      ['Large guac (8oz vs 4oz)', '+230 cal, +22g fat'],
      ['Large queso (8oz vs 4oz side)', '+240 cal, +19g fat']
    ];
    tbl($('double-table'), ['Upgrade', 'What it costs'], doubleRows);
  }

  function totalsOf(ids) {
    var t = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    ids.forEach(function (id) {
      var v = D.adult.ingredients[id].v;
      for (var k = 0; k < 10; k++) t[k] += v[k];
    });
    return t;
  }

  /* ---------- misc ---------- */

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.textContent = ''; }, 2600);
  }

  function copyText(text, msg) {
    var done = function () { toast(msg); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed — select the text manually.'); }
      document.body.removeChild(ta);
    }
  }

  /* ---------- wire up ---------- */

  function init() {
    renderFormatTabs();

    if (!readHash()) {
      state.fid = 'bowl';
      resetSelection();
    }

    var ingCount = Object.keys(D.adult.ingredients).length + Object.keys(D.kids.ingredients).length;
    $('stat-formats').textContent = ALL_FORMATS.length;
    $('stat-ing').textContent = ingCount;
    $('stat-drinks').textContent = D.drinks.length;
    $('m-date').textContent = D.fetched;

    $('btn-reset').addEventListener('click', function () {
      resetSelection(); renderGroups(); renderResults(); writeHash();
    });

    $('btn-compare').addEventListener('click', function () {
      if (compare.length >= 4) { toast('Compare holds four builds — remove one first.'); return; }
      compare.push({ label: formatOf(state.fid).name + ' #' + (compare.length + 1), t: totals() });
      renderCompare();
      toast('Added to the comparison.');
    });

    $('btn-clearcmp').addEventListener('click', function () { compare = []; renderCompare(); });

    $('btn-copy').addEventListener('click', function () {
      var t = totals();
      var txt = formatOf(state.fid).name + ' (' + buildSummaryLine() + ') — ' + fmt(t[F.cal]) + ' cal, ' +
        round(t[F.protein], 1) + 'g protein, ' + round(t[F.carb], 1) + 'g carbs, ' +
        round(t[F.fat], 1) + 'g fat, ' + fmt(t[F.sodium]) + 'mg sodium';
      copyText(txt, 'Copied — paste it into your tracker.');
    });

    $('btn-link').addEventListener('click', function () {
      writeHash();
      copyText(location.href, 'Link copied. It rebuilds this exact order.');
    });

    ['sd-size', 'sd-search'].forEach(function (id) {
      $(id).addEventListener(id === 'sd-search' ? 'input' : 'change', renderSidesDrinks);
    });

    Array.prototype.forEach.call(document.querySelectorAll('#sd-table th.sortable'), function (th) {
      th.addEventListener('click', function () {
        var k = th.dataset.sort;
        if (sdSort.key === k) sdSort.dir *= -1;
        else { sdSort.key = k; sdSort.dir = (k === 'protein') ? -1 : 1; }
        renderSidesDrinks();
      });
    });

    renderAll();
    renderSidesDrinks();
    buildGuides();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
