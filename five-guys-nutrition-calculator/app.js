/* EatOutNutrition — Five Guys calculator
   Data: Five Guys' official U.S. Nutrition & Allergen Guide.
   Each item vector: [cal, fat, satfat, transfat, chol, sodium, carb, fiber, sugar, protein]
*/
(function () {
  'use strict';

  var F = { cal: 0, fat: 1, satfat: 2, transfat: 3, chol: 4, sodium: 5, carb: 6, fiber: 7, sugar: 8, protein: 9 };
  var DV = { fat: 78, satfat: 20, chol: 300, sodium: 2300, carb: 275, fiber: 28, protein: 50 };

  var PATTY  = [302, 17, 8,   1, 60,  50,  0,  0, 0, 16];
  var BUN    = [120, 3,  1,   0, 2,   170, 20, 1, 4, 3];
  var DOGBUN = [220, 7,  2,   0, 4,   290, 33, 1, 6, 6];
  var HOTDOG = [260, 25, 9,   1, 60,  750, 1,  0, 0, 11];
  var CHEESE = [70,  6,  3.5, 0, 20,  300, 1,  0, 0, 4];
  var BACON  = [73,  5,  2,   0, 11,  213, 0,  0, 0, 6];
  var EGG    = [160, 11, 3.5, 0, 400, 130, 1,  0, 0, 13];

  var TOPPINGS = [
    ['lettuce',       'Lettuce',          [3,  0, 0, 0, 0, 1,   1, 0, 0, 0]],
    ['tomatoes',      'Tomatoes',         [6,  0, 0, 0, 0, 50,  1, 0, 1, 0]],
    ['grilledOnions', 'Grilled onions',   [3,  0, 0, 0, 0, 3,   1, 0, 1, 0]],
    ['onions',        'Onions',           [3,  0, 0, 0, 0, 0,   1, 0, 0, 0]],
    ['mushrooms',     'Grilled mushrooms',[8,  0, 0, 0, 0, 3,   2, 0, 1, 0]],
    ['peppers',       'Green peppers',    [11, 0, 0, 0, 0, 1,   2, 0, 1, 0]],
    ['jalapenos',     'Jalapeño peppers', [27, 0, 0, 0, 0, 105, 7, 0, 1, 0]],
    ['pickles',       'Pickles',          [0,  0, 0, 0, 0, 200, 0, 0, 0, 0]],
    ['relish',        'Relish',           [30, 0, 0, 0, 0, 160, 5, 0, 4, 0]]
  ];

  var SAUCES = [
    ['mayo',        'Mayonnaise',     [111, 11, 1.5, 0, 10, 70,  0, 0, 0, 0]],
    ['ketchup',     'Ketchup',        [16,  0,  0,   0, 0,  85,  4, 0, 3, 0]],
    ['mustard',     'Mustard',        [0,   0,  0,   0, 0,  55,  0, 0, 0, 0]],
    ['hotSauce',    'Hot sauce',      [0,   0,  0,   0, 0,  2,   0, 0, 0, 0]],
    ['fgSauce',     'Five Guys sauce',[169, 15, 2.8, 0, 10, 300, 4, 0, 3, 0]],
    ['cheeseSauce', 'Cheese sauce',   [92,  6,  3,   0, 10, 622, 7, 0, 2, 4]]
  ];

  var FRIES = {
    none:          [0,    0,  0,  0, 0, 0,    0,   0,  0, 0],
    little_reg:    [526,  23, 4,  0, 0, 531,  72,  8,  2, 8],
    regular_reg:   [953,  41, 7,  0, 0, 962,  131, 15, 4, 15],
    large_reg:     [1314, 57, 10, 0, 0, 1327, 181, 21, 6, 20],
    little_cajun:  [540,  28, 4,  0, 0, 862,  75,  8,  2, 8],
    regular_cajun: [967,  41, 7,  0, 0, 1293, 134, 15, 4, 15],
    large_cajun:   [1328, 57, 10, 0, 0, 1658, 184, 21, 6, 20]
  };
  var FRIES_LABEL = {
    none: 'No fries', little: 'Little', regular: 'Regular', large: 'Large'
  };

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt != null) n.textContent = txt;
    return n;
  };
  var round = function (n, p) { var f = Math.pow(10, p || 0); return Math.round(n * f) / f; };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  var state = {
    mode: 'burger',
    patties: 2,
    dogs: 1,
    cheese: 0,
    bacon: false,
    egg: false,
    toppings: new Set(),
    sauces: new Set(),
    friesSize: 'none',
    friesStyle: 'reg'
  };

  /* ---------- ingredient checklist groups (toppings / sauces) ---------- */

  function buildOptGroup(container, list) {
    container.innerHTML = '';
    list.forEach(function (row) {
      var key = row[0], label = row[1], vec = row[2];
      var lab = el('label', 'opt');
      var inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.dataset.key = key;
      lab.appendChild(inp);
      lab.appendChild(document.createTextNode(label));
      lab.appendChild(el('span', 'kcal', (vec[F.cal] >= 1 ? '+' + Math.round(vec[F.cal]) : '+0') + ' cal'));
      container.appendChild(lab);
    });
  }

  function wireOptGroup(container, stateSet) {
    container.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var k = inp.dataset.key;
        if (inp.checked) stateSet.add(k); else stateSet.delete(k);
        render();
      });
    });
  }

  /* ---------- steppers ---------- */

  function wireStepper(minusId, plusId, countId, get, set, max, unitSingular, unitPlural) {
    function paint() {
      var v = get();
      $(countId).textContent = v + ' ' + (v === 1 ? unitSingular : unitPlural);
      $(minusId).disabled = v <= 0;
      $(plusId).disabled = v >= max;
      var row = $(countId).closest('.opt.stepper');
      if (row) row.classList.toggle('is-checked', v > 0);
    }
    $(minusId).addEventListener('click', function () { set(Math.max(0, get() - 1)); paint(); render(); });
    $(plusId).addEventListener('click', function () { set(Math.min(max, get() + 1)); paint(); render(); });
    paint();
  }

  /* ---------- mode + fries + bun + extras wiring ---------- */

  function setMode(m) {
    state.mode = m;
    $('mode-burger').setAttribute('aria-pressed', m === 'burger' ? 'true' : 'false');
    $('mode-dog').setAttribute('aria-pressed', m === 'dog' ? 'true' : 'false');
    $('group-patties').hidden = m !== 'burger';
    $('group-dogs').hidden = m !== 'dog';
    render();
  }

  function friesKey() {
    if (state.friesSize === 'none') return 'none';
    return state.friesSize + '_' + (state.friesStyle === 'cajun' ? 'cajun' : 'reg');
  }

  /* ---------- totals ---------- */

  function add(totals, vec, qty) {
    qty = qty || 1;
    Object.keys(F).forEach(function (k) { totals[k] += (vec[F[k]] || 0) * qty; });
  }

  function sumAll() {
    var t = { cal: 0, fat: 0, satfat: 0, transfat: 0, chol: 0, sodium: 0, carb: 0, fiber: 0, sugar: 0, protein: 0 };
    var bunOn = document.querySelector('input[name="bun"]:checked').value === '1';

    if (state.mode === 'burger') {
      add(t, PATTY, state.patties);
      if (bunOn) add(t, BUN, 1);
    } else {
      add(t, HOTDOG, state.dogs);
      if (bunOn) add(t, DOGBUN, state.dogs);
    }
    add(t, CHEESE, state.cheese);
    if (state.bacon) add(t, BACON, 1);
    if (state.egg) add(t, EGG, 1);
    TOPPINGS.forEach(function (row) { if (state.toppings.has(row[0])) add(t, row[2]); });
    SAUCES.forEach(function (row) { if (state.sauces.has(row[0])) add(t, row[2]); });
    add(t, FRIES[friesKey()]);

    return t;
  }

  /* ---------- rendering: donut + legend + nutrition table ---------- */

  function setArc(node, frac, offsetFrac) {
    var C = 2 * Math.PI * 46;
    node.setAttribute('stroke-dasharray', (C * frac).toFixed(2) + ' ' + (C * (1 - frac)).toFixed(2));
    node.setAttribute('stroke-dashoffset', (-C * offsetFrac).toFixed(2));
  }

  function buildSummary(t) {
    var parts = [];
    if (state.mode === 'burger') {
      parts.push(state.patties + (state.patties === 1 ? ' patty' : ' patties'));
    } else {
      parts.push(state.dogs + (state.dogs === 1 ? ' hot dog' : ' hot dogs'));
    }
    if (state.cheese) parts.push(state.cheese + ' cheese');
    if (state.bacon) parts.push('bacon');
    if (state.egg) parts.push('egg');
    var desc = parts.join(', ');
    var fries = FRIES[friesKey()];
    if (fries[F.cal] > 0) {
      desc += ' + ' + FRIES_LABEL[state.friesSize].toLowerCase() + ' fries';
    }
    return desc;
  }

  function render() {
    var t = sumAll();

    $('r-sub').textContent = buildSummary(t);
    $('r-cal').textContent = fmt(t.cal);

    var pc = t.protein * 4, cc = t.carb * 4, fc = t.fat * 9;
    var tot = pc + cc + fc || 1;
    var fp = pc / tot, fc2 = cc / tot, ff = fc / tot;
    setArc($('arc-p'), fp, 0);
    setArc($('arc-c'), fc2, fp);
    setArc($('arc-f'), ff, fp + fc2);

    $('r-protein').textContent = round(t.protein, 1) + 'g';
    $('r-carb').textContent = round(t.carb, 1) + 'g';
    $('r-fat').textContent = round(t.fat, 1) + 'g';
    $('r-protein-pc').textContent = Math.round(fp * 100) + '%';
    $('r-carb-pc').textContent = Math.round(fc2 * 100) + '%';
    $('r-fat-pc').textContent = Math.round(ff * 100) + '%';

    var naPct = Math.round(t.sodium / DV.sodium * 100);
    var flag = $('sodium-flag');
    if (naPct >= 50) {
      flag.hidden = false;
      flag.className = 'flag' + (naPct >= 100 ? ' is-crit' : '');
      flag.textContent = naPct >= 100
        ? 'This build has ' + fmt(t.sodium) + 'mg of sodium — ' + naPct + '% of the 2,300mg daily value, in one order.'
        : 'Sodium is ' + fmt(t.sodium) + 'mg, ' + naPct + '% of the daily value — fries and cured toppings are the usual reason.';
    } else {
      flag.hidden = true;
    }

    var rows = [
      ['Calories', fmt(t.cal), '', true],
      ['Total fat', round(t.fat, 1) + 'g', Math.round(t.fat / DV.fat * 100) + '%'],
      ['Saturated fat', round(t.satfat, 1) + 'g', Math.round(t.satfat / DV.satfat * 100) + '%'],
      ['Trans fat', round(t.transfat, 1) + 'g', ''],
      ['Cholesterol', Math.round(t.chol) + 'mg', Math.round(t.chol / DV.chol * 100) + '%'],
      ['Sodium', fmt(t.sodium) + 'mg', naPct + '%'],
      ['Total carbohydrate', round(t.carb, 1) + 'g', Math.round(t.carb / DV.carb * 100) + '%'],
      ['Dietary fiber', round(t.fiber, 1) + 'g', Math.round(t.fiber / DV.fiber * 100) + '%'],
      ['Sugars', round(t.sugar, 1) + 'g', ''],
      ['Protein', round(t.protein, 1) + 'g', Math.round(t.protein / DV.protein * 100) + '%', true],
      ['Net carbs', round(Math.max(0, t.carb - t.fiber), 1) + 'g', '']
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
  }

  /* ---------- presets ---------- */

  function clearGroup(container, stateSet) {
    stateSet.clear();
    container.querySelectorAll('input').forEach(function (i) { i.checked = false; });
  }
  function checkKeys(container, stateSet, keys) {
    keys.forEach(function (k) { stateSet.add(k); });
    container.querySelectorAll('input').forEach(function (i) {
      if (keys.indexOf(i.dataset.key) > -1) i.checked = true;
    });
  }

  function applyPreset(name) {
    clearGroup($('toppings-grid'), state.toppings);
    clearGroup($('sauces-grid'), state.sauces);
    state.friesSize = 'none';
    document.querySelector('input[name="fries-size"][value="none"]').checked = true;

    if (name === 'protein') {
      setMode('burger'); state.patties = 2; state.cheese = 2; state.bacon = true; state.egg = true;
      document.querySelector('input[name="bun"][value="1"]').checked = true;
    } else if (name === 'lowcal') {
      setMode('burger'); state.patties = 1; state.cheese = 0; state.bacon = false; state.egg = false;
      document.querySelector('input[name="bun"][value="0"]').checked = true;
      checkKeys($('toppings-grid'), state.toppings, ['lettuce', 'tomatoes', 'grilledOnions']);
    } else if (name === 'lowsodium') {
      setMode('burger'); state.patties = 1; state.cheese = 0; state.bacon = false; state.egg = false;
      document.querySelector('input[name="bun"][value="1"]').checked = true;
      checkKeys($('toppings-grid'), state.toppings, ['lettuce', 'tomatoes', 'onions']);
    } else if (name === 'reset') {
      setMode('burger'); state.patties = 2; state.cheese = 0; state.bacon = false; state.egg = false;
      document.querySelector('input[name="bun"][value="1"]').checked = true;
    }

    $('opt-bacon').checked = state.bacon;
    $('opt-egg').checked = state.egg;
    paintPatties(); paintDogs(); paintCheese();
    render();
  }

  /* ---------- init ---------- */

  var paintPatties, paintDogs, paintCheese;

  function init() {
    buildOptGroup($('toppings-grid'), TOPPINGS);
    wireOptGroup($('toppings-grid'), state.toppings);
    buildOptGroup($('sauces-grid'), SAUCES);
    wireOptGroup($('sauces-grid'), state.sauces);

    $('mode-burger').addEventListener('click', function () { setMode('burger'); });
    $('mode-dog').addEventListener('click', function () { setMode('dog'); });

    document.querySelectorAll('input[name="bun"]').forEach(function (i) {
      i.addEventListener('change', render);
    });
    document.querySelectorAll('input[name="fries-size"]').forEach(function (i) {
      i.addEventListener('change', function () { state.friesSize = i.value; render(); });
    });
    document.querySelectorAll('input[name="fries-style"]').forEach(function (i) {
      i.addEventListener('change', function () { state.friesStyle = i.value; render(); });
    });

    $('opt-bacon').addEventListener('change', function () { state.bacon = $('opt-bacon').checked; render(); });
    $('opt-egg').addEventListener('change', function () { state.egg = $('opt-egg').checked; render(); });

    wireStepper('patty-minus', 'patty-plus', 'patty-count',
      function () { return state.patties; }, function (v) { state.patties = v; }, 4, 'patty', 'patties');
    wireStepper('dog-minus', 'dog-plus', 'dog-count',
      function () { return state.dogs; }, function (v) { state.dogs = v; }, 3, 'hot dog', 'hot dogs');
    wireStepper('cheese-minus', 'cheese-plus', 'cheese-count',
      function () { return state.cheese; }, function (v) { state.cheese = v; }, 4, 'slice', 'slices');

    paintPatties = function () { $('patty-count').textContent = state.patties + (state.patties === 1 ? ' patty' : ' patties'); $('patty-count').closest('.opt.stepper').classList.toggle('is-checked', state.patties > 0); };
    paintDogs = function () { $('dog-count').textContent = state.dogs + (state.dogs === 1 ? ' hot dog' : ' hot dogs'); $('dog-count').closest('.opt.stepper').classList.toggle('is-checked', state.dogs > 0); };
    paintCheese = function () { $('cheese-count').textContent = state.cheese + (state.cheese === 1 ? ' slice' : ' slices'); $('cheese-count').closest('.opt.stepper').classList.toggle('is-checked', state.cheese > 0); };

    document.querySelectorAll('#presets button').forEach(function (b) {
      b.addEventListener('click', function () { applyPreset(b.dataset.preset); });
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
