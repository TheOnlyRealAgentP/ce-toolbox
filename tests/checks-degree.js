// Hand-calculated checks for tools-degree.js.
// check(name, actual, expected, tolerance in percent)

// ---- sa-failure ----
// 150 and -50 MPa, Sy = 250: Tresca 200 -> 1.25; von Mises sqrt(22500 + 7500 + 2500) = 180.28 -> 1.3868
check('failure tresca fs', val('sa-failure', 'si', {}, 'maximum shear stress (Tresca)'), 1.25);
check('failure vm stress', val('sa-failure', 'si', {}, 'von Mises stress'), 180.278);
check('failure vm fs', val('sa-failure', 'si', {}, 'distortion energy'), 1.38675);
// Rankine: 200/150 = 1.3333; Coulomb-Mohr: 1/(150/200 + 50/600) = 1.2
check('failure rankine', val('sa-failure', 'si', {}, 'Rankine'), 1.33333);
check('failure coulomb-mohr', val('sa-failure', 'si', {}, 'Coulomb-Mohr'), 1.2);
check('failure max shear', val('sa-failure', 'si', {}, 'Absolute maximum shear'), 100);
// Pure shear of 100 MPa: principal +-100. Tresca 250/200 = 1.25, von Mises 250/(100*sqrt 3) = 1.4434
check('failure pure shear tresca', val('sa-failure', 'si', { mode: 'xy', sx: 0, sy: 0, txy: 100 }, 'maximum shear stress (Tresca)'), 1.25);
check('failure pure shear vm', val('sa-failure', 'si', { mode: 'xy', sx: 0, sy: 0, txy: 100 }, 'distortion energy'), 1.44338);
// Uniaxial 100 MPa: both theories give 2.5
check('failure uniaxial tresca', val('sa-failure', 'si', { s1: 100, s2: 0 }, 'maximum shear stress (Tresca)'), 2.5);
check('failure uniaxial vm', val('sa-failure', 'si', { s1: 100, s2: 0 }, 'distortion energy'), 2.5);
// Equal biaxial tension 100, 100: out-of-plane shear governs Tresca (100 - 0), von Mises = 100
check('failure biaxial tresca', val('sa-failure', 'si', { s1: 100, s2: 100 }, 'Tresca equivalent'), 100);
check('failure biaxial vm', val('sa-failure', 'si', { s1: 100, s2: 100 }, 'von Mises stress'), 100);
// US defaults: 20 and -8 ksi, Sy = 36: Tresca 36/28 = 1.2857; von Mises sqrt(400 + 160 + 64) = 24.980
check('failure us tresca', val('sa-failure', 'us', {}, 'maximum shear stress (Tresca)'), 1.28571);
check('failure us vm stress', val('sa-failure', 'us', {}, 'von Mises stress'), 24.98);

