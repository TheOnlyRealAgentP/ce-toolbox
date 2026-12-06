// Environmental, construction and economics, and general math tools.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt, tbl = CE.tbl;
  const EN = 'Environmental', CM = 'Construction and economics', GN = 'General';
  const money = function (x) { return isFinite(x) ? x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—'; };
  const us = function (s) { return s === 'us'; };

  // Standard normal cumulative probability (Abramowitz and Stegun 26.2.17, error under 1e-7).
  function phi(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
    const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z >= 0 ? 1 - p : p;
  }
  function phiInv(p) { return CE.bisect(function (z) { return phi(z) - p; }, -8, 8); }

  // ===================== Environmental =====================

  add({
    id: 'en-dosag', cat: EN,
    title: 'Dissolved oxygen sag (Streeter-Phelps)',
    desc: 'Mixes a waste stream into a river, then finds the critical time and distance, the minimum dissolved oxygen, and the DO at any travel time.',
    keys: 'DO sag curve oxygen deficit reaeration deoxygenation river stream water quality',
    inputs: [
      { k: 'Qr', label: 'River flow upstream', u: 'Q', d: [5, 180] },
      { k: 'DOr', label: 'River DO upstream', d: 8, unit: 'mg/L' },
      { k: 'Lr', label: 'River ultimate BOD upstream', d: 2, unit: 'mg/L' },
      { k: 'Qw', label: 'Waste flow', u: 'Q', d: [0.5, 18] },
      { k: 'DOw', label: 'Waste DO', d: 2, unit: 'mg/L' },
      { k: 'Lw', label: 'Waste ultimate BOD', d: 40, unit: 'mg/L' },
      { k: 'kd', label: 'Deoxygenation rate k<sub>d</sub> (base e)', d: 0.3, unit: '1/day' },
      { k: 'kr', label: 'Reaeration rate k<sub>r</sub> (base e)', d: 0.6, unit: '1/day' },
      { k: 'DOs', label: 'Saturation DO', d: 9.1, unit: 'mg/L' },
      { k: 'V', label: 'Stream velocity', u: 'V', d: [0.3, 1] },
      { k: 't', label: 'Travel time of interest', d: 2, unit: 'days' },
      { k: 'T', label: 'Water temperature (for the saturation estimate only)', d: 20, unit: '°C' }
    ],
    compute: function (v) {
      if (!(v.Qr > 0 && v.Qw >= 0 && v.kd > 0 && v.kr > 0 && v.DOs > 0 && v.t >= 0)) return { warn: 'Flows, rate constants, and saturation DO must be positive.' };
      const Q = v.Qr + v.Qw, kd = v.kd, kr = v.kr;
      const L0 = (v.Qr * v.Lr + v.Qw * v.Lw) / Q, DO0 = (v.Qr * v.DOr + v.Qw * v.DOw) / Q, D0 = v.DOs - DO0;
      const same = Math.abs(kr - kd) < 1e-9;
      const D = function (t) {
        return same ? (kd * t * L0 + D0) * Math.exp(-kd * t)
          : kd * L0 / (kr - kd) * (Math.exp(-kd * t) - Math.exp(-kr * t)) + D0 * Math.exp(-kr * t);
      };
      let tc = 0;
      if (L0 > 0) {
        if (same) tc = (1 - D0 / L0) / kd;
        else { const arg = kr / kd * (1 - D0 * (kr - kd) / (kd * L0)); tc = arg > 0 ? Math.log(arg) / (kr - kd) : 0; }
        if (!(tc > 0)) tc = 0;
      }
      const Dc = D(tc), DOmin = v.DOs - Dc;
      const T = v.T, est = 14.652 - 0.41022 * T + 0.007991 * T * T - 0.000077774 * T * T * T;
      const tmax = Math.max(3 * tc, v.t, 5), xs = [], ys = [];
      for (let i = 0; i <= 60; i++) { xs.push(tmax * i / 60); ys.push(Math.max(0, v.DOs - D(tmax * i / 60))); }
      const res = { out: [
        { l: 'Mixed flow', v: Q, u: 'Q' },
        { l: 'Mixed ultimate BOD L₀', v: L0, unit: 'mg/L' },
        { l: 'Mixed DO', v: DO0, unit: 'mg/L' },
        { l: 'Initial deficit D₀', v: D0, unit: 'mg/L' },
        { l: 'Critical time t<sub>c</sub>', v: tc, unit: 'days', hi: 1 },
        { l: 'Critical distance x<sub>c</sub>', v: v.V * tc * 86.4, u: 'km' },
        { l: 'Critical deficit D<sub>c</sub>', v: Dc, unit: 'mg/L' },
        { l: 'Minimum DO', v: DOmin, unit: 'mg/L', hi: 1 },
        { l: 'Deficit at time t', v: D(v.t), unit: 'mg/L' },
        { l: 'DO at time t', v: v.DOs - D(v.t), unit: 'mg/L', hi: 1 },
        { l: 'Saturation DO estimate at T (Elmore and Hayes)', v: est, unit: 'mg/L' }
      ], diagram: { xs: xs, series: [{ name: 'DO over ' + fmt(tmax) + ' days of travel', unit: 'mg/L', ys: ys }] } };
      if (DOmin < 0) res.warn = 'The model predicts DO below zero, which means anaerobic conditions. The Streeter-Phelps equations do not apply past that point.';
      else if (tc === 0) res.note = 'The deficit is largest at the mixing point and the stream recovers from there.';
      return res;
    },
    formula:
      '<div class="eq">Mixing: L₀ = (Q<sub>r</sub>L<sub>r</sub> + Q<sub>w</sub>L<sub>w</sub>) / (Q<sub>r</sub> + Q<sub>w</sub>), same form for DO. D₀ = DO<sub>sat</sub> − DO<sub>mix</sub></div>' +
      '<div class="eq">D(t) = [k<sub>d</sub>L₀ / (k<sub>r</sub> − k<sub>d</sub>)]·(e<sup>−k<sub>d</sub>t</sup> − e<sup>−k<sub>r</sub>t</sup>) + D₀·e<sup>−k<sub>r</sub>t</sup></div>' +
      '<div class="eq">t<sub>c</sub> = [1 / (k<sub>r</sub> − k<sub>d</sub>)]·ln{ (k<sub>r</sub>/k<sub>d</sub>)·[1 − D₀(k<sub>r</sub> − k<sub>d</sub>) / (k<sub>d</sub>L₀)] }, x<sub>c</sub> = V·t<sub>c</sub></div>' +
      '<p>Steady flow, complete mixing at the outfall, first-order BOD decay and reaeration only (no photosynthesis, sediment demand, or nitrification). Rate constants are base e and should already be corrected to the stream temperature. The saturation estimate is the Elmore and Hayes polynomial for fresh water at sea level, DO<sub>sat</sub> = 14.652 − 0.41022T + 0.007991T² − 0.000077774T³. It gives values slightly below current standard tables (9.02 versus 9.09 mg/L at 20°C), so enter the value your course uses.</p>'
  });

  add({
    id: 'en-mix', cat: EN,
    title: 'Mass balance: mixing two streams',
    desc: 'Flow, concentration, and mass load after two streams mix completely.',
    keys: 'dilution mass balance concentration load conservative',
    inputs: [
      { k: 'Q1', label: 'Flow 1', u: 'Q', d: [2, 70] },
      { k: 'C1', label: 'Concentration 1', d: 5, unit: 'mg/L' },
      { k: 'Q2', label: 'Flow 2', u: 'Q', d: [0.5, 18] },
      { k: 'C2', label: 'Concentration 2', d: 50, unit: 'mg/L' }
    ],
    compute: function (v) {
      if (!(v.Q1 >= 0 && v.Q2 >= 0 && v.Q1 + v.Q2 > 0)) return { warn: 'Flows cannot be negative and at least one must be greater than zero.' };
      const Q = v.Q1 + v.Q2, C = (v.Q1 * v.C1 + v.Q2 * v.C2) / Q;
      return { out: [
        { l: 'Combined flow', v: Q, u: 'Q' },
        { l: 'Mixed concentration', v: C, unit: 'mg/L', hi: 1 },
        { l: 'Mass load per day', v: Q * C * 86.4, u: 'mass' },
        { l: 'Dilution ratio Q₁/Q₂', v: v.Q2 > 0 ? v.Q1 / v.Q2 : NaN, unit: '' }
      ].filter(function (o) { return isFinite(o.v); }) };
    },
    formula:
      '<div class="eq">C = (Q₁C₁ + Q₂C₂) / (Q₁ + Q₂)</div>' +
      '<div class="eq">Load (kg/day) = Q (m³/s) × C (mg/L) × 86.4. Load (lb/day) = Q (MGD) × C (mg/L) × 8.34</div>' +
      '<p>Complete mixing of a conservative substance. The same balance works for temperature, BOD, and dissolved oxygen.</p>'
  });

  add({
    id: 'en-reactor', cat: EN,
    title: 'Reactor kinetics: CSTR and PFR',
    desc: 'Effluent concentration or required volume for completely mixed and plug flow reactors with zero, first, or second order decay, plus CSTRs in series.',
    keys: 'CSTR CMFR PFR plug flow completely mixed reaction order half-life detention time tanks in series',
    inputs: [
      { k: 'r', label: 'Reactor', options: [['cstr', 'CSTR (completely mixed)'], ['pfr', 'PFR (plug flow)'], ['ser', 'Equal CSTRs in series (first order)']] },
      { k: 'o', label: 'Reaction order', d: '1', options: [['0', 'Zero order'], ['1', 'First order'], ['2', 'Second order']] },
      { k: 's', label: 'Solve for', options: [['C', 'Effluent concentration'], ['V', 'Required volume']] },
      { k: 'C0', label: 'Influent concentration C₀', d: 100, unit: 'mg/L' },
      { k: 'k', label: 'Rate constant k (mg/L·day, 1/day, or L/mg·day by order)', d: 0.5, unit: '' },
      { k: 'Q', label: 'Flow Q', d: 500, unit: 'volume/day' },
      { k: 'V', label: 'Total volume V', d: 1000, unit: 'volume', show: function (v) { return v.s === 'C'; } },
      { k: 'Ce', label: 'Target effluent concentration', d: 10, unit: 'mg/L', show: function (v) { return v.s === 'V'; } },
      { k: 'n', label: 'Number of tanks', d: 3, unit: '', show: function (v) { return v.r === 'ser'; } }
    ],
    compute: function (v) {
      const C0 = v.C0, k = v.k, n = Math.round(v.n);
      const o = v.r === 'ser' ? '1' : v.o;
      if (!(C0 > 0 && k > 0 && v.Q > 0)) return { warn: 'C₀, k, and Q must be greater than zero.' };
      if (v.r === 'ser' && !(n >= 1)) return { warn: 'The number of tanks must be at least 1.' };
      let th, C;
      if (v.s === 'C') {
        if (!(v.V > 0)) return { warn: 'Volume must be greater than zero.' };
        th = v.V / v.Q;
        if (v.r === 'ser') C = C0 / Math.pow(1 + k * th / n, n);
        else if (o === '0') C = C0 - k * th;
        else if (v.r === 'cstr') C = o === '1' ? C0 / (1 + k * th) : (-1 + Math.sqrt(1 + 4 * k * th * C0)) / (2 * k * th);
        else C = o === '1' ? C0 * Math.exp(-k * th) : C0 / (1 + k * th * C0);
        if (C < 0) C = 0;
      } else {
        C = v.Ce;
        if (!(C > 0 && C < C0)) return { warn: 'The target concentration must be between 0 and C₀.' };
        if (v.r === 'ser') th = n / k * (Math.pow(C0 / C, 1 / n) - 1);
        else if (o === '0') th = (C0 - C) / k;
        else if (v.r === 'cstr') th = o === '1' ? (C0 - C) / (k * C) : (C0 - C) / (k * C * C);
        else th = o === '1' ? Math.log(C0 / C) / k : (1 / C - 1 / C0) / k;
      }
      const half = o === '0' ? C0 / (2 * k) : (o === '1' ? Math.LN2 / k : 1 / (k * C0));
      const out = [
        v.s === 'C' ? { l: 'Effluent concentration C', v: C, unit: 'mg/L', hi: 1 } : { l: 'Required total volume V', v: th * v.Q, unit: 'volume', hi: 1 },
        { l: 'Hydraulic detention time θ = V/Q', v: th, unit: 'days' },
        { l: 'Detention time in hours', v: th * 24, unit: 'hr' },
        { l: 'Removal', v: 100 * (C0 - C) / C0, unit: '%' },
        { l: 'Batch half-life at C₀', v: half, unit: 'days' }
      ];
      const res = { out: out };
      if (v.r === 'ser') { out.splice(1, 0, { l: 'Volume of each tank', v: th * v.Q / n, unit: 'volume' }); if (v.o !== '1') res.note = 'Tanks in series are solved for first order only, so the reaction order setting is ignored.'; }
      return res;
    },
    formula:
      '<p>With θ = V/Q:</p>' +
      tbl(['Order', 'Rate', 'CSTR', 'PFR (and batch)'], [
        ['Zero', 'r = −k', 'C = C₀ − kθ', 'C = C₀ − kθ'],
        ['First', 'r = −kC', 'C = C₀ / (1 + kθ)', 'C = C₀·e<sup>−kθ</sup>'],
        ['Second', 'r = −kC²', 'C = [−1 + √(1 + 4kθC₀)] / (2kθ)', 'C = C₀ / (1 + kθC₀)']], 9) +
      '<div class="eq">n equal CSTRs in series, first order: C = C₀ / (1 + kθ/n)ⁿ, with θ the total detention time</div>' +
      '<div class="eq">Half-life: C₀/(2k) zero order, ln 2 / k first order, 1/(kC₀) second order</div>' +
      '<p>Steady state, constant volume, decay only. Use any consistent volume unit for Q and V (m³ and m³/day, or ft³ and ft³/day). Zero-order results are cut off at C = 0.</p>'
  });

  add({
    id: 'en-settle', cat: EN,
    title: 'Sedimentation: settling velocity and clarifier loading',
    desc: "Stokes' law settling velocity for a particle, and overflow rate, detention time, and weir loading for a rectangular or circular clarifier.",
    keys: 'stokes settling clarifier overflow rate surface loading detention time weir loading sedimentation basin',
    inputs: [
      { k: 'dp', label: 'Particle diameter', d: 0.05, unit: 'mm' },
      { k: 'sg', label: 'Particle specific gravity', d: 2.65, unit: '' },
      { k: 'mu', label: 'Water dynamic viscosity', d: 1.002, unit: '×10⁻³ N·s/m²' },
      { k: 'rho', label: 'Water density', d: 998.2, unit: 'kg/m³' },
      { k: 's', label: 'Clarifier shape', options: [['rect', 'Rectangular'], ['circ', 'Circular']] },
      { k: 'Q', label: 'Flow Q', u: 'mgd', d: [10000, 2.5] },
      { k: 'L', label: 'Length', u: 'L', d: [30, 100], show: function (v) { return v.s === 'rect'; } },
      { k: 'W', label: 'Width', u: 'L', d: [10, 30], show: function (v) { return v.s === 'rect'; } },
      { k: 'D', label: 'Diameter', u: 'L', d: [20, 65], show: function (v) { return v.s === 'circ'; } },
      { k: 'H', label: 'Side water depth', u: 'L', d: [3.5, 12] },
      { k: 'Lw', label: 'Weir length', u: 'L', d: [40, 130], show: function (v) { return v.s === 'rect'; } }
    ],
    compute: function (v, sys) {
      if (!(v.dp > 0 && v.sg > 0 && v.mu > 0 && v.rho > 0)) return { warn: 'Particle and water properties must be greater than zero.' };
      const A = v.s === 'rect' ? v.L * v.W : Math.PI * v.D * v.D / 4;
      const Lw = v.s === 'rect' ? v.Lw : Math.PI * v.D;
      if (!(v.Q > 0 && A > 0 && v.H > 0 && Lw > 0)) return { warn: 'Flow and tank dimensions must be greater than zero.' };
      const d = v.dp / 1000, mu = v.mu / 1000;
      const vs = 9.81 * (v.sg * 1000 - v.rho) * d * d / (18 * mu);
      const Re = v.rho * Math.abs(vs) * d / mu;
      const vo = v.Q / A; // m/day
      const res = { out: [
        { l: 'Stokes settling velocity v<sub>s</sub>', v: vs, u: 'V', hi: 1 },
        { l: 'Settling velocity', v: vs * 86400, unit: us(sys) ? 'ft/day' : 'm/day', conv: 0.3048 },
        { l: 'Particle Reynolds number', v: Re, unit: '' },
        { l: 'Surface area', v: A, u: 'A' },
        { l: 'Overflow rate Q/A', v: us(sys) ? vo * 24.5424 : vo, unit: us(sys) ? 'gpd/ft²' : 'm³/m²·day', hi: 1 },
        { l: 'Detention time V/Q', v: A * v.H / v.Q * 24, unit: 'hr', hi: 1 },
        { l: 'Weir loading Q/L<sub>w</sub>', v: us(sys) ? v.Q / Lw * 80.5196 : v.Q / Lw, unit: us(sys) ? 'gpd/ft' : 'm³/m·day' },
        { l: 'Ideal removal of this particle, v<sub>s</sub>/(Q/A)', v: 100 * Math.max(0, Math.min(1, vs * 86400 / vo)), unit: '%' }
      ].map(function (o) { if (o.conv && us(sys)) o.v = o.v / o.conv; return o; }) };
      if (Re > 1) res.warn = "The particle Reynolds number is above 1, so Stokes' law overestimates the settling velocity. A drag coefficient iteration is needed.";
      return res;
    },
    formula:
      "<div class=\"eq\">Stokes: v<sub>s</sub> = g(ρ<sub>p</sub> − ρ)d² / (18μ), valid for Re = ρv<sub>s</sub>d/μ below about 1</div>" +
      '<div class="eq">Overflow rate v<sub>o</sub> = Q/A, detention time θ = V/Q, weir loading = Q/L<sub>w</sub></div>' +
      '<p>Particle inputs are metric. Discrete (Type I) settling of a sphere, g = 9.81 m/s². In an ideal basin every particle with v<sub>s</sub> ≥ v<sub>o</sub> is removed and slower particles are removed in the ratio v<sub>s</sub>/v<sub>o</sub>. For a circular tank the weir length is taken as the perimeter πD.</p>'
  });

  add({
    id: 'en-as', cat: EN,
    title: 'Activated sludge process parameters',
    desc: 'Hydraulic and solids retention times, F/M ratio, volumetric loading, sludge volume index, and return sludge ratio.',
    keys: 'HRT SRT MCRT sludge age F/M food to microorganism MLSS SVI return activated sludge RAS WAS aeration tank wastewater',
    inputs: [
      { k: 'Q', label: 'Influent flow Q', u: 'mgd', d: [10000, 2.64] },
      { k: 'V', label: 'Aeration tank volume V', u: 'vol', d: [3000, 106000] },
      { k: 'S0', label: 'Influent BOD S₀', d: 200, unit: 'mg/L' },
      { k: 'X', label: 'Mixed liquor solids X (MLSS or MLVSS)', d: 2500, unit: 'mg/L' },
      { k: 'Qw', label: 'Waste sludge flow Q<sub>w</sub>', u: 'mgd', d: [150, 0.04] },
      { k: 'Xr', label: 'Return and waste sludge solids X<sub>r</sub>', d: 8000, unit: 'mg/L' },
      { k: 'Xe', label: 'Effluent solids X<sub>e</sub>', d: 15, unit: 'mg/L' },
      { k: 'SV', label: 'Settled sludge volume after 30 min', d: 250, unit: 'mL/L' }
    ],
    compute: function (v, sys) {
      if (!(v.Q > 0 && v.V > 0 && v.X > 0 && v.S0 >= 0 && v.Qw >= 0 && v.Xr > 0 && v.Xe >= 0 && v.SV >= 0)) return { warn: 'Check the inputs: flows, volume, and solids must be positive.' };
      const lost = v.Qw * v.Xr + (v.Q - v.Qw) * v.Xe;
      const vl = v.Q * v.S0 / v.V / 1000;
      const out = [
        { l: 'Hydraulic retention time θ = V/Q', v: v.V / v.Q * 24, unit: 'hr', hi: 1 },
        { l: 'Solids retention time θ<sub>c</sub>', v: lost > 0 ? v.V * v.X / lost : NaN, unit: 'days', hi: 1 },
        { l: 'F/M ratio', v: v.Q * v.S0 / (v.V * v.X), unit: '1/day', hi: 1 },
        { l: 'Volumetric BOD loading', v: us(sys) ? vl * 62.428 : vl, unit: us(sys) ? 'lb/1000 ft³·day' : 'kg/m³·day' },
        { l: 'Sludge volume index SVI', v: v.SV * 1000 / v.X, unit: 'mL/g' },
        { l: 'Solids wasted per day', v: v.Qw * v.Xr / 1000, u: 'mass' }
      ];
      const res = { out: out };
      if (v.Xr > v.X) {
        const R = v.X / (v.Xr - v.X);
        out.push({ l: 'Return ratio Q<sub>r</sub>/Q', v: R, unit: '' }, { l: 'Return sludge flow Q<sub>r</sub>', v: R * v.Q, u: 'mgd' });
      } else res.warn = 'Return sludge solids must be higher than the mixed liquor solids to compute a return ratio.';
      if (v.SV > 0) out.push({ l: 'Return solids estimated from SVI, 10⁶/SVI', v: 1e6 / (v.SV * 1000 / v.X), unit: 'mg/L' });
      return res;
    },
    formula:
      '<div class="eq">θ = V/Q, F/M = Q·S₀ / (V·X), volumetric loading = Q·S₀ / V</div>' +
      '<div class="eq">θ<sub>c</sub> = V·X / [Q<sub>w</sub>X<sub>r</sub> + (Q − Q<sub>w</sub>)X<sub>e</sub>]</div>' +
      '<div class="eq">SVI = settled volume (mL/L) × 1000 / MLSS (mg/L), Q<sub>r</sub>/Q = X / (X<sub>r</sub> − X)</div>' +
      '<p>Sludge is wasted from the return line, so the waste and return solids are the same. The return ratio comes from a solids balance around the aeration tank that neglects wasting and growth. Some texts define F/M with MLVSS and some with MLSS, so enter the one your course uses.</p>'
  });

  add({
    id: 'en-disinfect', cat: EN,
    title: 'Disinfection: CT and Chick\'s law',
    desc: "CT value for a contact tank with a baffling factor, and log inactivation from Chick's law.",
    keys: 'chlorine contact time CT T10 baffling factor log removal inactivation chick watson',
    inputs: [
      { k: 'C', label: 'Disinfectant residual C', d: 1, unit: 'mg/L' },
      { k: 'td', label: 'Theoretical detention time V/Q', d: 60, unit: 'min' },
      { k: 'bf', label: 'Baffling factor T₁₀/T', d: 0.5, unit: '' },
      { k: 'CTr', label: 'Required CT', d: 20, unit: 'mg·min/L' },
      { k: 'k', label: "Chick's law rate constant k (base e)", d: 0.2, unit: '1/min' },
      { k: 'lg', label: 'Target log inactivation', d: 3, unit: 'log' }
    ],
    compute: function (v) {
      if (!(v.C >= 0 && v.td > 0 && v.bf > 0 && v.bf <= 1 && v.CTr > 0 && v.k > 0 && v.lg > 0)) return { warn: 'Check the inputs. The baffling factor must be between 0 and 1 and the other values positive.' };
      const t10 = v.td * v.bf, CT = v.C * t10, kt = v.k * t10;
      return { out: [
        { l: 'Effective contact time T₁₀', v: t10, unit: 'min' },
        { l: 'CT provided', v: CT, unit: 'mg·min/L', hi: 1 },
        { l: 'Inactivation ratio, CT provided / CT required', v: CT / v.CTr, unit: '', hi: 1 },
        { l: 'Meets the required CT', t: CT >= v.CTr ? 'Yes' : 'No' },
        { l: 'Surviving fraction N/N₀ after T₁₀', v: Math.exp(-kt), unit: '' },
        { l: 'Log inactivation after T₁₀', v: kt / Math.LN10, unit: 'log' },
        { l: 'Contact time for the target log inactivation', v: v.lg * Math.LN10 / v.k, unit: 'min' }
      ] };
    },
    formula:
      '<div class="eq">T₁₀ = (baffling factor) × V/Q, CT = C × T₁₀</div>' +
      "<div class=\"eq\">Chick's law: N/N₀ = e<sup>−kt</sup>, log inactivation = kt / 2.303</div>" +
      "<p>The required CT comes from regulatory tables for the organism, disinfectant, temperature, and pH. Chick's law treats k as constant for a fixed residual. In the Chick-Watson form k = k′Cⁿ.</p>"
  });

  add({
    id: 'en-chem', cat: EN,
    title: 'Water chemistry: hardness, alkalinity, and pH',
    desc: 'Converts calcium, magnesium, and bicarbonate to meq/L and mg/L as CaCO₃, splits hardness into carbonate and noncarbonate, and converts pH to ion concentrations.',
    keys: 'hardness CaCO3 alkalinity meq equivalent weight carbonate noncarbonate pH hydrogen ion',
    inputs: [
      { k: 'Ca', label: 'Calcium Ca²⁺', d: 80, unit: 'mg/L' },
      { k: 'Mg', label: 'Magnesium Mg²⁺', d: 24.3, unit: 'mg/L' },
      { k: 'H', label: 'Bicarbonate HCO₃⁻', d: 183, unit: 'mg/L' },
      { k: 'pH', label: 'pH', d: 7.5, unit: '' }
    ],
    compute: function (v) {
      if (!(v.Ca >= 0 && v.Mg >= 0 && v.H >= 0)) return { warn: 'Concentrations cannot be negative.' };
      const eCa = v.Ca / 20.039, eMg = v.Mg / 12.1525, eH = v.H / 61.017, EW = 50.043;
      const TH = (eCa + eMg) * EW, alk = eH * EW, CH = Math.min(TH, alk);
      const cls = TH < 75 ? 'Soft' : (TH < 150 ? 'Moderately hard' : (TH < 300 ? 'Hard' : 'Very hard'));
      return { out: [
        { l: 'Calcium', v: eCa, unit: 'meq/L' }, { l: 'Magnesium', v: eMg, unit: 'meq/L' }, { l: 'Bicarbonate', v: eH, unit: 'meq/L' },
        { l: 'Calcium hardness', v: eCa * EW, unit: 'mg/L as CaCO₃' },
        { l: 'Magnesium hardness', v: eMg * EW, unit: 'mg/L as CaCO₃' },
        { l: 'Total hardness', v: TH, unit: 'mg/L as CaCO₃', hi: 1 },
        { l: 'Alkalinity (bicarbonate)', v: alk, unit: 'mg/L as CaCO₃', hi: 1 },
        { l: 'Carbonate hardness', v: CH, unit: 'mg/L as CaCO₃' },
        { l: 'Noncarbonate hardness', v: TH - CH, unit: 'mg/L as CaCO₃' },
        { l: 'Classification', t: cls },
        { l: '[H⁺]', v: Math.pow(10, -v.pH), unit: 'mol/L' },
        { l: '[OH⁻] at 25°C', v: Math.pow(10, v.pH - 14), unit: 'mol/L' }
      ] };
    },
    formula:
      '<div class="eq">meq/L = (mg/L) / equivalent weight, mg/L as CaCO₃ = meq/L × 50.04</div>' +
      '<div class="eq">Total hardness ≈ 2.50·[Ca²⁺] + 4.12·[Mg²⁺] (mg/L)</div>' +
      '<div class="eq">[H⁺] = 10<sup>−pH</sup>, [OH⁻] = 10<sup>pH − 14</sup></div>' +
      '<p>Equivalent weights: Ca 20.04, Mg 12.15, HCO₃ 61.02, CaCO₃ 50.04. Alkalinity is taken as bicarbonate only, which is a good approximation between about pH 6 and 8.5. Carbonate hardness is the smaller of total hardness and alkalinity. The hardness classes (75, 150, 300 mg/L) are one common scale and others exist. Lime-soda softening doses are not included.</p>'
  });

  add({
    id: 'en-pop', cat: EN,
    title: 'Population forecast and water demand',
    desc: 'Arithmetic, geometric, and logistic population projections from two census counts, with average and peak water demand.',
    keys: 'population projection growth arithmetic geometric logistic saturation per capita demand peaking factor',
    inputs: [
      { k: 'P1', label: 'Population at the earlier census', d: 20000, unit: '' },
      { k: 'P2', label: 'Population at the later census', d: 28000, unit: '' },
      { k: 'dt', label: 'Years between the two counts', d: 10, unit: 'yr' },
      { k: 't', label: 'Years after the later census', d: 20, unit: 'yr' },
      { k: 'S', label: 'Saturation population (logistic)', d: 80000, unit: '' },
      { k: 'm', label: 'Method used for demand', options: [['a', 'Arithmetic'], ['g', 'Geometric'], ['l', 'Logistic']] },
      { k: 'q', label: function (s) { return 'Per capita demand (' + (s === 'us' ? 'gal' : 'L') + ' per person per day)'; }, d: [400, 100], unit: '', cv: 0.2641721 },
      { k: 'pf', label: 'Peaking factor', d: 1.8, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.P1 > 0 && v.P2 > 0 && v.dt > 0 && v.t >= 0 && v.q >= 0 && v.pf > 0)) return { warn: 'Populations, the census interval, and the peaking factor must be positive.' };
      const Pa = v.P2 + (v.P2 - v.P1) / v.dt * v.t;
      const kg = Math.log(v.P2 / v.P1) / v.dt, Pg = v.P2 * Math.exp(kg * v.t);
      let Pl = NaN;
      if (v.S > v.P2 && v.S > v.P1 && v.P2 > v.P1) {
        const a = (v.S - v.P1) / v.P1, b = Math.log(a * v.P2 / (v.S - v.P2)) / v.dt;
        Pl = v.S / (1 + a * Math.exp(-b * (v.dt + v.t)));
      }
      const P = v.m === 'a' ? Pa : (v.m === 'g' ? Pg : Pl);
      const out = [
        { l: 'Arithmetic projection', v: Pa, unit: 'people' },
        { l: 'Geometric projection', v: Pg, unit: 'people' },
        { l: 'Geometric growth rate (compounded yearly)', v: 100 * (Math.exp(kg) - 1), unit: '% per year' }
      ];
      const res = { out: out };
      if (isFinite(Pl)) out.push({ l: 'Logistic projection', v: Pl, unit: 'people' });
      else res.note = 'The logistic projection needs a growing population and a saturation value above both counts.';
      if (isFinite(P)) {
        const avg = us(sys) ? P * v.q * 0.003785411784 : P * v.q / 1000;
        out.push({ l: 'Average day demand', v: avg, u: 'mgd', hi: 1 }, { l: 'Peak demand', v: avg * v.pf, u: 'mgd', hi: 1 });
      } else res.warn = 'The logistic method cannot be used with these inputs, so no demand is shown.';
      return res;
    },
    formula:
      '<div class="eq">Arithmetic: P = P₂ + [(P₂ − P₁)/Δt]·t</div>' +
      '<div class="eq">Geometric: P = P₂·e<sup>kt</sup>, k = ln(P₂/P₁)/Δt</div>' +
      '<div class="eq">Logistic: P = S / (1 + a·e<sup>−bt′</sup>), a = (S − P₁)/P₁, b = (1/Δt)·ln[a·P₂ / (S − P₂)], t′ measured from the earlier census</div>' +
      '<p>Average demand = population × per capita demand. Peak demand = average × peaking factor. The logistic curve here is fitted through the two counts with the saturation value you give. Texts that fit three counts will give a different curve.</p>'
  });

  add({
    id: 'en-ppm', cat: EN,
    title: 'Air concentration: ppm and mg/m³',
    desc: 'Converts a gas concentration between ppm by volume and mass per volume at a given temperature and pressure.',
    keys: 'ppmv ug/m3 air pollution molar volume ideal gas conversion',
    inputs: [
      { k: 'dir', label: 'Convert', options: [['p', 'ppm to mg/m³'], ['m', 'mg/m³ to ppm']] },
      { k: 'x', label: 'Concentration', d: 9, unit: 'ppm or mg/m³' },
      { k: 'MW', label: 'Molecular weight', d: 28.01, unit: 'g/mol' },
      { k: 'T', label: 'Temperature', d: 25, unit: '°C' },
      { k: 'P', label: 'Pressure', d: 1, unit: 'atm' }
    ],
    compute: function (v) {
      const TK = v.T + 273.15;
      if (!(v.x >= 0 && v.MW > 0 && TK > 0 && v.P > 0)) return { warn: 'Molecular weight, absolute temperature, and pressure must be positive.' };
      const Vm = 0.082057 * TK / v.P; // L/mol
      const out = [];
      if (v.dir === 'p') out.push({ l: 'Concentration', v: v.x * v.MW / Vm, unit: 'mg/m³', hi: 1 }, { l: 'Concentration', v: 1000 * v.x * v.MW / Vm, unit: 'µg/m³' });
      else out.push({ l: 'Concentration', v: v.x * Vm / v.MW, unit: 'ppm', hi: 1 }, { l: 'Concentration', v: 1000 * v.x * Vm / v.MW, unit: 'ppb' });
      out.push({ l: 'Molar volume of air at T and P', v: Vm, unit: 'L/mol' });
      return { out: out };
    },
    formula:
      '<div class="eq">mg/m³ = ppm × MW / V<sub>m</sub>, V<sub>m</sub> = RT/P with R = 0.082057 L·atm/(mol·K)</div>' +
      '<p>V<sub>m</sub> is 24.47 L/mol at 25°C and 1 atm, and 22.41 L/mol at 0°C and 1 atm. Ideal gas behavior, ppm by volume.</p>'
  });

  const BRIGGS = {
    A: [0.22, 0.0001, function (x) { return 0.20 * x; }],
    B: [0.16, 0.0001, function (x) { return 0.12 * x; }],
    C: [0.11, 0.0001, function (x) { return 0.08 * x / Math.sqrt(1 + 0.0002 * x); }],
    D: [0.08, 0.0001, function (x) { return 0.06 * x / Math.sqrt(1 + 0.0015 * x); }],
    E: [0.06, 0.0001, function (x) { return 0.03 * x / (1 + 0.0003 * x); }],
    F: [0.04, 0.0001, function (x) { return 0.016 * x / (1 + 0.0003 * x); }]
  };
  add({
    id: 'en-plume', cat: EN,
    title: 'Gaussian plume dispersion',
    desc: 'Downwind concentration from a continuous elevated point source, with dispersion coefficients you enter or estimated from the Briggs open-country formulas.',
    keys: 'air pollution stack dispersion sigma y sigma z stability class Pasquill Gifford Briggs ground level concentration',
    inputs: [
      { k: 'Q', label: 'Emission rate Q', d: 100, unit: 'g/s' },
      { k: 'u', label: 'Wind speed at stack height u', d: 4, unit: 'm/s' },
      { k: 'H', label: 'Effective stack height H', d: 50, unit: 'm' },
      { k: 'src', label: 'Dispersion coefficients', options: [['user', 'Enter σy and σz'], ['briggs', 'Briggs open-country estimate']] },
      { k: 'sy', label: 'σ<sub>y</sub>', d: 80, unit: 'm', show: function (v) { return v.src === 'user'; } },
      { k: 'sz', label: 'σ<sub>z</sub>', d: 40, unit: 'm', show: function (v) { return v.src === 'user'; } },
      { k: 'cls', label: 'Stability class', d: 'D', options: [['A', 'A, very unstable'], ['B', 'B, unstable'], ['C', 'C, slightly unstable'], ['D', 'D, neutral'], ['E', 'E, slightly stable'], ['F', 'F, stable']], show: function (v) { return v.src === 'briggs'; } },
      { k: 'x', label: 'Downwind distance x', d: 1000, unit: 'm', show: function (v) { return v.src === 'briggs'; } },
      { k: 'y', label: 'Crosswind distance y', d: 0, unit: 'm' },
      { k: 'z', label: 'Receptor height z', d: 0, unit: 'm' }
    ],
    compute: function (v) {
      if (!(v.Q > 0 && v.u > 0 && v.H >= 0 && v.z >= 0)) return { warn: 'Emission rate and wind speed must be positive, and heights cannot be negative.' };
      let sy = v.sy, sz = v.sz;
      if (v.src === 'briggs') {
        if (!(v.x > 0)) return { warn: 'Downwind distance must be greater than zero.' };
        const b = BRIGGS[v.cls];
        sy = b[0] * v.x / Math.sqrt(1 + b[1] * v.x); sz = b[2](v.x);
      }
      if (!(sy > 0 && sz > 0)) return { warn: 'σ<sub>y</sub> and σ<sub>z</sub> must be greater than zero.' };
      const base = v.Q / (2 * Math.PI * v.u * sy * sz);
      const C = base * Math.exp(-v.y * v.y / (2 * sy * sy)) * (Math.exp(-Math.pow(v.z - v.H, 2) / (2 * sz * sz)) + Math.exp(-Math.pow(v.z + v.H, 2) / (2 * sz * sz)));
      const Cg = 2 * base * Math.exp(-v.H * v.H / (2 * sz * sz));
      const res = { out: [
        { l: 'σ<sub>y</sub>', v: sy, unit: 'm' }, { l: 'σ<sub>z</sub>', v: sz, unit: 'm' },
        { l: 'Concentration at the receptor', v: C * 1e6, unit: 'µg/m³', hi: 1 },
        { l: 'Ground-level centerline concentration', v: Cg * 1e6, unit: 'µg/m³', hi: 1 }
      ] };
      if (v.src === 'briggs' && (v.x < 100 || v.x > 10000)) res.warn = 'The Briggs formulas are intended for distances between about 100 m and 10 km.';
      return res;
    },
    formula:
      '<div class="eq">C(x, y, z) = [Q / (2π·u·σ<sub>y</sub>σ<sub>z</sub>)]·exp(−y²/2σ<sub>y</sub>²)·{exp[−(z − H)²/2σ<sub>z</sub>²] + exp[−(z + H)²/2σ<sub>z</sub>²]}</div>' +
      '<div class="eq">Ground-level centerline: C = [Q / (π·u·σ<sub>y</sub>σ<sub>z</sub>)]·exp(−H²/2σ<sub>z</sub>²)</div>' +
      '<p>Briggs (1973) open-country estimates, x in metres:</p>' +
      tbl(['Class', 'σ<sub>y</sub>', 'σ<sub>z</sub>'], [
        ['A', '0.22x(1 + 0.0001x)<sup>−1/2</sup>', '0.20x'], ['B', '0.16x(1 + 0.0001x)<sup>−1/2</sup>', '0.12x'],
        ['C', '0.11x(1 + 0.0001x)<sup>−1/2</sup>', '0.08x(1 + 0.0002x)<sup>−1/2</sup>'], ['D', '0.08x(1 + 0.0001x)<sup>−1/2</sup>', '0.06x(1 + 0.0015x)<sup>−1/2</sup>'],
        ['E', '0.06x(1 + 0.0001x)<sup>−1/2</sup>', '0.03x(1 + 0.0003x)<sup>−1</sup>'], ['F', '0.04x(1 + 0.0001x)<sup>−1/2</sup>', '0.016x(1 + 0.0003x)<sup>−1</sup>']], 9) +
      '<p>Steady emission and wind, flat terrain, full reflection at the ground, no deposition or reaction. Metric units only. Many textbooks read σ<sub>y</sub> and σ<sub>z</sub> from the Pasquill-Gifford (Turner) charts, which differ somewhat from the Briggs formulas. If your course uses the charts, choose "Enter σy and σz". Plume rise is not computed, so H must already include it.</p>'
  });

  add({
    id: 'en-noise', cat: EN,
    title: 'Noise: adding levels and distance attenuation',
    desc: 'Combines several sound levels in decibels and finds the drop in level with distance from a point or line source.',
    keys: 'decibel dB sound pressure level addition attenuation distance traffic noise',
    inputs: [
      { k: 'lv', label: 'Sound levels to combine (dB), separated by commas or spaces', text: true, rows: 2, d: '85, 88, 90' },
      { k: 's', label: 'Source type', options: [['pt', 'Point source (6 dB per doubling)'], ['ln', 'Line source (3 dB per doubling)']] },
      { k: 'L1', label: 'Known level L₁', d: 90, unit: 'dB' },
      { k: 'r1', label: 'Distance where L₁ was measured', u: 'L', d: [15, 50] },
      { k: 'r2', label: 'Distance of interest', u: 'L', d: [60, 200] }
    ],
    compute: function (v) {
      const lv = CE.parseNums(v.lv);
      if (!lv.length || lv.some(function (x) { return !isFinite(x); })) return { warn: 'Enter the sound levels as numbers separated by commas or spaces.' };
      if (!(v.r1 > 0 && v.r2 > 0)) return { warn: 'Distances must be greater than zero.' };
      const sum = 10 * Math.log10(lv.reduce(function (a, x) { return a + Math.pow(10, x / 10); }, 0));
      const drop = (v.s === 'pt' ? 20 : 10) * Math.log10(v.r2 / v.r1);
      return { out: [
        { l: 'Combined level of ' + lv.length + ' sources', v: sum, unit: 'dB', hi: 1 },
        { l: 'Increase over the loudest source', v: sum - Math.max.apply(null, lv), unit: 'dB' },
        { l: 'Change in level from r₁ to r₂', v: -drop, unit: 'dB' },
        { l: 'Level at r₂', v: v.L1 - drop, unit: 'dB', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">L<sub>total</sub> = 10·log₁₀( Σ 10<sup>L<sub>i</sub>/10</sup> )</div>' +
      '<div class="eq">Point source: L₂ = L₁ − 20·log₁₀(r₂/r₁). Line source: L₂ = L₁ − 10·log₁₀(r₂/r₁)</div>' +
      '<p>Incoherent sources, free field over hard ground, no barriers, and no atmospheric or ground absorption. Two equal sources add 3 dB.</p>'
  });

  add({
    id: 'en-landfill', cat: EN,
    title: 'Landfill volume and life',
    desc: 'Yearly waste mass and landfill volume, including cover soil, and the service life of a site.',
    keys: 'solid waste MSW generation rate compaction density cover ratio landfill capacity life',
    inputs: [
      { k: 'pop', label: 'Population served', d: 50000, unit: '' },
      { k: 'r', label: function (s) { return 'Generation rate (' + (s === 'us' ? 'lb' : 'kg') + ' per person per day)'; }, d: [2, 4.4], unit: '', cv: 2.204623 },
      { k: 'div', label: 'Diverted by recycling and composting', d: 0, unit: '%' },
      { k: 'rho', label: function (s) { return 'Compacted density in place (' + (s === 'us' ? 'lb/yd³' : 'kg/m³') + ')'; }, d: [600, 1000], unit: '', cv: 1.685555 },
      { k: 'cv', label: 'Waste to cover ratio by volume (x:1)', d: 4, unit: ':1' },
      { k: 'A', label: 'Landfill area', u: 'ha', d: [20, 50] },
      { k: 'H', label: 'Average fill depth', u: 'L', d: [15, 50] }
    ],
    compute: function (v, sys) {
      if (!(v.pop > 0 && v.r > 0 && v.rho > 0 && v.cv > 0 && v.A > 0 && v.H > 0 && v.div >= 0 && v.div < 100)) return { warn: 'Check the inputs: all values must be positive and the diversion below 100%.' };
      const r = us(sys) ? v.r * 0.45359237 : v.r;            // kg/person/day
      const rho = us(sys) ? v.rho * 0.593276 : v.rho;        // kg/m³
      const mass = v.pop * r * 365 * (1 - v.div / 100);      // kg/yr
      const vw = mass / rho, vt = vw * (1 + 1 / v.cv), cap = v.A * 1e4 * v.H;
      return { out: [
        { l: 'Waste landfilled per year', v: us(sys) ? mass / 907.18474 : mass / 1000, unit: us(sys) ? 'tons/yr' : 'tonnes/yr' },
        { l: 'Compacted waste volume per year', v: vw, u: 'volc' },
        { l: 'Landfill volume used per year, with cover', v: vt, u: 'volc', hi: 1 },
        { l: 'Site capacity', v: cap, u: 'volc' },
        { l: 'Service life', v: cap / vt, unit: 'years', hi: 1 },
        { l: 'Area used per year at this depth', v: vt / v.H / 1e4, u: 'ha' }
      ] };
    },
    formula:
      '<div class="eq">Mass per year = population × generation rate × 365 × (1 − diversion)</div>' +
      '<div class="eq">Volume per year = (mass / density) × (1 + 1/cover ratio), life = area × depth / volume per year</div>' +
      '<p>A 4:1 waste to cover ratio means cover soil adds 25% to the waste volume. Settlement, decomposition, and population growth are not included.</p>'
  });

  add({
    id: 'en-gas', cat: EN,
    title: 'Ideal gas law',
    desc: 'Solves PV = nRT for pressure, volume, moles, or temperature, and gives gas density from molecular weight.',
    keys: 'PV=nRT moles molar volume gas density universal gas constant',
    inputs: [
      { k: 's', label: 'Solve for', d: 'V', options: [['P', 'Pressure'], ['V', 'Volume'], ['n', 'Moles'], ['T', 'Temperature']] },
      { k: 'P', label: 'Absolute pressure P', d: 101.325, unit: 'kPa', show: function (v) { return v.s !== 'P'; } },
      { k: 'V', label: 'Volume V', d: 0.024465, unit: 'm³', show: function (v) { return v.s !== 'V'; } },
      { k: 'n', label: 'Amount n', d: 1, unit: 'mol', show: function (v) { return v.s !== 'n'; } },
      { k: 'T', label: 'Temperature T', d: 25, unit: '°C', show: function (v) { return v.s !== 'T'; } },
      { k: 'MW', label: 'Molecular weight (for density)', d: 28.97, unit: 'g/mol' }
    ],
    compute: function (v) {
      const R = 8.314462;
      let P = v.P, V = v.V, n = v.n, TK = v.T + 273.15;
      const bad = { warn: 'Pressure, volume, moles, and absolute temperature must be positive.' };
      if (v.s === 'P') { if (!(V > 0 && n > 0 && TK > 0)) return bad; P = n * R * TK / V / 1000; }
      else if (v.s === 'V') { if (!(P > 0 && n > 0 && TK > 0)) return bad; V = n * R * TK / (P * 1000); }
      else if (v.s === 'n') { if (!(P > 0 && V > 0 && TK > 0)) return bad; n = P * 1000 * V / (R * TK); }
      else { if (!(P > 0 && V > 0 && n > 0)) return bad; TK = P * 1000 * V / (n * R); }
      const out = [
        { l: 'Pressure P', v: P, unit: 'kPa', hi: v.s === 'P' ? 1 : 0 },
        { l: 'Volume V', v: V, unit: 'm³', hi: v.s === 'V' ? 1 : 0 },
        { l: 'Volume in litres', v: V * 1000, unit: 'L' },
        { l: 'Amount n', v: n, unit: 'mol', hi: v.s === 'n' ? 1 : 0 },
        { l: 'Temperature T', v: TK - 273.15, unit: '°C', hi: v.s === 'T' ? 1 : 0 },
        { l: 'Absolute temperature', v: TK, unit: 'K' },
        { l: 'Molar volume', v: V / n * 1000, unit: 'L/mol' }
      ];
      if (v.MW > 0) out.push({ l: 'Gas density P·MW/(RT)', v: P * v.MW / (R * TK), unit: 'kg/m³' });
      return { out: out };
    },
    formula:
      '<div class="eq">PV = nRT, R = 8.314 J/(mol·K) = 0.082057 L·atm/(mol·K)</div>' +
      '<div class="eq">ρ = P·MW / (RT)</div>' +
      '<p>Metric units only. Pressure is absolute and temperature is converted to kelvin (K = °C + 273.15). 1 atm = 101.325 kPa.</p>'
  });

  add({
    id: 'en-thod', cat: EN,
    title: 'Theoretical oxygen demand',
    desc: 'Oxygen needed to oxidize a compound of the form CaHbOcNd completely, with and without nitrification.',
    keys: 'ThOD stoichiometry COD oxygen demand glucose nitrogenous carbonaceous',
    inputs: [
      { k: 'a', label: 'Carbon atoms a', d: 6, unit: '' },
      { k: 'b', label: 'Hydrogen atoms b', d: 12, unit: '' },
      { k: 'c', label: 'Oxygen atoms c', d: 6, unit: '' },
      { k: 'd', label: 'Nitrogen atoms d', d: 0, unit: '' },
      { k: 'conc', label: 'Compound concentration', d: 100, unit: 'mg/L' }
    ],
    compute: function (v) {
      if (!(v.a >= 0 && v.b >= 0 && v.c >= 0 && v.d >= 0 && v.conc >= 0)) return { warn: 'Atom counts and concentration cannot be negative.' };
      const MW = 12.011 * v.a + 1.008 * v.b + 15.999 * v.c + 14.007 * v.d;
      if (!(MW > 0)) return { warn: 'Enter at least one atom.' };
      const nC = v.a + v.b / 4 - v.c / 2 - 0.75 * v.d;
      if (nC < 0) return { warn: 'This formula already holds more oxygen than complete oxidation needs.' };
      const gC = nC * 31.998 / MW, gN = 2 * v.d * 31.998 / MW;
      return { out: [
        { l: 'Molecular weight', v: MW, unit: 'g/mol' },
        { l: 'Oxygen for carbon oxidation', v: nC, unit: 'mol O₂/mol' },
        { l: 'Carbonaceous ThOD', v: gC, unit: 'g O₂/g', hi: 1 },
        { l: 'Carbonaceous ThOD at this concentration', v: gC * v.conc, unit: 'mg/L', hi: 1 },
        { l: 'Nitrogenous ThOD', v: gN * v.conc, unit: 'mg/L' },
        { l: 'Total ThOD', v: (gC + gN) * v.conc, unit: 'mg/L' }
      ] };
    },
    formula:
      '<div class="eq">C<sub>a</sub>H<sub>b</sub>O<sub>c</sub>N<sub>d</sub> + (a + b/4 − c/2 − 3d/4) O₂ → a CO₂ + (b/2 − 3d/2) H₂O + d NH₃</div>' +
      '<div class="eq">NH₃ + 2 O₂ → NO₃⁻ + H⁺ + H₂O</div>' +
      '<p>Carbonaceous demand takes nitrogen to ammonia. Nitrogenous demand is the extra 2 mol O₂ per mol N to reach nitrate. Atomic weights: C 12.011, H 1.008, O 15.999, N 14.007.</p>'
  });

  // ===================== Construction and economics =====================

  add({
    id: 'cm-cpm', cat: CM,
    title: 'Critical path method scheduler',
    desc: 'Early and late start and finish times, total and free float, the critical activities, and the project duration from a list of activities.',
    keys: 'CPM schedule network critical path float slack early start late finish precedence activity on node',
    inputs: [
      { k: 'acts', label: 'Activities, one per line: name, duration, then any predecessors', text: true, rows: 8,
        d: 'A, 3\nB, 4, A\nC, 2, A\nD, 5, B\nE, 6, C\nF, 3, D, E' }
    ],
    compute: function (v) {
      const acts = [], idx = {};
      const lines = String(v.acts).split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
      for (let i = 0; i < lines.length; i++) {
        const tk = lines[i].split(/[\s,;]+/).filter(Boolean);
        if (tk.length < 2 || !isFinite(Number(tk[1])) || Number(tk[1]) < 0) return { warn: 'Line ' + (i + 1) + ' needs a name and a duration of zero or more, for example "B, 4, A".' };
        if (idx[tk[0]] !== undefined) return { warn: 'Activity "' + tk[0] + '" is listed twice.' };
        idx[tk[0]] = acts.length;
        acts.push({ id: tk[0], d: Number(tk[1]), pre: tk.slice(2), suc: [] });
      }
      if (!acts.length) return { warn: 'Enter at least one activity.' };
      for (let i = 0; i < acts.length; i++) for (let j = 0; j < acts[i].pre.length; j++) {
        const p = acts[i].pre[j];
        if (idx[p] === undefined) return { warn: 'Activity "' + acts[i].id + '" lists predecessor "' + p + '", which is not defined.' };
        acts[idx[p]].suc.push(acts[i].id);
      }
      // Topological order (Kahn).
      const deg = acts.map(function (a) { return a.pre.length; }), order = [];
      const queue = acts.filter(function (a, i) { return deg[i] === 0; }).map(function (a) { return a.id; });
      while (queue.length) {
        const id = queue.shift(); order.push(id);
        acts[idx[id]].suc.forEach(function (s) { if (--deg[idx[s]] === 0) queue.push(s); });
      }
      if (order.length < acts.length) return { warn: 'The predecessors form a loop, so the network cannot be scheduled.' };
      order.forEach(function (id) {
        const a = acts[idx[id]];
        a.ES = a.pre.reduce(function (m, p) { return Math.max(m, acts[idx[p]].EF); }, 0); a.EF = a.ES + a.d;
      });
      const T = acts.reduce(function (m, a) { return Math.max(m, a.EF); }, 0);
      order.slice().reverse().forEach(function (id) {
        const a = acts[idx[id]];
        a.LF = a.suc.reduce(function (m, s) { return Math.min(m, acts[idx[s]].LS); }, T); a.LS = a.LF - a.d;
        a.TF = a.LS - a.ES;
        a.FF = a.suc.reduce(function (m, s) { return Math.min(m, acts[idx[s]].ES); }, T) - a.EF;
      });
      const ordered = order.map(function (id) { return acts[idx[id]]; });
      const crit = ordered.filter(function (a) { return Math.abs(a.TF) < 1e-9; });
      const flt = ordered.filter(function (a) { return Math.abs(a.TF) >= 1e-9; });
      return { out: [
        { l: 'Project duration', v: T, unit: 'time units', hi: 1 },
        { l: 'Critical activities', t: crit.map(function (a) { return a.id; }).join(', '), hi: 1 },
        { l: 'Activities with float (total float)', t: flt.length ? flt.map(function (a) { return a.id + ' (' + fmt(a.TF) + ')'; }).join(', ') : 'None' }
      ], html: tbl(['Activity', 'Duration', 'ES', 'EF', 'LS', 'LF', 'Total float', 'Free float', 'Critical'],
        acts.map(function (a) { return [a.id, fmt(a.d), fmt(a.ES), fmt(a.EF), fmt(a.LS), fmt(a.LF), fmt(a.TF), fmt(a.FF), Math.abs(a.TF) < 1e-9 ? 'Yes' : '']; })),
        note: 'Times are measured from zero at the project start. If there is more than one critical path, the list shows every critical activity.' };
    },
    formula:
      '<div class="eq">Forward pass: ES = largest EF of the predecessors, EF = ES + duration</div>' +
      '<div class="eq">Backward pass: LF = smallest LS of the successors, LS = LF − duration</div>' +
      '<div class="eq">Total float = LS − ES. Free float = (smallest ES of the successors) − EF</div>' +
      '<p>Activity-on-node network with finish-to-start links and no lags. Activity names cannot contain spaces. The project duration is the largest early finish, and activities with zero total float are critical.</p>'
  });

  add({
    id: 'cm-pert', cat: CM,
    title: 'PERT time estimates',
    desc: 'Expected duration and variance of each activity from three time estimates, and the probability of finishing the path by a target time.',
    keys: 'PERT three point estimate optimistic pessimistic most likely beta distribution probability schedule',
    inputs: [
      { k: 'rows', label: 'Critical path activities, one per line: optimistic, most likely, pessimistic', text: true, rows: 5, d: '2, 4, 6\n3, 5, 13\n4, 6, 8' },
      { k: 'T', label: 'Target completion time', d: 18, unit: 'time units' }
    ],
    compute: function (v) {
      const rows = CE.parseTable(v.rows);
      if (!rows.length) return { warn: 'Enter at least one activity.' };
      let te = 0, va = 0; const tr = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r.length !== 3 || r.some(function (x) { return !isFinite(x); }) || r[0] > r[1] || r[1] > r[2]) return { warn: 'Line ' + (i + 1) + ' needs three numbers in increasing order: optimistic, most likely, pessimistic.' };
        const m = (r[0] + 4 * r[1] + r[2]) / 6, s2 = Math.pow((r[2] - r[0]) / 6, 2);
        te += m; va += s2; tr.push([i + 1, fmt(r[0]), fmt(r[1]), fmt(r[2]), fmt(m), fmt(s2)]);
      }
      const sd = Math.sqrt(va);
      const out = [
        { l: 'Expected path duration', v: te, unit: 'time units', hi: 1 },
        { l: 'Path variance', v: va, unit: '' },
        { l: 'Path standard deviation', v: sd, unit: 'time units' }
      ];
      if (sd > 0) {
        const z = (v.T - te) / sd;
        out.push({ l: 'z for the target time', v: z, unit: '' }, { l: 'Probability of finishing by the target', v: 100 * phi(z), unit: '%', hi: 1 },
          { l: 'Time with a 95% chance of completion', v: te + 1.6449 * sd, unit: 'time units' });
      }
      return { out: out, html: tbl(['Activity', 'a', 'm', 'b', 'Expected t<sub>e</sub>', 'Variance'], tr) };
    },
    formula:
      '<div class="eq">t<sub>e</sub> = (a + 4m + b) / 6, σ² = [(b − a) / 6]²</div>' +
      '<div class="eq">Path: T<sub>e</sub> = Σt<sub>e</sub>, σ<sub>path</sub>² = Σσ², z = (T − T<sub>e</sub>) / σ<sub>path</sub></div>' +
      '<p>List only the activities on the critical path. The path duration is treated as normally distributed with independent activities. Near-critical paths can lower the real probability.</p>'
  });

  add({
    id: 'cm-earth', cat: CM,
    title: 'Earthmoving: swell, shrinkage, and haul production',
    desc: 'Converts between bank, loose, and compacted volumes and estimates truck fleet production and hauling time.',
    keys: 'swell shrinkage load factor bank cubic yard loose compacted truck cycle time production excavation',
    inputs: [
      { k: 'kn', label: 'Known volume is', options: [['b', 'Bank (in place)'], ['l', 'Loose'], ['c', 'Compacted']] },
      { k: 'V', label: 'Volume', u: 'volc', d: [1000, 1300] },
      { k: 'sw', label: 'Swell', d: 25, unit: '%' },
      { k: 'sh', label: 'Shrinkage', d: 10, unit: '%' },
      { k: 'rho', label: function (s) { return 'Bank density (' + (s === 'us' ? 'lb per bank yd³' : 'kg per bank m³') + ')'; }, d: [1900, 3200], unit: '', cv: 1.685555 },
      { k: 'cap', label: 'Truck capacity (loose volume)', u: 'volc', d: [12, 16] },
      { k: 'ct', label: 'Truck cycle time', d: 20, unit: 'min' },
      { k: 'eff', label: 'Working minutes per hour', d: 50, unit: 'min/hr' },
      { k: 'n', label: 'Number of trucks', d: 4, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.V > 0 && v.sw >= 0 && v.sh >= 0 && v.sh < 100 && v.rho > 0 && v.cap > 0 && v.ct > 0 && v.eff > 0 && v.eff <= 60 && v.n > 0)) return { warn: 'Check the inputs: volumes, cycle time, and truck count must be positive, and working minutes no more than 60.' };
      const sw = v.sw / 100, sh = v.sh / 100, lf = 1 / (1 + sw);
      const bank = v.kn === 'b' ? v.V : (v.kn === 'l' ? v.V * lf : v.V / (1 - sh));
      const loose = bank * (1 + sw);
      const perTruck = v.cap * v.eff / v.ct, fleetBank = perTruck * v.n * lf; // m³/hr
      const vu = us(sys) ? 'yd³/hr' : 'm³/hr', cv = function (x) { return CE.fromSI(x, 'volc', sys); };
      return { out: [
        { l: 'Bank volume', v: bank, u: 'volc', hi: 1 },
        { l: 'Loose volume', v: loose, u: 'volc', hi: 1 },
        { l: 'Compacted volume', v: bank * (1 - sh), u: 'volc', hi: 1 },
        { l: 'Load factor 1/(1 + swell)', v: lf, unit: '' },
        { l: 'Loose density', v: v.rho * lf, unit: us(sys) ? 'lb per loose yd³' : 'kg per loose m³' },
        { l: 'Truck loads needed', v: loose / v.cap, unit: 'loads' },
        { l: 'Production per truck (loose)', v: cv(perTruck), unit: vu },
        { l: 'Fleet production (bank)', v: cv(fleetBank), unit: vu },
        { l: 'Time to haul everything', v: bank / fleetBank, unit: 'hr', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">Loose = bank × (1 + swell), compacted = bank × (1 − shrinkage), load factor = 1 / (1 + swell)</div>' +
      '<div class="eq">Production per truck = capacity × (working min/hr) / (cycle time)</div>' +
      '<p>Swell and shrinkage are both measured against the bank volume. Trucks are assumed to be filled to their loose-volume capacity and never left waiting for the loader. Check the payload against the truck weight limit using the loose density.</p>'
  });

  const BARS = { '3': 0.376, '4': 0.668, '5': 1.043, '6': 1.502, '7': 2.044, '8': 2.670, '9': 3.400, '10': 4.303, '11': 5.313 };
  add({
    id: 'cm-concrete', cat: CM,
    title: 'Concrete volume and material takeoff',
    desc: 'Concrete volume for slabs, footings, walls, and round columns with a waste allowance, cement quantity, and reinforcing bar weight.',
    keys: 'quantity takeoff cubic yards concrete order slab footing wall column cement sacks rebar weight estimate',
    inputs: [
      { k: 'el', label: 'Element', options: [['slab', 'Slab or rectangular footing'], ['wall', 'Wall'], ['col', 'Round column or pier']] },
      { k: 'L', label: 'Length', u: 'L', d: [6, 20], show: function (v) { return v.el !== 'col'; } },
      { k: 'W', label: 'Width', u: 'L', d: [4, 12], show: function (v) { return v.el === 'slab'; } },
      { k: 'Hh', label: 'Height', u: 'L', d: [3, 10], show: function (v) { return v.el !== 'slab'; } },
      { k: 'T', label: 'Thickness', u: 'mm', d: [150, 6], show: function (v) { return v.el !== 'col'; } },
      { k: 'D', label: 'Diameter', u: 'mm', d: [450, 18], show: function (v) { return v.el === 'col'; } },
      { k: 'n', label: 'Number of identical elements', d: 1, unit: '' },
      { k: 'ws', label: 'Waste allowance', d: 5, unit: '%' },
      { k: 'cc', label: function (s) { return 'Cement content (' + (s === 'us' ? 'lb/yd³' : 'kg/m³') + ')'; }, d: [335, 564], unit: '', cv: 1.685555 },
      { k: 'bar', label: 'Rebar size', d: '4', options: Object.keys(BARS).map(function (b) { return [b, '#' + b + ' (' + BARS[b] + ' lb/ft)']; }) },
      { k: 'bl', label: 'Total rebar length', u: 'L', d: [100, 300] }
    ],
    compute: function (v, sys) {
      if (!(v.n > 0 && v.ws >= 0 && v.cc >= 0 && v.bl >= 0)) return { warn: 'Check the inputs: the count must be positive and the allowances cannot be negative.' };
      let vol;
      if (v.el === 'slab') vol = v.L * v.W * v.T / 1000;
      else if (v.el === 'wall') vol = v.L * v.Hh * v.T / 1000;
      else vol = Math.PI * Math.pow(v.D / 1000, 2) / 4 * v.Hh;
      if (!(vol > 0)) return { warn: 'Dimensions must be greater than zero.' };
      const net = vol * v.n, order = net * (1 + v.ws / 100);
      const cem = us(sys) ? v.cc * (order / 0.76455486) * 0.45359237 : v.cc * order; // kg
      return { out: [
        { l: 'Net concrete volume', v: net, u: 'volc' },
        { l: 'Volume to order, with waste', v: order, u: 'volc', hi: 1 },
        { l: 'Weight of concrete at 2,400 kg/m³ (150 pcf)', v: order * 2402.8, u: 'mass' },
        { l: 'Cement', v: cem, u: 'mass' },
        { l: us(sys) ? 'Cement sacks (94 lb)' : 'Cement bags (50 kg)', v: us(sys) ? cem / 0.45359237 / 94 : cem / 50, unit: '' },
        { l: 'Rebar weight', v: v.bl * BARS[v.bar] * 1.488164, u: 'mass', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">Slab or footing: V = L × W × T. Wall: V = L × H × T. Round column: V = (πD²/4) × H</div>' +
      '<div class="eq">Order volume = V × count × (1 + waste), cement = cement content × order volume</div>' +
      '<div class="eq">Rebar weight = total bar length × weight per unit length</div>' +
      '<p>1 yd³ = 27 ft³. Bar weights are the standard US values (#3 through #11). The volume of the reinforcing steel is not deducted from the concrete. Typical cement content is about 335 kg/m³ (564 lb/yd³, six sacks per cubic yard).</p>'
  });

  add({
    id: 'cm-cash', cat: CM,
    title: 'Cash flow analysis: NPV, IRR, and payback',
    desc: 'Net present value, internal rate of return, equivalent uniform annual worth, and payback periods for a list of cash flows.',
    keys: 'net present worth NPV IRR rate of return annual worth EUAW payback discounted cash flow',
    inputs: [
      { k: 'cf', label: 'Cash flows from period 0 onward (negative for costs)', text: true, rows: 3, d: '-10000, 3000, 3000, 3000, 3000, 3000' },
      { k: 'i', label: 'Interest rate per period (MARR)', d: 10, unit: '%' }
    ],
    compute: function (v) {
      const cf = CE.parseNums(v.cf), i = v.i / 100;
      if (cf.length < 2 || cf.some(function (x) { return !isFinite(x); })) return { warn: 'Enter at least two cash flows as numbers separated by commas or spaces.' };
      if (!(i > -1)) return { warn: 'The interest rate must be greater than −100%.' };
      const n = cf.length - 1;
      const npv = function (r) { return cf.reduce(function (s, c, k) { return s + c / Math.pow(1 + r, k); }, 0); };
      const P = npv(i), f = Math.pow(1 + i, n);
      const pay = function (r) {
        let cum = 0;
        for (let k = 0; k <= n; k++) {
          const c = cf[k] / Math.pow(1 + r, k), prev = cum; cum += c;
          if (cum >= 0) return k === 0 ? 0 : (c > 0 ? k - 1 + (-prev) / c : k);
        }
        return NaN;
      };
      let irr = NaN, lo = -0.99;
      for (let k = 1; k <= 400 && !isFinite(irr); k++) { // scan for the first sign change
        const hi = -0.99 + k * 0.05;
        if (npv(lo) * npv(hi) <= 0) irr = CE.bisect(npv, lo, hi);
        lo = hi;
      }
      let changes = 0, last = 0;
      cf.forEach(function (c) { if (c !== 0) { if (last !== 0 && (c > 0) !== (last > 0)) changes++; last = c; } });
      const pb = pay(0), dpb = pay(i);
      const res = { out: [
        { l: 'Net present value', v: P, unit: '$', hi: 1 },
        { l: 'Internal rate of return', v: isFinite(irr) ? irr * 100 : undefined, t: isFinite(irr) ? undefined : 'None found', unit: '% per period', hi: 1 },
        { l: 'Equivalent uniform annual worth', v: i === 0 ? P / n : P * i * f / (f - 1), unit: '$ per period' },
        { l: 'Future worth at period ' + n, v: P * f, unit: '$' },
        { l: 'Simple payback', v: isFinite(pb) ? pb : undefined, t: isFinite(pb) ? undefined : 'Not recovered', unit: 'periods' },
        { l: 'Discounted payback', v: isFinite(dpb) ? dpb : undefined, t: isFinite(dpb) ? undefined : 'Not recovered', unit: 'periods' },
        { l: 'Decision at this rate', t: P >= 0 ? 'Acceptable (NPV ≥ 0)' : 'Not acceptable (NPV < 0)' }
      ] };
      if (changes > 1) res.note = 'The cash flows change sign more than once, so there may be more than one rate of return. The value shown is the lowest one found.';
      return res;
    },
    formula:
      '<div class="eq">NPV = Σ CF<sub>k</sub> / (1 + i)<sup>k</sup>, for k = 0 to n</div>' +
      '<div class="eq">IRR is the rate where NPV = 0. EUAW = NPV × (A/P, i, n)</div>' +
      '<p>End-of-period cash flows, with the first value at time zero. The IRR is found by bisection. Payback is interpolated within the period where the running total reaches zero, and the discounted version uses present values.</p>'
  });

  add({
    id: 'cm-loan', cat: CM,
    title: 'Loan payments and effective interest',
    desc: 'Payment, total interest, remaining balance, a yearly amortization table, and nominal versus effective interest rates.',
    keys: 'amortization mortgage payment effective annual rate nominal APR continuous compounding',
    inputs: [
      { k: 'P', label: 'Loan amount', d: 250000, unit: '$' },
      { k: 'r', label: 'Nominal annual rate', d: 6, unit: '%' },
      { k: 'y', label: 'Term', d: 30, unit: 'years' },
      { k: 'm', label: 'Payments (and compounding periods) per year', d: 12, unit: '' },
      { k: 'k', label: 'Balance after this many payments', d: 60, unit: '' }
    ],
    compute: function (v) {
      const m = Math.round(v.m), N = Math.round(v.y * m), r = v.r / 100;
      if (!(v.P > 0 && r >= 0 && m >= 1 && N >= 1 && v.k >= 0)) return { warn: 'Check the inputs: the loan amount, term, and payments per year must be positive.' };
      const i = r / m, pmt = i === 0 ? v.P / N : v.P * i / (1 - Math.pow(1 + i, -N));
      const bal = function (k) { k = Math.min(k, N); return i === 0 ? v.P - pmt * k : v.P * Math.pow(1 + i, k) - pmt * (Math.pow(1 + i, k) - 1) / i; };
      const rows = [];
      for (let yr = 1; yr <= Math.ceil(N / m) && yr <= 50; yr++) {
        const b0 = bal((yr - 1) * m), b1 = Math.max(0, bal(yr * m)), np = Math.min(yr * m, N) - (yr - 1) * m;
        rows.push([yr, money(pmt * np - (b0 - b1)), money(b0 - b1), money(b1)]);
      }
      return { out: [
        { l: 'Payment per period', v: pmt, unit: '$', hi: 1 },
        { l: 'Number of payments', v: N, unit: '' },
        { l: 'Total paid', v: pmt * N, unit: '$' },
        { l: 'Total interest', v: pmt * N - v.P, unit: '$' },
        { l: 'Balance after ' + fmt(Math.min(Math.round(v.k), N)) + ' payments', v: Math.max(0, bal(Math.round(v.k))), unit: '$', hi: 1 },
        { l: 'Rate per period', v: i * 100, unit: '%' },
        { l: 'Effective annual rate', v: (Math.pow(1 + i, m) - 1) * 100, unit: '%', hi: 1 },
        { l: 'Effective annual rate with continuous compounding', v: (Math.exp(r) - 1) * 100, unit: '%' }
      ], html: tbl(['Year', 'Interest ($)', 'Principal ($)', 'End balance ($)'], rows) };
    },
    formula:
      '<div class="eq">A = P·i / [1 − (1 + i)<sup>−N</sup>], with i = r/m and N = m × years</div>' +
      '<div class="eq">Balance after k payments: B<sub>k</sub> = P(1 + i)<sup>k</sup> − A[(1 + i)<sup>k</sup> − 1] / i</div>' +
      '<div class="eq">Effective annual rate: i<sub>eff</sub> = (1 + r/m)<sup>m</sup> − 1. Continuous compounding: i<sub>eff</sub> = e<sup>r</sup> − 1</div>' +
      '<p>Level end-of-period payments, with interest compounded at the payment frequency.</p>'
  });

  const MACRS = {
    3: [33.33, 44.45, 14.81, 7.41],
    5: [20, 32, 19.2, 11.52, 11.52, 5.76],
    7: [14.29, 24.49, 17.49, 12.49, 8.93, 8.92, 8.93, 4.46],
    10: [10, 18, 14.4, 11.52, 9.22, 7.37, 6.55, 6.55, 6.56, 6.55, 3.28]
  };
  add({
    id: 'cm-depr', cat: CM,
    title: 'Depreciation',
    desc: 'Yearly depreciation and book value by straight line, sum-of-years-digits, declining balance, or MACRS.',
    keys: 'straight line SOYD double declining balance DDB MACRS book value salvage tax',
    inputs: [
      { k: 'm', label: 'Method', options: [['sl', 'Straight line'], ['soyd', 'Sum-of-years-digits'], ['db', 'Declining balance'], ['macrs', 'MACRS (half-year convention)']] },
      { k: 'B', label: 'First cost (basis)', d: 100000, unit: '$' },
      { k: 'S', label: 'Salvage value', d: 10000, unit: '$', show: function (v) { return v.m !== 'macrs'; } },
      { k: 'n', label: 'Life or recovery period', d: 5, unit: 'years' },
      { k: 'mult', label: 'Declining balance multiplier (2 = double declining)', d: 2, unit: '', show: function (v) { return v.m === 'db'; } },
      { k: 'j', label: 'Year of interest', d: 2, unit: '' }
    ],
    compute: function (v) {
      const n = Math.round(v.n), j = Math.round(v.j), B = v.B, S = v.m === 'macrs' ? 0 : v.S;
      if (!(B > 0 && n >= 1 && S >= 0 && S <= B && j >= 1)) return { warn: 'Check the inputs: cost and life must be positive and salvage between 0 and the cost.' };
      const dep = [];
      if (v.m === 'sl') for (let k = 1; k <= n; k++) dep.push((B - S) / n);
      else if (v.m === 'soyd') for (let k = 1; k <= n; k++) dep.push((n - k + 1) / (n * (n + 1) / 2) * (B - S));
      else if (v.m === 'db') {
        if (!(v.mult > 0 && v.mult / n <= 1)) return { warn: 'The multiplier must be positive and no larger than the life.' };
        let bv = B;
        for (let k = 1; k <= n; k++) { const d = Math.max(0, Math.min(bv * v.mult / n, bv - S)); dep.push(d); bv -= d; }
      } else {
        if (!MACRS[n]) return { warn: 'MACRS percentages are included for 3, 5, 7, and 10 year property only.' };
        MACRS[n].forEach(function (p) { dep.push(B * p / 100); });
      }
      if (j > dep.length) return { warn: 'The year of interest is past the end of the schedule (' + dep.length + ' years).' };
      let bv = B; const rows = [], bvs = [];
      dep.forEach(function (d, k) { bv -= d; bvs.push(bv); rows.push([k + 1, money(d), money(B - bv), money(bv)]); });
      const res = { out: [
        { l: 'Depreciation in year ' + j, v: dep[j - 1], unit: '$', hi: 1 },
        { l: 'Accumulated depreciation through year ' + j, v: B - bvs[j - 1], unit: '$' },
        { l: 'Book value at the end of year ' + j, v: bvs[j - 1], unit: '$', hi: 1 }
      ], html: tbl(['Year', 'Depreciation ($)', 'Accumulated ($)', 'Book value ($)'], rows) };
      if (v.m === 'macrs') res.note = 'MACRS ignores salvage value and spreads the recovery over one extra year because of the half-year convention.';
      if (v.m === 'db') res.note = 'Depreciation stops when the book value reaches the salvage value. No switch to straight line is made.';
      return res;
    },
    formula:
      '<div class="eq">Straight line: D = (B − S) / n</div>' +
      '<div class="eq">Sum-of-years-digits: D<sub>j</sub> = [(n − j + 1) / (n(n + 1)/2)]·(B − S)</div>' +
      '<div class="eq">Declining balance: D<sub>j</sub> = (multiplier / n) × BV<sub>j−1</sub>, never taking BV below S</div>' +
      '<p>MACRS half-year percentages (GDS):</p>' +
      tbl(['Class', 'Yearly percentages'], [
        ['3-year', MACRS[3].join(', ')], ['5-year', MACRS[5].join(', ')], ['7-year', MACRS[7].join(', ')], ['10-year', MACRS[10].join(', ')]], 9)
  });

  add({
    id: 'cm-bc', cat: CM,
    title: 'Benefit-cost and comparison of two alternatives',
    desc: 'Present worth, annual worth, and benefit-cost ratio of two alternatives, with the incremental benefit-cost ratio.',
    keys: 'benefit cost ratio B/C incremental analysis present worth annual worth alternatives public project',
    inputs: [
      { k: 'i', label: 'Interest rate', d: 8, unit: '%' },
      { k: 'n', label: 'Study period (both alternatives)', d: 10, unit: 'years' },
      { k: 'c1', label: 'A: first cost', d: 100000, unit: '$' },
      { k: 'b1', label: 'A: annual benefit', d: 30000, unit: '$/yr' },
      { k: 'm1', label: 'A: annual operating cost', d: 5000, unit: '$/yr' },
      { k: 's1', label: 'A: salvage value', d: 10000, unit: '$' },
      { k: 'c2', label: 'B: first cost', d: 150000, unit: '$' },
      { k: 'b2', label: 'B: annual benefit', d: 40000, unit: '$/yr' },
      { k: 'm2', label: 'B: annual operating cost', d: 6000, unit: '$/yr' },
      { k: 's2', label: 'B: salvage value', d: 20000, unit: '$' }
    ],
    compute: function (v) {
      const i = v.i / 100, n = v.n;
      if (!(i > 0 && n > 0)) return { warn: 'The interest rate and study period must be greater than zero.' };
      const f = Math.pow(1 + i, n), PA = (f - 1) / (i * f), PF = 1 / f, AP = 1 / PA;
      const alt = function (c, b, m, s) { const pb = b * PA, pc = c + m * PA - s * PF; return { pb: pb, pc: pc, npw: pb - pc, aw: (pb - pc) * AP, bc: pb / pc }; };
      const A = alt(v.c1, v.b1, v.m1, v.s1), B = alt(v.c2, v.b2, v.m2, v.s2);
      const out = [];
      [['A', A], ['B', B]].forEach(function (p) {
        out.push({ l: p[0] + ': present worth of benefits', v: p[1].pb, unit: '$' }, { l: p[0] + ': present worth of costs', v: p[1].pc, unit: '$' },
          { l: p[0] + ': net present worth', v: p[1].npw, unit: '$', hi: 1 }, { l: p[0] + ': net annual worth', v: p[1].aw, unit: '$/yr' },
          { l: p[0] + ': benefit-cost ratio', v: p[1].bc, unit: '', hi: 1 });
      });
      const hiAlt = B.pc >= A.pc ? B : A, loAlt = B.pc >= A.pc ? A : B, hiName = B.pc >= A.pc ? 'B' : 'A', loName = B.pc >= A.pc ? 'A' : 'B';
      const dC = hiAlt.pc - loAlt.pc, inc = dC > 0 ? (hiAlt.pb - loAlt.pb) / dC : NaN;
      if (isFinite(inc)) out.push({ l: 'Incremental B/C, ' + hiName + ' over ' + loName, v: inc, unit: '', hi: 1 });
      let pick;
      if (A.npw < 0 && B.npw < 0) pick = 'Neither (both have a negative net present worth)';
      else pick = A.npw >= B.npw ? 'A' : 'B';
      out.push({ l: 'Preferred alternative', t: pick, hi: 1 });
      return { out: out };
    },
    formula:
      '<div class="eq">PW of benefits = B·(P/A, i, n). PW of costs = first cost + O&amp;M·(P/A, i, n) − salvage·(P/F, i, n)</div>' +
      '<div class="eq">B/C = PW of benefits / PW of costs. Incremental B/C = ΔPW benefits / ΔPW costs</div>' +
      '<p>Conventional B/C ratio with salvage treated as a reduction in cost. Pick the more expensive alternative only when the incremental ratio is at least 1, which always agrees with choosing the larger net present worth. Both alternatives must cover the same study period. For different lives, compare annual worths instead.</p>'
  });

  add({
    id: 'cm-capcost', cat: CM,
    title: 'Capitalized cost and inflation-adjusted rate',
    desc: 'Present worth of a perpetual project with annual and periodic costs, and the conversion between market and real interest rates.',
    keys: 'capitalized cost perpetual infinite life real interest rate inflation market rate',
    inputs: [
      { k: 'P', label: 'First cost', d: 500000, unit: '$' },
      { k: 'A', label: 'Annual cost, forever', d: 20000, unit: '$/yr' },
      { k: 'F', label: 'Periodic cost', d: 100000, unit: '$' },
      { k: 'k', label: 'Periodic cost repeats every', d: 10, unit: 'years' },
      { k: 'i', label: 'Market interest rate', d: 6, unit: '%' },
      { k: 'f', label: 'Inflation rate', d: 3, unit: '%' }
    ],
    compute: function (v) {
      const i = v.i / 100, f = v.f / 100;
      if (!(i > 0 && v.k > 0 && f > -1)) return { warn: 'The interest rate and the repeat interval must be greater than zero.' };
      const AF = i / (Math.pow(1 + i, v.k) - 1), eq = v.F * AF;
      return { out: [
        { l: 'Annual equivalent of the periodic cost', v: eq, unit: '$/yr' },
        { l: 'Capitalized cost', v: v.P + v.A / i + eq / i, unit: '$', hi: 1 },
        { l: 'Equivalent annual cost, forever', v: (v.P + v.A / i + eq / i) * i, unit: '$/yr' },
        { l: 'Real (inflation-free) interest rate', v: ((1 + i) / (1 + f) - 1) * 100, unit: '%', hi: 1 },
        { l: 'Market rate if the rate entered above were the real rate', v: (i + f + i * f) * 100, unit: '%' }
      ] };
    },
    formula:
      '<div class="eq">Capitalized cost = P + A/i + F·(A/F, i, k) / i</div>' +
      '<div class="eq">Real rate i′ = (1 + i)/(1 + f) − 1. Market rate i = i′ + f + i′f</div>' +
      '<p>The first periodic cost falls at the end of year k and repeats forever. Use the market rate with actual (inflated) dollars and the real rate with constant dollars.</p>'
  });

  add({
    id: 'cm-breakeven', cat: CM,
    title: 'Break-even analysis',
    desc: 'Break-even volume and revenue from fixed cost, variable cost, and price, with profit at a chosen volume.',
    keys: 'break even fixed cost variable cost contribution margin profit',
    inputs: [
      { k: 'FC', label: 'Fixed cost', d: 50000, unit: '$' },
      { k: 'vc', label: 'Variable cost per unit', d: 30, unit: '$' },
      { k: 'p', label: 'Price per unit', d: 55, unit: '$' },
      { k: 'q', label: 'Volume of interest', d: 3000, unit: 'units' }
    ],
    compute: function (v) {
      if (!(v.FC >= 0 && v.vc >= 0 && v.p > 0 && v.q >= 0)) return { warn: 'Costs cannot be negative and the price must be positive.' };
      const cm = v.p - v.vc;
      const out = [{ l: 'Contribution margin per unit', v: cm, unit: '$' }];
      const res = { out: out };
      if (cm > 0) out.push({ l: 'Break-even volume', v: v.FC / cm, unit: 'units', hi: 1 }, { l: 'Break-even revenue', v: v.FC / cm * v.p, unit: '$' });
      else res.warn = 'The price does not cover the variable cost, so there is no break-even point.';
      out.push({ l: 'Profit at the volume of interest', v: cm * v.q - v.FC, unit: '$', hi: 1 });
      return res;
    },
    formula: '<div class="eq">Q<sub>BE</sub> = FC / (p − v), profit = (p − v)·Q − FC</div><p>Linear costs and revenue: the price and the variable cost per unit do not change with volume.</p>'
  });

  add({
    id: 'cm-learn', cat: CM,
    title: 'Learning curve',
    desc: 'Time for the nth unit and the total and average time for n units when each doubling of output cuts unit time by a fixed percentage.',
    keys: 'learning curve improvement productivity repetitive work unit time',
    inputs: [
      { k: 'T1', label: 'Time for the first unit', d: 100, unit: 'hr' },
      { k: 'r', label: 'Learning rate', d: 80, unit: '%' },
      { k: 'n', label: 'Unit number n', d: 8, unit: '' }
    ],
    compute: function (v) {
      const n = Math.round(v.n);
      if (!(v.T1 > 0 && v.r > 0 && v.r <= 100 && n >= 1 && n <= 100000)) return { warn: 'The learning rate must be between 0 and 100% and n between 1 and 100,000.' };
      const b = Math.log(v.r / 100) / Math.LN2;
      let tot = 0;
      for (let k = 1; k <= n; k++) tot += v.T1 * Math.pow(k, b);
      return { out: [
        { l: 'Exponent b', v: b, unit: '' },
        { l: 'Time for unit ' + n, v: v.T1 * Math.pow(n, b), unit: 'hr', hi: 1 },
        { l: 'Total time for ' + n + ' units', v: tot, unit: 'hr', hi: 1 },
        { l: 'Average time per unit', v: tot / n, unit: 'hr' }
      ] };
    },
    formula:
      '<div class="eq">T<sub>n</sub> = T₁·n<sup>b</sup>, b = log(learning rate) / log 2</div>' +
      '<p>Unit (Crawford) model: the time for a single unit falls to the learning rate each time the unit number doubles. The total is the exact sum of the unit times. The cumulative-average (Wright) model gives different totals.</p>'
  });

  // ===================== General =====================

  add({
    id: 'gn-stats', cat: GN,
    title: 'Statistics and linear regression',
    desc: 'Mean, median, standard deviation, and variance of a data set, or a least-squares line through x, y pairs.',
    keys: 'mean median standard deviation variance coefficient of variation regression least squares correlation r squared',
    inputs: [
      { k: 'data', label: 'Data: one list of values, or one "x, y" pair per line', text: true, rows: 7, d: '1, 2.1\n2, 3.9\n3, 6.2\n4, 7.8\n5, 10.1' },
      { k: 'x0', label: 'Predict y at x (pairs only)', d: 6, unit: '' }
    ],
    compute: function (v) {
      const rows = CE.parseTable(v.data);
      if (!rows.length || rows.some(function (r) { return r.some(function (x) { return !isFinite(x); }); })) return { warn: 'Enter numbers only, separated by commas, spaces, or new lines.' };
      const desc = function (a, name) {
        const n = a.length, s = a.slice().sort(function (p, q) { return p - q; });
        const mean = a.reduce(function (p, q) { return p + q; }, 0) / n;
        const ss = a.reduce(function (p, q) { return p + (q - mean) * (q - mean); }, 0);
        const med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
        const sd = n > 1 ? Math.sqrt(ss / (n - 1)) : NaN;
        const L = function (w) { return name ? name + w : w.charAt(0).toUpperCase() + w.slice(1); };
        const o = [
          { l: L('mean'), v: mean, unit: '', hi: 1 }, { l: L('median'), v: med, unit: '' },
          { l: L('minimum'), v: s[0], unit: '' }, { l: L('maximum'), v: s[n - 1], unit: '' }
        ];
        if (n > 1) o.push({ l: L('sample standard deviation'), v: sd, unit: '', hi: 1 }, { l: L('sample variance'), v: ss / (n - 1), unit: '' },
          { l: L('population standard deviation'), v: Math.sqrt(ss / n), unit: '' }, { l: L('standard error of the mean'), v: sd / Math.sqrt(n), unit: '' });
        if (n > 1 && mean !== 0) o.push({ l: L('coefficient of variation'), v: 100 * sd / Math.abs(mean), unit: '%' });
        return { o: o, mean: mean, ss: ss, sorted: s };
      };
      const pairs = rows.length > 1 && rows.every(function (r) { return r.length === 2; });
      if (!pairs) {
        const a = [].concat.apply([], rows);
        const d = desc(a, '');
        const res = { out: [{ l: 'Count n', v: a.length, unit: '' }].concat(d.o) };
        if (a.length > 1) res.diagram = { xs: d.sorted.map(function (x, i) { return i; }), series: [{ name: 'Values in sorted order', unit: '', ys: d.sorted }] };
        return res;
      }
      const pts = rows.slice().sort(function (p, q) { return p[0] - q[0]; });
      const xs = pts.map(function (r) { return r[0]; }), ys = pts.map(function (r) { return r[1]; }), n = xs.length;
      const dx = desc(xs, 'x '), dy = desc(ys, 'y ');
      const sxy = xs.reduce(function (p, x, i) { return p + (x - dx.mean) * (ys[i] - dy.mean); }, 0);
      let out = [{ l: 'Number of pairs n', v: n, unit: '' }];
      const res = { out: out };
      if (dx.ss > 0) {
        const m = sxy / dx.ss, b = dy.mean - m * dx.mean, r2 = dy.ss > 0 ? sxy * sxy / (dx.ss * dy.ss) : 1;
        const sse = ys.reduce(function (p, y, i) { return p + Math.pow(y - (m * xs[i] + b), 2); }, 0);
        out.push({ l: 'Slope', v: m, unit: '', hi: 1 }, { l: 'Intercept', v: b, unit: '', hi: 1 },
          { l: 'Correlation coefficient r', v: (m >= 0 ? 1 : -1) * Math.sqrt(r2), unit: '' }, { l: 'Coefficient of determination r²', v: r2, unit: '', hi: 1 });
        if (n > 2) out.push({ l: 'Standard error of the estimate', v: Math.sqrt(sse / (n - 2)), unit: '' });
        out.push({ l: 'Predicted y at x = ' + fmt(v.x0), v: m * v.x0 + b, unit: '' });
        if (xs[n - 1] > xs[0]) res.diagram = { xs: xs.map(function (x) { return x - xs[0]; }), series: [
          { name: 'Data y, plotted from the smallest to the largest x', unit: '', ys: ys },
          { name: 'Fitted line over the same x range', unit: '', ys: xs.map(function (x) { return m * x + b; }) }] };
      } else res.warn = 'All x values are the same, so no line can be fitted.';
      res.out = out.concat(dx.o, dy.o);
      return res;
    },
    formula:
      '<div class="eq">Mean x̄ = Σx/n. Sample variance s² = Σ(x − x̄)² / (n − 1). Population variance uses n</div>' +
      '<div class="eq">Slope m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)², intercept b = ȳ − m·x̄</div>' +
      '<div class="eq">r² = [Σ(x − x̄)(y − ȳ)]² / [Σ(x − x̄)²·Σ(y − ȳ)²], standard error = √[Σ(y − ŷ)² / (n − 2)]</div>' +
      '<p>If every line has exactly two numbers the data are treated as x, y pairs. Anything else is read as a single list.</p>'
  });

  add({
    id: 'gn-prob', cat: GN,
    title: 'Probability distributions',
    desc: 'Probabilities for the normal, binomial, Poisson, and exponential distributions, with the inverse normal.',
    keys: 'normal z score cumulative probability inverse binomial poisson exponential return period reliability',
    inputs: [
      { k: 'dist', label: 'Distribution', options: [['norm', 'Normal'], ['bin', 'Binomial'], ['pois', 'Poisson'], ['exp', 'Exponential']] },
      { k: 'mu', label: 'Mean μ', d: 100, unit: '', show: function (v) { return v.dist === 'norm'; } },
      { k: 'sd', label: 'Standard deviation σ', d: 15, unit: '', show: function (v) { return v.dist === 'norm'; } },
      { k: 'x', label: 'Value x', d: 120, unit: '', show: function (v) { return v.dist === 'norm'; } },
      { k: 'pc', label: 'Cumulative probability for the inverse', d: 0.95, unit: '', show: function (v) { return v.dist === 'norm'; } },
      { k: 'n', label: 'Number of trials n', d: 10, unit: '', show: function (v) { return v.dist === 'bin'; } },
      { k: 'p', label: 'Probability of success p', d: 0.3, unit: '', show: function (v) { return v.dist === 'bin'; } },
      { k: 'lam', label: 'Rate λ (mean count, or events per unit time)', d: 4, unit: '', show: function (v) { return v.dist === 'pois' || v.dist === 'exp'; } },
      { k: 'k', label: 'Number of events k', d: 3, unit: '', show: function (v) { return v.dist === 'bin' || v.dist === 'pois'; } },
      { k: 't', label: 'Time or distance x', d: 0.5, unit: '', show: function (v) { return v.dist === 'exp'; } }
    ],
    compute: function (v) {
      if (v.dist === 'norm') {
        if (!(v.sd > 0)) return { warn: 'The standard deviation must be greater than zero.' };
        if (!(v.pc > 0 && v.pc < 1)) return { warn: 'The cumulative probability must be between 0 and 1.' };
        const z = (v.x - v.mu) / v.sd, zi = phiInv(v.pc);
        return { out: [
          { l: 'z = (x − μ)/σ', v: z, unit: '' },
          { l: 'P(X ≤ x)', v: phi(z), unit: '', hi: 1 }, { l: 'P(X > x)', v: 1 - phi(z), unit: '', hi: 1 },
          { l: 'P(μ − |x − μ| ≤ X ≤ μ + |x − μ|)', v: 2 * phi(Math.abs(z)) - 1, unit: '' },
          { l: 'z for the cumulative probability', v: zi, unit: '' },
          { l: 'x for the cumulative probability', v: v.mu + zi * v.sd, unit: '', hi: 1 }
        ] };
      }
      const k = Math.round(v.k);
      if (v.dist === 'bin') {
        const n = Math.round(v.n);
        if (!(n >= 1 && n <= 5000 && v.p >= 0 && v.p <= 1 && k >= 0 && k <= n)) return { warn: 'Need 1 ≤ n ≤ 5000, 0 ≤ p ≤ 1, and 0 ≤ k ≤ n.' };
        const pmf = function (j) {
          if (v.p === 0) return j === 0 ? 1 : 0;
          if (v.p === 1) return j === n ? 1 : 0;
          let lg = j * Math.log(v.p) + (n - j) * Math.log(1 - v.p);
          for (let i = 1; i <= j; i++) lg += Math.log((n - j + i) / i);
          return Math.exp(lg);
        };
        let cum = 0; for (let j = 0; j <= k; j++) cum += pmf(j);
        return { out: [
          { l: 'P(X = k)', v: pmf(k), unit: '', hi: 1 }, { l: 'P(X ≤ k)', v: Math.min(1, cum), unit: '', hi: 1 }, { l: 'P(X ≥ k)', v: Math.max(0, 1 - cum + pmf(k)), unit: '' },
          { l: 'Mean np', v: n * v.p, unit: '' }, { l: 'Variance np(1 − p)', v: n * v.p * (1 - v.p), unit: '' }
        ] };
      }
      if (!(v.lam > 0)) return { warn: 'The rate λ must be greater than zero.' };
      if (v.dist === 'pois') {
        if (!(k >= 0 && k <= 5000)) return { warn: 'k must be between 0 and 5000.' };
        const pmf = function (j) { let lg = -v.lam + j * Math.log(v.lam); for (let i = 2; i <= j; i++) lg -= Math.log(i); return Math.exp(lg); };
        let cum = 0; for (let j = 0; j <= k; j++) cum += pmf(j);
        return { out: [
          { l: 'P(X = k)', v: pmf(k), unit: '', hi: 1 }, { l: 'P(X ≤ k)', v: Math.min(1, cum), unit: '', hi: 1 }, { l: 'P(X ≥ k)', v: Math.max(0, 1 - cum + pmf(k)), unit: '' },
          { l: 'Mean and variance λ', v: v.lam, unit: '' }
        ] };
      }
      if (!(v.t >= 0)) return { warn: 'x cannot be negative.' };
      return { out: [
        { l: 'P(X ≤ x)', v: 1 - Math.exp(-v.lam * v.t), unit: '', hi: 1 }, { l: 'P(X > x)', v: Math.exp(-v.lam * v.t), unit: '', hi: 1 },
        { l: 'Mean 1/λ', v: 1 / v.lam, unit: '' }, { l: 'Median ln 2 / λ', v: Math.LN2 / v.lam, unit: '' }
      ] };
    },
    formula:
      '<div class="eq">Normal: z = (x − μ)/σ, P(X ≤ x) = Φ(z)</div>' +
      '<div class="eq">Binomial: P(X = k) = C(n, k)·pᵏ(1 − p)ⁿ⁻ᵏ</div>' +
      '<div class="eq">Poisson: P(X = k) = e<sup>−λ</sup>λᵏ / k!</div>' +
      '<div class="eq">Exponential: P(X ≤ x) = 1 − e<sup>−λx</sup></div>' +
      '<p>Φ uses a polynomial approximation that is accurate to about seven decimal places, and the inverse is found by bisection. k is rounded to a whole number.</p>'
  });

  function cplx(re, im) { return fmt(re) + (im >= 0 ? ' + ' : ' − ') + fmt(Math.abs(im)) + 'i'; }
  add({
    id: 'gn-poly', cat: GN,
    title: 'Quadratic and cubic equation solver',
    desc: 'Real and complex roots of ax³ + bx² + cx + d = 0. Set a to zero for a quadratic.',
    keys: 'roots quadratic formula cubic polynomial complex discriminant',
    inputs: [
      { k: 'a', label: 'a (x³ coefficient)', d: 1, unit: '' },
      { k: 'b', label: 'b (x² coefficient)', d: -6, unit: '' },
      { k: 'c', label: 'c (x coefficient)', d: 11, unit: '' },
      { k: 'd', label: 'd (constant)', d: -6, unit: '' }
    ],
    compute: function (v) {
      const out = [];
      const real = function (list) { list.sort(function (p, q) { return p - q; }).forEach(function (x, i) { out.push({ l: 'Root ' + (out.length + 1), v: Math.abs(x) < 1e-12 ? 0 : x, unit: '', hi: 1 }); }); };
      if (v.a === 0) {
        if (v.b === 0) {
          if (v.c === 0) return { warn: 'All of a, b, and c are zero, so there is no equation to solve.' };
          return { out: [{ l: 'Root 1', v: -v.d / v.c, unit: '', hi: 1 }], note: 'Linear equation.' };
        }
        const disc = v.c * v.c - 4 * v.b * v.d;
        if (disc >= 0) {
          const q = -0.5 * (v.c + (v.c >= 0 ? 1 : -1) * Math.sqrt(disc));
          real(q !== 0 ? [q / v.b, v.d / q] : [0, 0]);
        } else {
          const re = -v.c / (2 * v.b), im = Math.sqrt(-disc) / (2 * Math.abs(v.b));
          out.push({ l: 'Root 1', t: cplx(re, im), hi: 1 }, { l: 'Root 2', t: cplx(re, -im), hi: 1 });
        }
        out.push({ l: 'Discriminant c² − 4bd', v: disc, unit: '' });
        return { out: out, note: 'Quadratic equation (a = 0).' };
      }
      const A = v.b / v.a, B = v.c / v.a, C = v.d / v.a;
      const Qv = (3 * B - A * A) / 9, R = (9 * A * B - 27 * C - 2 * A * A * A) / 54, D = Qv * Qv * Qv + R * R;
      if (D > 1e-14 * Math.max(1, R * R)) {
        const S = Math.cbrt(R + Math.sqrt(D)), T = Math.cbrt(R - Math.sqrt(D));
        out.push({ l: 'Root 1', v: S + T - A / 3, unit: '', hi: 1 });
        const re = -(S + T) / 2 - A / 3, im = Math.sqrt(3) / 2 * (S - T);
        out.push({ l: 'Root 2', t: cplx(re, Math.abs(im)), hi: 1 }, { l: 'Root 3', t: cplx(re, -Math.abs(im)), hi: 1 });
      } else if (Qv === 0 || D >= 0) {
        const S = Math.cbrt(R);
        real([2 * S - A / 3, -S - A / 3, -S - A / 3]);
      } else {
        const th = Math.acos(Math.max(-1, Math.min(1, R / Math.sqrt(-Qv * Qv * Qv)))), m = 2 * Math.sqrt(-Qv);
        real([0, 1, 2].map(function (k) { return m * Math.cos((th + 2 * Math.PI * k) / 3) - A / 3; }));
      }
      return { out: out };
    },
    formula:
      '<div class="eq">Quadratic: x = [−b ± √(b² − 4ac)] / (2a)</div>' +
      '<p>The cubic is solved with the standard closed-form method. With Q = (3c/a − b²/a²)/9 and R = (9bc/a² − 27d/a − 2b³/a³)/54, the sign of Q³ + R² decides the case: positive gives one real root and a complex pair, zero or negative gives three real roots.</p>'
  });

  add({
    id: 'gn-linsys', cat: GN,
    title: 'Linear systems, determinant, and inverse',
    desc: 'Solves a system of linear equations from an augmented matrix, or finds the determinant and inverse of a square matrix.',
    keys: 'simultaneous equations matrix gaussian elimination determinant inverse linear algebra',
    inputs: [
      { k: 'm', label: 'Matrix, one row per line. Use n rows of n + 1 numbers to solve Ax = b, or n rows of n numbers for the determinant and inverse', text: true, rows: 6,
        d: '2, 1, -1, 8\n-3, -1, 2, -11\n-2, 1, 2, -3' }
    ],
    compute: function (v) {
      const M = CE.parseTable(v.m), n = M.length;
      if (!n || M.some(function (r) { return r.some(function (x) { return !isFinite(x); }); })) return { warn: 'Enter numbers only, with one matrix row per line.' };
      if (n > 12) return { warn: 'The matrix is limited to 12 rows.' };
      const w = M[0].length;
      if (M.some(function (r) { return r.length !== w; }) || (w !== n && w !== n + 1)) return { warn: 'With ' + n + ' rows, every row needs ' + n + ' numbers (determinant and inverse) or ' + (n + 1) + ' numbers (solve Ax = b).' };
      // Gauss-Jordan on [A | b] or [A | I] with partial pivoting.
      const aug = M.map(function (r, i) {
        const row = r.slice(0, n);
        if (w === n + 1) row.push(r[n]); else for (let j = 0; j < n; j++) row.push(i === j ? 1 : 0);
        return row;
      });
      const cols = aug[0].length; let det = 1;
      const scale = Math.max.apply(null, M.map(function (r) { return Math.max.apply(null, r.slice(0, n).map(Math.abs)); })) || 1;
      for (let c = 0; c < n; c++) {
        let p = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(aug[r][c]) > Math.abs(aug[p][c])) p = r;
        if (Math.abs(aug[p][c]) < 1e-12 * scale) return { out: [{ l: 'Determinant', v: 0, unit: '' }], warn: 'The matrix is singular (determinant zero), so there is no unique solution or inverse.' };
        if (p !== c) { const tmp = aug[p]; aug[p] = aug[c]; aug[c] = tmp; det = -det; }
        det *= aug[c][c];
        const piv = aug[c][c];
        for (let j = c; j < cols; j++) aug[c][j] /= piv;
        for (let r = 0; r < n; r++) if (r !== c) { const f = aug[r][c]; if (f !== 0) for (let j = c; j < cols; j++) aug[r][j] -= f * aug[c][j]; }
      }
      const clean = function (x) { return Math.abs(x) < 1e-12 ? 0 : x; };
      if (w === n + 1) {
        const out = aug.map(function (r, i) { return { l: 'x' + (i + 1), v: clean(r[n]), unit: '', hi: 1 }; });
        out.push({ l: 'Determinant of the coefficient matrix', v: det, unit: '' });
        return { out: out };
      }
      return { out: [{ l: 'Determinant', v: det, unit: '', hi: 1 }],
        html: '<p class="note">Inverse matrix:</p>' + tbl(aug[0].slice(n).map(function (x, j) { return 'Column ' + (j + 1); }), aug.map(function (r) { return r.slice(n).map(function (x) { return fmt(clean(x)); }); }), 0) };
    },
    formula:
      '<p>Gauss-Jordan elimination with partial pivoting. The determinant is the product of the pivots, with a sign change for each row swap.</p>' +
      '<div class="eq">2×2: det = ad − bc, inverse = (1/det)·[[d, −b], [−c, a]]</div>' +
      '<p>For the system 2x + y − z = 8, enter the row as "2, 1, -1, 8". Results are shown to four significant figures.</p>'
  });

  add({
    id: 'gn-triangle', cat: GN,
    title: 'Triangle solver',
    desc: 'Finds the missing sides and angles of a triangle from SSS, SAS, ASA, or SSA, with area and perimeter.',
    keys: 'law of sines law of cosines oblique triangle trigonometry area heron',
    inputs: [
      { k: 'm', label: 'Known values', options: [['sss', 'Three sides (SSS)'], ['sas', 'Two sides and the included angle (SAS)'], ['asa', 'Two angles and the included side (ASA)'], ['ssa', 'Two sides and an opposite angle (SSA)']] },
      { k: 'a', label: 'Side a', d: 7, unit: '', show: function (v) { return v.m !== 'asa'; } },
      { k: 'b', label: 'Side b', d: 8, unit: '', show: function (v) { return v.m !== 'asa'; } },
      { k: 'c', label: 'Side c', d: 9, unit: '', show: function (v) { return v.m === 'sss' || v.m === 'asa'; } },
      { k: 'A', label: 'Angle A (opposite side a)', d: 40, unit: '°', show: function (v) { return v.m === 'asa' || v.m === 'ssa'; } },
      { k: 'B', label: 'Angle B (opposite side b)', d: 60, unit: '°', show: function (v) { return v.m === 'asa'; } },
      { k: 'C', label: 'Angle C (between sides a and b)', d: 60, unit: '°', show: function (v) { return v.m === 'sas'; } }
    ],
    compute: function (v) {
      const rd = Math.PI / 180, dg = 180 / Math.PI;
      const ac = function (x) { return Math.acos(Math.max(-1, Math.min(1, x))); };
      const pack = function (a, b, c, A, B, C, tag) {
        const t = tag || '';
        return [
          { l: 'Side a' + t, v: a, unit: '' }, { l: 'Side b' + t, v: b, unit: '' }, { l: 'Side c' + t, v: c, unit: '', hi: 1 },
          { l: 'Angle A' + t, v: A * dg, unit: '°' }, { l: 'Angle B' + t, v: B * dg, unit: '°' }, { l: 'Angle C' + t, v: C * dg, unit: '°' },
          { l: 'Area' + t, v: 0.5 * a * b * Math.sin(C), unit: '', hi: 1 }, { l: 'Perimeter' + t, v: a + b + c, unit: '' }
        ];
      };
      if (v.m === 'sss') {
        const a = v.a, b = v.b, c = v.c;
        if (!(a > 0 && b > 0 && c > 0)) return { warn: 'Sides must be greater than zero.' };
        if (a + b <= c || a + c <= b || b + c <= a) return { warn: 'These sides do not form a triangle (one side is longer than the other two together).' };
        const A = ac((b * b + c * c - a * a) / (2 * b * c)), B = ac((a * a + c * c - b * b) / (2 * a * c));
        return { out: pack(a, b, c, A, B, Math.PI - A - B) };
      }
      if (v.m === 'sas') {
        if (!(v.a > 0 && v.b > 0 && v.C > 0 && v.C < 180)) return { warn: 'Sides must be positive and the angle between 0° and 180°.' };
        const C = v.C * rd, c = Math.sqrt(v.a * v.a + v.b * v.b - 2 * v.a * v.b * Math.cos(C));
        const A = ac((v.b * v.b + c * c - v.a * v.a) / (2 * v.b * c));
        return { out: pack(v.a, v.b, c, A, Math.PI - A - C, C) };
      }
      if (v.m === 'asa') {
        if (!(v.c > 0 && v.A > 0 && v.B > 0 && v.A + v.B < 180)) return { warn: 'The side must be positive and the two angles must add to less than 180°.' };
        const A = v.A * rd, B = v.B * rd, C = Math.PI - A - B;
        return { out: pack(v.c * Math.sin(A) / Math.sin(C), v.c * Math.sin(B) / Math.sin(C), v.c, A, B, C) };
      }
      if (!(v.a > 0 && v.b > 0 && v.A > 0 && v.A < 180)) return { warn: 'Sides must be positive and the angle between 0° and 180°.' };
      const A = v.A * rd, sB = v.b * Math.sin(A) / v.a;
      if (sB > 1 + 1e-12) return { warn: 'No triangle exists: side a is too short to reach side c.' };
      const B1 = Math.asin(Math.min(1, sB)), sols = [B1];
      if (Math.PI - B1 + A < Math.PI - 1e-9 && Math.abs(Math.PI - 2 * B1) > 1e-9) sols.push(Math.PI - B1);
      const valid = sols.filter(function (B) { return A + B < Math.PI - 1e-9; });
      if (!valid.length) return { warn: 'No triangle exists with these values.' };
      let out = [];
      valid.forEach(function (B, i) {
        const C = Math.PI - A - B;
        out = out.concat(pack(v.a, v.b, v.a * Math.sin(C) / Math.sin(A), A, B, C, valid.length > 1 ? ' (solution ' + (i + 1) + ')' : ''));
      });
      return { out: out, note: valid.length > 1 ? 'This is the ambiguous case: two different triangles fit the data.' : undefined };
    },
    formula:
      '<div class="eq">Law of cosines: c² = a² + b² − 2ab·cos C</div>' +
      '<div class="eq">Law of sines: a / sin A = b / sin B = c / sin C</div>' +
      '<div class="eq">Area = ½ab·sin C = √[s(s − a)(s − b)(s − c)], s = (a + b + c)/2</div>' +
      '<p>Angle A is opposite side a, and so on. Sides can be in any one unit. SSA can give zero, one, or two triangles.</p>'
  });

  add({
    id: 'gn-shapes', cat: GN,
    title: 'Areas and volumes of common shapes',
    desc: 'Area, perimeter, volume, and surface area for circles, sectors, segments, ellipses, trapezoids, spheres, cylinders, cones, frustums, and pyramids.',
    keys: 'geometry mensuration circle sector segment ellipse trapezoid sphere cylinder cone frustum pyramid surface area',
    inputs: [
      { k: 's', label: 'Shape', options: [['circle', 'Circle'], ['sector', 'Circular sector'], ['segment', 'Circular segment'], ['ellipse', 'Ellipse'], ['trap', 'Trapezoid'],
        ['sphere', 'Sphere'], ['cyl', 'Cylinder'], ['cone', 'Cone'], ['frustum', 'Frustum of a cone'], ['pyr', 'Rectangular pyramid'], ['prism', 'Rectangular box']] },
      { k: 'r', label: 'Radius r (base radius for solids)', d: 2, unit: '', show: function (v) { return ['circle', 'sector', 'segment', 'sphere', 'cyl', 'cone', 'frustum'].indexOf(v.s) >= 0; } },
      { k: 'r2', label: 'Top radius r₂', d: 1, unit: '', show: function (v) { return v.s === 'frustum'; } },
      { k: 'ang', label: 'Central angle θ', d: 60, unit: '°', show: function (v) { return v.s === 'sector'; } },
      { k: 'a', label: 'a (semi-axis, or one parallel side, or length)', d: 4, unit: '', show: function (v) { return ['ellipse', 'trap', 'pyr', 'prism'].indexOf(v.s) >= 0; } },
      { k: 'b', label: 'b (semi-axis, or other parallel side, or width)', d: 3, unit: '', show: function (v) { return ['ellipse', 'trap', 'pyr', 'prism'].indexOf(v.s) >= 0; } },
      { k: 'h', label: 'Height h (segment height for a segment)', d: 3, unit: '', show: function (v) { return ['segment', 'trap', 'cyl', 'cone', 'frustum', 'pyr', 'prism'].indexOf(v.s) >= 0; } }
    ],
    compute: function (v) {
      const r = v.r, h = v.h, a = v.a, b = v.b, PI = Math.PI;
      const need = function () { for (let i = 0; i < arguments.length; i++) if (!(arguments[i] > 0)) return false; return true; };
      const bad = { warn: 'Dimensions must be greater than zero.' };
      const o = function (l, val, hi) { return { l: l, v: val, unit: '', hi: hi }; };
      switch (v.s) {
        case 'circle': if (!need(r)) return bad; return { out: [o('Area', PI * r * r, 1), o('Circumference', 2 * PI * r)] };
        case 'sector': { if (!need(r, v.ang) || v.ang > 360) return { warn: 'The radius must be positive and the angle between 0° and 360°.' }; const t = v.ang * PI / 180; return { out: [o('Area', 0.5 * r * r * t, 1), o('Arc length', r * t), o('Chord', 2 * r * Math.sin(t / 2))] }; }
        case 'segment': { if (!need(r, h) || h > 2 * r) return { warn: 'The segment height must be between 0 and the diameter.' }; const t = 2 * Math.acos((r - h) / r); return { out: [o('Area', 0.5 * r * r * (t - Math.sin(t)), 1), o('Central angle in degrees', t * 180 / PI), o('Chord', 2 * Math.sqrt(2 * r * h - h * h)), o('Arc length', r * t)] }; }
        case 'ellipse': { if (!need(a, b)) return bad; const hh = Math.pow((a - b) / (a + b), 2); return { out: [o('Area', PI * a * b, 1), o('Perimeter (Ramanujan approximation)', PI * (a + b) * (1 + 3 * hh / (10 + Math.sqrt(4 - 3 * hh))))] }; }
        case 'trap': if (!need(a, b, h)) return bad; return { out: [o('Area', 0.5 * (a + b) * h, 1), o('Centroid height above side a', h * (a + 2 * b) / (3 * (a + b)))] };
        case 'sphere': if (!need(r)) return bad; return { out: [o('Volume', 4 / 3 * PI * r * r * r, 1), o('Surface area', 4 * PI * r * r)] };
        case 'cyl': if (!need(r, h)) return bad; return { out: [o('Volume', PI * r * r * h, 1), o('Lateral surface area', 2 * PI * r * h), o('Total surface area', 2 * PI * r * (r + h))] };
        case 'cone': { if (!need(r, h)) return bad; const sl = Math.hypot(r, h); return { out: [o('Volume', PI * r * r * h / 3, 1), o('Slant height', sl), o('Lateral surface area', PI * r * sl), o('Total surface area', PI * r * (r + sl))] }; }
        case 'frustum': { if (!need(r, h) || !(v.r2 >= 0)) return bad; const sl = Math.hypot(r - v.r2, h); return { out: [o('Volume', PI * h / 3 * (r * r + r * v.r2 + v.r2 * v.r2), 1), o('Slant height', sl), o('Lateral surface area', PI * (r + v.r2) * sl)] }; }
        case 'pyr': if (!need(a, b, h)) return bad; return { out: [o('Volume', a * b * h / 3, 1), o('Base area', a * b)] };
        default: if (!need(a, b, h)) return bad; return { out: [o('Volume', a * b * h, 1), o('Surface area', 2 * (a * b + a * h + b * h)), o('Space diagonal', Math.sqrt(a * a + b * b + h * h))] };
      }
    },
    formula:
      tbl(['Shape', 'Formulas'], [
        ['Circle', 'A = πr², C = 2πr'], ['Sector (θ in radians)', 'A = ½r²θ, arc = rθ'], ['Segment of height h', 'A = ½r²(θ − sin θ), θ = 2·cos⁻¹[(r − h)/r]'],
        ['Ellipse', 'A = πab'], ['Trapezoid', 'A = ½(a + b)h'], ['Sphere', 'V = (4/3)πr³, S = 4πr²'], ['Cylinder', 'V = πr²h, lateral S = 2πrh'],
        ['Cone', 'V = πr²h/3, lateral S = πr√(r² + h²)'], ['Frustum of a cone', 'V = (πh/3)(r² + r·r₂ + r₂²)'], ['Pyramid', 'V = (base area)·h/3'], ['Rectangular box', 'V = abh']], 9) +
      '<p>Use one length unit throughout. Areas come out in that unit squared and volumes in that unit cubed. The ellipse perimeter has no exact closed form, so an approximation is used.</p>'
  });

  add({
    id: 'gn-dyn', cat: GN,
    title: 'Dynamics: motion, energy, momentum, and vibration',
    desc: 'Constant-acceleration motion, projectile motion, work and energy, impulse and momentum, and the natural frequency of a spring-mass system.',
    keys: 'kinematics projectile range work energy kinetic potential impulse momentum natural frequency period spring mass vibration',
    inputs: [
      { k: 'm', label: 'Problem', options: [['kin', 'Constant acceleration'], ['proj', 'Projectile'], ['work', 'Work and energy'], ['imp', 'Impulse and momentum'], ['spr', 'Spring-mass system']] },
      { k: 'v0', label: 'Initial speed v₀', u: 'V', d: [20, 60], show: function (v) { return v.m !== 'spr'; } },
      { k: 'a', label: 'Acceleration a', u: 'acc', d: [2, 6], show: function (v) { return v.m === 'kin'; } },
      { k: 't', label: 'Time t', d: 4, unit: 's', show: function (v) { return v.m === 'kin' || v.m === 'imp'; } },
      { k: 'ang', label: 'Launch angle above horizontal', d: 35, unit: '°', show: function (v) { return v.m === 'proj'; } },
      { k: 'h0', label: 'Launch height above the landing level', u: 'L', d: [10, 30], show: function (v) { return v.m === 'proj'; } },
      { k: 'ms', label: 'Mass', u: 'mass', d: [10, 20], show: function (v) { return v.m === 'work' || v.m === 'imp' || v.m === 'spr'; } },
      { k: 'F', label: 'Force along the direction of motion', u: 'N', d: [100, 20], show: function (v) { return v.m === 'work' || v.m === 'imp'; } },
      { k: 'd', label: 'Distance moved', u: 'L', d: [8, 25], show: function (v) { return v.m === 'work'; } },
      { k: 'dh', label: 'Gain in height', u: 'L', d: [2, 6], show: function (v) { return v.m === 'work'; } },
      { k: 'k', label: function (s) { return 'Spring stiffness (' + (s === 'us' ? 'lb/in' : 'N/m') + ')'; }, d: [2000, 12], unit: '', cv: 0.005710147, show: function (v) { return v.m === 'spr'; } }
    ],
    compute: function (v, sys) {
      const G = CE.g(sys), Gw = us(sys) ? 9.80665 : G; // a pound-mass weighs one pound at standard gravity
      const eu = us(sys) ? 'ft·lb' : 'J', en = function (x) { return us(sys) ? x / 1.3558179 : x; };
      if (v.m === 'kin') {
        if (!(v.t >= 0)) return { warn: 'Time cannot be negative.' };
        const vf = v.v0 + v.a * v.t, s = v.v0 * v.t + 0.5 * v.a * v.t * v.t;
        return { out: [{ l: 'Final speed v = v₀ + at', v: vf, u: 'V', hi: 1 }, { l: 'Displacement s = v₀t + ½at²', v: s, u: 'L', hi: 1 }, { l: 'Average speed', v: v.t > 0 ? s / v.t : v.v0, u: 'V' }] };
      }
      if (v.m === 'proj') {
        if (!(v.v0 > 0 && v.ang >= -90 && v.ang <= 90 && v.h0 >= 0)) return { warn: 'Speed must be positive, the angle between −90° and 90°, and the launch height zero or more.' };
        const th = v.ang * Math.PI / 180, vx = v.v0 * Math.cos(th), vy = v.v0 * Math.sin(th);
        const tf = (vy + Math.sqrt(vy * vy + 2 * G * v.h0)) / G;
        return { out: [
          { l: 'Time of flight', v: tf, unit: 's', hi: 1 }, { l: 'Horizontal range', v: vx * tf, u: 'L', hi: 1 },
          { l: 'Maximum height above the landing level', v: v.h0 + (vy > 0 ? vy * vy / (2 * G) : 0), u: 'L' },
          { l: 'Time to the highest point', v: Math.max(0, vy / G), unit: 's' },
          { l: 'Impact speed', v: Math.sqrt(v.v0 * v.v0 + 2 * G * v.h0), u: 'V' },
          { l: 'Impact angle below horizontal', v: Math.atan2(Math.sqrt(vy * vy + 2 * G * v.h0), vx) * 180 / Math.PI, unit: '°' }
        ] };
      }
      if (!(v.ms > 0)) return { warn: 'Mass must be greater than zero.' };
      if (v.m === 'work') {
        const ke1 = 0.5 * v.ms * v.v0 * v.v0, W = v.F * v.d, pe = v.ms * Gw * v.dh, ke2 = ke1 + W - pe;
        const res = { out: [
          { l: 'Initial kinetic energy', v: en(ke1), unit: eu }, { l: 'Work done by the force', v: en(W), unit: eu },
          { l: 'Gain in potential energy', v: en(pe), unit: eu }, { l: 'Final kinetic energy', v: en(ke2), unit: eu, hi: 1 }
        ] };
        if (ke2 >= 0) res.out.push({ l: 'Final speed', v: Math.sqrt(2 * ke2 / v.ms), u: 'V', hi: 1 });
        else res.warn = 'The body does not have enough energy to get there: the final kinetic energy would be negative.';
        return res;
      }
      if (v.m === 'imp') {
        if (!(v.t >= 0)) return { warn: 'Time cannot be negative.' };
        const J = v.F * v.t;
        return { out: [
          { l: 'Impulse F·t', v: us(sys) ? J / 4.4482216 : J, unit: us(sys) ? 'lb·s' : 'N·s' },
          { l: 'Initial momentum', v: us(sys) ? v.ms * v.v0 / 4.4482216 : v.ms * v.v0, unit: us(sys) ? 'lb·s' : 'kg·m/s' },
          { l: 'Final speed', v: v.v0 + J / v.ms, u: 'V', hi: 1 }
        ] };
      }
      const k = us(sys) ? v.k * 175.126835 : v.k;
      if (!(k > 0)) return { warn: 'Stiffness must be greater than zero.' };
      const wn = Math.sqrt(k / v.ms);
      return { out: [
        { l: 'Natural circular frequency ω<sub>n</sub>', v: wn, unit: 'rad/s' }, { l: 'Natural frequency f<sub>n</sub>', v: wn / (2 * Math.PI), unit: 'Hz', hi: 1 },
        { l: 'Period T', v: 2 * Math.PI / wn, unit: 's', hi: 1 }, { l: 'Static deflection under the weight', v: v.ms * Gw / k * 1000, u: 'mm' }
      ] };
    },
    formula:
      '<div class="eq">Constant acceleration: v = v₀ + at, s = v₀t + ½at², v² = v₀² + 2as</div>' +
      '<div class="eq">Projectile: x = v₀cos θ·t, y = h₀ + v₀sin θ·t − ½gt²</div>' +
      '<div class="eq">Work-energy: ½mv₁² + F·d − mg·Δh = ½mv₂²</div>' +
      '<div class="eq">Impulse-momentum: mv₁ + F·t = mv₂</div>' +
      '<div class="eq">Spring-mass: ω<sub>n</sub> = √(k/m), f<sub>n</sub> = ω<sub>n</sub>/2π, T = 1/f<sub>n</sub>, δ<sub>st</sub> = mg/k</div>' +
      '<p>Particle motion with no air resistance or friction. In US units the mass is entered in pounds-mass, which is numerically equal to the weight in pounds, and converted to slugs by dividing by 32.174. The force is constant and acts along the path.</p>'
  });

  add({
    id: 'gn-integrate', cat: GN,
    title: 'Numerical integration of tabulated data',
    desc: "Area under a set of x, y points by the trapezoidal rule and, where the spacing allows, Simpson's rule.",
    keys: "trapezoid trapezoidal rule simpson's rule area under curve numerical integration average value",
    inputs: [
      { k: 'data', label: 'Points, one "x, y" pair per line, in order of increasing x', text: true, rows: 7, d: '0, 0\n1, 1\n2, 4\n3, 9\n4, 16' }
    ],
    compute: function (v) {
      const p = CE.parseTable(v.data), n = p.length - 1;
      if (n < 1 || p.some(function (r) { return r.length !== 2 || !isFinite(r[0]) || !isFinite(r[1]); })) return { warn: 'Enter at least two lines, each with an x and a y value.' };
      for (let i = 1; i <= n; i++) if (!(p[i][0] > p[i - 1][0])) return { warn: 'The x values must increase from one line to the next.' };
      let trap = 0;
      for (let i = 1; i <= n; i++) trap += (p[i][0] - p[i - 1][0]) * (p[i][1] + p[i - 1][1]) / 2;
      const hh = (p[n][0] - p[0][0]) / n;
      const equal = p.every(function (r, i) { return i === 0 || Math.abs(r[0] - p[i - 1][0] - hh) < 1e-9 * Math.max(1, Math.abs(hh)); });
      const out = [{ l: 'Trapezoidal rule', v: trap, unit: '', hi: 1 }];
      const res = { out: out };
      if (equal && n >= 2 && n % 2 === 0) {
        let s = p[0][1] + p[n][1];
        for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * p[i][1];
        out.push({ l: "Simpson's 1/3 rule", v: s * hh / 3, unit: '', hi: 1 });
      } else if (equal && n === 3) {
        out.push({ l: "Simpson's 3/8 rule", v: 3 * hh / 8 * (p[0][1] + 3 * p[1][1] + 3 * p[2][1] + p[3][1]), unit: '', hi: 1 });
      } else res.note = "Simpson's 1/3 rule needs equally spaced points and an even number of intervals, so only the trapezoidal result is shown.";
      out.push({ l: 'Number of intervals', v: n, unit: '' }, { l: 'Average value of y (trapezoidal)', v: trap / (p[n][0] - p[0][0]), unit: '' });
      res.diagram = { xs: p.map(function (r) { return r[0] - p[0][0]; }), series: [{ name: 'y over the range of x', unit: '', ys: p.map(function (r) { return r[1]; }) }] };
      return res;
    },
    formula:
      '<div class="eq">Trapezoidal: I = Σ (x<sub>i</sub> − x<sub>i−1</sub>)(y<sub>i</sub> + y<sub>i−1</sub>)/2</div>' +
      "<div class=\"eq\">Simpson's 1/3: I = (h/3)[y₀ + 4(y₁ + y₃ + …) + 2(y₂ + y₄ + …) + y<sub>n</sub>]</div>" +
      "<p>The trapezoidal rule works with any spacing. Simpson's rule fits parabolas through the points and is exact for cubics. It is useful for cross-section areas, earthwork, and hydrograph volumes.</p>"
  });

  add({
    id: 'gn-mathref', cat: 'Reference',
    title: 'Math formulas',
    desc: 'Trigonometric identities, derivatives, integrals, series, and geometry formulas for quick lookup.',
    keys: 'trig identities derivative integral table calculus algebra logarithm geometry series',
    html: function () {
      const t2 = function (rows) { return tbl(['', ''], rows, 9); };
      return '<h2>Algebra and logarithms</h2>' + t2([
        ['Quadratic formula', 'x = [−b ± √(b² − 4ac)] / (2a)'],
        ['Logarithms', 'log(xy) = log x + log y, log(x/y) = log x − log y, log(xⁿ) = n·log x'],
        ['Change of base', 'log<sub>b</sub> x = ln x / ln b, ln x = 2.3026·log₁₀ x'],
        ['Exponents', 'aᵐaⁿ = aᵐ⁺ⁿ, (aᵐ)ⁿ = aᵐⁿ, a⁻ⁿ = 1/aⁿ'],
        ['Binomial square and cube', '(a ± b)² = a² ± 2ab + b², (a ± b)³ = a³ ± 3a²b + 3ab² ± b³'],
        ['Arithmetic series', 'S = n(a₁ + a<sub>n</sub>)/2'],
        ['Geometric series', 'S = a₁(1 − rⁿ)/(1 − r), and a₁/(1 − r) as n → ∞ when |r| &lt; 1']]) +
        '<h2>Trigonometry</h2>' + t2([
        ['Definitions', 'sin θ = opp/hyp, cos θ = adj/hyp, tan θ = opp/adj'],
        ['Pythagorean', 'sin²θ + cos²θ = 1, 1 + tan²θ = sec²θ, 1 + cot²θ = csc²θ'],
        ['Sum and difference', 'sin(A ± B) = sin A cos B ± cos A sin B'],
        ['', 'cos(A ± B) = cos A cos B ∓ sin A sin B'],
        ['', 'tan(A ± B) = (tan A ± tan B) / (1 ∓ tan A tan B)'],
        ['Double angle', 'sin 2θ = 2 sin θ cos θ, cos 2θ = cos²θ − sin²θ = 1 − 2sin²θ = 2cos²θ − 1'],
        ['Half angle (power reduction)', 'sin²θ = (1 − cos 2θ)/2, cos²θ = (1 + cos 2θ)/2'],
        ['Law of sines', 'a/sin A = b/sin B = c/sin C'],
        ['Law of cosines', 'c² = a² + b² − 2ab cos C'],
        ['Radians', 'π rad = 180°, arc length s = rθ'],
        ['Small angles (radians)', 'sin θ ≈ θ, tan θ ≈ θ, cos θ ≈ 1 − θ²/2']]) +
        '<h2>Derivatives</h2>' + t2([
        ['Power', 'd(xⁿ)/dx = n·xⁿ⁻¹'], ['Product', 'd(uv)/dx = u·dv/dx + v·du/dx'], ['Quotient', 'd(u/v)/dx = (v·du/dx − u·dv/dx)/v²'],
        ['Chain rule', 'dy/dx = (dy/du)(du/dx)'], ['Exponential and log', 'd(eˣ)/dx = eˣ, d(aˣ)/dx = aˣ ln a, d(ln x)/dx = 1/x'],
        ['Trigonometric', 'd(sin x)/dx = cos x, d(cos x)/dx = −sin x, d(tan x)/dx = sec²x'],
        ['Inverse trigonometric', 'd(sin⁻¹x)/dx = 1/√(1 − x²), d(tan⁻¹x)/dx = 1/(1 + x²)']]) +
        '<h2>Integrals (add a constant C)</h2>' + t2([
        ['Power', '∫xⁿ dx = xⁿ⁺¹/(n + 1), n ≠ −1'], ['Reciprocal', '∫(1/x) dx = ln|x|'],
        ['Exponential', '∫e<sup>ax</sup> dx = e<sup>ax</sup>/a'], ['Logarithm', '∫ln x dx = x ln x − x'],
        ['Trigonometric', '∫sin x dx = −cos x, ∫cos x dx = sin x, ∫tan x dx = −ln|cos x|'],
        ['Squares of sine and cosine', '∫sin²x dx = x/2 − (sin 2x)/4, ∫cos²x dx = x/2 + (sin 2x)/4'],
        ['Inverse forms', '∫dx/(a² + x²) = (1/a)·tan⁻¹(x/a), ∫dx/√(a² − x²) = sin⁻¹(x/a)'],
        ['By parts', '∫u dv = uv − ∫v du']]) +
        '<h2>Geometry and centroids</h2>' + t2([
        ['Triangle', 'A = ½bh, centroid h/3 above the base, I about the centroid = bh³/36'],
        ['Rectangle', 'A = bh, I about the centroid = bh³/12'],
        ['Circle', 'A = πr², I about a diameter = πr⁴/4, polar J = πr⁴/2'],
        ['Semicircle', 'A = πr²/2, centroid 4r/(3π) from the diameter'],
        ['Parabolic spandrel (y = kx²)', 'A = bh/3, centroid 3b/4 from the vertex'],
        ['Parallel axis theorem', 'I = I<sub>c</sub> + A·d²'],
        ['Distance and slope', 'd = √[(x₂ − x₁)² + (y₂ − y₁)²], m = (y₂ − y₁)/(x₂ − x₁)'],
        ['Sphere, cylinder, cone', 'V = (4/3)πr³, V = πr²h, V = πr²h/3']]) +
        '<h2>Series</h2>' + t2([
        ['Taylor series', 'f(x) = f(a) + f′(a)(x − a) + f″(a)(x − a)²/2! + …'],
        ['eˣ', '1 + x + x²/2! + x³/3! + …'], ['sin x', 'x − x³/3! + x⁵/5! − …'], ['cos x', '1 − x²/2! + x⁴/4! − …'],
        ['ln(1 + x)', 'x − x²/2 + x³/3 − …, for −1 &lt; x ≤ 1'], ['(1 + x)ⁿ', '1 + nx + n(n − 1)x²/2! + …, for |x| &lt; 1']]);
    }
  });
})();
