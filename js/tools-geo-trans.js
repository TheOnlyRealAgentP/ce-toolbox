// Geotechnical and transportation calculators.
(function () {
  'use strict';
  const add = CE.add, g = CE.g, gw = CE.gw;
  const GEO = 'Geotechnical', TR = 'Transportation';
  const rad = function (deg) { return deg * Math.PI / 180; };

  add({
    id: 'phase', cat: GEO,
    title: 'Soil phase relationships',
    desc: 'Unit weights, porosity, and degree of saturation from specific gravity, water content, and void ratio.',
    keys: 'void ratio porosity saturation dry unit weight weight-volume soil mechanics',
    inputs: [
      { k: 'Gs', label: 'Specific gravity of solids G<sub>s</sub>', d: 2.65, unit: '' },
      { k: 'w', label: 'Water content w', d: 15, unit: '%' },
      { k: 'e', label: 'Void ratio e', d: 0.6, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.Gs > 0 && v.e > 0 && v.w >= 0)) return { warn: 'G<sub>s</sub> and e must be greater than zero, and w cannot be negative.' };
      const yw = gw(sys), w = v.w / 100, S = w * v.Gs / v.e;
      const gd = v.Gs * yw / (1 + v.e), gsat = (v.Gs + v.e) * yw / (1 + v.e);
      const res = { out: [
        { l: 'Degree of saturation S', v: S * 100, unit: '%', hi: 1 },
        { l: 'Porosity n', v: v.e / (1 + v.e), unit: '' },
        { l: 'Dry unit weight γ<sub>d</sub>', v: gd, u: 'gam', hi: 1 },
        { l: 'Moist unit weight γ', v: gd * (1 + w), u: 'gam', hi: 1 },
        { l: 'Saturated unit weight γ<sub>sat</sub>', v: gsat, u: 'gam' },
        { l: "Buoyant unit weight γ'", v: gsat - yw, u: 'gam' },
        { l: 'Water content at saturation', v: 100 * v.e / v.Gs, unit: '%' }
      ] };
      if (S > 1.0005) res.warn = 'These inputs give S above 100%, which is not physically possible. Check w, G<sub>s</sub>, and e.';
      return res;
    },
    formula:
      '<div class="eq">S·e = w·G<sub>s</sub>, n = e / (1 + e)</div>' +
      '<div class="eq">γ<sub>d</sub> = G<sub>s</sub>γ<sub>w</sub> / (1 + e), γ = γ<sub>d</sub>(1 + w), γ<sub>sat</sub> = (G<sub>s</sub> + e)γ<sub>w</sub> / (1 + e)</div>' +
      "<p>γ<sub>w</sub> = 9.81 kN/m³ (SI) or 62.4 pcf (US). γ' = γ<sub>sat</sub> − γ<sub>w</sub>.</p>"
  });

  add({
    id: 'bearing', cat: GEO,
    title: 'Terzaghi bearing capacity',
    desc: 'Ultimate and allowable bearing capacity of a shallow strip, square, or circular footing.',
    keys: 'shallow foundation footing Nc Nq Ngamma factor of safety soil',
    inputs: [
      { k: 's', label: 'Footing shape', options: [['strip', 'Strip (continuous)'], ['square', 'Square'], ['circ', 'Circular']] },
      { k: 'B', label: 'Width or diameter B', u: 'L', d: [2, 6] },
      { k: 'Df', label: 'Embedment depth D<sub>f</sub>', u: 'L', d: [1, 3] },
      { k: 'c', label: "Cohesion c'", u: 'kPa', d: [10, 200] },
      { k: 'phi', label: "Friction angle φ'", d: 30, unit: '°' },
      { k: 'gam', label: 'Soil unit weight γ', u: 'gam', d: [18, 115] },
      { k: 'FS', label: 'Factor of safety', d: 3, unit: '' }
    ],
    compute: function (v) {
      if (!(v.B > 0 && v.gam > 0 && v.FS > 0) || v.Df < 0 || v.c < 0) return { warn: 'Check the inputs: B, γ, and FS must be positive.' };
      if (!(v.phi >= 0 && v.phi <= 50)) return { warn: 'The friction angle must be between 0° and 50°.' };
      const p = rad(v.phi);
      let Nq, Nc, Ng;
      if (v.phi === 0) { Nq = 1; Nc = 5.7; Ng = 0; }
      else {
        Nq = Math.exp(2 * (0.75 * Math.PI - p / 2) * Math.tan(p)) / (2 * Math.pow(Math.cos(Math.PI / 4 + p / 2), 2));
        Nc = (Nq - 1) / Math.tan(p);
        Ng = 2 * (Nq + 1) * Math.tan(p) / (1 + 0.4 * Math.sin(4 * p));
      }
      const sc = v.s === 'strip' ? 1 : 1.3, sg = v.s === 'strip' ? 0.5 : (v.s === 'square' ? 0.4 : 0.3);
      const q = v.gam * v.Df;
      const qu = sc * v.c * Nc + q * Nq + sg * v.gam * v.B * Ng;
      return { out: [
        { l: 'N<sub>c</sub>', v: Nc, unit: '' }, { l: 'N<sub>q</sub>', v: Nq, unit: '' }, { l: 'N<sub>γ</sub>', v: Ng, unit: '' },
        { l: 'Surcharge q = γD<sub>f</sub>', v: q, u: 'kPa' },
        { l: 'Ultimate bearing capacity q<sub>ult</sub>', v: qu, u: 'kPa', hi: 1 },
        { l: 'Allowable bearing capacity q<sub>ult</sub>/FS', v: qu / v.FS, u: 'kPa', hi: 1 },
        { l: 'Net allowable (q<sub>ult</sub> − q)/FS', v: (qu - q) / v.FS, u: 'kPa' }
      ] };
    },
    formula:
      "<div class=\"eq\">Strip: q<sub>ult</sub> = c'N<sub>c</sub> + qN<sub>q</sub> + 0.5γBN<sub>γ</sub></div>" +
      "<div class=\"eq\">Square: q<sub>ult</sub> = 1.3c'N<sub>c</sub> + qN<sub>q</sub> + 0.4γBN<sub>γ</sub></div>" +
      "<div class=\"eq\">Circular: q<sub>ult</sub> = 1.3c'N<sub>c</sub> + qN<sub>q</sub> + 0.3γBN<sub>γ</sub></div>" +
      "<div class=\"eq\">N<sub>q</sub> = e<sup>2(3π/4 − φ'/2)tan φ'</sup> / [2cos²(45° + φ'/2)], N<sub>c</sub> = (N<sub>q</sub> − 1)cot φ'</div>" +
      "<p>General shear failure with the water table well below the footing. N<sub>c</sub> = 5.7 when φ' = 0. Terzaghi's N<sub>γ</sub> has no closed form, so this uses the approximation N<sub>γ</sub> ≈ 2(N<sub>q</sub> + 1)tan φ' / (1 + 0.4 sin 4φ'), which can differ from your textbook's table by several percent. If your class uses tabulated factors, check N<sub>γ</sub> against the table.</p>"
  });

  add({
    id: 'rankine', cat: GEO,
    title: 'Rankine lateral earth pressure',
    desc: 'Active, passive, and at-rest coefficients and the active force on a wall retaining cohesionless soil.',
    keys: 'retaining wall Ka Kp K0 active passive at-rest surcharge',
    inputs: [
      { k: 'phi', label: "Friction angle φ'", d: 30, unit: '°' },
      { k: 'gam', label: 'Soil unit weight γ', u: 'gam', d: [18, 115] },
      { k: 'H', label: 'Wall height H', u: 'L', d: [5, 15] },
      { k: 'q', label: 'Uniform surcharge q', u: 'kPa', d: [0, 0] }
    ],
    compute: function (v) {
      if (!(v.phi > 0 && v.phi < 90)) return { warn: 'The friction angle must be between 0° and 90°.' };
      if (!(v.gam > 0 && v.H > 0) || v.q < 0) return { warn: 'γ and H must be positive and the surcharge cannot be negative.' };
      const s = Math.sin(rad(v.phi)), Ka = (1 - s) / (1 + s), Kp = 1 / Ka, K0 = 1 - s;
      const P1 = 0.5 * Ka * v.gam * v.H * v.H, P2 = Ka * v.q * v.H, Pa = P1 + P2;
      return { out: [
        { l: 'Active coefficient K<sub>a</sub>', v: Ka, unit: '' },
        { l: 'Passive coefficient K<sub>p</sub>', v: Kp, unit: '' },
        { l: 'At-rest coefficient K₀ (Jaky)', v: K0, unit: '' },
        { l: 'Active pressure at the base', v: Ka * (v.gam * v.H + v.q), u: 'kPa' },
        { l: 'Active force P<sub>a</sub> per unit length of wall', v: Pa, u: 'Fl', hi: 1 },
        { l: 'Height of P<sub>a</sub> above the base', v: (P1 * v.H / 3 + P2 * v.H / 2) / Pa, u: 'L', hi: 1 },
        { l: 'Passive force P<sub>p</sub> per unit length (no surcharge)', v: 0.5 * Kp * v.gam * v.H * v.H, u: 'Fl' },
        { l: 'At-rest force P₀ per unit length (no surcharge)', v: 0.5 * K0 * v.gam * v.H * v.H, u: 'Fl' }
      ] };
    },
    formula:
      "<div class=\"eq\">K<sub>a</sub> = tan²(45° − φ'/2) = (1 − sin φ') / (1 + sin φ'), K<sub>p</sub> = 1/K<sub>a</sub>, K₀ = 1 − sin φ'</div>" +
      '<div class="eq">P<sub>a</sub> = ½K<sub>a</sub>γH² + K<sub>a</sub>qH</div>' +
      "<p>Vertical frictionless wall, level backfill, c' = 0, no groundwater. The triangular part acts at H/3 and the surcharge part at H/2.</p>"
  });

  add({
    id: 'consol', cat: GEO,
    title: 'Primary consolidation settlement',
    desc: 'Settlement of a clay layer from the compression and recompression indices, for normally consolidated or overconsolidated clay.',
    keys: 'clay settlement compression index Cc Cr preconsolidation pressure OCR',
    inputs: [
      { k: 'H', label: 'Clay layer thickness H', u: 'L', d: [4, 12] },
      { k: 'e0', label: 'Initial void ratio e₀', d: 0.9, unit: '' },
      { k: 'Cc', label: 'Compression index C<sub>c</sub>', d: 0.3, unit: '' },
      { k: 'Cr', label: 'Recompression index C<sub>r</sub>', d: 0.05, unit: '' },
      { k: 's0', label: "Initial effective stress σ'₀ (mid-layer)", u: 'kPa', d: [100, 2000] },
      { k: 'sp', label: "Preconsolidation pressure σ'<sub>p</sub>", u: 'kPa', d: [100, 2000] },
      { k: 'ds', label: 'Stress increase Δσ', u: 'kPa', d: [50, 1000] }
    ],
    compute: function (v) {
      if (!(v.H > 0 && v.e0 > 0 && v.s0 > 0 && v.ds >= 0 && v.Cc >= 0 && v.Cr >= 0)) return { warn: 'Check the inputs: H, e₀, and σ\'₀ must be positive.' };
      if (v.sp < v.s0 * 0.9999) return { warn: "σ'<sub>p</sub> cannot be less than σ'₀. Set them equal for a normally consolidated clay." };
      const sf = v.s0 + v.ds, k = v.H / (1 + v.e0), lg = Math.log10;
      let S, kind;
      if (v.sp <= v.s0 * 1.0001) { S = v.Cc * k * lg(sf / v.s0); kind = 'Normally consolidated'; }
      else if (sf <= v.sp) { S = v.Cr * k * lg(sf / v.s0); kind = 'Overconsolidated, final stress below σ\'<sub>p</sub>'; }
      else { S = v.Cr * k * lg(v.sp / v.s0) + v.Cc * k * lg(sf / v.sp); kind = 'Overconsolidated, final stress above σ\'<sub>p</sub>'; }
      return { out: [
        { l: 'Case', t: kind },
        { l: 'Overconsolidation ratio OCR', v: v.sp / v.s0, unit: '' },
        { l: "Final effective stress σ'<sub>f</sub>", v: sf, u: 'kPa' },
        { l: 'Settlement S<sub>c</sub>', v: S * 1000, u: 'mm', hi: 1 }
      ] };
    },
    formula:
      "<div class=\"eq\">Normally consolidated: S<sub>c</sub> = [C<sub>c</sub>H / (1 + e₀)]·log₁₀(σ'<sub>f</sub> / σ'₀)</div>" +
      "<div class=\"eq\">Overconsolidated, σ'<sub>f</sub> ≤ σ'<sub>p</sub>: S<sub>c</sub> = [C<sub>r</sub>H / (1 + e₀)]·log₁₀(σ'<sub>f</sub> / σ'₀)</div>" +
      "<div class=\"eq\">Overconsolidated, σ'<sub>f</sub> &gt; σ'<sub>p</sub>: S<sub>c</sub> = [C<sub>r</sub>H / (1 + e₀)]·log₁₀(σ'<sub>p</sub> / σ'₀) + [C<sub>c</sub>H / (1 + e₀)]·log₁₀(σ'<sub>f</sub> / σ'<sub>p</sub>)</div>" +
      "<p>σ'<sub>f</sub> = σ'₀ + Δσ. One layer with stresses taken at mid-depth. For thick layers, split the clay into sublayers and add the results.</p>"
  });

  add({
    id: 'ssd', cat: TR,
    title: 'Stopping sight distance',
    desc: 'Reaction distance, braking distance, and total stopping sight distance on a grade (AASHTO model).',
    keys: 'AASHTO highway design braking perception reaction geometric design',
    inputs: [
      { k: 'V', label: 'Design speed V', u: 'spd', d: [100, 60] },
      { k: 't', label: 'Perception-reaction time t', d: 2.5, unit: 's' },
      { k: 'a', label: 'Deceleration rate a', u: 'acc', d: [3.4, 11.2] },
      { k: 'G', label: 'Grade G (+ uphill, − downhill)', d: 0, unit: '%' }
    ],
    compute: function (v, sys) {
      const G = g(sys), sp = v.V / 3.6, den = v.a / G + v.G / 100;
      if (!(sp > 0 && v.t >= 0 && v.a > 0)) return { warn: 'Speed and deceleration must be greater than zero.' };
      if (den <= 0) return { warn: 'The downgrade is too steep for this deceleration rate. The vehicle cannot stop.' };
      const dr = sp * v.t, db = sp * sp / (2 * G * den);
      return { out: [
        { l: 'Reaction distance', v: dr, u: 'L' },
        { l: 'Braking distance', v: db, u: 'L' },
        { l: 'Stopping sight distance', v: dr + db, u: 'L', hi: 1 }
      ], note: 'AASHTO design tables round the result up, so tabulated values are slightly larger.' };
    },
    formula:
      '<div class="eq">SSD = V·t + V² / [2g(a/g ± G)]</div>' +
      '<div class="eq">US: SSD = 1.47·V·t + V² / [30(a/32.2 ± G)], with V in mph, result in ft</div>' +
      '<div class="eq">SI: SSD = 0.278·V·t + V² / [254(a/9.81 ± G)], with V in km/h, result in m</div>' +
      '<p>AASHTO defaults: t = 2.5 s and a = 3.4 m/s² (11.2 ft/s²). G is the grade as a decimal in the equations.</p>'
  });

  add({
    id: 'hcurve', cat: TR,
    title: 'Horizontal curve',
    desc: 'Tangent, curve length, chord, external and middle ordinates, and PC and PT stations for a simple circular curve.',
    keys: 'surveying route geometry tangent external middle ordinate degree of curve stationing',
    inputs: [
      { k: 'R', label: 'Radius R', u: 'L', d: [300, 1000] },
      { k: 'D', label: 'Deflection angle Δ', d: 40, unit: '°' },
      { k: 'PI', label: 'PI station (as a distance)', u: 'L', d: [1500, 5000] }
    ],
    compute: function (v, sys) {
      if (!(v.R > 0)) return { warn: 'Radius must be greater than zero.' };
      if (!(v.D > 0 && v.D < 180)) return { warn: 'The deflection angle must be between 0° and 180°.' };
      const h = rad(v.D) / 2, T = v.R * Math.tan(h), Lc = v.R * rad(v.D);
      return { out: [
        { l: 'Tangent length T', v: T, u: 'L', hi: 1 },
        { l: 'Curve length L', v: Lc, u: 'L', hi: 1 },
        { l: 'Long chord LC', v: 2 * v.R * Math.sin(h), u: 'L' },
        { l: 'External distance E', v: v.R * (1 / Math.cos(h) - 1), u: 'L' },
        { l: 'Middle ordinate M', v: v.R * (1 - Math.cos(h)), u: 'L' },
        { l: 'Degree of curve D (arc definition)', v: 5729.578 / (v.R / 0.3048), unit: '° per 100 ft' },
        { l: 'PC station', t: CE.sta(v.PI - T, sys) },
        { l: 'PT station', t: CE.sta(v.PI - T + Lc, sys) }
      ] };
    },
    formula:
      '<div class="eq">T = R·tan(Δ/2), L = R·Δ (Δ in radians) = πRΔ/180</div>' +
      '<div class="eq">LC = 2R·sin(Δ/2), E = R[sec(Δ/2) − 1], M = R[1 − cos(Δ/2)]</div>' +
      '<div class="eq">PC = PI − T, PT = PC + L, D = 5729.58 / R (R in ft)</div>' +
      '<p>Enter the PI station as a plain distance, so station 50+00 is 5000 ft. Stations print as 12+34.56 in US units (100 ft stations) and 1+234.567 in SI (1000 m stations).</p>'
  });

  add({
    id: 'minradius', cat: TR,
    title: 'Minimum curve radius',
    desc: 'Minimum horizontal curve radius from design speed, superelevation, and side friction.',
    keys: 'superelevation side friction highway geometric design AASHTO',
    inputs: [
      { k: 'V', label: 'Design speed V', u: 'spd', d: [100, 60] },
      { k: 'e', label: 'Superelevation e', d: 6, unit: '%' },
      { k: 'f', label: 'Side friction factor f', d: 0.12, unit: '' }
    ],
    compute: function (v, sys) {
      const sp = v.V / 3.6, s = v.e / 100 + v.f;
      if (!(sp > 0 && s > 0)) return { warn: 'Speed must be positive and e + f must be greater than zero.' };
      const R = sp * sp / (g(sys) * s);
      return { out: [
        { l: 'Minimum radius R<sub>min</sub>', v: R, u: 'L', hi: 1 },
        { l: 'Maximum degree of curve', v: 5729.578 / (R / 0.3048), unit: '° per 100 ft' }
      ] };
    },
    formula:
      '<div class="eq">R<sub>min</sub> = V² / [g(e + f)]</div>' +
      '<div class="eq">US: R = V² / [15(e + f)], V in mph, R in ft. SI: R = V² / [127(e + f)], V in km/h, R in m</div>' +
      '<p>e is a decimal in the equations. AASHTO gives the maximum side friction factor for each design speed (about 0.12 at 60 mph or 100 km/h).</p>'
  });

  add({
    id: 'vcurve', cat: TR,
    title: 'Vertical curve',
    desc: 'PVC and PVT stations and elevations, the high or low point, K value, and the elevation at any station on an equal-tangent parabolic curve.',
    keys: 'crest sag parabolic PVC PVI PVT grade K value high point low point surveying',
    inputs: [
      { k: 'g1', label: 'Entering grade G₁', d: 2, unit: '%' },
      { k: 'g2', label: 'Exiting grade G₂', d: -3, unit: '%' },
      { k: 'L', label: 'Curve length L', u: 'L', d: [200, 600] },
      { k: 'sPVI', label: 'PVI station (as a distance)', u: 'L', d: [1000, 5000] },
      { k: 'ePVI', label: 'PVI elevation', u: 'L', d: [100, 500] },
      { k: 'sx', label: 'Station of interest (as a distance)', u: 'L', d: [950, 4900] }
    ],
    compute: function (v, sys) {
      if (!(v.L > 0)) return { warn: 'Curve length must be greater than zero.' };
      const g1 = v.g1 / 100, g2 = v.g2 / 100, A = v.g2 - v.g1;
      if (A === 0) return { warn: 'The grades are equal, so there is no vertical curve.' };
      const sPVC = v.sPVI - v.L / 2, ePVC = v.ePVI - g1 * v.L / 2, ePVT = v.ePVI + g2 * v.L / 2;
      const el = function (x) { return ePVC + g1 * x + (g2 - g1) * x * x / (2 * v.L); };
      const out = [
        { l: 'Curve type', t: A < 0 ? 'Crest' : 'Sag' },
        { l: 'Algebraic grade difference A', v: A, unit: '%' },
        { l: 'K = L / |A|', v: (sys === 'us' ? v.L / 0.3048 : v.L) / Math.abs(A), unit: sys === 'us' ? 'ft per %' : 'm per %' },
        { l: 'PVC station', t: CE.sta(sPVC, sys) }, { l: 'PVC elevation', v: ePVC, u: 'L' },
        { l: 'PVT station', t: CE.sta(sPVC + v.L, sys) }, { l: 'PVT elevation', v: ePVT, u: 'L' }
      ];
      const xt = -g1 * v.L / (g2 - g1);
      if (xt > 0 && xt < v.L) {
        const name = A < 0 ? 'High point' : 'Low point';
        out.push({ l: name + ' station', t: CE.sta(sPVC + xt, sys), hi: 1 }, { l: name + ' elevation', v: el(xt), u: 'L', hi: 1 });
      } else out.push({ l: 'High or low point', t: 'Not on the curve (grades have the same sign)' });
      const x = v.sx - sPVC;
      const res = { out: out };
      if (x >= 0 && x <= v.L) out.push({ l: 'Elevation at station ' + CE.sta(v.sx, sys), v: el(x), u: 'L', hi: 1 });
      else res.note = 'The station of interest is outside the curve (between ' + CE.sta(sPVC, sys) + ' and ' + CE.sta(sPVC + v.L, sys) + ').';
      return res;
    },
    formula:
      '<div class="eq">y(x) = y<sub>PVC</sub> + g₁x + (g₂ − g₁)x² / (2L), x measured from the PVC</div>' +
      '<div class="eq">High or low point at x = −g₁L / (g₂ − g₁) = K·|G₁|</div>' +
      '<div class="eq">PVC = PVI − L/2, y<sub>PVC</sub> = y<sub>PVI</sub> − g₁L/2, y<sub>PVT</sub> = y<sub>PVI</sub> + g₂L/2</div>' +
      '<p>Grades are decimals in the equations (g = G/100). Enter stations as plain distances, so station 50+00 is 5000 ft.</p>'
  });
})();
