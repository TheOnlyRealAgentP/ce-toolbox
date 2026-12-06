// Tools added to cover topics in the BYU civil engineering course list:
// failure theories, influence lines, drag and boundary layers, and confidence intervals.
// All math is in SI: stress in MPa, force in kN, length in m, moment in kN·m.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt;
  const us = function (s) { return s === 'us'; };
  const safe = function (s) { return String(s).replace(/[&<>"]/g, ''); };

  // ---------------------------------------------------------------- failure theories
  add({
    id: 'sa-failure', cat: 'Structures',
    title: 'Failure theories (plane stress)',
    desc: 'Factor of safety by the maximum shear stress (Tresca), distortion energy (von Mises), maximum normal stress (Rankine), and Coulomb-Mohr theories.',
    keys: 'tresca von mises rankine coulomb mohr yield criterion factor of safety ductile brittle static failure distortion energy',
    inputs: [
      { k: 'mode', label: 'Stress state given as', options: [['p', 'Principal stresses σ₁ and σ₂'], ['xy', 'Components σx, σy, τxy']] },
      { k: 's1', label: 'Principal stress σ<sub>1</sub>', u: 'sig', d: [150, 20], show: function (v) { return v.mode === 'p'; } },
      { k: 's2', label: 'Principal stress σ<sub>2</sub>', u: 'sig', d: [-50, -8], show: function (v) { return v.mode === 'p'; } },
      { k: 'sx', label: 'Normal stress σ<sub>x</sub>', u: 'sig', d: [100, 15], show: function (v) { return v.mode === 'xy'; } },
      { k: 'sy', label: 'Normal stress σ<sub>y</sub>', u: 'sig', d: [-40, -5], show: function (v) { return v.mode === 'xy'; } },
      { k: 'txy', label: 'Shear stress τ<sub>xy</sub>', u: 'sig', d: [50, 6], show: function (v) { return v.mode === 'xy'; } },
      { k: 'Sy', label: 'Yield strength S<sub>y</sub> (ductile checks)', u: 'sig', d: [250, 36] },
      { k: 'Sut', label: 'Ultimate tensile strength S<sub>ut</sub> (brittle checks)', u: 'sig', d: [200, 30] },
      { k: 'Suc', label: 'Ultimate compressive strength S<sub>uc</sub>, as a positive number', u: 'sig', d: [600, 100] }
    ],
    compute: function (v) {
      if (!(v.Sy > 0 && v.Sut > 0 && v.Suc > 0)) return { warn: 'The strengths must be greater than zero.' };
      let a, b;
      if (v.mode === 'xy') {
        const c = (v.sx + v.sy) / 2, R = Math.sqrt(Math.pow((v.sx - v.sy) / 2, 2) + v.txy * v.txy);
        a = c + R; b = c - R;
      } else { a = Math.max(v.s1, v.s2); b = Math.min(v.s1, v.s2); }
      const hi = Math.max(a, b, 0), lo = Math.min(a, b, 0);
      const tres = hi - lo, vm = Math.sqrt(a * a - a * b + b * b);
      if (!(tres > 0)) return { warn: 'Enter a stress state that is not zero.' };
      const nT = v.Sy / tres, nV = v.Sy / vm;
      const nR = Math.min(hi > 0 ? v.Sut / hi : Infinity, lo < 0 ? v.Suc / -lo : Infinity);
      const nC = 1 / (hi / v.Sut - lo / v.Suc);
      const out = [];
      if (v.mode === 'xy') out.push({ l: 'Principal stress σ<sub>1</sub>', v: a, u: 'sig' }, { l: 'Principal stress σ<sub>2</sub>', v: b, u: 'sig' });
      out.push(
        { l: 'Absolute maximum shear stress', v: tres / 2, u: 'sig' },
        { l: 'Tresca equivalent stress (σ<sub>max</sub> − σ<sub>min</sub>)', v: tres, u: 'sig' },
        { l: 'Factor of safety, maximum shear stress (Tresca)', v: nT, unit: '', hi: 1 },
        { l: 'von Mises stress σ′', v: vm, u: 'sig' },
        { l: 'Factor of safety, distortion energy (von Mises)', v: nV, unit: '', hi: 1 },
        { l: 'Factor of safety, maximum normal stress (Rankine)', v: nR, unit: '' },
        { l: 'Factor of safety, Coulomb-Mohr (brittle)', v: nC, unit: '' },
        { l: 'Ductile material', t: nT < 1 ? 'Yields by both checks or by Tresca alone: Tresca governs' : 'No yield predicted. Tresca governs (lower factor of safety)' },
        { l: 'Brittle material', t: (Math.min(nR, nC) < 1 ? 'Fracture predicted. ' : 'No fracture predicted. ') + (nC <= nR ? 'Coulomb-Mohr governs' : 'Maximum normal stress governs') }
      );
      const res = { out: out };
      if (nV < 1 && nT < 1) res.out[res.out.length - 2].t = 'Yield predicted by both theories. Tresca governs (lower factor of safety)';
      else if (nT < 1) res.out[res.out.length - 2].t = 'Yield predicted by Tresca but not by von Mises. Tresca governs';
      res.note = 'The third principal stress is zero (plane stress), so it is included when finding the largest and smallest principal stress.';
      return res;
    },
    formula: '<div class="eq">Tresca: σ<sub>max</sub> − σ<sub>min</sub> = S<sub>y</sub> / n, with τ<sub>max</sub> = (σ<sub>max</sub> − σ<sub>min</sub>) / 2</div>' +
      '<div class="eq">von Mises: σ′ = √(σ<sub>1</sub>² − σ<sub>1</sub>σ<sub>2</sub> + σ<sub>2</sub>²) = S<sub>y</sub> / n</div>' +
      '<div class="eq">Rankine: n = smaller of S<sub>ut</sub> / σ<sub>max</sub> (tension) and S<sub>uc</sub> / |σ<sub>min</sub>| (compression)</div>' +
      '<div class="eq">Coulomb-Mohr: σ<sub>max</sub> / S<sub>ut</sub> − σ<sub>min</sub> / S<sub>uc</sub> = 1 / n</div>' +
      '<p>Plane stress, static loading, and a material with no cracks or stress concentrations. σ<sub>max</sub> and σ<sub>min</sub> are the largest and smallest of σ<sub>1</sub>, σ<sub>2</sub>, and 0. Use Tresca or von Mises for ductile materials (von Mises fits test data better, Tresca is more conservative). Use the maximum normal stress or Coulomb-Mohr check for brittle materials.</p>'
  });

  // ---------------------------------------------------------------- influence lines
  add({
    id: 'sa-influence', cat: 'Structures',
    title: 'Influence lines and moving loads (simple span)',
    desc: 'Influence-line ordinates for reaction, shear, and moment at a section of a simply supported beam, and the largest effects from a train of moving loads plus a lane load.',
    keys: 'influence line moving load truck axle train lane load maximum moment shear bridge structural analysis muller breslau',
    inputs: [
      { k: 'L', label: 'Span L', u: 'L', d: [20, 60] },
      { k: 'a', label: 'Section location a (from the left support)', u: 'L', d: [8, 24] },
      { k: 'loads', text: true, rows: 4,
        label: function (s) { return 'Moving loads, one per line: load (' + (us(s) ? 'kip' : 'kN') + ') and its distance behind the first load (' + (us(s) ? 'ft' : 'm') + ')'; },
        d: ['35 0\n145 4.3\n145 8.6', '8 0\n32 14\n32 28'] },
      { k: 'w', label: 'Uniform lane load (0 for none)', u: 'w', d: [9.3, 0.64] }
    ],
    compute: function (v, sys) {
      const L = v.L, a = v.a;
      if (!(L > 0)) return { warn: 'The span must be greater than zero.' };
      if (!(a > 0 && a < L)) return { warn: 'The section must be between the supports (0 < a < L).' };
      if (!(v.w >= 0)) return { warn: 'The lane load cannot be negative.' };
      const rows = CE.parseTable(v.loads);
      if (!rows.length) return { warn: 'Enter at least one moving load.' };
      const P = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r.length !== 2 || !isFinite(r[0]) || !isFinite(r[1])) return { warn: 'Could not read line ' + (i + 1) + ' ("' + safe(r.join(' ')) + '"). Enter a load and a distance.' };
        P.push([CE.toSI(r[0], 'F', sys), CE.toSI(r[1], 'L', sys)]);
      }
      const eps = L * 1e-9;
      const ilM = function (x) { return x < 0 || x > L ? 0 : (x <= a ? x * (L - a) / L : a * (L - x) / L); };
      const ilV = function (x) { return x < 0 || x > L ? 0 : (x < a ? -x / L : 1 - x / L); };
      const ilR = function (x) { return x < 0 || x > L ? 0 : 1 - x / L; };
      const best = { M: -Infinity, Vp: -Infinity, Vn: Infinity, R: -Infinity, x0: 0, dir: 1 };
      const points = [0, eps, a - eps, a, a + eps, L - eps, L];
      [1, -1].forEach(function (dir) {
        P.forEach(function (pj) {
          points.forEach(function (c) {
            const x0 = c + dir * pj[1];
            let M = 0, V = 0, R = 0;
            P.forEach(function (p) { const x = x0 - dir * p[1]; M += p[0] * ilM(x); V += p[0] * ilV(x); R += p[0] * ilR(x); });
            if (M > best.M + 1e-12) { best.M = M; best.x0 = x0; best.dir = dir; }
            if (V > best.Vp) best.Vp = V;
            if (V < best.Vn) best.Vn = V;
            if (R > best.R) best.R = R;
          });
        });
      });
      const wM = v.w * a * (L - a) / 2, wVp = v.w * (L - a) * (L - a) / (2 * L), wVn = v.w * a * a / (2 * L), wR = v.w * L / 2;
      const Vp = Math.max(best.Vp, 0), Vn = Math.max(-best.Vn, 0);
      const xs = [], ym = [], yv = [];
      for (let i = 0; i <= 200; i++) { const x = L * i / 200; xs.push(x); ym.push(ilM(x)); yv.push(ilV(x)); }
      return {
        out: [
          { l: 'Left reaction influence ordinate, load at the section', v: 1 - a / L, unit: '' },
          { l: 'Shear influence ordinate just left of the section', v: -a / L, unit: '' },
          { l: 'Shear influence ordinate just right of the section', v: 1 - a / L, unit: '' },
          { l: 'Moment influence ordinate at the section (peak)', v: a * (L - a) / L, u: 'L' },
          { l: 'Maximum moment at the section from the moving loads', v: best.M, u: 'M', hi: 1 },
          { l: 'Position of the first load for that moment (from the left support)', v: best.x0, u: 'L' },
          { l: 'Direction of travel for that moment', t: best.dir === 1 ? 'Left to right (first load leading)' : 'Right to left (first load leading)' },
          { l: 'Moment at the section from the lane load', v: wM, u: 'M' },
          { l: 'Maximum moment at the section, moving loads plus lane load', v: best.M + wM, u: 'M', hi: 1 },
          { l: 'Maximum positive shear from the moving loads', v: Vp, u: 'F' },
          { l: 'Maximum positive shear, moving loads plus lane load', v: Vp + wVp, u: 'F', hi: 1 },
          { l: 'Maximum negative shear (magnitude) from the moving loads', v: Vn, u: 'F' },
          { l: 'Maximum negative shear (magnitude), moving loads plus lane load', v: Vn + wVn, u: 'F' },
          { l: 'Maximum left reaction from the moving loads', v: best.R, u: 'F' },
          { l: 'Maximum left reaction, moving loads plus lane load', v: best.R + wR, u: 'F' }
        ],
        diagram: { xs: xs, series: [{ name: 'Moment influence line for the section', u: 'L', ys: ym }, { name: 'Shear influence line for the section', unit: '', ys: yv }] },
        note: 'The lane load is placed only where it adds to each effect: the full span for moment and reaction, right of the section for positive shear, and left of it for negative shear. No impact or load factors are applied.'
      };
    },
    formula: '<div class="eq">Left reaction: IL = 1 − x/L</div>' +
      '<div class="eq">Shear at a: IL = −x/L for x &lt; a, and 1 − x/L for x &gt; a</div>' +
      '<div class="eq">Moment at a: IL = x(L − a)/L for x ≤ a, and a(L − x)/L for x ≥ a, peak a(L − a)/L</div>' +
      '<div class="eq">Effect of loads = Σ P<sub>i</sub>·IL(x<sub>i</sub>) + w × (area under the influence line)</div>' +
      '<p>Simply supported, statically determinate beam. x is the position of a unit load. Positive shear is upward on the left face of the cut and positive moment is sagging. Because the influence lines are straight between kinks, the largest effect happens with one of the loads at the section or at a support, so the tool tries each load at each of those points in both directions of travel. Loads that are off the span are ignored.</p>'
  });

  // ---------------------------------------------------------------- drag and boundary layer
  add({
    id: 'wr-drag', cat: 'Water resources',
    title: 'Drag, Reynolds number, and boundary layer thickness',
    desc: 'Reynolds number and drag force on a body from a drag coefficient, the power to overcome drag, and the laminar boundary-layer thickness on a flat plate.',
    keys: 'drag coefficient reynolds number viscous flow boundary layer blasius flat plate external flow fluid mechanics',
    inputs: [
      { k: 'rho', label: 'Fluid density ρ', u: 'dens', d: [998.2, 62.3] },
      { k: 'mu', label: function (s) { return 'Dynamic viscosity μ (' + (us(s) ? '×10⁻⁵ lb·s/ft²' : '×10⁻³ N·s/m²') + ')'; }, d: [1.002, 2.093], unit: '', cv: 2.08854 },
      { k: 'V', label: 'Velocity V', u: 'V', d: [2, 6] },
      { k: 'Lc', label: 'Characteristic length (diameter or chord)', u: 'L', d: [0.5, 1.5] },
      { k: 'A', label: 'Frontal area A', u: 'A', d: [0.2, 2] },
      { k: 'Cd', label: 'Drag coefficient C<sub>D</sub>', d: 1.2, unit: '' },
      { k: 'x', label: 'Distance from the leading edge of a flat plate x', u: 'L', d: [0.1, 0.3] }
    ],
    compute: function (v, sys) {
      const mu = us(sys) ? v.mu * 1e-5 * 47.880259 : v.mu * 1e-3; // N·s/m²
      if (!(v.rho > 0 && mu > 0)) return { warn: 'Density and viscosity must be greater than zero.' };
      if (!(v.V > 0 && v.Lc > 0)) return { warn: 'Velocity and characteristic length must be greater than zero.' };
      if (!(v.A >= 0 && v.Cd >= 0 && v.x >= 0)) return { warn: 'Area, drag coefficient, and distance cannot be negative.' };
      const Re = v.rho * v.V * v.Lc / mu;
      const F = 0.5 * v.rho * v.V * v.V * v.Cd * v.A; // N
      const Rex = v.rho * v.V * v.x / mu;
      const regime = Re < 1 ? 'Creeping flow (Stokes range): viscous forces dominate'
        : Re < 2e5 ? 'Inertia dominates; the flow separates behind a bluff body'
          : 'High Reynolds number; the boundary layer on the body is probably turbulent';
      const out = [
        { l: 'Reynolds number Re (on the characteristic length)', v: Re, unit: '' },
        { l: 'Flow regime', t: regime },
        { l: 'Dynamic pressure ½ρV²', v: 0.5 * v.rho * v.V * v.V / 1000, u: 'kPa' },
        { l: 'Drag force F<sub>D</sub>', v: F, u: 'N', hi: 1 },
        { l: 'Power to overcome drag', v: F * v.V / 1000, u: 'P' },
        { l: 'Plate Reynolds number Re<sub>x</sub>', v: Rex, unit: '' }
      ];
      const res = { out: out };
      if (Rex > 0) {
        out.push({ l: 'Laminar boundary-layer thickness δ (Blasius)', v: 5 * v.x / Math.sqrt(Rex) * 1000, u: 'mm', hi: 1 });
        if (Rex > 5e5) {
          out.push({ l: 'Turbulent boundary-layer thickness δ (approximate, 1/7 power law)', v: 0.37 * v.x / Math.pow(Rex, 0.2) * 1000, u: 'mm' });
          res.warn = 'Re<sub>x</sub> is above about 5×10⁵, so the boundary layer has probably gone turbulent and the Blasius thickness no longer applies. The turbulent value shown is a rough estimate.';
        }
      }
      return res;
    },
    formula: '<div class="eq">Re = ρVL / μ</div>' +
      '<div class="eq">F<sub>D</sub> = C<sub>D</sub>·½ρV²·A, power = F<sub>D</sub>·V</div>' +
      '<div class="eq">Flat plate, laminar: δ = 5x / √Re<sub>x</sub>, with Re<sub>x</sub> = ρVx / μ</div>' +
      '<div class="eq">Flat plate, turbulent (approximate): δ ≈ 0.37x / Re<sub>x</sub><sup>1/5</sup></div>' +
      '<p>Steady flow of a constant-density fluid past a body. C<sub>D</sub> is not computed: take it from a chart or table for your shape at this Reynolds number. A is the area the C<sub>D</sub> was defined on, usually the frontal area. The plate results assume a smooth flat plate with no pressure gradient, and transition near Re<sub>x</sub> = 5×10⁵. The defaults are water at 20 °C.</p>'
  });

  // ---------------------------------------------------------------- Student t helpers
  function lgamma(x) {
    const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    let y = x, t = x + 5.5, s = 1.000000000190015;
    t -= (x + 0.5) * Math.log(t);
    for (let j = 0; j < 6; j++) s += c[j] / ++y;
    return -t + Math.log(2.5066282746310005 * s / x);
  }
  function betacf(a, b, x) {
    const FP = 1e-300;
    let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FP) d = FP;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 300; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP;
      c = 1 + aa / c; if (Math.abs(c) < FP) c = FP;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FP) d = FP;
      c = 1 + aa / c; if (Math.abs(c) < FP) c = FP;
      d = 1 / d;
      const del = d * c;
      h *= del;
      if (Math.abs(del - 1) < 3e-15) break;
    }
    return h;
  }
  // Regularized incomplete beta function I_x(a, b).
  function betai(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  // Two-sided tail probability P(|T| > t) for df degrees of freedom.
  function tTwoTail(t, df) { return betai(df / 2, 0.5, df / (df + t * t)); }
  // t value with two-sided tail probability alpha.
  function tCrit(alpha, df) {
    let lo = 0, hi = 1;
    while (tTwoTail(hi, df) > alpha && hi < 1e12) hi *= 2;
    for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (tTwoTail(mid, df) > alpha) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  add({
    id: 'gn-ci', cat: 'General',
    title: 'Confidence interval and one-sample t-test',
    desc: 'Mean, standard error, confidence interval for the mean, and a two-sided t-test against a hypothesized mean, from raw data or summary values.',
    keys: 'confidence interval hypothesis test t test student t p-value standard error statistics sample mean significance',
    inputs: [
      { k: 'mode', label: 'Input', options: [['data', 'Raw data values'], ['sum', 'Summary: n, mean, standard deviation']] },
      { k: 'data', label: 'Data values, separated by spaces, commas, or new lines', text: true, rows: 3, d: '12.1 11.8 12.4 12.0 11.6 12.3 12.2 11.9 12.5 12.2', show: function (v) { return v.mode === 'data'; } },
      { k: 'n', label: 'Sample size n', d: 10, unit: '', show: function (v) { return v.mode === 'sum'; } },
      { k: 'xbar', label: 'Sample mean', d: 12.1, unit: '', show: function (v) { return v.mode === 'sum'; } },
      { k: 's', label: 'Sample standard deviation s', d: 0.28, unit: '', show: function (v) { return v.mode === 'sum'; } },
      { k: 'conf', label: 'Confidence level', d: 95, unit: '%' },
      { k: 'mu0', label: 'Hypothesized mean μ<sub>0</sub>', d: 12, unit: '' }
    ],
    compute: function (v) {
      let n, xbar, s;
      if (v.mode === 'sum') {
        n = v.n; xbar = v.xbar; s = v.s;
        if (!(n >= 2) || Math.floor(n) !== n) return { warn: 'The sample size must be a whole number of 2 or more.' };
        if (!(s >= 0)) return { warn: 'The standard deviation cannot be negative.' };
      } else {
        const x = CE.parseNums(v.data);
        if (x.some(function (q) { return !isFinite(q); })) return { warn: 'Could not read every data value. Enter numbers only.' };
        n = x.length;
        if (n < 2) return { warn: 'Enter at least two data values.' };
        xbar = x.reduce(function (p, q) { return p + q; }, 0) / n;
        s = Math.sqrt(x.reduce(function (p, q) { return p + (q - xbar) * (q - xbar); }, 0) / (n - 1));
      }
      if (!(v.conf > 0 && v.conf < 100)) return { warn: 'The confidence level must be between 0 and 100 percent.' };
      const alpha = 1 - v.conf / 100, df = n - 1, se = s / Math.sqrt(n);
      const tc = tCrit(alpha, df), half = tc * se;
      const out = [
        { l: 'Sample size n', v: n, unit: '' },
        { l: 'Sample mean', v: xbar, unit: '' },
        { l: 'Sample standard deviation s', v: s, unit: '' },
        { l: 'Standard error s/√n', v: se, unit: '' },
        { l: 'Degrees of freedom', v: df, unit: '' },
        { l: 't critical value (two-sided)', v: tc, unit: '' },
        { l: 'Margin of error', v: half, unit: '' },
        { l: 'Confidence interval, lower limit', v: xbar - half, unit: '', hi: 1 },
        { l: 'Confidence interval, upper limit', v: xbar + half, unit: '', hi: 1 }
      ];
      if (!(se > 0)) { out.push({ l: 'Test', t: 'Every value is the same, so the t statistic is undefined' }); return { out: out }; }
      const t = (xbar - v.mu0) / se, p = tTwoTail(Math.abs(t), df);
      out.push(
        { l: 't statistic', v: t, unit: '' },
        { l: 'p-value (two-sided)', v: p, unit: '', hi: 1 },
        { l: 'Conclusion', t: p < alpha
          ? 'Reject H₀ at the ' + fmt(100 * alpha) + '% level: the data are not consistent with a mean of ' + fmt(v.mu0)
          : 'Do not reject H₀ at the ' + fmt(100 * alpha) + '% level: the data are consistent with a mean of ' + fmt(v.mu0) }
      );
      return { out: out, note: 'The test and the interval agree: H₀ is rejected exactly when μ₀ falls outside the confidence interval.' };
    },
    formula: '<div class="eq">x̄ = Σx / n, s = √[Σ(x − x̄)² / (n − 1)], standard error = s / √n</div>' +
      '<div class="eq">Confidence interval: x̄ ± t<sub>α/2, n−1</sub>·s / √n</div>' +
      '<div class="eq">Test of H₀: μ = μ<sub>0</sub> against H₁: μ ≠ μ<sub>0</sub>, with t = (x̄ − μ<sub>0</sub>) / (s / √n) and n − 1 degrees of freedom</div>' +
      '<p>Assumes a random sample from a population that is roughly normal, or a sample large enough for the mean to be roughly normal. α = 1 − confidence level. The p-value is the two-sided tail area of the Student t distribution, computed from the incomplete beta function. For a one-sided test, halve the p-value when the sample mean is on the side the alternative predicts.</p>'
  });
})();
