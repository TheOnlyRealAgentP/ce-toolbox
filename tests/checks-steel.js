// Hand-calculation checks for js/tools-steel.js. Expected values were worked by hand
// (US units, E = 29,000 ksi) and, where noted, agree with AISC Manual tabulated values.

// Tension: Ag 5, An 4, U 0.85, Fy 36, Fu 58, Agv 6, Anv 4.5, Ant 1.5
check('tension yield LRFD', val('st-tension', 'us', {}, 'Yielding, LRFD'), 162);            // 0.9*36*5
check('tension yield ASD', val('st-tension', 'us', {}, 'Yielding, ASD'), 107.78);           // 180/1.67
check('tension rupture LRFD', val('st-tension', 'us', {}, 'Rupture, LRFD'), 147.9);         // 0.75*58*0.85*4
check('tension block shear LRFD', val('st-tension', 'us', {}, 'Block shear, LRFD'), 162.45); // 0.75*(0.6*36*6 + 58*1.5)
check('tension governing LRFD', val('st-tension', 'us', {}, 'Governing, LRFD'), 147.9);
check('tension governing ASD', val('st-tension', 'us', {}, 'Governing, ASD'), 98.6);        // 197.2/2
check('tension Ubs 0.5', val('st-tension', 'us', { Ubs: '0.5' }, 'Block shear, nominal'), 173.1); // 129.6 + 0.5*58*1.5

// Column: W12x65, KL = 15 ft about the weak axis, Fy 50. Manual Table 4-1 gives 663 kips.
check('column KL/r', val('st-column', 'us', {}, 'Slenderness'), 59.60);
check('column Fe', val('st-column', 'us', {}, 'Elastic buckling stress'), 80.57);
check('column Fcr', val('st-column', 'us', {}, 'Critical stress'), 38.56);
check('column LRFD', val('st-column', 'us', {}, 'Compression, LRFD'), 662.9);
// Elastic range: KL/r = 150 (L = 37.75 ft), Fe = 12.721, Fcr = 11.156, Pn = 213.1
check('column elastic', val('st-column', 'us', { L: 37.75 }, 'Compression, nominal'), 213.1);

// Flexure: W18x50, Fy 50. Manual Table 3-2: Lp 5.83 ft, Lr 16.9 ft, φMp 379 kip·ft.
check('flexure Lp', val('st-flexure', 'us', {}, 'Limiting length Lp'), 5.828);
check('flexure Lr', val('st-flexure', 'us', {}, 'Limiting length Lr'), 16.95);
check('flexure braced', val('st-flexure', 'us', { Lb: 0 }, 'Flexure, LRFD'), 378.75);
check('flexure inelastic Lb=10', val('st-flexure', 'us', {}, 'Flexure, LRFD'), 324.2);
check('flexure elastic Lb=25', val('st-flexure', 'us', { Lb: 25 }, 'Flexure, nominal'), 144.14);
check('flexure Cb cap', val('st-flexure', 'us', { Cb: 2 }, 'Flexure, nominal'), 420.83);

// Cb: half span of a uniformly loaded simple beam braced at midspan
check('Cb', val('st-cb', 'us', {}, 'Cb'), 1.2987);
check('Cb uniform', val('st-cb', 'us', { MA: 150, MB: 150, MC: 150 }, 'Cb'), 1.0);

// Shear: W18x50 (d 18.0, tw 0.355). Manual: φVn = 192 kips.
check('shear LRFD', val('st-shear', 'us', {}, 'Shear, LRFD'), 191.7);
check('shear ASD', val('st-shear', 'us', {}, 'Shear, ASD'), 127.8);
// Built-up, h/tw = 80: Cv1 = 1.10*sqrt(5.34*29000/50)/80 = 0.7652, Vn = 146.69
check('shear slender web Cv1', val('st-shear', 'us', { ty: 'b', htw: 80 }, 'Cv1'), 0.7652);
check('shear slender web LRFD', val('st-shear', 'us', { ty: 'b', htw: 80 }, 'Shear, LRFD'), 132.0);

// Combined: 300/663 + (8/9)(120/356) = 0.7521
check('combined H1-1a', val('st-combined', 'us', {}, 'Interaction value'), 0.7521);
check('combined H1-1b', val('st-combined', 'us', { Pr: 100 }, 'Interaction value'), 0.4125);
check('combined result', val('st-combined', 'us', {}, 'Result'), 'OK');

// Bolts: 3/4 in Group A-N, single shear. Manual Table 7-1: 17.9 kips per bolt.
check('bolt shear per bolt', val('st-bolt', 'us', {}, 'Strength per bolt, LRFD'), 17.89);
check('bolt group', val('st-bolt', 'us', {}, 'bolts, LRFD'), 71.57);
check('bolt bearing nominal', val('st-bolt', 'us', {}, 'Bearing per bolt'), 52.2);          // 2.4*0.75*0.5*58
check('bolt tearout governs', val('st-bolt', 'us', { lc: 0.5, t: 0.25 }, 'bolts, LRFD'), 26.1); // 4*0.75*1.2*0.5*0.25*58
check('bolt A490-X double', val('st-bolt', 'us', { g: 'A490', th: 'X', m: '2', t: 2, lc: 3 }, 'Bolt shear per bolt'), 74.22); // 84*0.4418*2
check('bolt tension', val('st-bolt', 'us', {}, 'Bolt tension per bolt, LRFD'), 29.82);     // 0.75*90*0.4418

