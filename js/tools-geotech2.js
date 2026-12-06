// Geotechnical, part 2: classification, stresses, seepage, strength, slopes, walls, foundations.
(function () {
  'use strict';
  const add = CE.add, gw = CE.gw, fmt = CE.fmt;
  const C = 'Geotechnical';
  const rad = function (d) { return d * Math.PI / 180; };
  const deg = function (r) { return r * 180 / Math.PI; };
  const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  const is = function (k) { return function (v) { return v.mode === k; }; };

  // ---------- 1. USCS ----------
  function fineClass(LL, PI) {
    const A = 0.73 * (LL - 20);
    if (LL >= 50) return PI >= A ? 'CH' : 'MH';
    if (PI > 7 && PI >= A) return 'CL';
    if (PI < 4 || PI < A) return 'ML';
    return 'CL-ML';
  }

  add({
    id: 'gt-uscs', cat: C,
    title: 'USCS soil classification',
    desc: 'Group symbol and group name under the Unified Soil Classification System (ASTM D2487) from sieve results and Atterberg limits.',
    keys: 'unified soil classification GW GP SW SP SM SC CL ML CH MH A-line plasticity chart dual symbol',
    inputs: [
      { k: 'F4', label: 'Passing No. 4 sieve (4.75 mm)', d: 85, unit: '%' },
      { k: 'F200', label: 'Passing No. 200 sieve (0.075 mm)', d: 8, unit: '%' },
      { k: 'Cu', label: 'Uniformity coefficient C<sub>u</sub>', d: 7, unit: '' },
      { k: 'Cc', label: 'Coefficient of gradation C<sub>c</sub>', d: 1.5, unit: '' },
      { k: 'LL', label: 'Liquid limit LL (0 if nonplastic)', d: 30, unit: '' },
      { k: 'PL', label: 'Plastic limit PL (0 if nonplastic)', d: 22, unit: '' },
      { k: 'org', label: 'Organic soil', options: [['n', 'No'], ['y', 'Yes (fine-grained organic)']] }
    ],
    compute: function (v) {
      if (!(v.F200 >= 0 && v.F200 <= v.F4 && v.F4 <= 100)) return { warn: 'Percent passing must satisfy 0 ≤ No. 200 ≤ No. 4 ≤ 100.' };
      if (v.LL < 0 || v.PL < 0 || v.PL > v.LL) return { warn: 'The plastic limit cannot be negative or larger than the liquid limit.' };
      const PI = v.LL - v.PL, Aline = Math.max(0.73 * (v.LL - 20), 0);
      const gravel = 100 - v.F4, sand = v.F4 - v.F200, fc = fineClass(v.LL, PI);
      let sym, name;
      if (v.F200 >= 50) {
        const above = PI >= 0.73 * (v.LL - 20);
        if (v.org === 'y') {
          sym = v.LL < 50 ? 'OL' : 'OH';
          name = (v.LL < 50 ? (PI >= 4 && above) : above) ? 'organic clay' : 'organic silt';
        } else {
          sym = fc;
          name = { CL: 'lean clay', ML: 'silt', 'CL-ML': 'silty clay', CH: 'fat clay', MH: 'elastic silt' }[fc];
        }
        const plus = 100 - v.F200, dom = sand >= gravel ? 'sand' : 'gravel', oth = dom === 'sand' ? 'gravel' : 'sand';
        const othPct = dom === 'sand' ? gravel : sand;
        if (plus >= 30) name = (dom === 'sand' ? 'sandy ' : 'gravelly ') + name + (othPct >= 15 ? ' with ' + oth : '');
        else if (plus >= 15) name = name + ' with ' + dom;
      } else {
        const G = gravel > sand, X = G ? 'G' : 'S', base = G ? 'gravel' : 'sand';
        const oth = G ? 'sand' : 'gravel', othPct = G ? sand : gravel;
        const wg = v.Cu >= (G ? 4 : 6) && v.Cc >= 1 && v.Cc <= 3;
        const silty = fc === 'ML' || fc === 'MH';
        if (v.F200 < 5) {
          sym = X + (wg ? 'W' : 'P');
          name = (wg ? 'well-graded ' : 'poorly graded ') + base + (othPct >= 15 ? ' with ' + oth : '');
        } else if (v.F200 > 12) {
          if (fc === 'CL-ML') { sym = X + 'C-' + X + 'M'; name = 'silty, clayey ' + base; }
          else if (silty) { sym = X + 'M'; name = 'silty ' + base; }
          else { sym = X + 'C'; name = 'clayey ' + base; }
          name += othPct >= 15 ? ' with ' + oth : '';
        } else {
          sym = X + (wg ? 'W' : 'P') + '-' + X + (silty ? 'M' : 'C');
          name = (wg ? 'well-graded ' : 'poorly graded ') + base + ' with ' + (silty ? 'silt' : (fc === 'CL-ML' ? 'silty clay' : 'clay')) +
            (othPct >= 15 ? ' and ' + oth : '');
        }
      }
      return { out: [
        { l: 'Group symbol', t: sym, hi: 1 },
        { l: 'Group name', t: cap(name), hi: 1 },
        { l: 'Gravel (retained on No. 4)', v: gravel, unit: '%' },
        { l: 'Sand (No. 4 to No. 200)', v: sand, unit: '%' },
        { l: 'Fines (passing No. 200)', v: v.F200, unit: '%' },
        { l: 'Plasticity index PI', v: PI, unit: '' },
        { l: 'A-line PI at this LL', v: Aline, unit: '' },
        { l: 'Fines plot as', t: fc }
      ], note: v.F200 < 50 && v.F200 < 5 ? 'With less than 5% fines the Atterberg limits do not affect the result.' : undefined };
    },
    formula:
      '<p>Coarse-grained if less than 50% passes the No. 200 sieve. It is a gravel when more of the coarse fraction is retained on the No. 4 sieve than passes it, otherwise a sand.</p>' +
      '<div class="eq">Well graded: gravel C<sub>u</sub> ≥ 4 and 1 ≤ C<sub>c</sub> ≤ 3, sand C<sub>u</sub> ≥ 6 and 1 ≤ C<sub>c</sub> ≤ 3</div>' +
      '<p>Fines under 5%: GW, GP, SW, SP. Fines over 12%: GM, GC, SM, SC (GC-GM or SC-SM when the fines plot as CL-ML). Fines from 5 to 12%: dual symbol such as SW-SC.</p>' +
      '<div class="eq">A-line: PI = 0.73(LL − 20)</div>' +
      '<p>Fine-grained, LL under 50: CL if PI &gt; 7 and on or above the A-line, ML if PI &lt; 4 or below the A-line, CL-ML in between. LL of 50 or more: CH on or above the A-line, MH below it.</p>' +
      '<p>Group names add "with sand" or "with gravel" at 15% or more of that fraction, and "sandy" or "gravelly" for fine-grained soils with 30% or more retained on the No. 200 sieve. Cobbles, boulders, and peat (PT) are not covered. Organic soils need the oven-dried liquid limit test to confirm.</p>'
  });

  // ---------- 2. AASHTO ----------
  add({
    id: 'gt-aashto', cat: C,
    title: 'AASHTO soil classification',
    desc: 'AASHTO M 145 group (A-1 through A-7) and group index for highway subgrade soils.',
    keys: 'highway subgrade group index A-1 A-2 A-3 A-4 A-6 A-7 classification',
    inputs: [
      { k: 'F10', label: 'Passing No. 10 sieve (2.0 mm)', d: 80, unit: '%' },
      { k: 'F40', label: 'Passing No. 40 sieve (0.425 mm)', d: 60, unit: '%' },
      { k: 'F200', label: 'Passing No. 200 sieve (0.075 mm)', d: 45, unit: '%' },
      { k: 'LL', label: 'Liquid limit LL', d: 38, unit: '' },
      { k: 'PI', label: 'Plasticity index PI (0 if nonplastic)', d: 14, unit: '' }
    ],
    compute: function (v) {
      if (!(v.F200 >= 0 && v.F200 <= v.F40 && v.F40 <= v.F10 && v.F10 <= 100)) return { warn: 'Percent passing must satisfy 0 ≤ No. 200 ≤ No. 40 ≤ No. 10 ≤ 100.' };
      if (v.LL < 0 || v.PI < 0) return { warn: 'LL and PI cannot be negative.' };
      const F = v.F200, LL = v.LL, PI = v.PI;
      let grp;
      if (F <= 35) {
        if (v.F10 <= 50 && v.F40 <= 30 && F <= 15 && PI <= 6) grp = 'A-1-a';
        else if (v.F40 <= 50 && F <= 25 && PI <= 6) grp = 'A-1-b';
        else if (v.F40 > 50 && F <= 10 && PI === 0) grp = 'A-3';
        else grp = 'A-2-' + (PI <= 10 ? (LL <= 40 ? 4 : 5) : (LL <= 40 ? 6 : 7));
      } else if (PI <= 10) grp = LL <= 40 ? 'A-4' : 'A-5';
      else if (LL <= 40) grp = 'A-6';
      else grp = PI <= LL - 30 ? 'A-7-5' : 'A-7-6';
      let GI;
      if (/^A-1|^A-3|^A-2-[45]/.test(grp)) GI = 0;
      else if (/^A-2/.test(grp)) GI = 0.01 * (F - 15) * (PI - 10);
      else GI = (F - 35) * (0.2 + 0.005 * (LL - 40)) + 0.01 * (F - 15) * (PI - 10);
      const GIr = Math.max(0, Math.round(GI));
      const mat = { 'A-1': 'Stone fragments, gravel, and sand', 'A-3': 'Fine sand', 'A-2': 'Silty or clayey gravel and sand', 'A-4': 'Silty soil', 'A-5': 'Silty soil', 'A-6': 'Clayey soil', 'A-7': 'Clayey soil' }[grp.slice(0, 3)];
      return { out: [
        { l: 'Classification', t: grp + ' (' + GIr + ')', hi: 1 },
        { l: 'Group index before rounding', v: Math.max(GI, 0), unit: '' },
        { l: 'Material type', t: (F <= 35 ? 'Granular: ' : 'Silt-clay: ') + mat },
        { l: 'General subgrade rating', t: F <= 35 ? 'Excellent to good' : 'Fair to poor' }
      ] };
    },
    formula:
      '<p>Granular materials have 35% or less passing the No. 200 sieve. Work from left to right through the AASHTO table and take the first group that fits:</p>' +
      '<p>A-1-a: No. 10 ≤ 50, No. 40 ≤ 30, No. 200 ≤ 15, PI ≤ 6. A-1-b: No. 40 ≤ 50, No. 200 ≤ 25, PI ≤ 6. A-3: No. 40 ≥ 51, No. 200 ≤ 10, nonplastic. A-2-4 to A-2-7 and A-4 to A-7: LL ≤ 40 or ≥ 41 and PI ≤ 10 or ≥ 11. A-7-5 if PI ≤ LL − 30, otherwise A-7-6.</p>' +
      '<div class="eq">GI = (F − 35)[0.2 + 0.005(LL − 40)] + 0.01(F − 15)(PI − 10)</div>' +
      '<p>F is the percent passing No. 200. GI is rounded to a whole number and taken as 0 if negative. It is 0 for A-1, A-3, A-2-4, and A-2-5, and uses only the second term for A-2-6 and A-2-7.</p>'
  });

  // ---------- 3. Grain size ----------
  add({
    id: 'gt-grain', cat: C,
    title: 'Grain size coefficients',
    desc: 'Uniformity coefficient and coefficient of gradation from D10, D30, and D60, or straight from a sieve analysis table.',
    keys: 'sieve analysis D10 D30 D60 Cu Cc uniformity gradation curvature particle size distribution',
    inputs: [
      { k: 'mode', label: 'Input', options: [['d', 'Enter D10, D30, D60'], ['s', 'Interpolate from a sieve table']] },
      { k: 'D10', label: 'D<sub>10</sub>', d: 0.12, unit: 'mm', show: is('d') },
      { k: 'D30', label: 'D<sub>30</sub>', d: 0.33, unit: 'mm', show: is('d') },
      { k: 'D60', label: 'D<sub>60</sub>', d: 0.76, unit: 'mm', show: is('d') },
      { k: 'tab', label: 'Sieve table, one row per sieve: opening (mm), percent passing', text: true, rows: 8,
        d: '4.75, 100\n2.0, 90\n0.85, 64\n0.425, 38\n0.25, 22\n0.15, 12\n0.075, 4', show: is('s') }
    ],
    compute: function (v) {
      let D10 = v.D10, D30 = v.D30, D60 = v.D60;
      if (v.mode === 's') {
        const rows = CE.parseTable(v.tab).filter(function (r) { return r.length >= 2; });
        if (rows.length < 2 || rows.some(function (r) { return !(r[0] > 0) || !isFinite(r[1]); })) return { warn: 'Enter at least two rows of "opening, percent passing" with positive openings.' };
        rows.sort(function (a, b) { return b[0] - a[0]; });
        const dAt = function (p) {
          for (let i = 0; i < rows.length - 1; i++) {
            const hi = rows[i], lo = rows[i + 1];
            if (p <= hi[1] && p >= lo[1] && hi[1] !== lo[1]) {
              const f = (p - lo[1]) / (hi[1] - lo[1]);
              return Math.pow(10, Math.log10(lo[0]) + f * (Math.log10(hi[0]) - Math.log10(lo[0])));
            }
          }
          return NaN;
        };
        D10 = dAt(10); D30 = dAt(30); D60 = dAt(60);
        if (!isFinite(D10) || !isFinite(D30) || !isFinite(D60)) return { warn: 'The table does not bracket 10%, 30%, and 60% passing. Add finer or coarser sieves (a hydrometer test is needed if more than 10% passes the finest sieve).' };
      }
      if (!(D10 > 0 && D30 >= D10 && D60 >= D30)) return { warn: 'Sizes must satisfy 0 < D10 ≤ D30 ≤ D60.' };
      const Cu = D60 / D10, Cc = D30 * D30 / (D10 * D60), okCc = Cc >= 1 && Cc <= 3;
      return { out: [
        { l: 'D<sub>10</sub> (effective size)', v: D10, unit: 'mm' },
        { l: 'D<sub>30</sub>', v: D30, unit: 'mm' },
        { l: 'D<sub>60</sub>', v: D60, unit: 'mm' },
        { l: 'Uniformity coefficient C<sub>u</sub>', v: Cu, unit: '', hi: 1 },
        { l: 'Coefficient of gradation C<sub>c</sub>', v: Cc, unit: '', hi: 1 },
        { l: 'If a gravel', t: Cu >= 4 && okCc ? 'Well graded' : 'Poorly graded' },
        { l: 'If a sand', t: Cu >= 6 && okCc ? 'Well graded' : 'Poorly graded' }
      ] };
    },
    formula:
      '<div class="eq">C<sub>u</sub> = D<sub>60</sub> / D<sub>10</sub>, C<sub>c</sub> = D<sub>30</sub>² / (D<sub>10</sub>·D<sub>60</sub>)</div>' +
      '<p>D<sub>x</sub> is the particle size with x percent passing. From a sieve table, each D value is interpolated between the two bracketing sieves on a log scale of size, which is how the grain size curve is normally plotted. USCS calls a gravel well graded when C<sub>u</sub> ≥ 4 and 1 ≤ C<sub>c</sub> ≤ 3, and a sand when C<sub>u</sub> ≥ 6 and 1 ≤ C<sub>c</sub> ≤ 3.</p>'
  });

  // ---------- 4. Atterberg ----------
  add({
    id: 'gt-atterberg', cat: C,
    title: 'Atterberg limit indices',
    desc: 'Plasticity index, liquidity index, consistency index, and activity from the Atterberg limits.',
    keys: 'liquid limit plastic limit plasticity index liquidity index consistency activity clay',
    inputs: [
      { k: 'LL', label: 'Liquid limit LL', d: 50, unit: '' },
      { k: 'PL', label: 'Plastic limit PL', d: 25, unit: '' },
      { k: 'w', label: 'Natural water content w', d: 35, unit: '%' },
      { k: 'cf', label: 'Clay fraction (finer than 0.002 mm)', d: 40, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.LL > 0 && v.PL >= 0 && v.PL < v.LL)) return { warn: 'The liquid limit must be greater than the plastic limit. A nonplastic soil has no indices.' };
      const PI = v.LL - v.PL, LI = (v.w - v.PL) / PI, A = v.cf > 0 ? PI / v.cf : NaN;
      const plast = PI < 1 ? 'Nonplastic' : PI <= 5 ? 'Slightly plastic' : PI <= 10 ? 'Low plasticity' : PI <= 20 ? 'Medium plasticity' : PI <= 40 ? 'High plasticity' : 'Very high plasticity';
      const out = [
        { l: 'Plasticity index PI', v: PI, unit: '', hi: 1 },
        { l: 'Plasticity description', t: plast },
        { l: 'Liquidity index LI', v: LI, unit: '', hi: 1 },
        { l: 'Consistency index CI', v: 1 - LI, unit: '' },
        { l: 'State at natural water content', t: LI < 0 ? 'Semisolid or solid (w below PL)' : LI <= 1 ? 'Plastic (w between PL and LL)' : 'Liquid when remolded (w above LL)' },
        { l: 'A-line PI at this LL', v: Math.max(0.73 * (v.LL - 20), 0), unit: '' }
      ];
      if (isFinite(A)) out.push({ l: 'Activity A', v: A, unit: '' }, { l: 'Activity class', t: A < 0.75 ? 'Inactive' : A <= 1.25 ? 'Normal' : 'Active' });
      return { out: out };
    },
    formula:
      '<div class="eq">PI = LL − PL, LI = (w − PL) / PI, CI = (LL − w) / PI = 1 − LI</div>' +
      '<div class="eq">Activity A = PI / (percent clay finer than 0.002 mm)</div>' +
      '<p>The plasticity description follows Burmister (PI 1 to 5 slight, 5 to 10 low, 10 to 20 medium, 20 to 40 high, over 40 very high). The activity classes are Skempton\'s: under 0.75 inactive, 0.75 to 1.25 normal, over 1.25 active.</p>'
  });

  // ---------- 5. Effective stress profile ----------
  add({
    id: 'gt-stress', cat: C,
    title: 'Vertical effective stress profile',
    desc: 'Total stress, pore water pressure, and effective stress with depth in layered soil with a water table.',
    keys: 'geostatic overburden total stress pore pressure effective stress layers water table',
    inputs: [
      { k: 'lay', text: true, rows: 5, d: ['3, 17, 19\n4, 18, 20\n5, 19.5, 19.5', '10, 110, 120\n15, 115, 125'],
        label: function (s) { return 'Layers from the top down, one per line: thickness (' + CE.ul('L', s) + '), unit weight above the water table, saturated unit weight (' + CE.ul('gam', s) + ')'; } },
      { k: 'zw', label: 'Depth to water table', u: 'L', d: [2, 6] },
      { k: 'z', label: 'Depth of interest', u: 'L', d: [7, 20] }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.lay);
      if (!rows.length || rows.some(function (r) { return r.length < 2 || !(r[0] > 0) || !(r[1] > 0) || (r.length > 2 && !(r[2] > 0)); })) {
        return { warn: 'Each line needs a positive thickness and unit weight. The saturated unit weight is optional and defaults to the first unit weight.' };
      }
      if (v.zw < 0) return { warn: 'The water table depth cannot be negative. Standing water above the ground surface is not handled.' };
      const L = rows.map(function (r) { return { h: CE.toSI(r[0], 'L', sys), g: CE.toSI(r[1], 'gam', sys), gs: CE.toSI(r.length > 2 ? r[2] : r[1], 'gam', sys) }; });
      const total = L.reduce(function (s, l) { return s + l.h; }, 0);
      if (v.z < 0 || v.z > total + 1e-9) return { warn: 'The depth of interest must be within the layers (0 to ' + fmt(CE.fromSI(total, 'L', sys)) + ' ' + CE.ul('L', sys) + ').' };
      const yw = gw(sys);
      const sig = function (z) {
        let s = 0, top = 0;
        for (let i = 0; i < L.length && z > top; i++) {
          const zz = Math.min(z, top + L[i].h), dry = Math.max(0, Math.min(zz, v.zw) - top);
          s += dry * L[i].g + (zz - top - dry) * L[i].gs;
          top += L[i].h;
        }
        return s;
      };
      const u = function (z) { return z > v.zw ? yw * (z - v.zw) : 0; };
      let ds = [0], acc = 0;
      L.forEach(function (l) { acc += l.h; ds.push(acc); });
      if (v.zw < total) ds.push(v.zw);
      ds.push(v.z);
      ds.sort(function (a, b) { return a - b; });
      ds = ds.filter(function (d, i) { return i === 0 || d - ds[i - 1] > 1e-9; });
      const F = function (x, k) { return fmt(CE.fromSI(x, k, sys)); };
      const tb = CE.tbl(['Depth (' + CE.ul('L', sys) + ')', 'σ (' + CE.ul('kPa', sys) + ')', 'u (' + CE.ul('kPa', sys) + ')', "σ' (" + CE.ul('kPa', sys) + ')'],
        ds.map(function (d) { return [F(d, 'L'), F(sig(d), 'kPa'), F(u(d), 'kPa'), F(sig(d) - u(d), 'kPa')]; }), 0);
      return { out: [
        { l: 'Total vertical stress σ', v: sig(v.z), u: 'kPa' },
        { l: 'Pore water pressure u', v: u(v.z), u: 'kPa' },
        { l: "Effective vertical stress σ'", v: sig(v.z) - u(v.z), u: 'kPa', hi: 1 }
      ], html: tb };
    },
    formula:
      "<div class=\"eq\">σ = Σ γ<sub>i</sub>·h<sub>i</sub>, u = γ<sub>w</sub>(z − z<sub>w</sub>) below the water table, σ' = σ − u</div>" +
      '<p>The first unit weight is used above the water table and the saturated unit weight below it. Hydrostatic pore pressure with no seepage and no capillary rise. γ<sub>w</sub> = 9.81 kN/m³ (SI) or 62.4 pcf (US).</p>'
  });

  // ---------- 6. Stress increase ----------
  function rectCorner(B, L, z) {
    const m = B / z, n = L / z, s = m * m + n * n + 1, p = m * m * n * n, r = 2 * m * n * Math.sqrt(s);
    return (r / (s + p) * (s + 1) / s + Math.atan2(r, s - p)) / (4 * Math.PI);
  }

  add({
    id: 'gt-boussinesq', cat: C,
    title: 'Stress increase below a loaded area',
    desc: 'Vertical stress increase at depth from a point load, a rectangular or circular footing (Boussinesq), or the 2:1 approximation.',
    keys: 'boussinesq newmark fadum influence factor 2:1 method stress distribution footing point load',
    inputs: [
      { k: 'mode', label: 'Load', options: [['pt', 'Point load'], ['rect', 'Uniform rectangle (corner and center)'], ['circ', 'Uniform circle (below center)'], ['two', '2:1 approximation']] },
      { k: 'P', label: 'Point load P', u: 'F', d: [1000, 200], show: is('pt') },
      { k: 'r', label: 'Horizontal distance from the load r', u: 'L', d: [2, 5], show: is('pt') },
      { k: 'q', label: 'Applied pressure q', u: 'kPa', d: [150, 3000], show: function (v) { return v.mode !== 'pt'; } },
      { k: 'B', label: 'Width B', u: 'L', d: [2, 6], show: function (v) { return v.mode === 'rect' || v.mode === 'two'; } },
      { k: 'Lr', label: 'Length L', u: 'L', d: [2, 6], show: function (v) { return v.mode === 'rect' || v.mode === 'two'; } },
      { k: 'R', label: 'Radius R', u: 'L', d: [1.5, 5], show: is('circ') },
      { k: 'z', label: 'Depth z', u: 'L', d: [3, 10] }
    ],
    compute: function (v) {
      if (!(v.z > 0)) return { warn: 'Depth must be greater than zero.' };
      if (v.mode === 'pt') {
        if (v.r < 0) return { warn: 'The horizontal distance cannot be negative.' };
        const I = 3 / (2 * Math.PI) / Math.pow(1 + Math.pow(v.r / v.z, 2), 2.5);
        return { out: [{ l: 'Influence factor I', v: I, unit: '' }, { l: 'Stress increase Δσ<sub>z</sub>', v: v.P * I / (v.z * v.z), u: 'kPa', hi: 1 }] };
      }
      if (v.mode === 'circ') {
        if (!(v.R > 0)) return { warn: 'Radius must be greater than zero.' };
        const I = 1 - 1 / Math.pow(1 + Math.pow(v.R / v.z, 2), 1.5);
        return { out: [{ l: 'Influence factor I', v: I, unit: '' }, { l: 'Stress increase below the center', v: v.q * I, u: 'kPa', hi: 1 }] };
      }
      if (!(v.B > 0 && v.Lr > 0)) return { warn: 'Width and length must be greater than zero.' };
      if (v.mode === 'two') {
        return { out: [{ l: 'Average stress increase Δσ<sub>z</sub>', v: v.q * v.B * v.Lr / ((v.B + v.z) * (v.Lr + v.z)), u: 'kPa', hi: 1 },
          { l: 'Share of the applied pressure', v: 100 * v.B * v.Lr / ((v.B + v.z) * (v.Lr + v.z)), unit: '%' }] };
      }
      const Ic = rectCorner(v.B, v.Lr, v.z), Im = 4 * rectCorner(v.B / 2, v.Lr / 2, v.z);
      return { out: [
        { l: 'm = B/z', v: v.B / v.z, unit: '' }, { l: 'n = L/z', v: v.Lr / v.z, unit: '' },
        { l: 'Influence factor below a corner', v: Ic, unit: '' },
        { l: 'Stress increase below a corner', v: v.q * Ic, u: 'kPa', hi: 1 },
        { l: 'Influence factor below the center', v: Im, unit: '' },
        { l: 'Stress increase below the center', v: v.q * Im, u: 'kPa', hi: 1 }
      ], note: 'For a point that is not under a corner, split the area into rectangles that share that point as a corner and add or subtract their corner values.' };
    },
    formula:
      '<div class="eq">Point load: Δσ<sub>z</sub> = 3P·z³ / [2π(r² + z²)<sup>5/2</sup>]</div>' +
      '<div class="eq">Rectangle corner: I = (1/4π)·{ [2mn√(m² + n² + 1) / (m² + n² + m²n² + 1)]·[(m² + n² + 2) / (m² + n² + 1)] + tan⁻¹[2mn√(m² + n² + 1) / (m² + n² − m²n² + 1)] }</div>' +
      '<div class="eq">Circle, below center: Δσ<sub>z</sub> = q·{1 − 1 / [1 + (R/z)²]<sup>3/2</sup>}</div>' +
      '<div class="eq">2:1 method: Δσ<sub>z</sub> = q·B·L / [(B + z)(L + z)]</div>' +
      '<p>m = B/z and n = L/z. When m²n² is larger than m² + n² + 1, π is added to the arctangent term, which the calculator does for you. The center value is four times the corner value of a quarter rectangle. Boussinesq assumes a homogeneous, isotropic, elastic half-space and a flexible load at the surface. The 2:1 method gives an average over the spread area, not a point value.</p>'
  });

  // ---------- 7. Time rate of consolidation ----------
  const TvOfU = function (U) { return U <= 60 ? Math.PI / 4 * Math.pow(U / 100, 2) : 1.781 - 0.933 * Math.log10(100 - U); };
  const UofTv = function (T) { return T <= TvOfU(60) ? 100 * Math.sqrt(4 * T / Math.PI) : 100 - Math.pow(10, (1.781 - T) / 0.933); };

  add({
    id: 'gt-tv', cat: C,
    title: 'Time rate of consolidation',
    desc: 'Time to reach a degree of consolidation, or the degree of consolidation and settlement at a given time (Terzaghi one-dimensional theory).',
    keys: 'time factor Tv cv coefficient of consolidation degree of consolidation drainage path settlement time',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['t', 'Time for a given degree of consolidation'], ['U', 'Degree of consolidation at a given time']] },
      { k: 'U', label: 'Average degree of consolidation U', d: 50, unit: '%', show: is('t') },
      { k: 't', label: 'Time t', d: 1, unit: 'years', show: is('U') },
      { k: 'cv', label: 'Coefficient of consolidation c<sub>v</sub>', u: 'cv', d: [2, 20] },
      { k: 'H', label: 'Clay layer thickness H', u: 'L', d: [4, 12] },
      { k: 'dr', label: 'Drainage', options: [['2', 'Double (top and bottom)'], ['1', 'Single (one side only)']] },
      { k: 'Sc', label: 'Ultimate consolidation settlement', u: 'mm', d: [100, 4] }
    ],
    compute: function (v) {
      if (!(v.cv > 0 && v.H > 0) || v.Sc < 0) return { warn: 'c<sub>v</sub> and H must be greater than zero.' };
      const Hdr = v.H / parseFloat(v.dr);
      let Tv, U, t;
      if (v.mode === 't') {
        if (!(v.U > 0 && v.U < 100)) return { warn: 'U must be between 0 and 100%. Theoretically 100% takes infinite time.' };
        U = v.U; Tv = TvOfU(U); t = Tv * Hdr * Hdr / v.cv;
      } else {
        if (!(v.t > 0)) return { warn: 'Time must be greater than zero.' };
        t = v.t; Tv = v.cv * t / (Hdr * Hdr); U = UofTv(Tv);
      }
      return { out: [
        { l: 'Drainage path H<sub>dr</sub>', v: Hdr, u: 'L' },
        { l: 'Time factor T<sub>v</sub>', v: Tv, unit: '' },
        v.mode === 't' ? { l: 'Time required', v: t, unit: 'years', hi: 1 } : { l: 'Degree of consolidation reached', v: U, unit: '%', hi: 1 },
        { l: 'Time in days', v: t * 365, unit: 'days' },
        { l: 'Settlement at this time', v: v.Sc * U / 100, u: 'mm', hi: 1 },
        { l: 'Settlement still to come', v: v.Sc * (1 - U / 100), u: 'mm' }
      ] };
    },
    formula:
      '<div class="eq">T<sub>v</sub> = c<sub>v</sub>·t / H<sub>dr</sub>²</div>' +
      '<div class="eq">U ≤ 60%: T<sub>v</sub> = (π/4)(U/100)², U &gt; 60%: T<sub>v</sub> = 1.781 − 0.933·log₁₀(100 − U)</div>' +
      '<div class="eq">S(t) = U·S<sub>c</sub></div>' +
      '<p>H<sub>dr</sub> is half the layer thickness for double drainage and the full thickness for single drainage. The T<sub>v</sub> expressions are the usual curve fits to the Terzaghi solution for uniform initial excess pore pressure. A year is taken as 365 days.</p>'
  });

  // ---------- 8. Mohr-Coulomb ----------
  add({
    id: 'gt-mohr', cat: C,
    title: 'Mohr-Coulomb shear strength',
    desc: 'Cohesion and friction angle from triaxial or direct shear tests, or the major principal stress at failure from known strength parameters.',
    keys: 'triaxial direct shear cohesion friction angle failure envelope deviator stress failure plane strength',
    inputs: [
      { k: 'mode', label: 'Data', options: [['tx2', 'Two triaxial tests (c and φ)'], ['tx1', 'One triaxial test (c = 0)'], ['ds', 'Two direct shear tests'], ['f', 'Stress at failure from c and φ']] },
      { k: 's3a', label: 'Test 1: minor principal stress σ₃', u: 'kPa', d: [100, 2000], show: function (v) { return /^tx/.test(v.mode); } },
      { k: 's1a', label: 'Test 1: major principal stress at failure σ₁', u: 'kPa', d: [369.3, 7386], show: function (v) { return /^tx/.test(v.mode); } },
      { k: 's3b', label: 'Test 2: minor principal stress σ₃', u: 'kPa', d: [200, 4000], show: is('tx2') },
      { k: 's1b', label: 'Test 2: major principal stress at failure σ₁', u: 'kPa', d: [669.3, 13386], show: is('tx2') },
      { k: 'n1', label: 'Test 1: normal stress σ', u: 'kPa', d: [100, 2000], show: is('ds') },
      { k: 't1', label: 'Test 1: shear stress at failure τ', u: 'kPa', d: [77.7, 1555], show: is('ds') },
      { k: 'n2', label: 'Test 2: normal stress σ', u: 'kPa', d: [200, 4000], show: is('ds') },
      { k: 't2', label: 'Test 2: shear stress at failure τ', u: 'kPa', d: [135.5, 2709], show: is('ds') },
      { k: 'c', label: 'Cohesion c', u: 'kPa', d: [20, 400], show: is('f') },
      { k: 'phi', label: 'Friction angle φ', d: 30, unit: '°', show: is('f') },
      { k: 's3', label: 'Minor principal stress σ₃', u: 'kPa', d: [100, 2000], show: is('f') }
    ],
    compute: function (v) {
      let c, phi, s1, s3;
      if (v.mode === 'tx2') {
        if (v.s3a === v.s3b) return { warn: 'The two tests need different confining stresses.' };
        if (!(v.s1a > v.s3a && v.s1b > v.s3b)) return { warn: 'σ₁ must be greater than σ₃ in each test.' };
        const N = (v.s1b - v.s1a) / (v.s3b - v.s3a);
        if (!(N >= 1)) return { warn: 'These tests give a friction angle below zero. Check the data.' };
        phi = Math.asin((N - 1) / (N + 1)); c = (v.s1a - v.s3a * N) / (2 * Math.sqrt(N)); s1 = v.s1a; s3 = v.s3a;
      } else if (v.mode === 'tx1') {
        if (!(v.s1a > v.s3a && v.s3a > 0)) return { warn: 'σ₁ must be greater than σ₃, and σ₃ greater than zero.' };
        phi = Math.asin((v.s1a - v.s3a) / (v.s1a + v.s3a)); c = 0; s1 = v.s1a; s3 = v.s3a;
      } else if (v.mode === 'ds') {
        if (v.n1 === v.n2) return { warn: 'The two tests need different normal stresses.' };
        const tp = (v.t2 - v.t1) / (v.n2 - v.n1);
        if (tp < 0) return { warn: 'Shear strength should increase with normal stress. Check the data.' };
        phi = Math.atan(tp); c = v.t1 - v.n1 * tp;
        const res = { out: [{ l: 'Friction angle φ', v: deg(phi), unit: '°', hi: 1 }, { l: 'Cohesion c', v: c, u: 'kPa', hi: 1 }] };
        if (c < -1e-9) res.warn = 'The fitted cohesion is negative. The envelope is probably curved or the data are off.';
        return res;
      } else {
        if (!(v.phi >= 0 && v.phi < 90) || v.c < 0) return { warn: 'The friction angle must be between 0° and 90° and cohesion cannot be negative.' };
        phi = rad(v.phi); c = v.c; s3 = v.s3;
        const t = Math.tan(Math.PI / 4 + phi / 2);
        s1 = s3 * t * t + 2 * c * t;
      }
      const out = [];
      if (v.mode === 'f') out.push({ l: 'Major principal stress at failure σ₁', v: s1, u: 'kPa', hi: 1 }, { l: 'Deviator stress at failure σ₁ − σ₃', v: s1 - s3, u: 'kPa' });
      else out.push({ l: 'Friction angle φ', v: deg(phi), unit: '°', hi: 1 }, { l: 'Cohesion c', v: c, u: 'kPa', hi: 1 });
      const ctr = (s1 + s3) / 2, R = (s1 - s3) / 2;
      out.push({ l: 'Failure plane angle from the major principal plane', v: 45 + deg(phi) / 2, unit: '°' },
        { l: 'Normal stress on the failure plane' + (v.mode === 'tx2' ? ' (test 1)' : ''), v: ctr - R * Math.sin(phi), u: 'kPa' },
        { l: 'Shear stress on the failure plane' + (v.mode === 'tx2' ? ' (test 1)' : ''), v: R * Math.cos(phi), u: 'kPa' });
      const res = { out: out };
      if (c < -1e-9) res.warn = 'The fitted cohesion is negative. The envelope is probably curved or the data are off.';
      return res;
    },
    formula:
      '<div class="eq">τ<sub>f</sub> = c + σ·tan φ</div>' +
      '<div class="eq">σ₁ = σ₃·tan²(45° + φ/2) + 2c·tan(45° + φ/2)</div>' +
      '<div class="eq">One test with c = 0: sin φ = (σ₁ − σ₃) / (σ₁ + σ₃)</div>' +
      '<div class="eq">Failure plane at θ = 45° + φ/2 from the major principal plane</div>' +
      '<p>Two triaxial tests give two equations in c and φ. Two direct shear tests give tan φ as the slope and c as the intercept of the line through the points. Use effective stresses for drained parameters (subtract the pore pressure at failure first) or total stresses for undrained parameters.</p>'
  });

  // ---------- 9. Permeability and seepage ----------
  add({
    id: 'gt-perm', cat: C,
    title: 'Permeability and seepage',
    desc: "Hydraulic conductivity from constant head and falling head tests, Darcy's law, layered soil, flow net seepage, and the critical hydraulic gradient.",
    keys: 'hydraulic conductivity permeameter constant head falling head darcy seepage velocity flow net equivalent layered quick condition boiling',
    inputs: [
      { k: 'mode', label: 'Calculation', options: [['ch', 'Constant head test'], ['fh', 'Falling head test'], ['darcy', "Darcy's law and seepage velocity"],
        ['layer', 'Equivalent k of layered soil'], ['net', 'Flow net seepage'], ['icr', 'Critical hydraulic gradient']] },
      { k: 'Qv', label: 'Volume of water collected', d: 500, unit: 'cm³', show: is('ch') },
      { k: 'Ls', label: 'Specimen length L', d: 15, unit: 'cm', show: function (v) { return v.mode === 'ch' || v.mode === 'fh'; } },
      { k: 'As', label: 'Specimen area A', d: 40, unit: 'cm²', show: function (v) { return v.mode === 'ch' || v.mode === 'fh'; } },
      { k: 'h', label: 'Constant head difference h', d: 50, unit: 'cm', show: is('ch') },
      { k: 'a', label: 'Standpipe area a', d: 1, unit: 'cm²', show: is('fh') },
      { k: 'h1', label: 'Initial head h₁', d: 80, unit: 'cm', show: is('fh') },
      { k: 'h2', label: 'Final head h₂', d: 40, unit: 'cm', show: is('fh') },
      { k: 't', label: 'Elapsed time t', d: 300, unit: 's', show: function (v) { return v.mode === 'ch' || v.mode === 'fh'; } },
      { k: 'k', label: 'Hydraulic conductivity k', d: 0.001, unit: 'cm/s', show: function (v) { return v.mode === 'darcy' || v.mode === 'net'; } },
      { k: 'i', label: 'Hydraulic gradient i', d: 0.5, unit: '', show: is('darcy') },
      { k: 'Af', label: 'Flow area A (perpendicular to flow)', u: 'A', d: [10, 100], show: is('darcy') },
      { k: 'n', label: 'Porosity n', d: 0.35, unit: '', show: is('darcy') },
      { k: 'lay', label: 'Layers, one per line: thickness, k (any consistent units)', text: true, rows: 4, d: '2, 1e-3\n3, 1e-5', show: is('layer') },
      { k: 'Hh', label: 'Total head loss H', u: 'L', d: [6, 20], show: is('net') },
      { k: 'Nf', label: 'Number of flow channels N<sub>f</sub>', d: 4, unit: '', show: is('net') },
      { k: 'Nd', label: 'Number of equipotential drops N<sub>d</sub>', d: 10, unit: '', show: is('net') },
      { k: 'Gs', label: 'Specific gravity of solids G<sub>s</sub>', d: 2.65, unit: '', show: is('icr') },
      { k: 'e', label: 'Void ratio e', d: 0.6, unit: '', show: is('icr') }
    ],
    compute: function (v, sys) {
      const kOut = function (k) { return [{ l: 'Hydraulic conductivity k', v: k, unit: 'cm/s', hi: 1 }, { l: 'k in other units', v: k * 864, u: 'kd' }]; };
      if (v.mode === 'ch') {
        if (!(v.Qv > 0 && v.Ls > 0 && v.As > 0 && v.h > 0 && v.t > 0)) return { warn: 'All test values must be greater than zero.' };
        return { out: kOut(v.Qv * v.Ls / (v.As * v.h * v.t)).concat([{ l: 'Hydraulic gradient i = h/L', v: v.h / v.Ls, unit: '' }]) };
      }
      if (v.mode === 'fh') {
        if (!(v.a > 0 && v.Ls > 0 && v.As > 0 && v.t > 0 && v.h2 > 0 && v.h1 > v.h2)) return { warn: 'All test values must be positive and h₁ must be greater than h₂.' };
        return { out: kOut(v.a * v.Ls / (v.As * v.t) * Math.log(v.h1 / v.h2)) };
      }
      if (v.mode === 'darcy') {
        if (!(v.k > 0 && v.i >= 0 && v.Af > 0 && v.n > 0 && v.n < 1)) return { warn: 'k and A must be positive and porosity must be between 0 and 1.' };
        const vd = v.k / 100 * v.i;
        return { out: [
          { l: 'Flow rate q = k·i·A', v: vd * v.Af, u: 'Q', hi: 1 },
          { l: 'Flow per day', v: vd * v.Af * 86400, u: 'vol' },
          { l: 'Discharge (Darcy) velocity v = k·i', v: vd, u: 'V' },
          { l: 'Seepage velocity v<sub>s</sub> = v/n', v: vd / v.n, u: 'V', hi: 1 }
        ] };
      }
      if (v.mode === 'layer') {
        const rows = CE.parseTable(v.lay);
        if (!rows.length || rows.some(function (r) { return r.length < 2 || !(r[0] > 0) || !(r[1] > 0); })) return { warn: 'Each line needs a positive thickness and a positive k.' };
        let H = 0, kh = 0, hk = 0;
        rows.forEach(function (r) { H += r[0]; kh += r[0] * r[1]; hk += r[0] / r[1]; });
        return { out: [
          { l: 'Total thickness', v: H, unit: '' },
          { l: 'Equivalent k, flow parallel to layers (horizontal)', v: kh / H, unit: 'same as k', hi: 1 },
          { l: 'Equivalent k, flow across layers (vertical)', v: H / hk, unit: 'same as k', hi: 1 },
          { l: 'Ratio k<sub>H</sub> / k<sub>V</sub>', v: kh / H / (H / hk), unit: '' }
        ] };
      }
      if (v.mode === 'net') {
        if (!(v.k > 0 && v.Hh > 0 && v.Nf > 0 && v.Nd > 0)) return { warn: 'All inputs must be greater than zero.' };
        const q = v.k / 100 * v.Hh * v.Nf / v.Nd; // m³/s per m
        return { out: [
          { l: 'Seepage per unit length q', v: q, u: 'q', hi: 1 },
          { l: 'Seepage per day per unit length', v: CE.fromSI(q, 'q', sys) * 86400, unit: sys === 'us' ? 'ft³/day per ft' : 'm³/day per m' },
          { l: 'Head drop per equipotential drop', v: v.Hh / v.Nd, u: 'L' }
        ] };
      }
      if (!(v.Gs > 1 && v.e > 0)) return { warn: 'G<sub>s</sub> must be greater than 1 and e greater than zero.' };
      const yw = gw(sys), icr = (v.Gs - 1) / (1 + v.e);
      return { out: [
        { l: 'Critical hydraulic gradient i<sub>cr</sub>', v: icr, unit: '', hi: 1 },
        { l: "Buoyant unit weight γ'", v: icr * yw, u: 'gam' }
      ], note: 'Factor of safety against boiling = i<sub>cr</sub> / i<sub>exit</sub>.' };
    },
    formula:
      '<div class="eq">Constant head: k = Q·L / (A·h·t)</div>' +
      '<div class="eq">Falling head: k = (a·L / (A·t))·ln(h₁ / h₂)</div>' +
      '<div class="eq">Darcy: q = k·i·A, v = k·i, v<sub>s</sub> = v / n</div>' +
      '<div class="eq">Layered soil: k<sub>H</sub> = Σ(k<sub>i</sub>h<sub>i</sub>) / Σh<sub>i</sub>, k<sub>V</sub> = Σh<sub>i</sub> / Σ(h<sub>i</sub>/k<sub>i</sub>)</div>' +
      '<div class="eq">Flow net: q = k·H·N<sub>f</sub> / N<sub>d</sub> per unit length (square elements)</div>' +
      "<div class=\"eq\">Critical gradient: i<sub>cr</sub> = γ' / γ<sub>w</sub> = (G<sub>s</sub> − 1) / (1 + e)</div>" +
      '<p>Lab test inputs are in centimeters and seconds in both unit systems, since that is how permeameter data are recorded. Laminar flow through saturated soil. The flow net equation is for isotropic soil; for anisotropic soil use k = √(k<sub>x</sub>k<sub>z</sub>) with a transformed section.</p>'
  });

  // ---------- 10. Compaction ----------
  add({
    id: 'gt-compaction', cat: C,
    title: 'Compaction and relative density',
    desc: 'Relative compaction from a field density test, the zero-air-voids dry unit weight, and relative density of granular soil.',
    keys: 'proctor relative compaction zero air voids ZAV dry unit weight relative density Dr emax emin sand cone',
    inputs: [
      { k: 'mode', label: 'Calculation', options: [['rc', 'Relative compaction'], ['zav', 'Dry unit weight at a given saturation (zero air voids)'], ['dre', 'Relative density from void ratios'], ['drg', 'Relative density from dry unit weights']] },
      { k: 'gm', label: 'Field moist unit weight γ', u: 'gam', d: [19.5, 124], show: is('rc') },
      { k: 'w', label: 'Water content w', d: 12, unit: '%', show: function (v) { return v.mode === 'rc' || v.mode === 'zav'; } },
      { k: 'gmax', label: 'Maximum dry unit weight (Proctor) γ<sub>d,max</sub>', u: 'gam', d: [18.5, 118], show: is('rc') },
      { k: 'Gs', label: 'Specific gravity of solids G<sub>s</sub>', d: 2.7, unit: '', show: is('zav') },
      { k: 'S', label: 'Degree of saturation S', d: 100, unit: '%', show: is('zav') },
      { k: 'emax', label: 'Maximum void ratio e<sub>max</sub>', d: 0.9, unit: '', show: is('dre') },
      { k: 'emin', label: 'Minimum void ratio e<sub>min</sub>', d: 0.5, unit: '', show: is('dre') },
      { k: 'e', label: 'In-place void ratio e', d: 0.65, unit: '', show: is('dre') },
      { k: 'gd', label: 'In-place dry unit weight γ<sub>d</sub>', u: 'gam', d: [16.5, 105], show: is('drg') },
      { k: 'gdmin', label: 'Minimum dry unit weight γ<sub>d,min</sub>', u: 'gam', d: [14.5, 92], show: is('drg') },
      { k: 'gdmax', label: 'Maximum dry unit weight γ<sub>d,max</sub>', u: 'gam', d: [18, 115], show: is('drg') }
    ],
    compute: function (v, sys) {
      const desc = function (D) { return D < 0 || D > 100 ? 'Outside 0 to 100%. Check the inputs.' : D < 15 ? 'Very loose' : D < 50 ? 'Loose' : D < 70 ? 'Medium dense' : D < 85 ? 'Dense' : 'Very dense'; };
      if (v.mode === 'rc') {
        if (!(v.gm > 0 && v.gmax > 0 && v.w >= 0)) return { warn: 'Unit weights must be positive and water content cannot be negative.' };
        const gd = v.gm / (1 + v.w / 100);
        return { out: [{ l: 'Field dry unit weight γ<sub>d</sub>', v: gd, u: 'gam' }, { l: 'Relative compaction R', v: 100 * gd / v.gmax, unit: '%', hi: 1 }] };
      }
      if (v.mode === 'zav') {
        if (!(v.Gs > 0 && v.w >= 0 && v.S > 0 && v.S <= 100)) return { warn: 'G<sub>s</sub> must be positive and S between 0 and 100%.' };
        const yw = gw(sys), e = v.w / 100 * v.Gs / (v.S / 100);
        return { out: [
          { l: 'Dry unit weight at this w and S', v: v.Gs * yw / (1 + e), u: 'gam', hi: 1 },
          { l: 'Void ratio e = w·G<sub>s</sub>/S', v: e, unit: '' },
          { l: 'Zero-air-voids dry unit weight (S = 100%)', v: v.Gs * yw / (1 + v.w / 100 * v.Gs), u: 'gam' }
        ] };
      }
      let D;
      if (v.mode === 'dre') {
        if (!(v.emax > v.emin && v.emin > 0)) return { warn: 'e<sub>max</sub> must be greater than e<sub>min</sub>, and both positive.' };
        D = 100 * (v.emax - v.e) / (v.emax - v.emin);
      } else {
        if (!(v.gdmax > v.gdmin && v.gdmin > 0 && v.gd > 0)) return { warn: 'γ<sub>d,max</sub> must be greater than γ<sub>d,min</sub>, and all values positive.' };
        D = 100 * (v.gd - v.gdmin) / (v.gdmax - v.gdmin) * (v.gdmax / v.gd);
      }
      return { out: [{ l: 'Relative density D<sub>r</sub>', v: D, unit: '%', hi: 1 }, { l: 'Description', t: desc(D) }] };
    },
    formula:
      '<div class="eq">γ<sub>d</sub> = γ / (1 + w), R = γ<sub>d,field</sub> / γ<sub>d,max</sub> × 100%</div>' +
      '<div class="eq">γ<sub>d</sub> = G<sub>s</sub>γ<sub>w</sub> / (1 + w·G<sub>s</sub>/S), zero air voids when S = 100%</div>' +
      '<div class="eq">D<sub>r</sub> = (e<sub>max</sub> − e) / (e<sub>max</sub> − e<sub>min</sub>) = [(γ<sub>d</sub> − γ<sub>d,min</sub>) / (γ<sub>d,max</sub> − γ<sub>d,min</sub>)]·(γ<sub>d,max</sub> / γ<sub>d</sub>)</div>' +
      '<p>Descriptions: 0 to 15% very loose, 15 to 50% loose, 50 to 70% medium dense, 70 to 85% dense, 85 to 100% very dense. Some references draw the loose and medium boundary at 35% instead of 50%.</p>'
  });

  // ---------- 11. Infinite slope ----------
  add({
    id: 'gt-slope', cat: C,
    title: 'Infinite slope stability',
    desc: 'Factor of safety of a long uniform slope sliding on a plane parallel to the surface, dry or with seepage parallel to the slope.',
    keys: 'slope stability factor of safety planar failure seepage translational slide',
    inputs: [
      { k: 'mode', label: 'Groundwater', options: [['dry', 'No seepage'], ['seep', 'Seepage parallel to the slope, water table at the surface']] },
      { k: 'beta', label: 'Slope angle β', d: 25, unit: '°' },
      { k: 'H', label: 'Depth to the failure plane H (vertical)', u: 'L', d: [3, 10] },
      { k: 'c', label: "Cohesion c'", u: 'kPa', d: [10, 200] },
      { k: 'phi', label: "Friction angle φ'", d: 30, unit: '°' },
      { k: 'gam', label: 'Soil unit weight γ', u: 'gam', d: [18, 115], show: is('dry') },
      { k: 'gsat', label: 'Saturated unit weight γ<sub>sat</sub>', u: 'gam', d: [20, 125], show: is('seep') }
    ],
    compute: function (v, sys) {
      if (!(v.beta > 0 && v.beta < 90)) return { warn: 'The slope angle must be between 0° and 90°.' };
      if (!(v.phi >= 0 && v.phi < 90) || v.c < 0 || !(v.H > 0)) return { warn: 'Check the inputs: H must be positive, c cannot be negative, and φ must be between 0° and 90°.' };
      const b = rad(v.beta), tb = Math.tan(b), tp = Math.tan(rad(v.phi)), cb2 = Math.pow(Math.cos(b), 2);
      const g = v.mode === 'dry' ? v.gam : v.gsat;
      if (!(g > 0)) return { warn: 'Unit weight must be greater than zero.' };
      const ratio = v.mode === 'dry' ? 1 : (g - gw(sys)) / g;
      if (ratio <= 0) return { warn: 'The saturated unit weight must be greater than the unit weight of water.' };
      const sn = g * v.H * cb2, tau = g * v.H * Math.cos(b) * Math.sin(b);
      const FS = v.c / tau + ratio * tp / tb;
      const out = [
        { l: 'Factor of safety', v: FS, unit: '', hi: 1 },
        { l: 'Total normal stress on the plane', v: sn, u: 'kPa' },
        { l: 'Shear stress on the plane', v: tau, u: 'kPa' }
      ];
      if (v.mode === 'seep') out.push({ l: 'Pore pressure on the plane', v: gw(sys) * v.H * cb2, u: 'kPa' });
      const d = tb - ratio * tp;
      if (v.c > 0 && d > 0) out.push({ l: 'Critical depth (FS = 1)', v: v.c / (g * cb2 * d), u: 'L' });
      const res = { out: out };
      if (FS < 1) res.warn = 'The factor of safety is below 1. The slope is not stable at this depth.';
      return res;
    },
    formula:
      "<div class=\"eq\">No seepage: FS = c' / (γ·H·cos²β·tan β) + tan φ' / tan β</div>" +
      "<div class=\"eq\">Seepage parallel to the slope: FS = c' / (γ<sub>sat</sub>·H·cos²β·tan β) + (γ' / γ<sub>sat</sub>)·tan φ' / tan β</div>" +
      "<p>H is measured vertically. γ' = γ<sub>sat</sub> − γ<sub>w</sub>. For c' = 0 the dry factor of safety is tan φ' / tan β regardless of depth, and full seepage roughly halves it.</p>"
  });

  // ---------- 12. Coulomb ----------
  add({
    id: 'gt-coulomb', cat: C,
    title: 'Coulomb earth pressure',
    desc: 'Active and passive earth pressure coefficients with wall friction, a battered wall back, and sloping backfill, plus the active force on the wall.',
    keys: 'retaining wall Ka Kp wall friction batter sloping backfill wedge active passive',
    inputs: [
      { k: 'phi', label: "Soil friction angle φ'", d: 30, unit: '°' },
      { k: 'del', label: 'Wall friction angle δ', d: 20, unit: '°' },
      { k: 'th', label: 'Wall back face angle from vertical θ', d: 0, unit: '°' },
      { k: 'al', label: 'Backfill slope angle α', d: 0, unit: '°' },
      { k: 'gam', label: 'Soil unit weight γ', u: 'gam', d: [18, 115] },
      { k: 'H', label: 'Wall height H', u: 'L', d: [5, 15] }
    ],
    compute: function (v) {
      if (!(v.phi > 0 && v.phi < 90)) return { warn: 'The friction angle must be between 0° and 90°.' };
      if (v.del < 0 || v.del > v.phi) return { warn: 'Wall friction δ must be between 0 and φ.' };
      if (v.al > v.phi) return { warn: 'The backfill slope cannot be steeper than the friction angle.' };
      if (!(v.gam > 0 && v.H > 0)) return { warn: 'γ and H must be greater than zero.' };
      const p = rad(v.phi), d = rad(v.del), t = rad(v.th), a = rad(v.al), cos = Math.cos, sin = Math.sin;
      const ra = sin(d + p) * sin(p - a) / (cos(d + t) * cos(t - a));
      if (!(ra >= 0) || cos(d + t) <= 0) return { warn: 'This geometry is outside the range of the Coulomb equation.' };
      const Ka = Math.pow(cos(p - t), 2) / (Math.pow(cos(t), 2) * cos(d + t) * Math.pow(1 + Math.sqrt(ra), 2));
      const rp = sin(p + d) * sin(p + a) / (cos(d - t) * cos(a - t));
      const dp = 1 - Math.sqrt(rp);
      const Kp = rp >= 0 && dp > 0 ? Math.pow(cos(p + t), 2) / (Math.pow(cos(t), 2) * cos(d - t) * dp * dp) : NaN;
      const Pa = 0.5 * Ka * v.gam * v.H * v.H, s = Math.sin(p);
      const out = [
        { l: 'Coulomb active coefficient K<sub>a</sub>', v: Ka, unit: '', hi: 1 },
        { l: 'Active force P<sub>a</sub> per unit length', v: Pa, u: 'Fl', hi: 1 },
        { l: 'Horizontal component of P<sub>a</sub>', v: Pa * cos(d + t), u: 'Fl' },
        { l: 'Vertical component of P<sub>a</sub>', v: Pa * sin(d + t), u: 'Fl' }
      ];
      if (isFinite(Kp)) out.push({ l: 'Coulomb passive coefficient K<sub>p</sub>', v: Kp, unit: '' });
      else out.push({ l: 'Coulomb passive coefficient K<sub>p</sub>', t: 'Not defined for this geometry' });
      out.push({ l: 'Rankine K<sub>a</sub> for comparison (level backfill)', v: (1 - s) / (1 + s), unit: '' });
      return { out: out, note: 'Coulomb K<sub>p</sub> assumes a plane failure surface and becomes unconservative when δ is more than about φ/3. Use log-spiral values in that case.' };
    },
    formula:
      "<div class=\"eq\">K<sub>a</sub> = cos²(φ' − θ) / { cos²θ·cos(δ + θ)·[1 + √( sin(δ + φ')·sin(φ' − α) / (cos(δ + θ)·cos(θ − α)) )]² }</div>" +
      "<div class=\"eq\">K<sub>p</sub> = cos²(φ' + θ) / { cos²θ·cos(δ − θ)·[1 − √( sin(φ' + δ)·sin(φ' + α) / (cos(δ − θ)·cos(α − θ)) )]² }</div>" +
      '<div class="eq">P<sub>a</sub> = ½·K<sub>a</sub>·γ·H²</div>' +
      "<p>θ is the tilt of the wall's back face from vertical, positive when the face leans away from the backfill at the top (the backfill rests on the wall). P<sub>a</sub> acts at H/3 above the base, inclined at δ to the normal of the wall face, so its angle from horizontal is δ + θ. Cohesionless backfill, no groundwater. With δ = θ = α = 0 the result equals Rankine.</p>"
  });

  // ---------- 13. General bearing capacity (Meyerhof) ----------
  add({
    id: 'gt-bearing', cat: C,
    title: 'General bearing capacity (Meyerhof)',
    desc: 'Bearing capacity of a shallow footing with Meyerhof shape, depth, and load inclination factors and a water table correction.',
    keys: 'shallow foundation footing meyerhof shape depth inclination factors water table Nc Nq Ngamma allowable',
    inputs: [
      { k: 's', label: 'Footing shape', options: [['sq', 'Square'], ['strip', 'Strip (continuous)'], ['rect', 'Rectangular'], ['circ', 'Circular']] },
      { k: 'B', label: 'Width or diameter B', u: 'L', d: [2, 6] },
      { k: 'Lr', label: 'Length L', u: 'L', d: [3, 9], show: function (v) { return v.s === 'rect'; } },
      { k: 'Df', label: 'Embedment depth D<sub>f</sub>', u: 'L', d: [1, 3] },
      { k: 'c', label: "Cohesion c'", u: 'kPa', d: [10, 200] },
      { k: 'phi', label: "Friction angle φ'", d: 30, unit: '°' },
      { k: 'gam', label: 'Soil unit weight γ (above the water table)', u: 'gam', d: [18, 115] },
      { k: 'gsat', label: 'Saturated unit weight γ<sub>sat</sub>', u: 'gam', d: [20, 125] },
      { k: 'Dw', label: 'Depth to water table (large if none)', u: 'L', d: [100, 300] },
      { k: 'inc', label: 'Load inclination from vertical', d: 0, unit: '°' },
      { k: 'FS', label: 'Factor of safety', d: 3, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.B > 0 && v.gam > 0 && v.gsat > 0 && v.FS > 0) || v.Df < 0 || v.c < 0 || v.Dw < 0) return { warn: 'Check the inputs: B, γ, and FS must be positive, and depths and cohesion cannot be negative.' };
      if (!(v.phi >= 0 && v.phi <= 50)) return { warn: 'The friction angle must be between 0° and 50°.' };
      if (v.s === 'rect' && !(v.Lr >= v.B)) return { warn: 'L must be at least as large as B.' };
      if (!(v.inc >= 0 && v.inc < 90)) return { warn: 'The load inclination must be between 0° and 90°.' };
      const p = rad(v.phi), Kp = Math.pow(Math.tan(Math.PI / 4 + p / 2), 2);
      let Nq = 1, Nc = Math.PI + 2, Ng = 0;
      if (v.phi > 0) { Nq = Math.exp(Math.PI * Math.tan(p)) * Kp; Nc = (Nq - 1) / Math.tan(p); Ng = (Nq - 1) * Math.tan(1.4 * p); }
      const BL = v.s === 'strip' ? 0 : (v.s === 'rect' ? v.B / v.Lr : 1), big = v.phi >= 10;
      const sc = 1 + 0.2 * Kp * BL, sq = big ? 1 + 0.1 * Kp * BL : 1;
      const dc = 1 + 0.2 * Math.sqrt(Kp) * v.Df / v.B, dq = big ? 1 + 0.1 * Math.sqrt(Kp) * v.Df / v.B : 1;
      const ic = Math.pow(1 - v.inc / 90, 2), ig = v.phi > 0 ? (v.inc < v.phi ? Math.pow(1 - v.inc / v.phi, 2) : 0) : 1;
      const gb = v.gsat - gw(sys);
      let q, g2, wt;
      if (v.Dw <= v.Df) { q = v.gam * v.Dw + gb * (v.Df - v.Dw); g2 = gb; wt = 'At or above the footing base'; }
      else if (v.Dw < v.Df + v.B) { q = v.gam * v.Df; g2 = gb + (v.Dw - v.Df) / v.B * (v.gam - gb); wt = 'Within B below the base'; }
      else { q = v.gam * v.Df; g2 = v.gam; wt = 'Deeper than B below the base (no effect)'; }
      if (gb <= 0) return { warn: 'The saturated unit weight must be greater than the unit weight of water.' };
      const t1 = v.c * Nc * sc * dc * ic, t2 = q * Nq * sq * dq * ic, t3 = 0.5 * g2 * v.B * Ng * sq * dq * ig;
      const qu = t1 + t2 + t3, qa = qu / v.FS;
      const out = [
        { l: 'N<sub>c</sub>, N<sub>q</sub>, N<sub>γ</sub>', t: fmt(Nc) + ', ' + fmt(Nq) + ', ' + fmt(Ng) },
        { l: 'Shape factors s<sub>c</sub>, s<sub>q</sub> = s<sub>γ</sub>', t: fmt(sc) + ', ' + fmt(sq) },
        { l: 'Depth factors d<sub>c</sub>, d<sub>q</sub> = d<sub>γ</sub>', t: fmt(dc) + ', ' + fmt(dq) },
        { l: 'Inclination factors i<sub>c</sub> = i<sub>q</sub>, i<sub>γ</sub>', t: fmt(ic) + ', ' + fmt(ig) },
        { l: 'Water table', t: wt },
        { l: 'Effective surcharge q at the base', v: q, u: 'kPa' },
        { l: 'Unit weight used in the N<sub>γ</sub> term', v: g2, u: 'gam' },
        { l: 'Cohesion term', v: t1, u: 'kPa' }, { l: 'Surcharge term', v: t2, u: 'kPa' }, { l: 'Unit weight term', v: t3, u: 'kPa' },
        { l: 'Ultimate bearing capacity q<sub>ult</sub>', v: qu, u: 'kPa', hi: 1 },
        { l: 'Allowable bearing capacity q<sub>ult</sub>/FS', v: qa, u: 'kPa', hi: 1 }
      ];
      if (v.s === 'strip') out.push({ l: 'Allowable load per unit length', v: qa * v.B, u: 'w' });
      else out.push({ l: 'Allowable total load', v: qa * (v.s === 'circ' ? Math.PI * v.B * v.B / 4 : v.B * (v.s === 'rect' ? v.Lr : v.B)), u: 'F' });
      return { out: out };
    },
    formula:
      "<div class=\"eq\">q<sub>ult</sub> = c'N<sub>c</sub>s<sub>c</sub>d<sub>c</sub>i<sub>c</sub> + qN<sub>q</sub>s<sub>q</sub>d<sub>q</sub>i<sub>q</sub> + ½γBN<sub>γ</sub>s<sub>γ</sub>d<sub>γ</sub>i<sub>γ</sub></div>" +
      "<div class=\"eq\">N<sub>q</sub> = e<sup>π·tan φ'</sup>·tan²(45° + φ'/2), N<sub>c</sub> = (N<sub>q</sub> − 1)·cot φ', N<sub>γ</sub> = (N<sub>q</sub> − 1)·tan(1.4φ')</div>" +
      "<div class=\"eq\">K<sub>p</sub> = tan²(45° + φ'/2): s<sub>c</sub> = 1 + 0.2K<sub>p</sub>B/L, s<sub>q</sub> = s<sub>γ</sub> = 1 + 0.1K<sub>p</sub>B/L</div>" +
      '<div class="eq">d<sub>c</sub> = 1 + 0.2√K<sub>p</sub>·D<sub>f</sub>/B, d<sub>q</sub> = d<sub>γ</sub> = 1 + 0.1√K<sub>p</sub>·D<sub>f</sub>/B</div>' +
      "<div class=\"eq\">i<sub>c</sub> = i<sub>q</sub> = (1 − β/90°)², i<sub>γ</sub> = (1 − β/φ')²</div>" +
      "<p>All bearing capacity, shape, depth, and inclination factors are Meyerhof's (1963). His s<sub>q</sub>, s<sub>γ</sub>, d<sub>q</sub>, and d<sub>γ</sub> expressions apply for φ' of 10° or more and are taken as 1 below that, which is exact only at φ' = 0. N<sub>c</sub> = 5.14 when φ' = 0. Square and circular footings use B/L = 1. Hansen and Vesic factors give somewhat different answers, so match the method your course uses.</p>" +
      "<p>Water table: at or above the base, q uses γ' below the water and the last term uses γ'. Between the base and a depth B below it, the last term uses γ' + (d/B)(γ − γ') where d is the depth of the water table below the base. Deeper than B, there is no correction. γ' = γ<sub>sat</sub> − γ<sub>w</sub>.</p>"
  });

  // ---------- 14. Elastic settlement ----------
  add({
    id: 'gt-elastic', cat: C,
    title: 'Elastic settlement of a footing',
    desc: 'Immediate settlement of a uniformly loaded footing on an elastic half-space, at the center, corner or edge, and on average.',
    keys: 'immediate settlement elastic modulus poisson ratio influence factor flexible rigid footing',
    inputs: [
      { k: 's', label: 'Footing shape', options: [['rect', 'Rectangular or square'], ['circ', 'Circular']] },
      { k: 'q', label: 'Net applied pressure q', u: 'kPa', d: [150, 3000] },
      { k: 'B', label: 'Width or diameter B', u: 'L', d: [2, 6] },
      { k: 'Lr', label: 'Length L', u: 'L', d: [2, 6], show: function (v) { return v.s === 'rect'; } },
      { k: 'Es', label: 'Soil modulus of elasticity E<sub>s</sub>', u: 'kPa', d: [20000, 400000] },
      { k: 'mu', label: "Poisson's ratio μ", d: 0.3, unit: '' }
    ],
    compute: function (v) {
      if (!(v.q > 0 && v.B > 0 && v.Es > 0)) return { warn: 'q, B, and E<sub>s</sub> must be greater than zero.' };
      if (!(v.mu >= 0 && v.mu <= 0.5)) return { warn: "Poisson's ratio must be between 0 and 0.5." };
      const k = v.q * v.B * (1 - v.mu * v.mu) / v.Es * 1000; // mm per unit influence factor
      if (v.s === 'circ') {
        return { out: [
          { l: 'Settlement at the center (flexible), I = 1.00', v: k, u: 'mm', hi: 1 },
          { l: 'Settlement at the edge (flexible), I = 2/π', v: k * 2 / Math.PI, u: 'mm' },
          { l: 'Average settlement (flexible), I = 0.85', v: k * 8 / (3 * Math.PI), u: 'mm' },
          { l: 'Rigid footing, I = π/4', v: k * Math.PI / 4, u: 'mm', hi: 1 }
        ] };
      }
      if (!(v.Lr >= v.B)) return { warn: 'L must be at least as large as B.' };
      const m = v.Lr / v.B, r = Math.sqrt(m * m + 1);
      const Ic = (m * Math.log((1 + r) / m) + Math.log(m + r)) / Math.PI;
      return { out: [
        { l: 'L/B', v: m, unit: '' },
        { l: 'Influence factor at a corner', v: Ic, unit: '' },
        { l: 'Influence factor at the center', v: 2 * Ic, unit: '' },
        { l: 'Settlement at a corner (flexible)', v: k * Ic, u: 'mm' },
        { l: 'Settlement at the center (flexible)', v: k * 2 * Ic, u: 'mm', hi: 1 },
        { l: 'Average settlement (flexible, approximate)', v: k * 2 * Ic * 0.848, u: 'mm' }
      ], note: 'A rigid footing settles uniformly by a little less than the flexible average. Published rigid factors vary between references, so none is given here for rectangles.' };
    },
    formula:
      '<div class="eq">S<sub>e</sub> = q·B·(1 − μ²)·I / E<sub>s</sub></div>' +
      '<div class="eq">Rectangle corner, m = L/B: I = (1/π)·{ m·ln[(1 + √(m² + 1)) / m] + ln[m + √(m² + 1)] }</div>' +
      '<p>The center factor is twice the corner factor (1.12 for a square). The average is taken as 0.848 times the center value, which is exact for a square (0.95) and approximate for other rectangles. Circle: I = 1.0 at the center, 2/π at the edge, 8/3π on average, and π/4 for a rigid footing.</p>' +
      '<p>Homogeneous elastic soil of great depth, load at the surface. No correction for embedment or for a rigid layer at shallow depth, both of which reduce the settlement.</p>'
  });

  // ---------- 15. Retaining wall stability ----------
  add({
    id: 'gt-wall', cat: C,
    title: 'Cantilever retaining wall stability',
    desc: 'Factors of safety against overturning and sliding, and the base pressure, for a cantilever wall with level backfill.',
    keys: 'retaining wall overturning sliding eccentricity bearing pressure middle third kern stem heel toe',
    inputs: [
      { k: 'H', label: 'Total height H (bottom of base to top of backfill)', u: 'L', d: [6, 20] },
      { k: 'B', label: 'Base width B', u: 'L', d: [3.6, 12] },
      { k: 'tb', label: 'Base slab thickness', u: 'L', d: [0.6, 2] },
      { k: 'ts', label: 'Stem thickness (uniform)', u: 'L', d: [0.4, 1.5] },
      { k: 'lt', label: 'Toe length (front of stem to toe)', u: 'L', d: [0.9, 3] },
      { k: 'phi', label: "Backfill friction angle φ'", d: 30, unit: '°' },
      { k: 'gam', label: 'Backfill unit weight γ', u: 'gam', d: [18, 115] },
      { k: 'q', label: 'Surcharge on the backfill', u: 'kPa', d: [0, 0] },
      { k: 'gc', label: 'Concrete unit weight', u: 'gam', d: [23.6, 150] },
      { k: 'db', label: 'Base friction angle δ<sub>b</sub>', d: 28, unit: '°' }
    ],
    compute: function (v, sys) {
      const heel = v.B - v.lt - v.ts, hs = v.H - v.tb;
      if (!(v.H > 0 && v.B > 0 && v.tb > 0 && v.ts > 0 && v.gam > 0 && v.gc > 0) || v.lt < 0 || v.q < 0) return { warn: 'Dimensions and unit weights must be greater than zero.' };
      if (heel < 0) return { warn: 'The toe and stem are wider than the base. Check B, the toe length, and the stem thickness.' };
      if (hs <= 0) return { warn: 'The base slab is thicker than the wall is tall.' };
      if (!(v.phi > 0 && v.phi < 90 && v.db > 0 && v.db < 90)) return { warn: 'Friction angles must be between 0° and 90°.' };
      const s = Math.sin(rad(v.phi)), Ka = (1 - s) / (1 + s);
      const P1 = 0.5 * Ka * v.gam * v.H * v.H, P2 = Ka * v.q * v.H, Mo = P1 * v.H / 3 + P2 * v.H / 2;
      const parts = [
        ['Stem', v.ts * hs * v.gc, v.lt + v.ts / 2],
        ['Base slab', v.B * v.tb * v.gc, v.B / 2],
        ['Soil over the heel', heel * hs * v.gam, v.lt + v.ts + heel / 2]
      ];
      let V = 0, Mr = 0;
      parts.forEach(function (p) { V += p[1]; Mr += p[1] * p[2]; });
      const xb = (Mr - Mo) / V, e = v.B / 2 - xb;
      let qmax, qmin;
      if (Math.abs(e) <= v.B / 6) { qmax = V / v.B * (1 + 6 * Math.abs(e) / v.B); qmin = V / v.B * (1 - 6 * Math.abs(e) / v.B); }
      else { qmax = xb > 0 && e > 0 ? 2 * V / (3 * xb) : NaN; qmin = 0; }
      const FSo = Mr / Mo, FSs = V * Math.tan(rad(v.db)) / (P1 + P2);
      const mu = sys === 'us' ? 'kip·ft per ft' : 'kN·m per m';
      const mv = function (x) { return CE.fromSI(x, 'F', sys); }; // length units cancel
      const res = { out: [
        { l: 'Rankine K<sub>a</sub>', v: Ka, unit: '' },
        { l: 'Horizontal active force', v: P1 + P2, u: 'w' },
        { l: 'Overturning moment about the toe', v: mv(Mo), unit: mu },
        { l: 'Total vertical load ΣV', v: V, u: 'w' },
        { l: 'Resisting moment about the toe', v: mv(Mr), unit: mu },
        { l: 'Factor of safety against overturning', v: FSo, unit: '', hi: 1 },
        { l: 'Factor of safety against sliding', v: FSs, unit: '', hi: 1 },
        { l: 'Resultant location from the toe', v: xb, u: 'L' },
        { l: 'Eccentricity e', v: e, u: 'L' },
        { l: 'B/6 (middle third limit)', v: v.B / 6, u: 'L' },
        { l: 'Maximum base pressure (at the toe)', v: qmax, u: 'kPa', hi: 1 },
        { l: 'Minimum base pressure (at the heel)', v: qmin, u: 'kPa' }
      ] };
      res.html = CE.tbl(['Part', 'Weight (' + CE.ul('w', sys) + ')', 'Arm from toe (' + CE.ul('L', sys) + ')', 'Moment (' + mu + ')'],
        parts.map(function (p) { return [p[0], fmt(CE.fromSI(p[1], 'w', sys)), fmt(CE.fromSI(p[2], 'L', sys)), fmt(mv(p[1] * p[2]))]; }), 1);
      const w = [];
      if (FSo < 2) w.push('overturning factor of safety is below the usual minimum of 2');
      if (FSs < 1.5) w.push('sliding factor of safety is below the usual minimum of 1.5');
      if (Math.abs(e) > v.B / 6) w.push('the resultant is outside the middle third, so part of the base lifts off');
      if (w.length) res.warn = 'Check: ' + w.join('; ') + '.';
      return res;
    },
    formula:
      "<div class=\"eq\">K<sub>a</sub> = (1 − sin φ') / (1 + sin φ'), P<sub>a</sub> = ½K<sub>a</sub>γH² at H/3, plus K<sub>a</sub>qH at H/2</div>" +
      '<div class="eq">FS<sub>overturning</sub> = ΣM<sub>R</sub> / ΣM<sub>O</sub>, FS<sub>sliding</sub> = ΣV·tan δ<sub>b</sub> / P<sub>a</sub></div>' +
      '<div class="eq">e = B/2 − (ΣM<sub>R</sub> − ΣM<sub>O</sub>) / ΣV, q<sub>max,min</sub> = (ΣV/B)(1 ± 6e/B)</div>' +
      '<p>Per unit length of wall, moments about the toe. Vertical loads are the stem, the base slab, and the soil over the heel. Rankine pressure acts on the vertical plane through the heel over the full height H, with level backfill and no groundwater. Left out on the safe side: passive resistance in front of the toe, soil over the toe, base adhesion, and the weight of the surcharge over the heel. When e is larger than B/6 the pressure is triangular with q<sub>max</sub> = 2ΣV / (3x̄), where x̄ is the resultant distance from the toe. Typical minimums are 2 for overturning and 1.5 for sliding.</p>'
  });

  // ---------- 16. Single pile ----------
  add({
    id: 'gt-pile', cat: C,
    title: 'Single pile axial capacity',
    desc: 'Static capacity of one pile in uniform clay (α method) or sand (β method): skin friction, end bearing, and allowable load.',
    keys: 'deep foundation pile skin friction end bearing alpha method beta method adhesion driven pile capacity',
    inputs: [
      { k: 'soil', label: 'Soil', options: [['clay', 'Clay, undrained (α method)'], ['sand', 'Sand, drained (β method)']] },
      { k: 'shape', label: 'Pile section', options: [['c', 'Circular'], ['s', 'Square']] },
      { k: 'D', label: 'Diameter or width D', u: 'mm', d: [400, 16] },
      { k: 'L', label: 'Embedded length L', u: 'L', d: [15, 50] },
      { k: 'cu', label: 'Undrained shear strength c<sub>u</sub>', u: 'kPa', d: [50, 1000], show: function (v) { return v.soil === 'clay'; } },
      { k: 'asrc', label: 'Adhesion factor α', options: [['api', 'API correlation'], ['user', 'Enter α']], show: function (v) { return v.soil === 'clay'; } },
      { k: 'alpha', label: 'α', d: 0.6, unit: '', show: function (v) { return v.soil === 'clay' && v.asrc === 'user'; } },
      { k: 'sav', label: "Average vertical effective stress along the shaft σ'<sub>v,avg</sub>", u: 'kPa', d: [75, 1500], show: function (v) { return v.soil === 'sand' || v.asrc === 'api'; } },
      { k: 'K', label: 'Lateral earth pressure coefficient K', d: 1, unit: '', show: function (v) { return v.soil === 'sand'; } },
      { k: 'del', label: 'Pile-soil friction angle δ', d: 25, unit: '°', show: function (v) { return v.soil === 'sand'; } },
      { k: 'stip', label: "Vertical effective stress at the tip σ'<sub>v,tip</sub>", u: 'kPa', d: [150, 3000], show: function (v) { return v.soil === 'sand'; } },
      { k: 'Nq', label: 'End bearing factor N<sub>q</sub>', d: 40, unit: '', show: function (v) { return v.soil === 'sand'; } },
      { k: 'FS', label: 'Factor of safety', d: 2.5, unit: '' }
    ],
    compute: function (v) {
      const D = v.D / 1000;
      if (!(D > 0 && v.L > 0 && v.FS > 0)) return { warn: 'D, L, and the factor of safety must be greater than zero.' };
      const p = v.shape === 'c' ? Math.PI * D : 4 * D, Ap = v.shape === 'c' ? Math.PI * D * D / 4 : D * D;
      let fs, qp, extra;
      if (v.soil === 'clay') {
        if (!(v.cu > 0)) return { warn: 'c<sub>u</sub> must be greater than zero.' };
        let al = v.alpha;
        if (v.asrc === 'api') {
          if (!(v.sav > 0)) return { warn: 'The average effective stress must be greater than zero.' };
          const psi = v.cu / v.sav;
          al = Math.min(1, psi <= 1 ? 0.5 * Math.pow(psi, -0.5) : 0.5 * Math.pow(psi, -0.25));
        } else if (!(al > 0 && al <= 1.5)) return { warn: 'α should be between 0 and about 1.' };
        fs = al * v.cu; qp = 9 * v.cu;
        extra = [{ l: 'Adhesion factor α', v: al, unit: '' }];
      } else {
        if (!(v.K > 0 && v.del > 0 && v.del < 90 && v.sav > 0 && v.stip > 0 && v.Nq > 0)) return { warn: 'K, δ, the effective stresses, and N<sub>q</sub> must be greater than zero.' };
        const beta = v.K * Math.tan(rad(v.del));
        fs = beta * v.sav; qp = v.Nq * v.stip;
        extra = [{ l: 'β = K·tan δ', v: beta, unit: '' }];
      }
      const Qs = fs * p * v.L, Qp = qp * Ap;
      return { out: extra.concat([
        { l: 'Unit skin friction f<sub>s</sub>', v: fs, u: 'kPa' },
        { l: 'Unit end bearing q<sub>p</sub>', v: qp, u: 'kPa' },
        { l: 'Skin friction capacity Q<sub>s</sub>', v: Qs, u: 'F' },
        { l: 'End bearing capacity Q<sub>p</sub>', v: Qp, u: 'F' },
        { l: 'Ultimate capacity Q<sub>ult</sub>', v: Qs + Qp, u: 'F', hi: 1 },
        { l: 'Allowable load Q<sub>ult</sub>/FS', v: (Qs + Qp) / v.FS, u: 'F', hi: 1 }
      ]) };
    },
    formula:
      '<div class="eq">Q<sub>ult</sub> = Q<sub>s</sub> + Q<sub>p</sub> = f<sub>s</sub>·p·L + q<sub>p</sub>·A<sub>p</sub></div>' +
      '<div class="eq">Clay: f<sub>s</sub> = α·c<sub>u</sub>, q<sub>p</sub> = 9c<sub>u</sub></div>' +
      "<div class=\"eq\">API α: ψ = c<sub>u</sub>/σ'<sub>v</sub>, α = 0.5ψ<sup>−0.5</sup> for ψ ≤ 1, α = 0.5ψ<sup>−0.25</sup> for ψ &gt; 1, α ≤ 1</div>" +
      "<div class=\"eq\">Sand: f<sub>s</sub> = β·σ'<sub>v,avg</sub> with β = K·tan δ, q<sub>p</sub> = N<sub>q</sub>·σ'<sub>v,tip</sub></div>" +
      "<p>One uniform soil layer with average values along the shaft. The α correlation is the API RP 2A one, applied here with the average effective stress. Many textbooks give α from a chart of c<sub>u</sub> instead, so enter that value directly if your course uses one. For sand, you supply K, δ, and N<sub>q</sub> from your course tables, because they depend on the pile type and the method (Meyerhof, Vesic, Coyle and Castello and others differ widely). No limiting values of f<sub>s</sub> or q<sub>p</sub> are applied, and pile weight and group effects are ignored.</p>"
  });
})();