// ---- sa-influence ----
// L = 20 m, a = 8 m: peak 8*12/20 = 4.8; 145 at 8 (4.8), 145 at 12.3 (3.08), 35 at 3.7 (2.22) -> 1220.3
check('influence peak ordinate', val('sa-influence', 'si', {}, 'Moment influence ordinate'), 4.8);
check('influence truck moment', val('sa-influence', 'si', {}, 'Maximum moment at the section from the moving loads'), 1220.3, 0.05);
check('influence lane moment', val('sa-influence', 'si', {}, 'from the lane load'), 446.4);
check('influence total moment', val('sa-influence', 'si', {}, 'Maximum moment at the section, moving loads plus'), 1666.7, 0.05);
// Positive shear: 145(0.6) + 145(0.385) + 35(0.17) = 148.775; lane 9.3*12^2/40 = 33.48
check('influence pos shear', val('sa-influence', 'si', {}, 'Maximum positive shear from'), 148.775, 0.05);
check('influence pos shear total', val('sa-influence', 'si', {}, 'Maximum positive shear, moving'), 182.255, 0.05);
// Negative shear: 145(0.4) + 145(0.185) = 84.825; reaction: 145 + 145(0.785) + 35(0.57) = 278.775
check('influence neg shear', val('sa-influence', 'si', {}, 'Maximum negative shear (magnitude) from'), 84.825, 0.05);
check('influence reaction', val('sa-influence', 'si', {}, 'Maximum left reaction from'), 278.775, 0.05);
// Single 100 kN load, L = 10, a = 5: M = 100*2.5 = 250, V = 50, R = 100; lane 10 kN/m: 10*5*5/2 = 125
check('influence single moment', val('sa-influence', 'si', { L: 10, a: 5, loads: '100 0', w: 10 }, 'Maximum moment at the section from the moving loads'), 250);
check('influence single shear', val('sa-influence', 'si', { L: 10, a: 5, loads: '100 0', w: 10 }, 'Maximum positive shear from'), 50, 0.01);
check('influence single reaction', val('sa-influence', 'si', { L: 10, a: 5, loads: '100 0', w: 10 }, 'Maximum left reaction from'), 100);
check('influence single lane', val('sa-influence', 'si', { L: 10, a: 5, loads: '100 0', w: 10 }, 'from the lane load'), 125);
// Two 50 kN loads 2 m apart, L = 10, a = 5: 50(2.5) + 50(1.5) = 200
check('influence two loads', val('sa-influence', 'si', { L: 10, a: 5, loads: '50 0\n50 2', w: 0 }, 'Maximum moment at the section from the moving loads'), 200);
// US defaults: L = 60 ft, a = 24 ft: 32(14.4) + 32(8.8) + 8(6) = 790.4; lane 0.64*24*36/2 = 276.48
check('influence us moment', val('sa-influence', 'us', {}, 'Maximum moment at the section from the moving loads'), 790.4, 0.05);
check('influence us lane', val('sa-influence', 'us', {}, 'from the lane load'), 276.48, 0.05);
check('influence us shear', val('sa-influence', 'us', {}, 'Maximum positive shear from'), 32, 0.05);

// ---- wr-drag ----
// Water: Re = 998.2*2*0.5/1.002e-3 = 996,208; F = 0.5*998.2*4*1.2*0.2 = 479.14 N; P = 958.3 W
check('drag Re', val('wr-drag', 'si', {}, 'Reynolds number Re'), 996208, 0.05);
check('drag force', val('wr-drag', 'si', {}, 'Drag force'), 479.136);
check('drag power', val('wr-drag', 'si', {}, 'Power'), 0.958272);
// Re_x = 199,242; delta = 5*0.1/sqrt(199242) = 1.1202 mm
check('drag Rex', val('wr-drag', 'si', {}, 'Plate Reynolds'), 199242, 0.05);
check('drag blasius', val('wr-drag', 'si', {}, 'Laminar boundary-layer'), 1.1202, 0.05);
// Air: rho 1.2, mu 1.8e-5, V 10, L 1, A 1, Cd 1: Re = 666,667; F = 60 N; P = 0.6 kW
var AIR = { rho: 1.2, mu: 0.018, V: 10, Lc: 1, A: 1, Cd: 1, x: 0.5 };
check('drag air Re', val('wr-drag', 'si', AIR, 'Reynolds number Re'), 666667, 0.05);
check('drag air force', val('wr-drag', 'si', AIR, 'Drag force'), 60);
check('drag air power', val('wr-drag', 'si', AIR, 'Power'), 0.6);
// x = 0.5: Re_x = 333,333; delta = 2.5/577.35 = 4.3301 mm
check('drag air blasius', val('wr-drag', 'si', AIR, 'Laminar boundary-layer'), 4.3301, 0.05);
// x = 2: Re_x = 1.3333e6 (turbulent); 0.37*2/(1.3333e6)^0.2 = 0.74/16.788 = 44.08 mm
var AIR2 = { rho: 1.2, mu: 0.018, V: 10, Lc: 1, A: 1, Cd: 1, x: 2 };
check('drag air turbulent', val('wr-drag', 'si', AIR2, 'Turbulent boundary-layer'), 44.08, 1);
check('drag air turbulent warn', run('wr-drag', 'si', AIR2)._warn, 'turbulent');
// US defaults: q = 0.5*(62.3/32.174)*36 = 34.855 psf; F = 34.855*1.2*2 = 83.65 lbf; 83.65*6/550 = 0.9126 hp
check('drag us force', val('wr-drag', 'us', {}, 'Drag force'), 83.65, 0.1);
check('drag us power', val('wr-drag', 'us', {}, 'Power'), 0.9126, 0.1);

