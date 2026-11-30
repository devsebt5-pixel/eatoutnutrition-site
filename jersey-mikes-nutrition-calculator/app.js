/* EatOutNutrition — Jersey Mike's calculator
   Data: window.JM_DATA  (see data.js)
   prod[pid] = { n:name, c:category, s:[ [sizeId, sizeName, [ [ingId, inc, poolIdx], ... ]], ... ] }
   inc: 0 = default (on the standard build), 1 = add-on, 2 = swap (alternative bread)
   pool[poolIdx] = [cal, fat, satfat, transfat, chol, sodium, carb, fiber, sugar, protein]
*/
(function () {
  'use strict';

  var D = window.JM_DATA;
  if (!D) return;

  var F = { cal: 0, fat: 1, satfat: 2, transfat: 3, chol: 4, sodium: 5, carb: 6, fiber: 7, sugar: 8, protein: 9 };
  var DV = { fat: 78, satfat: 20, chol: 300, sodium: 2300, carb: 275, fiber: 28, protein: 50 };
  var MW = D.mikesWay.reduce(function (m, n) { m[n] = 1; return m; }, {});
  var TYPE_ORDER = ['B', 'M', 'C', 'T', 'F', 'X'];

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  var round = function (n, p) { var f = Math.pow(10, p || 0); return Math.round(n * f) / f; };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  function ingName(id) { var i = D.ing[String(id)]; return i ? i.n : ('#' + id); }
  function ingType(id) { var i = D.ing[String(id)]; return i ? i.t : 'X'; }
  function ingAllergens(id) { var i = D.ing[String(id)]; return (i && i.a) || []; }

  /* ---------- product index ---------- */

  var PRODUCTS = Object.keys(D.prod).map(function (pid) {
    var p = D.prod[pid];
    return { pid: pid, name: p.n, cat: p.c, sizes: p.s };
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'en', { numeric: true }); });

  var CATS = [];
  PRODUCTS.forEach(function (p) { if (CATS.indexOf(p.cat) < 0) CATS.push(p.cat); });
  CATS.sort();

  var ALL_SIZES = [];
  PRODUCTS.forEach(function (p) {
    p.sizes.forEach(function (s) {
      if (!ALL_SIZES.some(function (x) { return x.id === s[0]; })) ALL_SIZES.push({ id: s[0], name: s[1] });
    });
  });
  var SIZE_RANK = ['Mini', 'Regular', 'Giant', 'Wrap', 'Bowl'];
  ALL_SIZES.sort(function (a, b) {
    var ai = SIZE_RANK.indexOf(a.name), bi = SIZE_RANK.indexOf(b.name);
    if (ai < 0) ai = 99; if (bi < 0) bi = 99;
    return ai - bi || a.name.localeCompare(b.name);
  });

  /* accepts either a raw D.prod entry (.s) or a PRODUCTS wrapper (.sizes) */
  function sizesOf(p) { return (p && (p.sizes || p.s)) || []; }
  function sizeOf(p, sizeId) {
    var ss = sizesOf(p);
    for (var i = 0; i < ss.length; i++) if (ss[i][0] === sizeId) return ss[i];
    return null;
  }
  function defaultSize(p) {
    return sizeOf(p, 2) || sizesOf(p)[0];
  }

  /* sum a list of [ingId, inc, poolIdx] rows filtered by a predicate */
  function sum(rows, keep) {
    var t = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < rows.length; i++) {
      if (!keep(rows[i])) continue;
      var v = D.pool[rows[i][2]];
      for (var k = 0; k < 10; k++) t[k] += v[k];
    }
    return t;
  }
  function standardTotals(p, sizeId) {
    var s = sizeOf(p, sizeId);
    if (!s) return null;
    return sum(s[2], function (r) { return r[1] === 0; });
  }

  /* ---------- builder state ---------- */

  var state = { pid: null, sizeId: null, on: {} };
  var compare = [];

  function currentRows() {
    var p = D.prod[state.pid];
    var s = p && sizeOf(p, state.sizeId);
    return s ? s[2] : [];
  }

  function resetSelection() {
    state.on = {};
    currentRows().forEach(function (r) { if (r[1] === 0) state.on[r[0]] = true; });
  }

  function selectProduct(pid, sizeId, keep) {
    state.pid = pid;
    var p = D.prod[pid];
    var s = sizeId != null ? sizeOf(p, sizeId) : null;
    state.sizeId = s ? s[0] : defaultSize(p)[0];
    if (!keep) resetSelection();
    renderAll();
  }

  function totals() {
    return sum(currentRows(), function (r) { return !!state.on[r[0]]; });
  }

  /* ---------- rendering: pickers ---------- */

  function fillSelect(sel, items, value) {
    sel.innerHTML = '';
    items.forEach(function (it) {
      var o = el('option', null, it.label);
      o.value = it.value;
      sel.appendChild(o);
    });
    if (value != null) sel.value = String(value);
  }

  function renderCats() {
    fillSelect($('f-cat'), [{ value: '', label: 'All sections' }].concat(
      CATS.map(function (c) { return { value: c, label: c }; })
    ), '');
  }

  function renderItemList() {
    var q = $('f-search').value.trim().toLowerCase();
    var cat = $('f-cat').value;
    var box = $('f-list');
    box.innerHTML = '';
    var list = PRODUCTS.filter(function (p) {
      if (cat && p.cat !== cat) return false;
      if (q && p.name.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (!list.length) {
      box.appendChild(el('p', 'empty', 'No items match that search.'));
      return;
    }
    list.forEach(function (p) {
      var b = el('button', null, p.name);
      b.type = 'button';
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', p.pid === state.pid ? 'true' : 'false');
      b.addEventListener('click', function () { selectProduct(p.pid, state.sizeId, false); });
      box.appendChild(b);
    });
  }

  function renderSizes() {
    var p = D.prod[state.pid];
    fillSelect($('f-size'), sizesOf(p).map(function (s) {
      return { value: s[0], label: s[1] };
    }), state.sizeId);
  }

  function renderGroups() {
    var box = $('groups');
    box.innerHTML = '';
    var rows = currentRows();
    var byType = {};
    rows.forEach(function (r) {
      var t = ingType(r[0]);
      (byType[t] = byType[t] || []).push(r);
    });

    TYPE_ORDER.forEach(function (t) {
      var rs = byType[t];
      if (!rs || !rs.length) return;
      var g = el('div', 'group');
      g.appendChild(el('h4', null, D.types[t] || t));
      var opts = el('div', 'opts');
      var isBread = t === 'B';

      rs.sort(function (a, b) { return D.pool[b[2]][0] - D.pool[a[2]][0]; });

      rs.forEach(function (r) {
        var id = r[0], cal = D.pool[r[2]][0];
        var lab = el('label', 'opt');
        var inp = document.createElement('input');
        inp.type = isBread ? 'radio' : 'checkbox';
        if (isBread) inp.name = 'bread';
        inp.checked = !!state.on[id];
        inp.id = 'ing-' + id;
        inp.addEventListener('change', function () {
          if (isBread) {
            rs.forEach(function (o) { delete state.on[o[0]]; });
            if (inp.checked) state.on[id] = true;
          } else {
            if (inp.checked) state.on[id] = true; else delete state.on[id];
          }
          renderResults();
          syncQuickButtons();
          writeHash();
        });
        lab.appendChild(inp);
        lab.appendChild(document.createTextNode(ingName(id)));
        lab.appendChild(el('span', 'kcal', (cal >= 1 ? '+' + Math.round(cal) : '+0')));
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

  function renderResults() {
    var p = D.prod[state.pid];
    var s = sizeOf(p, state.sizeId);
    var t = totals();

    $('r-name').textContent = p.n;
    $('r-sub').textContent = s[1] + ' · ' + p.c;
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
        : 'Sodium is ' + fmt(na) + 'mg, ' + naPct + '% of the daily value. Dropping a size or skipping cured meat is the quickest fix.';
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

    var alg = {};
    currentRows().forEach(function (r) {
      if (!state.on[r[0]]) return;
      ingAllergens(r[0]).forEach(function (a) { alg[a] = 1; });
    });
    var names = Object.keys(alg).map(function (a) { return a.replace('_', ' '); }).sort();
    $('r-allergens').textContent = names.length
      ? 'Contains: ' + names.join(', ') + '.'
      : 'No major allergens flagged for this build.';
  }

  function syncQuickButtons() {
    var rows = currentRows();
    var mwRows = rows.filter(function (r) { return MW[ingName(r[0])]; });
    var allMw = mwRows.length > 0 && mwRows.every(function (r) { return !!state.on[r[0]]; });
    $('btn-mw').setAttribute('aria-pressed', allMw ? 'true' : 'false');
    $('btn-mw').disabled = mwRows.length === 0;

    var breadRows = rows.filter(function (r) { return ingType(r[0]) === 'B'; });
    var noBread = breadRows.length > 0 && breadRows.every(function (r) { return !state.on[r[0]]; });
    $('btn-nobread').setAttribute('aria-pressed', noBread ? 'true' : 'false');
    $('btn-nobread').disabled = breadRows.length === 0;
  }

  function renderAll() {
    renderSizes();
    renderItemList();
    renderGroups();
    renderResults();
    syncQuickButtons();
    writeHash();
  }

  /* ---------- URL state ---------- */

  var hashLock = false;
  function writeHash() {
    if (hashLock) return;
    var ids = Object.keys(state.on).filter(function (k) { return state.on[k]; }).sort(function (a, b) { return a - b; });
    var h = '#b=' + state.pid + '.' + state.sizeId + '.' + ids.join('-');
    history.replaceState(null, '', h);
  }
  function readHash() {
    var m = /(?:^|#|&)b=([^&]+)/.exec(location.hash);
    if (!m) return false;
    var parts = decodeURIComponent(m[1]).split('.');
    var pid = parts[0], sizeId = parseInt(parts[1], 10);
    if (!D.prod[pid]) return false;
    var s = sizeOf(D.prod[pid], sizeId);
    state.pid = pid;
    state.sizeId = s ? sizeId : defaultSize(D.prod[pid])[0];
    state.on = {};
    (parts[2] || '').split('-').forEach(function (id) { if (id) state.on[parseInt(id, 10)] = true; });
    if (!Object.keys(state.on).length) resetSelection();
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

  /* ---------- menu table ---------- */

  var menuSort = { key: 'cal', dir: 1 };
  var diet = {};

  function menuRows() {
    var sizeId = parseInt($('m-size').value, 10);
    var q = $('m-search').value.trim().toLowerCase();
    var ex = $('m-allergen').value;
    var out = [];
    PRODUCTS.forEach(function (p) {
      var s = sizeOf(D.prod[p.pid], sizeId);
      if (!s) return;
      if (q && p.name.toLowerCase().indexOf(q) < 0) return;
      if (ex) {
        var hit = s[2].some(function (r) { return r[1] === 0 && ingAllergens(r[0]).indexOf(ex) >= 0; });
        if (hit) return;
      }
      var t = sum(s[2], function (r) { return r[1] === 0; });
      if (!t[F.cal]) return;
      var row = {
        name: p.name, cat: p.cat,
        cal: t[F.cal], protein: t[F.protein], carb: t[F.carb],
        fat: t[F.fat], sodium: t[F.sodium],
        ppc: t[F.cal] ? t[F.protein] / t[F.cal] * 100 : 0,
        pid: p.pid, sizeId: sizeId
      };
      if (diet.lowcal && row.cal >= 600) return;
      if (diet.protein && row.protein < 30) return;
      if (diet.lowcarb && row.carb >= 25) return;
      if (diet.lowsodium && row.sodium >= 1200) return;
      out.push(row);
    });
    out.sort(function (a, b) {
      var k = menuSort.key;
      if (k === 'name') return a.name.localeCompare(b.name, 'en', { numeric: true }) * menuSort.dir;
      return (a[k] - b[k]) * menuSort.dir;
    });
    return out;
  }

  function renderMenu() {
    var rows = menuRows();
    var tb = $('menu-body');
    tb.innerHTML = '';
    rows.forEach(function (r) {
      var tr = el('tr');
      var td0 = el('td');
      var a = el('button', 'linkish', r.name);
      a.type = 'button';
      a.style.textDecoration = 'none';
      a.style.color = 'inherit';
      a.style.fontWeight = '500';
      a.title = 'Open in the calculator';
      a.addEventListener('click', function () {
        selectProduct(r.pid, r.sizeId, false);
        document.getElementById('builder').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      td0.appendChild(a);
      td0.appendChild(el('span', 'cat', r.cat));
      tr.appendChild(td0);
      tr.appendChild(el('td', 'num', fmt(r.cal)));
      tr.appendChild(el('td', 'num', round(r.protein, 0) + 'g'));
      tr.appendChild(el('td', 'num', round(r.carb, 0) + 'g'));
      tr.appendChild(el('td', 'num', round(r.fat, 0) + 'g'));
      var na = el('td', 'num' + (r.sodium > DV.sodium ? ' hi' : ''), fmt(r.sodium) + 'mg');
      tr.appendChild(na);
      tr.appendChild(el('td', 'num', round(r.ppc, 1)));
      tb.appendChild(tr);
    });
    $('menu-count').textContent = rows.length + ' item' + (rows.length === 1 ? '' : 's') +
      ' shown, as normally served. Click any name to load it into the calculator.';

    Array.prototype.forEach.call(document.querySelectorAll('#menu-table th.sortable'), function (th) {
      if (th.dataset.sort === menuSort.key) th.setAttribute('aria-sort', menuSort.dir === 1 ? 'ascending' : 'descending');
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
      r.forEach(function (c, i) {
        var td = el('td', (typeof c === 'object' && c.em) ? 'em' : null, typeof c === 'object' ? c.v : c);
        t.appendChild(td);
      });
      tb.appendChild(t);
    });
    node.appendChild(tb);
  }

  function findProduct(name) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].name === name) return PRODUCTS[i];
    return null;
  }

  function buildGuides() {
    var italian = findProduct('#13 The Original Italian') || PRODUCTS[0];
    var reg = sizeOf(D.prod[italian.pid], 2);

    /* Mike's Way components */
    if (reg) {
      var mwRows = reg[2].filter(function (r) { return r[1] === 0 && MW[ingName(r[0])]; })
        .sort(function (a, b) { return D.pool[b[2]][0] - D.pool[a[2]][0]; })
        .map(function (r) {
          var v = D.pool[r[2]];
          return [ingName(r[0]), round(v[0], 1), round(v[1], 1) + 'g', round(v[5], 0) + 'mg'];
        });
      var mwTot = sum(reg[2], function (r) { return r[1] === 0 && MW[ingName(r[0])]; });
      mwRows.push([{ v: 'Total', em: true }, { v: round(mwTot[0], 0), em: true },
        { v: round(mwTot[1], 1) + 'g', em: true }, { v: round(mwTot[5], 0) + 'mg', em: true }]);
      tbl($('mw-table'), ['Component', 'Cal', 'Fat', 'Sodium'], mwRows);
    }

    /* sub in a tub */
    var tubRows = [];
    ['#13 The Original Italian', '#7 Turkey and Provolone', '#8 Club Sub', '#17 Mike’s Famous Philly'].forEach(function (n) {
      var p = findProduct(n) || PRODUCTS.filter(function (x) { return x.name.indexOf(n.slice(0, 10)) === 0; })[0];
      if (!p) return;
      var r = standardTotals(D.prod[p.pid], 2);
      var bowlSize = D.prod[p.pid].s.filter(function (s) { return s[1] === 'Bowl'; })[0];
      if (!r || !bowlSize) return;
      var b = sum(bowlSize[2], function (x) { return x[1] === 0; });
      tubRows.push([p.name, fmt(r[F.cal]), fmt(b[F.cal]),
        { v: '−' + fmt(r[F.cal] - b[F.cal]), em: true },
        round(r[F.carb], 0) + 'g → ' + round(b[F.carb], 0) + 'g']);
    });
    if (tubRows.length) tbl($('tub-table'), ['Sub', 'Regular', 'As a bowl', 'Saved', 'Carbs'], tubRows);

    /* breads */
    if (reg) {
      var breads = reg[2].filter(function (r) { return ingType(r[0]) === 'B'; })
        .sort(function (a, b) { return D.pool[a[2]][0] - D.pool[b[2]][0]; })
        .map(function (r) {
          var v = D.pool[r[2]];
          return [ingName(r[0]) + (r[1] === 0 ? ' (standard)' : ''), round(v[0], 0),
            round(v[6], 0) + 'g', round(v[7], 1) + 'g', round(v[5], 0) + 'mg'];
        });
      tbl($('bread-table'), ['Bread', 'Cal', 'Carbs', 'Fiber', 'Sodium'], breads);
    }

    /* sodium bars — highest-sodium regular subs */
    var subs = PRODUCTS.filter(function (p) { return p.cat === 'Cold Subs' || p.cat === 'Hot Subs'; })
      .map(function (p) {
        var t = standardTotals(D.prod[p.pid], 2);
        return t ? { name: p.name, na: t[F.sodium], cal: t[F.cal], pro: t[F.protein] } : null;
      }).filter(Boolean);

    var top = subs.slice().sort(function (a, b) { return b.na - a.na; }).slice(0, 6);
    var max = Math.max.apply(null, top.map(function (x) { return x.na; }));
    var bars = $('sodium-chart');
    bars.innerHTML = '';
    top.forEach(function (x) {
      var row = el('div', 'bar-row');
      var left = el('div');
      left.appendChild(el('p', 'bar-name', x.name));
      var track = el('div', 'bar-track');
      var fill = el('div', 'bar-fill' + (x.na > DV.sodium ? ' over' : ''));
      fill.style.width = (x.na / max * 100).toFixed(1) + '%';
      track.appendChild(fill);
      left.appendChild(track);
      row.appendChild(left);
      row.appendChild(el('div', 'bar-val', fmt(x.na) + 'mg'));
      bars.appendChild(row);
    });
    var dv = el('p', 'bar-dv', 'Daily value: 2,300mg · regular size, as served');
    bars.appendChild(dv);

    /* protein per calorie */
    var ppc = subs.slice().sort(function (a, b) { return (b.pro / b.cal) - (a.pro / a.cal); }).slice(0, 8)
      .map(function (x) {
        return [x.name, { v: round(x.pro / x.cal * 100, 1), em: true }, fmt(x.cal), round(x.pro, 0) + 'g'];
      });
    tbl($('ppc-table'), ['Sub (regular)', 'Pro/100cal', 'Cal', 'Protein'], ppc);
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
    renderCats();

    fillSelect($('m-size'), ALL_SIZES.map(function (s) { return { value: s.id, label: s.name }; }), 2);

    if (!readHash()) {
      var start = findProduct('#13 The Original Italian') || PRODUCTS[0];
      state.pid = start.pid;
      state.sizeId = defaultSize(D.prod[start.pid])[0];
      resetSelection();
    }

    $('stat-items').textContent = PRODUCTS.length;
    $('stat-sizes').textContent = ALL_SIZES.length;
    $('stat-ing').textContent = Object.keys(D.ing).length;
    $('m-date').textContent = D.fetched;

    $('f-cat').addEventListener('change', renderItemList);
    $('f-search').addEventListener('input', renderItemList);
    $('f-size').addEventListener('change', function () {
      selectProduct(state.pid, parseInt($('f-size').value, 10), false);
    });

    $('btn-reset').addEventListener('click', function () {
      resetSelection(); renderGroups(); renderResults(); syncQuickButtons(); writeHash();
    });

    $('btn-mw').addEventListener('click', function () {
      var on = this.getAttribute('aria-pressed') !== 'true';
      currentRows().forEach(function (r) {
        if (MW[ingName(r[0])]) { if (on) state.on[r[0]] = true; else delete state.on[r[0]]; }
      });
      renderGroups(); renderResults(); syncQuickButtons(); writeHash();
    });

    $('btn-nobread').addEventListener('click', function () {
      var off = this.getAttribute('aria-pressed') !== 'true';
      var rows = currentRows().filter(function (r) { return ingType(r[0]) === 'B'; });
      if (off) {
        rows.forEach(function (r) { delete state.on[r[0]]; });
      } else {
        rows.forEach(function (r) { delete state.on[r[0]]; });
        var std = rows.filter(function (r) { return r[1] === 0; })[0] || rows[0];
        if (std) state.on[std[0]] = true;
      }
      renderGroups(); renderResults(); syncQuickButtons(); writeHash();
    });

    $('btn-compare').addEventListener('click', function () {
      var p = D.prod[state.pid], s = sizeOf(p, state.sizeId);
      if (compare.length >= 4) { toast('Compare holds four builds — remove one first.'); return; }
      compare.push({ label: p.n + ' (' + s[1] + ')', t: totals() });
      renderCompare();
      toast('Added to the comparison.');
    });

    $('btn-clearcmp').addEventListener('click', function () { compare = []; renderCompare(); });

    $('btn-copy').addEventListener('click', function () {
      var p = D.prod[state.pid], s = sizeOf(p, state.sizeId), t = totals();
      var txt = p.n + ' (' + s[1] + ') — ' + fmt(t[F.cal]) + ' cal, ' +
        round(t[F.protein], 1) + 'g protein, ' + round(t[F.carb], 1) + 'g carbs, ' +
        round(t[F.fat], 1) + 'g fat, ' + fmt(t[F.sodium]) + 'mg sodium';
      copyText(txt, 'Copied — paste it into your tracker.');
    });

    $('btn-link').addEventListener('click', function () {
      writeHash();
      copyText(location.href, 'Link copied. It rebuilds this exact order.');
    });

    ['m-size', 'm-search', 'm-allergen'].forEach(function (id) {
      $(id).addEventListener(id === 'm-search' ? 'input' : 'change', renderMenu);
    });

    Array.prototype.forEach.call(document.querySelectorAll('#diet-chips .chip-btn'), function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.diet;
        diet[k] = !diet[k];
        b.setAttribute('aria-pressed', diet[k] ? 'true' : 'false');
        renderMenu();
      });
    });

    Array.prototype.forEach.call(document.querySelectorAll('#menu-table th.sortable'), function (th) {
      th.addEventListener('click', function () {
        var k = th.dataset.sort;
        if (menuSort.key === k) menuSort.dir *= -1;
        else {
          menuSort.key = k;
          /* "more is better" columns open descending; the rest ascending */
          menuSort.dir = (k === 'protein' || k === 'ppc') ? -1 : 1;
        }
        renderMenu();
      });
    });

    renderAll();
    renderMenu();
    buildGuides();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
