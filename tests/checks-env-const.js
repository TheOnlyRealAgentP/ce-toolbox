// Hand-calculation checks for js/tools-env-const.js. Expected values were worked out by hand,
// independent of the program. Run: sh tests/run.sh "tools-env-const.js" checks-env-const.js
(function () {
  function T(name, fn) { try { fn(); } catch (e) { FAIL++; LOG.push('CHECK THROW ' + name + ': ' + e.message); } }
  function txt(id, sys, over, label) { return run(id, sys, over)[label]; }

  // ---- Environmental ----
  T('dosag', function () {
    // Q=5.5, L0=30/5.5, DO0=41/5.5, D0=1.6455; tc=(1/0.3)ln[2(1-0.30167)]=1.1136 d; Dc=0.5*L0*e^(-0.3 tc)=1.9527
    check('dosag L0', val('en-dosag', 'si', {}, 'Mixed ultimate BOD'), 5.4545);
    check('dosag tc', val('en-dosag', 'si', {}, 'Critical time'), 1.1136);
    check('dosag xc km', val('en-dosag', 'si', {}, 'Critical distance'), 28.865);
    check('dosag DOmin', val('en-dosag', 'si', {}, 'Minimum DO'), 7.147);
    check('dosag DO(2)', val('en-dosag', 'si', {}, 'DO at time t'), 7.2538);
    check('dosag sat 20C', val('en-dosag', 'si', {}, 'Saturation DO estimate'), 9.0218, 0.1);
    check('dosag us same ratio', val('en-dosag', 'us', {}, 'Minimum DO'), 7.147);
  });
  T('mix', function () {
    check('mix C', val('en-mix', 'si', {}, 'Mixed concentration'), 14);
    check('mix load kg/d', val('en-mix', 'si', {}, 'Mass load'), 3024);
    check('mix us C', val('en-mix', 'us', {}, 'Mixed concentration'), 14.2045);
    check('mix us load lb/d', val('en-mix', 'us', {}, 'Mass load'), 6740);
  });
  T('reactor', function () {
    check('cstr 1st', val('en-reactor', 'si', {}, 'Effluent concentration'), 50);
    check('pfr 1st', val('en-reactor', 'si', { r: 'pfr' }, 'Effluent concentration'), 36.788);
    check('series n=3', val('en-reactor', 'si', { r: 'ser' }, 'Effluent concentration'), 42.1875);
    check('cstr 2nd', val('en-reactor', 'si', { o: '2' }, 'Effluent concentration'), 9.5125);
    check('pfr 2nd', val('en-reactor', 'si', { r: 'pfr', o: '2' }, 'Effluent concentration'), 0.990099);
    check('cstr 0', val('en-reactor', 'si', { o: '0' }, 'Effluent concentration'), 99);
    check('cstr V', val('en-reactor', 'si', { s: 'V' }, 'Required total volume'), 9000);
    check('pfr V', val('en-reactor', 'si', { s: 'V', r: 'pfr' }, 'Required total volume'), 2302.585);
    check('half-life', val('en-reactor', 'si', {}, 'half-life'), 1.3863);
  });
  T('settle', function () {
    check('stokes', val('en-settle', 'si', {}, 'Stokes'), 2.24609e-3);
    check('Re', val('en-settle', 'si', {}, 'Reynolds'), 0.1119);
    check('overflow', val('en-settle', 'si', {}, 'Overflow rate'), 33.333);
    check('detention', val('en-settle', 'si', {}, 'Detention time'), 2.52);
    check('weir', val('en-settle', 'si', {}, 'Weir loading'), 250);
    check('overflow us', val('en-settle', 'us', {}, 'Overflow rate'), 833.33);
    check('detention us', val('en-settle', 'us', {}, 'Detention time'), 2.5853);
    check('weir us', val('en-settle', 'us', {}, 'Weir loading'), 19230.8);
    check('circ overflow', val('en-settle', 'si', { s: 'circ' }, 'Overflow rate'), 31.831);
  });
  T('as', function () {
    check('HRT', val('en-as', 'si', {}, 'Hydraulic retention'), 7.2);
    check('SRT', val('en-as', 'si', {}, 'Solids retention'), 5.565);
    check('F/M', val('en-as', 'si', {}, 'F/M'), 0.26667);
    check('vol loading', val('en-as', 'si', {}, 'Volumetric'), 0.66667);
    check('SVI', val('en-as', 'si', {}, 'Sludge volume index'), 100);
    check('return ratio', val('en-as', 'si', {}, 'Return ratio'), 0.45455);
  });
  T('disinfect', function () {
    check('CT', val('en-disinfect', 'si', {}, 'CT provided'), 30);
    check('ratio', val('en-disinfect', 'si', {}, 'Inactivation ratio'), 1.5);
    check('log', val('en-disinfect', 'si', {}, 'Log inactivation after'), 2.6058);
    check('time 3 log', val('en-disinfect', 'si', {}, 'Contact time for the target'), 34.539);
  });
  T('chem', function () {
    check('TH', val('en-chem', 'si', {}, 'Total hardness'), 299.85);
    check('alk', val('en-chem', 'si', {}, 'Alkalinity'), 150.09);
    check('NCH', val('en-chem', 'si', {}, 'Noncarbonate'), 149.76);
    check('H+', val('en-chem', 'si', {}, '[H⁺]'), 3.1623e-8);
  });
  T('pop', function () {
    check('arith', val('en-pop', 'si', {}, 'Arithmetic projection'), 44000);
    check('geo', val('en-pop', 'si', {}, 'Geometric projection'), 54880);
    check('logistic', val('en-pop', 'si', {}, 'Logistic projection'), 46737);
    check('demand si', val('en-pop', 'si', {}, 'Average day demand'), 17600);
    check('demand us MGD', val('en-pop', 'us', {}, 'Average day demand'), 4.4);
    check('peak us', val('en-pop', 'us', {}, 'Peak demand'), 7.92);
  });
  T('ppm', function () {
    check('ppm->mg', val('en-ppm', 'si', {}, 'Concentration'), 10.304);
    check('mg->ppm', val('en-ppm', 'si', { dir: 'm', x: 10.304 }, 'Concentration'), 9.0);
    check('Vm', val('en-ppm', 'si', {}, 'Molar volume'), 24.465);
  });
  T('plume', function () {
    check('plume user', val('en-plume', 'si', {}, 'Ground-level'), 1138.5);
    check('plume receptor', val('en-plume', 'si', {}, 'at the receptor'), 1138.5);
    check('briggs sy', val('en-plume', 'si', { src: 'briggs' }, 'σy'), 76.277);
    check('briggs sz', val('en-plume', 'si', { src: 'briggs' }, 'σz'), 37.947);
    check('briggs C', val('en-plume', 'si', { src: 'briggs' }, 'Ground-level'), 1154.1, 1);
  });
  T('noise', function () {
    check('sum', val('en-noise', 'si', {}, 'Combined level'), 92.894, 0.05);
    check('point', val('en-noise', 'si', {}, 'Level at'), 77.959, 0.05);
    check('line', val('en-noise', 'si', { s: 'ln' }, 'Level at'), 83.979, 0.05);
    check('two equal', val('en-noise', 'si', { lv: '70 70' }, 'Combined level'), 73.0103, 0.05);
  });
  T('landfill', function () {
    check('life si', val('en-landfill', 'si', {}, 'Service life'), 39.45);
    check('vol si', val('en-landfill', 'si', {}, 'Landfill volume used'), 76042);
    check('tons us', val('en-landfill', 'us', {}, 'Waste landfilled'), 40150);
    check('vol us', val('en-landfill', 'us', {}, 'Landfill volume used'), 100375);
    check('life us', val('en-landfill', 'us', {}, 'Service life'), 40.18);
  });
  T('gas', function () {
    check('V', val('en-gas', 'si', {}, 'Volume V'), 0.024465);
    check('n', val('en-gas', 'si', { s: 'n' }, 'Amount n'), 1.0);
    check('P', val('en-gas', 'si', { s: 'P' }, 'Pressure P'), 101.325);
    check('T', val('en-gas', 'si', { s: 'T' }, 'Temperature T'), 25, 1);
    check('density', val('en-gas', 'si', {}, 'Gas density'), 1.1841);
  });
  T('thod', function () {
    check('glucose g/g', val('en-thod', 'si', {}, 'Carbonaceous ThOD'), 1.0657);
    check('glucose total', val('en-thod', 'si', {}, 'Total ThOD'), 106.57);
    check('glycine total', val('en-thod', 'si', { a: 2, b: 5, c: 2, d: 1 }, 'Total ThOD'), 149.19);
  });

  // ---- Construction and economics ----
  T('cpm', function () {
    check('cpm duration', val('cm-cpm', 'si', {}, 'Project duration'), 15);
    check('cpm critical', txt('cm-cpm', 'si', {}, 'Critical activities'), 'A, B, D, F');
    check('cpm float', txt('cm-cpm', 'si', {}, 'Activities with float (total float)'), 'C (1), E (1)');
    check('cpm loop', run('cm-cpm', 'si', { acts: 'A 1 B\nB 1 A' })._warn, 'loop');
  });
  T('pert', function () {
    check('pert te', val('cm-pert', 'si', {}, 'Expected path duration'), 16);
    check('pert var', val('cm-pert', 'si', {}, 'Path variance'), 3.6667);
    check('pert prob', val('cm-pert', 'si', {}, 'Probability'), 85.19, 0.3);
  });
  T('earth', function () {
    check('loose', val('cm-earth', 'si', {}, 'Loose volume'), 1250);
    check('compacted', val('cm-earth', 'si', {}, 'Compacted volume'), 900);
    check('LF', val('cm-earth', 'si', {}, 'Load factor'), 0.8);
    check('loads', val('cm-earth', 'si', {}, 'Truck loads'), 104.17);
    check('fleet', val('cm-earth', 'si', {}, 'Fleet production'), 96);
    check('hours', val('cm-earth', 'si', {}, 'Time to haul'), 10.417);
    check('from loose', val('cm-earth', 'si', { kn: 'l' }, 'Bank volume'), 800);
    check('us fleet', val('cm-earth', 'us', {}, 'Fleet production'), 128);
    check('us hours', val('cm-earth', 'us', {}, 'Time to haul'), 10.156);
  });
  T('concrete', function () {
    check('slab net', val('cm-concrete', 'si', {}, 'Net concrete volume'), 3.6);
    check('slab order', val('cm-concrete', 'si', {}, 'Volume to order'), 3.78);
    check('cement kg', val('cm-concrete', 'si', {}, 'Cement'), 1266.3);
    check('bags', val('cm-concrete', 'si', {}, 'bags'), 25.326);
    check('rebar kg', val('cm-concrete', 'si', {}, 'Rebar weight'), 99.41);
    check('wall', val('cm-concrete', 'si', { el: 'wall' }, 'Net concrete volume'), 2.7);
    check('column', val('cm-concrete', 'si', { el: 'col' }, 'Net concrete volume'), 0.47713);
    check('us order yd3', val('cm-concrete', 'us', {}, 'Volume to order'), 4.6667);
    check('us cement lb', val('cm-concrete', 'us', {}, 'Cement'), 2632);
    check('us sacks', val('cm-concrete', 'us', {}, 'sacks'), 28.0);
    check('us rebar lb', val('cm-concrete', 'us', {}, 'Rebar weight'), 200.4);
  });
  T('cash', function () {
    check('NPV', val('cm-cash', 'si', {}, 'Net present value'), 1372.36);
    check('IRR', val('cm-cash', 'si', {}, 'Internal rate'), 15.24);
    check('EUAW', val('cm-cash', 'si', {}, 'Equivalent uniform'), 362.03);
    check('payback', val('cm-cash', 'si', {}, 'Simple payback'), 3.3333);
    check('disc payback', val('cm-cash', 'si', {}, 'Discounted payback'), 4.263);
  });
  T('loan', function () {
    check('payment', val('cm-loan', 'si', {}, 'Payment per period'), 1498.88);
    check('interest', val('cm-loan', 'si', {}, 'Total interest'), 289595);
    check('balance 60', val('cm-loan', 'si', {}, 'Balance after'), 232636);
    check('effective', val('cm-loan', 'si', {}, 'Effective annual rate'), 6.1678);
    check('continuous', val('cm-loan', 'si', {}, 'continuous'), 6.1837);
  });
  T('depr', function () {
    check('SL d', val('cm-depr', 'si', {}, 'Depreciation in year'), 18000);
    check('SL bv', val('cm-depr', 'si', {}, 'Book value'), 64000);
    check('SOYD d', val('cm-depr', 'si', { m: 'soyd' }, 'Depreciation in year'), 24000);
    check('SOYD bv', val('cm-depr', 'si', { m: 'soyd' }, 'Book value'), 46000);
    check('DDB d', val('cm-depr', 'si', { m: 'db' }, 'Depreciation in year'), 24000);
    check('DDB bv', val('cm-depr', 'si', { m: 'db' }, 'Book value'), 36000);
    check('DDB yr5 limited by salvage', val('cm-depr', 'si', { m: 'db', j: 5 }, 'Depreciation in year'), 2960);
    check('MACRS d', val('cm-depr', 'si', { m: 'macrs' }, 'Depreciation in year'), 32000);
    check('MACRS bv', val('cm-depr', 'si', { m: 'macrs' }, 'Book value'), 48000);
    check('MACRS 7 yr3', val('cm-depr', 'si', { m: 'macrs', n: 7, j: 3 }, 'Depreciation in year'), 17490);
  });
  T('bc', function () {
    check('A NPW', val('cm-bc', 'si', {}, 'A: net present worth'), 72383.9);
    check('A B/C', val('cm-bc', 'si', {}, 'A: benefit-cost'), 1.5615);
    check('B NPW', val('cm-bc', 'si', {}, 'B: net present worth'), 87406.6);
    check('B B/C', val('cm-bc', 'si', {}, 'B: benefit-cost'), 1.4829);
    check('A AW', val('cm-bc', 'si', {}, 'A: net annual worth'), 10787.3);
    check('incremental', val('cm-bc', 'si', {}, 'Incremental'), 1.2885);
    check('preferred', txt('cm-bc', 'si', {}, 'Preferred alternative'), 'B');
  });
  T('capcost', function () {
    check('cap cost', val('cm-capcost', 'si', {}, 'Capitalized cost'), 959780);
    check('real rate 6% market, 3% inflation', val('cm-capcost', 'si', {}, 'Real'), 2.9126); // 1.06/1.03 - 1
    check('real rate 8% market, 3% inflation', val('cm-capcost', 'si', { i: 8 }, 'Real'), 4.8544); // 1.08/1.03 - 1
    check('market rate', val('cm-capcost', 'si', {}, 'Market rate if'), 9.18);
  });
  T('breakeven', function () {
    check('BE volume', val('cm-breakeven', 'si', {}, 'Break-even volume'), 2000);
    check('BE revenue', val('cm-breakeven', 'si', {}, 'Break-even revenue'), 110000);
    check('profit', val('cm-breakeven', 'si', {}, 'Profit'), 25000);
  });
  T('learn', function () {
    check('unit 8', val('cm-learn', 'si', {}, 'Time for unit'), 51.2);
    check('total 8', val('cm-learn', 'si', {}, 'Total time'), 534.59);
  });

  // ---- General ----
  T('stats', function () {
    check('slope', val('gn-stats', 'si', {}, 'Slope'), 1.99);
    check('intercept', val('gn-stats', 'si', {}, 'Intercept'), 0.05, 1);
    check('r2', val('gn-stats', 'si', {}, 'determination'), 0.99731);
    check('y sd', val('gn-stats', 'si', {}, 'y sample standard deviation'), 3.1507);
    check('predict', val('gn-stats', 'si', {}, 'Predicted y'), 11.99);
    const one = { data: '2, 4, 4, 4, 5, 5, 7, 9' };
    check('mean', val('gn-stats', 'si', one, 'Mean'), 5);
    check('median', val('gn-stats', 'si', one, 'Median'), 4.5);
    check('pop sd', val('gn-stats', 'si', one, 'Population standard deviation'), 2);
    check('sample sd', val('gn-stats', 'si', one, 'Sample standard deviation'), 2.1381);
  });
  T('prob', function () {
    check('normal cdf', val('gn-prob', 'si', {}, 'P(X ≤ x)'), 0.90879, 0.05);
    check('normal inverse', val('gn-prob', 'si', {}, 'x for the cumulative'), 124.673, 0.05);
    check('binomial pmf', val('gn-prob', 'si', { dist: 'bin' }, 'P(X = k)'), 0.266828);
    check('binomial cdf', val('gn-prob', 'si', { dist: 'bin' }, 'P(X ≤ k)'), 0.649611);
    check('poisson pmf', val('gn-prob', 'si', { dist: 'pois' }, 'P(X = k)'), 0.195367);
    check('poisson cdf', val('gn-prob', 'si', { dist: 'pois' }, 'P(X ≤ k)'), 0.433470);
    check('exponential', val('gn-prob', 'si', { dist: 'exp' }, 'P(X ≤ x)'), 0.864665);
  });
  T('poly', function () {
    check('cubic r1', val('gn-poly', 'si', {}, 'Root 1'), 1);
    check('cubic r2', val('gn-poly', 'si', {}, 'Root 2'), 2);
    check('cubic r3', val('gn-poly', 'si', {}, 'Root 3'), 3);
    check('repeated r1', val('gn-poly', 'si', { b: 0, c: -3, d: 2 }, 'Root 1'), -2);
    check('repeated r3', val('gn-poly', 'si', { b: 0, c: -3, d: 2 }, 'Root 3'), 1);
    check('one real', val('gn-poly', 'si', { b: 0, c: 0, d: -1 }, 'Root 1'), 1);
    check('quad r2', val('gn-poly', 'si', { a: 0, b: 1, c: -3, d: 2 }, 'Root 2'), 2);
    check('quad complex', txt('gn-poly', 'si', { a: 0, b: 1, c: 2, d: 5 }, 'Root 1'), '-1 + 2i');
  });
  T('linsys', function () {
    check('x1', val('gn-linsys', 'si', {}, 'x1'), 2);
    check('x2', val('gn-linsys', 'si', {}, 'x2'), 3);
    check('x3', val('gn-linsys', 'si', {}, 'x3'), -1);
    check('det', val('gn-linsys', 'si', {}, 'Determinant'), -1);
    check('det 2x2', val('gn-linsys', 'si', { m: '2 1\n1 3' }, 'Determinant'), 5);
    check('singular', run('gn-linsys', 'si', { m: '1 2\n2 4' })._warn, 'singular');
  });
  T('triangle', function () {
    check('sss A', val('gn-triangle', 'si', {}, 'Angle A'), 48.190);
    check('sss area', val('gn-triangle', 'si', {}, 'Area'), 26.833);
    check('sas c', val('gn-triangle', 'si', { m: 'sas' }, 'Side c'), 7.5498);
    check('asa a', val('gn-triangle', 'si', { m: 'asa' }, 'Side a'), 5.8743);
    check('asa b', val('gn-triangle', 'si', { m: 'asa' }, 'Side b'), 7.9145);
    check('ssa B1', val('gn-triangle', 'si', { m: 'ssa' }, 'Angle B (solution 1)'), 47.276);
    check('ssa B2', val('gn-triangle', 'si', { m: 'ssa' }, 'Angle B (solution 2)'), 132.724);
    check('ssa c1', val('gn-triangle', 'si', { m: 'ssa' }, 'Side c (solution 1)'), 10.878);
  });
  T('shapes', function () {
    check('circle', val('gn-shapes', 'si', {}, 'Area'), 12.566);
    check('sector', val('gn-shapes', 'si', { s: 'sector' }, 'Area'), 2.0944);
    check('segment', val('gn-shapes', 'si', { s: 'segment' }, 'Area'), 10.1096);
    check('ellipse', val('gn-shapes', 'si', { s: 'ellipse' }, 'Area'), 37.699);
    check('trapezoid', val('gn-shapes', 'si', { s: 'trap' }, 'Area'), 10.5);
    check('sphere', val('gn-shapes', 'si', { s: 'sphere' }, 'Volume'), 33.510);
    check('cylinder', val('gn-shapes', 'si', { s: 'cyl' }, 'Volume'), 37.699);
    check('cone', val('gn-shapes', 'si', { s: 'cone' }, 'Volume'), 12.566);
    check('frustum', val('gn-shapes', 'si', { s: 'frustum' }, 'Volume'), 21.991);
    check('pyramid', val('gn-shapes', 'si', { s: 'pyr' }, 'Volume'), 12);
    check('box', val('gn-shapes', 'si', { s: 'prism' }, 'Volume'), 36);
  });
  T('dyn', function () {
    check('kin v', val('gn-dyn', 'si', {}, 'Final speed'), 28);
    check('kin s', val('gn-dyn', 'si', {}, 'Displacement'), 96);
    check('proj t', val('gn-dyn', 'si', { m: 'proj' }, 'Time of flight'), 3.01495);
    check('proj range', val('gn-dyn', 'si', { m: 'proj' }, 'Horizontal range'), 49.394);
    check('proj hmax', val('gn-dyn', 'si', { m: 'proj' }, 'Maximum height'), 16.707);
    check('work v2', val('gn-dyn', 'si', { m: 'work' }, 'Final speed'), 22.820);
    check('work v2 us', val('gn-dyn', 'us', { m: 'work' }, 'Final speed'), 69.445);
    check('work PE us', val('gn-dyn', 'us', { m: 'work' }, 'Gain in potential'), 120);
    check('impulse v2', val('gn-dyn', 'si', { m: 'imp' }, 'Final speed'), 60);
    check('spring f', val('gn-dyn', 'si', { m: 'spr' }, 'Natural frequency'), 2.2508);
    check('spring T', val('gn-dyn', 'si', { m: 'spr' }, 'Period'), 0.44429);
    check('spring defl us in', val('gn-dyn', 'us', { m: 'spr' }, 'Static deflection'), 1.6667);
  });
  T('integrate', function () {
    check('trapezoid', val('gn-integrate', 'si', {}, 'Trapezoidal rule'), 22);
    check('simpson', val('gn-integrate', 'si', {}, "Simpson's 1/3"), 21.3333);
    check('average', val('gn-integrate', 'si', {}, 'Average value'), 5.5);
  });
})();
