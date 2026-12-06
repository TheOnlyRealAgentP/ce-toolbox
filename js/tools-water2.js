// Water resources, part 2: fluid mechanics, pipe systems, pumps, open channels,
// hydrology, and groundwater. All ids start with "wr-".
(function () {
  'use strict';
  const add = CE.add, g = CE.g, gw = CE.gw, fmt = CE.fmt, tbl = CE.tbl, bisect = CE.bisect;
  const C = 'Water resources';
  const us = function (s) { return s === 'us'; };
  const U = function (l, v, u, hi) { return { l: l, v: v, u: u, hi: hi }; };
  const N = function (l, v, unit, hi) { return { l: l, v: v, unit: unit || '', hi: hi }; };
  const T = function (l, t, hi) { return { l: l, t: t, hi: hi }; };
  const allNum = function (rows, n) {
    return rows.length > 0 && rows.every(function (r) { return r.length >= n && r.every(isFinite); });
  };

  // Channel section geometry. shape: rect, trap, circ.
  function section(shape, b, z, D) {
    if (shape === 'circ') {
      const th = function (y) { return 2 * Math.acos(Math.max(-1, Math.min(1, 1 - 2 * y / D))); };
      return {
        A: function (y) { const t = th(y); return D * D / 8 * (t - Math.sin(t)); },
        P: function (y) { return D * th(y) / 2; },
        T: function (y) { return D * Math.sin(th(y) / 2); },
        ymax: D * 0.99999
      };
    }
    const zz = shape === 'rect' ? 0 : z;
    return {
      A: function (y) { return (b + zz * y) * y; },
      P: function (y) { return b + 2 * y * Math.sqrt(1 + zz * zz); },
      T: function (y) { return b + 2 * zz * y; },
      ymax: 1000
    };
  }
  function critDepth(Q, s, G) {
    return bisect(function (y) { return Q * Q * s.T(y) / (G * Math.pow(s.A(y), 3)) - 1; }, 1e-6, s.ymax);
  }
  function interp(x, xs, ys) {
    if (x <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) {
      if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
    }
    return ys[ys.length - 1];
  }

  // ---------------------------------------------------------------- Fluid mechanics

  add({
    id: 'wr-energy', cat: C,
    title: 'Energy equation (Bernoulli with pump and losses)',
    desc: 'Energy balance between two points in a pipe system. Solve for the downstream pressure, the pump head, or the head loss.',
    keys: 'bernoulli energy grade line head pump turbine pressure velocity elevation fluid mechanics',
    inputs: [
      { k: 'solve', label: 'Solve for', options: [['p2', 'Pressure at point 2'], ['hp', 'Pump head'], ['hl', 'Head loss']] },
      { k: 'p1', label: 'Pressure p₁', u: 'pres', d: [200, 30] },
      { k: 'V1', label: 'Velocity V₁', u: 'V', d: [2, 6] },
      { k: 'z1', label: 'Elevation z₁', u: 'L', d: [0, 0] },
      { k: 'p2', label: 'Pressure p₂', u: 'pres', d: [250, 35], show: function (v) { return v.solve !== 'p2'; } },
      { k: 'V2', label: 'Velocity V₂', u: 'V', d: [3, 10] },
      { k: 'z2', label: 'Elevation z₂', u: 'L', d: [5, 15] },
      { k: 'hp', label: 'Pump head h<sub>p</sub>', u: 'L', d: [20, 60], show: function (v) { return v.solve !== 'hp'; } },
      { k: 'ht', label: 'Turbine head h<sub>t</sub>', u: 'L', d: [0, 0] },
      { k: 'hl', label: 'Head loss h<sub>L</sub>', u: 'L', d: [4, 12], show: function (v) { return v.solve !== 'hl'; } },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.gam > 0)) return { warn: 'Unit weight must be greater than zero.' };
      const H1 = v.p1 / v.gam + v.V1 * v.V1 / (2 * G) + v.z1, vh2 = v.V2 * v.V2 / (2 * G);
      const out = [U('Total head at point 1', H1, 'L')];
      const res = { out: out };
      if (v.solve === 'p2') {
        const p2 = v.gam * (H1 + v.hp - v.ht - v.hl - vh2 - v.z2);
        out.push(U('Pressure p₂', p2, 'pres', 1), U('Pressure head p₂/γ', p2 / v.gam, 'L'), U('Total head at point 2', p2 / v.gam + vh2 + v.z2, 'L'));
      } else if (v.solve === 'hp') {
        const H2 = v.p2 / v.gam + vh2 + v.z2, hp = H2 + v.ht + v.hl - H1;
        out.push(U('Total head at point 2', H2, 'L'), U('Pump head h<sub>p</sub>', hp, 'L', 1));
        if (hp < 0) res.warn = 'The pump head is negative. No pump is needed: the system has that much head to spare (or a turbine could take it).';
      } else {
        const H2 = v.p2 / v.gam + vh2 + v.z2, hl = H1 + v.hp - v.ht - H2;
        out.push(U('Total head at point 2', H2, 'L'), U('Head loss h<sub>L</sub>', hl, 'L', 1));
        if (hl < 0) res.warn = 'The head loss is negative, which is not possible for flow from 1 to 2. Check the inputs or the flow direction.';
      }
      out.push(U('Velocity head at 1', v.V1 * v.V1 / (2 * G), 'L'), U('Velocity head at 2', vh2, 'L'));
      return res;
    },
    formula:
      '<div class="eq">p₁/γ + V₁²/2g + z₁ + h<sub>p</sub> = p₂/γ + V₂²/2g + z₂ + h<sub>t</sub> + h<sub>L</sub></div>' +
      '<p>Steady incompressible flow from point 1 to point 2, with kinetic energy correction factors taken as 1. Pressures are gauge. Set the velocity to zero at a reservoir surface.</p>'
  });

  add({
    id: 'wr-manometer', cat: C,
    title: 'Manometers and pressure head',
    desc: 'Convert a pressure to a head of any fluid, or find the pressure from a U-tube or differential manometer reading.',
    keys: 'pressure head piezometer u-tube differential manometer mercury specific gravity fluid statics',
    inputs: [
      { k: 'mode', label: 'Calculation', options: [['head', 'Pressure to head'], ['utube', 'U-tube manometer, open to the air'], ['diff', 'Differential manometer']] },
      { k: 'p', label: 'Pressure p', u: 'pres', d: [50, 10], show: function (v) { return v.mode === 'head'; } },
      { k: 'sg', label: 'Specific gravity of the pipe fluid', d: 1, unit: '' },
      { k: 'sgm', label: 'Specific gravity of the gauge fluid', d: 13.6, unit: '', show: function (v) { return v.mode !== 'head'; } },
      { k: 'h1', label: 'Pipe center above the interface h₁', u: 'mm', d: [200, 8], show: function (v) { return v.mode === 'utube'; } },
      { k: 'h2', label: 'Gauge fluid deflection h', u: 'mm', d: [300, 12], show: function (v) { return v.mode !== 'head'; } }
    ],
    compute: function (v, sys) {
      const yw = gw(sys);
      if (!(v.sg > 0)) return { warn: 'Specific gravity must be greater than zero.' };
      if (v.mode === 'head') {
        const hw = v.p / yw;
        return { out: [U('Head of the pipe fluid', hw / v.sg, 'L', 1), U('Head of water', hw, 'L'), U('Head of mercury (SG 13.6)', hw / 13.6 * 1000, 'mm')] };
      }
      if (!(v.sgm > 0)) return { warn: 'Specific gravity must be greater than zero.' };
      if (v.mode === 'utube') {
        const p = yw * (v.sgm * v.h2 - v.sg * v.h1) / 1000;
        return { out: [U('Gauge pressure at the pipe center', p, 'pres', 1), U('As head of the pipe fluid', p / (yw * v.sg), 'L')] };
      }
      const dp = yw * v.h2 / 1000 * (v.sgm - v.sg);
      return { out: [U('Pressure difference p<sub>A</sub> − p<sub>B</sub>', dp, 'pres', 1), U('As head of the pipe fluid', dp / (yw * v.sg), 'L')],
        warn: v.sgm <= v.sg ? 'The gauge fluid should be heavier than the pipe fluid for this arrangement.' : undefined };
    },
    formula:
      '<div class="eq">Head: h = p / (SG·γ<sub>w</sub>)</div>' +
      '<div class="eq">U-tube: p<sub>A</sub> = γ<sub>w</sub>(SG<sub>m</sub>·h − SG·h₁)</div>' +
      '<div class="eq">Differential: p<sub>A</sub> − p<sub>B</sub> = γ<sub>w</sub>·h·(SG<sub>m</sub> − SG)</div>' +
      '<p>U-tube: the pipe center is h₁ above the fluid interface in the near leg, and the gauge fluid stands h above that interface in the open leg. Differential: both taps are at the same elevation and carry the same fluid, and h is the gauge fluid deflection (higher on the B side).</p>'
  });

  add({
    id: 'wr-buoyancy', cat: C,
    title: 'Buoyancy and flotation',
    desc: 'Buoyant force and apparent weight of a submerged object, or the draft and stability of a rectangular barge.',
    keys: 'archimedes buoyant force draft metacentric height stability floating barge specific gravity',
    inputs: [
      { k: 'mode', label: 'Calculation', options: [['sub', 'Submerged object'], ['barge', 'Rectangular barge']] },
      { k: 'W', label: 'Weight in air W', u: 'N', d: [500, 100], show: function (v) { return v.mode === 'sub'; } },
      { k: 'Vol', label: 'Volume of the object', u: 'vol', d: [0.02, 0.6], show: function (v) { return v.mode === 'sub'; } },
      { k: 'Lb', label: 'Barge length', u: 'L', d: [20, 60], show: function (v) { return v.mode === 'barge'; } },
      { k: 'B', label: 'Barge width (beam) B', u: 'L', d: [6, 20], show: function (v) { return v.mode === 'barge'; } },
      { k: 'H', label: 'Hull depth', u: 'L', d: [3, 10], show: function (v) { return v.mode === 'barge'; } },
      { k: 'Wb', label: 'Total weight', u: 'F', d: [1500, 300], show: function (v) { return v.mode === 'barge'; } },
      { k: 'KG', label: 'Center of gravity above the keel', u: 'L', d: [1.5, 5], show: function (v) { return v.mode === 'barge'; } },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      if (!(v.gam > 0)) return { warn: 'Unit weight must be greater than zero.' };
      if (v.mode === 'sub') {
        if (!(v.W > 0 && v.Vol > 0)) return { warn: 'Weight and volume must be greater than zero.' };
        const FB = v.gam * v.Vol * 1000, sg = v.W / (gw(sys) * v.Vol * 1000);
        const out = [U('Buoyant force when fully submerged', FB, 'N', 1), U('Apparent (submerged) weight', v.W - FB, 'N', 1),
          N('Specific gravity of the object', sg), T('Behavior', v.W > FB ? 'Sinks' : 'Floats')];
        if (v.W <= FB) out.push(N('Share of volume submerged when floating', 100 * v.W / FB, '%'));
        return { out: out };
      }
      if (!(v.Lb > 0 && v.B > 0 && v.H > 0 && v.Wb > 0)) return { warn: 'Dimensions and weight must be greater than zero.' };
      const d = v.Wb / (v.gam * v.Lb * v.B), BM = v.B * v.B / (12 * d), GM = d / 2 + BM - v.KG;
      const res = { out: [U('Draft', d, 'L', 1), U('Freeboard', v.H - d, 'L'), U('Center of buoyancy above keel KB', d / 2, 'L'),
        U('Metacentric radius BM', BM, 'L'), U('Metacentric height GM', GM, 'L', 1), T('Stability in roll', GM > 0 ? 'Stable (GM > 0)' : 'Unstable (GM ≤ 0)')] };
      if (d > v.H) res.warn = 'The draft is more than the hull depth, so the barge sinks.';
      return res;
    },
    formula:
      '<div class="eq">F<sub>B</sub> = γ·V<sub>displaced</sub>, apparent weight = W − F<sub>B</sub></div>' +
      '<div class="eq">Barge: draft d = W / (γ·L·B), KB = d/2, BM = I/V = B² / (12d), GM = KB + BM − KG</div>' +
      '<p>The barge is a rectangular box floating level. Stability is checked for roll about the long axis with small angles.</p>'
  });

  add({
    id: 'wr-bend', cat: C,
    title: 'Momentum force on a pipe bend or nozzle',
    desc: 'Force the flowing fluid puts on a reducing bend or a nozzle, from the linear momentum equation.',
    keys: 'momentum equation thrust block anchor force reducer elbow nozzle control volume',
    inputs: [
      { k: 'out', label: 'Outlet pressure', options: [['bern', 'From Bernoulli (no losses)'], ['atm', 'Atmospheric (nozzle or free jet)']] },
      { k: 'Q', label: 'Flow rate Q', u: 'Q', d: [0.2, 5] },
      { k: 'D1', label: 'Inlet diameter D₁', u: 'mm', d: [300, 12] },
      { k: 'D2', label: 'Outlet diameter D₂', u: 'mm', d: [200, 8] },
      { k: 'p1', label: 'Inlet gauge pressure p₁', u: 'pres', d: [150, 20] },
      { k: 'ang', label: 'Deflection angle θ', d: 90, unit: '°' },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      if (!(v.Q > 0 && v.D1 > 0 && v.D2 > 0 && v.gam > 0)) return { warn: 'Flow, diameters, and unit weight must be greater than zero.' };
      const rho = v.gam / g(sys); // Mg/m³, so forces come out in kN
      const A1 = Math.PI * Math.pow(v.D1 / 1000, 2) / 4, A2 = Math.PI * Math.pow(v.D2 / 1000, 2) / 4;
      const V1 = v.Q / A1, V2 = v.Q / A2, th = v.ang * Math.PI / 180;
      const p2 = v.out === 'atm' ? 0 : v.p1 + rho * (V1 * V1 - V2 * V2) / 2;
      const Fx = v.p1 * A1 - p2 * A2 * Math.cos(th) - rho * v.Q * (V2 * Math.cos(th) - V1);
      const Fy = -(p2 * A2 + rho * v.Q * V2) * Math.sin(th);
      const res = { out: [U('Inlet velocity V₁', V1, 'V'), U('Outlet velocity V₂', V2, 'V'), U('Outlet pressure p₂', p2, 'pres'),
        U('Force on the fitting, x (along the inlet flow)', Fx * 1000, 'N', 1), U('Force on the fitting, y', Fy * 1000, 'N', 1),
        U('Resultant force', Math.hypot(Fx, Fy) * 1000, 'N', 1)] };
      if (p2 < 0 && v.out === 'bern') res.warn = 'Bernoulli gives a negative outlet pressure. Check the inlet pressure and diameters.';
      return res;
    },
    formula:
      '<div class="eq">F<sub>x</sub> = p₁A₁ − p₂A₂cos θ − ρQ(V₂cos θ − V₁)</div>' +
      '<div class="eq">F<sub>y</sub> = −(p₂A₂ + ρQV₂)·sin θ</div>' +
      '<p>These are the forces of the fluid on the fitting, which the anchor or thrust block must resist. x points along the inlet flow and the outlet turns by θ toward +y. The bend lies in a horizontal plane, so weight is left out. Gauge pressures. For a straight nozzle set θ = 0 and choose the atmospheric outlet.</p>'
  });

  // ---------------------------------------------------------------- Pipe systems

  function pipeK(L, D, coef, hw, G) {
    return hw ? 10.67 * L / (Math.pow(coef, 1.852) * Math.pow(D, 4.8704)) : 8 * coef * L / (Math.PI * Math.PI * G * Math.pow(D, 5));
  }

  add({
    id: 'wr-pipes', cat: C,
    title: 'Pipes in series and parallel',
    desc: 'Flow split and head loss for pipes in parallel, or total head loss for pipes in series, by Darcy-Weisbach or Hazen-Williams.',
    keys: 'parallel pipes series pipes equivalent pipe flow split head loss network',
    inputs: [
      { k: 'mode', label: 'Arrangement', options: [['par', 'Parallel'], ['ser', 'Series']] },
      { k: 'meth', label: 'Friction method', options: [['dw', 'Darcy-Weisbach (uses f)'], ['hw', 'Hazen-Williams (uses C)']] },
      { k: 'Q', label: 'Total flow Q', u: 'Q', d: [0.15, 5] },
      { k: 'pipes', text: true, rows: 4, d: ['300, 200, 0.020, 130\n450, 250, 0.018, 130', '1000, 8, 0.020, 130\n1500, 10, 0.018, 130'],
        label: function (s) { return 'Pipes, one per line: length (' + (us(s) ? 'ft' : 'm') + '), diameter (' + (us(s) ? 'in' : 'mm') + '), friction factor f, Hazen-Williams C'; } }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.pipes);
      if (!allNum(rows, 4)) return { warn: 'Each line needs four numbers: length, diameter, f, C.' };
      if (!(v.Q > 0)) return { warn: 'Flow must be greater than zero.' };
      const hw = v.meth === 'hw', n = hw ? 1.852 : 2, G = g(sys);
      const P = rows.map(function (r) {
        const L = CE.toSI(r[0], 'L', sys), D = CE.toSI(r[1], 'mm', sys) / 1000;
        return { L: L, D: D, K: pipeK(L, D, hw ? r[3] : r[2], hw, G) };
      });
      if (!P.every(function (p) { return p.K > 0 && isFinite(p.K); })) return { warn: 'Lengths, diameters, and coefficients must be greater than zero.' };
      const out = [];
      let hf;
      if (v.mode === 'par') {
        const sum = P.reduce(function (a, p) { return a + Math.pow(p.K, -1 / n); }, 0);
        hf = Math.pow(v.Q / sum, n);
        P.forEach(function (p) { p.Q = Math.pow(hf / p.K, 1 / n); p.hf = hf; });
        out.push(U('Head loss (the same in every pipe)', hf, 'L', 1));
        P.forEach(function (p, i) { out.push(U('Flow in pipe ' + (i + 1), p.Q, 'Q', 1)); });
      } else {
        P.forEach(function (p) { p.Q = v.Q; p.hf = p.K * Math.pow(v.Q, n); });
        hf = P.reduce(function (a, p) { return a + p.hf; }, 0);
        out.push(U('Total head loss', hf, 'L', 1));
        P.forEach(function (p, i) { out.push(U('Head loss in pipe ' + (i + 1), p.hf, 'L')); });
      }
      const html = tbl(['Pipe', 'Flow (' + CE.ul('Q', sys) + ')', 'Velocity (' + CE.ul('V', sys) + ')', 'Head loss (' + CE.ul('L', sys) + ')'],
        P.map(function (p, i) {
          return [i + 1, fmt(CE.fromSI(p.Q, 'Q', sys)), fmt(CE.fromSI(p.Q / (Math.PI * p.D * p.D / 4), 'V', sys)), fmt(CE.fromSI(p.hf, 'L', sys))];
        }));
      return { out: out, html: html };
    },
    formula:
      '<div class="eq">Each pipe: h<sub>f</sub> = K·Q<sup>n</sup></div>' +
      '<div class="eq">Darcy-Weisbach: K = 8fL / (π²gD⁵), n = 2</div>' +
      '<div class="eq">Hazen-Williams (SI): K = 10.67L / (C<sup>1.852</sup>D<sup>4.87</sup>), n = 1.852</div>' +
      '<div class="eq">Parallel: same h<sub>f</sub> in every pipe, ΣQ<sub>i</sub> = Q, so h<sub>f</sub> = [Q / ΣK<sub>i</sub><sup>−1/n</sup>]<sup>n</sup></div>' +
      '<div class="eq">Series: same Q in every pipe, h<sub>f</sub> = ΣK<sub>i</sub>Q<sup>n</sup></div>' +
      '<p>Minor losses are left out. The friction factor is taken as given and does not change with flow. Each line carries both f and C; only the one for the chosen method is used.</p>'
  });

  add({
    id: 'wr-hardycross', cat: C,
    title: 'Hardy Cross pipe network',
    desc: 'Balance the flows in a looped pipe network by the Hardy Cross method, starting from assumed flows that satisfy continuity.',
    keys: 'pipe network loop method flow correction water distribution hardy cross balancing',
    inputs: [
      { k: 'n', label: 'Head loss exponent', options: [['2', 'n = 2 (Darcy-Weisbach)'], ['1.852', 'n = 1.852 (Hazen-Williams)']] },
      { k: 'pipes', text: true, rows: 6, d: '2, 0.4\n1, 0.2\n4, 0.3\n1, 0.2\n3, 0.3',
        label: function (s) {
          return 'Pipes, one per line. Either "K, assumed Q" or "length (' + (us(s) ? 'ft' : 'm') + '), diameter (' + (us(s) ? 'in' : 'mm') +
            '), f or C, assumed Q". Q in ' + (us(s) ? 'cfs' : 'm³/s');
        } },
      { k: 'loops', text: true, rows: 3, d: '1, 2, -3\n3, 4, -5',
        label: 'Loops, one per line: pipe numbers, positive where the assumed flow runs clockwise around that loop, negative where it runs counterclockwise' }
    ],
    compute: function (v, sys) {
      const n = parseFloat(v.n), hw = n < 2;
      const rows = CE.parseTable(v.pipes), loops = CE.parseTable(v.loops);
      if (!rows.length || !rows.every(function (r) { return (r.length === 2 || r.length === 4) && r.every(isFinite); })) {
        return { warn: 'Each pipe line needs either 2 numbers (K, Q) or 4 numbers (length, diameter, f or C, Q).' };
      }
      const cq = us(sys) ? 0.028316847 : 1, cl = us(sys) ? 0.3048 : 1;
      const K = [], Q = [], Q0 = [];
      rows.forEach(function (r) {
        if (r.length === 2) { K.push(r[0]); Q.push(r[1]); }
        else {
          const kSI = pipeK(CE.toSI(r[0], 'L', sys), CE.toSI(r[1], 'mm', sys) / 1000, r[2], hw, g(sys));
          K.push(kSI * Math.pow(cq, n) / cl); Q.push(r[3]);
        }
      });
      Q.forEach(function (q) { Q0.push(q); });
      if (!K.every(function (k) { return k > 0 && isFinite(k); })) return { warn: 'Every pipe needs a positive K (or positive length, diameter, and coefficient).' };
      if (!loops.length || !loops.every(function (lp) {
        return lp.every(function (p) { return Number.isInteger(p) && p !== 0 && Math.abs(p) <= K.length; });
      })) return { warn: 'Loops must list pipe numbers from 1 to ' + K.length + ', with a sign for direction.' };
      const scale = Math.max.apply(null, Q.map(Math.abs)) || 1;
      let it = 0, worst = Infinity;
      while (it < 500 && worst > 1e-10 * scale) {
        worst = 0;
        loops.forEach(function (lp) {
          let num = 0, den = 0;
          lp.forEach(function (p) {
            const j = Math.abs(p) - 1, s = Math.sign(p);
            num += s * K[j] * Q[j] * Math.pow(Math.abs(Q[j]), n - 1);
            den += n * K[j] * Math.pow(Math.abs(Q[j]), n - 1);
          });
          if (den === 0) return;
          const dq = -num / den;
          lp.forEach(function (p) { Q[Math.abs(p) - 1] += Math.sign(p) * dq; });
          worst = Math.max(worst, Math.abs(dq));
        });
        it++;
      }
      const hl = function (j) { return K[j] * Q[j] * Math.pow(Math.abs(Q[j]), n - 1); };
      const fu = us(sys) ? 'cfs' : 'm³/s', hu = us(sys) ? 'ft' : 'm';
      const out = Q.map(function (q, j) { return N('Flow in pipe ' + (j + 1), q, fu, 1); });
      loops.forEach(function (lp, i) {
        out.push(N('Head loss around loop ' + (i + 1), lp.reduce(function (a, p) { return a + Math.sign(p) * hl(Math.abs(p) - 1); }, 0), hu));
      });
      out.push(N('Iterations', it));
      const res = { out: out, html: tbl(['Pipe', 'K', 'Assumed Q', 'Final Q (' + fu + ')', 'Head loss (' + hu + ')'],
        Q.map(function (q, j) { return [j + 1, fmt(K[j]), fmt(Q0[j]), fmt(q), fmt(hl(j))]; })),
        note: 'A negative final flow means the flow runs opposite to the direction you assumed for that pipe.' };
      if (worst > 1e-6 * scale) res.warn = 'The solution did not converge. Check that every pipe in a loop is listed and that the assumed flows are reasonable.';
      return res;
    },
    formula:
      '<div class="eq">h<sub>L</sub> = K·Q·|Q|<sup>n−1</sup> for each pipe</div>' +
      '<div class="eq">Loop correction: ΔQ = −Σh<sub>L</sub> / Σ(n·|h<sub>L</sub>/Q|)</div>' +
      '<p>How to set it up: number the pipes and pick a positive flow direction for each. Enter assumed flows that satisfy continuity at every junction (inflow = outflow). For each loop, list its pipes with a plus sign where the positive direction runs clockwise around the loop and a minus sign where it runs counterclockwise. A pipe shared by two loops appears in both, with opposite signs. The corrections keep continuity, so only the assumed flows need to satisfy it.</p>' +
      '<p>With the K form, K must match your flow and head units. With the four-number form, K comes from K = 8fL/(π²gD⁵) when n = 2, or from the Hazen-Williams formula when n = 1.852.</p>' +
      '<p>The default is a square ABCD with a diagonal AC: 1.0 flows in at A, and 0.2, 0.3, and 0.5 leave at B, C, and D. Pipes: 1 = AB, 2 = BC, 3 = AC, 4 = CD, 5 = AD.</p>'
  });

  // ---------------------------------------------------------------- Pumps

  add({
    id: 'wr-pumpsys', cat: C,
    title: 'Pump and system curve operating point',
    desc: 'Fit a pump curve H = a − bQ², intersect it with a system curve, and find the operating point for one pump or several in series or parallel.',
    keys: 'pump curve system curve operating point duty point parallel pumps series pumps static head',
    inputs: [
      { k: 'arr', label: 'Arrangement', options: [['1', 'Single pump'], ['p', 'Identical pumps in parallel'], ['s', 'Identical pumps in series']] },
      { k: 'np', label: 'Number of pumps', d: 2, unit: '', show: function (v) { return v.arr !== '1'; } },
      { k: 'pts', text: true, rows: 4, d: ['0, 40\n0.05, 35\n0.10, 20', '0, 120\n1, 110\n2, 80'],
        label: function (s) { return 'Pump curve points for one pump, one per line: Q (' + (us(s) ? 'cfs' : 'm³/s') + '), H (' + (us(s) ? 'ft' : 'm') + ')'; } },
      { k: 'Hs', label: 'Static head', u: 'L', d: [10, 30] },
      { k: 'hL', label: 'System head loss at a known flow', u: 'L', d: [8, 20] },
      { k: 'Qr', label: 'The known flow for that head loss', u: 'Q', d: [0.08, 1.5] },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.pts);
      if (rows.length < 2 || !allNum(rows, 2)) return { warn: 'Give at least two pump curve points, each as "Q, H".' };
      if (!(v.Qr > 0 && v.hL >= 0)) return { warn: 'The known flow must be greater than zero and the head loss cannot be negative.' };
      const x = rows.map(function (r) { const q = CE.toSI(r[0], 'Q', sys); return q * q; }), y = rows.map(function (r) { return CE.toSI(r[1], 'L', sys); });
      const m = x.length, mx = x.reduce(function (a, c) { return a + c; }, 0) / m, my = y.reduce(function (a, c) { return a + c; }, 0) / m;
      let sxy = 0, sxx = 0;
      for (let i = 0; i < m; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) * (x[i] - mx); }
      if (!(sxx > 0)) return { warn: 'The pump curve points need at least two different flows.' };
      const b = -sxy / sxx, a = my + b * mx;
      if (!(b > 0)) return { warn: 'The pump curve points do not fall with flow, so no curve H = a − bQ² fits them.' };
      const np = v.arr === '1' ? 1 : Math.round(v.np);
      if (!(np >= 1)) return { warn: 'The number of pumps must be at least 1.' };
      const aE = v.arr === 's' ? np * a : a, bE = v.arr === 's' ? np * b : (v.arr === 'p' ? b / (np * np) : b);
      const K = v.hL / (v.Qr * v.Qr);
      if (aE <= v.Hs) return { warn: 'The shutoff head of the pump arrangement is not above the static head, so there is no flow.' };
      const Q = Math.sqrt((aE - v.Hs) / (bE + K)), H = v.Hs + K * Q * Q;
      const cq = us(sys) ? 0.028316847 : 1, cl = us(sys) ? 0.3048 : 1;
      const out = [
        T('Fitted curve for one pump', 'H = ' + fmt(a / cl) + ' − ' + fmt(b * cq * cq / cl) + '·Q²'),
        U('Shutoff head of one pump (a)', a, 'L'),
        U('Operating flow Q', Q, 'Q', 1), U('Operating head H', H, 'L', 1),
        U('Flow through each pump', v.arr === 'p' ? Q / np : Q, 'Q'), U('Head added by each pump', v.arr === 's' ? H / np : H, 'L'),
        U('Water power γQH', v.gam * Q * H, 'P')
      ];
      const xs = [], yp = [], ys = [];
      for (let i = 0; i <= 40; i++) { const q = 1.3 * Q * i / 40; xs.push(q); yp.push(Math.max(0, aE - bE * q * q)); ys.push(v.Hs + K * q * q); }
      return { out: out, diagram: { xs: xs, series: [{ name: 'Pump curve (flow from 0 to 1.3 × operating flow)', u: 'L', ys: yp }, { name: 'System curve', u: 'L', ys: ys }] } };
    },
    formula:
      '<div class="eq">Pump: H = a − bQ² (least squares fit to your points)</div>' +
      '<div class="eq">System: H = H<sub>static</sub> + KQ², with K = h<sub>L</sub> / Q<sub>known</sub>²</div>' +
      '<div class="eq">n pumps in parallel: H = a − b(Q/n)². n pumps in series: H = n(a − bQ²)</div>' +
      '<div class="eq">Operating point: Q = √[(a<sub>e</sub> − H<sub>static</sub>) / (b<sub>e</sub> + K)]</div>' +
      '<p>With exactly two points the curve passes through both. The system losses are assumed to vary with Q², which holds for fully turbulent flow with a constant friction factor.</p>'
  });

  add({
    id: 'wr-npsh', cat: C,
    title: 'Net positive suction head available',
    desc: 'NPSH available at a pump inlet and the margin over the NPSH required, to check for cavitation.',
    keys: 'NPSH cavitation suction lift vapor pressure pump inlet',
    inputs: [
      { k: 'pa', label: 'Absolute pressure on the supply surface', u: 'pres', d: [101.3, 14.7] },
      { k: 'pv', label: 'Vapor pressure of the liquid', u: 'pres', d: [2.34, 0.26] },
      { k: 'zs', label: 'Supply surface above the pump (negative for a lift)', u: 'L', d: [-3, -10] },
      { k: 'hl', label: 'Head loss in the suction line', u: 'L', d: [1, 3] },
      { k: 'req', label: 'NPSH required by the pump', u: 'L', d: [3, 10] },
      { k: 'gam', label: 'Unit weight of liquid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v) {
      if (!(v.gam > 0)) return { warn: 'Unit weight must be greater than zero.' };
      const a = (v.pa - v.pv) / v.gam + v.zs - v.hl;
      return { out: [U('NPSH available', a, 'L', 1), U('Margin over NPSH required', a - v.req, 'L'),
        T('Cavitation check', a > v.req ? 'OK: available exceeds required' : 'Cavitation is likely: available is not above required')],
        warn: a <= v.req ? 'NPSH available does not exceed NPSH required.' : undefined };
    },
    formula:
      '<div class="eq">NPSH<sub>A</sub> = (p<sub>atm</sub> − p<sub>v</sub>)/γ + z<sub>s</sub> − h<sub>L</sub></div>' +
      '<p>z<sub>s</sub> is the height of the supply water surface above the pump centerline, so it is negative when the pump lifts water from below. See the water properties table for vapor pressure.</p>'
  });

  add({
    id: 'wr-affinity', cat: C,
    title: 'Pump affinity laws',
    desc: 'Scale pump flow, head, and power for a change in speed or impeller diameter.',
    keys: 'affinity laws similarity pump speed impeller diameter homologous',
    inputs: [
      { k: 'mode', label: 'Case', options: [['sim', 'Geometrically similar pumps (Q ∝ ND³)'], ['trim', 'Same casing, trimmed impeller (Q ∝ ND)']] },
      { k: 'Q1', label: 'Flow Q₁', u: 'Q', d: [0.1, 3] },
      { k: 'H1', label: 'Head H₁', u: 'L', d: [30, 100] },
      { k: 'P1', label: 'Power P₁', u: 'P', d: [40, 50] },
      { k: 'N1', label: 'Speed N₁', d: 1750, unit: 'rpm' },
      { k: 'N2', label: 'Speed N₂', d: 1450, unit: 'rpm' },
      { k: 'D1', label: 'Impeller diameter D₁', u: 'mm', d: [300, 12] },
      { k: 'D2', label: 'Impeller diameter D₂', u: 'mm', d: [300, 12] }
    ],
    compute: function (v) {
      if (!(v.N1 > 0 && v.N2 > 0 && v.D1 > 0 && v.D2 > 0)) return { warn: 'Speeds and diameters must be greater than zero.' };
      const rn = v.N2 / v.N1, rd = v.D2 / v.D1, sim = v.mode === 'sim';
      return { out: [U('Flow Q₂', v.Q1 * rn * Math.pow(rd, sim ? 3 : 1), 'Q', 1), U('Head H₂', v.H1 * rn * rn * rd * rd, 'L', 1),
        U('Power P₂', v.P1 * Math.pow(rn, 3) * Math.pow(rd, sim ? 5 : 3), 'P', 1), N('Speed ratio N₂/N₁', rn), N('Diameter ratio D₂/D₁', rd)] };
    },
    formula:
      '<div class="eq">Similar pumps: Q₂/Q₁ = (N₂/N₁)(D₂/D₁)³, H₂/H₁ = (N₂/N₁)²(D₂/D₁)², P₂/P₁ = (N₂/N₁)³(D₂/D₁)⁵</div>' +
      '<div class="eq">Trimmed impeller: Q₂/Q₁ = (N₂/N₁)(D₂/D₁), H₂/H₁ = (N₂/N₁)²(D₂/D₁)², P₂/P₁ = (N₂/N₁)³(D₂/D₁)³</div>' +
      '<p>Same fluid and the same efficiency at corresponding points. The trimmed impeller form is the usual approximation for small diameter changes in one pump. For a speed change only, both forms give the same answer.</p>'
  });

  add({
    id: 'wr-specspeed', cat: C,
    title: 'Pump specific speed',
    desc: 'Specific speed from speed, flow, and head, in US and SI forms, with the pump type it points to.',
    keys: 'specific speed Ns radial mixed axial flow pump selection',
    inputs: [
      { k: 'N', label: 'Speed N', d: 1750, unit: 'rpm' },
      { k: 'Q', label: 'Flow at best efficiency Q', u: 'Q', d: [0.1, 3] },
      { k: 'H', label: 'Head at best efficiency H', u: 'L', d: [30, 100] }
    ],
    compute: function (v) {
      if (!(v.N > 0 && v.Q > 0 && v.H > 0)) return { warn: 'All inputs must be greater than zero.' };
      const nsUS = v.N * Math.sqrt(v.Q / 0.028316847 * 448.831) / Math.pow(v.H / 0.3048, 0.75);
      const nsSI = v.N * Math.sqrt(v.Q) / Math.pow(v.H, 0.75);
      return { out: [N('Specific speed, US form', nsUS, 'rpm, gpm, ft', 1), N('Specific speed, SI form', nsSI, 'rpm, m³/s, m', 1),
        T('Typical pump type', nsUS < 4000 ? 'Radial flow (centrifugal)' : (nsUS < 10000 ? 'Mixed flow' : 'Axial flow (propeller)'))] };
    },
    formula:
      '<div class="eq">N<sub>s</sub> = N·√Q / H<sup>3/4</sup></div>' +
      '<p>This form is not dimensionless, so the number depends on the units: rpm, gpm, and ft in US practice, or rpm, m³/s, and m in SI. The US value is about 51.6 times the SI value. Rough ranges in US units: radial flow below about 4,000, mixed flow from about 4,000 to 10,000, axial flow above about 10,000. The boundaries are approximate.</p>'
  });

  // ---------------------------------------------------------------- Open channels

  add({
    id: 'wr-critical', cat: C,
    title: 'Critical depth and specific energy',
    desc: 'Critical depth, minimum specific energy, and the alternate depth for rectangular, trapezoidal, and circular channels.',
    keys: 'critical depth specific energy alternate depths froude rectangular trapezoidal circular open channel',
    inputs: [
      { k: 's', label: 'Section', options: [['rect', 'Rectangular'], ['trap', 'Trapezoidal'], ['circ', 'Circular']] },
      { k: 'Q', label: 'Discharge Q', u: 'Q', d: [10, 300] },
      { k: 'b', label: 'Bottom width b', u: 'L', d: [3, 10], show: function (v) { return v.s !== 'circ'; } },
      { k: 'z', label: 'Side slope z (H:1V)', d: 1.5, unit: 'H:1V', show: function (v) { return v.s === 'trap'; } },
      { k: 'D', label: 'Diameter D', u: 'L', d: [2, 6], show: function (v) { return v.s === 'circ'; } },
      { k: 'y', label: 'A flow depth y to evaluate', u: 'L', d: [1.5, 5] }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.Q > 0)) return { warn: 'Discharge must be greater than zero.' };
      if (v.s === 'circ' ? !(v.D > 0) : !(v.b > 0 || (v.s === 'trap' && v.z > 0 && v.b >= 0))) return { warn: 'Section dimensions must be greater than zero.' };
      if (v.s === 'trap' && v.z < 0) return { warn: 'The side slope cannot be negative.' };
      const sc = section(v.s, v.b, v.z, v.D);
      const E = function (y) { return y + v.Q * v.Q / (2 * G * Math.pow(sc.A(y), 2)); };
      const yc = critDepth(v.Q, sc, G);
      if (!isFinite(yc)) return { warn: 'No critical depth inside this section. The flow is too large for an open surface in this pipe.' };
      const out = [U('Critical depth y<sub>c</sub>', yc, 'L', 1), U('Critical velocity V<sub>c</sub>', v.Q / sc.A(yc), 'V'),
        U('Minimum specific energy E<sub>c</sub>', E(yc), 'L', 1)];
      const res = { out: out };
      if (v.y > 0 && v.y <= sc.ymax) {
        const A = sc.A(v.y), Fr = v.Q / A / Math.sqrt(G * A / sc.T(v.y));
        const ya = v.y < yc ? bisect(function (y) { return E(y) - E(v.y); }, yc, sc.ymax) : bisect(function (y) { return E(y) - E(v.y); }, 1e-6, yc);
        out.push(U('Specific energy at depth y', E(v.y), 'L'), N('Froude number at depth y', Fr),
          T('Flow regime at depth y', Fr > 1.02 ? 'Supercritical' : (Fr < 0.98 ? 'Subcritical' : 'Near critical')),
          isFinite(ya) ? U('Alternate depth (same specific energy)', ya, 'L', 1) : T('Alternate depth', 'None inside the section'));
      } else res.warn = v.s === 'circ' ? 'The depth to evaluate must be between 0 and the diameter.' : 'The depth to evaluate must be greater than zero.';
      return res;
    },
    formula:
      '<div class="eq">Critical flow: Q²T / (gA³) = 1</div>' +
      '<div class="eq">Specific energy: E = y + Q² / (2gA²)</div>' +
      '<div class="eq">Rectangular: y<sub>c</sub> = (q²/g)<sup>1/3</sup> with q = Q/b, and E<sub>c</sub> = 1.5y<sub>c</sub></div>' +
      '<p>Alternate depths are the two depths, one subcritical and one supercritical, that carry the same flow at the same specific energy. Critical and alternate depths are found by bisection. For the circular section the flow must have a free surface.</p>'
  });

  add({
    id: 'wr-gvf', cat: C,
    title: 'Gradually varied flow profile (direct step)',
    desc: 'Water surface profile between two depths in a rectangular or trapezoidal channel by the direct step method, with the profile type (M1, M2, S1 and so on).',
    keys: 'backwater curve water surface profile direct step M1 M2 M3 S1 S2 S3 gradually varied flow',
    inputs: [
      { k: 'Q', label: 'Discharge Q', u: 'Q', d: [7, 500] },
      { k: 'b', label: 'Bottom width b', u: 'L', d: [3, 10] },
      { k: 'z', label: 'Side slope z (H:1V, 0 for rectangular)', d: 2, unit: 'H:1V' },
      { k: 'n', label: "Manning's n", d: 0.025, unit: '' },
      { k: 'S0', label: 'Bed slope S₀', d: 0.001, unit: 'm/m or ft/ft' },
      { k: 'y1', label: 'Starting depth (at the control)', u: 'L', d: [2, 8] },
      { k: 'y2', label: 'Ending depth', u: 'L', d: [1.3, 5.8] },
      { k: 'N', label: 'Number of steps', d: 20, unit: '' }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.Q > 0 && v.n > 0 && v.S0 > 0)) return { warn: 'Discharge, n, and bed slope must be greater than zero.' };
      if (v.b < 0 || v.z < 0 || (v.b === 0 && v.z === 0)) return { warn: 'Give a bottom width, a side slope, or both.' };
      if (!(v.y1 > 0 && v.y2 > 0) || v.y1 === v.y2) return { warn: 'The two depths must be positive and different.' };
      const steps = Math.max(1, Math.min(200, Math.round(v.N)));
      if (!isFinite(steps)) return { warn: 'Enter the number of steps.' };
      const sc = section('trap', v.b, v.z);
      const Qn = function (y) { return sc.A(y) * Math.pow(sc.A(y) / sc.P(y), 2 / 3) * Math.sqrt(v.S0) / v.n; };
      const yn = bisect(function (y) { return Qn(y) - v.Q; }, 1e-6, 1000), yc = critDepth(v.Q, sc, G);
      const slope = Math.abs(yn - yc) / yc < 0.01 ? 'C' : (yn > yc ? 'M' : 'S');
      const hi = Math.max(yn, yc), lo = Math.min(yn, yc);
      const zone = function (y) { return y > hi ? 1 : (y < lo ? 3 : 2); };
      const rows = [], xs = [], ys = [];
      let x = 0, prev = null;
      for (let i = 0; i <= steps; i++) {
        const y = v.y1 + (v.y2 - v.y1) * i / steps, A = sc.A(y), Vel = v.Q / A, R = A / sc.P(y);
        const cur = { y: y, V: Vel, E: y + Vel * Vel / (2 * G), Sf: v.n * v.n * Vel * Vel / Math.pow(R, 4 / 3) };
        if (prev) x += (cur.E - prev.E) / (v.S0 - (cur.Sf + prev.Sf) / 2);
        rows.push([fmt(CE.fromSI(y, 'L', sys)), fmt(CE.fromSI(Vel, 'V', sys)), fmt(CE.fromSI(cur.E, 'L', sys)), cur.Sf.toExponential(3), fmt(CE.fromSI(x, 'L', sys))]);
        xs.push(Math.abs(x)); ys.push(y);
        prev = cur;
      }
      const zm = zone((v.y1 + v.y2) / 2);
      const res = { out: [
        U('Normal depth y<sub>n</sub>', yn, 'L'), U('Critical depth y<sub>c</sub>', yc, 'L'),
        T('Channel slope', slope === 'M' ? 'Mild (y<sub>n</sub> > y<sub>c</sub>)' : (slope === 'S' ? 'Steep (y<sub>n</sub> < y<sub>c</sub>)' : 'Critical')),
        T('Profile type', slope + zm, 1),
        U('Profile length', Math.abs(x), 'L', 1),
        T('Direction from the starting depth', x < 0 ? 'Upstream' : 'Downstream')
      ], html: tbl(['Depth (' + CE.ul('L', sys) + ')', 'Velocity (' + CE.ul('V', sys) + ')', 'Specific energy (' + CE.ul('L', sys) + ')', 'Friction slope', 'Distance (' + CE.ul('L', sys) + ')'], rows, 0),
        diagram: { xs: xs, series: [{ name: 'Depth along the profile, starting depth at the left', u: 'L', ys: ys }] } };
      if (zone(v.y1) !== zone(v.y2) || xs.some(function (d, i) { return i > 0 && d < xs[i - 1]; })) {
        res.warn = 'The two depths are on opposite sides of normal or critical depth. A gradually varied profile cannot cross either one, so pick depths in the same zone.';
      }
      return res;
    },
    formula:
      '<div class="eq">Δx = (E₂ − E₁) / (S₀ − S̄<sub>f</sub>), E = y + V²/2g</div>' +
      '<div class="eq">S<sub>f</sub> = n²V² / R<sup>4/3</sup> (SI), or n²V² / (2.208·R<sup>4/3</sup>) (US)</div>' +
      '<p>The depth range is split into equal depth steps and the friction slope is averaged over each step. Negative distances in the table are upstream of the starting depth. Subcritical profiles (M1, M2, S1) are computed upstream from a downstream control. Supercritical profiles (M3, S2, S3) are computed downstream from an upstream control. Zone 1 is above both normal and critical depth, zone 2 is between them, and zone 3 is below both. The profile approaches normal depth only asymptotically, so stop a little short of it. More steps give a better answer.</p>'
  });

  add({
    id: 'wr-weir2', cat: C,
    title: 'Broad-crested weir, Cipolletti weir, and sluice gate',
    desc: 'Discharge over a broad-crested or Cipolletti (trapezoidal) weir, or under a vertical sluice gate with free outflow.',
    keys: 'broad crested weir cipolletti trapezoidal weir sluice gate underflow gate discharge flow measurement',
    inputs: [
      { k: 't', label: 'Structure', options: [['broad', 'Broad-crested weir'], ['cip', 'Cipolletti weir'], ['gate', 'Sluice gate, free outflow']] },
      { k: 'b', label: 'Crest length or gate width b', u: 'L', d: [2, 6] },
      { k: 'H', label: 'Head on the crest H', u: 'L', d: [0.5, 1.5], show: function (v) { return v.t !== 'gate'; } },
      { k: 'Cd', label: 'Discharge coefficient C<sub>d</sub>', d: 1, unit: '', show: function (v) { return v.t === 'broad'; } },
      { k: 'a', label: 'Gate opening a', u: 'L', d: [0.3, 1], show: function (v) { return v.t === 'gate'; } },
      { k: 'y1', label: 'Upstream depth y₁', u: 'L', d: [2, 6], show: function (v) { return v.t === 'gate'; } },
      { k: 'Cc', label: 'Contraction coefficient C<sub>c</sub>', d: 0.61, unit: '', show: function (v) { return v.t === 'gate'; } }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.b > 0)) return { warn: 'The width must be greater than zero.' };
      if (v.t === 'broad') {
        if (!(v.H > 0 && v.Cd > 0)) return { warn: 'Head and C<sub>d</sub> must be greater than zero.' };
        return { out: [U('Discharge Q', v.Cd * v.b * Math.pow(2 / 3, 1.5) * Math.sqrt(G) * Math.pow(v.H, 1.5), 'Q', 1), U('Critical depth on the crest (2H/3)', 2 * v.H / 3, 'L')] };
      }
      if (v.t === 'cip') {
        if (!(v.H > 0)) return { warn: 'Head must be greater than zero.' };
        const Q = us(sys) ? 3.367 * (v.b / 0.3048) * Math.pow(v.H / 0.3048, 1.5) * 0.028316847 : 1.859 * v.b * Math.pow(v.H, 1.5);
        return { out: [U('Discharge Q', Q, 'Q', 1)] };
      }
      if (!(v.a > 0 && v.y1 > 0 && v.Cc > 0)) return { warn: 'Gate opening, upstream depth, and C<sub>c</sub> must be greater than zero.' };
      if (v.a >= v.y1) return { warn: 'The gate opening must be smaller than the upstream depth.' };
      const Cd = v.Cc / Math.sqrt(1 + v.Cc * v.a / v.y1), Q = Cd * v.b * v.a * Math.sqrt(2 * G * v.y1), y2 = v.Cc * v.a;
      return { out: [N('Discharge coefficient C<sub>d</sub>', Cd), U('Discharge Q', Q, 'Q', 1), U('Depth at the vena contracta y₂ = C<sub>c</sub>a', y2, 'L'),
        N('Froude number at the vena contracta', Q / (v.b * y2) / Math.sqrt(G * y2))] };
    },
    formula:
      '<div class="eq">Broad-crested weir: Q = C<sub>d</sub>·b·(2/3)<sup>3/2</sup>·√g·H<sup>3/2</sup> (1.705·b·H<sup>3/2</sup> in SI, 3.09·b·H<sup>3/2</sup> in US, when C<sub>d</sub> = 1)</div>' +
      '<div class="eq">Cipolletti weir: Q = 1.859·L·H<sup>3/2</sup> (SI) or 3.367·L·H<sup>3/2</sup> (US)</div>' +
      '<div class="eq">Sluice gate: Q = C<sub>d</sub>·b·a·√(2g·y₁), C<sub>d</sub> = C<sub>c</sub> / √(1 + C<sub>c</sub>·a/y₁)</div>' +
      '<p>Broad-crested weir: H is the upstream energy head above the crest, and critical flow occurs on the crest. C<sub>d</sub> = 1 is the ideal value; real weirs run roughly 0.85 to 1. The Cipolletti weir has 1H:4V side slopes that make up for the end contractions. The sluice gate formula assumes free (not submerged) outflow, with C<sub>c</sub> near 0.61 for a sharp-edged vertical gate.</p>'
  });

  add({
    id: 'wr-culvert', cat: C,
    title: 'Culvert capacity (circular)',
    desc: 'Flow through a circular culvert under outlet control (full-flow energy equation) and an approximate inlet control check. The smaller flow governs.',
    keys: 'culvert headwater tailwater inlet control outlet control entrance loss pipe road crossing',
    inputs: [
      { k: 'D', label: 'Diameter D', u: 'mm', d: [1200, 48] },
      { k: 'L', label: 'Culvert length L', u: 'L', d: [30, 100] },
      { k: 'S0', label: 'Culvert slope S₀', d: 0.01, unit: 'm/m or ft/ft' },
      { k: 'n', label: "Manning's n", d: 0.012, unit: '' },
      { k: 'Ke', label: 'Entrance loss coefficient K<sub>e</sub>', d: 0.5, unit: '' },
      { k: 'HW', label: 'Headwater depth above the inlet invert', u: 'L', d: [2, 6.5] },
      { k: 'TW', label: 'Tailwater depth above the outlet invert', u: 'L', d: [0.5, 1.5] },
      { k: 'Cd', label: 'Orifice coefficient for a submerged inlet', d: 0.6, unit: '' }
    ],
    compute: function (v, sys) {
      const G = g(sys), D = v.D / 1000;
      if (!(D > 0 && v.L > 0 && v.n > 0 && v.HW > 0 && v.Cd > 0) || v.Ke < 0 || v.TW < 0 || v.S0 < 0) return { warn: 'Check the inputs: diameter, length, n, headwater, and C<sub>d</sub> must be positive.' };
      const A = Math.PI * D * D / 4, R = D / 4, sc = section('circ', 0, 0, D);
      const kf = 1 + v.Ke + 2 * G * v.n * v.n * v.L / Math.pow(R, 4 / 3);
      const ho = function (Q) { const dc = critDepth(Q, sc, G); return Math.max(v.TW, ((isFinite(dc) ? dc : D) + D) / 2); };
      const f = function (Q) { return kf * Math.pow(Q / A, 2) / (2 * G) + ho(Q) - v.L * v.S0 - v.HW; };
      const Qo = f(1e-9) >= 0 ? 0 : bisect(f, 1e-9, A * 50);
      let Qi, kind;
      if (v.HW >= 1.2 * D) { Qi = v.Cd * A * Math.sqrt(2 * G * (v.HW - D / 2)); kind = 'Submerged inlet, treated as an orifice'; }
      else {
        const yc = bisect(function (y) { return y + sc.A(y) / (2 * sc.T(y)) - v.HW; }, 1e-6, D * 0.9999);
        Qi = Math.sqrt(G * Math.pow(sc.A(yc), 3) / sc.T(yc)); kind = 'Unsubmerged inlet, treated as critical flow at the entrance';
      }
      const Q = Math.min(Qi, Qo);
      const res = { out: [
        U('Outlet control flow', Qo, 'Q'), U('Tailwater term h<sub>o</sub> used', ho(Math.max(Qo, 1e-9)), 'L'),
        U('Inlet control flow (approximate)', Qi, 'Q'), T('Inlet condition', kind),
        T('Governing control', Qi < Qo ? 'Inlet control' : 'Outlet control', 1),
        U('Culvert capacity', Q, 'Q', 1), U('Full-barrel velocity at that flow', Q / A, 'V'), N('Headwater ratio HW/D', v.HW / D)
      ] };
      if (Qo === 0) res.warn = 'The headwater is not high enough to drive flow against this tailwater under outlet control.';
      return res;
    },
    formula:
      '<div class="eq">Outlet control: HW = H + h<sub>o</sub> − L·S₀, with H = [1 + K<sub>e</sub> + 2g·n²L / R<sup>4/3</sup>]·V²/2g (SI form; 29n²L/R<sup>1.33</sup> in US units)</div>' +
      '<div class="eq">h<sub>o</sub> = the larger of the tailwater depth and (d<sub>c</sub> + D)/2</div>' +
      '<div class="eq">Inlet control, HW ≥ 1.2D: Q = C<sub>d</sub>·A·√[2g(HW − D/2)]</div>' +
      '<div class="eq">Inlet control, HW &lt; 1.2D: critical flow with y<sub>c</sub> + A/(2T) = HW</div>' +
      '<p>The outlet control equation is the standard full-barrel energy balance with R = D/4. <strong>The inlet control values are approximations.</strong> Design practice uses the FHWA HDS-5 inlet control equations or nomographs, which depend on the inlet type and are not reproduced here. The unsubmerged case also ignores the entrance loss, so it reads a little high. Use this tool to understand which control governs, not for final design.</p>'
  });

  add({
    id: 'wr-bestsection', cat: C,
    title: 'Best hydraulic section',
    desc: 'The most efficient channel dimensions (least wetted perimeter) that carry a given flow, for rectangular, trapezoidal, and triangular sections.',
    keys: 'most efficient section best hydraulic section channel design half hexagon wetted perimeter',
    inputs: [
      { k: 's', label: 'Section', options: [['rect', 'Rectangle (b = 2y)'], ['hex', 'Trapezoid, best side slope (half hexagon)'], ['trap', 'Trapezoid with a given side slope'], ['tri', 'Triangle (z = 1)']] },
      { k: 'Q', label: 'Discharge Q', u: 'Q', d: [10, 350] },
      { k: 'n', label: "Manning's n", d: 0.013, unit: '' },
      { k: 'S', label: 'Bed slope S', d: 0.001, unit: 'm/m or ft/ft' },
      { k: 'z', label: 'Side slope z (H:1V)', d: 2, unit: 'H:1V', show: function (v) { return v.s === 'trap'; } }
    ],
    compute: function (v) {
      if (!(v.Q > 0 && v.n > 0 && v.S > 0)) return { warn: 'Discharge, n, and slope must be greater than zero.' };
      if (v.s === 'trap' && !(v.z >= 0)) return { warn: 'The side slope cannot be negative.' };
      let ca, cr, cb, z; // A = ca·y², R = cr·y, b = cb·y
      if (v.s === 'tri') { z = 1; ca = 1; cr = 1 / (2 * Math.SQRT2); cb = 0; }
      else {
        z = v.s === 'rect' ? 0 : (v.s === 'hex' ? 1 / Math.sqrt(3) : v.z);
        const k = Math.sqrt(1 + z * z);
        ca = 2 * k - z; cr = 0.5; cb = 2 * (k - z);
      }
      const y = Math.pow(v.Q * v.n / (Math.sqrt(v.S) * ca * Math.pow(cr, 2 / 3)), 3 / 8), A = ca * y * y;
      return { out: [U('Flow depth y', y, 'L', 1), U('Bottom width b', cb * y, 'L', 1), N('Side slope z', z, 'H:1V'),
        U('Top width', cb * y + 2 * z * y, 'L'), U('Flow area A', A, 'A'), U('Hydraulic radius R', cr * y, 'L'), U('Velocity V', v.Q / A, 'V')],
        note: 'Add freeboard to the depth for the built channel.' };
    },
    formula:
      '<div class="eq">Rectangle: b = 2y, A = 2y², R = y/2</div>' +
      '<div class="eq">Trapezoid with side slope z: b = 2y[√(1 + z²) − z], A = y²[2√(1 + z²) − z], R = y/2</div>' +
      '<div class="eq">Best trapezoid: z = 1/√3 (60° sides, half of a hexagon). Best triangle: z = 1, A = y², R = y/(2√2)</div>' +
      "<p>The depth comes from Manning's equation with these proportions: y = [Q·n / (k·√S·c<sub>A</sub>·c<sub>R</sub><sup>2/3</sup>)]<sup>3/8</sup>, where A = c<sub>A</sub>y², R = c<sub>R</sub>y, and k = 1 (SI) or 1.486 (US). The best hydraulic section has the least wetted perimeter for its area. It is not always the cheapest to build.</p>"
  });

  add({
    id: 'wr-shear', cat: C,
    title: 'Channel bed shear stress',
    desc: 'Average boundary shear stress (tractive force) and shear velocity for uniform open channel flow.',
    keys: 'tractive force bed shear stress shear velocity erosion channel lining',
    inputs: [
      { k: 'R', label: 'Hydraulic radius R (or depth, for a wide channel)', u: 'L', d: [1, 3] },
      { k: 'S', label: 'Energy slope S', d: 0.001, unit: 'm/m or ft/ft' },
      { k: 'gam', label: 'Unit weight of water γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      if (!(v.R > 0 && v.S > 0 && v.gam > 0)) return { warn: 'All inputs must be greater than zero.' };
      const tau = v.gam * v.R * v.S; // kPa
      return { out: [N('Average boundary shear stress τ₀', us(sys) ? tau / 0.04788026 : tau * 1000, us(sys) ? 'psf' : 'Pa (N/m²)', 1),
        U('Shear velocity u*', Math.sqrt(g(sys) * v.R * v.S), 'V')] };
    },
    formula:
      '<div class="eq">τ₀ = γ·R·S, u* = √(g·R·S) = √(τ₀/ρ)</div>' +
      '<p>Uniform flow. For a wide channel R is close to the depth, and the largest bed shear is close to γ·y·S. Compare τ₀ with the permissible shear stress of the lining from your course or design manual.</p>'
  });

  add({
    id: 'wr-hammer', cat: C,
    title: 'Water hammer',
    desc: 'Pressure wave speed in an elastic pipe, the Joukowsky pressure rise for a sudden velocity change, and the critical closure time.',
    keys: 'water hammer joukowsky surge pressure wave speed celerity valve closure transient',
    inputs: [
      { k: 'dV', label: 'Velocity change ΔV', u: 'V', d: [2, 6] },
      { k: 'L', label: 'Pipe length L', u: 'L', d: [1000, 3000] },
      { k: 'D', label: 'Inside diameter D', u: 'mm', d: [300, 12] },
      { k: 'e', label: 'Wall thickness e', u: 'mm', d: [10, 0.375] },
      { k: 'E', label: 'Pipe modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'K', label: 'Bulk modulus of the liquid K', u: 'E', d: [2.2, 319] },
      { k: 'gam', label: 'Unit weight of liquid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v, sys) {
      if (!(v.dV > 0 && v.L > 0 && v.D > 0 && v.e > 0 && v.E > 0 && v.K > 0 && v.gam > 0)) return { warn: 'All inputs must be greater than zero.' };
      const G = g(sys), rho = v.gam / G * 1000; // kg/m³
      const a0 = Math.sqrt(v.K * 1e9 / rho), a = a0 / Math.sqrt(1 + (v.K / v.E) * (v.D / v.e));
      return { out: [U('Wave speed in a rigid pipe', a0, 'V'), U('Wave speed in this pipe a', a, 'V', 1),
        U('Head rise ΔH = aΔV/g', a * v.dV / G, 'L', 1), U('Pressure rise Δp = ρaΔV', rho * a * v.dV / 1000, 'pres', 1),
        N('Critical closure time 2L/a', 2 * v.L / a, 's', 1)],
        note: 'A valve that closes faster than 2L/a produces the full Joukowsky pressure rise. Slower closure gives less.' };
    },
    formula:
      '<div class="eq">a = √(K/ρ) / √[1 + (K/E)(D/e)]</div>' +
      '<div class="eq">ΔH = a·ΔV / g, Δp = ρ·a·ΔV, t<sub>c</sub> = 2L / a</div>' +
      '<p>Thin-walled elastic pipe with no allowance for how the pipe is anchored. K for water is about 2.2 GPa (319 ksi). Friction and column separation are ignored.</p>'
  });

  // ---------------------------------------------------------------- Hydrology

  add({
    id: 'wr-idf', cat: C,
    title: 'Rainfall intensity from an IDF equation',
    desc: 'Rainfall intensity and depth for a storm duration from an intensity-duration-frequency equation of the form i = a/(t + b)^c.',
    keys: 'IDF curve intensity duration frequency rainfall design storm',
    inputs: [
      { k: 'a', label: function (s) { return 'Coefficient a (for i in ' + (us(s) ? 'in/hr' : 'mm/hr') + ')'; }, d: [1500, 60], unit: '', cv: 0.03937008 },
      { k: 'b', label: 'Coefficient b', d: 10, unit: 'min' },
      { k: 'c', label: 'Exponent c', d: 0.8, unit: '' },
      { k: 't', label: 'Storm duration t', d: 30, unit: 'min' }
    ],
    compute: function (v, sys) {
      if (!(v.t > 0 && v.t + v.b > 0 && v.a > 0)) return { warn: 'Duration and coefficient a must be greater than zero.' };
      const i = v.a / Math.pow(v.t + v.b, v.c);
      return { out: [N('Rainfall intensity i', i, us(sys) ? 'in/hr' : 'mm/hr', 1), N('Rainfall depth over the duration', i * v.t / 60, us(sys) ? 'in' : 'mm')] };
    },
    formula:
      '<div class="eq">i = a / (t + b)<sup>c</sup>, depth = i·t</div>' +
      '<p>t in minutes. The coefficients a, b, and c are fitted for one location and one return period, so use the values given in your problem or local drainage manual. The defaults are only an example.</p>'
  });

  add({
    id: 'wr-risk', cat: C,
    title: 'Return period and hydrologic risk',
    desc: 'Annual exceedance probability, the risk of at least one exceedance during a project life, and the return period needed for a target risk.',
    keys: 'return period recurrence interval exceedance probability risk reliability design life flood',
    inputs: [
      { k: 'T', label: 'Return period T', d: 100, unit: 'years' },
      { k: 'n', label: 'Project life n', d: 50, unit: 'years' },
      { k: 'R', label: 'Target risk for the last line', d: 10, unit: '%' }
    ],
    compute: function (v) {
      if (!(v.T >= 1 && v.n > 0)) return { warn: 'The return period must be at least 1 year and the project life greater than zero.' };
      if (!(v.R > 0 && v.R < 100)) return { warn: 'The target risk must be between 0 and 100%.' };
      const p = 1 / v.T, risk = 1 - Math.pow(1 - p, v.n);
      return { out: [N('Annual exceedance probability (1/T as a percent)', 100 * p, '%'), N('Risk of at least one exceedance in n years', 100 * risk, '%', 1),
        N('Reliability (no exceedance in n years)', 100 * (1 - risk), '%'),
        N('Return period needed for the target risk', 1 / (1 - Math.pow(1 - v.R / 100, 1 / v.n)), 'years', 1)] };
    },
    formula:
      '<div class="eq">p = 1/T, Risk = 1 − (1 − 1/T)<sup>n</sup></div>' +
      '<div class="eq">T for a target risk R: T = 1 / [1 − (1 − R)<sup>1/n</sup>]</div>' +
      '<p>Years are assumed independent with the same probability each year.</p>'
  });

  // Standard normal variate with exceedance probability p (Abramowitz and Stegun 26.2.23).
  function zExceed(p) {
    if (p > 0.5) return -zExceed(1 - p);
    const t = Math.sqrt(Math.log(1 / (p * p)));
    return t - (2.515517 + 0.802853 * t + 0.010328 * t * t) / (1 + 1.432788 * t + 0.189269 * t * t + 0.001308 * t * t * t);
  }
  function stats(a) {
    const n = a.length, m = a.reduce(function (s, x) { return s + x; }, 0) / n;
    let s2 = 0, s3 = 0;
    a.forEach(function (x) { s2 += (x - m) * (x - m); s3 += Math.pow(x - m, 3); });
    const sd = Math.sqrt(s2 / (n - 1));
    return { n: n, mean: m, sd: sd, skew: n * s3 / ((n - 1) * (n - 2) * Math.pow(sd, 3)) };
  }

  add({
    id: 'wr-floodfreq', cat: C,
    title: 'Flood frequency analysis',
    desc: 'Flood magnitude for a return period from a list of annual peaks, by the Gumbel, log-normal, and log-Pearson Type III distributions.',
    keys: 'flood frequency gumbel extreme value log pearson type III lognormal annual peak return period frequency factor',
    inputs: [
      { k: 'data', text: true, rows: 4, label: 'Annual peak flows (any units), separated by commas, spaces, or new lines',
        d: '1120, 980, 1540, 2010, 870, 1310, 1660, 1220, 2450, 1090, 1430, 1780, 950, 1370, 1900, 1150, 1610, 2230, 1040, 1490' },
      { k: 'T', label: 'Return period T', d: 100, unit: 'years' }
    ],
    compute: function (v) {
      const a = CE.parseNums(v.data);
      if (a.length < 3 || !a.every(isFinite)) return { warn: 'Enter at least three numbers.' };
      if (!a.every(function (x) { return x > 0; })) return { warn: 'All flows must be greater than zero for the log distributions.' };
      if (!(v.T > 1)) return { warn: 'The return period must be greater than 1 year.' };
      const s = stats(a), sl = stats(a.map(function (x) { return Math.log10(x); }));
      if (!(s.sd > 0)) return { warn: 'The flows are all the same, so there is nothing to fit.' };
      const kg = -Math.sqrt(6) / Math.PI * (0.5772157 + Math.log(Math.log(v.T / (v.T - 1))));
      const z = zExceed(1 / v.T), G = sl.skew;
      const k3 = Math.abs(G) < 1e-6 ? z : 2 / G * (Math.pow(1 + G * z / 6 - G * G / 36, 3) - 1);
      return { out: [N('Number of years', s.n), N('Mean', s.mean), N('Standard deviation', s.sd), N('Skew coefficient', s.skew),
        N('Mean of log₁₀ values', sl.mean), N('Standard deviation of log₁₀ values', sl.sd), N('Skew of log₁₀ values', G),
        N('Gumbel frequency factor K', kg), N('Gumbel estimate', s.mean + kg * s.sd, '', 1),
        N('Standard normal variate z', z), N('Log-normal estimate', Math.pow(10, sl.mean + z * sl.sd), '', 1),
        N('Log-Pearson III frequency factor K', k3), N('Log-Pearson III estimate', Math.pow(10, sl.mean + k3 * sl.sd), '', 1)],
        note: 'Results are in the same units as the data. With fewer than about 10 years of record the estimates are very uncertain.' };
    },
    formula:
      '<div class="eq">x<sub>T</sub> = x̄ + K·s</div>' +
      '<div class="eq">Gumbel: K = −(√6/π)·[0.5772 + ln ln(T/(T − 1))]</div>' +
      '<div class="eq">Log-normal: log x<sub>T</sub> = mean + z·s of the log₁₀ values</div>' +
      '<div class="eq">Log-Pearson III: K ≈ (2/G)·[(1 + G·z/6 − G²/36)³ − 1]</div>' +
      '<p>s is the sample standard deviation (n − 1) and G is the sample skew of the log₁₀ values, with no regional skew weighting. The Gumbel K is the large-sample form; some textbooks use a table of K that depends on the record length and gives slightly larger values. The log-Pearson K uses the Wilson-Hilferty approximation in place of the frequency factor table, which is close for skews between about −1 and +1. z comes from a standard approximation accurate to about 0.0005.</p>'
  });

  add({
    id: 'wr-uh', cat: C,
    title: 'Unit hydrograph convolution',
    desc: 'Direct runoff hydrograph from excess rainfall pulses and unit hydrograph ordinates.',
    keys: 'unit hydrograph convolution direct runoff hydrograph excess rainfall storm hydrograph',
    inputs: [
      { k: 'P', text: true, rows: 2, d: '0.5, 1.5, 1.0', label: 'Excess rainfall in each time step, in unit hydrograph depth units (for example inches or cm)' },
      { k: 'UH', text: true, rows: 3, d: '0, 100, 300, 200, 100, 50, 0', label: 'Unit hydrograph ordinates at each time step (flow per unit depth)' },
      { k: 'dt', label: 'Time step', d: 1, unit: 'hr' }
    ],
    compute: function (v) {
      const P = CE.parseNums(v.P), Uh = CE.parseNums(v.UH);
      if (!P.length || !Uh.length || !P.every(isFinite) || !Uh.every(isFinite)) return { warn: 'Enter numbers for the rainfall pulses and the unit hydrograph.' };
      if (!(v.dt > 0)) return { warn: 'The time step must be greater than zero.' };
      const Qd = [];
      for (let k = 0; k < P.length + Uh.length - 1; k++) {
        let s = 0;
        for (let m = 0; m < P.length; m++) if (k - m >= 0 && k - m < Uh.length) s += P[m] * Uh[k - m];
        Qd.push(s);
      }
      const peak = Math.max.apply(null, Qd), ip = Qd.indexOf(peak), xs = Qd.map(function (q, i) { return i * v.dt; });
      return { out: [N('Peak direct runoff', peak, 'flow units', 1), N('Time of the peak', ip * v.dt, 'hr', 1),
        N('Total excess rainfall', P.reduce(function (a, c) { return a + c; }, 0), 'depth units'),
        N('Sum of runoff ordinates × time step', Qd.reduce(function (a, c) { return a + c; }, 0) * v.dt, 'flow·hr')],
        html: tbl(['Time (hr)', 'Direct runoff'], Qd.map(function (q, i) { return [fmt(xs[i]), fmt(q)]; }), 0),
        diagram: { xs: xs, series: [{ name: 'Direct runoff hydrograph', unit: '', ys: Qd }] } };
    },
    formula:
      '<div class="eq">Q<sub>n</sub> = Σ P<sub>m</sub>·U<sub>n−m+1</sub></div>' +
      '<p>The unit hydrograph must be for the same duration as the rainfall time step, and its ordinates are listed at that same spacing, starting at time zero. The first rainfall pulse starts at time zero. Add baseflow separately to get the total streamflow.</p>'
  });

  add({
    id: 'wr-scsuh', cat: C,
    title: 'SCS triangular unit hydrograph',
    desc: 'Time to peak, peak discharge, and base time from the SCS (NRCS) triangular unit hydrograph.',
    keys: 'SCS NRCS triangular unit hydrograph peak discharge time to peak lag time 484',
    inputs: [
      { k: 'A', label: 'Drainage area A', u: 'km2', d: [10, 4] },
      { k: 'tc', label: 'Time of concentration t<sub>c</sub>', d: 1.5, unit: 'hr' },
      { k: 'D', label: 'Duration of excess rainfall D', d: 0.5, unit: 'hr' },
      { k: 'Qd', label: 'Runoff depth Q', u: 'mm', d: [25, 1] }
    ],
    compute: function (v, sys) {
      if (!(v.A > 0 && v.tc > 0 && v.D > 0 && v.Qd > 0)) return { warn: 'All inputs must be greater than zero.' };
      const tl = 0.6 * v.tc, Tp = v.D / 2 + tl;
      const qp = us(sys) ? 484 * (v.A / 2.5899881) * (v.Qd / 25.4) / Tp * 0.028316847 : 0.208 * v.A * v.Qd / Tp;
      return { out: [N('Lag time t<sub>L</sub> = 0.6t<sub>c</sub>', tl, 'hr'), N('Time to peak T<sub>p</sub>', Tp, 'hr', 1),
        U('Peak discharge q<sub>p</sub>', qp, 'Q', 1), N('Base time T<sub>b</sub> = 2.67T<sub>p</sub>', 2.67 * Tp, 'hr')] };
    },
    formula:
      '<div class="eq">t<sub>L</sub> = 0.6·t<sub>c</sub>, T<sub>p</sub> = D/2 + t<sub>L</sub>, T<sub>b</sub> = 2.67·T<sub>p</sub></div>' +
      '<div class="eq">US: q<sub>p</sub> = 484·A·Q / T<sub>p</sub>, with A in mi², Q in inches, T<sub>p</sub> in hours, q<sub>p</sub> in cfs</div>' +
      '<div class="eq">SI: q<sub>p</sub> = 0.208·A·Q / T<sub>p</sub>, with A in km², Q in mm, T<sub>p</sub> in hours, q<sub>p</sub> in m³/s</div>' +
      '<p>Enter a runoff depth of 1 inch (or 1 mm or 10 mm) to get the unit hydrograph peak. The factor 484 fits typical watersheds; flat or steep terrain can call for a different peak rate factor.</p>'
  });

  add({
    id: 'wr-muskingum', cat: C,
    title: 'Muskingum channel routing',
    desc: 'Route an inflow hydrograph through a river reach with the Muskingum method.',
    keys: 'flood routing muskingum channel routing hydrograph attenuation lag K X',
    inputs: [
      { k: 'K', label: 'Travel time K', d: 2, unit: 'hr' },
      { k: 'X', label: 'Weighting factor X', d: 0.2, unit: '' },
      { k: 'dt', label: 'Time step Δt', d: 1, unit: 'hr' },
      { k: 'I', text: true, rows: 3, d: '10, 20, 50, 80, 60, 40, 30, 20, 10, 10', label: 'Inflow hydrograph ordinates at each time step (any flow units)' }
    ],
    compute: function (v) {
      const I = CE.parseNums(v.I);
      if (I.length < 2 || !I.every(isFinite)) return { warn: 'Enter at least two inflow values.' };
      if (!(v.K > 0 && v.dt > 0) || v.X < 0 || v.X > 0.5) return { warn: 'K and Δt must be positive and X must be between 0 and 0.5.' };
      const den = v.K - v.K * v.X + 0.5 * v.dt;
      const C0 = (-v.K * v.X + 0.5 * v.dt) / den, C1 = (v.K * v.X + 0.5 * v.dt) / den, C2 = (v.K - v.K * v.X - 0.5 * v.dt) / den;
      const O = [I[0]];
      for (let i = 1; i < I.length; i++) O.push(C0 * I[i] + C1 * I[i - 1] + C2 * O[i - 1]);
      const pi = Math.max.apply(null, I), po = Math.max.apply(null, O), xs = I.map(function (q, i) { return i * v.dt; });
      const res = { out: [N('C₀', C0), N('C₁', C1), N('C₂', C2), N('Peak inflow', pi, 'flow units'), N('Peak outflow', po, 'flow units', 1),
        N('Peak attenuation', pi - po, 'flow units'), N('Lag of the peak', (O.indexOf(po) - I.indexOf(pi)) * v.dt, 'hr')],
        html: tbl(['Time (hr)', 'Inflow', 'Outflow'], I.map(function (q, i) { return [fmt(xs[i]), fmt(q), fmt(O[i])]; }), 0),
        diagram: { xs: xs, series: [{ name: 'Inflow', unit: '', ys: I }, { name: 'Outflow', unit: '', ys: O }] } };
      if (C0 < 0 || C2 < 0) res.warn = 'A routing coefficient is negative, which can give negative or oscillating outflows. Keep Δt between 2KX and 2K(1 − X).';
      return res;
    },
    formula:
      '<div class="eq">O₂ = C₀I₂ + C₁I₁ + C₂O₁</div>' +
      '<div class="eq">C₀ = (−KX + 0.5Δt)/d, C₁ = (KX + 0.5Δt)/d, C₂ = (K − KX − 0.5Δt)/d, d = K − KX + 0.5Δt</div>' +
      '<p>C₀ + C₁ + C₂ = 1. The initial outflow is set equal to the first inflow. K and Δt must be in the same time units. X is 0 for a reservoir and around 0.2 for many natural streams.</p>'
  });

  add({
    id: 'wr-levelpool', cat: C,
    title: 'Reservoir routing (level pool)',
    desc: 'Route an inflow hydrograph through a reservoir or detention pond using a storage-outflow table.',
    keys: 'reservoir routing level pool storage indication modified puls detention pond flood routing',
    inputs: [
      { k: 'SO', text: true, rows: 5, d: ['0, 0\n50000, 5\n120000, 20\n250000, 60\n500000, 150', '0, 0\n1500000, 150\n4000000, 600\n8000000, 2000\n16000000, 5000'],
        label: function (s) { return 'Storage-outflow table, one pair per line: storage (' + (us(s) ? 'ft³' : 'm³') + '), outflow (' + (us(s) ? 'cfs' : 'm³/s') + ')'; } },
      { k: 'I', text: true, rows: 3, d: ['10, 20, 50, 80, 60, 40, 30, 20, 10, 10', '300, 600, 1500, 2500, 1900, 1200, 900, 600, 300, 300'],
        label: function (s) { return 'Inflow hydrograph ordinates at each time step (' + (us(s) ? 'cfs' : 'm³/s') + ')'; } },
      { k: 'dt', label: 'Time step Δt', d: 1, unit: 'hr' }
    ],
    compute: function (v, sys) {
      const tab = CE.parseTable(v.SO), I = CE.parseNums(v.I), dt = v.dt * 3600;
      if (tab.length < 2 || !allNum(tab, 2)) return { warn: 'The storage-outflow table needs at least two lines of "storage, outflow".' };
      if (I.length < 2 || !I.every(isFinite)) return { warn: 'Enter at least two inflow values.' };
      if (!(dt > 0)) return { warn: 'The time step must be greater than zero.' };
      const S = tab.map(function (r) { return r[0]; }), Ot = tab.map(function (r) { return r[1]; });
      for (let i = 1; i < S.length; i++) if (!(S[i] > S[i - 1] && Ot[i] > Ot[i - 1])) return { warn: 'Storage and outflow must both increase down the table.' };
      const Gt = S.map(function (s, i) { return 2 * s / dt + Ot[i]; });
      const O = [I[0]], St = [interp(I[0], Ot, S)];
      let off = I[0] < Ot[0] || I[0] > Ot[Ot.length - 1];
      for (let i = 1; i < I.length; i++) {
        const G2 = I[i - 1] + I[i] + 2 * St[i - 1] / dt - O[i - 1];
        if (G2 > Gt[Gt.length - 1] || G2 < Gt[0]) off = true;
        const o = interp(G2, Gt, Ot);
        O.push(o); St.push((G2 - o) * dt / 2);
      }
      const pi = Math.max.apply(null, I), po = Math.max.apply(null, O), xs = I.map(function (q, i) { return i * v.dt; });
      const fu = us(sys) ? 'cfs' : 'm³/s', su = us(sys) ? 'ft³' : 'm³';
      const res = { out: [N('Peak inflow', pi, fu), N('Peak outflow', po, fu, 1), N('Peak reduction', 100 * (pi - po) / pi, '%'),
        N('Maximum storage', Math.max.apply(null, St), su, 1), N('Time of peak outflow', O.indexOf(po) * v.dt, 'hr')],
        html: tbl(['Time (hr)', 'Inflow (' + fu + ')', 'Outflow (' + fu + ')', 'Storage (' + su + ')'], I.map(function (q, i) { return [fmt(xs[i]), fmt(q), fmt(O[i]), fmt(St[i])]; }), 0),
        diagram: { xs: xs, series: [{ name: 'Inflow', unit: '', ys: I }, { name: 'Outflow', unit: '', ys: O }] } };
      if (off) res.warn = 'The routing went outside the storage-outflow table, where values are held at the end of the table. Extend the table.';
      return res;
    },
    formula:
      '<div class="eq">(2S₂/Δt + O₂) = I₁ + I₂ + (2S₁/Δt − O₁)</div>' +
      '<p>The storage indication (modified Puls) method. The table is turned into a curve of 2S/Δt + O against O, and each step reads the new outflow from it by linear interpolation. The reservoir starts at steady state with outflow equal to the first inflow. Storage is the volume above the level where outflow starts.</p>'
  });

  add({
    id: 'wr-horton', cat: C,
    title: 'Horton infiltration',
    desc: 'Infiltration capacity and cumulative infiltration at time t from the Horton equation.',
    keys: 'horton infiltration capacity decay rainfall losses hydrology',
    inputs: [
      { k: 'f0', label: 'Initial infiltration capacity f₀', u: 'int', d: [75, 3] },
      { k: 'fc', label: 'Final infiltration capacity f<sub>c</sub>', u: 'int', d: [10, 0.4] },
      { k: 'k', label: 'Decay constant k', d: 2, unit: '1/hr' },
      { k: 't', label: 'Time t', d: 1, unit: 'hr' }
    ],
    compute: function (v) {
      if (!(v.f0 >= v.fc && v.fc >= 0 && v.k > 0 && v.t >= 0)) return { warn: 'f₀ must be at least f<sub>c</sub>, and k must be greater than zero.' };
      const e = Math.exp(-v.k * v.t);
      return { out: [U('Infiltration capacity at time t', v.fc + (v.f0 - v.fc) * e, 'int', 1),
        U('Cumulative infiltration to time t', v.fc * v.t + (v.f0 - v.fc) / v.k * (1 - e), 'mm', 1)] };
    },
    formula:
      '<div class="eq">f(t) = f<sub>c</sub> + (f₀ − f<sub>c</sub>)·e<sup>−kt</sup></div>' +
      '<div class="eq">F(t) = f<sub>c</sub>·t + [(f₀ − f<sub>c</sub>)/k]·(1 − e<sup>−kt</sup>)</div>' +
      '<p>Assumes the rainfall rate stays above the infiltration capacity, so the soil always takes water at capacity.</p>'
  });

  add({
    id: 'wr-greenampt', cat: C,
    title: 'Green-Ampt infiltration',
    desc: 'Cumulative infiltration and infiltration rate at time t from the Green-Ampt equation for ponded conditions.',
    keys: 'green ampt infiltration wetting front suction hydraulic conductivity ponding',
    inputs: [
      { k: 'K', label: 'Hydraulic conductivity K', u: 'int', d: [6.5, 0.26] },
      { k: 'psi', label: 'Wetting front suction head ψ', u: 'mm', d: [166.8, 6.57] },
      { k: 'dth', label: 'Change in moisture content Δθ', d: 0.3, unit: '' },
      { k: 't', label: 'Time t', d: 1, unit: 'hr' }
    ],
    compute: function (v) {
      if (!(v.K > 0 && v.psi > 0 && v.dth > 0 && v.t > 0)) return { warn: 'All inputs must be greater than zero.' };
      const pd = v.psi * v.dth, kt = v.K * v.t;
      const F = bisect(function (x) { return x - pd * Math.log(1 + x / pd) - kt; }, 1e-12, kt + pd * 1e4 + 1e4);
      return { out: [U('Cumulative infiltration F', F, 'mm', 1), U('Infiltration rate f', v.K * (1 + pd / F), 'int', 1), U('ψ·Δθ', pd, 'mm')] };
    },
    formula:
      '<div class="eq">F − ψΔθ·ln(1 + F/(ψΔθ)) = K·t</div>' +
      '<div class="eq">f = K·(1 + ψΔθ/F)</div>' +
      '<p>Water is ponded on the surface from time zero. F is found by bisection. Δθ is the porosity minus the initial moisture content. The defaults are typical textbook values for a silt loam.</p>'
  });

  add({
    id: 'wr-detention', cat: C,
    title: 'Detention storage (modified rational method)',
    desc: 'Required detention volume for a small site: the storm duration that needs the most storage for a given allowable release rate.',
    keys: 'detention pond storage volume modified rational method stormwater release rate',
    inputs: [
      { k: 'C', label: 'Runoff coefficient C (developed site)', d: 0.7, unit: '' },
      { k: 'A', label: 'Drainage area A', u: 'ha', d: [5, 12] },
      { k: 'tc', label: 'Time of concentration t<sub>c</sub>', d: 15, unit: 'min' },
      { k: 'Qa', label: 'Allowable release rate', u: 'Q', d: [0.3, 10] },
      { k: 'a', label: function (s) { return 'IDF coefficient a (for i in ' + (us(s) ? 'in/hr' : 'mm/hr') + ')'; }, d: [1500, 60], unit: '', cv: 0.03937008 },
      { k: 'b', label: 'IDF coefficient b', d: 10, unit: 'min' },
      { k: 'c', label: 'IDF exponent c', d: 0.8, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.C > 0 && v.C <= 1 && v.A > 0 && v.tc > 0 && v.Qa > 0 && v.a > 0 && v.tc + v.b > 0)) return { warn: 'Check the inputs: C between 0 and 1, and area, t<sub>c</sub>, release rate, and a greater than zero.' };
      let best = { S: -Infinity };
      for (let td = v.tc; td <= 1440; td += 1) {
        const i = CE.toSI(v.a / Math.pow(td + v.b, v.c), 'int', sys), Qp = v.C * i * v.A / 360;
        const S = Qp * td * 60 - v.Qa * (td + v.tc) * 60 / 2;
        if (S > best.S) best = { S: S, td: td, i: i, Qp: Qp };
      }
      const out = [N('Critical storm duration', best.td, 'min', 1), U('Rainfall intensity at that duration', best.i, 'int'),
        U('Peak inflow at that duration', best.Qp, 'Q'), U('Required storage volume', Math.max(0, best.S), 'vol', 1)];
      if (us(sys)) out.push(N('Required storage volume', Math.max(0, best.S) / 0.028316847 / 43560, 'acre·ft'));
      return { out: out, warn: best.S <= 0 ? 'The allowable release is at least the peak inflow, so no storage is needed.' : undefined };
    },
    formula:
      '<div class="eq">Q<sub>p</sub> = C·i(t<sub>d</sub>)·A, with i = a / (t<sub>d</sub> + b)<sup>c</sup></div>' +
      '<div class="eq">S(t<sub>d</sub>) = Q<sub>p</sub>·t<sub>d</sub> − Q<sub>a</sub>·(t<sub>d</sub> + t<sub>c</sub>)/2</div>' +
      '<p>The inflow hydrograph for a storm of duration t<sub>d</sub> is a trapezoid that rises over t<sub>c</sub>, holds at Q<sub>p</sub>, and falls over t<sub>c</sub>, so its volume is Q<sub>p</sub>·t<sub>d</sub>. The outflow is taken as a triangle that rises to the allowable release at the end of the storm and ends when the inflow ends. The tool tries every duration from t<sub>c</sub> to 24 hours in 1 minute steps and reports the largest storage. This is a preliminary sizing method for small sites, and agencies use several versions of it, so check which form your course or local manual uses.</p>'
  });

  add({
    id: 'wr-budget', cat: C,
    title: 'Reservoir water budget',
    desc: 'Change in storage and water level of a lake or reservoir from precipitation, evaporation, seepage, inflow, and outflow.',
    keys: 'water balance water budget storage change evaporation precipitation seepage lake reservoir hydrologic cycle',
    inputs: [
      { k: 'A', label: 'Water surface area', u: 'ha', d: [100, 250] },
      { k: 'days', label: 'Length of the period', d: 30, unit: 'days' },
      { k: 'P', label: 'Precipitation depth', u: 'mm', d: [50, 2] },
      { k: 'E', label: 'Evaporation depth', u: 'mm', d: [120, 5] },
      { k: 'G', label: 'Seepage loss depth', u: 'mm', d: [10, 0.5] },
      { k: 'Qi', label: 'Average inflow', u: 'Q', d: [0.5, 20] },
      { k: 'Qo', label: 'Average outflow', u: 'Q', d: [0.4, 15] }
    ],
    compute: function (v, sys) {
      if (!(v.A > 0 && v.days > 0)) return { warn: 'Area and the period must be greater than zero.' };
      const area = v.A * 1e4, sec = v.days * 86400;
      const dS = (v.P - v.E - v.G) / 1000 * area + (v.Qi - v.Qo) * sec;
      const out = [U('Inflow volume', v.Qi * sec, 'vol'), U('Outflow volume', v.Qo * sec, 'vol'), U('Precipitation volume', v.P / 1000 * area, 'vol'),
        U('Evaporation volume', v.E / 1000 * area, 'vol'), U('Seepage volume', v.G / 1000 * area, 'vol'),
        U('Change in storage ΔS', dS, 'vol', 1), U('Change in water level', dS / area, 'L', 1)];
      if (us(sys)) out.push(N('Change in storage ΔS', dS / 0.028316847 / 43560, 'acre·ft'));
      return { out: out };
    },
    formula:
      '<div class="eq">ΔS = (P − E − G)·A + (Q<sub>in</sub> − Q<sub>out</sub>)·Δt</div>' +
      '<p>The surface area is held constant over the period, so the level change is ΔS/A. To solve for an unknown term such as evaporation, adjust it until ΔS matches the measured storage change.</p>'
  });

  // ---------------------------------------------------------------- Groundwater

  add({
    id: 'wr-gwdarcy', cat: C,
    title: "Darcy's law for groundwater flow",
    desc: 'Flow through an aquifer or soil sample, the Darcy velocity, and the seepage velocity.',
    keys: 'darcy law hydraulic conductivity gradient seepage velocity aquifer groundwater permeability',
    inputs: [
      { k: 'K', label: 'Hydraulic conductivity K', u: 'kd', d: [10, 30] },
      { k: 'h1', label: 'Head at the upstream point h₁', u: 'L', d: [50, 160] },
      { k: 'h2', label: 'Head at the downstream point h₂', u: 'L', d: [48, 154] },
      { k: 'L', label: 'Distance between the points L', u: 'L', d: [400, 1200] },
      { k: 'A', label: 'Flow area A', u: 'A', d: [500, 5000] },
      { k: 'ne', label: 'Effective porosity n<sub>e</sub>', d: 0.25, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.K > 0 && v.L > 0 && v.A > 0 && v.ne > 0 && v.ne <= 1)) return { warn: 'K, L, and A must be positive and the porosity between 0 and 1.' };
      const i = (v.h1 - v.h2) / v.L, q = v.K * i, Q = q * v.A;
      const out = [N('Hydraulic gradient i', i), N('Flow Q', us(sys) ? Q / 0.028316847 : Q, us(sys) ? 'ft³/day' : 'm³/day', 1),
        U('Darcy velocity (specific discharge) q', q, 'kd'), U('Seepage velocity q/n<sub>e</sub>', q / v.ne, 'kd', 1)];
      if (us(sys)) out.push(N('Flow Q', Q / 0.028316847 * 7.48052 / 1440, 'gpm'));
      else out.push(N('Flow Q', Q / 86.4, 'L/s'));
      if (q !== 0) out.push(N('Travel time between the points', v.L / Math.abs(q / v.ne), 'days'));
      return { out: out };
    },
    formula:
      '<div class="eq">Q = K·i·A, i = (h₁ − h₂)/L</div>' +
      '<div class="eq">q = K·i, seepage velocity v<sub>s</sub> = q / n<sub>e</sub></div>' +
      '<p>Laminar flow through a saturated, uniform medium. The seepage velocity is the average speed of the water itself, which is what moves a contaminant.</p>'
  });

  add({
    id: 'wr-well', cat: C,
    title: 'Steady flow to a well (Thiem)',
    desc: 'Pumping rate from heads at two observation wells for a confined or unconfined aquifer at steady state.',
    keys: 'thiem equation well hydraulics confined unconfined aquifer steady state drawdown observation well dupuit',
    inputs: [
      { k: 't', label: 'Aquifer', options: [['conf', 'Confined'], ['unconf', 'Unconfined']] },
      { k: 'K', label: 'Hydraulic conductivity K', u: 'kd', d: [20, 65] },
      { k: 'b', label: 'Aquifer thickness b', u: 'L', d: [15, 50], show: function (v) { return v.t === 'conf'; } },
      { k: 'r1', label: 'Distance to observation well 1, r₁', u: 'L', d: [30, 100] },
      { k: 'h1', label: 'Head at well 1, h₁ (above the aquifer base)', u: 'L', d: [22, 72] },
      { k: 'r2', label: 'Distance to observation well 2, r₂', u: 'L', d: [120, 400] },
      { k: 'h2', label: 'Head at well 2, h₂ (above the aquifer base)', u: 'L', d: [24, 79] }
    ],
    compute: function (v, sys) {
      if (!(v.K > 0 && v.r1 > 0 && v.r2 > 0) || v.r1 === v.r2) return { warn: 'K and both distances must be positive, and the two distances must differ.' };
      const ln = Math.log(v.r2 / v.r1);
      let Q;
      const out = [];
      if (v.t === 'conf') {
        if (!(v.b > 0)) return { warn: 'Aquifer thickness must be greater than zero.' };
        Q = 2 * Math.PI * v.K * v.b * (v.h2 - v.h1) / ln;
        out.push(U('Transmissivity T = Kb', v.K * v.b, 'Tq'));
      } else {
        if (!(v.h1 > 0 && v.h2 > 0)) return { warn: 'For an unconfined aquifer the heads are saturated thicknesses and must be positive.' };
        Q = Math.PI * v.K * (v.h2 * v.h2 - v.h1 * v.h1) / ln;
      }
      out.unshift(N('Pumping rate Q', us(sys) ? Q / 0.028316847 : Q, us(sys) ? 'ft³/day' : 'm³/day', 1));
      out.push(U('Pumping rate Q', Q / 86.4, 'gpm', 1), U('Drawdown difference between the wells', v.h2 - v.h1, 'L'));
      return { out: out };
    },
    formula:
      '<div class="eq">Confined: Q = 2πKb(h₂ − h₁) / ln(r₂/r₁)</div>' +
      '<div class="eq">Unconfined: Q = πK(h₂² − h₁²) / ln(r₂/r₁)</div>' +
      '<p>Steady radial flow to a fully penetrating well in a uniform aquifer. For the unconfined case, heads are measured from the aquifer base. The pumped well itself can serve as one of the points, with r equal to the well radius, if well losses are small.</p>'
  });

  function wellFn(u) {
    if (u > 10) return Math.exp(-u) / u * (1 - 1 / u + 2 / (u * u));
    let s = -0.5772156649 - Math.log(u), p = 1;
    for (let n = 1; n < 120; n++) { p *= u / n; s += (n % 2 ? 1 : -1) * p / n; }
    return s;
  }

  add({
    id: 'wr-theis', cat: C,
    title: 'Unsteady flow to a well (Theis and Cooper-Jacob)',
    desc: 'Drawdown near a well pumping from a confined aquifer, from the Theis well function and the Cooper-Jacob approximation.',
    keys: 'theis well function W(u) cooper jacob drawdown transmissivity storativity pumping test confined aquifer',
    inputs: [
      { k: 'Q', label: 'Pumping rate Q', u: 'gpm', d: [20, 300] },
      { k: 'T', label: 'Transmissivity T', u: 'Tq', d: [500, 5000] },
      { k: 'S', label: 'Storativity S', d: 0.0002, unit: '' },
      { k: 'r', label: 'Distance from the well r', u: 'L', d: [50, 150] },
      { k: 't', label: 'Time since pumping started t', d: 1, unit: 'days' }
    ],
    compute: function (v) {
      if (!(v.Q > 0 && v.T > 0 && v.S > 0 && v.r > 0 && v.t > 0)) return { warn: 'All inputs must be greater than zero.' };
      const Q = v.Q * 86.4, u = v.r * v.r * v.S / (4 * v.T * v.t), W = wellFn(u);
      const arg = 2.25 * v.T * v.t / (v.r * v.r * v.S);
      const out = [N('u = r²S / (4Tt)', u), N('Well function W(u)', W), U('Drawdown by Theis', Q * W / (4 * Math.PI * v.T), 'L', 1)];
      if (arg > 1) out.push(U('Drawdown by Cooper-Jacob', 2.302585 * Q / (4 * Math.PI * v.T) * Math.log10(arg), 'L'));
      else out.push(T('Drawdown by Cooper-Jacob', 'Not valid at this u'));
      return { out: out, warn: u > 0.05 ? 'u is above about 0.05, so the Cooper-Jacob approximation is not reliable here. Use the Theis value.' : undefined };
    },
    formula:
      '<div class="eq">s = Q·W(u) / (4πT), u = r²S / (4Tt)</div>' +
      '<div class="eq">W(u) = −0.5772 − ln u + u − u²/(2·2!) + u³/(3·3!) − …</div>' +
      '<div class="eq">Cooper-Jacob: s = [2.3Q / (4πT)]·log₁₀[2.25Tt / (r²S)]</div>' +
      '<p>Confined, uniform aquifer of infinite extent, with a fully penetrating well pumped at a constant rate. Cooper-Jacob drops all but the first two terms of the series, which is fine when u is small (below about 0.01 to 0.05).</p>'
  });
})();