// Weld: 1/4 in E70, 10 in. 1.392 kip/in per sixteenth, so 5.568 kip/in.
check('weld per length', val('st-weld', 'us', {}, 'per unit length, LRFD'), 5.568);
check('weld total', val('st-weld', 'us', {}, 'Weld total, LRFD'), 55.68);
check('weld transverse', val('st-weld', 'us', { ang: 90 }, 'Weld total, LRFD'), 83.52);
check('weld base yield', val('st-weld', 'us', { bm: 'y' }, 'shear yielding, LRFD'), 81);   // 0.6*36*0.375*10
check('weld base rupture', val('st-weld', 'us', { bm: 'y' }, 'shear rupture, LRFD'), 97.875);
check('weld governing', val('st-weld', 'us', { bm: 'y' }, 'Governing, LRFD'), 55.68);

// Compactness: W18x50, Fy 50. bf/2tf = 6.579 (Manual 6.57).
check('compact flange ratio', val('st-compact', 'us', {}, 'Flange bf/(2tf)'), 6.579);
check('compact flange', val('st-compact', 'us', {}, 'Flange in flexure'), 'Compact');
check('compact web', val('st-compact', 'us', {}, 'Web in flexure'), 'Compact');
check('web slender in compression', val('st-compact', 'us', {}, 'Web in compression'), 'Slender');
check('W12x65 flange noncompact', val('st-compact', 'us', { bf: 12, tf: 0.605, htw: 24.9 }, 'Flange in flexure'), 'Noncompact');

// Deflection: L 30 ft, w 1 kip/ft, I 800: 5*(1/12)*360^4/(384*29000*800) = 0.7856 in
check('deflection', val('st-defl', 'us', {}, 'Midspan deflection'), 0.7856);
check('deflection required I', val('st-defl', 'us', {}, 'Required'), 628.5);
check('deflection SI', val('st-defl', 'si', {}, 'Midspan deflection'), 19.24);             // 5*15*9^4/(384*200*333)*1000

// Base plate: W10x49, 14x14 plate, Pu 300, f'c 3, Fy 36
check('base plate bearing', val('st-baseplate', 'us', {}, 'Available bearing'), 324.87);  // 0.65*0.85*3*196
check('base plate thickness', val('st-baseplate', 'us', {}, 'Required plate thickness'), 0.9221);
check('base plate ASD bearing', val('st-baseplate', 'us', { meth: 'A', P: 200 }, 'Available bearing'), 216.36); // 499.8/2.31
check('base plate ASD thickness', val('st-baseplate', 'us', { meth: 'A', P: 200 }, 'Required plate thickness'), 0.9214); // 3*sqrt(3.34*200/(36*196))

// Selection: Mu 300 kip·ft, Fy 50: Zreq = 300*12/45 = 80 in³; lightest listed shape is W21x44 (95.4)
check('select Zreq', val('st-select', 'us', {}, 'Required Zx'), 80);
check('select lightest', val('st-select', 'us', {}, 'Lightest'), 'W21x44');
check('select ASD Zreq', val('st-select', 'us', { meth: 'A', Mr: 200 }, 'Required Zx'), 80.16); // 1.67*200*12/50

// W-shape table: every row must be consistent with its own dimensions.
// Fillets add area and inertia, so the plate-only values must fall a little below the tabulated ones.
CE.steelShapes.forEach(function (s) {
  var hw = s.d - 2 * s.tf;
  var A = 2 * s.bf * s.tf + hw * s.tw;
  var Ix = (s.bf * Math.pow(s.d, 3) - (s.bf - s.tw) * Math.pow(hw, 3)) / 12;
  var Iy = (2 * s.tf * Math.pow(s.bf, 3) + hw * Math.pow(s.tw, 3)) / 12;
  var Zx = s.bf * s.tf * (s.d - s.tf) + s.tw * hw * hw / 4;
  var between = function (x, lo, hi) { return x >= lo && x <= hi ? 1 : x; };
  check(s.name + ' A vs dims', between(A / s.A, 0.93, 1.005), 1, 0.001);
  check(s.name + ' Ix vs dims', between(Ix / s.Ix, 0.94, 1.005), 1, 0.001);
  // The Manual rounds bf to three figures and Iy goes with bf cubed, so allow up to 2% over.
  check(s.name + ' Iy vs dims', between(Iy / s.Iy, 0.96, 1.02), 1, 0.001);
  check(s.name + ' Zx vs dims', between(Zx / s.Zx, 0.94, 1.005), 1, 0.001);
  check(s.name + ' Sx = 2Ix/d', 2 * s.Ix / s.d, s.Sx, 1.2);
  check(s.name + ' rx', Math.sqrt(s.Ix / s.A), s.rx, 0.8);
  check(s.name + ' ry', Math.sqrt(s.Iy / s.A), s.ry, 1.2);
  check(s.name + ' weight', s.A * 3.4, s.wt, 1.5);
});
