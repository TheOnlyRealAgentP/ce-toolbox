// Hand-calculated checks for js/tools-transport2.js. Expected values were worked by hand.
(function () {
  function nth(id, sys, over, part, n) { // nth numeric output whose label contains part
    return run(id, sys, over)._list.filter(function (p) { return p[0].indexOf(part) >= 0; })[n][1];
  }
  // Traffic stream: uf = 60 mph, kj = 120 veh/mi, q = 1500
  check('stream cap us', val('tr-stream', 'us', {}, 'Capacity'), 1800);
  check('stream k us', val('tr-stream', 'us', {}, 'Uncongested density'), 35.505);
  check('stream u us', val('tr-stream', 'us', {}, 'Uncongested speed'), 42.247);
  check('stream headway', val('tr-stream', 'us', {}, 'headway'), 2.4);
  check('stream cap si', val('tr-stream', 'si', {}, 'Capacity'), 1875);
  // PHF: counts 250 300 325 275
  check('phf', val('tr-phf', 'us', {}, 'Peak hour factor'), 0.88462);
  check('ddhv', val('tr-phf', 'us', {}, 'DDHV = AADT'), 1200);
  check('future aadt', val('tr-phf', 'us', {}, 'Future AADT'), 29718.9, 0.05);
  // Queuing: lambda 1200, mu 1800, mu_r 600, 20 min
  check('dd1 qmax', val('tr-queue', 'us', {}, 'Maximum queue'), 200);
  check('dd1 delay', val('tr-queue', 'us', {}, 'Total delay'), 4000);
  check('dd1 avg', val('tr-queue', 'us', {}, 'Average delay'), 5);
  check('dd1 longest', val('tr-queue', 'us', {}, 'Longest delay'), 10);
  check('mm1 Lq', val('tr-queue', 'us', { m: 'mm1' }, 'waiting in the queue'), 1.3333);
  check('mm1 Wq', val('tr-queue', 'us', { m: 'mm1' }, 'Average wait'), 4);
  check('md1 Lq', val('tr-queue', 'us', { m: 'md1' }, 'waiting in the queue'), 0.66667);
  check('md1 Wq', val('tr-queue', 'us', { m: 'md1' }, 'Average wait'), 2);
  check('md1 W', val('tr-queue', 'us', { m: 'md1' }, 'time in the system'), 4);
  // Change intervals: 45 mph = 66 ft/s, a = 10, W = 60, L = 20
  check('yellow us', val('tr-change', 'us', {}, 'Yellow'), 4.3);
  check('allred us', val('tr-change', 'us', {}, 'All-red'), 1.2121);
  check('yellow si', val('tr-change', 'si', {}, 'Yellow'), 4.1876);
  // Webster: y = 0.30, 0.25, L = 8
  check('webster Co', val('tr-webster', 'us', {}, 'optimum cycle'), 37.778);
  check('webster Cmin', val('tr-webster', 'us', {}, 'Minimum cycle'), 17.778);
  check('webster g1', val('tr-webster', 'us', {}, 'Effective green, phase 1'), 16.242);
  check('webster g2', val('tr-webster', 'us', {}, 'Effective green, phase 2'), 13.535);
  // Lane group: v 600, s 1800, g 30, C 60
  check('lg cap', val('tr-lanegroup', 'us', {}, 'Capacity'), 900);
  check('lg d1', val('tr-lanegroup', 'us', {}, 'Uniform delay'), 11.25);
  check('lg queue', val('tr-lanegroup', 'us', {}, 'Queue at the start'), 5);
  // Vertical curve length: A = 5, S = 570 ft
  check('crest L us', val('tr-vclength', 'us', {}, 'Minimum curve length'), 752.67, 0.2);
  check('crest K us', val('tr-vclength', 'us', {}, 'K = L'), 150.5, 0.2);
  check('sag L us', val('tr-vclength', 'us', { ty: 'sag' }, 'Minimum curve length'), 679.74, 0.2);
  check('crest L si', val('tr-vclength', 'si', {}, 'Minimum curve length'), 260.07, 0.2);
  check('crest S>L us', val('tr-vclength', 'us', { A: 2 }, 'Minimum curve length'), 60.85, 0.5);
  // HSO
  check('hso us', val('tr-hso', 'us', {}, 'HSO'), 40.34, 0.2);
  check('hso si', val('tr-hso', 'si', {}, 'HSO'), 14.148, 0.2);
  // Superelevation: 60 mph, R 1200, f 0.12
  check('super e', val('tr-super', 'us', {}, 'Required superelevation'), 8.041, 0.2);
  check('runoff', val('tr-runoff', 'us', {}, 'runoff length'), 160);
  check('runout', val('tr-runoff', 'us', {}, 'runout length'), 53.333);
  // Spiral: 60 mph, R 1000 ft, C 2 ft/s3, delta 40
  check('spiral Lmin', val('tr-spiral', 'us', {}, 'Minimum spiral length'), 340.74, 0.1);
  check('spiral theta', val('tr-spiral', 'us', {}, 'Spiral angle'), 9.7614, 0.1);
  check('spiral p', val('tr-spiral', 'us', {}, 'Shift p'), 4.833, 0.5);
  check('spiral Ts', val('tr-spiral', 'us', {}, 'Tangent length'), 535.93, 0.1);
  // Flexible pavement: W18 that gives SN = 4 for R 95, So 0.45, dPSI 1.9, MR 7500 psi
  check('flex ZR', val('tr-flex', 'us', {}, 'Standard normal'), -1.645, 0.1);
  check('flex SN', val('tr-flex', 'us', { W: 1951100 }, 'Required structural number'), 4.0, 0.3);
  check('flex SN provided', val('tr-flex', 'us', {}, 'SN provided'), 3.76);
  // ESAL
  check('esal G', val('tr-esal', 'us', {}, 'Growth factor'), 26.870, 0.05);
  check('esal', val('tr-esal', 'us', {}, 'Design ESALs'), 7061500, 0.1);
  // Gravity model
  check('gravity 11', val('tr-gravity', 'us', {}, 'from zone 1 to zone 1'), 352.94, 0.05);
  check('gravity 22', val('tr-gravity', 'us', {}, 'from zone 2 to zone 2'), 260.87, 0.05);
  // Logit
  check('logit 1', val('tr-logit', 'us', {}, 'Share of alternative 1'), 53.963, 0.05);
  check('logit 3', val('tr-logit', 'us', {}, 'Share of alternative 3'), 13.307, 0.05);
  check('tripgen', val('tr-tripgen', 'us', {}, 'Total trips'), 4700);
  // Braking: 60 mph, f 0.30
  check('brake d', val('tr-brake', 'us', {}, 'Braking distance'), 400.83, 0.1);
  check('brake t', val('tr-brake', 'us', {}, 'Braking time'), 9.110, 0.1);
  // Resistance: 60 mph, 2500 lb, Cd 0.35, 21.5 ft2, 2% grade
  check('resist Ra', val('tr-resist', 'us', {}, 'Aerodynamic'), 69.29, 0.5);
  check('resist total', val('tr-resist', 'us', {}, 'Total resistance'), 159.25, 0.5);
  check('resist hp', val('tr-resist', 'us', {}, 'Power'), 25.48, 0.5);
  // Freeway LOS
  check('los fhv', val('tr-los', 'us', {}, 'Heavy vehicle factor'), 0.95238);
  check('los vp', val('tr-los', 'us', {}, 'Flow rate'), 1521.7, 0.1);
  check('los D', val('tr-los', 'us', {}, 'Density'), 23.41, 0.1);
  check('los', val('tr-los', 'us', {}, 'Level of service'), 'C');
  check('los A', val('tr-los', 'us', { V: 1000 }, 'Level of service'), 'A');
  check('los F', val('tr-los', 'us', { V: 8000 }, 'Level of service'), 'F');
  // Angles
  check('dms dec', val('sv-angle', 'us', {}, 'DMS as decimal degrees'), '123.46');
  check('az to brg', val('sv-angle', 'us', {}, 'DMS angle as a bearing'), 'S 56°32\'24.0" E');
  check('dec to dms', val('sv-angle', 'us', {}, 'Decimal degrees as DMS'), '215°30\'00.0"');
  check('brg to az', val('sv-angle', 'us', {}, 'Bearing as an azimuth'), 215.5);
  check('brg NW', val('sv-angle', 'us', { q: 'NW', b: 10 }, 'Bearing as an azimuth'), 350);
  // COGO: 3-4-5 triangle scaled by 100
  check('inv dist', val('sv-cogo', 'us', {}, 'Distance'), 500);
  check('inv az', val('sv-cogo', 'si', {}, 'Azimuth'), 53.1301, 0.01);
  check('fwd N', val('sv-cogo', 'us', { mode: 'fwd' }, 'Point 2 northing'), 1353.553, 0.01);
  check('fwd E', val('sv-cogo', 'us', { mode: 'fwd' }, 'Point 2 easting'), 1353.553, 0.01);
  // Traverse: sum lat -0.03, sum dep -0.02, perimeter 399.99
  check('trav mis', val('sv-traverse', 'us', {}, 'Linear misclosure'), '0.0361');
  check('trav prec', val('sv-traverse', 'us', {}, 'Precision denominator'), 11093.6, 0.1);
  check('trav area us', val('sv-traverse', 'us', {}, 'Area'), 9999.50, 0.01);
  check('trav area si', val('sv-traverse', 'si', {}, 'Area'), 9999.50, 0.01);
  check('trav dms row', val('sv-traverse', 'us', { legs: '90 0 0 100\n180 0 0 100\n270 0 0 100\n0 0 0 100' }, 'Area'), 10000, 0.001);
  // Area by coordinates: 100 x 50 rectangle
  check('area', val('sv-area', 'us', {}, 'Area'), 5000);
  check('area acres', nth('sv-area', 'us', {}, 'Area', 1), 0.114784, 0.01);
  check('area ha', nth('sv-area', 'si', {}, 'Area', 1), 0.5);
  check('area perim', val('sv-area', 'us', {}, 'Perimeter'), 300);
  // Leveling
  check('level end', val('sv-level', 'us', {}, 'Computed elevation'), 99.995, 0.0001);
  check('level mis', val('sv-level', 'us', {}, 'Misclosure'), -0.005, 0.1);
  // Earthwork
  check('ew cut us', val('sv-earthwork', 'us', {}, 'Total cut'), 962.96, 0.01);
  check('ew fill us', val('sv-earthwork', 'us', {}, 'Total fill (compacted)'), 592.59, 0.01);
  check('ew mass us', val('sv-earthwork', 'us', {}, 'Final mass'), 311.11, 0.01);
  check('ew cut si', val('sv-earthwork', 'si', {}, 'Total cut'), 26000);
  check('ew mass si', val('sv-earthwork', 'si', {}, 'Final mass'), 8400);
  check('prism us', val('sv-prismoidal', 'us', {}, 'Prismoidal volume'), 475.31, 0.01);
  check('prism end us', val('sv-prismoidal', 'us', {}, 'Average end area'), 462.96, 0.01);
  // Curvature and refraction
  check('c+r us', val('sv-curvref', 'us', {}, 'Combined correction (c'), 0.1854, 0.5);
  check('c+r si', val('sv-curvref', 'si', {}, 'Combined correction (c'), 0.0675);
  // Slope reduction: 300 ft at 5 degrees
  check('slope H', val('sv-slope', 'us', {}, 'Horizontal distance'), 298.858, 0.01);
  check('slope V', val('sv-slope', 'us', {}, 'Elevation difference'), 26.147, 0.01);
  check('slope grade', val('sv-slope', 'us', {}, 'Grade'), 8.7489, 0.01);
  check('slope zenith', val('sv-slope', 'us', { ty: 'z', a: 85 }, 'Horizontal distance'), 298.858, 0.01);
  // Tape: 100 ft, +20 F, +10 lb, A 0.005 in2, w 0.015 lb/ft, P 20 lb (corrections shown in inches)
  check('tape Ct', val('sv-tape', 'us', {}, 'Temperature correction'), 0.0129 * 12, 0.5);
  check('tape Cp', val('sv-tape', 'us', {}, 'Tension correction'), 0.0068966 * 12, 0.1);
  check('tape Cs', val('sv-tape', 'us', {}, 'Sag correction'), -0.0234375 * 12, 0.1);
  check('tape no sag', val('sv-tape', 'us', { sup: 'full' }, 'Sag correction'), 0);
  // Stadia: K 100, s 4.10, 5 degrees
  check('stadia H', val('sv-stadia', 'us', {}, 'Horizontal distance'), 406.886, 0.01);
  check('stadia V', val('sv-stadia', 'us', {}, 'Vertical distance'), 35.598, 0.01);
  check('stadia el', val('sv-stadia', 'us', {}, 'Elevation of the point'), 335.598, 0.01);
  // Curve layout: R 1000, delta 20, PC 46+36.03
  check('layout L', val('sv-layout', 'us', {}, 'Curve length'), 349.066, 0.01);
  check('layout PT', val('sv-layout', 'us', {}, 'PT station'), '49+85.10');
  check('layout arc', val('sv-layout', 'us', {}, 'Arc from the PC'), 63.97, 0.01);
  check('layout defl', val('sv-layout', 'us', {}, 'Deflection angle to the first'), 1.83261, 0.01);
  check('layout chord', val('sv-layout', 'us', {}, 'Chord from the PC'), 63.959, 0.01);
  check('layout arc si', val('sv-layout', 'si', {}, 'Arc from the PC'), 3.97, 0.05);
})();