// ---- gn-ci ----
// Data sum 121.0, mean 12.1; sum of squared deviations 0.70; s = sqrt(0.70/9) = 0.27889; se = 0.088192
check('ci mean', val('gn-ci', 'si', {}, 'Sample mean'), 12.1);
check('ci sd', val('gn-ci', 'si', {}, 'Sample standard deviation'), 0.278887);
check('ci se', val('gn-ci', 'si', {}, 'Standard error'), 0.088192);
// t(0.025, 9) = 2.262; interval 12.1 +- 0.1995
check('ci tcrit 9', val('gn-ci', 'si', {}, 't critical'), 2.262, 0.02);
check('ci lower', val('gn-ci', 'si', {}, 'lower limit'), 11.9005, 0.01);
check('ci upper', val('gn-ci', 'si', {}, 'upper limit'), 12.2995, 0.01);
check('ci t stat', val('gn-ci', 'si', {}, 't statistic'), 1.1339, 0.05);
check('ci conclusion', val('gn-ci', 'si', {}, 'Conclusion'), 'Do not reject');
// t table values: t(0.005, 4) = 4.604; t(0.05, 30) = 1.697; t(0.025, 1) = 12.706; t(0.025, 120) = 1.980
check('ci tcrit 4 at 99', val('gn-ci', 'si', { mode: 'sum', n: 5, conf: 99 }, 't critical'), 4.604, 0.02);
check('ci tcrit 30 at 90', val('gn-ci', 'si', { mode: 'sum', n: 31, conf: 90 }, 't critical'), 1.697, 0.03);
check('ci tcrit 1 at 95', val('gn-ci', 'si', { mode: 'sum', n: 2, conf: 95 }, 't critical'), 12.706, 0.02);
check('ci tcrit 120 at 95', val('gn-ci', 'si', { mode: 'sum', n: 121, conf: 95 }, 't critical'), 1.98, 0.03);
// n = 25, mean 50, s 10, mu0 46: se = 2, t = 2, t(0.025, 24) = 2.064, interval 45.872 to 54.128, p = 0.0569
var S25 = { mode: 'sum', n: 25, xbar: 50, s: 10, mu0: 46 };
check('ci sum se', val('gn-ci', 'si', S25, 'Standard error'), 2);
check('ci sum t', val('gn-ci', 'si', S25, 't statistic'), 2);
check('ci sum lower', val('gn-ci', 'si', S25, 'lower limit'), 45.872, 0.02);
check('ci sum upper', val('gn-ci', 'si', S25, 'upper limit'), 54.128, 0.02);
check('ci sum p', val('gn-ci', 'si', S25, 'p-value'), 0.0569, 1);
// t equal to the critical value gives p = alpha: df 3, t = 3.182446 -> p = 0.05
check('ci p at critical', val('gn-ci', 'si', { mode: 'sum', n: 4, xbar: 3.182446, s: 2, mu0: 0 }, 'p-value'), 0.05, 0.05);
// Far outside the interval: reject
check('ci reject', val('gn-ci', 'si', { mode: 'sum', n: 25, xbar: 50, s: 10, mu0: 40 }, 'Conclusion'), 'Reject');
