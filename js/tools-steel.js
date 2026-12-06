// Steel design: AISC 360-16 member and connection strength, LRFD and ASD.
// All math is in SI: stress in MPa, area in mm², force in kN, moment in kN·m.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt;
  const C = 'Steel design';
  const ED = 'AISC 360-16';
  // E = 29,000 ksi in US units, 200,000 MPa in SI, so results match hand work in either system.
  const Es = function (sys) { return sys === 'us' ? 29000 * 6.8947573 : 200000; };
  const ksi = function (x) { return x * 6.8947573; };
  const pos = function () { for (let i = 0; i < arguments.length; i++) if (!(arguments[i] > 0)) return false; return true; };

  // Nominal, LRFD, and ASD rows for one limit state.
  function trio(name, sym, Rn, phi, om, u, hi) {
    return [
      { l: name + ', nominal ' + sym, v: Rn, u: u },
      { l: name + ', LRFD φ' + sym + ' (φ = ' + phi + ')', v: phi * Rn, u: u, hi: hi },
      { l: name + ', ASD ' + sym + '/Ω (Ω = ' + om + ')', v: Rn / om, u: u, hi: hi }
    ];
  }

  // ---- W-shape data (US customary, entered from memory of the AISC shapes database; not checked against the publication) ----
  // name, d, bf, tf, tw, A, Ix, Sx, Zx, rx, Iy, ry  (in, in², in⁴, in³)
  const SHAPES = [
    ['W8x24', 7.93, 6.50, 0.400, 0.245, 7.08, 82.7, 20.9, 23.1, 3.42, 18.3, 1.61],
    ['W8x31', 8.00, 8.00, 0.435, 0.285, 9.13, 110, 27.5, 30.4, 3.47, 37.1, 2.02],
    ['W10x33', 9.73, 7.96, 0.435, 0.290, 9.71, 171, 35.0, 38.8, 4.19, 36.6, 1.94],
    ['W10x45', 10.1, 8.02, 0.620, 0.350, 13.3, 248, 49.1, 54.9, 4.32, 53.4, 2.01],
    ['W10x49', 9.98, 10.0, 0.560, 0.340, 14.4, 272, 54.6, 60.4, 4.35, 93.4, 2.54],
    ['W12x26', 12.2, 6.49, 0.380, 0.230, 7.65, 204, 33.4, 37.2, 5.17, 17.3, 1.51],
    ['W12x40', 11.9, 8.01, 0.515, 0.295, 11.7, 307, 51.5, 57.0, 5.13, 44.1, 1.94],
    ['W12x53', 12.1, 10.0, 0.575, 0.345, 15.6, 425, 70.6, 77.9, 5.23, 95.8, 2.48],
    ['W12x65', 12.1, 12.0, 0.605, 0.390, 19.1, 533, 87.9, 96.8, 5.28, 174, 3.02],
    ['W14x22', 13.7, 5.00, 0.335, 0.230, 6.49, 199, 29.0, 33.2, 5.54, 7.00, 1.04],
    ['W14x30', 13.8, 6.73, 0.385, 0.270, 8.85, 291, 42.0, 47.3, 5.73, 19.6, 1.49],
    ['W14x48', 13.8, 8.03, 0.595, 0.340, 14.1, 484, 70.2, 78.4, 5.85, 51.4, 1.91],
    ['W14x90', 14.0, 14.5, 0.710, 0.440, 26.5, 999, 143, 157, 6.14, 362, 3.70],
    ['W16x26', 15.7, 5.50, 0.345, 0.250, 7.68, 301, 38.4, 44.2, 6.26, 9.59, 1.12],
    ['W16x31', 15.9, 5.53, 0.440, 0.275, 9.13, 375, 47.2, 54.0, 6.41, 12.4, 1.17],
    ['W16x40', 16.0, 7.00, 0.505, 0.305, 11.8, 518, 64.7, 73.0, 6.63, 28.9, 1.57],
    ['W18x35', 17.7, 6.00, 0.425, 0.300, 10.3, 510, 57.6, 66.5, 7.04, 15.3, 1.22],
    ['W18x50', 18.0, 7.50, 0.570, 0.355, 14.7, 800, 88.9, 101, 7.38, 40.1, 1.65],
    ['W21x44', 20.7, 6.50, 0.450, 0.350, 13.0, 843, 81.6, 95.4, 8.06, 20.7, 1.26],
    ['W21x62', 21.0, 8.24, 0.615, 0.400, 18.3, 1330, 127, 144, 8.54, 57.5, 1.77],
    ['W24x55', 23.6, 7.01, 0.505, 0.395, 16.2, 1350, 114, 134, 9.11, 29.1, 1.34],
    ['W24x76', 23.9, 8.99, 0.680, 0.440, 22.4, 2100, 176, 200, 9.69, 82.5, 1.92],
    ['W27x84', 26.7, 10.0, 0.640, 0.460, 24.7, 2850, 213, 244, 10.7, 106, 2.07],
    ['W30x99', 29.7, 10.5, 0.670, 0.520, 29.0, 3990, 269, 312, 11.7, 128, 2.10],
    ['W33x118', 32.9, 11.5, 0.740, 0.550, 34.7, 5900, 359, 415, 13.0, 187, 2.32],
    ['W36x135', 35.6, 12.0, 0.790, 0.600, 39.9, 7800, 439, 509, 14.0, 225, 2.38]
  ].map(function (r) {
    return { name: r[0], wt: parseFloat(r[0].split('x')[1]), d: r[1], bf: r[2], tf: r[3], tw: r[4], A: r[5], Ix: r[6], Sx: r[7], Zx: r[8], rx: r[9], Iy: r[10], ry: r[11] };
  });
  CE.steelShapes = SHAPES;

  add({
    id: 'st-tension', cat: C,
    title: 'Steel tension member strength',
    desc: 'Gross section yielding, net section rupture, and block shear strength of a tension member, with LRFD and ASD values.',
    keys: 'AISC tension yielding rupture effective net area shear lag block shear LRFD ASD',
    inputs: [
      { k: 'Ag', label: 'Gross area A<sub>g</sub>', u: 'Amm', d: [3200, 5] },
      { k: 'An', label: 'Net area A<sub>n</sub>', u: 'Amm', d: [2600, 4] },
      { k: 'U', label: 'Shear lag factor U', d: 0.85, unit: '' },
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [250, 36] },
      { k: 'Fu', label: 'Tensile strength F<sub>u</sub>', u: 'sig', d: [400, 58] },
      { k: 'bs', label: 'Block shear', options: [['y', 'Include block shear'], ['n', 'Skip block shear']] },
      { k: 'Agv', label: 'Gross shear area A<sub>gv</sub>', u: 'Amm', d: [3900, 6], show: function (v) { return v.bs === 'y'; } },
      { k: 'Anv', label: 'Net shear area A<sub>nv</sub>', u: 'Amm', d: [2900, 4.5], show: function (v) { return v.bs === 'y'; } },
      { k: 'Ant', label: 'Net tension area A<sub>nt</sub>', u: 'Amm', d: [970, 1.5], show: function (v) { return v.bs === 'y'; } },
      { k: 'Ubs', label: 'Tension stress distribution', options: [['1', 'Uniform (U_bs = 1.0)'], ['0.5', 'Nonuniform (U_bs = 0.5)']], show: function (v) { return v.bs === 'y'; } }
    ],
    compute: function (v) {
      if (!pos(v.Ag, v.An, v.Fy, v.Fu)) return { warn: 'Areas and stresses must be greater than zero.' };
      if (v.An > v.Ag * 1.0001) return { warn: 'The net area cannot be larger than the gross area.' };
      if (!(v.U > 0 && v.U <= 1)) return { warn: 'U must be greater than 0 and no more than 1.' };
      const Ae = v.U * v.An, Py = v.Fy * v.Ag / 1000, Pr = v.Fu * Ae / 1000;
      let out = [{ l: 'Effective net area A<sub>e</sub> = U·A<sub>n</sub>', v: Ae, u: 'Amm' }];
      out = out.concat(trio('Yielding', 'P<sub>n</sub>', Py, 0.9, 1.67, 'F'), trio('Rupture', 'P<sub>n</sub>', Pr, 0.75, 2, 'F'));
      let lr = Math.min(0.9 * Py, 0.75 * Pr), asd = Math.min(Py / 1.67, Pr / 2);
      if (v.bs === 'y') {
        if (!pos(v.Agv, v.Anv) || v.Ant < 0 || !isFinite(v.Ant)) return { warn: 'The block shear areas must be positive.' };
        if (v.Anv > v.Agv * 1.0001) return { warn: 'The net shear area cannot be larger than the gross shear area.' };
        const Ubs = parseFloat(v.Ubs);
        const Rbs = (Math.min(0.6 * v.Fu * v.Anv, 0.6 * v.Fy * v.Agv) + Ubs * v.Fu * v.Ant) / 1000;
        out = out.concat(trio('Block shear', 'R<sub>n</sub>', Rbs, 0.75, 2, 'F'));
        out.push({ l: 'Block shear, shear part controlled by', t: 0.6 * v.Fu * v.Anv <= 0.6 * v.Fy * v.Agv ? 'Shear rupture' : 'Shear yielding' });
        lr = Math.min(lr, 0.75 * Rbs); asd = Math.min(asd, Rbs / 2);
      }
      out.push({ l: 'Governing, LRFD design strength', v: lr, u: 'F', hi: 1 }, { l: 'Governing, ASD allowable strength', v: asd, u: 'F', hi: 1 });
      return { out: out };
    },
    formula:
      '<p>' + ED + ', Chapter D and Section J4.3.</p>' +
      '<div class="eq">Yielding (D2a): P<sub>n</sub> = F<sub>y</sub>A<sub>g</sub>, φ = 0.90, Ω = 1.67</div>' +
      '<div class="eq">Rupture (D2b): P<sub>n</sub> = F<sub>u</sub>A<sub>e</sub>, A<sub>e</sub> = U·A<sub>n</sub>, φ = 0.75, Ω = 2.00</div>' +
      '<div class="eq">Block shear (J4-5): R<sub>n</sub> = 0.60F<sub>u</sub>A<sub>nv</sub> + U<sub>bs</sub>F<sub>u</sub>A<sub>nt</sub> ≤ 0.60F<sub>y</sub>A<sub>gv</sub> + U<sub>bs</sub>F<sub>u</sub>A<sub>nt</sub>, φ = 0.75, Ω = 2.00</div>' +
      '<p>You supply A<sub>n</sub> and U. For bolt holes, deduct the nominal hole diameter plus 1/16 in (2 mm) from the width. U comes from Table D3.1, for example U = 1 − x̄/L for most connected shapes. The slenderness recommendation L/r ≤ 300 is not checked.</p>'
  });

  add({
    id: 'st-column', cat: C,
    title: 'Steel column compression strength',
    desc: 'Flexural buckling strength of a column without slender elements: elastic buckling stress, critical stress, and LRFD and ASD strength.',
    keys: 'AISC E3 flexural buckling Fcr Fe KL/r effective length compression LRFD ASD',
    inputs: [
      { k: 'K', label: 'Effective length factor K', d: 1, unit: '' },
      { k: 'L', label: 'Unbraced length L', u: 'L', d: [4.5, 15] },
      { k: 'r', label: 'Radius of gyration r (about the buckling axis)', u: 'mm', d: [76.7, 3.02] },
      { k: 'A', label: 'Gross area A<sub>g</sub>', u: 'Amm', d: [12300, 19.1] },
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [345, 50] }
    ],
    compute: function (v, sys) {
      if (!pos(v.K, v.L, v.r, v.A, v.Fy)) return { warn: 'All inputs must be greater than zero.' };
      const E = Es(sys), s = v.K * v.L * 1000 / v.r, lim = 4.71 * Math.sqrt(E / v.Fy);
      const Fe = Math.PI * Math.PI * E / (s * s);
      const inel = s <= lim;
      const Fcr = inel ? Math.pow(0.658, v.Fy / Fe) * v.Fy : 0.877 * Fe;
      const Pn = Fcr * v.A / 1000;
      const res = { out: [
        { l: 'Slenderness KL/r', v: s, unit: '' },
        { l: 'Limit 4.71√(E/F<sub>y</sub>)', v: lim, unit: '' },
        { l: 'Buckling range', t: inel ? 'Inelastic (E3-2)' : 'Elastic (E3-3)' },
        { l: 'Elastic buckling stress F<sub>e</sub>', v: Fe, u: 'sig' },
        { l: 'Critical stress F<sub>cr</sub>', v: Fcr, u: 'sig' }
      ].concat(trio('Compression', 'P<sub>n</sub>', Pn, 0.9, 1.67, 'F', 1)) };
      if (s > 200) res.warn = 'KL/r is above 200. AISC recommends keeping the slenderness of compression members at or below 200.';
      return res;
    },
    formula:
      '<p>' + ED + ', Section E3. E = 29,000 ksi (200,000 MPa).</p>' +
      '<div class="eq">F<sub>e</sub> = π²E / (KL/r)²</div>' +
      '<div class="eq">KL/r ≤ 4.71√(E/F<sub>y</sub>): F<sub>cr</sub> = 0.658<sup>F<sub>y</sub>/F<sub>e</sub></sup>·F<sub>y</sub></div>' +
      '<div class="eq">KL/r &gt; 4.71√(E/F<sub>y</sub>): F<sub>cr</sub> = 0.877F<sub>e</sub></div>' +
      '<div class="eq">P<sub>n</sub> = F<sub>cr</sub>A<sub>g</sub>, φ<sub>c</sub> = 0.90, Ω<sub>c</sub> = 1.67</div>' +
      '<p>Flexural buckling only. Run it for each axis (K<sub>x</sub>L<sub>x</sub>/r<sub>x</sub> and K<sub>y</sub>L<sub>y</sub>/r<sub>y</sub>) and use the smaller strength. The member is assumed to have no slender elements (Section E7 is not applied), and torsional buckling is not checked. Use the compactness tool to check the elements.</p>'
  });

  add({
    id: 'st-flexure', cat: C,
    title: 'Steel beam flexural strength',
    desc: 'Strong-axis moment strength of a compact doubly symmetric I-shape: plastic moment, L<sub>p</sub>, L<sub>r</sub>, and lateral-torsional buckling with C<sub>b</sub>.'.replace(/<[^>]+>/g, ''),
    keys: 'AISC F2 lateral torsional buckling LTB Lp Lr Cb plastic moment Mp W shape LRFD ASD',
    inputs: [
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [345, 50] },
      { k: 'Zx', label: 'Plastic section modulus Z<sub>x</sub>', u: 'S', d: [1650, 101] },
      { k: 'Sx', label: 'Elastic section modulus S<sub>x</sub>', u: 'S', d: [1460, 88.9] },
      { k: 'ry', label: 'Radius of gyration r<sub>y</sub>', u: 'mm', d: [41.9, 1.65] },
      { k: 'rts', label: 'Effective radius of gyration r<sub>ts</sub>', u: 'mm', d: [50.3, 1.98] },
      { k: 'J', label: 'Torsional constant J', u: 'I', d: [0.516, 1.24] },
      { k: 'ho', label: 'Distance between flange centroids h<sub>o</sub>', u: 'mm', d: [442, 17.4] },
      { k: 'Lb', label: 'Unbraced length L<sub>b</sub>', u: 'L', d: [3, 10] },
      { k: 'Cb', label: 'Moment gradient factor C<sub>b</sub>', d: 1, unit: '' }
    ],
    compute: function (v, sys) {
      if (!pos(v.Fy, v.Zx, v.Sx, v.ry, v.rts, v.J, v.ho, v.Cb)) return { warn: 'All section properties, F<sub>y</sub>, and C<sub>b</sub> must be greater than zero.' };
      if (!(v.Lb >= 0)) return { warn: 'The unbraced length cannot be negative.' };
      if (v.Zx < v.Sx) return { warn: 'Z<sub>x</sub> should be larger than S<sub>x</sub>. Check the section properties.' };
      const E = Es(sys), Fy = v.Fy, Zx = v.Zx * 1e3, Sx = v.Sx * 1e3, J = v.J * 1e6, Lb = v.Lb * 1000;
      const Mp = Fy * Zx; // N·mm
      const Lp = 1.76 * v.ry * Math.sqrt(E / Fy);
      const jc = J / (Sx * v.ho), a = 0.7 * Fy / E;
      const Lr = 1.95 * v.rts / a * Math.sqrt(jc + Math.sqrt(jc * jc + 6.76 * a * a));
      let Mn, state;
      if (Lb <= Lp) { Mn = Mp; state = 'Yielding (L<sub>b</sub> ≤ L<sub>p</sub>)'; }
      else if (Lb <= Lr) {
        Mn = Math.min(Mp, v.Cb * (Mp - (Mp - 0.7 * Fy * Sx) * (Lb - Lp) / (Lr - Lp)));
        state = Mn >= Mp ? 'Inelastic LTB range, capped at M<sub>p</sub> by C<sub>b</sub>' : 'Inelastic lateral-torsional buckling';
      } else {
        const sl = Lb / v.rts;
        const Fcr = v.Cb * Math.PI * Math.PI * E / (sl * sl) * Math.sqrt(1 + 0.078 * jc * sl * sl);
        Mn = Math.min(Mp, Fcr * Sx);
        state = Mn >= Mp ? 'Elastic LTB range, capped at M<sub>p</sub> by C<sub>b</sub>' : 'Elastic lateral-torsional buckling';
      }
      return { out: [
        { l: 'Plastic moment M<sub>p</sub> = F<sub>y</sub>Z<sub>x</sub>', v: Mp / 1e6, u: 'M' },
        { l: 'Limiting length L<sub>p</sub>', v: Lp / 1000, u: 'L' },
        { l: 'Limiting length L<sub>r</sub>', v: Lr / 1000, u: 'L' },
        { l: 'Controlling limit state', t: state }
      ].concat(trio('Flexure', 'M<sub>n</sub>', Mn / 1e6, 0.9, 1.67, 'M', 1)),
        note: 'r<sub>ts</sub>, J, and h<sub>o</sub> are listed in the AISC Manual Table 1-1. The W-shapes page in this section lists the other properties for common shapes.' };
    },
    formula:
      '<p>' + ED + ', Section F2 (compact web and compact flanges, bending about the strong axis, c = 1).</p>' +
      '<div class="eq">M<sub>p</sub> = F<sub>y</sub>Z<sub>x</sub>, L<sub>p</sub> = 1.76·r<sub>y</sub>·√(E/F<sub>y</sub>)</div>' +
      '<div class="eq">L<sub>r</sub> = 1.95·r<sub>ts</sub>·[E/(0.7F<sub>y</sub>)]·√{ Jc/(S<sub>x</sub>h<sub>o</sub>) + √[ (Jc/(S<sub>x</sub>h<sub>o</sub>))² + 6.76(0.7F<sub>y</sub>/E)² ] }</div>' +
      '<div class="eq">L<sub>p</sub> &lt; L<sub>b</sub> ≤ L<sub>r</sub>: M<sub>n</sub> = C<sub>b</sub>[M<sub>p</sub> − (M<sub>p</sub> − 0.7F<sub>y</sub>S<sub>x</sub>)(L<sub>b</sub> − L<sub>p</sub>)/(L<sub>r</sub> − L<sub>p</sub>)] ≤ M<sub>p</sub></div>' +
      '<div class="eq">L<sub>b</sub> &gt; L<sub>r</sub>: M<sub>n</sub> = F<sub>cr</sub>S<sub>x</sub> ≤ M<sub>p</sub>, F<sub>cr</sub> = [C<sub>b</sub>π²E/(L<sub>b</sub>/r<sub>ts</sub>)²]·√[1 + 0.078·(Jc/(S<sub>x</sub>h<sub>o</sub>))·(L<sub>b</sub>/r<sub>ts</sub>)²]</div>' +
      '<p>φ<sub>b</sub> = 0.90, Ω<sub>b</sub> = 1.67. Sections with noncompact or slender flanges (Section F3) are not covered, so check compactness first. C<sub>b</sub> = 1.0 is conservative. From Eq. F1-1, C<sub>b</sub> = 12.5M<sub>max</sub> / (2.5M<sub>max</sub> + 3M<sub>A</sub> + 4M<sub>B</sub> + 3M<sub>C</sub>).</p>'
  });

  add({
    id: 'st-cb', cat: C,
    title: 'Moment gradient factor Cb',
    desc: 'Lateral-torsional buckling modification factor from the moments at the quarter points of the unbraced segment.',
    keys: 'AISC F1 Cb moment gradient lateral torsional buckling modification factor',
    inputs: [
      { k: 'Mmax', label: 'Maximum moment in the segment M<sub>max</sub>', u: 'M', d: [200, 150] },
      { k: 'MA', label: 'Moment at the quarter point M<sub>A</sub>', u: 'M', d: [87.5, 65.625] },
      { k: 'MB', label: 'Moment at the midpoint M<sub>B</sub>', u: 'M', d: [150, 112.5] },
      { k: 'MC', label: 'Moment at the three-quarter point M<sub>C</sub>', u: 'M', d: [187.5, 140.625] }
    ],
    compute: function (v) {
      const m = Math.abs(v.Mmax), a = Math.abs(v.MA), b = Math.abs(v.MB), c = Math.abs(v.MC);
      if (!(m > 0)) return { warn: 'The maximum moment must not be zero.' };
      if (a > m * 1.0001 || b > m * 1.0001 || c > m * 1.0001) return { warn: 'M<sub>max</sub> must be at least as large as the other three moments (absolute values).' };
      return { out: [{ l: 'C<sub>b</sub>', v: 12.5 * m / (2.5 * m + 3 * a + 4 * b + 3 * c), unit: '', hi: 1 }],
        note: 'Absolute values of the moments are used. The example is half of a simply supported beam under uniform load, braced at midspan, which gives 1.30.' };
    },
    formula:
      '<p>' + ED + ', Eq. F1-1.</p>' +
      '<div class="eq">C<sub>b</sub> = 12.5M<sub>max</sub> / (2.5M<sub>max</sub> + 3M<sub>A</sub> + 4M<sub>B</sub> + 3M<sub>C</sub>)</div>' +
      '<p>All moments are absolute values within the unbraced segment. C<sub>b</sub> = 1.0 for uniform moment, 1.14 for a simply supported beam under uniform load with no bracing between the ends, and 1.67 for a segment with moment at one end and zero at the other.</p>'
  });

  add({
    id: 'st-shear', cat: C,
    title: 'Steel beam shear strength',
    desc: 'Web shear strength of an I-shape without stiffeners, with the web shear coefficient C<sub>v1</sub>.'.replace(/<[^>]+>/g, ''),
    keys: 'AISC G2 shear web Cv1 Vn LRFD ASD',
    inputs: [
      { k: 'ty', label: 'Member type', options: [['r', 'Rolled I-shape'], ['b', 'Built-up or other I-shape']] },
      { k: 'd', label: 'Overall depth d', u: 'mm', d: [457, 18] },
      { k: 'tw', label: 'Web thickness t<sub>w</sub>', u: 'mm', d: [9.02, 0.355] },
      { k: 'htw', label: 'Web slenderness h/t<sub>w</sub>', d: 45.2, unit: '' },
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [345, 50] }
    ],
    compute: function (v, sys) {
      if (!pos(v.d, v.tw, v.htw, v.Fy)) return { warn: 'All inputs must be greater than zero.' };
      const E = Es(sys), Aw = v.d * v.tw, kv = 5.34;
      let phi, om, Cv, cas;
      if (v.ty === 'r' && v.htw <= 2.24 * Math.sqrt(E / v.Fy)) { phi = 1.0; om = 1.5; Cv = 1; cas = 'G2.1(a): rolled I-shape with h/t<sub>w</sub> ≤ 2.24√(E/F<sub>y</sub>)'; }
      else {
        phi = 0.9; om = 1.67;
        const lim = 1.10 * Math.sqrt(kv * E / v.Fy);
        Cv = v.htw <= lim ? 1 : lim / v.htw;
        cas = 'G2.1(b): ' + (Cv === 1 ? 'h/t<sub>w</sub> ≤ 1.10√(k<sub>v</sub>E/F<sub>y</sub>)' : 'h/t<sub>w</sub> &gt; 1.10√(k<sub>v</sub>E/F<sub>y</sub>), web shear buckling reduces the strength');
      }
      const Vn = 0.6 * v.Fy * Aw * Cv / 1000;
      const res = { out: [
        { l: 'Web area A<sub>w</sub> = d·t<sub>w</sub>', v: Aw, u: 'Amm' },
        { l: 'Case', t: cas },
        { l: 'Web shear coefficient C<sub>v1</sub>', v: Cv, unit: '' }
      ].concat(trio('Shear', 'V<sub>n</sub>', Vn, phi, om, 'F', 1)) };
      if (v.htw > 260) res.warn = 'h/t<sub>w</sub> is above 260. Unstiffened webs this slender are outside the range of this check.';
      return res;
    },
    formula:
      '<p>' + ED + ', Section G2.1, webs without transverse stiffeners (k<sub>v</sub> = 5.34).</p>' +
      '<div class="eq">V<sub>n</sub> = 0.6F<sub>y</sub>A<sub>w</sub>C<sub>v1</sub>, A<sub>w</sub> = d·t<sub>w</sub></div>' +
      '<div class="eq">(a) Rolled I-shapes with h/t<sub>w</sub> ≤ 2.24√(E/F<sub>y</sub>): C<sub>v1</sub> = 1.0, φ<sub>v</sub> = 1.00, Ω<sub>v</sub> = 1.50</div>' +
      '<div class="eq">(b) Otherwise φ<sub>v</sub> = 0.90, Ω<sub>v</sub> = 1.67, and C<sub>v1</sub> = 1.0 when h/t<sub>w</sub> ≤ 1.10√(k<sub>v</sub>E/F<sub>y</sub>), else C<sub>v1</sub> = 1.10√(k<sub>v</sub>E/F<sub>y</sub>) / (h/t<sub>w</sub>)</div>' +
      '<p>h/t<sub>w</sub> is listed in the AISC Manual Table 1-1. Tension field action and stiffened webs are not covered.</p>'
  });

  add({
    id: 'st-combined', cat: C,
    title: 'Steel combined axial force and bending',
    desc: 'Interaction check for a doubly symmetric member under axial force and bending about one or both axes.',
    keys: 'AISC H1 interaction beam-column axial flexure combined LRFD ASD',
    inputs: [
      { k: 'Pr', label: 'Required axial strength P<sub>r</sub>', u: 'F', d: [1330, 300] },
      { k: 'Pc', label: 'Available axial strength P<sub>c</sub>', u: 'F', d: [2950, 663] },
      { k: 'Mrx', label: 'Required moment M<sub>rx</sub>', u: 'M', d: [160, 120] },
      { k: 'Mcx', label: 'Available moment M<sub>cx</sub>', u: 'M', d: [480, 356] },
      { k: 'Mry', label: 'Required moment M<sub>ry</sub>', u: 'M', d: [0, 0] },
      { k: 'Mcy', label: 'Available moment M<sub>cy</sub>', u: 'M', d: [220, 161] }
    ],
    compute: function (v) {
      if (!pos(v.Pc, v.Mcx, v.Mcy)) return { warn: 'The available strengths must be greater than zero.' };
      const p = Math.abs(v.Pr) / v.Pc, m = Math.abs(v.Mrx) / v.Mcx + Math.abs(v.Mry) / v.Mcy;
      const a = p >= 0.2, val = a ? p + 8 / 9 * m : p / 2 + m;
      return { out: [
        { l: 'P<sub>r</sub>/P<sub>c</sub>', v: p, unit: '' },
        { l: 'M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>', v: m, unit: '' },
        { l: 'Equation used', t: a ? 'H1-1a (P<sub>r</sub>/P<sub>c</sub> ≥ 0.2)' : 'H1-1b (P<sub>r</sub>/P<sub>c</sub> &lt; 0.2)' },
        { l: 'Interaction value', v: val, unit: '', hi: 1 },
        { l: 'Result', t: val <= 1 ? 'OK (≤ 1.0)' : 'Not adequate (&gt; 1.0)', hi: 1 }
      ] };
    },
    formula:
      '<p>' + ED + ', Section H1.1.</p>' +
      '<div class="eq">P<sub>r</sub>/P<sub>c</sub> ≥ 0.2: P<sub>r</sub>/P<sub>c</sub> + (8/9)(M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>) ≤ 1.0 (H1-1a)</div>' +
      '<div class="eq">P<sub>r</sub>/P<sub>c</sub> &lt; 0.2: P<sub>r</sub>/(2P<sub>c</sub>) + (M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>) ≤ 1.0 (H1-1b)</div>' +
      '<p>For LRFD use factored loads with P<sub>c</sub> = φP<sub>n</sub> and M<sub>c</sub> = φM<sub>n</sub>. For ASD use service loads with P<sub>c</sub> = P<sub>n</sub>/Ω and M<sub>c</sub> = M<sub>n</sub>/Ω. The required strengths must already include second-order effects (B<sub>1</sub> and B<sub>2</sub> amplification or a direct second-order analysis). This tool does not amplify them.</p>'
  });

  add({
    id: 'st-bolt', cat: C,
    title: 'Bolt strength: shear, bearing, and tearout',
    desc: 'Strength of high-strength bolts in a bearing-type connection: bolt shear, bearing and tearout on the connected part, and bolt tension.',
    keys: 'AISC J3 bolt A325 A490 shear bearing tearout tension connection group LRFD ASD',
    inputs: [
      { k: 'g', label: 'Bolt grade', options: [['A325', 'Group A (A325, F1852)'], ['A490', 'Group B (A490, F2280)']] },
      { k: 'th', label: 'Threads', options: [['N', 'Not excluded from shear planes (N)'], ['X', 'Excluded from shear planes (X)']] },
      { k: 'm', label: 'Shear planes', options: [['1', 'Single shear'], ['2', 'Double shear']] },
      { k: 'db', label: 'Bolt diameter d<sub>b</sub>', u: 'mm', d: [20, 0.75] },
      { k: 'n', label: 'Number of bolts', d: 4, unit: '' },
      { k: 't', label: 'Thickness of the connected part t', u: 'mm', d: [12, 0.5] },
      { k: 'Fu', label: 'Tensile strength of the connected part F<sub>u</sub>', u: 'sig', d: [400, 58] },
      { k: 'lc', label: 'Clear distance l<sub>c</sub> (hole edge to next hole or edge)', u: 'mm', d: [25, 1] }
    ],
    compute: function (v, sys) {
      if (!pos(v.db, v.n, v.t, v.Fu, v.lc)) return { warn: 'All inputs must be greater than zero.' };
      const us = sys === 'us';
      const tab = { A325: { N: us ? ksi(54) : 372, X: us ? ksi(68) : 469, T: us ? ksi(90) : 620 }, A490: { N: us ? ksi(68) : 469, X: us ? ksi(84) : 579, T: us ? ksi(113) : 780 } };
      const Fnv = tab[v.g][v.th], Fnt = tab[v.g].T, Ab = Math.PI * v.db * v.db / 4, m = parseFloat(v.m);
      const Rv = Fnv * Ab * m / 1000, Rb = 2.4 * v.db * v.t * v.Fu / 1000, Rt = 1.2 * v.lc * v.t * v.Fu / 1000;
      const R = Math.min(Rv, Rb, Rt);
      const gov = R === Rv ? 'Bolt shear' : (R === Rt ? 'Tearout' : 'Bearing');
      return { out: [
        { l: 'Bolt area A<sub>b</sub>', v: Ab, u: 'Amm' },
        { l: 'Nominal shear stress F<sub>nv</sub>', v: Fnv, u: 'sig' },
        { l: 'Bolt shear per bolt, nominal', v: Rv, u: 'F' },
        { l: 'Bearing per bolt, nominal', v: Rb, u: 'F' },
        { l: 'Tearout per bolt, nominal', v: Rt, u: 'F' },
        { l: 'Controlling limit state', t: gov },
        { l: 'Strength per bolt, LRFD φR<sub>n</sub> (φ = 0.75)', v: 0.75 * R, u: 'F', hi: 1 },
        { l: 'Strength per bolt, ASD R<sub>n</sub>/Ω (Ω = 2)', v: R / 2, u: 'F', hi: 1 },
        { l: 'Group of ' + fmt(v.n) + ' bolts, LRFD', v: 0.75 * R * v.n, u: 'F', hi: 1 },
        { l: 'Group of ' + fmt(v.n) + ' bolts, ASD', v: R * v.n / 2, u: 'F', hi: 1 },
        { l: 'Bolt tension per bolt, LRFD φF<sub>nt</sub>A<sub>b</sub>', v: 0.75 * Fnt * Ab / 1000, u: 'F' },
        { l: 'Bolt tension per bolt, ASD F<sub>nt</sub>A<sub>b</sub>/Ω', v: Fnt * Ab / 2000, u: 'F' }
      ], note: 'The group value assumes every bolt has the same clear distance. In a real connection, edge bolts and interior bolts have different l<sub>c</sub>, so check each and add them up.' };
    },
    formula:
      '<p>' + ED + ', Sections J3.6 and J3.10 (standard holes, deformation at the bolt hole at service load is a design consideration). φ = 0.75 and Ω = 2.00 for all three.</p>' +
      '<div class="eq">Bolt shear: R<sub>n</sub> = F<sub>nv</sub>A<sub>b</sub> per shear plane</div>' +
      '<div class="eq">Bearing: R<sub>n</sub> = 2.4·d<sub>b</sub>·t·F<sub>u</sub></div>' +
      '<div class="eq">Tearout: R<sub>n</sub> = 1.2·l<sub>c</sub>·t·F<sub>u</sub></div>' +
      '<div class="eq">Bolt tension: R<sub>n</sub> = F<sub>nt</sub>A<sub>b</sub></div>' +
      '<p>Table J3.2 stresses: Group A, F<sub>nv</sub> = 54 ksi (372 MPa) for N and 68 ksi (469 MPa) for X, F<sub>nt</sub> = 90 ksi (620 MPa). Group B, F<sub>nv</sub> = 68 ksi (469 MPa) for N and 84 ksi (579 MPa) for X, F<sub>nt</sub> = 113 ksi (780 MPa). A<sub>b</sub> is the nominal unthreaded body area. For double shear, check bearing and tearout on each ply with its own thickness and share of the load. Slip-critical strength, combined tension and shear, and long-joint reductions are not covered.</p>'
  });

  add({
    id: 'st-weld', cat: C,
    title: 'Fillet weld strength',
    desc: 'Strength of a fillet weld per unit length and in total, with the directional strength increase and an optional base metal shear check.',
    keys: 'AISC J2 fillet weld E70 throat electrode directional strength base metal LRFD ASD',
    inputs: [
      { k: 'w', label: 'Weld leg size w', u: 'mm', d: [6, 0.25] },
      { k: 'Lw', label: 'Total weld length L', u: 'mm', d: [250, 10] },
      { k: 'Fx', label: 'Electrode strength F<sub>EXX</sub>', u: 'sig', d: [480, 70] },
      { k: 'ang', label: 'Angle between the load and the weld axis θ', d: 0, unit: '°' },
      { k: 'bm', label: 'Base metal', options: [['n', 'Skip the base metal check'], ['y', 'Check base metal shear along the weld']] },
      { k: 't', label: 'Base metal thickness t', u: 'mm', d: [10, 0.375], show: function (v) { return v.bm === 'y'; } },
      { k: 'Fy', label: 'Base metal F<sub>y</sub>', u: 'sig', d: [250, 36], show: function (v) { return v.bm === 'y'; } },
      { k: 'Fu', label: 'Base metal F<sub>u</sub>', u: 'sig', d: [400, 58], show: function (v) { return v.bm === 'y'; } }
    ],
    compute: function (v, sys) {
      if (!pos(v.w, v.Lw, v.Fx)) return { warn: 'Weld size, length, and electrode strength must be greater than zero.' };
      if (!(v.ang >= 0 && v.ang <= 90)) return { warn: 'The load angle must be between 0° (along the weld) and 90° (across the weld).' };
      const te = 0.707 * v.w, Fnw = 0.6 * v.Fx * (1 + 0.5 * Math.pow(Math.sin(v.ang * Math.PI / 180), 1.5));
      const perMM = Fnw * te / 1000; // kN per mm
      const per = sys === 'us' ? perMM * 25.4 / 4.4482216 : perMM, pu = sys === 'us' ? 'kip/in' : 'kN/mm';
      const Rn = perMM * v.Lw;
      let out = [
        { l: 'Effective throat 0.707w', v: te, u: 'mm' },
        { l: 'Weld nominal stress F<sub>nw</sub>', v: Fnw, u: 'sig' },
        { l: 'Strength per unit length, nominal', v: per, unit: pu },
        { l: 'Strength per unit length, LRFD (φ = 0.75)', v: 0.75 * per, unit: pu, hi: 1 },
        { l: 'Strength per unit length, ASD (Ω = 2)', v: per / 2, unit: pu, hi: 1 },
        { l: 'Weld total, LRFD φR<sub>n</sub>', v: 0.75 * Rn, u: 'F', hi: 1 },
        { l: 'Weld total, ASD R<sub>n</sub>/Ω', v: Rn / 2, u: 'F', hi: 1 }
      ];
      const res = { out: out };
      if (v.bm === 'y') {
        if (!pos(v.t, v.Fy, v.Fu)) return { warn: 'Base metal thickness and strengths must be greater than zero.' };
        const Ry = 0.6 * v.Fy * v.t * v.Lw / 1000, Rr = 0.6 * v.Fu * v.t * v.Lw / 1000;
        out.push({ l: 'Base metal shear yielding, LRFD (φ = 1.00)', v: Ry, u: 'F' }, { l: 'Base metal shear yielding, ASD (Ω = 1.50)', v: Ry / 1.5, u: 'F' },
          { l: 'Base metal shear rupture, LRFD (φ = 0.75)', v: 0.75 * Rr, u: 'F' }, { l: 'Base metal shear rupture, ASD (Ω = 2.00)', v: Rr / 2, u: 'F' },
          { l: 'Governing, LRFD', v: Math.min(0.75 * Rn, Ry, 0.75 * Rr), u: 'F', hi: 1 }, { l: 'Governing, ASD', v: Math.min(Rn / 2, Ry / 1.5, Rr / 2), u: 'F', hi: 1 });
      }
      if (v.Lw < 4 * v.w) res.warn = 'The weld is shorter than four times its leg size. AISC J2.2b then limits the effective size to one quarter of the length.';
      return res;
    },
    formula:
      '<p>' + ED + ', Section J2.4 and Table J2.5. Equal-leg fillet weld, effective throat 0.707w.</p>' +
      '<div class="eq">R<sub>n</sub> = F<sub>nw</sub>A<sub>we</sub>, F<sub>nw</sub> = 0.60F<sub>EXX</sub>(1.0 + 0.50·sin<sup>1.5</sup>θ), A<sub>we</sub> = 0.707·w·L</div>' +
      '<div class="eq">φ = 0.75, Ω = 2.00</div>' +
      '<div class="eq">Base metal (J4.2): shear yielding R<sub>n</sub> = 0.60F<sub>y</sub>·t·L (φ = 1.00, Ω = 1.50), shear rupture R<sub>n</sub> = 0.60F<sub>u</sub>·t·L (φ = 0.75, Ω = 2.00)</div>' +
      '<p>θ = 0° is a longitudinal weld (load along the weld) and θ = 90° is a transverse weld, which is 50% stronger. Use θ = 0° when longitudinal and transverse welds share a load unless you apply Section J2.4(b)(2). For E70 electrodes with θ = 0° the LRFD strength is 1.392 kip/in for each sixteenth of an inch of leg size. Minimum and maximum weld sizes (Table J2.4 and J2.2b) and the length reduction for long end-loaded welds are not checked.</p>'
  });

  add({
    id: 'st-compact', cat: C,
    title: 'Local buckling check for I-shapes',
    desc: 'Classify the flange and web of a rolled I-shape as compact, noncompact, or slender for flexure, and as slender or not for compression.',
    keys: 'AISC B4 compact noncompact slender width thickness ratio lambda flange web local buckling',
    inputs: [
      { k: 'bf', label: 'Flange width b<sub>f</sub>', u: 'mm', d: [190, 7.5] },
      { k: 'tf', label: 'Flange thickness t<sub>f</sub>', u: 'mm', d: [14.5, 0.57] },
      { k: 'htw', label: 'Web slenderness h/t<sub>w</sub>', d: 45.2, unit: '' },
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [345, 50] }
    ],
    compute: function (v, sys) {
      if (!pos(v.bf, v.tf, v.htw, v.Fy)) return { warn: 'All inputs must be greater than zero.' };
      const r = Math.sqrt(Es(sys) / v.Fy), lf = v.bf / (2 * v.tf);
      const cls = function (l, p, q) { return l <= p ? 'Compact' : (l <= q ? 'Noncompact' : 'Slender'); };
      return { out: [
        { l: 'Flange b<sub>f</sub>/(2t<sub>f</sub>)', v: lf, unit: '' },
        { l: 'Flange limits for flexure λ<sub>p</sub>, λ<sub>r</sub>', t: fmt(0.38 * r) + ', ' + fmt(1.0 * r) },
        { l: 'Flange in flexure', t: cls(lf, 0.38 * r, 1.0 * r), hi: 1 },
        { l: 'Web h/t<sub>w</sub>', v: v.htw, unit: '' },
        { l: 'Web limits for flexure λ<sub>p</sub>, λ<sub>r</sub>', t: fmt(3.76 * r) + ', ' + fmt(5.70 * r) },
        { l: 'Web in flexure', t: cls(v.htw, 3.76 * r, 5.70 * r), hi: 1 },
        { l: 'Flange limit for compression λ<sub>r</sub>', v: 0.56 * r, unit: '' },
        { l: 'Flange in compression', t: lf <= 0.56 * r ? 'Nonslender' : 'Slender', hi: 1 },
        { l: 'Web limit for compression λ<sub>r</sub>', v: 1.49 * r, unit: '' },
        { l: 'Web in compression', t: v.htw <= 1.49 * r ? 'Nonslender' : 'Slender', hi: 1 }
      ], note: 'A slender element in compression means Section E7 applies and the column tool on this site overstates the strength. Many deep beam shapes have webs that are slender for pure compression.' };
    },
    formula:
      '<p>' + ED + ', Tables B4.1a and B4.1b, rolled I-shapes.</p>' +
      '<div class="eq">Flexure, flange: λ = b<sub>f</sub>/(2t<sub>f</sub>), λ<sub>p</sub> = 0.38√(E/F<sub>y</sub>), λ<sub>r</sub> = 1.0√(E/F<sub>y</sub>)</div>' +
      '<div class="eq">Flexure, web: λ = h/t<sub>w</sub>, λ<sub>p</sub> = 3.76√(E/F<sub>y</sub>), λ<sub>r</sub> = 5.70√(E/F<sub>y</sub>)</div>' +
      '<div class="eq">Compression, flange: λ<sub>r</sub> = 0.56√(E/F<sub>y</sub>). Compression, web: λ<sub>r</sub> = 1.49√(E/F<sub>y</sub>)</div>' +
      '<p>λ ≤ λ<sub>p</sub> is compact, λ<sub>p</sub> &lt; λ ≤ λ<sub>r</sub> is noncompact, and λ &gt; λ<sub>r</sub> is slender. h/t<sub>w</sub> is listed in the AISC Manual Table 1-1 (h is the clear distance between flanges less the fillets). Built-up shapes use different flange limits and are not covered.</p>'
  });

  add({
    id: 'st-defl', cat: C,
    title: 'Steel beam deflection check',
    desc: 'Midspan deflection of a simply supported beam under uniform service load compared with a span ratio limit, and the moment of inertia needed to meet it.',
    keys: 'serviceability deflection limit L/360 L/240 live load required moment of inertia',
    inputs: [
      { k: 'L', label: 'Span L', u: 'L', d: [9, 30] },
      { k: 'w', label: 'Uniform service load w', u: 'w', d: [15, 1] },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'I', label: 'Moment of inertia I<sub>x</sub>', u: 'I', d: [333, 800] },
      { k: 'lim', label: 'Deflection limit', options: [['360', 'L/360 (floor live load)'], ['240', 'L/240 (total load or roof live load)'], ['180', 'L/180'], ['480', 'L/480'], ['600', 'L/600']] }
    ],
    compute: function (v) {
      if (!pos(v.L, v.w, v.E, v.I)) return { warn: 'All inputs must be greater than zero.' };
      const n = parseFloat(v.lim), d = 5 * v.w * Math.pow(v.L, 4) / (384 * v.E * v.I) * 1000, allow = v.L * 1000 / n;
      return { out: [
        { l: 'Midspan deflection δ', v: d, u: 'mm', hi: 1 },
        { l: 'Deflection ratio', t: 'L / ' + fmt(v.L * 1000 / d) },
        { l: 'Allowable deflection L/' + n, v: allow, u: 'mm' },
        { l: 'Result', t: d <= allow ? 'OK' : 'Exceeds the limit', hi: 1 },
        { l: 'Required I<sub>x</sub> to meet the limit', v: v.I * d / allow, u: 'I' }
      ] };
    },
    formula:
      '<div class="eq">δ = 5wL⁴ / (384EI), required I = 5wL³·n / (384E) for a limit of L/n</div>' +
      '<p>Simply supported span with a uniform load over the full length. Use service (unfactored) loads: live load alone for L/360, dead plus live for L/240. ' + ED + ' Chapter L leaves the limits to the applicable building code; these ratios are the usual IBC Table 1604.3 values.</p>'
  });

  add({
    id: 'st-baseplate', cat: C,
    title: 'Column base plate (axial load)',
    desc: 'Concrete bearing check and required thickness for a base plate under a concentric axial compression load from a W-shape column.',
    keys: 'AISC J8 base plate bearing concrete design guide 1 thickness column footing',
    inputs: [
      { k: 'meth', label: 'Method', options: [['L', 'LRFD (P is the factored load)'], ['A', 'ASD (P is the service load)']] },
      { k: 'P', label: 'Axial compression P', u: 'F', d: [1300, 300] },
      { k: 'd', label: 'Column depth d', u: 'mm', d: [253, 9.98] },
      { k: 'bf', label: 'Column flange width b<sub>f</sub>', u: 'mm', d: [254, 10] },
      { k: 'N', label: 'Plate length N (parallel to the web)', u: 'mm', d: [360, 14] },
      { k: 'B', label: 'Plate width B (parallel to the flanges)', u: 'mm', d: [360, 14] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'sig', d: [21, 3] },
      { k: 'Fy', label: 'Plate yield stress F<sub>y</sub>', u: 'sig', d: [250, 36] },
      { k: 'ar', label: 'Support area ratio A₂/A₁ (1 to 4)', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!pos(v.P, v.d, v.bf, v.N, v.B, v.fc, v.Fy)) return { warn: 'All inputs must be greater than zero.' };
      if (!(v.ar >= 1)) return { warn: 'A₂/A₁ must be at least 1.' };
      const lr = v.meth === 'L', A1 = v.B * v.N;
      const Pp = 0.85 * v.fc * A1 * Math.min(Math.sqrt(v.ar), 2) / 1000;
      const avail = lr ? 0.65 * Pp : Pp / 2.31;
      const m = (v.N - 0.95 * v.d) / 2, n = (v.B - 0.8 * v.bf) / 2, ln = Math.sqrt(v.d * v.bf) / 4;
      const l = Math.max(m, n, ln);
      const t = l * Math.sqrt((lr ? 2 : 3.34) * v.P * 1000 / ((lr ? 0.9 : 1) * v.Fy * A1));
      const res = { out: [
        { l: 'Plate area A₁ = B·N', v: A1, u: 'Amm' },
        { l: 'Nominal bearing strength P<sub>p</sub>', v: Pp, u: 'F' },
        { l: lr ? 'Available bearing strength φP<sub>p</sub> (φ = 0.65)' : 'Available bearing strength P<sub>p</sub>/Ω (Ω = 2.31)', v: avail, u: 'F', hi: 1 },
        { l: 'Bearing check', t: v.P <= avail ? 'OK' : 'Plate area is too small', hi: 1 },
        { l: 'Cantilever m = (N − 0.95d)/2', v: m, u: 'mm' },
        { l: 'Cantilever n = (B − 0.8b<sub>f</sub>)/2', v: n, u: 'mm' },
        { l: "λn' with λ = 1", v: ln, u: 'mm' },
        { l: 'Critical cantilever l', v: l, u: 'mm' },
        { l: 'Required plate thickness t<sub>min</sub>', v: t, u: 'mm', hi: 1 }
      ] };
      if (m < 0 || n < 0) res.warn = 'The plate is smaller than the column footprint in one direction. Check N and B.';
      return res;
    },
    formula:
      '<p>' + ED + ', Section J8, with the plate thickness method of AISC Design Guide 1 (second edition).</p>' +
      "<div class=\"eq\">P<sub>p</sub> = 0.85f'<sub>c</sub>A₁·√(A₂/A₁), with √(A₂/A₁) ≤ 2, φ<sub>c</sub> = 0.65, Ω<sub>c</sub> = 2.31</div>" +
      "<div class=\"eq\">m = (N − 0.95d)/2, n = (B − 0.8b<sub>f</sub>)/2, λn' = λ·√(d·b<sub>f</sub>)/4, l = max(m, n, λn')</div>" +
      '<div class="eq">LRFD: t<sub>min</sub> = l·√[2P<sub>u</sub> / (0.9F<sub>y</sub>BN)]. ASD: t<sub>min</sub> = l·√[3.33P<sub>a</sub> / (F<sub>y</sub>BN)]</div>' +
      '<p>λ is taken as 1.0, which is conservative. Concentric axial compression only: no moment, uplift, shear, or anchor rod design. A₂ is the area of the concrete support that is geometrically similar to and concentric with the plate.</p>'
  });

  add({
    id: 'st-select', cat: C,
    title: 'Beam selection by plastic modulus',
    desc: 'Required Z<sub>x</sub> for a moment and the lightest W-shapes from this site\'s table that provide it, for a fully braced beam.'.replace(/<[^>]+>/g, ''),
    keys: 'AISC beam design select lightest W shape required Zx plastic section modulus',
    inputs: [
      { k: 'meth', label: 'Method', options: [['L', 'LRFD (M is the factored moment)'], ['A', 'ASD (M is the service moment)']] },
      { k: 'Mr', label: 'Required moment M', u: 'M', d: [400, 300] },
      { k: 'Fy', label: 'Yield stress F<sub>y</sub>', u: 'sig', d: [345, 50] }
    ],
    compute: function (v, sys) {
      if (!pos(v.Mr, v.Fy)) return { warn: 'Moment and F<sub>y</sub> must be greater than zero.' };
      const lr = v.meth === 'L';
      const Zreq = (lr ? v.Mr / 0.9 : v.Mr * 1.67) * 1e6 / v.Fy / 1e3; // ×10³ mm³
      const lam = 0.38 * Math.sqrt(Es(sys) / v.Fy);
      const ok = SHAPES.filter(function (s) { return s.Zx * 16.387064 >= Zreq; }).sort(function (a, b) { return a.wt - b.wt || a.d - b.d; }).slice(0, 6);
      const out = [{ l: 'Required Z<sub>x</sub>', v: Zreq, u: 'S', hi: 1 }];
      if (!ok.length) return { out: out, warn: 'No shape in this site\'s table is large enough. Look in the AISC Manual Table 3-2.' };
      out.push({ l: 'Lightest shape in the table', t: ok[0].name, hi: 1 });
      const us = sys === 'us';
      const rows = ok.map(function (s) {
        const Mp = v.Fy * s.Zx * 16.387064 / 1e3; // kN·m
        const av = lr ? 0.9 * Mp : Mp / 1.67;
        return [s.name, fmt(s.wt), fmt(us ? s.Zx : s.Zx * 16.387064), fmt(us ? av / 1.3558179 : av), s.bf / (2 * s.tf) <= lam ? 'Compact' : 'Not compact'];
      });
      return { out: out, html: CE.tbl(['Shape', 'Weight (lb/ft)', 'Z<sub>x</sub> (' + CE.ul('S', sys) + ')', (lr ? 'φM<sub>p</sub>' : 'M<sub>p</sub>/Ω') + ' (' + CE.ul('M', sys) + ')', 'Flange'], rows, 1),
        note: 'Only the ' + SHAPES.length + ' shapes on the W-shapes page are searched, so the AISC Manual may list a lighter one. A shape marked "Not compact" has a noncompact flange at this F<sub>y</sub>, and its strength is a little below the value shown (Section F3).' };
    },
    formula:
      '<p>' + ED + ', Section F2.1 (yielding), for a compact shape with full lateral bracing (L<sub>b</sub> ≤ L<sub>p</sub>).</p>' +
      '<div class="eq">LRFD: Z<sub>x,req</sub> = M<sub>u</sub> / (0.90F<sub>y</sub>). ASD: Z<sub>x,req</sub> = 1.67M<sub>a</sub> / F<sub>y</sub></div>' +
      '<p>Add the beam self-weight moment and recheck. Then check the unbraced length with the flexural strength tool, shear, and deflection.</p>'
  });

  add({
    id: 'st-wshapes', cat: C,
    title: 'W-shape properties',
    desc: 'Dimensions and section properties for a selection of common W-shapes, W8 to W36.',
    keys: 'AISC wide flange W shape table section properties Ix Sx Zx rx ry area depth',
    html: function (sys) {
      const us = sys === 'us';
      const c = function (x, f) { return fmt(us ? x : x * f); };
      const rows = SHAPES.map(function (s) {
        return [s.name, c(s.d, 25.4), c(s.bf, 25.4), c(s.tf, 25.4), c(s.tw, 25.4), c(s.A, 645.16), c(s.Ix, 0.41623143), c(s.Sx, 16.387064), c(s.Zx, 16.387064), c(s.rx, 25.4), c(s.Iy, 0.41623143), c(s.ry, 25.4)];
      });
      const L = us ? 'in' : 'mm', A = us ? 'in²' : 'mm²', I = us ? 'in⁴' : '×10⁶ mm⁴', S = us ? 'in³' : '×10³ mm³';
      return CE.tbl(['Shape', 'd (' + L + ')', 'b<sub>f</sub> (' + L + ')', 't<sub>f</sub> (' + L + ')', 't<sub>w</sub> (' + L + ')', 'A (' + A + ')',
        'I<sub>x</sub> (' + I + ')', 'S<sub>x</sub> (' + S + ')', 'Z<sub>x</sub> (' + S + ')', 'r<sub>x</sub> (' + L + ')', 'I<sub>y</sub> (' + I + ')', 'r<sub>y</sub> (' + L + ')'], rows, 1) +
        '<p class="note">Shape names are the US designations (nominal depth in inches by weight in lb/ft). ' +
        (us ? '' : 'SI values are converted from the US table, so they differ slightly from the rounded metric designations. ') +
        'This is a short list of ' + SHAPES.length + ' shapes. The values were entered from memory, not copied from the AISC publication. Each row was checked for internal consistency (area and moments of inertia against the dimensions, S = 2I/d, r = √(I/A)), but confirm any value you use against the AISC Steel Construction Manual, Table 1-1, which also lists r<sub>ts</sub>, J, h<sub>o</sub>, and h/t<sub>w</sub>. W12x65 and W14x90 have noncompact flanges at F<sub>y</sub> = 50 ksi.</p>';
    }
  });
})();
