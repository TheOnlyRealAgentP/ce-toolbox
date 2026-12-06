// Statics, mechanics of materials, and structural analysis.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt;
  const C = 'Structures';
  const rad = function (d) { return d * Math.PI / 180; };
  const deg = function (r) { return r * 180 / Math.PI; };

  // Lines of free text split into tokens: "P, 20, 2" gives ['P', '20', '2'].
  function lines(str) {
    return String(str).split(/\n+/).map(function (l) { return l.trim(); }).filter(function (l) { return l; })
      .map(function (l) { return l.split(/[\s,;]+/).filter(function (t) { return t !== ''; }); });
  }
  function safe(s) { return String(s).replace(/[<>&]/g, ''); }
  // Sample points along a member, with a pair of points on each side of every jump.
  function sample(L, jumps, n) {
    const xs = [];
    for (let i = 0; i <= n; i++) xs.push(L * i / n);
    jumps.forEach(function (j) { if (j > 0 && j < L) xs.push(j - L * 1e-9, j + L * 1e-9); });
    return xs.sort(function (a, b) { return a - b; });
  }

  // ---------------------------------------------------------------- 1. Beam with multiple loads
  add({
    id: 'sa-multibeam', cat: C,
    title: 'Beam with multiple loads',
    desc: 'Simply supported or cantilever beam with any mix of point loads, partial uniform loads, and applied moments. Gives reactions, maximum shear and moment, deflection, and diagrams.',
    keys: 'shear moment diagram superposition several loads point uniform couple deflection statics',
    inputs: [
      { k: 'sup', label: 'Supports', options: [['ss', 'Simply supported (pin at left end, roller at right end)'], ['cant', 'Cantilever (fixed at left end)']] },
      { k: 'L', label: 'Length L', u: 'L', d: [8, 24] },
      { k: 'loads', text: true, rows: 6,
        label: function (s) {
          return 'Loads, one per line, in ' + (s === 'us' ? 'kip, kip/ft, kip·ft, and ft' : 'kN, kN/m, kN·m, and m') +
            '. Downward loads and clockwise moments are positive.<br>P, load, x<br>W, intensity, x start, x end<br>M, moment, x';
        },
        d: ['P, 20, 2\nW, 5, 0, 8\nM, 10, 6', 'P, 10, 8\nW, 1, 0, 24\nM, 20, 18'] },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'I', label: 'Moment of inertia I', u: 'I', d: [100, 500] }
    ],
    compute: function (v, sys) {
      const L = v.L, EI = v.E * v.I; // kN·m²
      if (!(L > 0) || !(EI > 0)) return { warn: 'Length, E, and I must be greater than zero.' };
      const P = [], W = [], Mo = [], rs = lines(v.loads);
      if (!rs.length) return { warn: 'Enter at least one load.' };
      const tol = L * 1e-9;
      for (let r = 0; r < rs.length; r++) {
        const t = rs[r][0].toUpperCase(), n = rs[r].slice(1).map(Number), txt = '"' + safe(rs[r].join(', ')) + '"';
        if (n.some(function (x) { return !isFinite(x); })) return { warn: 'Could not read the line ' + txt + '.' };
        if (t === 'P' && n.length === 2) P.push([CE.toSI(n[0], 'F', sys), CE.toSI(n[1], 'L', sys)]);
        else if (t === 'W' && n.length === 3) W.push([CE.toSI(n[0], 'w', sys), CE.toSI(n[1], 'L', sys), CE.toSI(n[2], 'L', sys)]);
        else if (t === 'M' && n.length === 2) Mo.push([CE.toSI(n[0], 'M', sys), CE.toSI(n[1], 'L', sys)]);
        else return { warn: 'Could not read the line ' + txt + '. Use "P, load, x", "W, intensity, x start, x end", or "M, moment, x".' };
      }
      const xsAll = P.map(function (p) { return p[1]; }).concat(Mo.map(function (m) { return m[1]; }));
      W.forEach(function (w) { xsAll.push(w[1], w[2]); });
      if (xsAll.some(function (x) { return x < -tol || x > L + tol; })) return { warn: 'Every load position must be between 0 and L.' };
      if (W.some(function (w) { return !(w[2] > w[1]); })) return { warn: 'For a uniform load, x end must be greater than x start.' };

      let F = 0, mA = 0;
      P.forEach(function (p) { F += p[0]; mA += p[0] * p[1]; });
      W.forEach(function (w) { const len = w[2] - w[1]; F += w[0] * len; mA += w[0] * len * (w[1] + w[2]) / 2; });
      Mo.forEach(function (m) { mA += m[0]; });
      const ss = v.sup === 'ss';
      const R2 = ss ? mA / L : 0, R1 = F - R2, M0 = ss ? 0 : -mA;
      const Vf = function (x) {
        let s = R1;
        P.forEach(function (p) { if (p[1] < x) s -= p[0]; });
        W.forEach(function (w) { s -= w[0] * Math.min(Math.max(x - w[1], 0), w[2] - w[1]); });
        return s;
      };
      const Mf = function (x) {
        let s = M0 + R1 * x;
        P.forEach(function (p) { if (p[1] < x) s -= p[0] * (x - p[1]); });
        W.forEach(function (w) { const len = Math.min(Math.max(x - w[1], 0), w[2] - w[1]); s -= w[0] * len * (x - w[1] - len / 2); });
        Mo.forEach(function (m) { if (m[1] < x) s += m[0]; });
        return s;
      };
      // Deflection: integrate M/EI twice on a fine grid (trapezoid rule), then apply the support conditions.
      const N = 4000, h = L / N, Mg = [], Y = [0];
      for (let i = 0; i <= N; i++) Mg.push(Mf(i * h));
      let th = 0;
      for (let i = 1; i <= N; i++) {
        const thNew = th + (Mg[i - 1] + Mg[i]) / 2 * h / EI;
        Y.push(Y[i - 1] + (th + thNew) / 2 * h);
        th = thNew;
      }
      const yAt = function (i) { return ss ? Y[i] - Y[N] * i / N : Y[i]; };
      let iy = 0;
      for (let i = 1; i <= N; i++) if (Math.abs(yAt(i)) > Math.abs(yAt(iy))) iy = i;
      // Extreme shear and moment: scan the grid plus both sides of every jump.
      const scan = sample(L, xsAll, N);
      let xV = 0, xMp = 0, xMn = 0;
      scan.forEach(function (x) {
        if (Math.abs(Vf(x)) > Math.abs(Vf(xV))) xV = x;
        if (Mf(x) > Mf(xMp)) xMp = x;
        if (Mf(x) < Mf(xMn)) xMn = x;
      });
      const out = ss
        ? [{ l: 'Left reaction (upward positive)', v: R1, u: 'F' }, { l: 'Right reaction (upward positive)', v: R2, u: 'F' }]
        : [{ l: 'Vertical reaction at fixed end', v: R1, u: 'F' }, { l: 'Moment at fixed end (sagging positive)', v: M0, u: 'M' }];
      const snap = function (x) { return Math.abs(x) < 1e-6 * L ? 0 : (Math.abs(x - L) < 1e-6 * L ? L : x); };
      const zero = function (m) { return Math.abs(m) < 1e-9 * (Math.abs(mA) + Math.abs(F) * L + 1e-12) ? 0 : m; };
      out.push(
        { l: 'Total downward load', v: F, u: 'F' },
        { l: 'Maximum shear (absolute value)', v: Math.abs(Vf(xV)), u: 'F' },
        { l: 'Location of maximum shear', v: snap(xV), u: 'L' },
        { l: 'Maximum sagging moment', v: zero(Math.max(Mf(xMp), 0)), u: 'M', hi: 1 },
        { l: 'Location of maximum sagging moment', v: snap(xMp), u: 'L' },
        { l: 'Maximum hogging moment', v: zero(Math.max(-Mf(xMn), 0)), u: 'M', hi: 1 },
        { l: 'Location of maximum hogging moment', v: snap(xMn), u: 'L' },
        { l: 'Maximum deflection (' + (yAt(iy) <= 0 ? 'downward' : 'upward') + ')', v: Math.abs(yAt(iy)) * 1000, u: 'mm', hi: 1 },
        { l: 'Location of maximum deflection', v: iy * h, u: 'L' }
      );
      const xs = sample(L, xsAll, 200);
      const yInterp = function (x) { const f = Math.min(x / h, N), i = Math.min(Math.floor(f), N - 1); return (yAt(i) + (yAt(i + 1) - yAt(i)) * (f - i)) * 1000; };
      return { out: out, diagram: { xs: xs, series: [
        { name: 'Shear', u: 'F', ys: xs.map(Vf) },
        { name: 'Moment (sagging positive)', u: 'M', ys: xs.map(Mf) },
        { name: 'Deflection (upward positive)', u: 'mm', ys: xs.map(yInterp) }] } };
    },
    formula:
      '<p>Reactions come from equilibrium. For the simply supported beam, moments about the left support give the right reaction:</p>' +
      '<div class="eq">R<sub>right</sub> = (ΣP·x + Σw·(x₂ − x₁)·x<sub>c</sub> + ΣM) / L, R<sub>left</sub> = ΣF − R<sub>right</sub></div>' +
      '<p>Shear and moment at a section are the sums of the forces and moments to the left of it:</p>' +
      '<div class="eq">V(x) = R<sub>left</sub> − Σ loads left of x, M(x) = Σ moments of everything left of x about the section</div>' +
      '<div class="eq">Deflection: EI·y″ = M(x), integrated twice</div>' +
      '<p>x is measured from the left end. Downward loads are positive, and an applied moment is positive when it is clockwise. ' +
      'The deflection is integrated numerically on 4,000 intervals, so it is accurate to about four significant figures. ' +
      'Euler-Bernoulli theory with constant EI. Self-weight is not added.</p>'
  });

  // ---------------------------------------------------------------- 2. Truss solver
  add({
    id: 'sa-truss', cat: C,
    title: '2D truss solver',
    desc: 'Member forces and reactions for any pin-jointed plane truss, determinate or indeterminate, by the direct stiffness method.',
    keys: 'truss method of joints sections member forces zero-force direct stiffness statics pin jointed',
    inputs: [
      { k: 'joints', text: true, rows: 5, label: function (s) { return 'Joints, one per line: x, y (' + (s === 'us' ? 'ft' : 'm') + '). Joints are numbered 1, 2, 3 in the order listed.'; }, d: '0, 0\n4, 0\n8, 0\n2, 3\n6, 3' },
      { k: 'members', text: true, rows: 7, label: 'Members, one per line: joint, joint. Add a third value for relative EA if the members differ (default 1).', d: '1, 2\n2, 3\n1, 4\n4, 2\n2, 5\n5, 3\n4, 5' },
      { k: 'supports', text: true, rows: 3, label: 'Supports, one per line: joint, x restrained, y restrained (1 = yes, 0 = no). A pin is "1, 1" and a roller on a level surface is "0, 1".', d: '1, 1, 1\n3, 0, 1' },
      { k: 'loads', text: true, rows: 3, label: function (s) { return 'Joint loads, one per line: joint, Fx, Fy (' + (s === 'us' ? 'kip' : 'kN') + '). Right and up are positive.'; }, d: '2, 0, -20' }
    ],
    compute: function (v, sys) {
      const J = CE.parseTable(v.joints), Mb = CE.parseTable(v.members), Sp = CE.parseTable(v.supports), Ld = CE.parseTable(v.loads);
      const n = J.length, m = Mb.length, fin = function (r) { return r.every(isFinite); };
      const isJoint = function (j) { return Number.isInteger(j) && j >= 1 && j <= n; };
      if (n < 2 || J.some(function (r) { return r.length !== 2 || !fin(r); })) return { warn: 'Give at least two joints, each as "x, y".' };
      if (!m || Mb.some(function (r) { return r.length < 2 || r.length > 3 || !fin(r) || !isJoint(r[0]) || !isJoint(r[1]) || r[0] === r[1] || (r.length === 3 && !(r[2] > 0)); }))
        return { warn: 'Each member needs two different joint numbers that exist, and any relative EA must be positive.' };
      if (!Sp.length || Sp.some(function (r) { return r.length !== 3 || !fin(r) || !isJoint(r[0]); })) return { warn: 'Each support needs "joint, x restrained, y restrained".' };
      if (Ld.some(function (r) { return r.length !== 3 || !fin(r) || !isJoint(r[0]); })) return { warn: 'Each load needs "joint, Fx, Fy".' };
      const nd = 2 * n, K = [], F = new Array(nd).fill(0), fixed = new Array(nd).fill(false);
      for (let i = 0; i < nd; i++) K.push(new Array(nd).fill(0));
      const geo = [];
      for (let e = 0; e < m; e++) {
        const a = Mb[e][0] - 1, b = Mb[e][1] - 1, dx = J[b][0] - J[a][0], dy = J[b][1] - J[a][1], len = Math.hypot(dx, dy);
        if (!(len > 0)) return { warn: 'Member ' + (e + 1) + ' has zero length.' };
        const c = dx / len, s = dy / len, k = (Mb[e].length === 3 ? Mb[e][2] : 1) / len;
        geo.push({ a: a, b: b, c: c, s: s, k: k, len: len });
        const idx = [2 * a, 2 * a + 1, 2 * b, 2 * b + 1], t = [-c, -s, c, s];
        for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) K[idx[p]][idx[q]] += k * t[p] * t[q];
      }
      Sp.forEach(function (r) { if (r[1]) fixed[2 * (r[0] - 1)] = true; if (r[2]) fixed[2 * (r[0] - 1) + 1] = true; });
      Ld.forEach(function (r) { F[2 * (r[0] - 1)] += r[1]; F[2 * (r[0] - 1) + 1] += r[2]; });
      const nr = fixed.filter(function (x) { return x; }).length;
      const unstable = { warn: 'The truss is unstable: it is a mechanism or is not held against rigid-body movement. Check the members and supports.' };
      if (nr < 3 || m + nr < nd) return unstable;
      // Solve the free degrees of freedom by Gaussian elimination with partial pivoting.
      const free = [];
      for (let i = 0; i < nd; i++) if (!fixed[i]) free.push(i);
      const nf = free.length, A = free.map(function (i) { return free.map(function (j) { return K[i][j]; }).concat([F[i]]); });
      let scale = 0;
      for (let i = 0; i < nd; i++) scale = Math.max(scale, K[i][i]);
      for (let col = 0; col < nf; col++) {
        let piv = col;
        for (let r = col + 1; r < nf; r++) if (Math.abs(A[r][col]) > Math.abs(A[piv][col])) piv = r;
        if (Math.abs(A[piv][col]) < 1e-9 * scale) return unstable;
        const tmp = A[col]; A[col] = A[piv]; A[piv] = tmp;
        for (let r = col + 1; r < nf; r++) {
          const f = A[r][col] / A[col][col];
          if (f !== 0) for (let q = col; q <= nf; q++) A[r][q] -= f * A[col][q];
        }
      }
      const u = new Array(nd).fill(0);
      for (let r = nf - 1; r >= 0; r--) {
        let s = A[r][nf];
        for (let q = r + 1; q < nf; q++) s -= A[r][q] * u[free[q]];
        u[free[r]] = s / A[r][r];
      }
      let fmax = 0;
      F.forEach(function (x) { fmax = Math.max(fmax, Math.abs(x)); });
      const fu = CE.ul('F', sys), out = [];
      const deg2 = m + nr - nd;
      out.push({ l: 'Determinacy (m + r compared with 2j)', t: deg2 === 0 ? 'Statically determinate' : 'Indeterminate to degree ' + deg2 });
      const rowsT = [];
      geo.forEach(function (g, e) {
        let N = g.k * ((u[2 * g.b] - u[2 * g.a]) * g.c + (u[2 * g.b + 1] - u[2 * g.a + 1]) * g.s);
        if (Math.abs(N) < 1e-9 * (fmax || 1)) N = 0;
        const kind = N > 0 ? 'tension' : (N < 0 ? 'compression' : 'zero-force member');
        out.push({ l: 'Member ' + (e + 1) + ' (' + (g.a + 1) + '-' + (g.b + 1) + ') force, ' + kind, v: N, unit: fu, hi: 1 });
        rowsT.push([e + 1, (g.a + 1) + '-' + (g.b + 1), fmt(g.len), fmt(Math.abs(N)), N > 0 ? 'T' : (N < 0 ? 'C' : '0')]);
      });
      for (let i = 0; i < nd; i++) if (fixed[i]) {
        let R = -F[i];
        for (let j = 0; j < nd; j++) R += K[i][j] * u[j];
        if (Math.abs(R) < 1e-9 * (fmax || 1)) R = 0;
        out.push({ l: 'Reaction at joint ' + (Math.floor(i / 2) + 1) + ', ' + (i % 2 ? 'y' : 'x') + ' direction', v: R, unit: fu });
      }
      const res = { out: out, html: CE.tbl(['Member', 'Joints', 'Length (' + CE.ul('L', sys) + ')', 'Force (' + fu + ')', 'T or C'], rowsT, 2),
        note: 'Positive member forces are tension. Positive reactions act to the right or upward.' };
      if (deg2 > 0) res.warn = 'This truss is statically indeterminate, so the member forces depend on the relative EA values you entered.';
      return res;
    },
    formula:
      '<p>Each member has the axial stiffness matrix below in global coordinates, with c and s the cosine and sine of its angle:</p>' +
      '<div class="eq">k = (EA/L)·[c², cs; cs, s²] for each end, with opposite sign between the two ends</div>' +
      '<div class="eq">K·u = F for the unrestrained joint displacements, then N = (EA/L)·[(u<sub>j</sub> − u<sub>i</sub>)·c + (v<sub>j</sub> − v<sub>i</sub>)·s]</div>' +
      '<p>For a statically determinate truss (m + r = 2j) the forces match the method of joints and do not depend on EA. ' +
      'Loads act only at joints, members carry axial force only, and all joints are frictionless pins. ' +
      'The solver reports an unstable truss when the stiffness matrix is singular.</p>'
  });

  // ---------------------------------------------------------------- 3. Composite section
  add({
    id: 'sa-composite', cat: C,
    title: 'Composite section: centroid and moments of inertia',
    desc: 'Centroid, moments of inertia, section moduli, and radii of gyration for a shape built from rectangles, using the parallel axis theorem.',
    keys: 'centroid parallel axis theorem built-up section T-section L-section channel moment of inertia product of inertia',
    inputs: [
      { k: 'parts', text: true, rows: 5,
        label: function (s) { return 'Rectangles, one per line: width, height, x of its centroid, y of its centroid (' + (s === 'us' ? 'in' : 'mm') + '). Give a negative width to subtract a hole.'; },
        d: ['40, 200, 100, 100\n200, 40, 100, 220', '1.5, 8, 4, 4\n8, 1.5, 4, 8.75'] }
    ],
    compute: function (v, sys) {
      const R = CE.parseTable(v.parts);
      if (!R.length || R.some(function (r) { return r.length !== 4 || !r.every(isFinite) || r[0] === 0 || !(r[1] > 0); }))
        return { warn: 'Each line needs four numbers: width, height, x, y. The height must be positive.' };
      const P = R.map(function (r) { return r.map(function (x) { return CE.toSI(x, 'mm', sys); }); });
      let A = 0, Ax = 0, Ay = 0;
      P.forEach(function (p) { const a = p[0] * p[1]; A += a; Ax += a * p[2]; Ay += a * p[3]; });
      if (!(A > 0)) return { warn: 'The net area must be positive.' };
      const xb = Ax / A, yb = Ay / A;
      let Ix = 0, Iy = 0, Ixy = 0, top = -Infinity, bot = Infinity, lf = Infinity, rt = -Infinity;
      P.forEach(function (p) {
        const a = p[0] * p[1], w = Math.abs(p[0]), sgn = p[0] > 0 ? 1 : -1, dx = p[2] - xb, dy = p[3] - yb;
        Ix += sgn * w * Math.pow(p[1], 3) / 12 + a * dy * dy;
        Iy += sgn * p[1] * Math.pow(w, 3) / 12 + a * dx * dx;
        Ixy += a * dx * dy;
        if (sgn > 0) { top = Math.max(top, p[3] + p[1] / 2); bot = Math.min(bot, p[3] - p[1] / 2); lf = Math.min(lf, p[2] - w / 2); rt = Math.max(rt, p[2] + w / 2); }
      });
      const avg = (Ix + Iy) / 2, rr = Math.hypot((Ix - Iy) / 2, Ixy);
      return { out: [
        { l: 'Area A', v: A, u: 'Amm' },
        { l: 'Centroid x̄', v: xb, u: 'mm', hi: 1 },
        { l: 'Centroid ȳ', v: yb, u: 'mm', hi: 1 },
        { l: 'Moment of inertia I<sub>x</sub> about the centroid', v: Ix / 1e6, u: 'I', hi: 1 },
        { l: 'Moment of inertia I<sub>y</sub> about the centroid', v: Iy / 1e6, u: 'I', hi: 1 },
        { l: 'Product of inertia I<sub>xy</sub>', v: Ixy / 1e6, u: 'I' },
        { l: 'Section modulus S<sub>x</sub>, top fiber', v: Ix / (top - yb) / 1e3, u: 'S' },
        { l: 'Section modulus S<sub>x</sub>, bottom fiber', v: Ix / (yb - bot) / 1e3, u: 'S' },
        { l: 'Section modulus S<sub>y</sub>, smaller', v: Iy / Math.max(rt - xb, xb - lf) / 1e3, u: 'S' },
        { l: 'Radius of gyration r<sub>x</sub>', v: Math.sqrt(Ix / A), u: 'mm' },
        { l: 'Radius of gyration r<sub>y</sub>', v: Math.sqrt(Iy / A), u: 'mm' },
        { l: 'Major principal moment of inertia', v: (avg + rr) / 1e6, u: 'I' },
        { l: 'Minor principal moment of inertia', v: (avg - rr) / 1e6, u: 'I' }
      ] };
    },
    formula:
      '<div class="eq">x̄ = ΣA<sub>i</sub>x<sub>i</sub> / ΣA<sub>i</sub>, ȳ = ΣA<sub>i</sub>y<sub>i</sub> / ΣA<sub>i</sub></div>' +
      '<div class="eq">I<sub>x</sub> = Σ(b<sub>i</sub>h<sub>i</sub>³/12 + A<sub>i</sub>d<sub>y,i</sub>²), I<sub>y</sub> = Σ(h<sub>i</sub>b<sub>i</sub>³/12 + A<sub>i</sub>d<sub>x,i</sub>²), I<sub>xy</sub> = ΣA<sub>i</sub>d<sub>x,i</sub>d<sub>y,i</sub></div>' +
      '<p>d is the distance from each rectangle\'s centroid to the centroid of the whole shape. Holes count as negative area. ' +
      'Rectangles must have sides parallel to the x and y axes and must not overlap. The section moduli use the extreme fibers of the solid parts.</p>'
  });

  // ---------------------------------------------------------------- 4. Resultant of forces
  add({
    id: 'sa-resultant', cat: C,
    title: 'Resultant of coplanar forces',
    desc: 'Resultant force, its direction, its moment about the origin, and where its line of action crosses the axes.',
    keys: 'statics force system equivalent components vector sum moment couple line of action',
    inputs: [
      { k: 'forces', text: true, rows: 5,
        label: function (s) {
          return 'Forces, one per line: magnitude (' + (s === 'us' ? 'kip' : 'kN') + '), angle in degrees counterclockwise from +x, then x and y of the point of application (' +
            (s === 'us' ? 'ft' : 'm') + '). Leave off x and y for a force at the origin.';
        },
        d: '100, 30, 0, 0\n150, 120, 2, 0\n80, 270, 4, 1' }
    ],
    compute: function (v, sys) {
      const R = CE.parseTable(v.forces);
      if (!R.length || R.some(function (r) { return (r.length !== 2 && r.length !== 4) || !r.every(isFinite); }))
        return { warn: 'Each line needs "magnitude, angle" or "magnitude, angle, x, y".' };
      let Rx = 0, Ry = 0, M = 0;
      R.forEach(function (r) {
        const fx = r[0] * Math.cos(rad(r[1])), fy = r[0] * Math.sin(rad(r[1])), x = r[2] || 0, y = r[3] || 0;
        Rx += fx; Ry += fy; M += x * fy - y * fx;
      });
      const mag = Math.hypot(Rx, Ry), fu = CE.ul('F', sys), lu = CE.ul('L', sys), mu = CE.ul('M', sys);
      const tiny = 1e-9 * R.reduce(function (s, r) { return s + Math.abs(r[0]); }, 0);
      const clean = function (x) { return Math.abs(x) < tiny ? 0 : x; };
      const out = [
        { l: 'Resultant x component R<sub>x</sub>', v: clean(Rx), unit: fu },
        { l: 'Resultant y component R<sub>y</sub>', v: clean(Ry), unit: fu },
        { l: 'Resultant magnitude R', v: clean(mag), unit: fu, hi: 1 }
      ];
      if (mag > tiny) {
        let ang = deg(Math.atan2(clean(Ry), clean(Rx)));
        if (ang < 0) ang += 360;
        out.push({ l: 'Direction of R', v: ang, unit: '° counterclockwise from +x', hi: 1 });
      }
      out.push({ l: 'Moment about the origin (counterclockwise positive)', v: Math.abs(M) < tiny * 1e-3 ? 0 : M, unit: mu, hi: 1 });
      if (mag > tiny) {
        out.push({ l: 'Perpendicular distance from the origin to the line of action', v: Math.abs(M) / mag, unit: lu });
        out.push(Math.abs(Ry) > tiny ? { l: 'Line of action crosses the x axis at x', v: M / Ry, unit: lu } : { l: 'Line of action crosses the x axis at x', t: 'It is parallel to the x axis' });
        out.push(Math.abs(Rx) > tiny ? { l: 'Line of action crosses the y axis at y', v: -M / Rx, unit: lu } : { l: 'Line of action crosses the y axis at y', t: 'It is parallel to the y axis' });
      } else out.push({ l: 'Equivalent system', t: Math.abs(M) > 0 ? 'A pure couple' : 'In equilibrium' });
      return { out: out };
    },
    formula:
      '<div class="eq">R<sub>x</sub> = ΣF·cos θ, R<sub>y</sub> = ΣF·sin θ, R = √(R<sub>x</sub>² + R<sub>y</sub>²)</div>' +
      '<div class="eq">M<sub>O</sub> = Σ(x·F<sub>y</sub> − y·F<sub>x</sub>), d = |M<sub>O</sub>| / R</div>' +
      '<p>The single resultant that replaces the system acts along a line that crosses the x axis at x = M<sub>O</sub>/R<sub>y</sub> and the y axis at y = −M<sub>O</sub>/R<sub>x</sub>.</p>'
  });

  // ---------------------------------------------------------------- 5. Combined axial and bending
  add({
    id: 'sa-combined', cat: C,
    title: 'Combined axial load and bending',
    desc: 'Extreme fiber stresses for a rectangular section under axial load plus bending, with the eccentricity and a middle-third (kern) check.',
    keys: 'eccentric load P/A Mc/I kern middle third superposition column footing stress',
    inputs: [
      { k: 'P', label: 'Axial load P (tension positive, compression negative)', u: 'F', d: [-500, -100] },
      { k: 'M', label: 'Bending moment M', u: 'M', d: [40, 20] },
      { k: 'b', label: 'Width b', u: 'mm', d: [300, 12] },
      { k: 'h', label: 'Depth h (in the plane of bending)', u: 'mm', d: [500, 20] }
    ],
    compute: function (v) {
      if (!(v.b > 0 && v.h > 0)) return { warn: 'Width and depth must be greater than zero.' };
      const A = v.b * v.h, S = v.b * v.h * v.h / 6;
      const sa = v.P * 1000 / A, sb = Math.abs(v.M) * 1e6 / S;
      const out = [
        { l: 'Area A', v: A, u: 'Amm' },
        { l: 'Section modulus S = bh²/6', v: S / 1e3, u: 'S' },
        { l: 'Axial stress P/A', v: sa, u: 'sig' },
        { l: 'Bending stress M/S', v: sb, u: 'sig' },
        { l: 'Stress at the fiber where bending adds tension', v: sa + sb, u: 'sig', hi: 1 },
        { l: 'Stress at the fiber where bending adds compression', v: sa - sb, u: 'sig', hi: 1 },
        { l: 'Kern limit h/6', v: v.h / 6, u: 'mm' }
      ];
      if (v.P !== 0) {
        const e = Math.abs(v.M * 1000 / v.P);
        out.push({ l: 'Eccentricity e = M/P', v: e, u: 'mm' });
        out.push({ l: 'Middle-third check', t: e <= v.h / 6 ? 'Inside the kern: the whole section has stress of one sign' : 'Outside the kern: the stress changes sign across the section' });
      } else out.push({ l: 'Middle-third check', t: 'No axial load, so the stress changes sign at the centroid' });
      return { out: out };
    },
    formula:
      '<div class="eq">σ = P/A ± M·c/I = P/A ± M/S, with S = bh²/6 for a rectangle</div>' +
      '<div class="eq">e = M/P, and the whole section keeps one sign of stress when e ≤ h/6</div>' +
      '<p>Tension is positive. Linear elastic material, bending about one axis, and no buckling or second-order (P-delta) effects. ' +
      'For a footing or wall that cannot take tension, a load outside the middle third means part of the base lifts off and these stresses no longer apply.</p>'
  });

  // ---------------------------------------------------------------- 6. Torsion
  add({
    id: 'sa-torsion', cat: C,
    title: 'Torsion of circular shafts',
    desc: 'Maximum shear stress, angle of twist, and transmitted power for a solid or hollow circular shaft.',
    keys: 'torque polar moment of inertia J angle of twist power rpm shaft mechanics of materials',
    inputs: [
      { k: 's', label: 'Section', options: [['solid', 'Solid'], ['hollow', 'Hollow']] },
      { k: 'Do', label: 'Outside diameter', u: 'mm', d: [100, 4] },
      { k: 'Di', label: 'Inside diameter', u: 'mm', d: [60, 2.5], show: function (v) { return v.s === 'hollow'; } },
      { k: 'T', label: 'Torque T', u: 'M', d: [10, 8] },
      { k: 'L', label: 'Length L', u: 'L', d: [2, 6] },
      { k: 'G', label: 'Shear modulus G', u: 'E', d: [77, 11200] },
      { k: 'rpm', label: 'Rotational speed', d: 300, unit: 'rpm' }
    ],
    compute: function (v) {
      const di = v.s === 'hollow' ? v.Di : 0;
      if (!(v.Do > 0 && v.L > 0 && v.G > 0)) return { warn: 'Diameter, length, and G must be greater than zero.' };
      if (!(di >= 0 && di < v.Do)) return { warn: 'The inside diameter must be smaller than the outside diameter.' };
      const J = Math.PI * (Math.pow(v.Do, 4) - Math.pow(di, 4)) / 32; // mm⁴
      const tau = v.T * 1e6 * (v.Do / 2) / J, phi = v.T * 1e6 * v.L * 1000 / (v.G * 1000 * J);
      const out = [
        { l: 'Polar moment of inertia J', v: J / 1e6, u: 'I' },
        { l: 'Maximum shear stress τ<sub>max</sub> (outer surface)', v: tau, u: 'sig', hi: 1 }
      ];
      if (di > 0) out.push({ l: 'Shear stress at the inner surface', v: tau * di / v.Do, u: 'sig' });
      out.push(
        { l: 'Angle of twist φ', v: deg(phi), unit: '°', hi: 1 },
        { l: 'Angle of twist φ in radians', v: phi, unit: 'rad' },
        { l: 'Power transmitted at this speed', v: v.T * v.rpm * 2 * Math.PI / 60, u: 'P' }
      );
      return { out: out };
    },
    formula:
      '<div class="eq">J = π(D<sub>o</sub>⁴ − D<sub>i</sub>⁴)/32, τ<sub>max</sub> = T·c/J with c = D<sub>o</sub>/2</div>' +
      '<div class="eq">φ = T·L / (G·J), Power = T·ω with ω = 2π·rpm/60</div>' +
      '<p>Circular sections only, linear elastic, constant torque and section along the length. Typical G is 77 GPa (11,200 ksi) for steel and 26 GPa (3,800 ksi) for aluminum.</p>'
  });

  // ---------------------------------------------------------------- 7. Transverse shear stress
  add({
    id: 'sa-shear', cat: C,
    title: 'Transverse shear stress in beams',
    desc: 'Maximum shear stress from τ = VQ/(It) for a rectangular section or an I-shape, compared with the average shear stress.',
    keys: 'VQ/It shear flow first moment of area web shear mechanics of materials',
    inputs: [
      { k: 's', label: 'Shape', options: [['rect', 'Rectangle'], ['I', 'I-shape (doubly symmetric)']] },
      { k: 'V', label: 'Shear force V', u: 'F', d: [100, 25] },
      { k: 'b', label: 'Width b', u: 'mm', d: [150, 6], show: function (v) { return v.s === 'rect'; } },
      { k: 'h', label: 'Depth h', u: 'mm', d: [300, 12], show: function (v) { return v.s === 'rect'; } },
      { k: 'd', label: 'Overall depth d', u: 'mm', d: [400, 16], show: function (v) { return v.s === 'I'; } },
      { k: 'bf', label: 'Flange width b<sub>f</sub>', u: 'mm', d: [200, 8], show: function (v) { return v.s === 'I'; } },
      { k: 'tf', label: 'Flange thickness t<sub>f</sub>', u: 'mm', d: [16, 0.625], show: function (v) { return v.s === 'I'; } },
      { k: 'tw', label: 'Web thickness t<sub>w</sub>', u: 'mm', d: [10, 0.375], show: function (v) { return v.s === 'I'; } }
    ],
    compute: function (v) {
      const V = Math.abs(v.V) * 1000;
      if (v.s === 'rect') {
        if (!(v.b > 0 && v.h > 0)) return { warn: 'Dimensions must be greater than zero.' };
        const I = v.b * Math.pow(v.h, 3) / 12, Q = v.b * v.h * v.h / 8;
        return { out: [
          { l: 'Moment of inertia I', v: I / 1e6, u: 'I' },
          { l: 'First moment Q at the neutral axis', v: Q / 1e3, u: 'S' },
          { l: 'Maximum shear stress τ<sub>max</sub> = VQ/(Ib)', v: V * Q / (I * v.b), u: 'sig', hi: 1 },
          { l: 'Average shear stress V/A', v: V / (v.b * v.h), u: 'sig' },
          { l: 'Ratio τ<sub>max</sub> / average', v: 1.5, unit: '' }
        ] };
      }
      const hw = v.d - 2 * v.tf;
      if (!(v.d > 0 && v.bf > 0 && v.tf > 0 && v.tw > 0 && hw > 0 && v.tw <= v.bf)) return { warn: 'Check the dimensions: the flanges must fit inside the depth and the web inside the flange width.' };
      const I = (v.bf * Math.pow(v.d, 3) - (v.bf - v.tw) * Math.pow(hw, 3)) / 12;
      const Qf = v.bf * v.tf * (v.d - v.tf) / 2, Q = Qf + v.tw * hw * hw / 8;
      const tmax = V * Q / (I * v.tw), tavg = V / (v.d * v.tw);
      return { out: [
        { l: 'Moment of inertia I', v: I / 1e6, u: 'I' },
        { l: 'First moment Q at the neutral axis', v: Q / 1e3, u: 'S' },
        { l: 'Maximum shear stress τ<sub>max</sub> (web at the neutral axis)', v: tmax, u: 'sig', hi: 1 },
        { l: 'Shear stress in the web at the flange junction', v: V * Qf / (I * v.tw), u: 'sig' },
        { l: 'Average web shear stress V/(d·t<sub>w</sub>)', v: tavg, u: 'sig' },
        { l: 'Ratio τ<sub>max</sub> / average', v: tmax / tavg, unit: '' }
      ] };
    },
    formula:
      '<div class="eq">τ = V·Q / (I·t)</div>' +
      '<div class="eq">Rectangle: Q<sub>max</sub> = bh²/8, so τ<sub>max</sub> = 1.5·V/A</div>' +
      '<div class="eq">I-shape: Q<sub>max</sub> = b<sub>f</sub>t<sub>f</sub>(d − t<sub>f</sub>)/2 + t<sub>w</sub>h<sub>w</sub>²/8, with h<sub>w</sub> = d − 2t<sub>f</sub> and t = t<sub>w</sub></div>' +
      '<p>Q is the first moment about the neutral axis of the area beyond the point where the stress is wanted. Fillets are ignored. ' +
      'Steel design uses the simpler average web stress V/(d·t<sub>w</sub>), which is why it is shown for comparison.</p>'
  });

  // ---------------------------------------------------------------- 8. Pressure vessels
  add({
    id: 'sa-vessel', cat: C,
    title: 'Thin-walled pressure vessels',
    desc: 'Hoop and longitudinal stress in a cylindrical tank or pipe, or the membrane stress in a sphere, under internal pressure.',
    keys: 'hoop stress longitudinal stress cylinder sphere tank pipe internal pressure pr/t',
    inputs: [
      { k: 's', label: 'Vessel', options: [['cyl', 'Cylinder'], ['sph', 'Sphere']] },
      { k: 'p', label: 'Internal gauge pressure p', u: 'pres', d: [1500, 200] },
      { k: 'D', label: 'Inside diameter', u: 'mm', d: [1200, 48] },
      { k: 't', label: 'Wall thickness t', u: 'mm', d: [12, 0.5] }
    ],
    compute: function (v) {
      if (!(v.D > 0 && v.t > 0)) return { warn: 'Diameter and thickness must be greater than zero.' };
      const r = v.D / 2, p = v.p / 1000, s2 = p * r / (2 * v.t);
      const res = { out: v.s === 'cyl' ? [
        { l: 'Hoop (circumferential) stress σ₁ = pr/t', v: 2 * s2, u: 'sig', hi: 1 },
        { l: 'Longitudinal stress σ₂ = pr/(2t)', v: s2, u: 'sig', hi: 1 },
        { l: 'Maximum in-plane shear stress', v: s2 / 2, u: 'sig' },
        { l: 'Absolute maximum shear stress σ₁/2', v: s2, u: 'sig' },
        { l: 'Ratio r/t', v: r / v.t, unit: '' }
      ] : [
        { l: 'Membrane stress σ = pr/(2t), every direction', v: s2, u: 'sig', hi: 1 },
        { l: 'Maximum in-plane shear stress', v: 0, u: 'sig' },
        { l: 'Absolute maximum shear stress σ/2', v: s2 / 2, u: 'sig' },
        { l: 'Ratio r/t', v: r / v.t, unit: '' }
      ] };
      if (r / v.t < 10) res.warn = 'r/t is below 10, so the thin-wall formulas are not accurate. Use the thick-wall (Lamé) equations.';
      return res;
    },
    formula:
      '<div class="eq">Cylinder: σ<sub>hoop</sub> = p·r/t, σ<sub>long</sub> = p·r/(2t)</div>' +
      '<div class="eq">Sphere: σ = p·r/(2t)</div>' +
      '<p>r is the inside radius. Valid when r/t is at least 10. The stress normal to the wall is neglected, so the absolute maximum shear stress is half of the largest membrane stress. ' +
      'The cylinder is assumed to have closed ends and to be away from the end caps.</p>'
  });

  // ---------------------------------------------------------------- 9. Thermal
  add({
    id: 'sa-thermal', cat: C,
    title: 'Thermal deformation and stress',
    desc: 'Free thermal expansion of a bar, and the stress and force that develop when the bar is restrained, with an optional gap.',
    keys: 'temperature change coefficient of thermal expansion alpha restrained bar gap mechanics of materials',
    inputs: [
      { k: 'L', label: 'Length L', u: 'L', d: [5, 15] },
      { k: 'al', label: function (s) { return 'Coefficient of thermal expansion α (×10⁻⁶ per ' + (s === 'us' ? '°F' : '°C') + ')'; }, d: [12, 6.5], unit: '', cv: 0.5555556 },
      { k: 'dT', label: function (s) { return 'Temperature change ΔT (' + (s === 'us' ? '°F' : '°C') + ', rise positive)'; }, d: [40, 70], unit: '', cv: 1.8 },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'A', label: 'Cross-section area A', u: 'Amm', d: [2000, 3] },
      { k: 'gap', label: 'Gap before the bar touches the far support (0 if none)', u: 'mm', d: [0, 0] }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.E > 0 && v.A > 0) || v.gap < 0) return { warn: 'Length, E, and area must be positive, and the gap cannot be negative.' };
      const strain = v.al * 1e-6 * v.dT, free = strain * v.L * 1000; // mm
      let sig = 0, state;
      if (v.gap > 0) {
        if (free > v.gap) { sig = -v.E * 1000 * (free - v.gap) / (v.L * 1000); state = 'The gap closes and the bar goes into compression'; }
        else state = 'The gap stays open, so the bar is stress-free';
      } else { sig = -v.E * 1000 * strain; state = sig < 0 ? 'Fully restrained: compression' : (sig > 0 ? 'Fully restrained: tension' : 'No temperature change'); }
      return { out: [
        { l: 'Thermal strain α·ΔT', v: strain, unit: '' },
        { l: 'Free change in length δ<sub>T</sub>', v: free, u: 'mm', hi: 1 },
        { l: 'Condition', t: state },
        { l: 'Stress in the restrained bar (tension positive)', v: sig, u: 'sig', hi: 1 },
        { l: 'Force in the restrained bar (tension positive)', v: sig * v.A / 1000, u: 'F' }
      ] };
    },
    formula:
      '<div class="eq">δ<sub>T</sub> = α·ΔT·L</div>' +
      '<div class="eq">Fully restrained: σ = −E·α·ΔT</div>' +
      '<div class="eq">With a gap g that closes: σ = −E·(δ<sub>T</sub> − g) / L</div>' +
      '<p>Uniform temperature change, linear elastic material, rigid supports, and no buckling. With a gap, the bar is free to shorten, so cooling causes no stress. ' +
      'Typical α: steel 12 ×10⁻⁶/°C (6.5 ×10⁻⁶/°F), concrete about 10 ×10⁻⁶/°C (5.5 ×10⁻⁶/°F), aluminum 23 ×10⁻⁶/°C (12.8 ×10⁻⁶/°F).</p>'
  });

  // ---------------------------------------------------------------- 10. Indeterminate beams
  add({
    id: 'sa-indet', cat: C,
    title: 'Statically indeterminate beams',
    desc: 'Reactions, support and span moments, deflection, and diagrams for a propped cantilever and for two-span and three-span continuous beams.',
    keys: 'propped cantilever continuous beam two span three span fixed pinned indeterminate reactions',
    inputs: [
      { k: 'c', label: 'Case', options: [
        ['propW', 'Propped cantilever, uniform load'], ['propP', 'Propped cantilever, point load at midspan'],
        ['two', 'Two equal spans, uniform load on both'], ['three', 'Three equal spans, uniform load on all']] },
      { k: 'L', label: 'Length of one span L', u: 'L', d: [6, 20] },
      { k: 'w', label: 'Uniform load w', u: 'w', d: [10, 1], show: function (v) { return v.c !== 'propP'; } },
      { k: 'P', label: 'Point load P', u: 'F', d: [50, 10], show: function (v) { return v.c === 'propP'; } },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'I', label: 'Moment of inertia I', u: 'I', d: [100, 500] }
    ],
    compute: function (v) {
      const L = v.L, w = v.w, P = v.P, EI = v.E * v.I;
      if (!(L > 0 && EI > 0)) return { warn: 'Span, E, and I must be greater than zero.' };
      const pos = function (x) { return x > 0 ? x : 0; };
      let out, Vf, Mf, len = L, jumps = [], d;
      if (v.c === 'propW') {
        d = w * Math.pow(L, 4) / (184.6 * EI);
        Vf = function (x) { return 5 * w * L / 8 - w * x; };
        Mf = function (x) { return -w * L * L / 8 + 5 * w * L * x / 8 - w * x * x / 2; };
        out = [{ l: 'Reaction at the fixed end', v: 5 * w * L / 8, u: 'F' }, { l: 'Reaction at the roller', v: 3 * w * L / 8, u: 'F' },
          { l: 'Moment at the fixed end (hogging)', v: w * L * L / 8, u: 'M', hi: 1 },
          { l: 'Maximum sagging moment', v: 9 * w * L * L / 128, u: 'M', hi: 1 },
          { l: 'Location of maximum sagging moment, from the roller', v: 3 * L / 8, u: 'L' },
          { l: 'Maximum deflection', v: d * 1000, u: 'mm', hi: 1 }, { l: 'Location of maximum deflection, from the roller', v: 0.4215 * L, u: 'L' }];
      } else if (v.c === 'propP') {
        d = P * Math.pow(L, 3) / (48 * Math.sqrt(5) * EI); jumps = [L / 2];
        Vf = function (x) { return x < L / 2 ? 11 * P / 16 : -5 * P / 16; };
        Mf = function (x) { return -3 * P * L / 16 + 11 * P * x / 16 - P * pos(x - L / 2); };
        out = [{ l: 'Reaction at the fixed end', v: 11 * P / 16, u: 'F' }, { l: 'Reaction at the roller', v: 5 * P / 16, u: 'F' },
          { l: 'Moment at the fixed end (hogging)', v: 3 * P * L / 16, u: 'M', hi: 1 },
          { l: 'Sagging moment under the load', v: 5 * P * L / 32, u: 'M', hi: 1 },
          { l: 'Maximum deflection', v: d * 1000, u: 'mm', hi: 1 }, { l: 'Location of maximum deflection, from the roller', v: L / Math.sqrt(5), u: 'L' }];
      } else if (v.c === 'two') {
        d = w * Math.pow(L, 4) / (184.6 * EI); len = 2 * L; jumps = [L];
        Vf = function (x) { return 3 * w * L / 8 - w * x + (x > L ? 1.25 * w * L : 0); };
        Mf = function (x) { return 3 * w * L * x / 8 - w * x * x / 2 + 1.25 * w * L * pos(x - L); };
        out = [{ l: 'Reaction at each end support', v: 3 * w * L / 8, u: 'F' }, { l: 'Reaction at the center support', v: 1.25 * w * L, u: 'F' },
          { l: 'Moment at the center support (hogging)', v: w * L * L / 8, u: 'M', hi: 1 },
          { l: 'Maximum sagging moment in each span', v: 9 * w * L * L / 128, u: 'M', hi: 1 },
          { l: 'Location of maximum sagging moment, from the end support', v: 3 * L / 8, u: 'L' },
          { l: 'Maximum shear (beside the center support)', v: 5 * w * L / 8, u: 'F' },
          { l: 'Maximum deflection', v: d * 1000, u: 'mm', hi: 1 }, { l: 'Location of maximum deflection, from the end support', v: 0.4215 * L, u: 'L' }];
      } else {
        d = 0.0069 * w * Math.pow(L, 4) / EI; len = 3 * L; jumps = [L, 2 * L];
        Vf = function (x) { return 0.4 * w * L - w * x + (x > L ? 1.1 * w * L : 0) + (x > 2 * L ? 1.1 * w * L : 0); };
        Mf = function (x) { return 0.4 * w * L * x - w * x * x / 2 + 1.1 * w * L * (pos(x - L) + pos(x - 2 * L)); };
        out = [{ l: 'Reaction at each end support', v: 0.4 * w * L, u: 'F' }, { l: 'Reaction at each interior support', v: 1.1 * w * L, u: 'F' },
          { l: 'Moment at each interior support (hogging)', v: 0.1 * w * L * L, u: 'M', hi: 1 },
          { l: 'Maximum sagging moment in the end spans', v: 0.08 * w * L * L, u: 'M', hi: 1 },
          { l: 'Location of that moment, from the end support', v: 0.4 * L, u: 'L' },
          { l: 'Sagging moment at the middle of the center span', v: 0.025 * w * L * L, u: 'M' },
          { l: 'Maximum shear (end span side of the interior support)', v: 0.6 * w * L, u: 'F' },
          { l: 'Maximum deflection (end spans)', v: d * 1000, u: 'mm', hi: 1 }, { l: 'Location of maximum deflection, from the end support', v: 0.446 * L, u: 'L' }];
      }
      const xs = sample(len, jumps, 200);
      return { out: out, diagram: { xs: xs, series: [{ name: 'Shear', u: 'F', ys: xs.map(Vf) }, { name: 'Moment (sagging positive)', u: 'M', ys: xs.map(Mf) }] },
        note: v.c.indexOf('prop') === 0 ? 'The diagrams run from the fixed end on the left to the roller on the right.' : undefined };
    },
    formula:
      '<p>Propped cantilever (fixed at one end, roller at the other), uniform load:</p>' +
      '<div class="eq">R<sub>fixed</sub> = 5wL/8, R<sub>roller</sub> = 3wL/8, M<sub>fixed</sub> = wL²/8, M<sub>span</sub> = 9wL²/128, δ<sub>max</sub> = wL⁴/(185EI)</div>' +
      '<p>Propped cantilever, point load at midspan:</p>' +
      '<div class="eq">R<sub>fixed</sub> = 11P/16, R<sub>roller</sub> = 5P/16, M<sub>fixed</sub> = 3PL/16, M<sub>load</sub> = 5PL/32, δ<sub>max</sub> = PL³/(48√5·EI)</div>' +
      '<p>Two equal spans, uniform load:</p>' +
      '<div class="eq">R<sub>end</sub> = 3wL/8, R<sub>center</sub> = 5wL/4, M<sub>center</sub> = wL²/8, M<sub>span</sub> = 9wL²/128, δ<sub>max</sub> = wL⁴/(185EI)</div>' +
      '<p>Three equal spans, uniform load:</p>' +
      '<div class="eq">R<sub>end</sub> = 0.4wL, R<sub>interior</sub> = 1.1wL, M<sub>support</sub> = 0.1wL², M<sub>end span</sub> = 0.08wL², M<sub>center span</sub> = 0.025wL², δ<sub>max</sub> ≈ 0.0069wL⁴/EI</div>' +
      '<p>L is the length of one span. Constant EI, supports that do not settle, and every span loaded. ' +
      'The deflection coefficients are rounded handbook values (the calculator uses 184.6 in place of 185). Pattern loading, with some spans unloaded, can give larger moments than these.</p>'
  });

  // ---------------------------------------------------------------- 11. Fixed-end moments
  add({
    id: 'sa-fem', cat: C,
    title: 'Fixed-end moments',
    desc: 'Fixed-end moments and reactions for the common load cases, for slope-deflection and moment distribution. Handles a far end that is fixed or pinned.',
    keys: 'FEM slope deflection moment distribution fixed beam support settlement indeterminate structural analysis',
    inputs: [
      { k: 'c', label: 'Load case', options: [
        ['udl', 'Uniform load over the whole span'], ['pt', 'Point load at a'], ['part', 'Uniform load over part of the span'],
        ['tri', 'Triangular load, zero at A and maximum at B'], ['mom', 'Clockwise moment applied at a'], ['settle', 'Support B settles']] },
      { k: 'far', label: 'End conditions', options: [['fix', 'Fixed at A and B'], ['pin', 'Fixed at A, pinned at B']] },
      { k: 'L', label: 'Span L', u: 'L', d: [6, 20] },
      { k: 'w', label: 'Load intensity w', u: 'w', d: [10, 1], show: function (v) { return v.c === 'udl' || v.c === 'part' || v.c === 'tri'; } },
      { k: 'P', label: 'Point load P', u: 'F', d: [50, 10], show: function (v) { return v.c === 'pt'; } },
      { k: 'a', label: 'Distance a from A', u: 'L', d: [2, 8], show: function (v) { return v.c === 'pt' || v.c === 'mom'; } },
      { k: 'x1', label: 'Load starts at (from A)', u: 'L', d: [1, 4], show: function (v) { return v.c === 'part'; } },
      { k: 'x2', label: 'Load ends at (from A)', u: 'L', d: [4, 12], show: function (v) { return v.c === 'part'; } },
      { k: 'M0', label: 'Applied moment M₀', u: 'M', d: [30, 20], show: function (v) { return v.c === 'mom'; } },
      { k: 'D', label: 'Settlement Δ of B (downward)', u: 'mm', d: [10, 0.5], show: function (v) { return v.c === 'settle'; } },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000], show: function (v) { return v.c === 'settle'; } },
      { k: 'I', label: 'Moment of inertia I', u: 'I', d: [100, 500], show: function (v) { return v.c === 'settle'; } }
    ],
    compute: function (v) {
      const L = v.L, L2 = L * L;
      if (!(L > 0)) return { warn: 'The span must be greater than zero.' };
      // Member-end moments, clockwise positive. F is the total downward load and mA its clockwise moment about A.
      let fab, fba, F = 0, mA = 0;
      if (v.c === 'udl') { fab = -v.w * L2 / 12; fba = v.w * L2 / 12; F = v.w * L; mA = F * L / 2; }
      else if (v.c === 'pt') {
        if (v.a < 0 || v.a > L) return { warn: 'The distance a must be between 0 and L.' };
        const b = L - v.a; fab = -v.P * v.a * b * b / L2; fba = v.P * v.a * v.a * b / L2; F = v.P; mA = v.P * v.a;
      } else if (v.c === 'part') {
        if (!(v.x1 >= 0 && v.x2 <= L && v.x2 > v.x1)) return { warn: 'The loaded length must lie inside the span, with the end after the start.' };
        const g1 = function (x) { return L2 * x * x / 2 - 2 * L * Math.pow(x, 3) / 3 + Math.pow(x, 4) / 4; };
        const g2 = function (x) { return L * Math.pow(x, 3) / 3 - Math.pow(x, 4) / 4; };
        fab = -v.w * (g1(v.x2) - g1(v.x1)) / L2; fba = v.w * (g2(v.x2) - g2(v.x1)) / L2;
        F = v.w * (v.x2 - v.x1); mA = F * (v.x1 + v.x2) / 2;
      } else if (v.c === 'tri') { fab = -v.w * L2 / 30; fba = v.w * L2 / 20; F = v.w * L / 2; mA = F * 2 * L / 3; }
      else if (v.c === 'mom') {
        if (v.a < 0 || v.a > L) return { warn: 'The distance a must be between 0 and L.' };
        const b = L - v.a; fab = v.M0 * b * (2 * v.a - b) / L2; fba = v.M0 * v.a * (2 * b - v.a) / L2; mA = v.M0;
      } else {
        const EI = v.E * v.I;
        if (!(EI > 0)) return { warn: 'E and I must be greater than zero.' };
        fab = fba = -6 * EI * (v.D / 1000) / L2;
      }
      if (v.far === 'pin') { fab = fab - fba / 2; fba = 0; }
      const RB = (fab + fba + mA) / L, RA = F - RB;
      const sense = function (m) { return m > 0 ? ' (clockwise)' : (m < 0 ? ' (counterclockwise)' : ''); };
      return { out: [
        { l: 'Fixed-end moment at A, FEM<sub>AB</sub>' + sense(fab), v: fab, u: 'M', hi: 1 },
        { l: 'Fixed-end moment at B, FEM<sub>BA</sub>' + sense(fba), v: fba, u: 'M', hi: 1 },
        { l: 'Vertical reaction at A (upward positive)', v: RA, u: 'F' },
        { l: 'Vertical reaction at B (upward positive)', v: RB, u: 'F' }
      ], note: 'The moments are the ones the supports apply to the ends of the member, with clockwise positive (the slope-deflection sign convention). A is the left end. Loads act downward.' };
    },
    formula:
      '<div class="eq">Uniform load: FEM<sub>AB</sub> = −wL²/12, FEM<sub>BA</sub> = +wL²/12</div>' +
      '<div class="eq">Point load at a (b = L − a): FEM<sub>AB</sub> = −Pab²/L², FEM<sub>BA</sub> = +Pa²b/L²</div>' +
      '<div class="eq">Partial uniform load from x₁ to x₂: FEM<sub>AB</sub> = −(w/L²)∫x(L − x)²dx, FEM<sub>BA</sub> = +(w/L²)∫x²(L − x)dx</div>' +
      '<div class="eq">Triangular load, maximum w at B: FEM<sub>AB</sub> = −wL²/30, FEM<sub>BA</sub> = +wL²/20</div>' +
      '<div class="eq">Clockwise moment M₀ at a: FEM<sub>AB</sub> = M₀b(2a − b)/L², FEM<sub>BA</sub> = M₀a(2b − a)/L²</div>' +
      '<div class="eq">Settlement Δ of B: FEM<sub>AB</sub> = FEM<sub>BA</sub> = −6EIΔ/L²</div>' +
      '<div class="eq">Far end pinned: FEM′<sub>AB</sub> = FEM<sub>AB</sub> − FEM<sub>BA</sub>/2, FEM′<sub>BA</sub> = 0</div>' +
      '<p>The pinned case gives the familiar results wL²/8 for a uniform load, 3PL/16 for a midspan point load, and 3EIΔ/L² for settlement. ' +
      'Reactions come from equilibrium of the member once the end moments are known. Prismatic member with constant EI.</p>'
  });

  // ---------------------------------------------------------------- 12. ASCE 7 load combinations
  add({
    id: 'sa-asce7', cat: C,
    title: 'ASCE 7 load combinations',
    desc: 'Every basic load combination for strength design (LRFD) or allowable stress design (ASD), with the governing one flagged. Follows ASCE 7-16.',
    keys: 'ASCE 7-16 LRFD ASD factored load dead live roof snow rain wind earthquake 1.2D 1.6L governing',
    inputs: [
      { k: 'm', label: 'Method', options: [['lrfd', 'Strength design (LRFD), Section 2.3'], ['asd', 'Allowable stress design (ASD), Section 2.4']] },
      { k: 'fl', label: 'Live load factor where the combination shows "L"', options: [['1', '1.0 (garages, public assembly, or live load over 100 psf)'], ['0.5', '0.5 (other occupancies, LRFD only)']] },
      { k: 'D', label: 'Dead load D', d: 50, unit: '' },
      { k: 'L', label: 'Live load L', d: 40, unit: '' },
      { k: 'Lr', label: 'Roof live load L<sub>r</sub>', d: 20, unit: '' },
      { k: 'S', label: 'Snow load S', d: 30, unit: '' },
      { k: 'R', label: 'Rain load R', d: 0, unit: '' },
      { k: 'W', label: 'Wind load W', d: 25, unit: '' },
      { k: 'E', label: 'Earthquake load E', d: 15, unit: '' }
    ],
    compute: function (v) {
      const D = v.D, L = v.L, W = v.W, E = v.E, S = v.S;
      // Roof load: the largest of Lr, S, and R, with its symbol.
      let roof = v.Lr, rn = 'L<sub>r</sub>';
      if (S > roof) { roof = S; rn = 'S'; }
      if (v.R > roof) { roof = v.R; rn = 'R'; }
      const fl = v.m === 'lrfd' ? parseFloat(v.fl) : 1, ls = fl === 1 ? 'L' : '0.5L';
      let list;
      if (v.m === 'lrfd') {
        const useL = fl * L >= 0.5 * W;
        list = [
          ['1. 1.4D', 1.4 * D],
          ['2. 1.2D + 1.6L + 0.5' + rn, 1.2 * D + 1.6 * L + 0.5 * roof],
          ['3. 1.2D + 1.6' + rn + ' + ' + (useL ? ls : '0.5W'), 1.2 * D + 1.6 * roof + (useL ? fl * L : 0.5 * W)],
          ['4. 1.2D + 1.0W + ' + ls + ' + 0.5' + rn, 1.2 * D + W + fl * L + 0.5 * roof],
          ['5. 0.9D + 1.0W', 0.9 * D + W],
          ['6. 1.2D + 1.0E + ' + ls + ' + 0.2S', 1.2 * D + E + fl * L + 0.2 * S],
          ['7. 0.9D + 1.0E', 0.9 * D + E]
        ];
      } else {
        list = [
          ['1. D', D],
          ['2. D + L', D + L],
          ['3. D + ' + rn, D + roof],
          ['4. D + 0.75L + 0.75' + rn, D + 0.75 * L + 0.75 * roof],
          ['5. D + 0.6W', D + 0.6 * W],
          ['6. D + 0.75L + 0.75(0.6W) + 0.75' + rn, D + 0.75 * L + 0.45 * W + 0.75 * roof],
          ['7. 0.6D + 0.6W', 0.6 * D + 0.6 * W],
          ['8. D + 0.7E', D + 0.7 * E],
          ['9. D + 0.75L + 0.75(0.7E) + 0.75S', D + 0.75 * L + 0.525 * E + 0.75 * S],
          ['10. 0.6D + 0.7E', 0.6 * D + 0.7 * E]
        ];
      }
      let ig = 0, im = 0;
      list.forEach(function (c, i) { if (Math.abs(c[1]) > Math.abs(list[ig][1])) ig = i; if (c[1] < list[im][1]) im = i; });
      const out = list.map(function (c, i) { return { l: c[0], v: c[1], unit: '', hi: i === ig ? 1 : 0 }; });
      out.push({ l: 'Governing value (largest magnitude)', v: list[ig][1], unit: '', hi: 1 });
      out.push({ l: 'Governing combination', t: list[ig][0] });
      out.push({ l: 'Smallest value (for uplift, overturning, or stress reversal)', v: list[im][1], unit: '' });
      return { out: out, note: 'Use any consistent units: the answers come out in the same units as the inputs. Enter W or E as a negative number to check uplift or load reversal in combinations 5 and 7 (LRFD) or 7 and 10 (ASD).' };
    },
    formula:
      '<p>ASCE 7-16 strength design, Sections 2.3.1 and 2.3.6:</p>' +
      '<div class="eq">1.4D; 1.2D + 1.6L + 0.5(L<sub>r</sub> or S or R); 1.2D + 1.6(L<sub>r</sub> or S or R) + (L or 0.5W); 1.2D + 1.0W + L + 0.5(L<sub>r</sub> or S or R); 0.9D + 1.0W; 1.2D + 1.0E + L + 0.2S; 0.9D + 1.0E</div>' +
      '<p>ASCE 7-16 allowable stress design, Sections 2.4.1 and 2.4.5:</p>' +
      '<div class="eq">D; D + L; D + (L<sub>r</sub> or S or R); D + 0.75L + 0.75(L<sub>r</sub> or S or R); D + 0.6W; D + 0.75L + 0.75(0.6W) + 0.75(L<sub>r</sub> or S or R); 0.6D + 0.6W; D + 0.7E; D + 0.75L + 0.75(0.7E) + 0.75S; 0.6D + 0.7E</div>' +
      '<p>"L<sub>r</sub> or S or R" means the largest of the three, which the calculator picks for you. E here is the total earthquake effect; ASCE 7-16 writes it as E<sub>v</sub> and E<sub>h</sub>, so 1.2D + E<sub>v</sub> + E<sub>h</sub> and 0.9D − E<sub>v</sub> + E<sub>h</sub>. Enter E as the combined effect for the combination you are checking. ' +
      'In LRFD the factor on L in combinations 3, 4, and 6 may be taken as 0.5 for occupancies with a live load of 100 psf or less, other than garages and places of public assembly. ' +
      'Fluid, soil, flood, ice, and self-straining loads are not included. ASCE 7-22 changed the snow load factors, so check which edition your class uses.</p>'
  });

  // ---------------------------------------------------------------- 13. Stress transformation
  add({
    id: 'sa-transform', cat: C,
    title: 'Stress transformation at an angle',
    desc: 'Normal and shear stresses on an element rotated by a chosen angle, from the plane stress transformation equations.',
    keys: 'plane stress rotation inclined plane transformation equations mechanics of materials',
    inputs: [
      { k: 'sx', label: 'Normal stress σ<sub>x</sub>', u: 'sig', d: [80, 12] },
      { k: 'sy', label: 'Normal stress σ<sub>y</sub>', u: 'sig', d: [-40, -6] },
      { k: 'txy', label: 'Shear stress τ<sub>xy</sub>', u: 'sig', d: [30, 4] },
      { k: 'th', label: 'Rotation angle θ (counterclockwise)', d: 25, unit: '°' }
    ],
    compute: function (v) {
      const t2 = 2 * rad(v.th), avg = (v.sx + v.sy) / 2, half = (v.sx - v.sy) / 2;
      const sx1 = avg + half * Math.cos(t2) + v.txy * Math.sin(t2);
      return { out: [
        { l: "Normal stress σ<sub>x'</sub>", v: sx1, u: 'sig', hi: 1 },
        { l: "Normal stress σ<sub>y'</sub>", v: 2 * avg - sx1, u: 'sig', hi: 1 },
        { l: "Shear stress τ<sub>x'y'</sub>", v: -half * Math.sin(t2) + v.txy * Math.cos(t2), u: 'sig', hi: 1 },
        { l: "Check: σ<sub>x'</sub> + σ<sub>y'</sub> = σ<sub>x</sub> + σ<sub>y</sub>", v: 2 * avg, u: 'sig' }
      ] };
    },
    formula:
      "<div class=\"eq\">σ<sub>x'</sub> = (σ<sub>x</sub> + σ<sub>y</sub>)/2 + [(σ<sub>x</sub> − σ<sub>y</sub>)/2]·cos 2θ + τ<sub>xy</sub>·sin 2θ</div>" +
      "<div class=\"eq\">σ<sub>y'</sub> = (σ<sub>x</sub> + σ<sub>y</sub>)/2 − [(σ<sub>x</sub> − σ<sub>y</sub>)/2]·cos 2θ − τ<sub>xy</sub>·sin 2θ</div>" +
      "<div class=\"eq\">τ<sub>x'y'</sub> = −[(σ<sub>x</sub> − σ<sub>y</sub>)/2]·sin 2θ + τ<sub>xy</sub>·cos 2θ</div>" +
      "<p>Tension is positive. τ<sub>xy</sub> is positive when it acts in the +y direction on the +x face. θ is measured counterclockwise from the x axis to the x' axis. See Mohr's circle for the principal stresses.</p>"
  });

  // ---------------------------------------------------------------- 14. Strain rosette
  add({
    id: 'sa-rosette', cat: C,
    title: 'Strain rosette',
    desc: 'Strain components, principal strains, and principal stresses from the three gauge readings of a rectangular (0/45/90) or delta (0/60/120) rosette.',
    keys: 'strain gauge rosette principal strain plane stress Hooke law experimental mechanics of materials',
    inputs: [
      { k: 't', label: 'Rosette type', options: [['rect', 'Rectangular: gauges at 0°, 45°, 90°'], ['delta', 'Delta: gauges at 0°, 60°, 120°']] },
      { k: 'ea', label: 'Gauge a reading (0°)', d: 400, unit: 'με' },
      { k: 'eb', label: 'Gauge b reading', d: 200, unit: 'με' },
      { k: 'ec', label: 'Gauge c reading', d: -100, unit: 'με' },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'nu', label: "Poisson's ratio ν", d: 0.3, unit: '' }
    ],
    compute: function (v) {
      if (!(v.E > 0) || !(v.nu >= 0 && v.nu < 0.5)) return { warn: "E must be positive and Poisson's ratio between 0 and 0.5." };
      let ex = v.ea, ey, gxy;
      if (v.t === 'rect') { ey = v.ec; gxy = 2 * v.eb - v.ea - v.ec; }
      else { ey = (2 * v.eb + 2 * v.ec - v.ea) / 3; gxy = 2 * (v.eb - v.ec) / Math.sqrt(3); }
      const avg = (ex + ey) / 2, R = Math.hypot((ex - ey) / 2, gxy / 2), e1 = avg + R, e2 = avg - R;
      const k = v.E * 1000 / (1 - v.nu * v.nu) * 1e-6; // MPa per microstrain
      const s1 = k * (e1 + v.nu * e2), s2 = k * (e2 + v.nu * e1);
      return { out: [
        { l: 'Strain ε<sub>x</sub>', v: ex, unit: 'με' },
        { l: 'Strain ε<sub>y</sub>', v: ey, unit: 'με' },
        { l: 'Shear strain γ<sub>xy</sub>', v: gxy, unit: 'μrad' },
        { l: 'Principal strain ε₁', v: e1, unit: 'με', hi: 1 },
        { l: 'Principal strain ε₂', v: e2, unit: 'με', hi: 1 },
        { l: 'Maximum in-plane shear strain γ<sub>max</sub>', v: 2 * R, unit: 'μrad' },
        { l: 'Angle from gauge a to ε₁, θ<sub>p</sub>', v: deg(0.5 * Math.atan2(gxy, ex - ey)), unit: '° counterclockwise' },
        { l: 'Principal stress σ₁', v: s1, u: 'sig', hi: 1 },
        { l: 'Principal stress σ₂', v: s2, u: 'sig', hi: 1 },
        { l: 'Maximum in-plane shear stress', v: (s1 - s2) / 2, u: 'sig' }
      ] };
    },
    formula:
      '<div class="eq">Rectangular: ε<sub>x</sub> = ε<sub>a</sub>, ε<sub>y</sub> = ε<sub>c</sub>, γ<sub>xy</sub> = 2ε<sub>b</sub> − ε<sub>a</sub> − ε<sub>c</sub></div>' +
      '<div class="eq">Delta: ε<sub>x</sub> = ε<sub>a</sub>, ε<sub>y</sub> = (2ε<sub>b</sub> + 2ε<sub>c</sub> − ε<sub>a</sub>)/3, γ<sub>xy</sub> = 2(ε<sub>b</sub> − ε<sub>c</sub>)/√3</div>' +
      '<div class="eq">ε₁,₂ = (ε<sub>x</sub> + ε<sub>y</sub>)/2 ± √[((ε<sub>x</sub> − ε<sub>y</sub>)/2)² + (γ<sub>xy</sub>/2)²]</div>' +
      '<div class="eq">σ₁ = E(ε₁ + νε₂)/(1 − ν²), σ₂ = E(ε₂ + νε₁)/(1 − ν²)</div>' +
      '<p>Readings are in microstrain (1 με = 10⁻⁶). Gauge a lies along the x axis and the other gauges are measured counterclockwise from it. ' +
      'The stresses assume plane stress on a free surface and an isotropic, linear elastic material.</p>'
  });

  // ---------------------------------------------------------------- 15. Cable
  add({
    id: 'sa-cable', cat: C,
    title: 'Cable with uniform load',
    desc: 'Horizontal tension, maximum tension, and length of a parabolic cable carrying a load spread evenly along its span, with supports at the same level.',
    keys: 'parabolic cable suspension bridge sag tension catenary statics',
    inputs: [
      { k: 'L', label: 'Span L', u: 'L', d: [100, 300] },
      { k: 'h', label: 'Sag at midspan h', u: 'L', d: [10, 30] },
      { k: 'w', label: 'Load per unit of horizontal length w', u: 'w', d: [5, 0.5] }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.h > 0)) return { warn: 'Span and sag must be greater than zero.' };
      const H = v.w * v.L * v.L / (8 * v.h), Vr = v.w * v.L / 2, r = v.h / v.L;
      // Exact length of the parabola y = 4h·x²/L² over the span.
      const a = 4 * r, len = v.L / 2 * (Math.sqrt(1 + a * a) + Math.asinh(a) / a);
      const res = { out: [
        { l: 'Horizontal tension H (also the minimum tension)', v: H, u: 'F', hi: 1 },
        { l: 'Vertical reaction at each support', v: Vr, u: 'F' },
        { l: 'Maximum tension T<sub>max</sub> (at the supports)', v: Math.hypot(H, Vr), u: 'F', hi: 1 },
        { l: 'Cable slope at the supports', v: deg(Math.atan2(Vr, H)), unit: '° from horizontal' },
        { l: 'Cable length', v: len, u: 'L' },
        { l: 'Sag ratio h/L', v: r, unit: '' }
      ] };
      if (r > 0.2) res.note = 'With a sag ratio this large, a cable hanging under its own weight is noticeably different from a parabola. Use the catenary equations for that case.';
      return res;
    },
    formula:
      '<div class="eq">H = wL² / (8h), V = wL/2, T<sub>max</sub> = √(H² + V²)</div>' +
      '<div class="eq">Length = (L/2)·[√(1 + a²) + sinh⁻¹(a)/a] with a = 4h/L, which is about L·[1 + (8/3)(h/L)²] for small sag</div>' +
      '<p>The load is uniform per unit of horizontal length, as for a suspension bridge deck, which makes the cable a parabola. Supports are at the same level and the cable is perfectly flexible.</p>'
  });

  // ---------------------------------------------------------------- 16. Three-hinged arch
  add({
    id: 'sa-arch', cat: C,
    title: 'Three-hinged arch reactions',
    desc: 'Vertical reactions and horizontal thrust for a three-hinged arch with supports at the same level and a hinge at the crown.',
    keys: 'three hinged arch thrust horizontal reaction crown hinge statics structural analysis',
    inputs: [
      { k: 'c', label: 'Load', options: [['udl', 'Uniform load over the whole span'], ['pt', 'Point load at a from the left support']] },
      { k: 'L', label: 'Span L', u: 'L', d: [30, 100] },
      { k: 'h', label: 'Rise to the crown hinge h', u: 'L', d: [6, 20] },
      { k: 'w', label: 'Load per unit of horizontal length w', u: 'w', d: [20, 2], show: function (v) { return v.c === 'udl'; } },
      { k: 'P', label: 'Point load P', u: 'F', d: [100, 20], show: function (v) { return v.c === 'pt'; } },
      { k: 'a', label: 'Distance a', u: 'L', d: [10, 30], show: function (v) { return v.c === 'pt'; } }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.h > 0)) return { warn: 'Span and rise must be greater than zero.' };
      let VA, VB, H;
      if (v.c === 'udl') { VA = VB = v.w * v.L / 2; H = v.w * v.L * v.L / (8 * v.h); }
      else {
        if (v.a < 0 || v.a > v.L) return { warn: 'The distance a must be between 0 and L.' };
        VA = v.P * (v.L - v.a) / v.L; VB = v.P * v.a / v.L;
        H = (v.a <= v.L / 2 ? VB : VA) * v.L / (2 * v.h);
      }
      return { out: [
        { l: 'Vertical reaction at the left support', v: VA, u: 'F' },
        { l: 'Vertical reaction at the right support', v: VB, u: 'F' },
        { l: 'Horizontal thrust H at each support', v: H, u: 'F', hi: 1 },
        { l: 'Resultant reaction at the left support', v: Math.hypot(VA, H), u: 'F' },
        { l: 'Resultant reaction at the right support', v: Math.hypot(VB, H), u: 'F' }
      ], note: v.c === 'udl' ? 'A parabolic arch under this load carries it in pure compression, with no bending moment anywhere.' : undefined };
    },
    formula:
      '<div class="eq">Uniform load: V = wL/2, H = wL² / (8h)</div>' +
      '<div class="eq">Point load at a: V<sub>A</sub> = P(L − a)/L, V<sub>B</sub> = Pa/L</div>' +
      '<div class="eq">H = (vertical reaction on the unloaded half)·(L/2) / h</div>' +
      '<p>The thrust comes from taking moments about the crown hinge for the half of the arch that carries no load. The crown hinge is at midspan and the supports are at the same level. The thrust acts inward on the arch at both supports.</p>'
  });
})();
