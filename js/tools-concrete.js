// Concrete design: ACI 318-19 reinforced concrete calculators.
// Internal units are N, mm, and MPa. Code equations use the US (psi) form in US mode and the
// SI (MPa) form in SI mode, so results match hand calculations done in either system.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt;
  const C = 'Concrete design';
  const PSI = 0.0068947573; // MPa per psi
  const IN = 25.4;

  // coefficient × √f'c as a stress in MPa, using the US or SI coefficient.
  function sf(fc, sys, cUS, cSI) { return sys === 'us' ? cUS * Math.sqrt(fc / PSI) * PSI : cSI * Math.sqrt(fc); }
  function beta1(fc, sys) {
    if (sys === 'us') { const p = fc / PSI; return p <= 4000 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (p - 4000) / 1000); }
    return fc <= 28 ? 0.85 : Math.max(0.65, 0.85 - 0.05 * (fc - 28) / 7);
  }
  function Es(sys) { return sys === 'us' ? 29000 * 6.8947573 : 200000; }
  function Ec(fc, sys) { return sys === 'us' ? 57000 * Math.sqrt(fc / PSI) * PSI : 4700 * Math.sqrt(fc); }
  function phiOf(et, ety, spiral) {
    const lo = spiral ? 0.75 : 0.65;
    return et >= ety + 0.003 ? 0.9 : (et <= ety ? lo : lo + (0.9 - lo) * (et - ety) / 0.003);
  }
  function asMinBeam(fc, fy, b, d, sys) {
    if (sys === 'us') return Math.max(3 * Math.sqrt(fc / PSI), 200) / (fy / PSI) * b * d;
    return Math.max(0.25 * Math.sqrt(fc), 1.4) / fy * b * d;
  }
  // Steel area for a factored moment Mu (N·mm) on a rectangular section. NaN when the section is too small.
  function flexAs(Mu, b, d, fc, fy, phi) {
    const Rn = Mu / (phi * b * d * d), k = 1 - 2 * Rn / (0.85 * fc);
    if (k < 0) return NaN;
    return 0.85 * fc / fy * (1 - Math.sqrt(k)) * b * d;
  }
  function sectionType(et, ety) { return et >= ety + 0.003 ? 'Tension-controlled' : (et <= ety ? 'Compression-controlled' : 'Transition'); }

  // ASTM A615 bars: [US name, metric name, diameter (in), area (in²), weight (lb/ft)]
  const BARS = [
    ['#3', 'No. 10', 0.375, 0.11, 0.376], ['#4', 'No. 13', 0.500, 0.20, 0.668], ['#5', 'No. 16', 0.625, 0.31, 1.043],
    ['#6', 'No. 19', 0.750, 0.44, 1.502], ['#7', 'No. 22', 0.875, 0.60, 2.044], ['#8', 'No. 25', 1.000, 0.79, 2.670],
    ['#9', 'No. 29', 1.128, 1.00, 3.400], ['#10', 'No. 32', 1.270, 1.27, 4.303], ['#11', 'No. 36', 1.410, 1.56, 5.313],
    ['#14', 'No. 43', 1.693, 2.25, 7.650], ['#18', 'No. 57', 2.257, 4.00, 13.600]
  ];
  const barOpts = function (from, to) {
    return BARS.slice(from, to).map(function (b, i) { return [String(from + i), b[0] + ' (' + b[1] + ')']; });
  };
  const barName = function (b, sys) { return sys === 'us' ? b[0] : b[1]; };
  const ACI = 'ACI 318-19';

  // ---- 1. Required flexural steel ----
  add({
    id: 'rc-design', cat: C,
    title: 'Beam flexural design: required steel',
    desc: 'Required tension steel for a factored moment on a rectangular section, with minimum steel, strain check, and bar options (ACI 318-19).',
    keys: 'ACI 318 Mu As required reinforcement ratio rho Rn beam design rebar',
    inputs: [
      { k: 'Mu', label: 'Factored moment M<sub>u</sub>', u: 'M', d: [260, 194.71] },
      { k: 'b', label: 'Width b', u: 'mm', d: [300, 12] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [500, 20] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] }
    ],
    compute: function (v, sys) {
      if (!(v.Mu > 0 && v.b > 0 && v.d > 0 && v.fc > 0 && v.fy > 0)) return { warn: 'All inputs must be greater than zero.' };
      const Mu = v.Mu * 1e6, Rn = Mu / (0.9 * v.b * v.d * v.d);
      const As = flexAs(Mu, v.b, v.d, v.fc, v.fy, 0.9);
      if (!isFinite(As)) return { out: [{ l: 'R<sub>n</sub> = M<sub>u</sub> / (φbd²)', v: Rn, u: 'fcp' }], warn: 'The section is too small for this moment as a singly reinforced beam. Increase b or d, or add compression steel.' };
      const Amin = asMinBeam(v.fc, v.fy, v.b, v.d, sys), use = Math.max(As, Amin);
      const b1 = beta1(v.fc, sys), a = As * v.fy / (0.85 * v.fc * v.b), c = a / b1;
      const et = 0.003 * (v.d - c) / c, ety = v.fy / Es(sys);
      const res = { out: [
        { l: 'R<sub>n</sub> = M<sub>u</sub> / (φbd²)', v: Rn, u: 'fcp' },
        { l: 'Required steel ratio ρ', v: As / (v.b * v.d), unit: '' },
        { l: 'Steel required for strength A<sub>s</sub>', v: As, u: 'Amm', hi: 1 },
        { l: 'Minimum steel A<sub>s,min</sub>', v: Amin, u: 'Amm' },
        { l: 'Steel to provide (larger of the two)', v: use, u: 'Amm', hi: 1 },
        { l: 'Stress block depth a', v: a, u: 'mm' },
        { l: 'Neutral axis depth c', v: c, u: 'mm' },
        { l: 'Steel strain ε<sub>t</sub>', v: et, unit: '' },
        { l: 'Section type', t: sectionType(et, ety) }
      ] };
      const rows = BARS.slice(1, 9).map(function (bar) {
        const Ab = bar[3] * 645.16, n = Math.max(2, Math.ceil(use / Ab - 1e-9));
        return [barName(bar, sys), n, fmt(CE.fromSI(n * Ab, 'Amm', sys))];
      });
      res.html = CE.tbl(['Bar size', 'Bars needed', 'Area provided (' + CE.ul('Amm', sys) + ')'], rows);
      if (et < ety + 0.003) res.warn = 'The section is not tension-controlled, so φ = 0.90 does not apply and the result is not valid. Enlarge the section or add compression steel.';
      res.note = 'Bar counts are based on area only (at least 2 bars). Check that the bars fit in the width with the required cover and spacing.';
      return res;
    },
    formula:
      "<div class=\"eq\">R<sub>n</sub> = M<sub>u</sub> / (φbd²), ρ = (0.85f'<sub>c</sub>/f<sub>y</sub>)·[1 − √(1 − 2R<sub>n</sub> / (0.85f'<sub>c</sub>))], A<sub>s</sub> = ρbd</div>" +
      "<p>" + ACI + ", rectangular stress block (22.2.2.4). φ = 0.90 is assumed, which needs ε<sub>t</sub> ≥ ε<sub>ty</sub> + 0.003 (21.2.2). The tool checks this and warns if it is not met.</p>" +
      "<p>A<sub>s,min</sub> (9.6.1.2) is the larger of 3√f'<sub>c</sub>/f<sub>y</sub> and 200/f<sub>y</sub> times b<sub>w</sub>d in psi (0.25√f'<sub>c</sub>/f<sub>y</sub> and 1.4/f<sub>y</sub> in MPa). Singly reinforced, one layer of steel, d taken as d<sub>t</sub>.</p>"
  });

  // ---- 2. Doubly reinforced beam ----
  add({
    id: 'rc-doubly', cat: C,
    title: 'Doubly reinforced beam strength',
    desc: 'Moment strength of a rectangular beam with tension and compression steel. The compression steel stress is solved from strain compatibility (ACI 318-19).',
    keys: "ACI 318 compression steel A's doubly reinforced strain compatibility phi Mn",
    inputs: [
      { k: 'b', label: 'Width b', u: 'mm', d: [300, 12] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [500, 20] },
      { k: 'dp', label: "Depth to compression steel d'", u: 'mm', d: [65, 2.5] },
      { k: 'As', label: 'Tension steel A<sub>s</sub>', u: 'Amm', d: [2600, 4] },
      { k: 'Asp', label: "Compression steel A'<sub>s</sub>", u: 'Amm', d: [650, 1] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] }
    ],
    compute: function (v, sys) {
      if (!(v.b > 0 && v.d > 0 && v.dp > 0 && v.As > 0 && v.Asp >= 0 && v.fc > 0 && v.fy > 0)) return { warn: 'Dimensions, A<sub>s</sub>, and strengths must be greater than zero.' };
      if (v.dp >= v.d) return { warn: "d' must be less than d." };
      const E = Es(sys), b1 = beta1(v.fc, sys), ety = v.fy / E;
      const fsp = function (c) { return Math.max(-v.fy, Math.min(v.fy, E * 0.003 * (c - v.dp) / c)); };
      // Compression steel force, net of the concrete it displaces when it sits inside the stress block.
      const Cs = function (c) { const f = fsp(c); return v.Asp * (f - (b1 * c > v.dp && f > 0 ? 0.85 * v.fc : 0)); };
      const Cc = function (c) { return 0.85 * v.fc * b1 * c * v.b; };
      const c = CE.bisect(function (x) { return Cc(x) + Cs(x) - v.As * v.fy; }, v.d * 1e-4, v.d);
      if (!isFinite(c)) return { warn: 'No neutral axis found above the tension steel. The beam is far over-reinforced; reduce A<sub>s</sub> or enlarge the section.' };
      const a = b1 * c, f = fsp(c), et = 0.003 * (v.d - c) / c, phi = phiOf(et, ety);
      const Mn = (Cc(c) * (v.d - a / 2) + Cs(c) * (v.d - v.dp)) / 1e6;
      const res = { out: [
        { l: 'Neutral axis depth c', v: c, u: 'mm' },
        { l: 'Stress block depth a', v: a, u: 'mm' },
        { l: "Compression steel stress f'<sub>s</sub>", v: f, u: 'sig' },
        { l: 'Compression steel', t: f >= v.fy * 0.9999 ? 'Yields' : (f > 0 ? 'Does not yield' : 'In tension (above its level the section is cracked)') },
        { l: 'Tension steel strain ε<sub>t</sub>', v: et, unit: '' },
        { l: 'Section type', t: sectionType(et, ety) },
        { l: 'Strength reduction factor φ', v: phi, unit: '' },
        { l: 'Nominal strength M<sub>n</sub>', v: Mn, u: 'M' },
        { l: 'Design strength φM<sub>n</sub>', v: phi * Mn, u: 'M', hi: 1 }
      ] };
      if (et < ety) res.warn = 'The tension steel does not yield, so the result (which assumes f<sub>s</sub> = f<sub>y</sub>) overstates the strength. Reduce A<sub>s</sub> or add compression steel.';
      return res;
    },
    formula:
      "<div class=\"eq\">0.85f'<sub>c</sub>β₁cb + A'<sub>s</sub>(f'<sub>s</sub> − 0.85f'<sub>c</sub>) = A<sub>s</sub>f<sub>y</sub>, f'<sub>s</sub> = E<sub>s</sub>·0.003(c − d')/c ≤ f<sub>y</sub></div>" +
      "<div class=\"eq\">M<sub>n</sub> = 0.85f'<sub>c</sub>ab(d − a/2) + A'<sub>s</sub>(f'<sub>s</sub> − 0.85f'<sub>c</sub>)(d − d')</div>" +
      "<p>" + ACI + " strain compatibility with ε<sub>cu</sub> = 0.003. The neutral axis is found by bisection, so it does not matter whether the compression steel yields. The concrete displaced by the compression bars is subtracted (the 0.85f'<sub>c</sub> term); some textbooks ignore it, which changes the answer by about 1%. φ follows 21.2.2 for tied members. E<sub>s</sub> = 29,000 ksi (200 GPa).</p>"
  });

  // ---- 3. T-beam ----
  add({
    id: 'rc-tbeam', cat: C,
    title: 'T-beam flexural strength',
    desc: 'Moment strength of a T-beam in positive bending, with the stress block in the flange or extending into the web (ACI 318-19).',
    keys: 'ACI 318 flange web effective width T section phi Mn',
    inputs: [
      { k: 'bf', label: 'Effective flange width b<sub>f</sub>', u: 'mm', d: [750, 30] },
      { k: 'hf', label: 'Flange thickness h<sub>f</sub>', u: 'mm', d: [100, 4] },
      { k: 'bw', label: 'Web width b<sub>w</sub>', u: 'mm', d: [300, 12] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [600, 24] },
      { k: 'As', label: 'Tension steel A<sub>s</sub>', u: 'Amm', d: [3000, 6] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] }
    ],
    compute: function (v, sys) {
      if (!(v.bf > 0 && v.hf > 0 && v.bw > 0 && v.d > 0 && v.As > 0 && v.fc > 0 && v.fy > 0)) return { warn: 'All inputs must be greater than zero.' };
      if (v.bf < v.bw) return { warn: 'The flange width cannot be less than the web width.' };
      if (v.hf >= v.d) return { warn: 'The flange thickness must be less than d.' };
      const b1 = beta1(v.fc, sys), T = v.As * v.fy;
      let a = T / (0.85 * v.fc * v.bf), Mn, where, Cf = 0;
      if (a <= v.hf) { Mn = T * (v.d - a / 2); where = 'In the flange (acts as a rectangular beam of width b<sub>f</sub>)'; }
      else {
        Cf = 0.85 * v.fc * (v.bf - v.bw) * v.hf;
        a = (T - Cf) / (0.85 * v.fc * v.bw);
        Mn = Cf * (v.d - v.hf / 2) + (T - Cf) * (v.d - a / 2);
        where = 'In the web (true T-beam behavior)';
      }
      const c = a / b1, et = 0.003 * (v.d - c) / c, ety = v.fy / Es(sys), phi = phiOf(et, ety);
      const res = { out: [
        { l: 'Stress block depth a', v: a, u: 'mm' },
        { l: 'Stress block location', t: where },
        { l: 'Flange overhang force C<sub>f</sub>', v: Cf / 1000, u: 'F' },
        { l: 'Neutral axis depth c', v: c, u: 'mm' },
        { l: 'Steel strain ε<sub>t</sub>', v: et, unit: '' },
        { l: 'Section type', t: sectionType(et, ety) },
        { l: 'Strength reduction factor φ', v: phi, unit: '' },
        { l: 'Nominal strength M<sub>n</sub>', v: Mn / 1e6, u: 'M' },
        { l: 'Design strength φM<sub>n</sub>', v: phi * Mn / 1e6, u: 'M', hi: 1 },
        { l: 'Minimum steel A<sub>s,min</sub> (based on b<sub>w</sub>)', v: asMinBeam(v.fc, v.fy, v.bw, v.d, sys), u: 'Amm' }
      ] };
      if (c >= v.d || et < ety) res.warn = 'The steel does not yield, so the result overstates the strength. Reduce A<sub>s</sub> or enlarge the section.';
      return res;
    },
    formula:
      "<p>First try a = A<sub>s</sub>f<sub>y</sub> / (0.85f'<sub>c</sub>b<sub>f</sub>). If a ≤ h<sub>f</sub>:</p><div class=\"eq\">M<sub>n</sub> = A<sub>s</sub>f<sub>y</sub>(d − a/2)</div>" +
      "<p>Otherwise the flange overhangs and the web are treated separately:</p>" +
      "<div class=\"eq\">C<sub>f</sub> = 0.85f'<sub>c</sub>(b<sub>f</sub> − b<sub>w</sub>)h<sub>f</sub>, a = (A<sub>s</sub>f<sub>y</sub> − C<sub>f</sub>) / (0.85f'<sub>c</sub>b<sub>w</sub>)</div>" +
      "<div class=\"eq\">M<sub>n</sub> = C<sub>f</sub>(d − h<sub>f</sub>/2) + (A<sub>s</sub>f<sub>y</sub> − C<sub>f</sub>)(d − a/2)</div>" +
      "<p>" + ACI + ". Enter the effective flange width yourself. For an interior beam, 6.3.2.1 limits each overhang to the least of 8h<sub>f</sub>, half the clear distance to the next web, and one eighth of the clear span. Positive bending only (flange in compression).</p>"
  });

  // ---- 4. Beam shear ----
  add({
    id: 'rc-shear', cat: C,
    title: 'Beam shear and stirrup spacing',
    desc: 'Concrete shear strength, required stirrup spacing, and the maximum spacing limits for a beam with vertical stirrups (ACI 318-19).',
    keys: 'ACI 318 Vc Vs stirrups shear reinforcement spacing Av minimum',
    inputs: [
      { k: 'Vu', label: 'Factored shear V<sub>u</sub> (at d from the support)', u: 'F', d: [270, 60] },
      { k: 'bw', label: 'Web width b<sub>w</sub>', u: 'mm', d: [300, 12] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [500, 20] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Stirrup yield strength f<sub>yt</sub>', u: 'sig', d: [420, 60] },
      { k: 'Av', label: 'Stirrup area A<sub>v</sub> (all legs)', u: 'Amm', d: [142, 0.22] },
      { k: 'lam', label: 'Lightweight factor λ', d: 1, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.Vu >= 0 && v.bw > 0 && v.d > 0 && v.fc > 0 && v.fy > 0 && v.Av > 0 && v.lam > 0)) return { warn: 'Check the inputs: dimensions, strengths, and A<sub>v</sub> must be greater than zero.' };
      const us = sys === 'us', Vu = v.Vu * 1000, bd = v.bw * v.d, phi = 0.75;
      // √f'c is limited to 100 psi (8.3 MPa) for shear, 22.5.3.1.
      const fcs = Math.min(v.fc, us ? 10000 * PSI : 8.3 * 8.3);
      const Vc = sf(fcs, sys, 2, 0.17) * v.lam * bd;
      const VsReq = Math.max(Vu / phi - Vc, 0);
      const VsMax = sf(fcs, sys, 8, 0.66) * bd;
      const sMinSteel = v.Av * v.fy / (Math.max(sf(fcs, sys, 0.75, 0.062), us ? 50 * PSI : 0.35) * v.bw);
      const tight = VsReq > sf(fcs, sys, 4, 0.33) * bd;
      const sGeo = tight ? Math.min(v.d / 4, us ? 12 * IN : 300) : Math.min(v.d / 2, us ? 24 * IN : 600);
      let need, sUse;
      const out = [
        { l: 'Concrete strength V<sub>c</sub>', v: Vc / 1000, u: 'F' },
        { l: 'Design concrete strength φV<sub>c</sub>', v: phi * Vc / 1000, u: 'F' },
        { l: 'Steel strength required V<sub>s</sub> = V<sub>u</sub>/φ − V<sub>c</sub>', v: VsReq / 1000, u: 'F' }
      ];
      if (Vu <= phi * Vc / 2) need = 'None required (V<sub>u</sub> ≤ φV<sub>c</sub>/2)';
      else if (VsReq === 0) need = 'Minimum stirrups (φV<sub>c</sub>/2 &lt; V<sub>u</sub> ≤ φV<sub>c</sub>)';
      else need = 'Designed stirrups (V<sub>u</sub> &gt; φV<sub>c</sub>)';
      out.push({ l: 'Stirrup requirement', t: need });
      if (VsReq > 0) {
        const sStr = v.Av * v.fy * v.d / VsReq;
        out.push({ l: 'Required spacing for strength', v: sStr, u: 'mm' });
        sUse = Math.min(sStr, sGeo, sMinSteel);
      } else sUse = Math.min(sGeo, sMinSteel);
      out.push({ l: 'Maximum spacing by depth (' + (tight ? 'd/4' : 'd/2') + ' rule)', v: sGeo, u: 'mm' });
      out.push({ l: 'Maximum spacing for minimum A<sub>v</sub>', v: sMinSteel, u: 'mm' });
      if (Vu > phi * Vc / 2) {
        out.push({ l: 'Spacing to use (smallest of the above)', v: sUse, u: 'mm', hi: 1 });
        out.push({ l: 'Design strength at that spacing φ(V<sub>c</sub> + V<sub>s</sub>)', v: phi * (Vc + v.Av * v.fy * v.d / sUse) / 1000, u: 'F' });
      }
      const res = { out: out, note: 'Round the spacing down to a practical value. f<sub>yt</sub> for shear design is limited to 60 ksi (420 MPa) for ordinary stirrups.' };
      if (VsReq > VsMax) res.warn = "V<sub>s</sub> exceeds the limit of 8√f'<sub>c</sub>·b<sub>w</sub>d (0.66√f'<sub>c</sub>·b<sub>w</sub>d in SI). The section is too small for this shear; increase b<sub>w</sub> or d.";
      return res;
    },
    formula:
      "<div class=\"eq\">V<sub>c</sub> = 2λ√f'<sub>c</sub>·b<sub>w</sub>d (psi, in) or 0.17λ√f'<sub>c</sub>·b<sub>w</sub>d (MPa, mm)</div>" +
      "<div class=\"eq\">V<sub>s</sub> = V<sub>u</sub>/φ − V<sub>c</sub>, s = A<sub>v</sub>f<sub>yt</sub>d / V<sub>s</sub>, φ = 0.75</div>" +
      "<p>" + ACI + ". V<sub>c</sub> is Table 22.5.5.1 expression (a) with no axial load, which applies when at least minimum shear reinforcement is provided. This is the same 2√f'<sub>c</sub> expression used in earlier editions. The tool does not use the ρ<sub>w</sub> and size-effect expressions (b) and (c).</p>" +
      "<p>Maximum spacing (9.7.6.2.2): d/2 but not more than 24 in (600 mm). These are halved when V<sub>s</sub> exceeds 4√f'<sub>c</sub>·b<sub>w</sub>d (0.33√f'<sub>c</sub>·b<sub>w</sub>d).</p>" +
      "<p>Minimum shear reinforcement (9.6.3.4): A<sub>v</sub>/s at least the larger of 0.75√f'<sub>c</sub>·b<sub>w</sub>/f<sub>yt</sub> and 50b<sub>w</sub>/f<sub>yt</sub> (0.062√f'<sub>c</sub> and 0.35 in SI). Stirrups are needed where V<sub>u</sub> exceeds φV<sub>c</sub>/2. V<sub>s</sub> may not exceed 8√f'<sub>c</sub>·b<sub>w</sub>d (22.5.1.2). Vertical stirrups, nonprestressed beam.</p>"
  });

  // ---- 5. Column ----
  add({
    id: 'rc-column', cat: C,
    title: 'Short column strength and interaction diagram',
    desc: 'Maximum axial design strength of a short tied or spiral column, plus the P-M interaction diagram for a rectangular section with bars on two faces (ACI 318-19).',
    keys: 'ACI 318 column axial Po phi Pn interaction diagram balanced point eccentricity tied spiral',
    inputs: [
      { k: 'type', label: 'Transverse steel', options: [['tied', 'Ties'], ['spiral', 'Spirals']] },
      { k: 'b', label: 'Width b (parallel to the bending axis)', u: 'mm', d: [400, 16] },
      { k: 'h', label: 'Depth h (in the direction of bending)', u: 'mm', d: [400, 16] },
      { k: 'Ast', label: 'Total steel A<sub>st</sub> (half on each face)', u: 'Amm', d: [4000, 6.32] },
      { k: 'dp', label: "Face to bar center d'", u: 'mm', d: [65, 2.5] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] }
    ],
    compute: function (v, sys) {
      if (!(v.b > 0 && v.h > 0 && v.Ast > 0 && v.dp > 0 && v.fc > 0 && v.fy > 0)) return { warn: 'All inputs must be greater than zero.' };
      if (v.dp >= v.h / 2) return { warn: "d' must be less than half the depth." };
      const spiral = v.type === 'spiral', E = Es(sys), b1 = beta1(v.fc, sys), ety = v.fy / E;
      const Ag = v.b * v.h, d = v.h - v.dp, half = v.Ast / 2;
      if (v.Ast >= Ag) return { warn: 'The steel area must be less than the gross area.' };
      const Po = 0.85 * v.fc * (Ag - v.Ast) + v.fy * v.Ast;
      const phiC = spiral ? 0.75 : 0.65, capF = spiral ? 0.85 : 0.80, PnMax = capF * Po;
      // Section forces for a neutral axis depth c. Compression is positive. Moments about mid-depth.
      const pt = function (c) {
        const a = Math.min(b1 * c, v.h), Cc = 0.85 * v.fc * a * v.b;
        let P = Cc, M = Cc * (v.h / 2 - a / 2);
        [v.dp, d].forEach(function (di) {
          const fs = Math.max(-v.fy, Math.min(v.fy, E * 0.003 * (c - di) / c));
          const F = half * (fs - (a > di && fs > 0 ? 0.85 * v.fc : 0));
          P += F; M += F * (v.h / 2 - di);
        });
        const et = 0.003 * (d - c) / c;
        return { c: c, P: P, M: M, et: et, phi: phiOf(et, ety, spiral) };
      };
      const cb = 0.003 / (0.003 + ety) * d, bal = pt(cb);
      const c0 = CE.bisect(function (c) { return pt(c).P; }, v.h * 1e-4, v.h);
      const pure = pt(c0);
      const ctc = 0.003 / (0.003 + ety + 0.003) * d;
      const kN = function (N) { return fmt(CE.fromSI(N / 1000, 'F', sys)); };
      const kNm = function (Nmm) { return fmt(CE.fromSI(Nmm / 1e6, 'M', sys)); };
      const row = function (name, p) {
        return [name, fmt(CE.fromSI(p.c, 'mm', sys)), kN(p.P), kNm(p.M), fmt(p.phi), kN(Math.min(p.phi * p.P, phiC * PnMax)), kNm(p.phi * p.M)];
      };
      const rows = [
        ['Pure axial load', '', kN(Po), '0', fmt(phiC), kN(phiC * PnMax), '0'],
        row('Zero strain in the far bars (c = d)', pt(d)),
        row('Balanced (ε<sub>t</sub> = ε<sub>ty</sub>)', bal),
        row('Tension-controlled limit (ε<sub>t</sub> = ε<sub>ty</sub> + 0.003)', pt(ctc)),
        row('Pure bending', pure)
      ];
      // Nominal curve from pure bending up to Po for the plot.
      const xs = [], ys = [];
      for (let i = 0; i <= 60; i++) {
        const p = pt(c0 * Math.pow(5 * v.h / c0, i / 60));
        xs.push(Math.max(p.P, 0) / 1000); ys.push(Math.max(p.M, 0) / 1e6);
      }
      for (let i = 1; i < xs.length; i++) if (xs[i] < xs[i - 1]) xs[i] = xs[i - 1];
      xs.push(Math.max(Po / 1000, xs[xs.length - 1])); ys.push(0);
      xs[0] = 0;
      const rho = v.Ast / Ag;
      const res = { out: [
        { l: 'Gross area A<sub>g</sub>', v: Ag, u: 'Amm' },
        { l: 'Steel ratio ρ<sub>g</sub>', v: rho * 100, unit: '%' },
        { l: 'Nominal axial strength P<sub>o</sub>', v: Po / 1000, u: 'F' },
        { l: 'Maximum design axial strength φP<sub>n,max</sub>', v: phiC * PnMax / 1000, u: 'F', hi: 1 },
        { l: 'Balanced axial load P<sub>b</sub>', v: bal.P / 1000, u: 'F' },
        { l: 'Balanced moment M<sub>b</sub>', v: bal.M / 1e6, u: 'M' },
        { l: 'Balanced eccentricity e<sub>b</sub> = M<sub>b</sub>/P<sub>b</sub>', v: bal.M / bal.P, u: 'mm' },
        { l: 'Pure bending strength M<sub>n</sub> (P = 0)', v: pure.M / 1e6, u: 'M' },
        { l: 'Pure bending design strength φM<sub>n</sub>', v: pure.phi * pure.M / 1e6, u: 'M' }
      ],
        html: CE.tbl(['Point', 'c (' + CE.ul('mm', sys) + ')', 'P<sub>n</sub> (' + CE.ul('F', sys) + ')', 'M<sub>n</sub> (' + CE.ul('M', sys) + ')', 'φ', 'φP<sub>n</sub>', 'φM<sub>n</sub>'], rows),
        diagram: { xs: xs, series: [{ name: 'Nominal moment M<sub>n</sub> plotted against axial load P<sub>n</sub> (0 at left, P<sub>o</sub> at right)', u: 'M', ys: ys }] },
        note: 'φP<sub>n</sub> in the table is capped at φP<sub>n,max</sub>. Short column only: slenderness effects are not included.' };
      if (rho < 0.01 || rho > 0.08) res.warn = 'The steel ratio is outside the 1% to 8% range allowed for columns (10.6.1.1).';
      return res;
    },
    formula:
      "<div class=\"eq\">P<sub>o</sub> = 0.85f'<sub>c</sub>(A<sub>g</sub> − A<sub>st</sub>) + f<sub>y</sub>A<sub>st</sub></div>" +
      "<div class=\"eq\">Tied: φP<sub>n,max</sub> = 0.80·φ·P<sub>o</sub> with φ = 0.65. Spiral: φP<sub>n,max</sub> = 0.85·φ·P<sub>o</sub> with φ = 0.75</div>" +
      "<p>" + ACI + " (22.4.2, Table 21.2.2). For each neutral axis depth c on the interaction diagram:</p>" +
      "<div class=\"eq\">a = β₁c ≤ h, C<sub>c</sub> = 0.85f'<sub>c</sub>ab, ε<sub>si</sub> = 0.003(c − d<sub>i</sub>)/c, f<sub>si</sub> = E<sub>s</sub>ε<sub>si</sub> limited to ±f<sub>y</sub></div>" +
      "<div class=\"eq\">P<sub>n</sub> = C<sub>c</sub> + ΣF<sub>si</sub>, M<sub>n</sub> = C<sub>c</sub>(h/2 − a/2) + ΣF<sub>si</sub>(h/2 − d<sub>i</sub>)</div>" +
      "<p>The interaction diagram is for a rectangular section bent about one axis with half the bars at d' from each face. Bars inside the stress block have 0.85f'<sub>c</sub> subtracted for the displaced concrete. Between the balanced point and the tension-controlled limit, φ rises linearly to 0.90. The spiral option changes φ and the axial cap only; the diagram still uses the rectangular section you enter.</p>"
  });

  // ---- 6. One-way slab ----
  add({
    id: 'rc-slab', cat: C,
    title: 'One-way slab design',
    desc: 'Minimum thickness, required flexural steel per unit width, shrinkage and temperature steel, and bar spacing for a solid one-way slab (ACI 318-19).',
    keys: 'ACI 318 slab minimum thickness shrinkage temperature steel bar spacing one-way',
    inputs: [
      { k: 'sup', label: 'Support condition', options: [['20', 'Simply supported (L/20)'], ['24', 'One end continuous (L/24)'], ['28', 'Both ends continuous (L/28)'], ['10', 'Cantilever (L/10)']] },
      { k: 'L', label: 'Span L', u: 'L', d: [4, 12] },
      { k: 'h', label: 'Slab thickness h', u: 'mm', d: [200, 7.5] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [170, 6.25] },
      { k: 'Mu', label: function (s) { return 'Factored moment M<sub>u</sub> per unit width (' + (s === 'us' ? 'kip·ft per ft' : 'kN·m per m') + ')'; }, d: [30, 6], unit: '', cv: 0.2248089 },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] },
      { k: 'bar', label: 'Bar size', options: barOpts(0, 6), d: '1' }
    ],
    compute: function (v, sys) {
      if (!(v.L > 0 && v.h > 0 && v.d > 0 && v.Mu >= 0 && v.fc > 0 && v.fy > 0)) return { warn: 'Check the inputs: span, thickness, depth, and strengths must be greater than zero.' };
      if (v.d >= v.h) return { warn: 'The effective depth must be less than the slab thickness.' };
      const us = sys === 'us', per = us ? 2116.6667 : 1; // mm²/m per in²/ft
      const fyF = us ? 0.4 + (v.fy / PSI) / 100000 : 0.4 + v.fy / 700;
      const hmin = v.L * 1000 / parseFloat(v.sup) * fyF;
      const Mu = (us ? v.Mu * 4.4482216 : v.Mu) * 1e6; // N·mm per metre width
      const As = flexAs(Mu, 1000, v.d, v.fc, v.fy, 0.9);
      if (!isFinite(As)) return { out: [{ l: 'Minimum thickness h<sub>min</sub>', v: hmin, u: 'mm' }], warn: 'The slab is too thin for this moment. Increase the thickness.' };
      const Amin = 0.0018 * 1000 * v.h, use = Math.max(As, Amin);
      const bar = BARS[parseInt(v.bar, 10)], Ab = bar[3] * 645.16;
      const cap = us ? 18 * IN : 450;
      const sMax = Math.min(3 * v.h, cap), sMaxT = Math.min(5 * v.h, cap);
      const a = As * v.fy / (0.85 * v.fc * 1000), c = a / beta1(v.fc, sys), et = 0.003 * (v.d - c) / c, ety = v.fy / Es(sys);
      const au = us ? 'in² per ft' : 'mm² per m';
      const res = { out: [
        { l: 'Minimum thickness h<sub>min</sub>', v: hmin, u: 'mm', hi: 1 },
        { l: 'Required steel for strength', v: As / per, unit: au },
        { l: 'Minimum flexural steel 0.0018A<sub>g</sub>', v: Amin / per, unit: au },
        { l: 'Main steel to provide', v: use / per, unit: au, hi: 1 },
        { l: 'Main bar spacing for ' + barName(bar, sys) + ' bars', v: Math.min(Ab * 1000 / use, sMax), u: 'mm', hi: 1 },
        { l: 'Maximum main bar spacing (3h rule)', v: sMax, u: 'mm' },
        { l: 'Shrinkage and temperature steel 0.0018A<sub>g</sub>', v: Amin / per, unit: au },
        { l: 'Shrinkage and temperature spacing for ' + barName(bar, sys) + ' bars', v: Math.min(Ab * 1000 / Amin, sMaxT), u: 'mm' },
        { l: 'Steel strain ε<sub>t</sub>', v: et, unit: '' }
      ] };
      if (et < ety + 0.003) res.warn = 'The section is not tension-controlled, so φ = 0.90 does not apply. Increase the thickness.';
      else if (v.h < hmin * 0.9999) res.warn = 'The slab is thinner than h<sub>min</sub>, so deflections must be calculated and checked (7.3.2).';
      res.note = 'Spacings are capped at the code maximum. The crack-control spacing limit of 24.3.2 is not checked.';
      return res;
    },
    formula:
      "<p>Minimum thickness without computing deflections (" + ACI + " Table 7.3.1.1): L/20 simply supported, L/24 one end continuous, L/28 both ends continuous, L/10 cantilever. For f<sub>y</sub> other than 60 ksi (420 MPa), multiply by 0.4 + f<sub>y</sub>/100,000 (psi) or 0.4 + f<sub>y</sub>/700 (MPa). Normalweight concrete.</p>" +
      "<div class=\"eq\">R<sub>n</sub> = M<sub>u</sub> / (φbd²), ρ = (0.85f'<sub>c</sub>/f<sub>y</sub>)·[1 − √(1 − 2R<sub>n</sub> / (0.85f'<sub>c</sub>))], with b = 12 in or 1000 mm, φ = 0.90</div>" +
      "<p>Minimum flexural steel is 0.0018A<sub>g</sub> (7.6.1.1). Shrinkage and temperature steel is 0.0018A<sub>g</sub> (24.4.3.2). Maximum spacing is the lesser of 3h and 18 in (450 mm) for main bars (7.7.2.3) and the lesser of 5h and 18 in (450 mm) for shrinkage and temperature bars (7.7.6.2.1). Slab shear is not checked here.</p>"
  });

  // ---- 7. Development length ----
  add({
    id: 'rc-devlength', cat: C,
    title: 'Development length of deformed bars',
    desc: 'Tension development length by the simplified table or the general equation, plus compression development length (ACI 318-19).',
    keys: 'ACI 318 ld development length splice bar anchorage tension compression ldc',
    inputs: [
      { k: 'bar', label: 'Bar size', options: barOpts(0, 11), d: '5' },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] },
      { k: 'm', label: 'Method', options: [['a', 'Table 25.4.2.3, spacing and cover conditions met'], ['b', 'Table 25.4.2.3, other cases'], ['g', 'General equation 25.4.2.4a']] },
      { k: 'cK', label: '(c<sub>b</sub> + K<sub>tr</sub>) / d<sub>b</sub>', d: 1.5, unit: '', show: function (v) { return v.m === 'g'; } },
      { k: 'top', label: 'Casting position', options: [['1', 'Other bars (ψt = 1.0)'], ['1.3', 'Top bars, more than 12 in (300 mm) of concrete below (ψt = 1.3)']] },
      { k: 'coat', label: 'Coating', options: [['1', 'Uncoated or galvanized (ψe = 1.0)'], ['1.2', 'Epoxy coated, other cases (ψe = 1.2)'], ['1.5', 'Epoxy coated, cover under 3db or clear spacing under 6db (ψe = 1.5)']] },
      { k: 'lam', label: 'Lightweight factor λ', d: 1, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.fc > 0 && v.fy > 0 && v.lam > 0)) return { warn: 'Strengths and λ must be greater than zero.' };
      const us = sys === 'us', bar = BARS[parseInt(v.bar, 10)], small = bar[2] <= 0.75;
      const pt = parseFloat(v.top), pe = parseFloat(v.coat);
      const pte = Math.min(pt * pe, 1.7);
      const pg = v.fy <= 425 ? 1.0 : (v.fy <= 555 ? 1.15 : 1.3);
      const ps = small ? 0.8 : 1.0;
      let cK = v.m === 'g' ? v.cK : NaN;
      if (v.m === 'g' && !(cK > 0)) return { warn: '(c<sub>b</sub> + K<sub>tr</sub>)/d<sub>b</sub> must be greater than zero.' };
      if (v.m === 'g') cK = Math.min(cK, 2.5);
      let ld, ldc, db; // all in mm
      if (us) {
        const fy = v.fy / PSI, sq = Math.min(Math.sqrt(v.fc / PSI), 100), dbi = bar[2];
        let r;
        if (v.m === 'a') r = fy * pte * pg / ((small ? 25 : 20) * v.lam * sq);
        else if (v.m === 'b') r = 3 * fy * pte * pg / ((small ? 50 : 40) * v.lam * sq);
        else r = 3 / 40 * fy / (v.lam * sq) * pte * pg * ps / cK;
        ld = Math.max(r * dbi, 12) * IN;
        ldc = Math.max(fy / (50 * v.lam * sq) * dbi, 0.0003 * fy * dbi, 8) * IN;
        db = dbi * IN;
      } else {
        const sq = Math.min(Math.sqrt(v.fc), 8.3);
        db = bar[2] * IN;
        let r;
        if (v.m === 'a') r = v.fy * pte * pg / ((small ? 2.1 : 1.7) * v.lam * sq);
        else if (v.m === 'b') r = v.fy * pte * pg / ((small ? 1.4 : 1.1) * v.lam * sq);
        else r = v.fy / (1.1 * v.lam * sq) * pte * pg * ps / cK;
        ld = Math.max(r * db, 300);
        ldc = Math.max(0.24 * v.fy / (v.lam * sq) * db, 0.043 * v.fy * db, 200);
      }
      return { out: [
        { l: 'Bar diameter d<sub>b</sub>', v: db, u: 'mm' },
        { l: 'ψ<sub>t</sub>ψ<sub>e</sub> (limited to 1.7)', v: pte, unit: '' },
        { l: 'Grade factor ψ<sub>g</sub>', v: pg, unit: '' },
        { l: 'Size factor ψ<sub>s</sub> (general equation only)', v: ps, unit: '' },
        { l: 'Tension development length l<sub>d</sub>', v: ld, u: 'mm', hi: 1 },
        { l: 'l<sub>d</sub> / d<sub>b</sub>', v: ld / db, unit: '' },
        { l: 'Class B tension lap splice 1.3l<sub>d</sub>', v: 1.3 * ld, u: 'mm' },
        { l: 'Compression development length l<sub>dc</sub>', v: ldc, u: 'mm' }
      ] };
    },
    formula:
      "<p>" + ACI + " Table 25.4.2.3 (psi and inches). When the clear spacing and cover conditions are met:</p>" +
      "<div class=\"eq\">No. 6 and smaller: l<sub>d</sub> = [f<sub>y</sub>ψ<sub>t</sub>ψ<sub>e</sub>ψ<sub>g</sub> / (25λ√f'<sub>c</sub>)]·d<sub>b</sub>. No. 7 and larger: l<sub>d</sub> = [f<sub>y</sub>ψ<sub>t</sub>ψ<sub>e</sub>ψ<sub>g</sub> / (20λ√f'<sub>c</sub>)]·d<sub>b</sub></div>" +
      "<p>Other cases:</p><div class=\"eq\">No. 6 and smaller: l<sub>d</sub> = [3f<sub>y</sub>ψ<sub>t</sub>ψ<sub>e</sub>ψ<sub>g</sub> / (50λ√f'<sub>c</sub>)]·d<sub>b</sub>. No. 7 and larger: l<sub>d</sub> = [3f<sub>y</sub>ψ<sub>t</sub>ψ<sub>e</sub>ψ<sub>g</sub> / (40λ√f'<sub>c</sub>)]·d<sub>b</sub></div>" +
      "<p>General equation 25.4.2.4a:</p><div class=\"eq\">l<sub>d</sub> = (3/40)·[f<sub>y</sub> / (λ√f'<sub>c</sub>)]·[ψ<sub>t</sub>ψ<sub>e</sub>ψ<sub>s</sub>ψ<sub>g</sub> / ((c<sub>b</sub> + K<sub>tr</sub>)/d<sub>b</sub>)]·d<sub>b</sub>, with (c<sub>b</sub> + K<sub>tr</sub>)/d<sub>b</sub> ≤ 2.5</div>" +
      "<p>In SI the table denominators are 2.1 and 1.7 (conditions met) or 1.4 and 1.1 (other cases), and the general equation uses f<sub>y</sub> / (1.1λ√f'<sub>c</sub>). l<sub>d</sub> is at least 12 in (300 mm). √f'<sub>c</sub> is limited to 100 psi (8.3 MPa). ψ<sub>s</sub> = 0.8 for No. 6 (No. 19) and smaller. ψ<sub>g</sub> = 1.0 for Grade 60, 1.15 for Grade 80, 1.3 for Grade 100.</p>" +
      "<p>The \"conditions met\" row needs clear spacing of at least d<sub>b</sub>, cover of at least d<sub>b</sub>, and minimum stirrups or ties along l<sub>d</sub>, or clear spacing of at least 2d<sub>b</sub> and cover of at least d<sub>b</sub>.</p>" +
      "<p>Compression (25.4.9.2): l<sub>dc</sub> is the larger of f<sub>y</sub>d<sub>b</sub> / (50λ√f'<sub>c</sub>) and 0.0003f<sub>y</sub>d<sub>b</sub>, at least 8 in (200 mm), with ψ<sub>r</sub> = 1.0. Standard hooks are not included.</p>"
  });

  // ---- 8. Square footing ----
  add({
    id: 'rc-footing', cat: C,
    title: 'Square spread footing design',
    desc: 'Footing size from service loads and allowable bearing, then one-way shear, punching shear, and flexural steel for a square column on a square footing (ACI 318-19).',
    keys: 'ACI 318 isolated footing punching shear two-way one-way bearing pressure foundation design',
    inputs: [
      { k: 'PD', label: 'Service dead load P<sub>D</sub>', u: 'F', d: [900, 200] },
      { k: 'PL', label: 'Service live load P<sub>L</sub>', u: 'F', d: [650, 150] },
      { k: 'qa', label: 'Net allowable soil pressure q<sub>a</sub>', u: 'kPa', d: [200, 4000] },
      { k: 'c', label: 'Square column size c', u: 'mm', d: [450, 18] },
      { k: 'h', label: 'Footing thickness h', u: 'mm', d: [750, 30] },
      { k: 'd', label: 'Average effective depth d', u: 'mm', d: [650, 26] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'fy', label: 'Steel yield strength f<sub>y</sub>', u: 'sig', d: [420, 60] },
      { k: 'm', label: 'One-way shear V<sub>c</sub>', options: [['19', 'ACI 318-19: 8(ρw)^(1/3)·√f\'c'], ['14', 'ACI 318-14 and earlier: 2√f\'c']] }
    ],
    compute: function (v, sys) {
      if (!(v.PD >= 0 && v.PL >= 0 && v.PD + v.PL > 0 && v.qa > 0 && v.c > 0 && v.h > 0 && v.d > 0 && v.fc > 0 && v.fy > 0)) return { warn: 'Check the inputs: loads, soil pressure, dimensions, and strengths must be greater than zero.' };
      if (v.d >= v.h) return { warn: 'The effective depth must be less than the footing thickness.' };
      const us = sys === 'us';
      const Areq = (v.PD + v.PL) / v.qa, Bex = Math.sqrt(Areq); // m², m
      const step = us ? 0.25 * 0.3048 : 0.1;
      const Bm = Math.ceil(Bex / step - 1e-9) * step, B = Bm * 1000;
      if (B <= v.c) return { warn: 'The column is as large as the footing. Check the loads and soil pressure.' };
      const Pu = Math.max(1.2 * v.PD + 1.6 * v.PL, 1.4 * v.PD) * 1000; // N
      const qu = Pu / (B * B); // MPa
      const arm = B / 2 - v.c / 2;
      const Mu = qu * B * arm * arm / 2;
      const As = flexAs(Mu, B, v.d, v.fc, v.fy, 0.9), Amin = 0.0018 * B * v.h;
      if (!isFinite(As)) return { warn: 'The footing is too thin for the bending moment. Increase the thickness.' };
      const use = Math.max(As, Amin);
      const Vu1 = qu * B * Math.max(arm - v.d, 0);
      let vc1;
      if (v.m === '14') vc1 = sf(v.fc, sys, 2, 0.17);
      else vc1 = Math.min(sf(v.fc, sys, 8, 0.66) * Math.pow(use / (B * v.d), 1 / 3), sf(v.fc, sys, 5, 0.42));
      const pVc1 = 0.75 * vc1 * B * v.d;
      const bo = 4 * (v.c + v.d);
      const Vu2 = qu * Math.max(B * B - Math.pow(v.c + v.d, 2), 0);
      const vc2 = Math.min(sf(v.fc, sys, 4, 0.33), sf(v.fc, sys, 6, 0.5), sf(v.fc, sys, 40 * v.d / bo + 2, 0.083 * (40 * v.d / bo + 2)));
      const pVc2 = 0.75 * vc2 * bo * v.d;
      const ok1 = Vu1 <= pVc1, ok2 = Vu2 <= pVc2;
      const res = { out: [
        { l: 'Required area (P<sub>D</sub> + P<sub>L</sub>) / q<sub>a</sub>', v: Areq, u: 'A' },
        { l: 'Exact side length', v: Bex, u: 'L' },
        { l: 'Side length used B (rounded up)', v: Bm, u: 'L', hi: 1 },
        { l: 'Factored load P<sub>u</sub>', v: Pu / 1000, u: 'F' },
        { l: 'Factored soil pressure q<sub>u</sub>', v: qu * 1000, u: 'kPa' },
        { l: 'One-way shear V<sub>u</sub> at d from the column face', v: Vu1 / 1000, u: 'F' },
        { l: 'One-way design strength φV<sub>c</sub>', v: pVc1 / 1000, u: 'F' },
        { l: 'One-way shear check', t: ok1 ? 'OK' : 'Not adequate' },
        { l: 'Punching shear V<sub>u</sub> at d/2 from the column face', v: Vu2 / 1000, u: 'F' },
        { l: 'Punching design strength φV<sub>c</sub>', v: pVc2 / 1000, u: 'F' },
        { l: 'Punching shear check', t: ok2 ? 'OK' : 'Not adequate' },
        { l: 'Moment at the column face M<sub>u</sub>', v: Mu / 1e6, u: 'M' },
        { l: 'Steel required for strength (each direction)', v: As, u: 'Amm' },
        { l: 'Minimum steel 0.0018Bh', v: Amin, u: 'Amm' },
        { l: 'Steel to provide in each direction', v: use, u: 'Amm', hi: 1 }
      ], note: 'B is rounded up to the next ' + (us ? '3 in' : '0.1 m') + '. q<sub>a</sub> is treated as a net pressure, so footing and overburden weight are not added.' };
      if (!ok1 || !ok2) res.warn = 'Shear strength is not adequate. Increase the footing thickness.';
      return res;
    },
    formula:
      "<div class=\"eq\">A = (P<sub>D</sub> + P<sub>L</sub>) / q<sub>a</sub>, P<sub>u</sub> = larger of 1.2P<sub>D</sub> + 1.6P<sub>L</sub> and 1.4P<sub>D</sub>, q<sub>u</sub> = P<sub>u</sub> / B²</div>" +
      "<div class=\"eq\">One-way: V<sub>u</sub> = q<sub>u</sub>B(B/2 − c/2 − d). Two-way: V<sub>u</sub> = q<sub>u</sub>[B² − (c + d)²], b<sub>o</sub> = 4(c + d)</div>" +
      "<div class=\"eq\">Moment at the column face: M<sub>u</sub> = q<sub>u</sub>B(B/2 − c/2)² / 2</div>" +
      "<p>" + ACI + ", φ = 0.75 for shear and 0.90 for flexure. One-way shear strength, footing without stirrups: V<sub>c</sub> = 8λ(ρ<sub>w</sub>)<sup>1/3</sup>√f'<sub>c</sub>·Bd, not more than 5λ√f'<sub>c</sub>·Bd (Table 22.5.5.1; 0.66 and 0.42 in SI), with ρ<sub>w</sub> from the steel provided. The size effect factor is taken as 1.0, which 13.2.6.2 permits for footings. The other option uses the older 2λ√f'<sub>c</sub>·Bd (0.17 in SI).</p>" +
      "<p>Two-way shear stress (22.6.5.2) is the least of 4λ√f'<sub>c</sub>, (2 + 4/β)λ√f'<sub>c</sub>, and (α<sub>s</sub>d/b<sub>o</sub> + 2)λ√f'<sub>c</sub>, with β = 1 for a square column and α<sub>s</sub> = 40 (interior). In SI the coefficients are 0.33, 0.17(1 + 2/β), and 0.083(α<sub>s</sub>d/b<sub>o</sub> + 2).</p>" +
      "<p>Concentric load, square column centered on a square footing, normalweight concrete (λ = 1), minimum steel 0.0018A<sub>g</sub>. Bearing at the column base, dowels, and development of the footing bars are not checked.</p>"
  });

  // ---- 9. Cracked section and deflection ----
  add({
    id: 'rc-deflection', cat: C,
    title: 'Cracked section and immediate deflection',
    desc: 'Cracking moment, cracked moment of inertia, effective moment of inertia, and immediate deflection of a rectangular beam (ACI 318-19 or the Branson equation).',
    keys: 'ACI 318 Icr Ie Mcr effective moment of inertia Branson Bischoff serviceability deflection modular ratio',
    inputs: [
      { k: 'm', label: 'Effective I method', options: [['19', 'ACI 318-19 (Table 24.2.3.5, Bischoff)'], ['br', 'Branson (ACI 318-14 and earlier)']] },
      { k: 'b', label: 'Width b', u: 'mm', d: [300, 12] },
      { k: 'h', label: 'Total depth h', u: 'mm', d: [600, 24] },
      { k: 'd', label: 'Effective depth d', u: 'mm', d: [540, 21.5] },
      { k: 'As', label: 'Tension steel A<sub>s</sub>', u: 'Amm', d: [1900, 3] },
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'Ma', label: 'Service moment M<sub>a</sub>', u: 'M', d: [135, 100] },
      { k: 'L', label: 'Span L (simply supported, uniform load)', u: 'L', d: [6, 20] }
    ],
    compute: function (v, sys) {
      if (!(v.b > 0 && v.h > 0 && v.d > 0 && v.As > 0 && v.fc > 0 && v.Ma > 0 && v.L > 0)) return { warn: 'All inputs must be greater than zero.' };
      if (v.d >= v.h) return { warn: 'The effective depth must be less than the total depth.' };
      const E = Ec(v.fc, sys), n = Es(sys) / E, fr = sf(v.fc, sys, 7.5, 0.62);
      const Ig = v.b * Math.pow(v.h, 3) / 12, Mcr = fr * Ig / (v.h / 2); // N·mm
      const nA = n * v.As;
      const kd = (-nA + Math.sqrt(nA * nA + 2 * v.b * nA * v.d)) / v.b;
      const Icr = v.b * Math.pow(kd, 3) / 3 + nA * Math.pow(v.d - kd, 2);
      const Ma = v.Ma * 1e6;
      let Ie, state;
      if (v.m === '19') {
        if (Ma <= 2 / 3 * Mcr) { Ie = Ig; state = 'Uncracked (M<sub>a</sub> ≤ ⅔M<sub>cr</sub>)'; }
        else { Ie = Math.min(Icr / (1 - Math.pow(2 / 3 * Mcr / Ma, 2) * (1 - Icr / Ig)), Ig); state = 'Cracked'; }
      } else if (Ma <= Mcr) { Ie = Ig; state = 'Uncracked (M<sub>a</sub> ≤ M<sub>cr</sub>)'; }
      else { const r = Math.pow(Mcr / Ma, 3); Ie = Math.min(r * Ig + (1 - r) * Icr, Ig); state = 'Cracked'; }
      const Lmm = v.L * 1000, defl = 5 * Ma * Lmm * Lmm / (48 * E * Ie);
      return { out: [
        { l: 'Concrete modulus E<sub>c</sub>', v: E / 1000, u: 'E' },
        { l: 'Modular ratio n = E<sub>s</sub>/E<sub>c</sub>', v: n, unit: '' },
        { l: 'Modulus of rupture f<sub>r</sub>', v: fr, u: 'fcp' },
        { l: 'Gross moment of inertia I<sub>g</sub>', v: Ig / 1e6, u: 'I' },
        { l: 'Cracking moment M<sub>cr</sub>', v: Mcr / 1e6, u: 'M' },
        { l: 'Cracked neutral axis depth kd', v: kd, u: 'mm' },
        { l: 'Cracked moment of inertia I<sub>cr</sub>', v: Icr / 1e6, u: 'I' },
        { l: 'Section state', t: state },
        { l: 'Effective moment of inertia I<sub>e</sub>', v: Ie / 1e6, u: 'I', hi: 1 },
        { l: 'Immediate deflection', v: defl, u: 'mm', hi: 1 },
        { l: 'Deflection ratio', t: 'L / ' + fmt(Lmm / defl) }
      ] };
    },
    formula:
      "<div class=\"eq\">E<sub>c</sub> = 57,000√f'<sub>c</sub> psi (4700√f'<sub>c</sub> MPa), f<sub>r</sub> = 7.5λ√f'<sub>c</sub> psi (0.62λ√f'<sub>c</sub> MPa), M<sub>cr</sub> = f<sub>r</sub>I<sub>g</sub> / y<sub>t</sub></div>" +
      "<div class=\"eq\">b(kd)²/2 = nA<sub>s</sub>(d − kd), I<sub>cr</sub> = b(kd)³/3 + nA<sub>s</sub>(d − kd)²</div>" +
      "<p>ACI 318-19 Table 24.2.3.5: I<sub>e</sub> = I<sub>g</sub> when M<sub>a</sub> ≤ ⅔M<sub>cr</sub>, otherwise</p>" +
      "<div class=\"eq\">I<sub>e</sub> = I<sub>cr</sub> / [1 − ((⅔M<sub>cr</sub>)/M<sub>a</sub>)²·(1 − I<sub>cr</sub>/I<sub>g</sub>)]</div>" +
      "<p>Branson (ACI 318-14 and earlier):</p><div class=\"eq\">I<sub>e</sub> = (M<sub>cr</sub>/M<sub>a</sub>)³I<sub>g</sub> + [1 − (M<sub>cr</sub>/M<sub>a</sub>)³]I<sub>cr</sub> ≤ I<sub>g</sub></div>" +
      "<p>The deflection shown is for a simply supported beam under uniform load with midspan moment M<sub>a</sub>: δ = 5M<sub>a</sub>L² / (48E<sub>c</sub>I<sub>e</sub>). Rectangular section, tension steel only, normalweight concrete (λ = 1). Long-term deflection (the λ<sub>Δ</sub> multiplier) is not included.</p>"
  });

  // ---- 10. Concrete properties ----
  add({
    id: 'rc-props', cat: C,
    title: 'Concrete properties from strength',
    desc: "Modulus of elasticity, modulus of rupture, β₁, and modular ratio from f'c (ACI 318-19).",
    keys: "ACI 318 Ec modulus of elasticity modulus of rupture fr beta1 modular ratio n sqrt f'c",
    inputs: [
      { k: 'fc', label: "Concrete strength f'<sub>c</sub>", u: 'fcp', d: [28, 4000] },
      { k: 'wc', label: 'Concrete density w<sub>c</sub>', u: 'dens', d: [2320, 145] },
      { k: 'lam', label: 'Lightweight factor λ', d: 1, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.fc > 0 && v.wc > 0 && v.lam > 0)) return { warn: 'All inputs must be greater than zero.' };
      const us = sys === 'us', E = Ec(v.fc, sys);
      const Ew = us ? Math.pow(v.wc / 16.018463, 1.5) * 33 * Math.sqrt(v.fc / PSI) * PSI : Math.pow(v.wc, 1.5) * 0.043 * Math.sqrt(v.fc);
      const res = { out: [
        { l: "√f'<sub>c</sub>", v: us ? Math.sqrt(v.fc / PSI) : Math.sqrt(v.fc), unit: us ? 'psi' : 'MPa' },
        { l: 'E<sub>c</sub> for normalweight concrete', v: E / 1000, u: 'E', hi: 1 },
        { l: 'E<sub>c</sub> from density', v: Ew / 1000, u: 'E' },
        { l: 'Modular ratio n = E<sub>s</sub>/E<sub>c</sub> (normalweight)', v: Es(sys) / E, unit: '' },
        { l: 'Modulus of rupture f<sub>r</sub>', v: sf(v.fc, sys, 7.5, 0.62) * v.lam, u: 'fcp', hi: 1 },
        { l: 'β₁', v: beta1(v.fc, sys), unit: '', hi: 1 }
      ] };
      const wpcf = v.wc / 16.018463;
      if (wpcf < 90 || wpcf > 160) res.warn = 'The density equation for E<sub>c</sub> applies for w<sub>c</sub> between 90 and 160 lb/ft³ (1440 and 2560 kg/m³).';
      return res;
    },
    formula:
      "<div class=\"eq\">Normalweight: E<sub>c</sub> = 57,000√f'<sub>c</sub> (psi) or 4700√f'<sub>c</sub> (MPa)</div>" +
      "<div class=\"eq\">From density: E<sub>c</sub> = w<sub>c</sub><sup>1.5</sup>·33√f'<sub>c</sub> (psi, lb/ft³) or w<sub>c</sub><sup>1.5</sup>·0.043√f'<sub>c</sub> (MPa, kg/m³)</div>" +
      "<div class=\"eq\">f<sub>r</sub> = 7.5λ√f'<sub>c</sub> (psi) or 0.62λ√f'<sub>c</sub> (MPa)</div>" +
      "<p>" + ACI + " 19.2.2.1 and 19.2.3.1. β₁ = 0.85 for f'<sub>c</sub> up to 4,000 psi (28 MPa), less 0.05 for each 1,000 psi (7 MPa) above that, not below 0.65 (Table 22.2.2.4.3). E<sub>s</sub> = 29,000 ksi (200 GPa).</p>"
  });

  // ---- 11. Bar areas ----
  add({
    id: 'rc-bars', cat: C,
    title: 'Reinforcing bar areas',
    desc: 'Total area and weight for a number of bars, or area per unit width for bars at a given spacing.',
    keys: 'rebar bar area number of bars spacing per foot per metre weight slab wall steel',
    inputs: [
      { k: 'bar', label: 'Bar size', options: barOpts(0, 11), d: '5' },
      { k: 'mode', label: 'Arrangement', options: [['n', 'A number of bars'], ['s', 'Bars at a spacing']] },
      { k: 'n', label: 'Number of bars', d: 4, unit: '', show: function (v) { return v.mode === 'n'; } },
      { k: 's', label: 'Center-to-center spacing', u: 'mm', d: [200, 8], show: function (v) { return v.mode === 's'; } }
    ],
    compute: function (v, sys) {
      const us = sys === 'us', bar = BARS[parseInt(v.bar, 10)], Ab = bar[3] * 645.16;
      const wt = us ? bar[4] : bar[4] * 1.4881639, wu = us ? 'lb/ft' : 'kg/m';
      const out = [
        { l: 'Bar', t: bar[0] + ' (metric ' + bar[1] + ')' },
        { l: 'Diameter d<sub>b</sub>', v: bar[2] * IN, u: 'mm' },
        { l: 'Area of one bar', v: Ab, u: 'Amm' },
        { l: 'Weight of one bar', v: wt, unit: wu }
      ];
      if (v.mode === 'n') {
        if (!(v.n > 0)) return { warn: 'Enter a number of bars greater than zero.' };
        out.push({ l: 'Total area', v: v.n * Ab, u: 'Amm', hi: 1 }, { l: 'Total weight per unit length', v: v.n * wt, unit: wu });
      } else {
        if (!(v.s > 0)) return { warn: 'Spacing must be greater than zero.' };
        const perM = Ab * 1000 / v.s; // mm² per metre
        out.push({ l: 'Area per unit width', v: us ? perM / 2116.6667 : perM, unit: us ? 'in² per ft' : 'mm² per m', hi: 1 },
          { l: 'Weight per unit area', v: us ? bar[4] * 12 / (v.s / IN) : bar[4] * 1.4881639 * 1000 / v.s, unit: us ? 'lb/ft²' : 'kg/m²' });
      }
      return { out: out };
    },
    formula:
      '<div class="eq">Total area = n·A<sub>b</sub>. Area per unit width = A<sub>b</sub>·(12 in / s) or A<sub>b</sub>·(1000 mm / s)</div>' +
      '<p>ASTM A615 bar sizes. US bar numbers are the diameter in eighths of an inch (up to #8). Metric designations are the same bars with soft-converted names, so a No. 25 bar is a #8 bar with an area of 0.79 in² (510 mm²).</p>'
  });

  // ---- 12. Mix quantities ----
  add({
    id: 'rc-mix', cat: C,
    title: 'Concrete mix quantities (absolute volume)',
    desc: 'Water, fine aggregate, and fresh unit weight for a unit volume of concrete from the cement content, water-cement ratio, air content, and coarse aggregate content.',
    keys: 'mix design proportioning absolute volume water cement ratio aggregate cubic yard ACI 211',
    inputs: [
      { k: 'cem', label: function (s) { return 'Cement content (' + (s === 'us' ? 'lb per yd³' : 'kg per m³') + ')'; }, d: [350, 600], unit: '', cv: 1.685555 },
      { k: 'wc', label: 'Water-cement ratio by mass', d: 0.45, unit: '' },
      { k: 'air', label: 'Air content', d: 2, unit: '%' },
      { k: 'ca', label: function (s) { return 'Coarse aggregate, SSD (' + (s === 'us' ? 'lb per yd³' : 'kg per m³') + ')'; }, d: [1050, 1800], unit: '', cv: 1.685555 },
      { k: 'gc', label: 'Specific gravity of cement', d: 3.15, unit: '' },
      { k: 'gca', label: 'Specific gravity of coarse aggregate (SSD)', d: 2.68, unit: '' },
      { k: 'gfa', label: 'Specific gravity of fine aggregate (SSD)', d: 2.64, unit: '' }
    ],
    compute: function (v, sys) {
      if (!(v.cem > 0 && v.wc > 0 && v.air >= 0 && v.air < 100 && v.ca >= 0 && v.gc > 0 && v.gca > 0 && v.gfa > 0)) return { warn: 'Check the inputs: contents and specific gravities must be greater than zero.' };
      const us = sys === 'us', V = us ? 27 : 1, rw = us ? 62.4 : 1000;
      const mu = us ? 'lb per yd³' : 'kg per m³', vu = us ? 'ft³' : 'm³';
      const water = v.cem * v.wc;
      const vW = water / rw, vC = v.cem / (v.gc * rw), vCA = v.ca / (v.gca * rw), vA = v.air / 100 * V;
      const vFA = V - vW - vC - vCA - vA;
      if (vFA <= 0) return { warn: 'The other ingredients already fill the unit volume, so there is no room for fine aggregate. Reduce the cement or coarse aggregate content.' };
      const fa = vFA * v.gfa * rw, total = v.cem + water + v.ca + fa;
      return { out: [
        { l: 'Water mass', v: water, unit: mu, hi: 1 },
        { l: 'Water volume as liquid', v: us ? water / 8.34 : water, unit: us ? 'gal per yd³' : 'L per m³' },
        { l: 'Absolute volume of water', v: vW, unit: vu },
        { l: 'Absolute volume of cement', v: vC, unit: vu },
        { l: 'Absolute volume of coarse aggregate', v: vCA, unit: vu },
        { l: 'Volume of air', v: vA, unit: vu },
        { l: 'Absolute volume of fine aggregate (the remainder)', v: vFA, unit: vu },
        { l: 'Fine aggregate mass, SSD', v: fa, unit: mu, hi: 1 },
        { l: 'Total batch mass', v: total, unit: mu },
        { l: 'Fresh unit weight', v: total / V, unit: us ? 'lb/ft³' : 'kg/m³' }
      ], note: 'Aggregate masses are saturated surface-dry. Adjust the batch water and aggregate masses for the actual moisture content of the stockpiles.' };
    },
    formula:
      '<div class="eq">Absolute volume = mass / (specific gravity × density of water)</div>' +
      '<div class="eq">V<sub>fine</sub> = unit volume − V<sub>water</sub> − V<sub>cement</sub> − V<sub>coarse</sub> − V<sub>air</sub></div>' +
      '<p>The unit volume is 27 ft³ (1 yd³) in US units and 1 m³ in SI. Water density is 62.4 lb/ft³ or 1000 kg/m³, and 8.34 lb per gallon. This is the bookkeeping step of the ACI 211.1 absolute volume method. Choosing the water content, w/c ratio, and coarse aggregate content from the ACI 211.1 tables is up to you.</p>'
  });
})();
