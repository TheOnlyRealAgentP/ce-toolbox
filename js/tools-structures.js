// Structures: beams, sections, stress, columns, reinforced concrete.
(function () {
  'use strict';
  const add = CE.add;
  const C = 'Structures';

  add({
    id: 'beam', cat: C,
    title: 'Beam reactions, moment, and deflection',
    desc: 'Reactions, maximum shear and moment, maximum deflection, and shear and moment diagrams for six common cases.',
    keys: 'shear moment diagram simply supported cantilever fixed statics',
    inputs: [
      { k: 'c', label: 'Case', options: [
        ['ssP', 'Simply supported, point load'], ['ssW', 'Simply supported, uniform load'],
        ['cP', 'Cantilever, point load'], ['cW', 'Cantilever, uniform load'],
        ['ffW', 'Fixed-fixed, uniform load'], ['ffP', 'Fixed-fixed, point load at midspan']] },
      { k: 'L', label: 'Span L', u: 'L', d: [6, 20] },
      { k: 'P', label: 'Point load P', u: 'F', d: [50, 10], show: function (v) { return /P$/.test(v.c); } },
      { k: 'w', label: 'Uniform load w', u: 'w', d: [10, 1], show: function (v) { return /W$/.test(v.c); } },
      { k: 'a', label: 'Load position a (from left or fixed end)', u: 'L', d: [3, 10], show: function (v) { return v.c === 'ssP' || v.c === 'cP'; } },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'I', label: 'Moment of inertia I', u: 'I', d: [100, 500] }
    ],
    compute: function (v) {
      const L = v.L, P = v.P, w = v.w, a = v.a, EI = v.E * v.I; // GPa × 10⁶ mm⁴ = kN·m²
      if (!(L > 0) || !(EI > 0)) return { warn: 'Span, E, and I must be greater than zero.' };
      const usesA = v.c === 'ssP' || v.c === 'cP';
      if (usesA && (a < 0 || a > L)) return { warn: 'The load position must be between 0 and L.' };
      let Vf, Mf, out, d;
      if (v.c === 'ssP') {
        const b = L - a, R1 = P * b / L, R2 = P * a / L, bm = Math.min(a, b);
        d = P * bm * Math.pow(L * L - bm * bm, 1.5) / (9 * Math.sqrt(3) * L * EI);
        Vf = function (x) { return x < a ? R1 : R1 - P; };
        Mf = function (x) { return x < a ? R1 * x : R1 * x - P * (x - a); };
        out = [{ l: 'Left reaction', v: R1, u: 'F' }, { l: 'Right reaction', v: R2, u: 'F' },
          { l: 'Maximum shear', v: Math.max(R1, R2), u: 'F' }, { l: 'Maximum moment (under the load)', v: P * a * b / L, u: 'M', hi: 1 }];
      } else if (v.c === 'ssW') {
        d = 5 * w * Math.pow(L, 4) / (384 * EI);
        Vf = function (x) { return w * (L / 2 - x); };
        Mf = function (x) { return w * x * (L - x) / 2; };
        out = [{ l: 'Each reaction', v: w * L / 2, u: 'F' }, { l: 'Maximum shear', v: w * L / 2, u: 'F' },
          { l: 'Maximum moment (midspan)', v: w * L * L / 8, u: 'M', hi: 1 }];
      } else if (v.c === 'cP') {
        d = P * a * a * (3 * L - a) / (6 * EI);
        Vf = function (x) { return x < a ? P : 0; };
        Mf = function (x) { return x < a ? -P * (a - x) : 0; };
        out = [{ l: 'Reaction at fixed end', v: P, u: 'F' }, { l: 'Maximum shear', v: P, u: 'F' },
          { l: 'Moment at fixed end (hogging)', v: P * a, u: 'M', hi: 1 }];
      } else if (v.c === 'cW') {
        d = w * Math.pow(L, 4) / (8 * EI);
        Vf = function (x) { return w * (L - x); };
        Mf = function (x) { return -w * (L - x) * (L - x) / 2; };
        out = [{ l: 'Reaction at fixed end', v: w * L, u: 'F' }, { l: 'Maximum shear', v: w * L, u: 'F' },
          { l: 'Moment at fixed end (hogging)', v: w * L * L / 2, u: 'M', hi: 1 }];
      } else if (v.c === 'ffW') {
        d = w * Math.pow(L, 4) / (384 * EI);
        Vf = function (x) { return w * (L / 2 - x); };
        Mf = function (x) { return w * (6 * L * x - L * L - 6 * x * x) / 12; };
        out = [{ l: 'Each reaction', v: w * L / 2, u: 'F' }, { l: 'Maximum shear', v: w * L / 2, u: 'F' },
          { l: 'Moment at each end (hogging)', v: w * L * L / 12, u: 'M', hi: 1 }, { l: 'Moment at midspan (sagging)', v: w * L * L / 24, u: 'M' }];
      } else {
        d = P * Math.pow(L, 3) / (192 * EI);
        Vf = function (x) { return x < L / 2 ? P / 2 : -P / 2; };
        Mf = function (x) { return x < L / 2 ? P * (4 * x - L) / 8 : P * (3 * L - 4 * x) / 8; };
        out = [{ l: 'Each reaction', v: P / 2, u: 'F' }, { l: 'Maximum shear', v: P / 2, u: 'F' },
          { l: 'Moment at each end (hogging)', v: P * L / 8, u: 'M', hi: 1 }, { l: 'Moment at midspan (sagging)', v: P * L / 8, u: 'M' }];
      }
      out.push({ l: 'Maximum deflection', v: d * 1000, u: 'mm', hi: 1 });
      out.push({ l: 'Deflection ratio', t: d > 0 ? 'L / ' + CE.fmt(L / d) : '—' });
      // Sample the diagrams, with a pair of points on each side of a load jump.
      const xs = [];
      for (let i = 0; i <= 100; i++) xs.push(L * i / 100);
      const jump = usesA ? a : (v.c === 'ffP' ? L / 2 : null);
      if (jump !== null && jump > 0 && jump < L) { xs.push(jump - L * 1e-9, jump + L * 1e-9); xs.sort(function (p, q) { return p - q; }); }
      return { out: out, diagram: { xs: xs, series: [{ name: 'Shear', u: 'F', ys: xs.map(Vf) }, { name: 'Moment (sagging positive)', u: 'M', ys: xs.map(Mf) }] } };
    },
    formula:
      '<p>Simply supported, point load at a (b = L − a):</p><div class="eq">R₁ = Pb/L, R₂ = Pa/L, M<sub>max</sub> = Pab/L, δ<sub>max</sub> = Pb(L² − b²)<sup>3/2</sup> / (9√3·L·EI), with b the shorter segment</div>' +
      '<p>Simply supported, uniform load:</p><div class="eq">R = wL/2, M<sub>max</sub> = wL²/8, δ<sub>max</sub> = 5wL⁴ / (384EI)</div>' +
      '<p>Cantilever, point load at a from the fixed end:</p><div class="eq">M = Pa, δ<sub>tip</sub> = Pa²(3L − a) / (6EI)</div>' +
      '<p>Cantilever, uniform load:</p><div class="eq">M = wL²/2, δ<sub>tip</sub> = wL⁴ / (8EI)</div>' +
      '<p>Fixed-fixed, uniform load:</p><div class="eq">M<sub>end</sub> = wL²/12, M<sub>mid</sub> = wL²/24, δ<sub>max</sub> = wL⁴ / (384EI)</div>' +
      '<p>Fixed-fixed, point load at midspan:</p><div class="eq">M<sub>end</sub> = M<sub>mid</sub> = PL/8, δ<sub>max</sub> = PL³ / (192EI)</div>' +
      '<p>Euler-Bernoulli beam theory: small deflections, linear elastic material, constant EI. Self-weight is not added; include it in w if you need it.</p>'
  });

  add({
    id: 'section', cat: C,
    title: 'Section properties',
    desc: 'Area, moment of inertia, elastic and plastic section modulus, and radius of gyration for rectangles, circles, tubes, and I-shapes.',
    keys: 'moment of inertia section modulus radius of gyration centroid shape',
    inputs: [
      { k: 's', label: 'Shape', options: [['rect', 'Rectangle'], ['circ', 'Solid circle'], ['tube', 'Round tube'], ['I', 'I-shape (doubly symmetric)']] },
      { k: 'b', label: 'Width b', u: 'mm', d: [200, 8], show: function (v) { return v.s === 'rect'; } },
      { k: 'h', label: 'Depth h', u: 'mm', d: [400, 16], show: function (v) { return v.s === 'rect'; } },
      { k: 'D', label: 'Outside diameter D', u: 'mm', d: [300, 12], show: function (v) { return v.s === 'circ' || v.s === 'tube'; } },
      { k: 't', label: 'Wall thickness t', u: 'mm', d: [10, 0.375], show: function (v) { return v.s === 'tube'; } },
      { k: 'd', label: 'Overall depth d', u: 'mm', d: [400, 16], show: function (v) { return v.s === 'I'; } },
      { k: 'bf', label: 'Flange width b<sub>f</sub>', u: 'mm', d: [200, 8], show: function (v) { return v.s === 'I'; } },
      { k: 'tf', label: 'Flange thickness t<sub>f</sub>', u: 'mm', d: [16, 0.625], show: function (v) { return v.s === 'I'; } },
      { k: 'tw', label: 'Web thickness t<sub>w</sub>', u: 'mm', d: [10, 0.375], show: function (v) { return v.s === 'I'; } }
    ],
    compute: function (v) {
      let A, Ix, Iy, c, Zx;
      if (v.s === 'rect') {
        if (!(v.b > 0 && v.h > 0)) return { warn: 'Dimensions must be greater than zero.' };
        A = v.b * v.h; Ix = v.b * Math.pow(v.h, 3) / 12; Iy = v.h * Math.pow(v.b, 3) / 12; c = v.h / 2; Zx = v.b * v.h * v.h / 4;
      } else if (v.s === 'circ') {
        if (!(v.D > 0)) return { warn: 'Diameter must be greater than zero.' };
        A = Math.PI * v.D * v.D / 4; Ix = Iy = Math.PI * Math.pow(v.D, 4) / 64; c = v.D / 2; Zx = Math.pow(v.D, 3) / 6;
      } else if (v.s === 'tube') {
        const di = v.D - 2 * v.t;
        if (!(v.D > 0 && v.t > 0 && di >= 0)) return { warn: 'The wall thickness must be positive and no more than half the diameter.' };
        A = Math.PI * (v.D * v.D - di * di) / 4; Ix = Iy = Math.PI * (Math.pow(v.D, 4) - Math.pow(di, 4)) / 64; c = v.D / 2;
        Zx = (Math.pow(v.D, 3) - Math.pow(di, 3)) / 6;
      } else {
        const hw = v.d - 2 * v.tf;
        if (!(v.d > 0 && v.bf > 0 && v.tf > 0 && v.tw > 0 && hw > 0 && v.tw <= v.bf)) return { warn: 'Check the dimensions: the flanges must fit inside the depth and the web inside the flange width.' };
        A = 2 * v.bf * v.tf + hw * v.tw;
        Ix = (v.bf * Math.pow(v.d, 3) - (v.bf - v.tw) * Math.pow(hw, 3)) / 12;
        Iy = (2 * v.tf * Math.pow(v.bf, 3) + hw * Math.pow(v.tw, 3)) / 12;
        c = v.d / 2; Zx = v.bf * v.tf * (v.d - v.tf) + v.tw * hw * hw / 4;
      }
      return { out: [
        { l: 'Area A', v: A, u: 'Amm' },
        { l: 'Moment of inertia I<sub>x</sub>', v: Ix / 1e6, u: 'I', hi: 1 },
        { l: 'Elastic section modulus S<sub>x</sub>', v: Ix / c / 1e3, u: 'S' },
        { l: 'Plastic section modulus Z<sub>x</sub>', v: Zx / 1e3, u: 'S' },
        { l: 'Radius of gyration r<sub>x</sub>', v: Math.sqrt(Ix / A), u: 'mm' },
        { l: 'Moment of inertia I<sub>y</sub>', v: Iy / 1e6, u: 'I' },
        { l: 'Radius of gyration r<sub>y</sub>', v: Math.sqrt(Iy / A), u: 'mm' }
      ] };
    },
    formula:
      '<p>Rectangle:</p><div class="eq">A = bh, I<sub>x</sub> = bh³/12, Z<sub>x</sub> = bh²/4</div>' +
      '<p>Circle and tube (inside diameter d<sub>i</sub> = D − 2t):</p><div class="eq">I = π(D⁴ − d<sub>i</sub>⁴)/64, Z = (D³ − d<sub>i</sub>³)/6</div>' +
      '<p>I-shape (web height h<sub>w</sub> = d − 2t<sub>f</sub>, fillets ignored):</p><div class="eq">I<sub>x</sub> = [b<sub>f</sub>d³ − (b<sub>f</sub> − t<sub>w</sub>)h<sub>w</sub>³]/12, Z<sub>x</sub> = b<sub>f</sub>t<sub>f</sub>(d − t<sub>f</sub>) + t<sub>w</sub>h<sub>w</sub>²/4</div>' +
      '<p>For all shapes S = I/c and r = √(I/A). The x axis is the horizontal centroidal axis. Rolled shapes in the AISC manual include fillets, so tabulated values run a little higher than these.</p>'
  });

  add({
    id: 'mohr', cat: C,
    title: "Mohr's circle (plane stress)",
    desc: 'Principal stresses, maximum in-plane shear stress, and the principal angle from σx, σy, and τxy.',
    keys: 'principal stress transformation mechanics of materials',
    inputs: [
      { k: 'sx', label: 'Normal stress σ<sub>x</sub>', u: 'sig', d: [80, 12] },
      { k: 'sy', label: 'Normal stress σ<sub>y</sub>', u: 'sig', d: [-40, -6] },
      { k: 'txy', label: 'Shear stress τ<sub>xy</sub>', u: 'sig', d: [30, 4] }
    ],
    compute: function (v) {
      const avg = (v.sx + v.sy) / 2, R = Math.hypot((v.sx - v.sy) / 2, v.txy);
      const tp = 0.5 * Math.atan2(2 * v.txy, v.sx - v.sy) * 180 / Math.PI;
      return { out: [
        { l: 'Center σ<sub>avg</sub>', v: avg, u: 'sig' },
        { l: 'Radius R', v: R, u: 'sig' },
        { l: 'Principal stress σ₁', v: avg + R, u: 'sig', hi: 1 },
        { l: 'Principal stress σ₂', v: avg - R, u: 'sig', hi: 1 },
        { l: 'Maximum in-plane shear τ<sub>max</sub>', v: R, u: 'sig' },
        { l: 'Angle to σ₁ plane θ<sub>p</sub>', v: tp, unit: '° (counterclockwise from x)' },
        { l: 'Angle to τ<sub>max</sub> plane θ<sub>s</sub>', v: tp - 45, unit: '°' }
      ] };
    },
    formula:
      '<div class="eq">σ<sub>avg</sub> = (σ<sub>x</sub> + σ<sub>y</sub>)/2, R = √[((σ<sub>x</sub> − σ<sub>y</sub>)/2)² + τ<sub>xy</sub>²]</div>' +
      '<div class="eq">σ₁,₂ = σ<sub>avg</sub> ± R, τ<sub>max</sub> = R, tan 2θ<sub>p</sub> = 2τ<sub>xy</sub> / (σ<sub>x</sub> − σ<sub>y</sub>)</div>' +
      '<p>Tension is positive. τ<sub>xy</sub> is positive when it acts in the +y direction on the +x face. The absolute maximum shear stress can be larger than the in-plane value when σ₁ and σ₂ have the same sign.</p>'
  });

  add({
    id: 'axial', cat: C,
    title: 'Axial stress, strain, and deformation',
    desc: 'Normal stress, strain, and elongation of a prismatic bar under axial load.',
    keys: 'PL/AE elongation tension compression mechanics of materials',
    inputs: [
      { k: 'P', label: 'Axial load P', u: 'F', d: [100, 20] },
      { k: 'L', label: 'Length L', u: 'L', d: [3, 10] },
      { k: 'A', label: 'Cross-section area A', u: 'Amm', d: [1000, 1.5] },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] }
    ],
    compute: function (v) {
      if (!(v.A > 0 && v.E > 0)) return { warn: 'Area and E must be greater than zero.' };
      const s = v.P * 1000 / v.A, e = s / (v.E * 1000);
      return { out: [
        { l: 'Stress σ', v: s, u: 'sig', hi: 1 },
        { l: 'Strain ε', v: e, unit: '' },
        { l: 'Deformation δ', v: e * v.L * 1000, u: 'mm', hi: 1 }
      ] };
    },
    formula: '<div class="eq">σ = P/A, ε = σ/E, δ = PL/(AE)</div><p>Valid while the stress stays below the proportional limit.</p>'
  });

  add({
    id: 'euler', cat: C,
    title: 'Euler column buckling',
    desc: 'Critical buckling load, critical stress, and slenderness ratio for an elastic column.',
    keys: 'column critical load effective length slenderness KL/r',
    inputs: [
      { k: 'K', label: 'End conditions', options: [['1', 'Pinned-pinned (K = 1.0)'], ['0.5', 'Fixed-fixed (K = 0.5)'], ['0.7', 'Fixed-pinned (K = 0.7)'], ['2', 'Fixed-free (K = 2.0)']] },
      { k: 'L', label: 'Length L', u: 'L', d: [4, 12] },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'I', label: 'Least moment of inertia I', u: 'I', d: [20, 50] },
      { k: 'A', label: 'Cross-section area A', u: 'Amm', d: [5000, 8] }
    ],
    compute: function (v) {
      const K = parseFloat(v.K);
      if (!(v.L > 0 && v.E > 0 && v.I > 0 && v.A > 0)) return { warn: 'All inputs must be greater than zero.' };
      const Pcr = Math.PI * Math.PI * v.E * v.I / Math.pow(K * v.L, 2); // kN
      const r = Math.sqrt(v.I * 1e6 / v.A); // mm
      return { out: [
        { l: 'Critical load P<sub>cr</sub>', v: Pcr, u: 'F', hi: 1 },
        { l: 'Critical stress σ<sub>cr</sub>', v: Pcr * 1000 / v.A, u: 'sig' },
        { l: 'Radius of gyration r', v: r, u: 'mm' },
        { l: 'Slenderness KL/r', v: K * v.L * 1000 / r, unit: '' }
      ], note: 'Compare σ<sub>cr</sub> with the yield stress. If it is higher, the column yields or buckles inelastically first and the Euler load does not apply.' };
    },
    formula: '<div class="eq">P<sub>cr</sub> = π²EI / (KL)², σ<sub>cr</sub> = π²E / (KL/r)², r = √(I/A)</div><p>K values are the theoretical ones. Design codes recommend slightly larger values for fixed ends.</p>'
  });

  add({
    id: 'rcbeam', cat: C,
    title: 'Reinforced concrete beam flexural strength',
    desc: 'Nominal and design moment strength of a singly reinforced rectangular section using the ACI 318 stress block.',
    keys: 'ACI 318 phi Mn rebar steel ratio tension controlled concrete design',
    inputs: [
      { k: 'b', label: 'Width b', u: 'mm', d: [300, 12] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [500, 20] },
      { k: 'As', label: 'Tension steel area A<sub>s</sub>', u: 'Amm', d: [1500, 2.37] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'sig', d: [28, 4] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] }
    ],
    compute: function (v, sys) {
      if (!(v.b > 0 && v.d > 0 && v.As > 0 && v.fc > 0 && v.fy > 0)) return { warn: 'All inputs must be greater than zero.' };
      const a = v.As * v.fy / (0.85 * v.fc * v.b);
      let b1, AsMin;
      if (sys === 'us') {
        const fcp = v.fc / 0.0068947573, fyp = v.fy / 0.0068947573; // psi
        b1 = fcp <= 4000 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (fcp - 4000) / 1000);
        AsMin = Math.max(3 * Math.sqrt(fcp), 200) / fyp * v.b * v.d;
      } else {
        b1 = v.fc <= 28 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (v.fc - 28) / 7);
        AsMin = Math.max(0.25 * Math.sqrt(v.fc), 1.4) / v.fy * v.b * v.d;
      }
      const c = a / b1, et = 0.003 * (v.d - c) / c, ety = v.fy / 200000;
      const phi = et >= ety + 0.003 ? 0.9 : (et <= ety ? 0.65 : 0.65 + 0.25 * (et - ety) / 0.003);
      const Mn = v.As * v.fy * (v.d - a / 2) / 1e6;
      const type = et >= ety + 0.003 ? 'Tension-controlled' : (et <= ety ? 'Compression-controlled' : 'Transition');
      const res = { out: [
        { l: 'Stress block depth a', v: a, u: 'mm' },
        { l: 'β₁', v: b1, unit: '' },
        { l: 'Neutral axis depth c', v: c, u: 'mm' },
        { l: 'Steel strain ε<sub>t</sub>', v: et, unit: '' },
        { l: 'Section type', t: type },
        { l: 'Strength reduction factor φ', v: phi, unit: '' },
        { l: 'Nominal strength M<sub>n</sub>', v: Mn, u: 'M' },
        { l: 'Design strength φM<sub>n</sub>', v: phi * Mn, u: 'M', hi: 1 },
        { l: 'Steel ratio ρ = A<sub>s</sub>/(bd)', v: v.As / (v.b * v.d), unit: '' },
        { l: 'Minimum steel A<sub>s,min</sub>', v: AsMin, u: 'Amm' }
      ] };
      if (c >= v.d) res.warn = 'The neutral axis is below the steel. This section is not practical.';
      else if (et < ety) res.warn = 'The steel does not yield (ε<sub>t</sub> < ε<sub>ty</sub>), so M<sub>n</sub> computed with f<sub>y</sub> overstates the strength. Reduce A<sub>s</sub> or enlarge the section.';
      else if (v.As < AsMin) res.warn = 'A<sub>s</sub> is below the ACI minimum.';
      return res;
    },
    formula:
      "<div class=\"eq\">a = A<sub>s</sub>f<sub>y</sub> / (0.85f'<sub>c</sub>b), c = a/β₁, M<sub>n</sub> = A<sub>s</sub>f<sub>y</sub>(d − a/2)</div>" +
      '<div class="eq">ε<sub>t</sub> = 0.003(d − c)/c, ε<sub>ty</sub> = f<sub>y</sub>/E<sub>s</sub> with E<sub>s</sub> = 200 GPa (29,000 ksi)</div>' +
      "<p>β₁ = 0.85 for f'<sub>c</sub> up to 28 MPa (4,000 psi), dropping 0.05 per 7 MPa (1,000 psi) above that, with a floor of 0.65.</p>" +
      '<p>φ follows ACI 318-19: 0.90 when ε<sub>t</sub> ≥ ε<sub>ty</sub> + 0.003, 0.65 when ε<sub>t</sub> ≤ ε<sub>ty</sub> (tied), and a straight line between.</p>' +
      "<p>A<sub>s,min</sub> is the larger of 0.25√f'<sub>c</sub>/f<sub>y</sub> and 1.4/f<sub>y</sub> times bd in MPa (3√f'<sub>c</sub>/f<sub>y</sub> and 200/f<sub>y</sub> in psi). One layer of tension steel, no compression steel, d taken as d<sub>t</sub>.</p>"
  });
})();
