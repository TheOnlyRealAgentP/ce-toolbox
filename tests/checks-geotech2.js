// Hand-calculated checks for js/tools-geotech2.js. Expected values were worked out by hand.
(function () {
  // USCS
  check('uscs default symbol', val('gt-uscs', 'si', {}, 'Group symbol'), 'SW-SC');
  check('uscs default name', val('gt-uscs', 'si', {}, 'Group name'), 'Well-graded sand with clay and gravel');
  check('uscs sandy lean clay', val('gt-uscs', 'si', { F4: 100, F200: 60, LL: 45, PL: 20 }, 'Group name'), 'Sandy lean clay');
  check('uscs CH', val('gt-uscs', 'si', { F4: 100, F200: 95, LL: 70, PL: 25 }, 'Group symbol'), 'CH');
  check('uscs GP', val('gt-uscs', 'si', { F4: 30, F200: 2, Cu: 3, Cc: 1.2 }, 'Group name'), 'Poorly graded gravel with sand');
  check('uscs SM', val('gt-uscs', 'si', { F4: 95, F200: 20, LL: 0, PL: 0 }, 'Group symbol'), 'SM');
  check('uscs CL-ML', val('gt-uscs', 'si', { F4: 100, F200: 80, LL: 25, PL: 19 }, 'Group symbol'), 'CL-ML');
  // AASHTO: GI = 10(0.19) + 0.01(30)(4) = 3.1
  check('aashto default', val('gt-aashto', 'si', {}, 'Classification'), 'A-6 (3)');
  check('aashto A-7-6', val('gt-aashto', 'si', { F10: 100, F40: 90, F200: 70, LL: 55, PI: 30 }, 'Classification'), 'A-7-6 (21)');
  check('aashto A-1-a', val('gt-aashto', 'si', { F10: 45, F40: 25, F200: 10, LL: 20, PI: 3 }, 'Classification'), 'A-1-a (0)');
  check('aashto A-2-6', val('gt-aashto', 'si', { F10: 80, F40: 60, F200: 30, LL: 35, PI: 15 }, 'Classification'), 'A-2-6 (1)');
  // Grain size
  check('grain Cu direct', val('gt-grain', 'si', {}, 'Uniformity'), 6.3333);
  check('grain Cc direct', val('gt-grain', 'si', {}, 'gradation'), 1.1941);
  check('grain D10 sieve', val('gt-grain', 'si', { mode: 's' }, 'effective size'), 0.1261);
  check('grain Cu sieve', val('gt-grain', 'si', { mode: 's' }, 'Uniformity'), 6.058);
  check('grain Cc sieve', val('gt-grain', 'si', { mode: 's' }, 'gradation'), 1.103);
  // Atterberg
  check('att PI', val('gt-atterberg', 'si', {}, 'Plasticity index'), 25);
  check('att LI', val('gt-atterberg', 'si', {}, 'Liquidity'), 0.4);
  check('att activity', val('gt-atterberg', 'si', {}, 'Activity A'), 0.625);
  // Effective stress: SI 34 + 19 + 80 = 133, u = 5(9.81) = 49.05
  check('stress si total', val('gt-stress', 'si', {}, 'Total vertical'), 133);
  check('stress si eff', val('gt-stress', 'si', {}, 'Effective vertical'), 83.95);
  check('stress us eff', val('gt-stress', 'us', {}, 'Effective vertical'), 1516.4);
  // Boussinesq
  check('bouss point', val('gt-boussinesq', 'si', { mode: 'pt' }, 'Stress increase'), 21.157);
  check('bouss rect corner I', val('gt-boussinesq', 'si', { mode: 'rect', z: 2 }, 'Influence factor below a corner'), 0.17522);
  check('bouss rect corner', val('gt-boussinesq', 'si', { mode: 'rect', z: 2 }, 'Stress increase below a corner'), 26.283);
  check('bouss circle', val('gt-boussinesq', 'si', { mode: 'circ' }, 'Stress increase'), 42.67);
  check('bouss 2:1', val('gt-boussinesq', 'si', { mode: 'two', z: 2 }, 'Average stress'), 37.5);
  check('bouss 2:1 us', val('gt-boussinesq', 'us', { mode: 'two' }, 'Average stress'), 421.875);
  // Time rate
  check('tv U50', val('gt-tv', 'si', {}, 'Time factor'), 0.19635);
  check('tv t50', val('gt-tv', 'si', {}, 'Time required'), 0.3927);
  check('tv U90', val('gt-tv', 'si', { U: 90 }, 'Time factor'), 0.848);
  check('tv U at 1 yr', val('gt-tv', 'si', { mode: 'U' }, 'consolidation reached'), 76.40);
  check('tv single drainage', val('gt-tv', 'si', { dr: '1' }, 'Time required'), 1.5708);
  // Mohr-Coulomb
  check('mohr tx2 phi', val('gt-mohr', 'si', {}, 'Friction angle'), 30);
  check('mohr tx2 c', val('gt-mohr', 'si', {}, 'Cohesion'), 20);
  check('mohr tx1 phi', val('gt-mohr', 'si', { mode: 'tx1', s1a: 300 }, 'Friction angle'), 30);
  check('mohr ds phi', val('gt-mohr', 'si', { mode: 'ds' }, 'Friction angle'), 30.03);
  check('mohr ds c', val('gt-mohr', 'si', { mode: 'ds' }, 'Cohesion'), 19.9);
  check('mohr failure s1', val('gt-mohr', 'si', { mode: 'f' }, 'Major principal'), 369.28);
  check('mohr us tx2 c', val('gt-mohr', 'us', {}, 'Cohesion'), 400);
  // Permeability
  check('perm const head', val('gt-perm', 'si', { mode: 'ch' }, 'Hydraulic conductivity k'), 0.0125);
  check('perm falling head', val('gt-perm', 'si', { mode: 'fh', t: 600 }, 'Hydraulic conductivity k'), 4.332e-4);
  check('perm darcy q', val('gt-perm', 'si', { mode: 'darcy' }, 'Flow rate'), 5e-5);
  check('perm seepage v', val('gt-perm', 'si', { mode: 'darcy' }, 'Seepage velocity'), 1.4286e-5);
  check('perm kH', val('gt-perm', 'si', { mode: 'layer' }, 'parallel'), 4.06e-4);
  check('perm kV', val('gt-perm', 'si', { mode: 'layer' }, 'across'), 1.6556e-5);
  check('perm flow net', val('gt-perm', 'si', { mode: 'net' }, 'Seepage per unit length'), 2.4e-5);
  check('perm icr', val('gt-perm', 'si', { mode: 'icr' }, 'Critical hydraulic'), 1.03125);
  // Compaction
  check('compaction RC', val('gt-compaction', 'si', {}, 'Relative compaction'), 94.11);
  check('compaction zav', val('gt-compaction', 'si', { mode: 'zav', w: 15 }, 'Zero-air-voids'), 18.852);
  check('Dr from e', val('gt-compaction', 'si', { mode: 'dre' }, 'Relative density'), 62.5);
  check('Dr from unit weights', val('gt-compaction', 'si', { mode: 'drg' }, 'Relative density'), 62.34);
  // Infinite slope
  check('slope dry', val('gt-slope', 'si', {}, 'Factor of safety'), 1.7216);
  check('slope seepage', val('gt-slope', 'si', { mode: 'seep' }, 'Factor of safety'), 1.0659);
  // Coulomb (Das: phi 30, delta 20 gives Ka 0.2973, Kp 6.105)
  check('coulomb Ka', val('gt-coulomb', 'si', {}, 'active coefficient'), 0.2973);
  check('coulomb Kp', val('gt-coulomb', 'si', {}, 'passive coefficient'), 6.105);
  check('coulomb reduces to Rankine', val('gt-coulomb', 'si', { del: 0 }, 'active coefficient'), 0.33333);
  // Meyerhof
  check('meyerhof square', val('gt-bearing', 'si', {}, 'Ultimate'), 1432.0);
  check('meyerhof strip', val('gt-bearing', 'si', { s: 'strip' }, 'Ultimate'), 1019.95);
  check('meyerhof water at surface', val('gt-bearing', 'si', { Dw: 0 }, 'Ultimate'), 1056.2);
  check('meyerhof phi 0', val('gt-bearing', 'si', { c: 50, phi: 0 }, 'Ultimate'), 357.35);
  // Elastic settlement: 150(2)(0.91)/20000 x 1.122 = 15.32 mm
  check('elastic square center', val('gt-elastic', 'si', {}, 'Settlement at the center'), 15.32);
  check('elastic circle rigid', val('gt-elastic', 'si', { s: 'circ' }, 'Rigid'), 10.72);
  // Retaining wall
  check('wall FS overturning', val('gt-wall', 'si', {}, 'overturning'), 3.2202);
  check('wall FS sliding', val('gt-wall', 'si', { db: 24 }, 'sliding'), 1.3419);
  check('wall qmax', val('gt-wall', 'si', {}, 'Maximum base'), 139.66);
  check('wall qmin', val('gt-wall', 'si', {}, 'Minimum base'), 41.17);
  // Pile
  check('pile clay alpha', val('gt-pile', 'si', {}, 'Adhesion factor'), 0.6124);
  check('pile clay Qult', val('gt-pile', 'si', {}, 'Ultimate capacity'), 633.7);
  check('pile sand Qult', val('gt-pile', 'si', { soil: 'sand' }, 'Ultimate capacity'), 1413.2);
})();
