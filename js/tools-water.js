// Water resources: open channels, pipes, hydrostatics, hydrology.
(function () {
  'use strict';
  const add = CE.add, g = CE.g, gw = CE.gw;
  const C = 'Water resources';

  // Root of f on [lo, hi] by bisection. Returns NaN when the root is not bracketed.
  function bisect(f, lo, hi) {
    let flo = f(lo);
    const fhi = f(hi);
    if (!(flo * fhi <= 0)) return NaN;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2, fm = f(mid);
      if (flo * fm <= 0) hi = mid; else { lo = mid; flo = fm; }
    }
    return (lo + hi) / 2;
  }

  function regime(Fr) { return Fr > 1.02 ? 'Supercritical' : (Fr < 0.98 ? 'Subcritical' : 'Near critical'); }

  add({
    id: 'manning', cat: C,
    title: "Manning's equation: open channel",
    desc: 'Discharge from depth, or normal depth from discharge, for rectangular, trapezoidal, and triangular channels. Also gives critical depth and Froude number.',
    keys: 'uniform flow normal depth critical depth froude trapezoid rectangular triangular hydraulics',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['Q', 'Discharge from depth'], ['y', 'Normal depth from discharge']] },
      { k: 'b', label: 'Bottom width b (0 for triangular)', u: 'L', d: [3, 10] },
      { k: 'z', label: 'Side slope z (H:1V, 0 for rectangular)', d: 2, unit: 'H:1V' },
      { k: 'y', label: 'Flow depth y', u: 'L', d: [1.2, 4], show: function (v) { return v.mode === 'Q'; } },
      { k: 'Q', label: 'Discharge Q', u: 'Q', d: [15, 500], show: function (v) { return v.mode === 'y'; } },
      { k: 'n', label: "Manning's n", d: 0.025, unit: '' },
      { k: 'S', label: 'Bed slope S', d: 0.001, unit: 'm/m or ft/ft' }
    ],
    compute: function (v, sys) {
      const b = v.b, z = v.z, n = v.n, S = v.S, G = g(sys);
      if (b < 0 || z < 0 || (b === 0 && z === 0)) return { warn: 'Give a bottom width, a side slope, or both.' };
      if (!(n > 0 && S > 0)) return { warn: "Manning's n and the slope must be greater than zero." };
      const A = function (y) { return (b + z * y) * y; };
      const P = function (y) { return b + 2 * y * Math.sqrt(1 + z * z); };
      const T = function (y) { return b + 2 * z * y; };
      const Qf = function (y) { return A(y) * Math.pow(A(y) / P(y), 2 / 3) * Math.sqrt(S) / n; };
      let y, Q;
      if (v.mode === 'Q') {
        y = v.y; if (!(y > 0)) return { warn: 'Depth must be greater than zero.' };
        Q = Qf(y);
      } else {
        Q = v.Q; if (!(Q > 0)) return { warn: 'Discharge must be greater than zero.' };
        y = bisect(function (d) { return Qf(d) - Q; }, 1e-6, 1000);
        if (!isFinite(y)) return { warn: 'No normal depth found for these inputs.' };
      }
      const yc = bisect(function (d) { return Q * Q * T(d) / (G * Math.pow(A(d), 3)) - 1; }, 1e-6, 1000);
      const Vel = Q / A(y), Fr = Vel / Math.sqrt(G * A(y) / T(y));
      return { out: [
        v.mode === 'Q' ? { l: 'Discharge Q', v: Q, u: 'Q', hi: 1 } : { l: 'Normal depth y<sub>n</sub>', v: y, u: 'L', hi: 1 },
        { l: 'Velocity V', v: Vel, u: 'V' },
        { l: 'Flow area A', v: A(y), u: 'A' },
        { l: 'Wetted perimeter P', v: P(y), u: 'L' },
        { l: 'Hydraulic radius R', v: A(y) / P(y), u: 'L' },
        { l: 'Top width T', v: T(y), u: 'L' },
        { l: 'Froude number', v: Fr, unit: '' },
        { l: 'Flow regime', t: regime(Fr) },
        { l: 'Critical depth y<sub>c</sub>', v: yc, u: 'L' },
        { l: 'Specific energy E = y + V²/2g', v: y + Vel * Vel / (2 * G), u: 'L' }
      ] };
    },
    formula:
      '<div class="eq">Q = (k/n)·A·R<sup>2/3</sup>·S<sup>1/2</sup>, with k = 1 (SI) or 1.486 (US)</div>' +
      '<div class="eq">A = (b + zy)y, P = b + 2y√(1 + z²), R = A/P, T = b + 2zy</div>' +
      '<div class="eq">Fr = V / √(gA/T), critical depth where Q²T / (gA³) = 1</div>' +
      '<p>Uniform flow in a prismatic channel. Normal and critical depth are found by bisection. See the Manning n table under Reference for typical values.</p>'
  });

  add({
    id: 'pipe-manning', cat: C,
    title: "Manning's equation: circular pipe",
    desc: 'Gravity flow in a partly full circular pipe: discharge, velocity, and the ratio to full-pipe flow.',
    keys: 'sewer storm drain culvert partial flow gravity',
    inputs: [
      { k: 'D', label: 'Pipe diameter D', u: 'mm', d: [600, 24] },
      { k: 'y', label: 'Flow depth y', u: 'mm', d: [400, 16] },
      { k: 'n', label: "Manning's n", d: 0.013, unit: '' },
      { k: 'S', label: 'Pipe slope S', d: 0.005, unit: 'm/m or ft/ft' }
    ],
    compute: function (v) {
      const D = v.D / 1000, y = v.y / 1000;
      if (!(D > 0 && v.n > 0 && v.S > 0)) return { warn: 'Diameter, n, and slope must be greater than zero.' };
      if (!(y > 0 && y <= D)) return { warn: 'Depth must be between 0 and the pipe diameter.' };
      const th = 2 * Math.acos(1 - 2 * y / D);
      const A = D * D / 8 * (th - Math.sin(th)), P = D * th / 2, R = A / P;
      const Q = A * Math.pow(R, 2 / 3) * Math.sqrt(v.S) / v.n;
      const Af = Math.PI * D * D / 4, Qf = Af * Math.pow(D / 4, 2 / 3) * Math.sqrt(v.S) / v.n;
      return { out: [
        { l: 'Discharge Q', v: Q, u: 'Q', hi: 1 },
        { l: 'Velocity V', v: Q / A, u: 'V', hi: 1 },
        { l: 'Flow area A', v: A, u: 'A' },
        { l: 'Hydraulic radius R', v: R, u: 'L' },
        { l: 'Depth ratio y/D', v: y / D, unit: '' },
        { l: 'Full-pipe discharge Q<sub>full</sub>', v: Qf, u: 'Q' },
        { l: 'Full-pipe velocity V<sub>full</sub>', v: Qf / Af, u: 'V' },
        { l: 'Q / Q<sub>full</sub>', v: Q / Qf, unit: '' }
      ], note: 'Maximum discharge occurs near y/D = 0.94, so a pipe just short of full carries slightly more than a full pipe.' };
    },
    formula:
      '<div class="eq">θ = 2·cos⁻¹(1 − 2y/D), A = (D²/8)(θ − sin θ), P = Dθ/2</div>' +
      '<div class="eq">Q = (k/n)·A·R<sup>2/3</sup>·S<sup>1/2</sup>, with k = 1 (SI) or 1.486 (US)</div>' +
      '<p>Constant n with depth.</p>'
  });

  add({
    id: 'darcy', cat: C,
    title: 'Pipe friction: Darcy-Weisbach',
    desc: 'Head loss from flow, or flow from head loss, with the friction factor from the Colebrook equation. Includes minor losses.',
    keys: 'colebrook moody friction factor reynolds number head loss minor loss pressure drop pipe flow',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['h', 'Head loss from flow'], ['Q', 'Flow from friction head loss']] },
      { k: 'Q', label: 'Flow rate Q', u: 'Q', d: [0.05, 2], show: function (v) { return v.mode === 'h'; } },
      { k: 'hf', label: 'Friction head loss h<sub>f</sub>', u: 'L', d: [5, 15], show: function (v) { return v.mode === 'Q'; } },
      { k: 'D', label: 'Inside diameter D', u: 'mm', d: [200, 8] },
      { k: 'L', label: 'Pipe length L', u: 'L', d: [300, 1000] },
      { k: 'e', label: 'Roughness ε', u: 'eps', d: [0.045, 0.00015] },
      { k: 'nu', label: 'Kinematic viscosity ν', u: 'nu', d: [1.003, 1.217] },
      { k: 'K', label: 'Sum of minor loss coefficients ΣK', d: 0, unit: '', show: function (v) { return v.mode === 'h'; } }
    ],
    compute: function (v, sys) {
      const G = g(sys), D = v.D / 1000, eD = v.e / 1000 / D, nu = v.nu * 1e-6, L = v.L;
      if (!(D > 0 && L > 0 && nu > 0 && v.e >= 0)) return { warn: 'Diameter, length, and viscosity must be greater than zero.' };
      const A = Math.PI * D * D / 4;
      const fOf = function (Re) {
        if (Re < 2000) return 64 / Re;
        let f = 0.25 / Math.pow(Math.log10(eD / 3.7 + 5.74 / Math.pow(Re, 0.9)), 2);
        for (let i = 0; i < 50; i++) f = 1 / Math.pow(-2 * Math.log10(eD / 3.7 + 2.51 / (Re * Math.sqrt(f))), 2);
        return f;
      };
      let Vel, Re, f, hf, hm = 0, out;
      if (v.mode === 'h') {
        if (!(v.Q > 0)) return { warn: 'Flow rate must be greater than zero.' };
        Vel = v.Q / A; Re = Vel * D / nu; f = fOf(Re);
        hf = f * L / D * Vel * Vel / (2 * G); hm = v.K * Vel * Vel / (2 * G);
        out = [{ l: 'Friction head loss h<sub>f</sub>', v: hf, u: 'L', hi: 1 }, { l: 'Minor head loss h<sub>m</sub>', v: hm, u: 'L' },
          { l: 'Total head loss', v: hf + hm, u: 'L', hi: 1 }, { l: 'Pressure drop γ·h', v: gw(sys) * (hf + hm), u: 'pres' }];
      } else {
        hf = v.hf; if (!(hf > 0)) return { warn: 'Head loss must be greater than zero.' };
        const s = Math.sqrt(2 * G * D * hf / L);
        Vel = -2 * s * Math.log10(eD / 3.7 + 2.51 * nu / (D * s));
        Re = Vel * D / nu;
        if (Re < 2000) { Vel = G * D * D * hf / (32 * nu * L); Re = Vel * D / nu; }
        f = hf * D * 2 * G / (L * Vel * Vel);
        out = [{ l: 'Flow rate Q', v: Vel * A, u: 'Q', hi: 1 }];
      }
      out.push({ l: 'Velocity V', v: Vel, u: 'V' }, { l: 'Reynolds number', v: Re, unit: '' }, { l: 'Friction factor f', v: f, unit: '' },
        { l: 'Relative roughness ε/D', v: eD, unit: '' }, { l: 'Friction slope h<sub>f</sub>/L', v: hf / L, unit: '' },
        { l: 'Flow type', t: Re < 2000 ? 'Laminar' : (Re < 4000 ? 'Transitional' : 'Turbulent') });
      const res = { out: out };
      if (Re >= 2000 && Re < 4000) res.warn = 'Reynolds number is in the transitional range (2,000 to 4,000). The friction factor is uncertain here.';
      return res;
    },
    formula:
      '<div class="eq">h<sub>f</sub> = f·(L/D)·V²/(2g), h<sub>m</sub> = ΣK·V²/(2g), Re = VD/ν</div>' +
      '<div class="eq">Colebrook: 1/√f = −2·log₁₀[ (ε/D)/3.7 + 2.51/(Re·√f) ]</div>' +
      '<div class="eq">Laminar (Re &lt; 2,000): f = 64/Re</div>' +
      '<p>The Colebrook equation is solved by iteration from a Swamee-Jain first guess. Solving for flow uses the explicit form V = −2√(2gDh<sub>f</sub>/L)·log₁₀[(ε/D)/3.7 + 2.51ν/(D√(2gDh<sub>f</sub>/L))]. Default viscosity is water at 20°C (SI) or 60°F (US). See the Reference tables for roughness and viscosity.</p>'
  });

  add({
    id: 'hazen', cat: C,
    title: 'Pipe friction: Hazen-Williams',
    desc: 'Head loss for water in pressurized pipes using the Hazen-Williams C factor.',
    keys: 'water distribution head loss C factor pipe network',
    inputs: [
      { k: 'Q', label: 'Flow rate Q', u: 'Q', d: [0.05, 2] },
      { k: 'D', label: 'Inside diameter D', u: 'mm', d: [200, 8] },
      { k: 'L', label: 'Pipe length L', u: 'L', d: [300, 1000] },
      { k: 'C', label: 'Hazen-Williams C', d: 130, unit: '' }
    ],
    compute: function (v, sys) {
      const D = v.D / 1000;
      if (!(v.Q > 0 && D > 0 && v.L > 0 && v.C > 0)) return { warn: 'All inputs must be greater than zero.' };
      const hf = 10.67 * v.L * Math.pow(v.Q, 1.852) / (Math.pow(v.C, 1.852) * Math.pow(D, 4.8704));
      const Vel = v.Q / (Math.PI * D * D / 4);
      const out = [{ l: 'Head loss h<sub>f</sub>', v: hf, u: 'L', hi: 1 }, { l: 'Friction slope h<sub>f</sub>/L', v: hf / v.L, unit: '' },
        { l: 'Velocity V', v: Vel, u: 'V' }, { l: 'Pressure drop γ·h<sub>f</sub>', v: gw(sys) * hf, u: 'pres' }];
      if (sys === 'us') out.push({ l: 'Flow in gallons per minute', v: v.Q / 0.028316847 * 448.831, unit: 'gpm' });
      return { out: out };
    },
    formula:
      '<div class="eq">SI: h<sub>f</sub> = 10.67·L·Q<sup>1.852</sup> / (C<sup>1.852</sup>·D<sup>4.87</sup>), with Q in m³/s and D, L in m</div>' +
      '<div class="eq">US: h<sub>f</sub> = 4.73·L·Q<sup>1.852</sup> / (C<sup>1.852</sup>·D<sup>4.87</sup>), with Q in cfs and D, L in ft</div>' +
      '<p>Empirical, for water near room temperature in turbulent flow. It is less reliable for very small pipes, very high velocities, or other fluids. Use Darcy-Weisbach in those cases.</p>'
  });

  add({
    id: 'hydrostatic', cat: C,
    title: 'Hydrostatic force on a plane surface',
    desc: 'Resultant force and center of pressure on a submerged rectangular or circular gate at any angle.',
    keys: 'gate center of pressure submerged surface fluid statics',
    inputs: [
      { k: 's', label: 'Shape', options: [['rect', 'Rectangle'], ['circ', 'Circle']] },
      { k: 'b', label: 'Width b', u: 'L', d: [2, 6], show: function (v) { return v.s === 'rect'; } },
      { k: 'h', label: 'Length along the surface', u: 'L', d: [3, 10], show: function (v) { return v.s === 'rect'; } },
      { k: 'D', label: 'Diameter D', u: 'L', d: [2, 6], show: function (v) { return v.s === 'circ'; } },
      { k: 'top', label: 'Depth of water to the top edge', u: 'L', d: [1, 4] },
      { k: 'ang', label: 'Angle from horizontal θ', d: 90, unit: '°' },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v) {
      const len = v.s === 'rect' ? v.h : v.D;
      const A = v.s === 'rect' ? v.b * v.h : Math.PI * v.D * v.D / 4;
      const Ic = v.s === 'rect' ? v.b * Math.pow(v.h, 3) / 12 : Math.PI * Math.pow(v.D, 4) / 64;
      if (!(A > 0 && v.gam > 0)) return { warn: 'Dimensions and unit weight must be greater than zero.' };
      if (!(v.ang > 0 && v.ang <= 90)) return { warn: 'The angle must be greater than 0° and no more than 90°. For a horizontal surface, F = γ·h·A acting at the centroid.' };
      if (v.top < 0) return { warn: 'The depth to the top edge cannot be negative.' };
      const sn = Math.sin(v.ang * Math.PI / 180);
      const hc = v.top + len / 2 * sn, yc = hc / sn, ycp = yc + Ic / (yc * A);
      return { out: [
        { l: 'Area A', v: A, u: 'A' },
        { l: 'Depth to centroid h<sub>c</sub>', v: hc, u: 'L' },
        { l: 'Resultant force F', v: v.gam * hc * A, u: 'F', hi: 1 },
        { l: 'Depth to center of pressure', v: ycp * sn, u: 'L', hi: 1 },
        { l: 'Center of pressure below the centroid, along the surface', v: ycp - yc, u: 'L' },
        { l: 'Center of pressure from the top edge, along the surface', v: ycp - v.top / sn, u: 'L' }
      ] };
    },
    formula:
      '<div class="eq">F = γ·h<sub>c</sub>·A, y<sub>cp</sub> = y<sub>c</sub> + I<sub>c</sub> / (y<sub>c</sub>·A), y = h / sin θ</div>' +
      '<p>h<sub>c</sub> is the vertical depth to the centroid and y is measured along the plane from the water surface. I<sub>c</sub> = bh³/12 for a rectangle and πD⁴/64 for a circle. Gauge pressure, with the free surface open to the atmosphere.</p>'
  });

  add({
    id: 'weir', cat: C,
    title: 'Weir and orifice discharge',
    desc: 'Flow over a sharp-crested rectangular weir or V-notch weir, or through an orifice.',
    keys: 'flow measurement v-notch sharp crested discharge coefficient torricelli',
    inputs: [
      { k: 't', label: 'Type', options: [['rect', 'Rectangular sharp-crested weir'], ['v', 'V-notch weir'], ['or', 'Orifice']] },
      { k: 'Lc', label: 'Crest length L', u: 'L', d: [2, 6], show: function (v) { return v.t === 'rect'; } },
      { k: 'ang', label: 'Notch angle θ', d: 90, unit: '°', show: function (v) { return v.t === 'v'; } },
      { k: 'D', label: 'Orifice diameter', u: 'mm', d: [100, 4], show: function (v) { return v.t === 'or'; } },
      { k: 'H', label: 'Head H (above the crest or orifice center)', u: 'L', d: [0.3, 1] },
      { k: 'Cd', label: 'Discharge coefficient C<sub>d</sub>', d: 0.62, unit: '' }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.H > 0 && v.Cd > 0)) return { warn: 'Head and C<sub>d</sub> must be greater than zero.' };
      let Q;
      if (v.t === 'rect') Q = 2 / 3 * v.Cd * Math.sqrt(2 * G) * v.Lc * Math.pow(v.H, 1.5);
      else if (v.t === 'v') {
        if (!(v.ang > 0 && v.ang < 180)) return { warn: 'The notch angle must be between 0° and 180°.' };
        Q = 8 / 15 * v.Cd * Math.sqrt(2 * G) * Math.tan(v.ang * Math.PI / 360) * Math.pow(v.H, 2.5);
      } else Q = v.Cd * Math.PI * Math.pow(v.D / 1000, 2) / 4 * Math.sqrt(2 * G * v.H);
      const out = [{ l: 'Discharge Q', v: Q, u: 'Q', hi: 1 }];
      if (v.t === 'or') out.push({ l: 'Ideal jet velocity √(2gH)', v: Math.sqrt(2 * G * v.H), u: 'V' });
      return { out: out };
    },
    formula:
      '<div class="eq">Rectangular weir: Q = (2/3)·C<sub>d</sub>·√(2g)·L·H<sup>3/2</sup></div>' +
      '<div class="eq">V-notch weir: Q = (8/15)·C<sub>d</sub>·√(2g)·tan(θ/2)·H<sup>5/2</sup></div>' +
      '<div class="eq">Orifice: Q = C<sub>d</sub>·A·√(2gH)</div>' +
      '<p>C<sub>d</sub> is about 0.62 for a sharp-crested rectangular weir or sharp-edged orifice and about 0.58 for a 90° V-notch. The rectangular form here has no end contractions and neglects the approach velocity.</p>'
  });

  add({
    id: 'jump', cat: C,
    title: 'Hydraulic jump',
    desc: 'Sequent depth, downstream velocity, and energy loss for a jump in a rectangular channel.',
    keys: 'sequent conjugate depth energy dissipation froude stilling basin',
    inputs: [
      { k: 'y1', label: 'Upstream depth y₁', u: 'L', d: [0.5, 1.5] },
      { k: 'V1', label: 'Upstream velocity V₁', u: 'V', d: [8, 25] }
    ],
    compute: function (v, sys) {
      const G = g(sys);
      if (!(v.y1 > 0 && v.V1 > 0)) return { warn: 'Depth and velocity must be greater than zero.' };
      const Fr = v.V1 / Math.sqrt(G * v.y1);
      if (Fr <= 1) return { out: [{ l: 'Upstream Froude number', v: Fr, unit: '' }], warn: 'The upstream flow is not supercritical (Fr ≤ 1), so no jump forms.' };
      const y2 = v.y1 / 2 * (Math.sqrt(1 + 8 * Fr * Fr) - 1), V2 = v.V1 * v.y1 / y2;
      const hL = Math.pow(y2 - v.y1, 3) / (4 * v.y1 * y2);
      const E1 = v.y1 + v.V1 * v.V1 / (2 * G);
      return { out: [
        { l: 'Upstream Froude number Fr₁', v: Fr, unit: '' },
        { l: 'Sequent depth y₂', v: y2, u: 'L', hi: 1 },
        { l: 'Downstream velocity V₂', v: V2, u: 'V' },
        { l: 'Downstream Froude number Fr₂', v: V2 / Math.sqrt(G * y2), unit: '' },
        { l: 'Energy loss h<sub>L</sub>', v: hL, u: 'L', hi: 1 },
        { l: 'Share of upstream energy lost', v: 100 * hL / E1, unit: '%' },
        { l: 'Discharge per unit width q', v: v.V1 * v.y1, unit: sys === 'us' ? 'ft²/s' : 'm²/s', conv: 1 }
      ].map(function (o) { if (o.conv && sys === 'us') o.v = o.v / 0.09290304; return o; }) };
    },
    formula:
      '<div class="eq">Fr₁ = V₁ / √(g·y₁), y₂ = (y₁/2)·[√(1 + 8Fr₁²) − 1]</div>' +
      '<div class="eq">h<sub>L</sub> = (y₂ − y₁)³ / (4·y₁·y₂)</div>' +
      '<p>Horizontal rectangular channel, bed friction neglected.</p>'
  });

  add({
    id: 'pump', cat: C,
    title: 'Pump power',
    desc: 'Water power and brake power from flow, head, and pump efficiency.',
    keys: 'horsepower brake power efficiency total dynamic head',
    inputs: [
      { k: 'Q', label: 'Flow rate Q', u: 'Q', d: [0.1, 3] },
      { k: 'H', label: 'Total dynamic head H', u: 'L', d: [30, 100] },
      { k: 'eta', label: 'Pump efficiency η', d: 75, unit: '%' },
      { k: 'gam', label: 'Unit weight of fluid γ', u: 'gam', d: [9.81, 62.4] }
    ],
    compute: function (v) {
      if (!(v.Q > 0 && v.H > 0 && v.eta > 0 && v.eta <= 100)) return { warn: 'Flow and head must be positive and efficiency between 0 and 100%.' };
      const Pw = v.gam * v.Q * v.H;
      return { out: [{ l: 'Water power γQH', v: Pw, u: 'P' }, { l: 'Brake power γQH/η', v: Pw / (v.eta / 100), u: 'P', hi: 1 }] };
    },
    formula: '<div class="eq">P<sub>water</sub> = γ·Q·H, P<sub>brake</sub> = γ·Q·H / η</div><p>In US units, hp = γQH / (550η) with γ in lb/ft³, Q in cfs, and H in ft.</p>'
  });

  add({
    id: 'rational', cat: C,
    title: 'Rational method peak runoff',
    desc: 'Peak discharge from a small drainage area using Q = CiA.',
    keys: 'hydrology stormwater runoff coefficient drainage peak flow',
    inputs: [
      { k: 'C', label: 'Runoff coefficient C', d: 0.6, unit: '' },
      { k: 'i', label: 'Rainfall intensity i', u: 'int', d: [50, 2] },
      { k: 'A', label: 'Drainage area A', u: 'ha', d: [10, 25] }
    ],
    compute: function (v) {
      if (!(v.C > 0 && v.C <= 1)) return { warn: 'The runoff coefficient must be between 0 and 1.' };
      if (!(v.i > 0 && v.A > 0)) return { warn: 'Intensity and area must be greater than zero.' };
      return { out: [{ l: 'Peak discharge Q', v: v.C * v.i * v.A / 360, u: 'Q', hi: 1 }] };
    },
    formula:
      '<div class="eq">US: Q = C·i·A, with i in in/hr, A in acres, Q in cfs</div>' +
      '<div class="eq">SI: Q = C·i·A / 360, with i in mm/hr, A in hectares, Q in m³/s</div>' +
      '<p>Use the intensity for a storm duration equal to the time of concentration. Usually limited to areas under about 80 ha (200 acres). The exact US conversion factor is 1.008, which the calculator carries through; most textbooks round it to 1.</p>'
  });

  add({
    id: 'kirpich', cat: C,
    title: 'Time of concentration (Kirpich)',
    desc: 'Time of concentration from flow path length and slope, for use with the rational method.',
    keys: 'hydrology tc travel time watershed',
    inputs: [
      { k: 'L', label: 'Flow path length L', u: 'L', d: [600, 2000] },
      { k: 'S', label: 'Average slope S', d: 0.02, unit: 'm/m or ft/ft' }
    ],
    compute: function (v) {
      if (!(v.L > 0 && v.S > 0)) return { warn: 'Length and slope must be greater than zero.' };
      const tc = 0.0195 * Math.pow(v.L, 0.77) * Math.pow(v.S, -0.385);
      return { out: [{ l: 'Time of concentration t<sub>c</sub>', v: tc, unit: 'min', hi: 1 }, { l: '', v: tc / 60, unit: 'hr' }] };
    },
    formula:
      '<div class="eq">SI: t<sub>c</sub> = 0.0195·L<sup>0.77</sup>·S<sup>−0.385</sup>, with L in m</div>' +
      '<div class="eq">US: t<sub>c</sub> = 0.0078·L<sup>0.77</sup>·S<sup>−0.385</sup>, with L in ft</div>' +
      '<p>t<sub>c</sub> in minutes. Developed for small agricultural watersheds with well-defined channels. Some references apply multipliers for overland flow on paved or grassed surfaces.</p>'
  });

  add({
    id: 'scs', cat: C,
    title: 'SCS curve number runoff',
    desc: 'Runoff depth from a storm rainfall depth and a curve number (NRCS method).',
    keys: 'hydrology NRCS CN runoff depth initial abstraction TR-55',
    inputs: [
      { k: 'P', label: 'Rainfall depth P', u: 'mm', d: [100, 4] },
      { k: 'CN', label: 'Curve number CN', d: 75, unit: '' }
    ],
    compute: function (v) {
      if (!(v.CN > 0 && v.CN <= 100)) return { warn: 'The curve number must be between 0 and 100.' };
      if (v.P < 0) return { warn: 'Rainfall cannot be negative.' };
      const S = 25400 / v.CN - 254, Ia = 0.2 * S;
      const Q = v.P > Ia ? Math.pow(v.P - Ia, 2) / (v.P + 0.8 * S) : 0;
      return { out: [
        { l: 'Potential maximum retention S', v: S, u: 'mm' },
        { l: 'Initial abstraction I<sub>a</sub> = 0.2S', v: Ia, u: 'mm' },
        { l: 'Runoff depth Q', v: Q, u: 'mm', hi: 1 },
        { l: 'Runoff as a share of rainfall', v: v.P > 0 ? 100 * Q / v.P : 0, unit: '%' }
      ], warn: v.P <= Ia ? 'Rainfall does not exceed the initial abstraction, so there is no runoff.' : undefined };
    },
    formula:
      '<div class="eq">S = 1000/CN − 10 (inches) or 25,400/CN − 254 (mm)</div>' +
      '<div class="eq">Q = (P − 0.2S)² / (P + 0.8S) for P &gt; 0.2S, otherwise Q = 0</div>' +
      '<p>Multiply the runoff depth by the watershed area to get runoff volume.</p>'
  });
})();
