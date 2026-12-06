// CE Toolbox core: unit handling, routing, and rendering.
// Every calculator computes in SI. US inputs are converted on the way in and
// results are converted on the way out, using the factors in U below.
(function () {
  'use strict';

  // key: [SI label, US label, factor that turns a US value into the SI value]
  const U = {
    L: ['m', 'ft', 0.3048],
    mm: ['mm', 'in', 25.4],
    eps: ['mm', 'ft', 304.8],
    F: ['kN', 'kip', 4.4482216],
    w: ['kN/m', 'kip/ft', 14.593903],
    Fl: ['kN/m', 'lb/ft', 0.014593903],
    M: ['kN·m', 'kip·ft', 1.3558179],
    E: ['GPa', 'ksi', 0.0068947573],
    I: ['×10⁶ mm⁴', 'in⁴', 0.41623143],
    S: ['×10³ mm³', 'in³', 16.387064],
    A: ['m²', 'ft²', 0.09290304],
    Amm: ['mm²', 'in²', 645.16],
    sig: ['MPa', 'ksi', 6.8947573],
    kPa: ['kPa', 'psf', 0.04788026],
    pres: ['kPa', 'psi', 6.8947573],
    gam: ['kN/m³', 'pcf', 0.15708746],
    Q: ['m³/s', 'cfs', 0.028316847],
    V: ['m/s', 'ft/s', 0.3048],
    acc: ['m/s²', 'ft/s²', 0.3048],
    int: ['mm/hr', 'in/hr', 25.4],
    ha: ['ha', 'ac', 0.40468564],
    spd: ['km/h', 'mph', 1.609344],
    nu: ['×10⁻⁶ m²/s', '×10⁻⁵ ft²/s', 0.9290304],
    P: ['kW', 'hp', 0.74569987],
    cv: ['m²/yr', 'ft²/yr', 0.09290304],
    kd: ['m/day', 'ft/day', 0.3048],
    vol: ['m³', 'ft³', 0.028316847],
    volc: ['m³', 'yd³', 0.76455486],
    mass: ['kg', 'lbm', 0.45359237],
    N: ['N', 'lbf', 4.4482216],
    Nm: ['N·m', 'lb·ft', 1.3558179],
    fcp: ['MPa', 'psi', 0.0068947573],
    dens: ['kg/m³', 'lbm/ft³', 16.018463],
    km: ['km', 'mi', 1.609344],
    km2: ['km²', 'mi²', 2.5899881],
    gpm: ['L/s', 'gpm', 0.0630902],
    mgd: ['m³/day', 'MGD', 3785.4118],
    q: ['m²/s', 'ft²/s', 0.09290304],
    Tq: ['m²/day', 'ft²/day', 0.09290304]
  };
  const CATS = ['Degree maps', 'Structures', 'Steel design', 'Concrete design', 'Water resources', 'Geotechnical', 'Transportation', 'Surveying', 'Environmental', 'Construction and economics', 'General', 'Reference'];

  const CE = (window.CE = { tools: [], U: U });
  CE.add = function (t) { CE.tools.push(t); };

  // ---- lessons ----
  // CE.learn(id, { what, how: [steps], why, watch: [mistakes], vids: [[channelKey, 'search words'], ...] })
  // Text fields are HTML. CE.channels[key] = { n: name, h: YouTube handle, f: what the channel covers }.
  CE.lessons = {};
  CE.channels = {};
  CE.videos = {};
  CE.learn = function (id, L) { CE.lessons[id] = L; };
  function vidTile(v) {
    const c = CE.channels[v[0]], q = v[1].replace(/’/g, '');
    const hit = CE.videos && CE.videos[v[0] + '|' + v[1]];
    const name = c ? c.n : 'YouTube';
    const search = c && c.h ? 'https://www.youtube.com/@' + c.h + '/search?query=' + encodeURIComponent(q)
      : 'https://www.youtube.com/results?search_query=' + encodeURIComponent((c ? c.n + ' ' : '') + q);
    const ext = ' target="_blank" rel="noopener"';
    if (hit) {
      const url = 'https://www.youtube.com/watch?v=' + hit[0];
      return '<div class="vid"><a class="thumb" href="' + url + '"' + ext + ' aria-label="' + esc(hit[1]) + '">' +
        '<img loading="lazy" width="320" height="180" src="https://i.ytimg.com/vi/' + hit[0] + '/mqdefault.jpg" alt=""><span class="play"></span></a>' +
        '<a class="vt" href="' + url + '"' + ext + '>' + esc(hit[1]) + '</a>' +
        '<span class="vc">' + esc(name) + ' · <a href="' + search + '"' + ext + '>more on “' + esc(v[1]) + '”</a></span></div>';
    }
    return '<div class="vid"><a class="thumb none" href="' + search + '"' + ext + '><span>Search this channel</span></a>' +
      '<a class="vt" href="' + search + '"' + ext + '>“' + esc(v[1]) + '”</a><span class="vc">' + esc(name) + '</span></div>';
  }
  function lessonHtml(t) {
    const L = CE.lessons[t.id];
    if (!L) return '';
    const list = function (a, tag) { return '<' + tag + '>' + a.map(function (s) { return '<li>' + s + '</li>'; }).join('') + '</' + tag + '>'; };
    return '<section class="panel learn"><h2>Learn it</h2>' +
      (L.what ? '<h3>What it is</h3><p>' + L.what + '</p>' : '') +
      (L.how && L.how.length ? '<h3>How to work it by hand</h3>' + list(L.how, 'ol') +
        '<p class="note">Each worked example says which unit system it uses. Switch units at the top right to see the same numbers in the calculator.</p>' : '') +
      (L.why ? '<h3>Why it works</h3><p>' + L.why + '</p>' : '') +
      (L.watch && L.watch.length ? '<h3>Common mistakes</h3>' + list(L.watch, 'ul') : '') +
      (L.vids && L.vids.length ? '<h3>Videos</h3><div class="vids">' + L.vids.map(vidTile).join('') + '</div>' +
        '<p class="note">Each tile is the closest title match from a search of that channel, so check it fits your class. The “more” link opens the full search.</p>' : '') +
      '</section>';
  }
  // g and unit weight of water follow the usual classroom values in each system.
  CE.g = function (s) { return s === 'us' ? 32.2 * 0.3048 : 9.81; };
  CE.gw = function (s) { return s === 'us' ? 62.4 * 0.15708746 : 9.81; };

  function load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage unavailable */ }
  }

  let sys = load('ce.sys', 'us') === 'si' ? 'si' : 'us';
  const favs = new Set(load('ce.favs', []));
  const store = {};
  let app, searchEl;

  function fmt(x) {
    if (typeof x !== 'number' || !isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e9 || a < 1e-4) return x.toExponential(3);
    if (a >= 100) return x.toLocaleString('en-US', { maximumFractionDigits: 2 });
    return Number(x.toPrecision(4)).toLocaleString('en-US', { maximumFractionDigits: 6 });
  }
  CE.fmt = fmt;

  // Station text from a distance in metres: 12+34.56 (US, 100 ft) or 1+234.567 (SI, 1000 m).
  CE.sta = function (xSI, s) {
    const x = s === 'us' ? xSI / 0.3048 : xSI;
    const unit = s === 'us' ? 100 : 1000;
    const dec = s === 'us' ? 2 : 3;
    const sign = x < 0 ? '-' : '';
    const ax = Math.round(Math.abs(x) * Math.pow(10, dec)) / Math.pow(10, dec);
    const whole = Math.floor(ax / unit);
    const rest = (ax - whole * unit).toFixed(dec);
    const width = (s === 'us' ? 2 : 3) + 1 + dec;
    return sign + whole + '+' + rest.padStart(width, '0');
  };

  // Helpers for tool files.
  CE.toSI = function (x, u, s) { return s === 'us' ? x * U[u][2] : x; };
  CE.fromSI = function (x, u, s) { return s === 'us' ? x / U[u][2] : x; };
  CE.ul = function (u, s) { return U[u][s === 'us' ? 1 : 0]; };
  // Numbers from free text: "1, 2 3" on any number of lines gives [1, 2, 3].
  CE.parseNums = function (str) {
    return String(str).split(/[\s,;]+/).filter(function (t) { return t !== ''; }).map(Number);
  };
  // Rows of numbers from free text: one row per line, values split by commas or spaces.
  CE.parseTable = function (str) {
    return String(str).split(/\n+/).map(function (ln) { return CE.parseNums(ln); }).filter(function (r) { return r.length; });
  };
  CE.tbl = function (head, rows, numFrom) {
    const nf = numFrom === undefined ? 1 : numFrom;
    return '<div class="scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i >= nf ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + (i >= nf ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  };
  // Root of f on [lo, hi] by bisection. NaN when the root is not bracketed.
  CE.bisect = function (f, lo, hi) {
    let flo = f(lo);
    const fhi = f(hi);
    if (!(flo * fhi <= 0)) return NaN;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  };

  function outVal(v, u) {
    if (!u) return fmt(v);
    return fmt(sys === 'us' ? v / U[u][2] : v);
  }
  function unitLabel(u) { return U[u][sys === 'us' ? 1 : 0]; }
  function defVal(i) { return Array.isArray(i.d) ? i.d[sys === 'us' ? 1 : 0] : i.d; }
  function lab(i) { return typeof i.label === 'function' ? i.label(sys) : i.label; }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  function starBtn(id) {
    const on = favs.has(id);
    return '<button type="button" class="star' + (on ? ' on' : '') + '" data-fav="' + id + '" aria-pressed="' + on +
      '" title="' + (on ? 'Remove from favorites' : 'Add to favorites') + '">★</button>';
  }
  function card(t) {
    return '<div class="card"><a href="#/' + t.id + '">' + esc(t.title) + '</a><p>' + esc(t.desc) + '</p>' + starBtn(t.id) + '</div>';
  }

  function renderHome() {
    document.title = 'CE Toolbox';
    const q = searchEl.value.trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const list = CE.tools.filter(function (t) {
      const hay = (t.title + ' ' + t.desc + ' ' + (t.keys || '') + ' ' + t.cat).toLowerCase();
      return words.every(function (w) { return hay.indexOf(w) >= 0; });
    });
    let h = '', navH = '';
    if (!q) {
      h += '<h1>Civil engineering calculators and tables</h1>' +
        '<p class="intro">' + CE.tools.length + ' tools for coursework. Each calculator shows the formula it uses, ' +
        'so you can check it against your notes. Switch between US and SI units at the top right. Star the ones you use most.</p>' +
        '<p class="intro">Under each tool is a <b>Learn it</b> section: what the calculation is, how to work it by hand, ' +
        'why the method works, the mistakes people make, and videos from engineering teachers on YouTube.</p>';
      h += '<p class="hint">Press <kbd>/</kbd> to search, <kbd>Enter</kbd> to open the first result, <kbd>Esc</kbd> to clear.</p>';
      const rl = recent.map(function (id) { return CE.tools.find(function (t) { return t.id === id; }); }).filter(Boolean);
      if (rl.length) h += '<h2 class="cat">Recently used</h2><div class="grid">' + rl.map(card).join('') + '</div>';
      const fl = CE.tools.filter(function (t) { return favs.has(t.id); });
      if (fl.length) h += '<h2 class="cat">Favorites</h2><div class="grid">' + fl.map(card).join('') + '</div>';
      navH = '<nav class="jump" aria-label="Categories">' + CATS.filter(function (c) { return CE.tools.some(function (t) { return t.cat === c; }); })
        .map(function (c) { return '<a href="#" data-jump="' + c + '">' + c + ' <span class="count">' + CE.tools.filter(function (t) { return t.cat === c; }).length + '</span></a>'; }).join('') + '</nav>';
    } else {
      h += '<h1>' + list.length + ' result' + (list.length === 1 ? '' : 's') + ' for "' + esc(q) + '"</h1>';
    }
    CATS.forEach(function (c) {
      const sub = list.filter(function (t) { return t.cat === c; });
      if (sub.length) h += '<h2 class="cat" data-cat="' + c + '">' + c + ' <span class="count">' + sub.length + '</span></h2><div class="grid">' + sub.map(card).join('') + '</div>';
    });
    if (!list.length) h += '<p class="muted">No tools match. Try a shorter search.</p>';
    app.innerHTML = navH ? '<div class="home">' + navH + '<div class="hm">' + h + '</div></div>' : h;
  }

  function plot(d) {
    const W = 560, H = 120, pad = 8;
    const xmax = d.xs[d.xs.length - 1];
    return d.series.map(function (s) {
      const mx = Math.max.apply(null, s.ys), mn = Math.min.apply(null, s.ys);
      const m = Math.max(Math.abs(mx), Math.abs(mn)) || 1;
      const X = function (x) { return (pad + (W - 2 * pad) * x / xmax).toFixed(1); };
      const Y = function (y) { return (H / 2 - (H / 2 - pad) * y / m).toFixed(1); };
      const pts = d.xs.map(function (x, i) { return X(x) + ',' + Y(s.ys[i]); }).join(' ');
      return '<figure class="plot"><figcaption>' + s.name + ': max ' + outVal(mx, s.u) + ', min ' + outVal(mn, s.u) + ' ' + (s.u ? unitLabel(s.u) : (s.unit || '')) +
        '</figcaption><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + s.name + ' diagram">' +
        '<polygon class="fill" points="' + X(0) + ',' + H / 2 + ' ' + pts + ' ' + X(xmax) + ',' + H / 2 + '"/>' +
        '<line class="axis" x1="' + pad + '" x2="' + (W - pad) + '" y1="' + H / 2 + '" y2="' + H / 2 + '"/></svg></figure>';
    }).join('');
  }

  function recompute(t, form, outEl) {
    const st = store[t.id];
    const v = {};
    t.inputs.forEach(function (i) {
      const el = form.querySelector('[data-k="' + i.k + '"]');
      st.vals[i.k] = el.value;
      if (i.options || i.text) v[i.k] = el.value;
      else {
        const x = parseFloat(el.value);
        v[i.k] = i.u && sys === 'us' ? x * U[i.u][2] : x;
      }
    });
    let ok = true;
    t.inputs.forEach(function (i) {
      const row = form.querySelector('[data-row="' + i.k + '"]');
      const vis = !i.show || i.show(v);
      row.hidden = !vis;
      if (vis && !i.options && !i.text && !isFinite(v[i.k])) ok = false;
    });
    if (!ok) { outEl.innerHTML = '<h2>Results</h2><p class="muted">Enter a number in every field.</p>'; return; }
    let r;
    try { r = t.compute(v, sys); } catch (e) { r = { warn: 'Could not compute: ' + e.message }; }
    let h = '<h2>Results</h2>';
    if (r.warn) h += '<p class="warn">' + r.warn + '</p>';
    if (r.out && r.out.length) {
      let prevL = null;
      h += '<table class="res"><tbody>' + r.out.map(function (o) {
        // A row that repeats the label above it (or has none) is the same result in another unit.
        const lbl = (o.l === '' || o.l === prevL) ? '<span class="muted alt">or</span>' : o.l;
        if (o.l !== '') prevL = o.l;
        const val = o.t !== undefined ? o.t : outVal(o.v, o.u);
        const un = o.t !== undefined ? '' : (o.u ? unitLabel(o.u) : (o.unit || ''));
        return '<tr' + (o.hi ? ' class="hi"' : '') + '><td>' + lbl + '</td><td>' + val + '</td><td>' + un + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    if (r.diagram) h += plot(r.diagram);
    if (r.html) h += r.html;
    if (r.note) h += '<p class="note">' + r.note + '</p>';
    outEl.innerHTML = h;
  }

  // Previous and next tool in the same category.
  function pager(t) {
    const same = CE.tools.filter(function (x) { return x.cat === t.cat; }), i = same.indexOf(t);
    const link = function (x, cls, word) { return x ? '<a class="' + cls + '" href="#/' + x.id + '"><span>' + word + ' in ' + t.cat + '</span>' + esc(x.title) + '</a>' : ''; };
    return '<nav class="pager" aria-label="More tools in this category">' + link(same[i - 1], 'prev', '← Previous') + link(same[i + 1], 'next', 'Next →') + '</nav>';
  }
  let recent = load('ce.recent', []);
  function noteRecent(id) {
    recent = [id].concat(recent.filter(function (x) { return x !== id; })).slice(0, 6);
    save('ce.recent', recent);
  }

  function renderTool(t) {
    document.title = t.title + ' | CE Toolbox';
    let h = '<p class="crumb"><a href="#">All tools</a> / ' + t.cat + '</p>' +
      '<div class="thead"><h1>' + esc(t.title) + '</h1>' + starBtn(t.id) + '</div>' +
      '<p class="desc">' + esc(t.desc) + '</p><div class="tool' + (t.inputs ? ' calc' : '') + '"><div id="body"></div>' + lessonHtml(t) + '</div>' + pager(t);
    app.innerHTML = h;
    const body = document.getElementById('body');
    if (t.html) { body.innerHTML = '<div class="panel ref">' + t.html(sys) + '</div>'; return; }
    if (t.custom) { t.custom(body, sys); return; }

    let st = store[t.id];
    if (!st) {
      st = store[t.id] = { sys: sys, vals: {} };
      t.inputs.forEach(function (i) { st.vals[i.k] = String(i.options ? (i.d || i.options[0][0]) : defVal(i)); });
    } else if (st.sys !== sys) {
      t.inputs.forEach(function (i) {
        // Untouched example text switches to the other system's example.
        if (i.text && Array.isArray(i.d) && st.vals[i.k] === String(i.d[sys === 'us' ? 0 : 1])) { st.vals[i.k] = String(i.d[sys === 'us' ? 1 : 0]); return; }
        if (i.options || i.text) return;
        const x = parseFloat(st.vals[i.k]);
        if (!isFinite(x)) return;
        if (!i.u) {
          // Unit is written in the label: swap an untouched example, otherwise convert with cv
          // (US value = SI value × cv, or 'T' for a temperature in °C and °F).
          const toUS = sys === 'us';
          if (Array.isArray(i.d) && x === i.d[toUS ? 0 : 1]) st.vals[i.k] = String(i.d[toUS ? 1 : 0]);
          else if (i.cv === 'T') st.vals[i.k] = String(Number((toUS ? x * 1.8 + 32 : (x - 32) / 1.8).toPrecision(5)));
          else if (i.cv) st.vals[i.k] = String(Number((toUS ? x * i.cv : x / i.cv).toPrecision(5)));
          return;
        }
        const f = U[i.u][2];
        st.vals[i.k] = String(Number((sys === 'us' ? x / f : x * f).toPrecision(5)));
      });
      st.sys = sys;
    }
    const rows = t.inputs.map(function (i) {
      if (i.options) {
        return '<label class="row sel" data-row="' + i.k + '"><span class="lab">' + lab(i) + '</span><select data-k="' + i.k + '">' +
          i.options.map(function (o) {
            return '<option value="' + o[0] + '"' + (st.vals[i.k] === String(o[0]) ? ' selected' : '') + '>' + o[1] + '</option>';
          }).join('') + '</select></label>';
      }
      if (i.text) {
        return '<label class="row txt" data-row="' + i.k + '"><span class="lab">' + lab(i) + '</span>' +
          '<textarea data-k="' + i.k + '" rows="' + (i.rows || 4) + '" spellcheck="false">' + esc(st.vals[i.k]) + '</textarea></label>';
      }
      return '<label class="row" data-row="' + i.k + '"><span class="lab">' + lab(i) + '</span>' +
        '<input type="number" step="any" data-k="' + i.k + '" value="' + esc(st.vals[i.k]) + '">' +
        '<span class="unit">' + (i.u ? unitLabel(i.u) : (i.unit || '')) + '</span></label>';
    }).join('');
    body.innerHTML = '<div class="cols"><form class="panel" id="form" onsubmit="return false"><h2>Inputs</h2>' + rows +
      '<button type="button" class="btn" id="reset">Reset to example values</button></form>' +
      '<div class="panel" id="out" aria-live="polite"></div></div>' +
      (t.formula ? '<details class="panel" open><summary>Formulas and assumptions</summary><div class="f">' + t.formula + '</div></details>' : '');
    const form = document.getElementById('form'), outEl = document.getElementById('out');
    form.addEventListener('input', function () { recompute(t, form, outEl); });
    form.addEventListener('change', function () { recompute(t, form, outEl); });
    document.getElementById('reset').addEventListener('click', function () { delete store[t.id]; renderTool(t); });
    recompute(t, form, outEl);
  }

  // Render one tool by id without touching the URL (used by the page-render test).
  CE.show = function (id) { renderTool(CE.tools.find(function (x) { return x.id === id; })); };

  function route() {
    const m = location.hash.match(/^#\/(.+)$/);
    const t = m && CE.tools.find(function (x) { return x.id === m[1]; });
    if (t) { noteRecent(t.id); renderTool(t); } else renderHome();
    window.scrollTo(0, 0);
  }

  function setSysButtons() {
    document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.sys === sys); });
  }

  CE.start = function () {
    app = document.getElementById('app');
    searchEl = document.getElementById('search');
    document.getElementById('theme').addEventListener('click', function () {
      const root = document.documentElement;
      const dark = root.dataset.theme ? root.dataset.theme === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      save('ce.theme', root.dataset.theme);
    });
    document.addEventListener('keydown', function (e) {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); searchEl.focus(); searchEl.select(); }
      else if (document.activeElement === searchEl && e.key === 'Escape') { searchEl.value = ''; searchEl.blur(); if (!(location.hash.length > 2)) renderHome(); }
      else if (document.activeElement === searchEl && e.key === 'Enter') {
        const first = searchEl.value.trim() && app.querySelector('.card a');
        if (first) { searchEl.value = ''; searchEl.blur(); location.hash = first.getAttribute('href'); }
      }
    });
    setSysButtons();
    document.querySelector('.seg').addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b || b.dataset.sys === sys) return;
      sys = b.dataset.sys;
      save('ce.sys', sys);
      setSysButtons();
      const y = window.scrollY;
      route();
      window.scrollTo(0, y);
    });
    searchEl.addEventListener('input', function () {
      if (location.hash && location.hash !== '#') { history.pushState(null, '', location.pathname + location.search); }
      renderHome();
    });
    document.addEventListener('click', function (e) {
      const j = e.target.closest('[data-jump]');
      if (j) {
        e.preventDefault();
        const hd = Array.from(document.querySelectorAll('h2.cat')).find(function (x) { return x.dataset.cat === j.dataset.jump; });
        if (hd) hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      const b = e.target.closest('[data-fav]');
      if (!b) return;
      e.preventDefault();
      const id = b.dataset.fav;
      if (favs.has(id)) favs.delete(id); else favs.add(id);
      save('ce.favs', Array.from(favs));
      const y = window.scrollY;
      if (location.hash.length > 2) {
        b.classList.toggle('on', favs.has(id));
        b.setAttribute('aria-pressed', favs.has(id));
      } else { renderHome(); window.scrollTo(0, y); }
    });
    window.addEventListener('hashchange', function () {
      if (location.hash.length > 2) searchEl.value = '';
      route();
    });
    window.addEventListener('popstate', route);
    route();
  };
})();
