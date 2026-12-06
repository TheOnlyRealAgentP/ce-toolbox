// Transportation (traffic, signals, geometric design, pavement, demand) and surveying.
(function () {
  'use strict';
  const add = CE.add, g = CE.g, fmt = CE.fmt;
  const TR = 'Transportation', SV = 'Surveying';
  const MI = 1.609344;
  const rad = function (d) { return d * Math.PI / 180; };
  const deg = function (r) { return r * 180 / Math.PI; };

  // ---------- shared helpers ----------
  function pad2(x) { return (x < 10 ? '0' : '') + x; }
  // Degrees to a D°MM'SS.S" string.
  function dms(d) {
    const sgn = d < 0 ? '-' : '';
    const a = Math.abs(d);
    let D = Math.floor(a), mf = (a - D) * 60, M = Math.floor(mf), S = Math.round((mf - M) * 600) / 10;
    if (S >= 60) { S = 0; M++; }
    if (M >= 60) { M = 0; D++; }
    return sgn + D + '°' + pad2(M) + "'" + (S < 10 ? '0' : '') + S.toFixed(1) + '"';
  }
  function normAz(a) { a = a % 360; return a < 0 ? a + 360 : a; }
  function bearing(az) {
    const a = normAz(az);
    if (a <= 90) return 'N ' + dms(a) + ' E';
    if (a <= 180) return 'S ' + dms(180 - a) + ' E';
    if (a <= 270) return 'S ' + dms(a - 180) + ' W';
    return 'N ' + dms(360 - a) + ' W';
  }
  // Standard normal CDF (Abramowitz and Stegun 7.1.26) and its inverse by bisection.
  function ncdf(z) {
    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.3275911 * x);
    const erf = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
  }
  function ninv(p) { return CE.bisect(function (z) { return ncdf(z) - p; }, -8, 8); }
  const lenU = function (sys) { return sys === 'us' ? 'ft' : 'm'; };
  // Shoelace area and perimeter of a closed polygon given as [x, y] pairs.
  function polyArea(pts) {
    let s = 0, per = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      s += p[0] * q[1] - q[0] * p[1];
      per += Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
    return { area: Math.abs(s) / 2, per: per };
  }
  function areaOut(aDisp, sys) {
    const m2 = sys === 'us' ? aDisp * 0.09290304 : aDisp;
    return [{ l: 'Area', v: m2, u: 'A', hi: 1 }, { l: 'Area', v: m2 / 1e4, u: 'ha', hi: 1 }];
  }

  // =====================================================================
  // TRANSPORTATION
  // =====================================================================

  add({
    id: 'tr-stream', cat: TR,
    title: 'Traffic stream and Greenshields model',
    desc: 'Capacity, speed, and density from free-flow speed and jam density, plus the two operating points, headway, and spacing at a given flow.',
    keys: 'flow speed density fundamental diagram capacity jam density headway spacing traffic flow theory',
    inputs: [
      { k: 'uf', label: 'Free-flow speed u<sub>f</sub>', u: 'spd', d: [100, 60] },
      { k: 'kj', label: function (s) { return 'Jam density k<sub>j</sub> (' + (s === 'us' ? 'veh/mi' : 'veh/km') + ' per lane)'; }, d: [75, 120], unit: '', cv: 1.609344 },
      { k: 'q', label: 'Flow of interest q', d: 1500, unit: 'veh/h' }
    ],
    compute: function (v, sys) {
      const ku = sys === 'us' ? 'veh/mi' : 'veh/km', kf = sys === 'us' ? MI : 1;
      const uf = v.uf, kj = v.kj / kf; // km/h, veh/km
      if (!(uf > 0 && kj > 0)) return { warn: 'Free-flow speed and jam density must be greater than zero.' };
      if (v.q < 0) return { warn: 'Flow cannot be negative.' };
      const qm = uf * kj / 4;
      const out = [
        { l: 'Capacity q<sub>max</sub> = u<sub>f</sub>k<sub>j</sub>/4', v: qm, unit: 'veh/h', hi: 1 },
        { l: 'Speed at capacity u<sub>f</sub>/2', v: uf / 2, u: 'spd' },
        { l: 'Density at capacity k<sub>j</sub>/2', v: kj / 2 * kf, unit: ku }
      ];
      if (v.q > qm) return { out: out, warn: 'The flow of interest is above capacity, so no steady operating point exists.' };
      if (v.q > 0) {
        const s = Math.sqrt(1 - v.q / qm), k1 = kj / 2 * (1 - s), k2 = kj / 2 * (1 + s);
        out.push(
          { l: 'Uncongested density', v: k1 * kf, unit: ku, hi: 1 },
          { l: 'Uncongested speed', v: uf * (1 - k1 / kj), u: 'spd', hi: 1 },
          { l: 'Congested density', v: k2 * kf, unit: ku },
          { l: 'Congested speed', v: uf * (1 - k2 / kj), u: 'spd' },
          { l: 'Average headway 3600/q', v: 3600 / v.q, unit: 's' },
          { l: 'Average spacing 1/k (uncongested)', v: 1000 / k1, u: 'L' },
          { l: 'Average spacing 1/k (congested)', v: 1000 / k2, u: 'L' });
      }
      return { out: out };
    },
    formula:
      '<div class="eq">q = u·k, headway h = 1/q, spacing s = 1/k</div>' +
      '<div class="eq">Greenshields: u = u<sub>f</sub>(1 − k/k<sub>j</sub>), q = u<sub>f</sub>(k − k²/k<sub>j</sub>)</div>' +
      '<div class="eq">q<sub>max</sub> = u<sub>f</sub>k<sub>j</sub>/4 at k = k<sub>j</sub>/2 and u = u<sub>f</sub>/2</div>' +
      '<p>Greenshields assumes a straight-line speed-density relationship. Every flow below capacity has two solutions: one uncongested and one congested. Speeds are space mean speeds.</p>'
  });

  add({
    id: 'tr-phf', cat: TR,
    title: 'Peak hour factor, design hourly volume, and growth',
    desc: 'Peak hour factor from four 15-minute counts, design hourly volumes from AADT with K and D factors, and future traffic from a growth rate.',
    keys: 'PHF DHV DDHV K factor D factor AADT growth compound traffic volume',
    inputs: [
      { k: 'c', label: 'Four 15-minute counts in the peak hour (veh)', text: true, rows: 2, d: '250 300 325 275' },
      { k: 'aadt', label: 'AADT', d: 20000, unit: 'veh/day' },
      { k: 'K', label: 'K factor (share of AADT in the design hour)', d: 10, unit: '%' },
      { k: 'D', label: 'D factor (share in the peak direction)', d: 60, unit: '%' },
      { k: 'r', label: 'Annual growth rate', d: 2, unit: '%' },
      { k: 'n', label: 'Years of growth', d: 20, unit: 'yr' }
    ],
    compute: function (v) {
      const c = CE.parseNums(v.c);
      if (c.length !== 4 || c.some(function (x) { return !(x >= 0); })) return { warn: 'Enter exactly four 15-minute counts.' };
      const V = c[0] + c[1] + c[2] + c[3], mx = Math.max.apply(null, c);
      if (!(mx > 0)) return { warn: 'At least one count must be greater than zero.' };
      if (!(v.aadt >= 0 && v.K >= 0 && v.D >= 0 && v.n >= 0)) return { warn: 'AADT, K, D, and years cannot be negative.' };
      const dhv = v.aadt * v.K / 100, f = Math.pow(1 + v.r / 100, v.n);
      return { out: [
        { l: 'Peak hour volume V', v: V, unit: 'veh/h' },
        { l: 'Peak hour factor PHF', v: V / (4 * mx), unit: '', hi: 1 },
        { l: 'Peak 15-minute flow rate V/PHF', v: 4 * mx, unit: 'veh/h', hi: 1 },
        { l: 'Design hourly volume DHV = AADT·K', v: dhv, unit: 'veh/h' },
        { l: 'Directional design hourly volume DDHV = AADT·K·D', v: dhv * v.D / 100, unit: 'veh/h', hi: 1 },
        { l: 'Growth factor (1 + r)ⁿ', v: f, unit: '' },
        { l: 'Future AADT', v: v.aadt * f, unit: 'veh/day' },
        { l: 'Future DDHV', v: dhv * v.D / 100 * f, unit: 'veh/h' }
      ] };
    },
    formula:
      '<div class="eq">PHF = V / (4·V<sub>15,max</sub>), peak flow rate v = V / PHF</div>' +
      '<div class="eq">DHV = AADT·K, DDHV = AADT·K·D, future volume = present volume·(1 + r)ⁿ</div>' +
      '<p>PHF ranges from 0.25 (all traffic in one 15-minute period) to 1.00 (uniform flow). K and D are decimals in the equations.</p>'
  });

  add({
    id: 'tr-queue', cat: TR,
    title: 'Queuing: D/D/1, M/M/1, and M/D/1',
    desc: 'Queue length and delay for a deterministic bottleneck that is restricted for a period, or for random arrivals at a single server.',
    keys: 'queue delay bottleneck incident toll booth poisson exponential deterministic waiting time',
    inputs: [
      { k: 'm', label: 'Model', options: [['dd1', 'D/D/1: bottleneck with a temporary restriction'], ['mm1', 'M/M/1: random arrivals, exponential service'], ['md1', 'M/D/1: random arrivals, constant service']] },
      { k: 'lam', label: 'Arrival rate λ', d: 1200, unit: 'veh/h' },
      { k: 'mu', label: 'Service (departure) rate μ', d: 1800, unit: 'veh/h' },
      { k: 'mur', label: 'Restricted departure rate μ<sub>r</sub>', d: 600, unit: 'veh/h', show: function (v) { return v.m === 'dd1'; } },
      { k: 'tr', label: 'Duration of the restriction', d: 20, unit: 'min', show: function (v) { return v.m === 'dd1'; } }
    ],
    compute: function (v) {
      const lam = v.lam, mu = v.mu;
      if (!(lam > 0 && mu > 0)) return { warn: 'Arrival and service rates must be greater than zero.' };
      if (!(lam < mu)) return { warn: 'The arrival rate must be less than the service rate, or the queue grows without limit.' };
      const rho = lam / mu;
      if (v.m === 'dd1') {
        if (!(v.mur >= 0 && v.tr > 0)) return { warn: 'The restricted rate cannot be negative and the duration must be greater than zero.' };
        if (v.mur >= lam) return { out: [{ l: 'Maximum queue', v: 0, unit: 'veh' }], warn: 'The restricted rate is at least the arrival rate, so no queue forms.' };
        const qm = (lam - v.mur) / 60 * v.tr, tc = qm / ((mu - lam) / 60), T = v.tr + tc;
        const total = 0.5 * qm * T, nveh = lam / 60 * T;
        return { out: [
          { l: 'Maximum queue', v: qm, unit: 'veh', hi: 1 },
          { l: 'Time to clear after the restriction ends', v: tc, unit: 'min' },
          { l: 'Total duration of the queue', v: T, unit: 'min', hi: 1 },
          { l: 'Total delay', v: total, unit: 'veh·min', hi: 1 },
          { l: 'Vehicles delayed', v: nveh, unit: 'veh' },
          { l: 'Average delay per delayed vehicle', v: total / nveh, unit: 'min' },
          { l: 'Longest delay to any vehicle (first in, first out)', v: v.tr * (1 - v.mur / lam), unit: 'min' }
        ] };
      }
      const md = v.m === 'md1';
      const Lq = md ? rho * rho / (2 * (1 - rho)) : rho * rho / (1 - rho);
      const Wq = Lq / lam * 3600, W = Wq + 3600 / mu;
      return { out: [
        { l: 'Traffic intensity ρ = λ/μ', v: rho, unit: '' },
        { l: 'Average number waiting in the queue L<sub>q</sub>', v: Lq, unit: 'veh', hi: 1 },
        { l: 'Average number in the system L', v: Lq + rho, unit: 'veh' },
        { l: 'Average wait in the queue W<sub>q</sub>', v: Wq, unit: 's', hi: 1 },
        { l: 'Average time in the system W', v: W, unit: 's' }
      ] };
    },
    formula:
      '<p>D/D/1 with a restriction lasting t<sub>r</sub>:</p>' +
      '<div class="eq">Q<sub>max</sub> = (λ − μ<sub>r</sub>)t<sub>r</sub>, clearing time t<sub>c</sub> = Q<sub>max</sub> / (μ − λ), total delay = ½·Q<sub>max</sub>·(t<sub>r</sub> + t<sub>c</sub>)</div>' +
      '<p>M/M/1 (ρ = λ/μ):</p><div class="eq">L<sub>q</sub> = ρ² / (1 − ρ), W<sub>q</sub> = ρ / (μ − λ), W = 1 / (μ − λ)</div>' +
      '<p>M/D/1:</p><div class="eq">L<sub>q</sub> = ρ² / [2(1 − ρ)], W<sub>q</sub> = ρ / [2μ(1 − ρ)], W = (2 − ρ) / [2μ(1 − ρ)]</div>' +
      '<p>In the D/D/1 case arrivals are uniform, the queue starts empty, and the total delay is the area between the arrival and departure curves. The steady-state formulas need ρ below 1.</p>'
  });

  add({
    id: 'tr-change', cat: TR,
    title: 'Signal change intervals (yellow and all-red)',
    desc: 'Yellow change interval and all-red clearance interval from approach speed, grade, and intersection width, using the ITE kinematic equations.',
    keys: 'yellow time all red clearance interval ITE dilemma zone signal timing',
    inputs: [
      { k: 'V', label: 'Approach speed (85th percentile)', u: 'spd', d: [70, 45] },
      { k: 't', label: 'Perception-reaction time t', d: 1.0, unit: 's' },
      { k: 'a', label: 'Deceleration rate a', u: 'acc', d: [3.05, 10] },
      { k: 'G', label: 'Approach grade G (+ uphill, − downhill)', d: 0, unit: '%' },
      { k: 'W', label: 'Intersection width W (stop line to far side)', u: 'L', d: [18, 60] },
      { k: 'Lv', label: 'Vehicle length L', u: 'L', d: [6, 20] }
    ],
    compute: function (v, sys) {
      const sp = v.V / 3.6, den = 2 * v.a + 2 * g(sys) * v.G / 100;
      if (!(sp > 0 && v.a > 0 && v.t >= 0)) return { warn: 'Speed and deceleration must be greater than zero.' };
      if (den <= 0) return { warn: 'The downgrade is too steep for this deceleration rate.' };
      if (v.W < 0 || v.Lv < 0) return { warn: 'Width and vehicle length cannot be negative.' };
      const y = v.t + sp / den, ar = (v.W + v.Lv) / sp;
      return { out: [
        { l: 'Yellow change interval Y', v: y, unit: 's', hi: 1 },
        { l: 'All-red clearance interval AR', v: ar, unit: 's', hi: 1 },
        { l: 'Total change period Y + AR', v: y + ar, unit: 's' },
        { l: 'Stopping distance at a comfortable deceleration', v: sp * v.t + sp * sp / den, u: 'L' }
      ], note: 'Agencies usually round the yellow up and keep it between 3 and 6 seconds.' };
    },
    formula:
      '<div class="eq">Y = t + v / (2a + 2gG), AR = (W + L) / v</div>' +
      '<p>ITE kinematic model. v is the approach speed in m/s or ft/s and G is a decimal. Common defaults are t = 1.0 s, a = 3.05 m/s² (10 ft/s²), and L = 6 m (20 ft). Some agencies shorten the all-red by a start-up allowance for the conflicting movement or use the posted speed plus an increment. Follow your course or agency policy.</p>'
  });

  add({
    id: 'tr-webster', cat: TR,
    title: 'Webster optimum cycle length and green splits',
    desc: 'Optimum and minimum cycle lengths and the effective green for each phase from the critical flow ratios and lost time.',
    keys: 'signal timing cycle length webster critical lane group flow ratio green split lost time',
    inputs: [
      { k: 'y', label: 'Critical flow ratio v/s for each phase', text: true, rows: 2, d: '0.30 0.25' },
      { k: 'l', label: 'Lost time per phase', d: 4, unit: 's' },
      { k: 'C', label: 'Cycle length to split (0 = use the Webster optimum)', d: 0, unit: 's' }
    ],
    compute: function (v) {
      const y = CE.parseNums(v.y);
      if (!y.length || y.some(function (x) { return !(x > 0); })) return { warn: 'Enter one positive flow ratio for each phase.' };
      if (!(v.l >= 0)) return { warn: 'Lost time cannot be negative.' };
      const Y = y.reduce(function (a, b) { return a + b; }, 0), L = v.l * y.length;
      if (Y >= 1) return { out: [{ l: 'Sum of critical flow ratios Y', v: Y, unit: '' }], warn: 'The sum of the critical flow ratios is 1 or more. The intersection is over capacity and no cycle length works.' };
      const Co = (1.5 * L + 5) / (1 - Y), Cm = L / (1 - Y), C = v.C > 0 ? v.C : Co;
      const out = [
        { l: 'Sum of critical flow ratios Y', v: Y, unit: '' },
        { l: 'Total lost time L', v: L, unit: 's' },
        { l: 'Webster optimum cycle length C<sub>o</sub>', v: Co, unit: 's', hi: 1 },
        { l: 'Minimum cycle length (X<sub>c</sub> = 1)', v: Cm, unit: 's' },
        { l: 'Cycle length used for the splits', v: C, unit: 's' }
      ];
      if (C <= L) return { out: out, warn: 'The cycle length must be longer than the total lost time.' };
      y.forEach(function (yi, i) { out.push({ l: 'Effective green, phase ' + (i + 1), v: (C - L) * yi / Y, unit: 's', hi: 1 }); });
      out.push({ l: 'Critical v/c ratio X<sub>c</sub> at this cycle', v: Y * C / (C - L), unit: '' });
      const res = { out: out, note: 'Round the cycle length up to a practical value (often the next 5 s) and enter it above to recompute the splits.' };
      if (C < Cm) res.warn = 'This cycle length is shorter than the minimum, so the critical movements are over capacity.';
      return res;
    },
    formula:
      '<div class="eq">C<sub>o</sub> = (1.5L + 5) / (1 − Y), C<sub>min</sub> = L / (1 − Y)</div>' +
      '<div class="eq">g<sub>i</sub> = (C − L)·y<sub>i</sub> / Y, X<sub>c</sub> = Y·C / (C − L)</div>' +
      '<p>y<sub>i</sub> is the highest flow ratio (volume divided by saturation flow) in phase i, Y is their sum, and L is the total lost time per cycle. Webster\'s formula minimizes delay for random arrivals at an isolated intersection.</p>'
  });

  add({
    id: 'tr-lanegroup', cat: TR,
    title: 'Signalized lane group: capacity and uniform delay',
    desc: 'Capacity, volume-to-capacity ratio, Webster uniform delay, and the queue at the start of green for one lane group.',
    keys: 'signal capacity v/c saturation flow effective green uniform delay queue intersection',
    inputs: [
      { k: 'v', label: 'Volume (flow rate) v', d: 600, unit: 'veh/h' },
      { k: 's', label: 'Saturation flow rate s', d: 1800, unit: 'veh/h' },
      { k: 'g', label: 'Effective green g', d: 30, unit: 's' },
      { k: 'C', label: 'Cycle length C', d: 60, unit: 's' }
    ],
    compute: function (v) {
      if (!(v.v >= 0 && v.s > 0 && v.g > 0 && v.C > 0)) return { warn: 'Saturation flow, green, and cycle length must be greater than zero.' };
      if (v.g > v.C) return { warn: 'Effective green cannot be longer than the cycle.' };
      const gc = v.g / v.C, c = v.s * gc, X = v.v / c, r = v.C - v.g;
      const d1 = 0.5 * v.C * Math.pow(1 - gc, 2) / (1 - Math.min(1, X) * gc);
      const res = { out: [
        { l: 'Green ratio g/C', v: gc, unit: '' },
        { l: 'Capacity c = s·g/C', v: c, unit: 'veh/h', hi: 1 },
        { l: 'Volume-to-capacity ratio X', v: X, unit: '', hi: 1 },
        { l: 'Uniform delay d₁', v: d1, unit: 's/veh', hi: 1 },
        { l: 'Queue at the start of green (uniform arrivals)', v: v.v * r / 3600, unit: 'veh' },
        { l: 'Time for the queue to clear after green starts', v: v.s > v.v ? v.v * r / (v.s - v.v) : Infinity, unit: 's' }
      ] };
      if (X > 1) res.warn = 'Volume exceeds capacity (X above 1). The queue grows every cycle and the uniform delay term alone understates the delay.';
      return res;
    },
    formula:
      '<div class="eq">c = s·(g/C), X = v/c</div>' +
      '<div class="eq">d₁ = 0.5·C·(1 − g/C)² / [1 − min(1, X)·g/C]</div>' +
      '<p>d₁ is the uniform delay term, the same in Webster\'s formula and in the Highway Capacity Manual. Total control delay in the HCM adds an incremental (random and oversaturation) term and an initial queue term, which are not included here.</p>'
  });

  add({
    id: 'tr-vclength', cat: TR,
    title: 'Minimum vertical curve length for sight distance',
    desc: 'Minimum length and K value of a crest or sag vertical curve that provides a given sight distance.',
    keys: 'crest sag sight distance K value headlight eye height object height AASHTO green book',
    inputs: [
      { k: 'ty', label: 'Curve type', options: [['crest', 'Crest (line of sight over the hill)'], ['sag', 'Sag (headlight criterion)']] },
      { k: 'A', label: 'Algebraic grade difference |G₂ − G₁|', d: 5, unit: '%' },
      { k: 'S', label: 'Sight distance S', u: 'L', d: [185, 570] },
      { k: 'h1', label: 'Driver eye height h₁', u: 'L', d: [1.08, 3.5], show: function (v) { return v.ty === 'crest'; } },
      { k: 'h2', label: 'Object height h₂', u: 'L', d: [0.6, 2], show: function (v) { return v.ty === 'crest'; } },
      { k: 'H', label: 'Headlight height H', u: 'L', d: [0.6, 2], show: function (v) { return v.ty === 'sag'; } },
      { k: 'b', label: 'Upward beam angle β', d: 1, unit: '°', show: function (v) { return v.ty === 'sag'; } }
    ],
    compute: function (v, sys) {
      const A = Math.abs(v.A), S = v.S;
      if (!(A > 0 && S > 0)) return { warn: 'The grade difference and sight distance must be greater than zero.' };
      let den;
      if (v.ty === 'crest') {
        if (!(v.h1 > 0 && v.h2 >= 0)) return { warn: 'Eye height must be positive and object height cannot be negative.' };
        den = 200 * Math.pow(Math.sqrt(v.h1) + Math.sqrt(v.h2), 2);
      } else {
        if (!(v.H >= 0 && v.b >= 0 && v.b < 45)) return { warn: 'Check the headlight height and beam angle.' };
        den = 200 * (v.H + S * Math.tan(rad(v.b)));
        if (!(den > 0)) return { warn: 'Headlight height and beam angle cannot both be zero.' };
      }
      let L = A * S * S / den, cs = 'S less than L';
      if (L < S) { L = Math.max(0, 2 * S - den / A); cs = 'S greater than L'; }
      const Ld = CE.fromSI(L, 'L', sys);
      return { out: [
        { l: 'Minimum curve length L', v: L, u: 'L', hi: 1 },
        { l: 'Governing case', t: cs },
        { l: 'K = L / A', v: Ld / A, unit: (sys === 'us' ? 'ft' : 'm') + ' per %', hi: 1 }
      ], note: L === 0 ? 'The sight distance is available without a curve, so the length is set by other criteria such as comfort or a minimum of about three times the design speed.' : undefined };
    },
    formula:
      '<p>Crest:</p><div class="eq">S &lt; L: L = A·S² / [200(√h₁ + √h₂)²], &nbsp; S &gt; L: L = 2S − 200(√h₁ + √h₂)² / A</div>' +
      '<p>Sag (headlight sight distance):</p><div class="eq">S &lt; L: L = A·S² / [200(H + S·tan β)], &nbsp; S &gt; L: L = 2S − 200(H + S·tan β) / A</div>' +
      '<p>A is in percent. Defaults follow the AASHTO Green Book (2011 and 2018 editions) for stopping sight distance: eye height 1.08 m (3.5 ft), object height 0.60 m (2.0 ft), headlight height 0.60 m (2.0 ft), and a 1° upward beam. With these the crest denominator is 658 (SI) or 2158 (US) and the sag denominator is 120 + 3.5S (SI) or 400 + 3.5S (US). For passing sight distance use an object height of 1.08 m (3.5 ft). The default sight distances are the design stopping sight distances for 100 km/h and 60 mph.</p>'
  });

  add({
    id: 'tr-hso', cat: TR,
    title: 'Horizontal sight line offset',
    desc: 'Clear distance needed from the centerline of the inside lane to a sight obstruction on the inside of a horizontal curve.',
    keys: 'middle ordinate sight obstruction horizontal curve sight distance HSO clearance',
    inputs: [
      { k: 'R', label: 'Radius to the centerline of the inside lane R', u: 'L', d: [300, 1000] },
      { k: 'S', label: 'Sight distance S', u: 'L', d: [185, 570] }
    ],
    compute: function (v) {
      if (!(v.R > 0 && v.S > 0)) return { warn: 'Radius and sight distance must be greater than zero.' };
      const th = v.S / (2 * v.R);
      if (th >= Math.PI / 2) return { warn: 'The sight distance is too long for this radius (it spans more than a half circle).' };
      return { out: [
        { l: 'Horizontal sight line offset HSO', v: v.R * (1 - Math.cos(th)), u: 'L', hi: 1 },
        { l: 'Angle subtended by the sight distance', v: deg(2 * th), unit: '°' }
      ] };
    },
    formula:
      '<div class="eq">HSO = R·[1 − cos(28.65·S / R)] (angle in degrees) = R·[1 − cos(S / 2R)] (radians)</div>' +
      '<p>Valid when the sight distance is no longer than the curve. S is measured along the centerline of the inside lane. The inverse form is S = (R / 28.65)·cos⁻¹[(R − HSO) / R].</p>'
  });

  add({
    id: 'tr-super', cat: TR,
    title: 'Superelevation required on a curve',
    desc: 'Superelevation rate needed for a given speed, radius, and side friction factor.',
    keys: 'superelevation rate banking side friction curve design e',
    inputs: [
      { k: 'V', label: 'Design speed V', u: 'spd', d: [100, 60] },
      { k: 'R', label: 'Curve radius R', u: 'L', d: [400, 1200] },
      { k: 'f', label: 'Side friction factor f', d: 0.12, unit: '' }
    ],
    compute: function (v, sys) {
      const sp = v.V / 3.6;
      if (!(sp > 0 && v.R > 0)) return { warn: 'Speed and radius must be greater than zero.' };
      const tot = sp * sp / (g(sys) * v.R), e = tot - v.f;
      const res = { out: [
        { l: 'Total demand e + f = V²/(gR)', v: tot, unit: '' },
        { l: 'Required superelevation e', v: e * 100, unit: '%', hi: 1 },
        { l: 'Side friction needed with no superelevation', v: tot, unit: '' }
      ] };
      if (e <= 0) res.note = 'Side friction alone is enough at this speed and radius. Normal crown or a nominal cross slope can be used.';
      else if (e > 0.12) res.warn = 'The required rate is above 12%, the highest maximum used in practice. Increase the radius or lower the speed.';
      return res;
    },
    formula:
      '<div class="eq">e + f = V² / (gR)</div>' +
      '<div class="eq">US: e + f = V² / (15R), V in mph, R in ft. SI: e + f = V² / (127R), V in km/h, R in m</div>' +
      '<p>Simplified curve equation (the 1 − ef term is taken as 1). e is a decimal in the equations. This gives the rate needed if side friction is fully used at the value you enter. AASHTO design tables distribute e and f differently for radii above the minimum, so they give higher rates.</p>'
  });

  add({
    id: 'tr-runoff', cat: TR,
    title: 'Superelevation runoff and tangent runout',
    desc: 'Minimum superelevation runoff length and tangent runout length from the AASHTO relative gradient method.',
    keys: 'superelevation transition runoff runout relative gradient AASHTO',
    inputs: [
      { k: 'w', label: 'Lane width w', u: 'L', d: [3.6, 12] },
      { k: 'n', label: 'Number of lanes rotated n₁', d: 1, unit: '' },
      { k: 'e', label: 'Design superelevation rate e<sub>d</sub>', d: 6, unit: '%' },
      { k: 'nc', label: 'Normal cross slope e<sub>NC</sub>', d: 2, unit: '%' },
      { k: 'D', label: 'Maximum relative gradient Δ', d: 0.45, unit: '%' },
      { k: 'bw', label: 'Adjustment for lanes rotated b<sub>w</sub>', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!(v.w > 0 && v.n > 0 && v.e > 0 && v.D > 0 && v.bw > 0 && v.nc >= 0)) return { warn: 'All inputs must be greater than zero (the normal cross slope may be zero).' };
      const Lr = v.w * v.n * v.e / v.D * v.bw;
      return { out: [
        { l: 'Superelevation runoff length L<sub>r</sub>', v: Lr, u: 'L', hi: 1 },
        { l: 'Tangent runout length L<sub>t</sub>', v: v.nc / v.e * Lr, u: 'L', hi: 1 },
        { l: 'Total transition length', v: Lr * (1 + v.nc / v.e), u: 'L' }
      ] };
    },
    formula:
      '<div class="eq">L<sub>r</sub> = (w·n₁·e<sub>d</sub> / Δ)·b<sub>w</sub>, L<sub>t</sub> = (e<sub>NC</sub> / e<sub>d</sub>)·L<sub>r</sub></div>' +
      '<p>AASHTO Green Book method. e<sub>d</sub> and Δ are both in percent. Δ falls as design speed rises (the Green Book lists about 0.78% at the lowest design speeds down to about 0.35% at the highest, for example 0.50% at 50 mph and 0.45% at 60 mph). b<sub>w</sub> is 1.00 for one lane rotated, 0.75 for two, and 0.67 for three. Look up Δ in your edition of the Green Book for your design speed.</p>'
  });

  add({
    id: 'tr-spiral', cat: TR,
    title: 'Spiral transition curve',
    desc: 'Minimum spiral length, spiral angle, coordinates of the SC, and the tangent length of a spiral-curve-spiral alignment.',
    keys: 'spiral clothoid transition curve easement TS SC shift throw',
    inputs: [
      { k: 'V', label: 'Design speed V', u: 'spd', d: [100, 60] },
      { k: 'R', label: 'Radius of the circular curve R', u: 'L', d: [300, 1000] },
      { k: 'C', label: function (s) { return 'Rate of increase of lateral acceleration C (' + (s === 'us' ? 'ft/s³' : 'm/s³') + ')'; }, d: [0.6, 2], unit: '', cv: 3.28084 },
      { k: 'Ls', label: 'Spiral length L<sub>s</sub> (0 = use the minimum)', u: 'L', d: [0, 0] },
      { k: 'D', label: 'Total deflection angle Δ', d: 40, unit: '°' }
    ],
    compute: function (v, sys) {
      const sp = v.V / 3.6, C = sys === 'us' ? v.C * 0.3048 : v.C;
      if (!(sp > 0 && v.R > 0 && C > 0)) return { warn: 'Speed, radius, and C must be greater than zero.' };
      if (!(v.D > 0 && v.D < 180)) return { warn: 'The deflection angle must be between 0° and 180°.' };
      const Lmin = Math.pow(sp, 3) / (v.R * C), Ls = v.Ls > 0 ? v.Ls : Lmin;
      const th = Ls / (2 * v.R);
      const Xs = Ls * (1 - th * th / 10 + Math.pow(th, 4) / 216), Ys = Ls * (th / 3 - Math.pow(th, 3) / 42 + Math.pow(th, 5) / 1320);
      const p = Ys - v.R * (1 - Math.cos(th)), k = Xs - v.R * Math.sin(th);
      const Dc = rad(v.D) - 2 * th;
      const res = { out: [
        { l: 'Minimum spiral length', v: Lmin, u: 'L' },
        { l: 'Spiral length used L<sub>s</sub>', v: Ls, u: 'L', hi: 1 },
        { l: 'Spiral angle θ<sub>s</sub>', v: deg(th), unit: '°', hi: 1 },
        { l: 'X<sub>s</sub> (along the tangent, TS to SC)', v: Xs, u: 'L' },
        { l: 'Y<sub>s</sub> (offset from the tangent at SC)', v: Ys, u: 'L' },
        { l: 'Shift p', v: p, u: 'L' },
        { l: 'Tangent extension k', v: k, u: 'L' },
        { l: 'Tangent length T<sub>s</sub> (PI to TS)', v: (v.R + p) * Math.tan(rad(v.D) / 2) + k, u: 'L', hi: 1 },
        { l: 'Central angle of the circular arc Δ<sub>c</sub>', v: deg(Dc), unit: '°' },
        { l: 'Length of the circular arc', v: v.R * Dc, u: 'L' }
      ] };
      if (Dc < 0) res.warn = 'The two spirals use more than the total deflection angle. Shorten the spiral or increase Δ.';
      return res;
    },
    formula:
      '<div class="eq">Minimum L<sub>s</sub> = v³ / (R·C), or 3.15V³/(RC) in US units (mph, ft) and 0.0214V³/(RC) in SI (km/h, m)</div>' +
      '<div class="eq">θ<sub>s</sub> = L<sub>s</sub> / (2R), X<sub>s</sub> = L<sub>s</sub>(1 − θ<sub>s</sub>²/10 + θ<sub>s</sub>⁴/216), Y<sub>s</sub> = L<sub>s</sub>(θ<sub>s</sub>/3 − θ<sub>s</sub>³/42 + θ<sub>s</sub>⁵/1320)</div>' +
      '<div class="eq">p = Y<sub>s</sub> − R(1 − cos θ<sub>s</sub>), k = X<sub>s</sub> − R·sin θ<sub>s</sub>, T<sub>s</sub> = (R + p)·tan(Δ/2) + k, Δ<sub>c</sub> = Δ − 2θ<sub>s</sub></div>' +
      '<p>Clothoid spiral with equal spirals at both ends, θ<sub>s</sub> in radians. C is usually taken between 0.3 and 0.9 m/s³ (1 and 3 ft/s³). Many agencies set the spiral length equal to the superelevation runoff length instead.</p>'
  });

  add({
    id: 'tr-flex', cat: TR,
    title: 'Flexible pavement design (AASHTO 1993)',
    desc: 'Required structural number from the AASHTO 1993 design equation, and the subbase thickness needed for given surface and base layers.',
    keys: 'structural number SN ESAL reliability resilient modulus serviceability layer coefficient asphalt pavement',
    inputs: [
      { k: 'W', label: 'Design traffic W₁₈ (18-kip ESALs)', d: 5000000, unit: 'ESAL' },
      { k: 'R', label: 'Reliability R', d: 95, unit: '%' },
      { k: 'So', label: 'Overall standard deviation S₀', d: 0.45, unit: '' },
      { k: 'dP', label: 'Serviceability loss ΔPSI', d: 1.9, unit: '' },
      { k: 'MR', label: 'Subgrade resilient modulus M<sub>R</sub>', u: 'fcp', d: [50, 7500] },
      { k: 'a1', label: 'Surface layer coefficient a₁', d: 0.44, unit: 'per in' },
      { k: 'D1', label: 'Surface thickness D₁', u: 'mm', d: [150, 6] },
      { k: 'a2', label: 'Base layer coefficient a₂', d: 0.14, unit: 'per in' },
      { k: 'm2', label: 'Base drainage coefficient m₂', d: 1, unit: '' },
      { k: 'D2', label: 'Base thickness D₂', u: 'mm', d: [200, 8] },
      { k: 'a3', label: 'Subbase layer coefficient a₃', d: 0.11, unit: 'per in' },
      { k: 'm3', label: 'Subbase drainage coefficient m₃', d: 1, unit: '' }
    ],
    compute: function (v) {
      if (!(v.W > 0 && v.So >= 0 && v.MR > 0)) return { warn: 'Traffic and resilient modulus must be greater than zero.' };
      if (!(v.R >= 50 && v.R < 100)) return { warn: 'Reliability must be at least 50% and below 100%.' };
      if (!(v.dP > 0 && v.dP < 2.7)) return { warn: 'ΔPSI must be between 0 and 2.7.' };
      if (!(v.a1 >= 0 && v.a2 >= 0 && v.a3 > 0 && v.m2 > 0 && v.m3 > 0 && v.D1 >= 0 && v.D2 >= 0)) return { warn: 'Check the layer coefficients and thicknesses.' };
      const ZR = -ninv(v.R / 100), psi = v.MR / 0.0068947573, lw = Math.log10(v.W);
      const rhs = function (SN) {
        return ZR * v.So + 9.36 * Math.log10(SN + 1) - 0.20 + Math.log10(v.dP / 2.7) / (0.40 + 1094 / Math.pow(SN + 1, 5.19)) + 2.32 * Math.log10(psi) - 8.07;
      };
      const SN = CE.bisect(function (x) { return rhs(x) - lw; }, 0.01, 30);
      if (!isFinite(SN)) return { warn: 'No structural number between 0 and 30 satisfies the equation for these inputs.' };
      const D1 = v.D1 / 25.4, D2 = v.D2 / 25.4, have = v.a1 * D1 + v.a2 * v.m2 * D2, D3 = Math.max(0, (SN - have) / (v.a3 * v.m3));
      return { out: [
        { l: 'Standard normal deviate Z<sub>R</sub>', v: ZR, unit: '' },
        { l: 'Required structural number SN', v: SN, unit: '', hi: 1 },
        { l: 'SN provided by surface and base', v: have, unit: '' },
        { l: 'Required subbase thickness D₃', v: D3 * 25.4, u: 'mm', hi: 1 }
      ], note: D3 === 0 ? 'The surface and base already provide the required structural number.' : 'Round layer thicknesses up to practical values (usually the next half inch or 10 mm).' };
    },
    formula:
      '<div class="eq">log₁₀W₁₈ = Z<sub>R</sub>S₀ + 9.36·log₁₀(SN + 1) − 0.20 + log₁₀[ΔPSI / (4.2 − 1.5)] / [0.40 + 1094 / (SN + 1)<sup>5.19</sup>] + 2.32·log₁₀M<sub>R</sub> − 8.07</div>' +
      '<div class="eq">SN = a₁D₁ + a₂m₂D₂ + a₃m₃D₃</div>' +
      '<p>AASHTO Guide for Design of Pavement Structures, 1993. The equation is in US units: M<sub>R</sub> in psi and thicknesses in inches, so SN and the layer coefficients are per inch in both unit systems. Z<sub>R</sub> is the standard normal deviate for the reliability (−1.645 at 95%). The equation is solved for SN by bisection. A full design also checks the SN needed above the base and above the subbase using each layer\'s modulus, which sets minimum D₁ and D₂. This tool only checks the total above the subgrade.</p>'
  });

  add({
    id: 'tr-esal', cat: TR,
    title: 'Design ESALs',
    desc: 'Cumulative 18-kip equivalent single axle loads in the design lane over the design period.',
    keys: 'ESAL equivalent single axle load truck factor growth factor design lane pavement traffic',
    inputs: [
      { k: 'aadt', label: 'First-year AADT (both directions)', d: 20000, unit: 'veh/day' },
      { k: 'T', label: 'Trucks', d: 10, unit: '%' },
      { k: 'Tf', label: 'Truck factor', d: 0.8, unit: 'ESAL/truck' },
      { k: 'D', label: 'Directional distribution', d: 50, unit: '%' },
      { k: 'L', label: 'Lane distribution (trucks in the design lane)', d: 90, unit: '%' },
      { k: 'r', label: 'Annual growth rate', d: 3, unit: '%' },
      { k: 'n', label: 'Design period', d: 20, unit: 'yr' }
    ],
    compute: function (v) {
      if (!(v.aadt >= 0 && v.T >= 0 && v.Tf >= 0 && v.D >= 0 && v.L >= 0 && v.n > 0)) return { warn: 'Inputs cannot be negative and the design period must be greater than zero.' };
      const r = v.r / 100, G = r === 0 ? v.n : (Math.pow(1 + r, v.n) - 1) / r;
      const first = v.aadt * v.T / 100 * v.Tf * v.D / 100 * v.L / 100 * 365;
      return { out: [
        { l: 'Growth factor G', v: G, unit: '' },
        { l: 'Trucks per day in the design lane', v: v.aadt * v.T / 100 * v.D / 100 * v.L / 100, unit: 'trucks/day' },
        { l: 'First-year ESALs', v: first, unit: 'ESAL' },
        { l: 'Design ESALs W₁₈', v: first * G, unit: 'ESAL', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">W₁₈ = AADT·T·T<sub>f</sub>·D·L·365·G, G = [(1 + r)ⁿ − 1] / r</div>' +
      '<p>T, D, L, and r are decimals in the equations. The truck factor is the average number of ESALs per truck, found from axle load data and load equivalency factors. With zero growth, G equals the number of years.</p>'
  });

  add({
    id: 'tr-gravity', cat: TR,
    title: 'Gravity model trip distribution',
    desc: 'Distribute trip productions among attraction zones in proportion to attractions and inversely to travel time.',
    keys: 'trip distribution gravity model friction factor four step travel demand productions attractions',
    inputs: [
      { k: 'P', label: 'Productions, one value per origin zone', text: true, rows: 2, d: '500 300' },
      { k: 'A', label: 'Attractions, one value per destination zone', text: true, rows: 2, d: '300 500' },
      { k: 't', label: 'Travel times: one row per origin, one column per destination', text: true, rows: 3, d: '5 10\n10 5' },
      { k: 'b', label: 'Exponent b in F = 1 / tᵇ', d: 2, unit: '' }
    ],
    compute: function (v) {
      const P = CE.parseNums(v.P), A = CE.parseNums(v.A), t = CE.parseTable(v.t);
      if (!P.length || !A.length) return { warn: 'Enter productions and attractions.' };
      if (P.concat(A).some(function (x) { return !(x >= 0); })) return { warn: 'Productions and attractions must be numbers that are not negative.' };
      if (t.length !== P.length || t.some(function (r) { return r.length !== A.length; })) return { warn: 'The travel time table needs ' + P.length + ' rows and ' + A.length + ' columns.' };
      if (t.some(function (r) { return r.some(function (x) { return !(x > 0); }); })) return { warn: 'Travel times must be greater than zero.' };
      const T = [], col = A.map(function () { return 0; }), out = [];
      for (let i = 0; i < P.length; i++) {
        const wts = A.map(function (a, j) { return a * Math.pow(t[i][j], -v.b); });
        const sum = wts.reduce(function (x, y) { return x + y; }, 0);
        if (!(sum > 0)) return { warn: 'Total attractions must be greater than zero.' };
        T.push(wts.map(function (wj, j) { const x = P[i] * wj / sum; col[j] += x; return x; }));
      }
      if (P.length * A.length <= 16) T.forEach(function (r, i) { r.forEach(function (x, j) { out.push({ l: 'Trips from zone ' + (i + 1) + ' to zone ' + (j + 1), v: x, unit: 'trips' }); }); });
      out.push({ l: 'Total trips', v: P.reduce(function (x, y) { return x + y; }, 0), unit: 'trips', hi: 1 });
      const head = ['From \\ To'].concat(A.map(function (a, j) { return 'Zone ' + (j + 1); })).concat(['Total']);
      const rows = T.map(function (r, i) { return ['Zone ' + (i + 1)].concat(r.map(fmt)).concat([fmt(P[i])]); });
      rows.push(['Computed attractions'].concat(col.map(fmt)).concat(['']));
      rows.push(['Target attractions'].concat(A.map(fmt)).concat(['']));
      return { out: out, html: CE.tbl(head, rows), note: 'This is one pass of a production-constrained model. If the computed attractions do not match the targets, adjust the attractions by target/computed and repeat.' };
    },
    formula:
      '<div class="eq">T<sub>ij</sub> = P<sub>i</sub>·A<sub>j</sub>F<sub>ij</sub> / Σ<sub>j</sub>(A<sub>j</sub>F<sub>ij</sub>), with F<sub>ij</sub> = 1 / t<sub>ij</sub>ᵇ</div>' +
      '<p>Singly constrained: each row sums to its production. Socioeconomic adjustment factors K<sub>ij</sub> are taken as 1.</p>'
  });

  add({
    id: 'tr-logit', cat: TR,
    title: 'Multinomial logit mode choice',
    desc: 'Share of trips choosing each mode from the utility of each alternative.',
    keys: 'mode choice logit utility probability mode split four step travel demand',
    inputs: [
      { k: 'U', label: 'Utility of each alternative', text: true, rows: 2, d: '-0.6 -1.1 -2.0' },
      { k: 'N', label: 'Total trips', d: 1000, unit: 'trips' }
    ],
    compute: function (v) {
      const U = CE.parseNums(v.U);
      if (U.length < 2 || U.some(function (x) { return !isFinite(x); })) return { warn: 'Enter at least two utilities.' };
      if (!(v.N >= 0)) return { warn: 'Total trips cannot be negative.' };
      const mx = Math.max.apply(null, U), ex = U.map(function (u) { return Math.exp(u - mx); });
      const sum = ex.reduce(function (a, b) { return a + b; }, 0), out = [];
      ex.forEach(function (e, i) { out.push({ l: 'Share of alternative ' + (i + 1), v: 100 * e / sum, unit: '%', hi: 1 }); });
      ex.forEach(function (e, i) { out.push({ l: 'Trips on alternative ' + (i + 1), v: v.N * e / sum, unit: 'trips' }); });
      return { out: out };
    },
    formula:
      '<div class="eq">P<sub>i</sub> = e<sup>U<sub>i</sub></sup> / Σ<sub>j</sub> e<sup>U<sub>j</sub></sup></div>' +
      '<p>Each utility is a linear function such as U = a − b·(travel time) − c·(cost). Compute the utilities first and enter them here. Only differences between utilities matter.</p>'
  });

  add({
    id: 'tr-tripgen', cat: TR,
    title: 'Trip generation by a linear equation',
    desc: 'Trips per household and total trips from a regression equation with any number of variables.',
    keys: 'trip generation regression households four step travel demand trip rate',
    inputs: [
      { k: 'c', label: 'Coefficients: constant first, then one per variable', text: true, rows: 2, d: '0.5 1.2 0.8' },
      { k: 'x', label: 'Variable values, in the same order', text: true, rows: 2, d: '2.5 1.5' },
      { k: 'N', label: 'Number of households (or other units)', d: 1000, unit: '' }
    ],
    compute: function (v) {
      const c = CE.parseNums(v.c), x = CE.parseNums(v.x);
      if (!c.length || c.concat(x).some(function (z) { return !isFinite(z); })) return { warn: 'Enter numbers for the coefficients and variables.' };
      if (x.length !== c.length - 1) return { warn: 'Enter one variable value for each coefficient after the constant (' + (c.length - 1) + ' needed).' };
      let T = c[0];
      x.forEach(function (xi, i) { T += c[i + 1] * xi; });
      return { out: [{ l: 'Trips per unit', v: T, unit: 'trips', hi: 1 }, { l: 'Total trips', v: T * v.N, unit: 'trips', hi: 1 }] };
    },
    formula: '<div class="eq">T = b₀ + b₁x₁ + b₂x₂ + ...</div><p>Typical variables are household size, vehicles owned, and income. The example is T = 0.5 + 1.2(persons) + 0.8(vehicles).</p>'
  });

  add({
    id: 'tr-brake', cat: TR,
    title: 'Braking distance with friction and grade',
    desc: 'Distance and time to slow from one speed to another on a grade, from the coefficient of friction.',
    keys: 'braking distance skid friction coefficient grade stopping vehicle dynamics crash reconstruction',
    inputs: [
      { k: 'V1', label: 'Initial speed V₁', u: 'spd', d: [100, 60] },
      { k: 'V2', label: 'Final speed V₂', u: 'spd', d: [0, 0] },
      { k: 'f', label: 'Coefficient of friction f', d: 0.3, unit: '' },
      { k: 'G', label: 'Grade G (+ uphill, − downhill)', d: 0, unit: '%' }
    ],
    compute: function (v, sys) {
      const G = g(sys), v1 = v.V1 / 3.6, v2 = v.V2 / 3.6, den = v.f + v.G / 100;
      if (!(v1 > 0 && v2 >= 0 && v2 <= v1)) return { warn: 'The initial speed must be positive and at least the final speed.' };
      if (!(v.f > 0)) return { warn: 'The coefficient of friction must be greater than zero.' };
      if (den <= 0) return { warn: 'The downgrade is steeper than the friction can hold. The vehicle cannot slow down.' };
      return { out: [
        { l: 'Braking distance', v: (v1 * v1 - v2 * v2) / (2 * G * den), u: 'L', hi: 1 },
        { l: 'Deceleration g(f ± G)', v: G * den, u: 'acc' },
        { l: 'Braking time', v: (v1 - v2) / (G * den), unit: 's' }
      ] };
    },
    formula:
      '<div class="eq">d = (V₁² − V₂²) / [2g(f ± G)]</div>' +
      '<div class="eq">US: d = (V₁² − V₂²) / [30(f ± G)], V in mph, d in ft. SI: d = (V₁² − V₂²) / [254(f ± G)], V in km/h, d in m</div>' +
      '<p>Constant friction, no reaction distance, G as a decimal. To estimate initial speed from skid marks, solve the same equation for V₁.</p>'
  });

  add({
    id: 'tr-resist', cat: TR,
    title: 'Vehicle resistance and power',
    desc: 'Aerodynamic, rolling, and grade resistance on a vehicle and the power needed to hold a constant speed.',
    keys: 'tractive effort aerodynamic drag rolling resistance grade resistance power vehicle dynamics',
    inputs: [
      { k: 'V', label: 'Speed V', u: 'spd', d: [100, 60] },
      { k: 'W', label: 'Vehicle weight W', u: 'N', d: [11000, 2500] },
      { k: 'Cd', label: 'Drag coefficient C<sub>D</sub>', d: 0.35, unit: '' },
      { k: 'Af', label: 'Frontal area A<sub>f</sub>', u: 'A', d: [2, 21.5] },
      { k: 'rho', label: 'Air density ρ', u: 'dens', d: [1.2256, 0.0765] },
      { k: 'G', label: 'Grade G (+ uphill)', d: 2, unit: '%' }
    ],
    compute: function (v) {
      const sp = v.V / 3.6;
      if (!(sp >= 0 && v.W > 0 && v.Cd >= 0 && v.Af >= 0 && v.rho >= 0)) return { warn: 'Weight must be positive and the other inputs cannot be negative.' };
      const Ra = 0.5 * v.rho * v.Cd * v.Af * sp * sp, frl = 0.01 * (1 + sp / 0.3048 / 147), Rrl = frl * v.W, Rg = v.W * v.G / 100, R = Ra + Rrl + Rg;
      return { out: [
        { l: 'Aerodynamic resistance R<sub>a</sub>', v: Ra, u: 'N' },
        { l: 'Rolling resistance coefficient f<sub>rl</sub>', v: frl, unit: '' },
        { l: 'Rolling resistance R<sub>rl</sub>', v: Rrl, u: 'N' },
        { l: 'Grade resistance R<sub>g</sub>', v: Rg, u: 'N' },
        { l: 'Total resistance', v: R, u: 'N', hi: 1 },
        { l: 'Power to hold this speed', v: R * sp / 1000, u: 'P', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">R<sub>a</sub> = (ρ/2)·C<sub>D</sub>·A<sub>f</sub>·V², R<sub>rl</sub> = f<sub>rl</sub>·W, R<sub>g</sub> = W·G</div>' +
      '<div class="eq">f<sub>rl</sub> = 0.01(1 + V/147) with V in ft/s (equivalently V/44.73 with V in m/s)</div>' +
      '<p>The rolling resistance approximation is the one used in Mannering and Washburn, Principles of Highway Engineering and Traffic Analysis, for passenger cars on paved roads. The air density input is mass density: 1.2256 kg/m³ or 0.0765 lbm/ft³ (0.002378 slug/ft³) at sea level. Grade resistance uses sin θ ≈ tan θ = G. Power is force times speed, before drivetrain losses.</p>'
  });

  add({
    id: 'tr-los', cat: TR,
    title: 'Basic freeway segment: density and level of service',
    desc: 'Flow rate in passenger cars per lane, density, and level of service from volume, peak hour factor, heavy vehicles, and speed.',
    keys: 'HCM freeway LOS level of service density heavy vehicle factor passenger car equivalent capacity analysis',
    inputs: [
      { k: 'V', label: 'Hourly volume V (one direction)', d: 4000, unit: 'veh/h' },
      { k: 'PHF', label: 'Peak hour factor', d: 0.92, unit: '' },
      { k: 'N', label: 'Lanes in this direction N', d: 3, unit: '' },
      { k: 'PT', label: 'Heavy vehicles P<sub>T</sub>', d: 5, unit: '%' },
      { k: 'ET', label: 'Passenger car equivalent E<sub>T</sub>', d: 2, unit: '' },
      { k: 'S', label: 'Average passenger car speed S', u: 'spd', d: [105, 65] }
    ],
    compute: function (v, sys) {
      if (!(v.V >= 0 && v.PHF > 0 && v.PHF <= 1 && v.N >= 1 && v.PT >= 0 && v.ET >= 1 && v.S > 0)) return { warn: 'Check the inputs: PHF must be between 0 and 1, lanes at least 1, E<sub>T</sub> at least 1, and speed positive.' };
      const fhv = 1 / (1 + v.PT / 100 * (v.ET - 1)), vp = v.V / (v.PHF * v.N * fhv);
      const Dmi = vp / (v.S / MI); // pc/mi/ln
      const lim = [11, 18, 26, 35, 45], names = ['A', 'B', 'C', 'D', 'E'];
      let los = 'F';
      for (let i = 0; i < 5; i++) if (Dmi <= lim[i]) { los = names[i]; break; }
      const res = { out: [
        { l: 'Heavy vehicle factor f<sub>HV</sub>', v: fhv, unit: '' },
        { l: 'Flow rate v<sub>p</sub>', v: vp, unit: 'pc/h/ln', hi: 1 },
        { l: 'Density D = v<sub>p</sub>/S', v: sys === 'us' ? Dmi : Dmi / MI, unit: sys === 'us' ? 'pc/mi/ln' : 'pc/km/ln', hi: 1 },
        { l: 'Level of service', t: los, hi: 1 }
      ] };
      if (vp > 2400) res.warn = 'The flow rate is above 2,400 pc/h/ln, the highest capacity of a basic freeway segment. Expect LOS F.';
      return res;
    },
    formula:
      '<div class="eq">v<sub>p</sub> = V / (PHF·N·f<sub>HV</sub>), f<sub>HV</sub> = 1 / [1 + P<sub>T</sub>(E<sub>T</sub> − 1)], D = v<sub>p</sub> / S</div>' +
      '<p>Highway Capacity Manual method for basic freeway segments (HCM 2010 and 6th Edition). LOS density limits in pc/mi/ln: A up to 11, B up to 18, C up to 26, D up to 35, E up to 45, F above 45 or when demand exceeds capacity (in pc/km/ln: 7, 11, 16, 22, 28). E<sub>T</sub> is 2.0 for level terrain and 3.0 for rolling terrain in the 6th Edition (the 2010 edition used 1.5 and 2.5 for trucks). The HCM finds S from the free-flow speed and the speed-flow curve. Here you enter S directly, which is how most textbook problems are posed once the speed is known. The driver population factor of older editions is not included.</p>'
  });

  // =====================================================================
  // SURVEYING
  // =====================================================================

  add({
    id: 'sv-angle', cat: SV,
    title: 'Angle conversions: DMS, decimal degrees, bearings, azimuths',
    desc: 'Convert degrees-minutes-seconds to decimal degrees and back, an azimuth to a bearing, and a bearing to an azimuth.',
    keys: 'degrees minutes seconds DMS decimal radians bearing azimuth quadrant back azimuth',
    inputs: [
      { k: 'd', label: 'Angle or azimuth: degrees', d: 123, unit: '°' },
      { k: 'm', label: 'minutes', d: 27, unit: "'" },
      { k: 's', label: 'seconds', d: 36, unit: '"' },
      { k: 'dec', label: 'Decimal degrees to convert to DMS', d: 215.5, unit: '°' },
      { k: 'q', label: 'Bearing quadrant', options: [['NE', 'N ... E'], ['SE', 'S ... E'], ['SW', 'S ... W'], ['NW', 'N ... W']], d: 'SW' },
      { k: 'b', label: 'Bearing angle (decimal degrees)', d: 35.5, unit: '°' }
    ],
    compute: function (v) {
      if (v.m < 0 || v.m >= 60 || v.s < 0 || v.s >= 60) return { warn: 'Minutes and seconds must be between 0 and 60.' };
      if (!(v.b >= 0 && v.b <= 90)) return { warn: 'A bearing angle must be between 0° and 90°.' };
      const sgn = v.d < 0 ? -1 : 1, dd = sgn * (Math.abs(v.d) + v.m / 60 + v.s / 3600);
      const az = { NE: v.b, SE: 180 - v.b, SW: 180 + v.b, NW: 360 - v.b }[v.q];
      return { out: [
        { l: 'DMS as decimal degrees', t: String(Number(dd.toFixed(8))) + '°', hi: 1 },
        { l: 'DMS as radians', t: String(Number(rad(dd).toFixed(8))) },
        { l: 'DMS angle as a bearing (if it is an azimuth)', t: bearing(dd) },
        { l: 'Back azimuth of the DMS angle', t: dms(normAz(dd + 180)) },
        { l: 'Decimal degrees as DMS', t: dms(v.dec), hi: 1 },
        { l: 'Decimal degrees as a bearing (if it is an azimuth)', t: bearing(v.dec) },
        { l: 'Bearing as an azimuth', v: normAz(az), unit: '°', hi: 1 },
        { l: 'Bearing as an azimuth, DMS', t: dms(normAz(az)) }
      ] };
    },
    formula:
      '<div class="eq">decimal = D + M/60 + S/3600</div>' +
      '<div class="eq">NE: Az = β, SE: Az = 180° − β, SW: Az = 180° + β, NW: Az = 360° − β</div>' +
      '<p>Azimuths are measured clockwise from north. The back azimuth differs by 180°.</p>'
  });

  add({
    id: 'sv-cogo', cat: SV,
    title: 'Coordinate geometry: inverse and forward',
    desc: 'Distance and direction between two points, or the coordinates of a new point from a direction and distance.',
    keys: 'COGO inverse forward latitude departure northing easting azimuth distance coordinates',
    inputs: [
      { k: 'mode', label: 'Solve for', options: [['inv', 'Inverse: distance and azimuth between two points'], ['fwd', 'Forward: point from azimuth and distance']] },
      { k: 'N1', label: 'Point 1 northing', u: 'L', d: [1000, 1000] },
      { k: 'E1', label: 'Point 1 easting', u: 'L', d: [1000, 1000] },
      { k: 'N2', label: 'Point 2 northing', u: 'L', d: [1300, 1300], show: function (v) { return v.mode === 'inv'; } },
      { k: 'E2', label: 'Point 2 easting', u: 'L', d: [1400, 1400], show: function (v) { return v.mode === 'inv'; } },
      { k: 'az', label: 'Azimuth (decimal degrees)', d: 45, unit: '°', show: function (v) { return v.mode === 'fwd'; } },
      { k: 'dist', label: 'Horizontal distance', u: 'L', d: [150, 500], show: function (v) { return v.mode === 'fwd'; } }
    ],
    compute: function (v) {
      if (v.mode === 'inv') {
        const dN = v.N2 - v.N1, dE = v.E2 - v.E1, d = Math.hypot(dN, dE);
        if (d === 0) return { warn: 'The two points are the same.' };
        const az = normAz(deg(Math.atan2(dE, dN)));
        return { out: [
          { l: 'Latitude ΔN', v: dN, u: 'L' }, { l: 'Departure ΔE', v: dE, u: 'L' },
          { l: 'Distance', v: d, u: 'L', hi: 1 },
          { l: 'Azimuth', v: az, unit: '°', hi: 1 },
          { l: 'Azimuth, DMS', t: dms(az) },
          { l: 'Bearing', t: bearing(az), hi: 1 }
        ] };
      }
      if (!(v.dist >= 0)) return { warn: 'Distance cannot be negative.' };
      const lat = v.dist * Math.cos(rad(v.az)), dep = v.dist * Math.sin(rad(v.az));
      return { out: [
        { l: 'Latitude ΔN', v: lat, u: 'L' }, { l: 'Departure ΔE', v: dep, u: 'L' },
        { l: 'Point 2 northing', v: v.N1 + lat, u: 'L', hi: 1 },
        { l: 'Point 2 easting', v: v.E1 + dep, u: 'L', hi: 1 },
        { l: 'Bearing', t: bearing(v.az) }
      ] };
    },
    formula:
      '<div class="eq">Inverse: distance = √(ΔN² + ΔE²), azimuth = atan2(ΔE, ΔN)</div>' +
      '<div class="eq">Forward: ΔN = d·cos(Az), ΔE = d·sin(Az), N₂ = N₁ + ΔN, E₂ = E₁ + ΔE</div>' +
      '<p>Plane coordinates. Azimuth is clockwise from grid north.</p>'
  });

  add({
    id: 'sv-traverse', cat: SV,
    title: 'Traverse closure and compass rule adjustment',
    desc: 'Latitudes and departures, linear misclosure, precision ratio, adjusted coordinates by the compass (Bowditch) rule, and enclosed area for a closed loop traverse.',
    keys: 'traverse closure bowditch compass rule latitude departure misclosure precision adjustment area',
    inputs: [
      { k: 'legs', label: function (s) { return 'Legs, one per line: azimuth (decimal degrees) and distance in ' + lenU(s) + '. Or four values per line: degrees, minutes, seconds, distance.'; }, text: true, rows: 6, d: '90 100.00\n180 100.00\n270 100.02\n0 99.97' },
      { k: 'N0', label: function (s) { return 'Starting northing (' + lenU(s) + ')'; }, d: 1000, unit: '', cv: 3.28084 },
      { k: 'E0', label: function (s) { return 'Starting easting (' + lenU(s) + ')'; }, d: 1000, unit: '', cv: 3.28084 }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.legs), legs = [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r.some(function (x) { return !isFinite(x); })) return { warn: 'Line ' + (i + 1) + ' has something that is not a number.' };
        if (r.length === 2) legs.push([r[0], r[1]]);
        else if (r.length === 4) legs.push([r[0] + r[1] / 60 + r[2] / 3600, r[3]]);
        else return { warn: 'Line ' + (i + 1) + ' needs 2 values (azimuth, distance) or 4 values (degrees, minutes, seconds, distance).' };
        if (!(legs[i][1] > 0)) return { warn: 'Line ' + (i + 1) + ': the distance must be greater than zero.' };
      }
      if (legs.length < 3) return { warn: 'A closed traverse needs at least three legs.' };
      let sl = 0, sd = 0, per = 0;
      const ld = legs.map(function (l) {
        const lat = l[1] * Math.cos(rad(l[0])), dep = l[1] * Math.sin(rad(l[0]));
        sl += lat; sd += dep; per += l[1];
        return [lat, dep];
      });
      const mis = Math.hypot(sl, sd), u = lenU(sys);
      let N = v.N0, E = v.E0;
      const pts = [], trow = [];
      legs.forEach(function (l, i) {
        const al = ld[i][0] - sl * l[1] / per, ad = ld[i][1] - sd * l[1] / per;
        N += al; E += ad;
        pts.push([E, N]);
        trow.push([String(i + 1), dms(normAz(l[0])), l[1].toFixed(3), ld[i][0].toFixed(3), ld[i][1].toFixed(3), al.toFixed(3), ad.toFixed(3), N.toFixed(3), E.toFixed(3)]);
      });
      const A = polyArea(pts).area;
      const out = [
        { l: 'Perimeter', v: per, unit: u },
        { l: 'Sum of latitudes (error in northing)', t: sl.toFixed(4) + ' ' + u },
        { l: 'Sum of departures (error in easting)', t: sd.toFixed(4) + ' ' + u },
        { l: 'Linear misclosure', t: mis.toFixed(4) + ' ' + u, hi: 1 },
        { l: 'Relative precision', t: mis > 0 ? '1 : ' + Math.round(per / mis).toLocaleString('en-US') : 'Perfect closure', hi: 1 },
        { l: 'Precision denominator (perimeter / misclosure)', v: mis > 0 ? per / mis : 0, unit: '' }
      ].concat(areaOut(A, sys));
      return { out: out,
        html: CE.tbl(['Leg', 'Azimuth', 'Distance', 'Latitude', 'Departure', 'Adj. latitude', 'Adj. departure', 'End northing', 'End easting'], trow),
        note: 'The last adjusted point returns to the starting coordinates. Coordinates and distances are in ' + u + '.' };
    },
    formula:
      '<div class="eq">Latitude = d·cos(Az), departure = d·sin(Az)</div>' +
      '<div class="eq">Misclosure = √[(ΣLat)² + (ΣDep)²], precision = 1 : (perimeter / misclosure)</div>' +
      '<div class="eq">Compass rule: correction to a leg\'s latitude = −ΣLat·(d / perimeter), and the same form for the departure</div>' +
      '<p>For a closed loop that starts and ends at the same point. Enter azimuths that have already been adjusted for angular misclosure. The area comes from the adjusted coordinates by the coordinate method.</p>'
  });

  add({
    id: 'sv-area', cat: SV,
    title: 'Area by coordinates',
    desc: 'Area and perimeter of a closed figure from the coordinates of its corners.',
    keys: 'area coordinates shoelace double meridian distance DMD polygon parcel acres hectares',
    inputs: [
      { k: 'pts', label: function (s) { return 'Corners in order, one per line: easting (x) and northing (y) in ' + lenU(s); }, text: true, rows: 6, d: '0 0\n100 0\n100 50\n0 50' }
    ],
    compute: function (v, sys) {
      const pts = CE.parseTable(v.pts);
      if (pts.length < 3) return { warn: 'Enter at least three corners.' };
      if (pts.some(function (p) { return p.length !== 2 || !isFinite(p[0]) || !isFinite(p[1]); })) return { warn: 'Each line needs two numbers.' };
      const r = polyArea(pts);
      return { out: areaOut(r.area, sys).concat([{ l: 'Perimeter', v: r.per, unit: lenU(sys) }, { l: 'Corners', v: pts.length, unit: '' }]) };
    },
    formula:
      '<div class="eq">2A = | Σ (x<sub>i</sub>·y<sub>i+1</sub> − x<sub>i+1</sub>·y<sub>i</sub>) |</div>' +
      '<p>List the corners in order around the figure, in either direction. Do not repeat the first point. The sides must not cross each other. 1 acre = 43,560 ft² and 1 hectare = 10,000 m².</p>'
  });

  add({
    id: 'sv-level', cat: SV,
    title: 'Differential leveling notes',
    desc: 'Heights of instrument and elevations from backsight and foresight readings, with the arithmetic check and the misclosure.',
    keys: 'leveling backsight foresight height of instrument turning point benchmark misclosure level loop',
    inputs: [
      { k: 'bm', label: function (s) { return 'Starting benchmark elevation (' + lenU(s) + ')'; }, d: 100, unit: '', cv: 3.28084 },
      { k: 'r', label: function (s) { return 'One setup per line: backsight and foresight (' + lenU(s) + ')'; }, text: true, rows: 6, d: '1.255 0.875\n1.640 1.105\n0.950 1.870' },
      { k: 'end', label: function (s) { return 'Known elevation of the closing point (' + lenU(s) + ')'; }, d: 100, unit: '', cv: 3.28084 },
      { k: 'K', label: function (s) { return 'Length of the level circuit (' + (s === 'us' ? 'mi' : 'km') + ', 0 to skip)'; }, d: 0, unit: '', cv: 0.6213712 }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.r), u = lenU(sys);
      if (!rows.length) return { warn: 'Enter at least one setup.' };
      if (rows.some(function (r) { return r.length !== 2 || !isFinite(r[0]) || !isFinite(r[1]); })) return { warn: 'Each line needs two numbers: backsight then foresight.' };
      let el = v.bm, sb = 0, sf = 0;
      const t = [];
      rows.forEach(function (r, i) {
        const hi = el + r[0];
        sb += r[0]; sf += r[1];
        const nx = hi - r[1];
        t.push([i === 0 ? 'BM' : 'TP ' + i, r[0].toFixed(3), hi.toFixed(3), '', el.toFixed(3)]);
        t.push([i === rows.length - 1 ? 'End' : 'TP ' + (i + 1), '', '', r[1].toFixed(3), nx.toFixed(3)]);
        el = nx;
      });
      // Merge the foresight row of one setup with the backsight row of the next.
      const merged = [t[0]];
      for (let i = 1; i < t.length; i += 2) {
        const fs = t[i], bs = t[i + 1];
        merged.push(bs ? [fs[0], bs[1], bs[2], fs[3], fs[4]] : fs);
      }
      const mis = el - v.end;
      const out = [
        { l: 'Sum of backsights', t: sb.toFixed(3) + ' ' + u }, { l: 'Sum of foresights', t: sf.toFixed(3) + ' ' + u },
        { l: 'ΣBS − ΣFS', v: sb - sf, unit: u },
        { l: 'Computed elevation of the closing point', v: el, unit: u, hi: 1 },
        { l: 'Misclosure (computed − known)', v: mis, unit: u, hi: 1 },
        { l: 'Correction per setup (equal distribution)', v: -mis / rows.length, unit: u }
      ];
      if (v.K > 0) {
        const mm = Math.abs(sys === 'us' ? mis * 304.8 : mis * 1000), km = sys === 'us' ? v.K * MI : v.K;
        out.push({ l: 'Misclosure as m√K', t: 'm = ' + fmt(mm / Math.sqrt(km)) + ' mm per √km' });
      }
      return { out: out, html: CE.tbl(['Point', 'BS', 'HI', 'FS', 'Elevation'], merged),
        note: 'Arithmetic check: starting elevation + ΣBS − ΣFS equals the computed closing elevation.' };
    },
    formula:
      '<div class="eq">HI = elevation + BS, next elevation = HI − FS</div>' +
      '<div class="eq">Check: final elevation = starting elevation + ΣBS − ΣFS, misclosure = computed − known</div>' +
      '<p>For a loop that returns to the starting benchmark, enter the benchmark elevation as the closing elevation. Allowable misclosure is usually written C = m√K, with K the circuit length in km and m set by the survey order (for example 12 mm for third order).</p>'
  });

  add({
    id: 'sv-earthwork', cat: SV,
    title: 'Earthwork volumes and mass haul',
    desc: 'Cut and fill volumes between cross sections by the average end area method, with mass haul ordinates adjusted for shrinkage.',
    keys: 'earthwork cut fill average end area mass diagram haul shrinkage swell cross section volume',
    inputs: [
      { k: 'r', label: function (s) { return 'One section per line: station (as a distance in ' + lenU(s) + '), cut area, fill area (' + lenU(s) + '²)'; }, text: true, rows: 7, d: '0 100 0\n100 150 20\n200 60 80\n300 0 120' },
      { k: 'sh', label: 'Shrinkage: extra bank volume needed per unit of fill', d: 10, unit: '%' }
    ],
    compute: function (v, sys) {
      const rows = CE.parseTable(v.r), us = sys === 'us', vu = us ? 'yd³' : 'm³', k = us ? 1 / 27 : 1;
      if (rows.length < 2) return { warn: 'Enter at least two sections.' };
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r.length === 2) r.push(0);
        if (r.length !== 3 || r.some(function (x) { return !isFinite(x); })) return { warn: 'Line ' + (i + 1) + ' needs a station, a cut area, and a fill area.' };
        if (r[1] < 0 || r[2] < 0) return { warn: 'Areas cannot be negative.' };
        if (i > 0 && !(r[0] > rows[i - 1][0])) return { warn: 'Stations must increase from line to line.' };
      }
      const f = 1 + v.sh / 100;
      let tc = 0, tf = 0, mass = 0, mx = 0, mn = 0;
      const xs = [us ? rows[0][0] * 0.3048 : rows[0][0]], ys = [0];
      const t = [[CE.sta(xs[0], sys), fmt(rows[0][1]), fmt(rows[0][2]), '', '', '', '0']];
      for (let i = 1; i < rows.length; i++) {
        const L = rows[i][0] - rows[i - 1][0];
        const c = L * (rows[i][1] + rows[i - 1][1]) / 2 * k, fl = L * (rows[i][2] + rows[i - 1][2]) / 2 * k;
        tc += c; tf += fl; mass += c - fl * f;
        mx = Math.max(mx, mass); mn = Math.min(mn, mass);
        const xm = us ? rows[i][0] * 0.3048 : rows[i][0];
        xs.push(xm); ys.push(mass);
        t.push([CE.sta(xm, sys), fmt(rows[i][1]), fmt(rows[i][2]), fmt(c), fmt(fl), fmt(fl * f), fmt(mass)]);
      }
      return { out: [
        { l: 'Total cut', v: tc, unit: vu, hi: 1 },
        { l: 'Total fill (compacted)', v: tf, unit: vu, hi: 1 },
        { l: 'Total fill adjusted for shrinkage', v: tf * f, unit: vu },
        { l: 'Final mass haul ordinate (+ waste, − borrow)', v: mass, unit: vu, hi: 1 },
        { l: 'Highest mass haul ordinate', v: mx, unit: vu },
        { l: 'Lowest mass haul ordinate', v: mn, unit: vu }
      ], html: CE.tbl(['Station', 'Cut area', 'Fill area', 'Cut (' + vu + ')', 'Fill (' + vu + ')', 'Adj. fill (' + vu + ')', 'Mass ordinate (' + vu + ')'], t),
        diagram: { xs: xs.map(function (x) { return x - xs[0]; }), series: [{ name: 'Mass haul ordinate', unit: vu, ys: ys }] } };
    },
    formula:
      '<div class="eq">V = L·(A₁ + A₂) / 2 (divide by 27 for cubic yards when L is in ft and A in ft²)</div>' +
      '<div class="eq">Mass ordinate = Σ [cut − fill·(1 + shrinkage)]</div>' +
      '<p>The average end area method overestimates slightly when the two end areas differ a lot. Use the prismoidal tool when a middle section is known. Shrinkage here means the extra bank (in place) material needed to build a unit of compacted fill. Some textbooks instead multiply cut by a shrinkage factor below 1. A rising mass curve means cut and a falling curve means fill.</p>'
  });

  add({
    id: 'sv-prismoidal', cat: SV,
    title: 'Prismoidal volume',
    desc: 'Volume between two end sections using the middle section, compared with the average end area result.',
    keys: 'prismoidal formula volume earthwork end area middle section correction',
    inputs: [
      { k: 'A1', label: 'End area A₁', u: 'A', d: [9, 100] },
      { k: 'Am', label: 'Middle area A<sub>m</sub>', u: 'A', d: [12, 130] },
      { k: 'A2', label: 'End area A₂', u: 'A', d: [14, 150] },
      { k: 'L', label: 'Distance between the end sections L', u: 'L', d: [30, 100] }
    ],
    compute: function (v) {
      if (!(v.A1 >= 0 && v.Am >= 0 && v.A2 >= 0 && v.L > 0)) return { warn: 'Areas cannot be negative and the length must be greater than zero.' };
      const Vp = v.L * (v.A1 + 4 * v.Am + v.A2) / 6, Ve = v.L * (v.A1 + v.A2) / 2;
      return { out: [
        { l: 'Prismoidal volume', v: Vp, u: 'volc', hi: 1 },
        { l: 'Average end area volume', v: Ve, u: 'volc' },
        { l: 'Prismoidal correction (end area − prismoidal)', v: Ve - Vp, u: 'volc' },
        { l: 'Prismoidal volume', v: Vp, u: 'vol' }
      ] };
    },
    formula:
      '<div class="eq">V = L·(A₁ + 4A<sub>m</sub> + A₂) / 6</div>' +
      '<p>A<sub>m</sub> is the area of the section halfway between the ends, found from the averaged dimensions, not the average of A₁ and A₂. If you do enter the average of the two end areas, the result equals the average end area volume.</p>'
  });

  add({
    id: 'sv-curvref', cat: SV,
    title: 'Earth curvature and refraction',
    desc: 'Correction to a rod reading or elevation difference for earth curvature and atmospheric refraction over a sight distance.',
    keys: 'curvature refraction correction leveling long sight c+r',
    inputs: [
      { k: 'd', label: 'Sight distance', u: 'L', d: [1000, 3000] }
    ],
    compute: function (v) {
      if (!(v.d >= 0)) return { warn: 'Distance cannot be negative.' };
      const K = v.d / 1000;
      return { out: [
        { l: 'Curvature c', v: 0.0785 * K * K, u: 'L' },
        { l: 'Refraction r', v: 0.0110 * K * K, u: 'L' },
        { l: 'Combined correction (c − r)', v: 0.0675 * K * K, u: 'L', hi: 1 },
        { l: 'Combined correction', v: 67.5 * K * K, u: 'mm' }
      ], note: 'The rod reading is too high by this amount, so subtract it from the reading. Balancing backsight and foresight distances cancels the effect.' };
    },
    formula:
      '<div class="eq">SI: h = 0.0675·K² m, with K in km</div>' +
      '<div class="eq">US: h = 0.0206·M² ft, with M in thousands of feet (0.574·M² with M in miles)</div>' +
      '<p>Curvature alone is 0.0785K² m. Refraction bends the line of sight back toward the earth by about one seventh of that under standard conditions.</p>'
  });

  add({
    id: 'sv-slope', cat: SV,
    title: 'Slope distance reduction and grade',
    desc: 'Horizontal distance and elevation difference from a slope distance and vertical angle, with the slope as a percent grade and a ratio.',
    keys: 'slope distance horizontal distance vertical angle zenith grade percent ratio elevation difference',
    inputs: [
      { k: 'S', label: 'Slope distance', u: 'L', d: [100, 300] },
      { k: 'ty', label: 'Angle given as', options: [['v', 'Vertical angle from horizontal'], ['z', 'Zenith angle']] },
      { k: 'a', label: 'Angle', d: 5, unit: '°' }
    ],
    compute: function (v) {
      if (!(v.S > 0)) return { warn: 'Slope distance must be greater than zero.' };
      const al = v.ty === 'z' ? 90 - v.a : v.a;
      if (!(al > -90 && al < 90)) return { warn: 'The line of sight cannot be vertical.' };
      const H = v.S * Math.cos(rad(al)), V = v.S * Math.sin(rad(al)), gr = 100 * Math.tan(rad(al));
      return { out: [
        { l: 'Horizontal distance', v: H, u: 'L', hi: 1 },
        { l: 'Elevation difference', v: V, u: 'L', hi: 1 },
        { l: 'Vertical angle from horizontal', v: al, unit: '°' },
        { l: 'Grade', v: gr, unit: '%' },
        { l: 'Slope ratio', t: al === 0 ? 'Level' : fmt(Math.abs(100 / gr)) + ' H : 1 V' }
      ] };
    },
    formula:
      '<div class="eq">H = S·cos α, V = S·sin α, grade = 100·tan α, α = 90° − zenith angle</div>' +
      '<p>To get the elevation of the sighted point, add the instrument height and subtract the target height: elev₂ = elev₁ + hi + V − ht. Curvature and refraction are not included.</p>'
  });

  add({
    id: 'sv-tape', cat: SV,
    title: 'Tape corrections',
    desc: 'Temperature, tension, and sag corrections to a distance measured with a steel tape.',
    keys: 'taping steel tape temperature pull tension sag correction standardization',
    inputs: [
      { k: 'L', label: 'Measured length L', u: 'L', d: [30, 100] },
      { k: 'T', label: function (s) { return 'Field temperature (' + (s === 'us' ? '°F' : '°C') + ')'; }, d: [30, 88], unit: '', cv: 'T' },
      { k: 'Ts', label: function (s) { return 'Standard temperature (' + (s === 'us' ? '°F' : '°C') + ')'; }, d: [20, 68], unit: '', cv: 'T' },
      { k: 'P', label: 'Applied tension P', u: 'N', d: [100, 20] },
      { k: 'Ps', label: 'Standard tension P<sub>s</sub>', u: 'N', d: [50, 10] },
      { k: 'A', label: 'Tape cross-section area A', u: 'Amm', d: [3, 0.005] },
      { k: 'E', label: 'Modulus of elasticity E', u: 'E', d: [200, 29000] },
      { k: 'sup', label: 'Tape support', options: [['ends', 'Supported at the ends only (sag)'], ['full', 'Supported throughout (no sag)']] },
      { k: 'w', label: function (s) { return 'Tape weight per unit length (' + (s === 'us' ? 'lb/ft' : 'N/m') + ')'; }, d: [0.25, 0.015], unit: '', cv: 0.06852178, show: function (v) { return v.sup === 'ends'; } }
    ],
    compute: function (v, sys) {
      if (!(v.L > 0 && v.P > 0 && v.A > 0 && v.E > 0 && v.w >= 0)) return { warn: 'Length, tension, area, and E must be greater than zero.' };
      const dT = sys === 'us' ? (v.T - v.Ts) / 1.8 : v.T - v.Ts; // °C
      const w = sys === 'us' ? v.w * 14.593903 : v.w; // N/m
      const Ct = 11.6e-6 * dT * v.L;
      const Cp = (v.P - v.Ps) * v.L / (v.A * 1e-6 * v.E * 1e9);
      const Cs = v.sup === 'ends' ? -w * w * Math.pow(v.L, 3) / (24 * v.P * v.P) : 0;
      const tot = Ct + Cp + Cs;
      return { out: [
        { l: 'Temperature correction C<sub>t</sub>', v: Ct * 1000, u: 'mm' },
        { l: 'Tension correction C<sub>p</sub>', v: Cp * 1000, u: 'mm' },
        { l: 'Sag correction C<sub>s</sub>', v: Cs * 1000, u: 'mm' },
        { l: 'Total correction', v: tot * 1000, u: 'mm', hi: 1 },
        { l: 'Total correction', v: tot, u: 'L' },
        { l: 'Corrected length', t: CE.fromSI(v.L + tot, 'L', sys).toFixed(4) + ' ' + lenU(sys), hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">C<sub>t</sub> = α(T − T<sub>s</sub>)L, C<sub>p</sub> = (P − P<sub>s</sub>)L / (AE), C<sub>s</sub> = −w²L³ / (24P²)</div>' +
      '<p>α for steel is 11.6 × 10⁻⁶ per °C (6.45 × 10⁻⁶ per °F). The sag correction is for one unsupported span of length L and is always negative. Add the corrections to the measured length when measuring a distance, and reverse the signs when laying out a distance. A tape length (standardization) correction is separate.</p>'
  });

  add({
    id: 'sv-stadia', cat: SV,
    title: 'Stadia reduction',
    desc: 'Horizontal distance, vertical distance, and point elevation from a stadia interval and vertical angle.',
    keys: 'stadia interval rod intercept tacheometry horizontal distance elevation',
    inputs: [
      { k: 's', label: 'Stadia interval (top − bottom reading)', u: 'L', d: [1.25, 4.1] },
      { k: 'a', label: 'Vertical angle α (+ up)', d: 5, unit: '°' },
      { k: 'K', label: 'Stadia interval factor K', d: 100, unit: '' },
      { k: 'C', label: 'Stadia constant C', u: 'L', d: [0, 0] },
      { k: 'el', label: 'Elevation of the instrument station', u: 'L', d: [100, 300] },
      { k: 'hi', label: 'Instrument height above the station', u: 'L', d: [1.5, 5] },
      { k: 'rod', label: 'Rod reading at the middle hair', u: 'L', d: [1.5, 5] }
    ],
    compute: function (v) {
      if (!(v.s >= 0 && v.K > 0)) return { warn: 'The stadia interval cannot be negative and K must be greater than zero.' };
      if (!(v.a > -90 && v.a < 90)) return { warn: 'The vertical angle must be between −90° and 90°.' };
      const a = rad(v.a), H = v.K * v.s * Math.cos(a) * Math.cos(a) + v.C * Math.cos(a);
      const V = 0.5 * v.K * v.s * Math.sin(2 * a) + v.C * Math.sin(a);
      return { out: [
        { l: 'Horizontal distance H', v: H, u: 'L', hi: 1 },
        { l: 'Vertical distance V', v: V, u: 'L', hi: 1 },
        { l: 'Elevation of the point', v: v.el + v.hi + V - v.rod, u: 'L', hi: 1 }
      ] };
    },
    formula:
      '<div class="eq">H = K·s·cos²α + C·cos α, V = ½·K·s·sin 2α + C·sin α</div>' +
      '<div class="eq">Elevation = station elevation + hi + V − rod reading</div>' +
      '<p>K is 100 for almost all instruments and C is zero for internal focusing telescopes.</p>'
  });

  add({
    id: 'sv-layout', cat: SV,
    title: 'Horizontal curve layout by deflection angles',
    desc: 'Deflection angles and chords from the PC to each full station on a simple circular curve.',
    keys: 'curve staking deflection angle chord layout stakeout PC PT stationing',
    inputs: [
      { k: 'R', label: 'Radius R', u: 'L', d: [300, 1000] },
      { k: 'D', label: 'Deflection angle of the curve Δ', d: 20, unit: '°' },
      { k: 'PC', label: 'PC station (as a distance)', u: 'L', d: [1136.03, 4636.03] },
      { k: 'int', label: 'Stake interval', u: 'L', d: [20, 100] }
    ],
    compute: function (v, sys) {
      if (!(v.R > 0 && v.int > 0)) return { warn: 'Radius and stake interval must be greater than zero.' };
      if (!(v.D > 0 && v.D < 180)) return { warn: 'The deflection angle must be between 0° and 180°.' };
      const Lc = v.R * rad(v.D);
      if (Lc / v.int > 500) return { warn: 'That is more than 500 stakes. Use a longer interval.' };
      const eps = 1e-7 * v.int, rows = [], pts = [];
      let s = Math.ceil((v.PC - eps) / v.int) * v.int;
      if (s - v.PC > eps) pts.push(v.PC);
      for (; s < v.PC + Lc - eps; s += v.int) pts.push(Math.max(s, v.PC));
      pts.push(v.PC + Lc);
      let first = null, prev = null;
      pts.forEach(function (st, i) {
        const l = st - v.PC, d = l / (2 * v.R), ch = 2 * v.R * Math.sin(d);
        const sub = prev === null ? 0 : 2 * v.R * Math.sin((st - prev) / (2 * v.R));
        if (first === null && l > eps) first = { d: d, ch: ch, l: l };
        rows.push([CE.sta(st, sys) + (i === 0 ? ' (PC)' : (i === pts.length - 1 ? ' (PT)' : '')), fmt(CE.fromSI(l, 'L', sys)), dms(deg(d)), fmt(CE.fromSI(ch, 'L', sys)), fmt(CE.fromSI(sub, 'L', sys))]);
        prev = st;
      });
      const u = lenU(sys);
      return { out: [
        { l: 'Curve length L', v: Lc, u: 'L' },
        { l: 'PT station', t: CE.sta(v.PC + Lc, sys) },
        { l: 'Arc from the PC to the first stake', v: first.l, u: 'L' },
        { l: 'Deflection angle to the first stake', v: deg(first.d), unit: '°', hi: 1 },
        { l: 'Chord from the PC to the first stake', v: first.ch, u: 'L' },
        { l: 'Total deflection at the PT (Δ/2)', v: v.D / 2, unit: '°' },
        { l: 'Long chord PC to PT', v: 2 * v.R * Math.sin(rad(v.D) / 2), u: 'L' }
      ], html: CE.tbl(['Station', 'Arc from PC (' + u + ')', 'Deflection from the tangent', 'Chord from PC (' + u + ')', 'Chord from previous stake (' + u + ')'], rows) };
    },
    formula:
      '<div class="eq">δ = l / (2R) radians = (l / L)·(Δ / 2), chord from the PC = 2R·sin δ</div>' +
      '<div class="eq">Chord between stakes = 2R·sin(arc between them / 2R)</div>' +
      '<p>l is the arc length from the PC. Deflection angles are turned at the PC from the back tangent toward the PT, and the last one equals Δ/2. Arc definition. Enter the PC station as a plain distance, so station 46+36.03 is 4636.03 ft. Use the Horizontal curve tool to get the PC from the PI.</p>'
  });
})();
