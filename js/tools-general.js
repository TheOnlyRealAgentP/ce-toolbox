// Environmental, general tools, and reference tables.
(function () {
  'use strict';
  const add = CE.add, fmt = CE.fmt;

  add({
    id: 'bod', cat: 'Environmental',
    title: 'BOD exerted over time',
    desc: 'First-order biochemical oxygen demand at time t, with a temperature correction for the rate constant.',
    keys: 'biochemical oxygen demand ultimate BOD5 rate constant wastewater water quality',
    inputs: [
      { k: 'L0', label: 'Ultimate BOD L₀', d: 300, unit: 'mg/L' },
      { k: 'k', label: 'Rate constant k at 20°C (base e)', d: 0.23, unit: '1/day' },
      { k: 't', label: 'Time t', d: 5, unit: 'days' },
      { k: 'T', label: 'Temperature T', d: 20, unit: '°C' },
      { k: 'th', label: 'Temperature coefficient θ', d: 1.047, unit: '' }
    ],
    compute: function (v) {
      if (!(v.L0 >= 0 && v.k > 0 && v.t >= 0 && v.th > 0)) return { warn: 'Check the inputs: k and θ must be positive.' };
      const kT = v.k * Math.pow(v.th, v.T - 20), y = v.L0 * (1 - Math.exp(-kT * v.t));
      return { out: [
        { l: 'Rate constant at T', v: kT, unit: '1/day' },
        { l: 'BOD exerted at time t', v: y, unit: 'mg/L', hi: 1 },
        { l: 'BOD remaining', v: v.L0 - y, unit: 'mg/L' },
        { l: 'Share of ultimate BOD exerted', v: v.L0 > 0 ? 100 * y / v.L0 : 0, unit: '%' }
      ] };
    },
    formula:
      '<div class="eq">BOD<sub>t</sub> = L₀(1 − e<sup>−kt</sup>), k<sub>T</sub> = k₂₀·θ<sup>(T − 20)</sup></div>' +
      '<p>k here is base e. If your rate constant is base 10 (often written K), multiply it by 2.303 first. θ = 1.047 is the common value for 20 to 30°C.</p>'
  });

  add({
    id: 'econ', cat: 'General',
    title: 'Engineering economics factors',
    desc: 'All the standard compound interest factors for a given rate and number of periods, applied to an amount.',
    keys: 'time value of money present worth future worth annuity gradient interest P/F F/P P/A A/P',
    inputs: [
      { k: 'i', label: 'Interest rate per period i', d: 8, unit: '%' },
      { k: 'n', label: 'Number of periods n', d: 10, unit: '' },
      { k: 'amt', label: 'Amount', d: 1000, unit: '$' }
    ],
    compute: function (v) {
      const i = v.i / 100, n = v.n;
      if (!(i > 0 && n > 0)) return { warn: 'The interest rate and number of periods must be greater than zero.' };
      const f = Math.pow(1 + i, n);
      const F = [
        ['F/P', 'Future worth of a present amount', f],
        ['P/F', 'Present worth of a future amount', 1 / f],
        ['F/A', 'Future worth of a uniform series', (f - 1) / i],
        ['A/F', 'Sinking fund', i / (f - 1)],
        ['P/A', 'Present worth of a uniform series', (f - 1) / (i * f)],
        ['A/P', 'Capital recovery', i * f / (f - 1)],
        ['P/G', 'Present worth of an arithmetic gradient', (f - i * n - 1) / (i * i * f)],
        ['A/G', 'Uniform series from an arithmetic gradient', 1 / i - n / (f - 1)]
      ];
      return { out: F.map(function (r) {
        return { l: '<strong>(' + r[0] + ', ' + fmt(v.i) + '%, ' + fmt(n) + ')</strong> ' + r[1], t: r[2].toFixed(4) + ' &nbsp;→&nbsp; $' + (v.amt * r[2]).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) };
      }), note: 'Each row shows the factor, then the amount multiplied by it.' };
    },
    formula:
      '<div class="eq">F/P = (1 + i)ⁿ, P/F = (1 + i)⁻ⁿ</div>' +
      '<div class="eq">F/A = [(1 + i)ⁿ − 1] / i, P/A = [(1 + i)ⁿ − 1] / [i(1 + i)ⁿ]</div>' +
      '<div class="eq">P/G = [(1 + i)ⁿ − in − 1] / [i²(1 + i)ⁿ], A/G = 1/i − n / [(1 + i)ⁿ − 1]</div>' +
      '<p>End-of-period cash flows. A/F and A/P are the reciprocals of F/A and P/A. The gradient series starts at zero in period 1 and grows by G each period.</p>'
  });

  add({
    id: 'interp', cat: 'General',
    title: 'Linear interpolation',
    desc: 'Interpolate between two table rows. Handy for property tables and design charts.',
    keys: 'table lookup interpolate extrapolate',
    inputs: [
      { k: 'x1', label: 'x₁', d: 20, unit: '' }, { k: 'y1', label: 'y₁', d: 1.003, unit: '' },
      { k: 'x2', label: 'x₂', d: 25, unit: '' }, { k: 'y2', label: 'y₂', d: 0.893, unit: '' },
      { k: 'x', label: 'x (the value you want y for)', d: 22, unit: '' }
    ],
    compute: function (v) {
      if (v.x1 === v.x2) return { warn: 'x₁ and x₂ must be different.' };
      const y = v.y1 + (v.x - v.x1) * (v.y2 - v.y1) / (v.x2 - v.x1);
      const outside = (v.x - v.x1) * (v.x - v.x2) > 0;
      return { out: [{ l: 'y', t: String(Number(y.toPrecision(8))), hi: 1 }, { l: 'Slope (y₂ − y₁)/(x₂ − x₁)', v: (v.y2 - v.y1) / (v.x2 - v.x1), unit: '' }],
        warn: outside ? 'x is outside the range x₁ to x₂, so this is an extrapolation.' : undefined };
    },
    formula: '<div class="eq">y = y₁ + (x − x₁)(y₂ − y₁) / (x₂ − x₁)</div>'
  });

  // ---- Unit converter ----
  const CONV = {
    'Length': { m: 1, mm: 1e-3, cm: 0.01, km: 1000, 'in': 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 },
    'Area': { 'm²': 1, 'mm²': 1e-6, 'cm²': 1e-4, 'km²': 1e6, ha: 1e4, 'in²': 6.4516e-4, 'ft²': 0.09290304, 'yd²': 0.83612736, acre: 4046.8564224, 'mi²': 2589988.110336 },
    'Volume': { 'm³': 1, L: 1e-3, mL: 1e-6, 'in³': 1.6387064e-5, 'ft³': 0.028316846592, 'yd³': 0.764554857984, 'gal (US)': 0.003785411784, 'acre·ft': 1233.48183754752 },
    'Force': { N: 1, kN: 1000, MN: 1e6, lbf: 4.4482216152605, kip: 4448.2216152605, 'ton (US, 2000 lbf)': 8896.443230521 },
    'Pressure and stress': { Pa: 1, kPa: 1000, MPa: 1e6, GPa: 1e9, psi: 6894.757293168, ksi: 6894757.293168, psf: 47.88025898, ksf: 47880.25898, bar: 1e5, atm: 101325, 'm of water': 9806.65, 'ft of water': 2989.0669, 'mm Hg': 133.322387 },
    'Flow rate': { 'm³/s': 1, 'L/s': 1e-3, 'm³/day': 1 / 86400, cfs: 0.028316846592, 'gpm (US)': 6.30901964e-5, 'MGD (US)': 0.0438126364, 'acre·ft/day': 1233.48183754752 / 86400 },
    'Velocity': { 'm/s': 1, 'km/h': 1 / 3.6, 'ft/s': 0.3048, mph: 0.44704, knot: 0.514444444 },
    'Mass': { kg: 1, g: 1e-3, 'tonne (metric)': 1000, lbm: 0.45359237, slug: 14.593902937 },
    'Density': { 'kg/m³': 1, 'g/cm³': 1000, 'lbm/ft³': 16.01846337, 'slug/ft³': 515.3788184 },
    'Unit weight': { 'kN/m³': 1, 'N/m³': 1e-3, pcf: 0.15708746, 'lbf/in³': 271.447138 },
    'Moment': { 'N·m': 1, 'kN·m': 1000, 'lb·ft': 1.3558179483, 'lb·in': 0.1129848290, 'kip·ft': 1355.8179483, 'kip·in': 112.9848290 },
    'Distributed load': { 'N/m': 1, 'kN/m': 1000, 'lb/ft': 14.593902937, 'kip/ft': 14593.902937, 'lb/in': 175.126835 },
    'Power': { W: 1, kW: 1000, 'hp (550 ft·lb/s)': 745.69987158, 'ft·lb/s': 1.3558179483, 'Btu/hr': 0.29307107 },
    'Energy': { J: 1, kJ: 1000, 'kWh': 3.6e6, 'ft·lb': 1.3558179483, Btu: 1055.05585 },
    'Angle': { degree: 1, radian: 180 / Math.PI, grad: 0.9, 'percent slope': null },
    'Temperature': { '°C': null, '°F': null, K: null, '°R': null }
  };
  const tempToK = { '°C': function (x) { return x + 273.15; }, '°F': function (x) { return (x - 32) / 1.8 + 273.15; }, K: function (x) { return x; }, '°R': function (x) { return x / 1.8; } };
  const tempFromK = { '°C': function (k) { return k - 273.15; }, '°F': function (k) { return (k - 273.15) * 1.8 + 32; }, K: function (k) { return k; }, '°R': function (k) { return k * 1.8; } };

  function convertAll(cat, x, from) {
    const units = Object.keys(CONV[cat]);
    if (cat === 'Temperature') { const k = tempToK[from](x); return units.map(function (u) { return [u, tempFromK[u](k)]; }); }
    if (cat === 'Angle') {
      const deg = from === 'percent slope' ? Math.atan(x / 100) * 180 / Math.PI : x * CONV.Angle[from];
      return units.map(function (u) { return [u, u === 'percent slope' ? Math.tan(deg * Math.PI / 180) * 100 : deg / CONV.Angle[u]]; });
    }
    const base = x * CONV[cat][from];
    return units.map(function (u) { return [u, base / CONV[cat][u]]; });
  }
  function convFmt(x) {
    if (!isFinite(x)) return '—';
    if (x === 0) return '0';
    const a = Math.abs(x);
    if (a >= 1e12 || a < 1e-6) return x.toExponential(5);
    return Number(x.toPrecision(7)).toLocaleString('en-US', { maximumFractionDigits: 10 });
  }
  const convState = { cat: 'Length', val: '1', from: 'ft' };

  add({
    id: 'convert', cat: 'General',
    title: 'Unit converter',
    desc: 'Convert one value to every other unit in its category: length, area, volume, force, stress, flow, and more.',
    keys: 'conversion units feet meters psi kPa cfs gpm acre kip newton',
    custom: function (el) {
      el.innerHTML = '<div class="panel"><div class="conv">' +
        '<select id="cv-cat" aria-label="Quantity">' + Object.keys(CONV).map(function (c) { return '<option>' + c + '</option>'; }).join('') + '</select>' +
        '<input id="cv-val" type="number" step="any" aria-label="Value">' +
        '<select id="cv-from" aria-label="From unit"></select></div><div id="cv-out"></div></div>';
      const cat = el.querySelector('#cv-cat'), val = el.querySelector('#cv-val'), from = el.querySelector('#cv-from'), out = el.querySelector('#cv-out');
      function fillUnits() {
        const units = Object.keys(CONV[cat.value]);
        from.innerHTML = units.map(function (u) { return '<option>' + u + '</option>'; }).join('');
        from.value = units.indexOf(convState.from) >= 0 ? convState.from : units[0];
      }
      function update() {
        convState.cat = cat.value; convState.val = val.value; convState.from = from.value;
        const x = parseFloat(val.value);
        if (!isFinite(x)) { out.innerHTML = '<p class="muted">Enter a value.</p>'; return; }
        out.innerHTML = '<table class="res"><tbody>' + convertAll(cat.value, x, from.value).map(function (r) {
          return '<tr' + (r[0] === from.value ? ' class="hi"' : '') + '><td>' + r[0] + '</td><td>' + convFmt(r[1]) + '</td><td></td></tr>';
        }).join('') + '</tbody></table>';
      }
      cat.value = convState.cat; val.value = convState.val; fillUnits();
      cat.addEventListener('change', function () { fillUnits(); update(); });
      from.addEventListener('change', update);
      val.addEventListener('input', update);
      update();
    }
  });
  CE.convertAll = convertAll;

  // ---- Reference tables ----
  function tbl(head, rows, numFrom) {
    const nf = numFrom === undefined ? 1 : numFrom;
    return '<div class="scroll"><table><thead><tr>' + head.map(function (h, i) { return '<th' + (i >= nf ? ' class="num"' : '') + '>' + h + '</th>'; }).join('') +
      '</tr></thead><tbody>' + rows.map(function (r) {
        return '<tr>' + r.map(function (c, i) { return '<td' + (i >= nf ? ' class="num"' : '') + '>' + c + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table></div>';
  }

  add({
    id: 'ref-water', cat: 'Reference',
    title: 'Properties of water',
    desc: 'Density, unit weight, viscosity, and vapor pressure of water by temperature, in SI and US units.',
    keys: 'viscosity kinematic dynamic density vapor pressure temperature table',
    html: function () {
      return '<h2>SI units</h2>' + tbl(['T (°C)', 'ρ (kg/m³)', 'γ (kN/m³)', 'μ (×10⁻³ N·s/m²)', 'ν (×10⁻⁶ m²/s)', 'p<sub>v</sub> (kPa abs)'], [
        [0, '999.8', '9.805', '1.781', '1.785', '0.61'], [5, '1000.0', '9.807', '1.518', '1.519', '0.87'], [10, '999.7', '9.804', '1.307', '1.306', '1.23'],
        [15, '999.1', '9.798', '1.139', '1.139', '1.70'], [20, '998.2', '9.789', '1.002', '1.003', '2.34'], [25, '997.0', '9.777', '0.890', '0.893', '3.17'],
        [30, '995.7', '9.764', '0.798', '0.800', '4.24'], [40, '992.2', '9.730', '0.653', '0.658', '7.38'], [50, '988.0', '9.689', '0.547', '0.553', '12.33'],
        [60, '983.2', '9.642', '0.466', '0.474', '19.92'], [70, '977.8', '9.589', '0.404', '0.413', '31.16'], [80, '971.8', '9.530', '0.354', '0.364', '47.34'],
        [90, '965.3', '9.466', '0.315', '0.326', '70.10'], [100, '958.4', '9.399', '0.282', '0.294', '101.33']], 1) +
        '<h2>US customary units</h2>' + tbl(['T (°F)', 'γ (lb/ft³)', 'ρ (slug/ft³)', 'μ (×10⁻⁵ lb·s/ft²)', 'ν (×10⁻⁵ ft²/s)', 'p<sub>v</sub> (psia)'], [
        [32, '62.42', '1.940', '3.746', '1.931', '0.09'], [40, '62.43', '1.940', '3.229', '1.664', '0.12'], [50, '62.41', '1.940', '2.735', '1.410', '0.18'],
        [60, '62.37', '1.938', '2.359', '1.217', '0.26'], [70, '62.30', '1.936', '2.050', '1.059', '0.36'], [80, '62.22', '1.934', '1.799', '0.930', '0.51'],
        [90, '62.11', '1.931', '1.595', '0.826', '0.70'], [100, '62.00', '1.927', '1.424', '0.739', '0.95'], [120, '61.71', '1.918', '1.168', '0.609', '1.69'],
        [140, '61.38', '1.908', '0.981', '0.514', '2.89'], [160, '61.00', '1.896', '0.838', '0.442', '4.74'], [180, '60.58', '1.883', '0.726', '0.385', '7.51'],
        [200, '60.12', '1.868', '0.637', '0.341', '11.52'], [212, '59.83', '1.860', '0.593', '0.319', '14.70']], 1) +
        '<p class="note">At standard atmospheric pressure. Values match the tables in common fluid mechanics textbooks to the digits shown; your textbook may differ in the last digit. Use the linear interpolation tool for temperatures between rows.</p>';
    }
  });

  add({
    id: 'ref-hydraulics', cat: 'Reference',
    title: 'Hydraulic coefficients',
    desc: "Typical Manning's n, Hazen-Williams C, pipe roughness, and rational method runoff coefficients.",
    keys: 'manning n roughness hazen williams C absolute roughness epsilon runoff coefficient table',
    html: function () {
      return "<h2>Manning's n</h2>" + tbl(['Surface', 'Typical n'], [
        ['PVC or smooth plastic pipe', '0.009 to 0.011'], ['Concrete pipe', '0.011 to 0.015'], ['Finished concrete channel', '0.012'], ['Unfinished concrete channel', '0.014'],
        ['Vitrified clay pipe', '0.013'], ['Cast iron pipe', '0.013'], ['Brick', '0.015'], ['Corrugated metal pipe', '0.022 to 0.026'],
        ['Earth channel, clean and straight', '0.022'], ['Gravel channel', '0.025'], ['Earth channel, weedy', '0.030'], ['Riprap', '0.035'],
        ['Natural stream, clean and straight', '0.030'], ['Natural stream, weeds and pools', '0.045 to 0.070'],
        ['Floodplain, pasture', '0.035'], ['Floodplain, light brush', '0.050'], ['Floodplain, heavy timber', '0.100']]) +
        '<h2>Hazen-Williams C</h2>' + tbl(['Pipe', 'Typical C'], [
          ['PVC or plastic', '150'], ['Copper or brass', '130 to 140'], ['Ductile iron, cement lined', '140'], ['Cast iron, new', '130'],
          ['Cast iron, 20 years old', '100'], ['Concrete', '120 to 140'], ['Welded steel, new', '120 to 140'], ['Galvanized iron', '120'],
          ['Vitrified clay', '110'], ['Corrugated steel', '60']]) +
        '<h2>Absolute roughness ε for the Moody diagram</h2>' + tbl(['Pipe', 'ε (mm)', 'ε (ft)'], [
          ['Drawn tubing, plastic, PVC', '0.0015', '0.000005'], ['Commercial or welded steel, wrought iron', '0.045', '0.00015'], ['Asphalted cast iron', '0.12', '0.0004'],
          ['Galvanized iron', '0.15', '0.0005'], ['Cast iron', '0.26', '0.00085'], ['Wood stave', '0.18 to 0.9', '0.0006 to 0.003'],
          ['Concrete', '0.3 to 3.0', '0.001 to 0.01'], ['Riveted steel', '0.9 to 9.0', '0.003 to 0.03']]) +
        '<h2>Rational method runoff coefficient C</h2>' + tbl(['Land use or surface', 'C'], [
          ['Downtown business', '0.70 to 0.95'], ['Neighborhood business', '0.50 to 0.70'], ['Single-family residential', '0.30 to 0.50'], ['Apartments', '0.50 to 0.70'],
          ['Light industrial', '0.50 to 0.80'], ['Heavy industrial', '0.60 to 0.90'], ['Parks and cemeteries', '0.10 to 0.25'], ['Playgrounds', '0.20 to 0.35'],
          ['Unimproved land', '0.10 to 0.30'], ['Asphalt pavement', '0.70 to 0.95'], ['Concrete pavement', '0.80 to 0.95'], ['Roofs', '0.75 to 0.95'],
          ['Lawn, sandy soil, flat (under 2%)', '0.05 to 0.10'], ['Lawn, sandy soil, steep (over 7%)', '0.15 to 0.20'],
          ['Lawn, heavy soil, flat (under 2%)', '0.13 to 0.17'], ['Lawn, heavy soil, steep (over 7%)', '0.25 to 0.35']]) +
        '<p class="note">Typical textbook ranges. Use the values your course or local design manual specifies.</p>';
    }
  });

  add({
    id: 'ref-materials', cat: 'Reference',
    title: 'Materials and rebar',
    desc: 'Common structural material properties, typical soil and material unit weights, and standard US reinforcing bar sizes.',
    keys: 'steel concrete aluminum wood modulus yield strength density unit weight rebar bar size area A36 A992',
    html: function () {
      return '<h2>Structural materials</h2>' + tbl(['Material', 'E', 'Yield F<sub>y</sub>', 'Ultimate F<sub>u</sub>', 'Unit weight'], [
        ['Steel, ASTM A36', '200 GPa (29,000 ksi)', '250 MPa (36 ksi)', '400 MPa (58 ksi)', '77 kN/m³ (490 pcf)'],
        ['Steel, ASTM A992', '200 GPa (29,000 ksi)', '345 MPa (50 ksi)', '450 MPa (65 ksi)', '77 kN/m³ (490 pcf)'],
        ['Rebar, Grade 60', '200 GPa (29,000 ksi)', '420 MPa (60 ksi)', '620 MPa (90 ksi)', '77 kN/m³ (490 pcf)'],
        ['Aluminum 6061-T6', '69 GPa (10,000 ksi)', '240 MPa (35 ksi)', '260 MPa (38 ksi)', '26.5 kN/m³ (169 pcf)'],
        ['Concrete, normal weight', "4700√f'<sub>c</sub> MPa (57,000√f'<sub>c</sub> psi)", 'n/a', "f'<sub>c</sub> in compression", '23.6 kN/m³ (150 pcf) reinforced'],
        ['Douglas fir-larch (typical)', '12 GPa (1,700 ksi)', 'n/a', 'varies by grade', '5.2 kN/m³ (33 pcf)']], 1) +
        '<h2>Typical unit weights</h2>' + tbl(['Material', 'kN/m³', 'pcf'], [
          ['Water (fresh)', '9.81', '62.4'], ['Seawater', '10.05', '64.0'], ['Loose sand, dry', '14 to 16', '90 to 100'], ['Dense sand, dry', '17 to 19', '110 to 120'],
          ['Sand, saturated', '19 to 21', '120 to 135'], ['Soft clay, saturated', '16 to 18', '100 to 115'], ['Stiff clay, saturated', '19 to 21', '120 to 135'],
          ['Gravel', '18 to 21', '115 to 135'], ['Asphalt concrete', '23', '145'], ['Plain concrete', '22.6', '144'], ['Brick masonry', '19', '120']]) +
        '<h2>US reinforcing bars</h2>' + tbl(['Bar', 'Diameter (in)', 'Area (in²)', 'Weight (lb/ft)', 'Diameter (mm)', 'Area (mm²)'], [
          ['#3', '0.375', '0.11', '0.376', '9.5', '71'], ['#4', '0.500', '0.20', '0.668', '12.7', '129'], ['#5', '0.625', '0.31', '1.043', '15.9', '199'],
          ['#6', '0.750', '0.44', '1.502', '19.1', '284'], ['#7', '0.875', '0.60', '2.044', '22.2', '387'], ['#8', '1.000', '0.79', '2.670', '25.4', '510'],
          ['#9', '1.128', '1.00', '3.400', '28.7', '645'], ['#10', '1.270', '1.27', '4.303', '32.3', '819'], ['#11', '1.410', '1.56', '5.313', '35.8', '1006'],
          ['#14', '1.693', '2.25', '7.650', '43.0', '1452'], ['#18', '2.257', '4.00', '13.600', '57.3', '2581']]) +
        '<p class="note">Soil unit weights are rough ranges for quick checks. Use measured or assigned values in homework.</p>';
    }
  });

  add({
    id: 'ref-constants', cat: 'Reference',
    title: 'Constants and quick conversions',
    desc: 'The numbers that come up constantly in civil engineering homework.',
    keys: 'gravity acre gallon cfs gpm MGD atmosphere horsepower constants',
    html: function () {
      return tbl(['Quantity', 'SI', 'US customary'], [
        ['Gravitational acceleration g', '9.81 m/s²', '32.2 ft/s²'],
        ['Unit weight of water γ<sub>w</sub>', '9.81 kN/m³', '62.4 lb/ft³'],
        ['Density of water ρ', '1000 kg/m³', '1.94 slug/ft³'],
        ['Standard atmosphere', '101.325 kPa', '14.696 psi = 2116 psf'],
        ['Atmosphere as head of water', '10.33 m', '33.9 ft'],
        ['Pressure per unit depth of water', '9.81 kPa per m', '0.433 psi per ft'],
        ['Modulus of steel E<sub>s</sub>', '200 GPa', '29,000 ksi']], 1) +
        '<h2>Quick conversions</h2>' + tbl(['', ''], [
          ['1 ft', '0.3048 m (exact)'], ['1 in', '25.4 mm (exact)'], ['1 mile', '5,280 ft = 1.609 km'], ['1 acre', '43,560 ft² = 0.4047 ha'],
          ['1 hectare', '10,000 m² = 2.471 acres'], ['1 mi²', '640 acres'], ['1 ft³', '7.48 gal = 28.32 L'], ['1 acre·ft', '43,560 ft³ = 1,233.5 m³'],
          ['1 cfs', '448.8 gpm = 0.6463 MGD = 0.02832 m³/s'], ['1 MGD', '1.547 cfs = 694.4 gpm'], ['1 lbf', '4.448 N'], ['1 kip', '1,000 lbf = 4.448 kN'],
          ['1 psi', '6.895 kPa = 144 psf'], ['1 ksi', '6.895 MPa'], ['1 slug', '32.174 lbm = 14.59 kg'], ['1 hp', '550 ft·lb/s = 0.7457 kW'],
          ['1 mph', '1.467 ft/s = 1.609 km/h'], ['1 kip·ft', '1.356 kN·m'], ['1 pcf', '0.1571 kN/m³'], ['1 in/hr over 1 acre', '1.008 cfs']], 9);
    }
  });
})();
