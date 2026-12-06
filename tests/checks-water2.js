// Hand-calculation checks for js/tools-water2.js.
// Expected values were worked out separately from the tool code (closed-form results,
// or an independent script using different numerical methods).
(function () {
  function c(name, fn, expected, tol) {
    try { check(name, fn(), expected, tol); } catch (e) { check(name + ' (threw: ' + e.message + ')', NaN, expected, tol); }
  }
  // Energy equation
  c('energy p2', function () { return val('wr-energy', 'si', {}, 'Pressure p₂'); }, 305.41);
  c('energy hp', function () { return val('wr-energy', 'si', { solve: 'hp' }, 'Pump head'); }, 14.3517);
  c('energy hL us', function () { return val('wr-energy', 'us', { solve: 'hl' }, 'Head loss'); }, 32.468);
  // Manometer
  c('manometer head', function () { return val('wr-manometer', 'si', {}, 'Head of water'); }, 5.09684);
  c('manometer utube', function () { return val('wr-manometer', 'si', { mode: 'utube' }, 'Gauge pressure'); }, 38.0628);
  c('manometer utube us', function () { return val('wr-manometer', 'us', { mode: 'utube' }, 'Gauge pressure'); }, 5.6044);
  c('manometer diff', function () { return val('wr-manometer', 'si', { mode: 'diff' }, 'Pressure difference'); }, 37.0818);
  // Buoyancy
  c('buoyant force', function () { return val('wr-buoyancy', 'si', {}, 'Buoyant force'); }, 196.2);
  c('apparent weight us', function () { return val('wr-buoyancy', 'us', {}, 'Apparent'); }, 62.56);
  c('barge draft', function () { return val('wr-buoyancy', 'si', { mode: 'barge' }, 'Draft'); }, 1.27421);
  c('barge GM', function () { return val('wr-buoyancy', 'si', { mode: 'barge' }, 'Metacentric height'); }, 1.49150);
  // Bend
  c('bend Fx', function () { return val('wr-bend', 'si', {}, 'x (along'); }, 11168.76);
  c('bend Fy', function () { return val('wr-bend', 'si', {}, 'fitting, y'); }, -5474.76);
  c('nozzle Fx', function () { return val('wr-bend', 'si', { out: 'atm', ang: 0 }, 'x (along'); }, 9895.52);
  // Pipes
  c('parallel hf', function () { return val('wr-pipes', 'si', {}, 'Head loss (the same'); }, 5.56166);
  c('parallel Q1', function () { return val('wr-pipes', 'si', {}, 'Flow in pipe 1'); }, 0.0599157);
  c('series hf', function () { return val('wr-pipes', 'si', { mode: 'ser' }, 'Total head loss'); }, 50.2784);
  c('parallel HW hf', function () { return val('wr-pipes', 'si', { meth: 'hw' }, 'Head loss (the same'); }, 5.61900);
  // Hardy Cross
  c('hardy cross simple', function () { return val('wr-hardycross', 'si', { pipes: '1, 0.5\n4, 0.5', loops: '1, -2' }, 'Flow in pipe 1'); }, 2 / 3, 0.01);
  c('hardy cross Q1', function () { return val('wr-hardycross', 'si', {}, 'Flow in pipe 1'); }, 0.378715, 0.01);
  c('hardy cross Q3', function () { return val('wr-hardycross', 'si', {}, 'Flow in pipe 3'); }, 0.282307, 0.01);
  c('hardy cross Q5', function () { return val('wr-hardycross', 'us', {}, 'Flow in pipe 5'); }, 0.338978, 0.01);
  c('hardy cross LDf form', function () {
    return val('wr-hardycross', 'si', { pipes: '300, 200, 0.020, 0.075\n450, 250, 0.018, 0.075', loops: '1, -2' }, 'Flow in pipe 1');
  }, 0.0599157, 0.01);
  // Pumps
  c('pump Q', function () { return val('wr-pumpsys', 'si', {}, 'Operating flow'); }, 0.0960769);
  c('pump H', function () { return val('wr-pumpsys', 'si', {}, 'Operating head'); }, 21.5385);
  c('pump parallel', function () { return val('wr-pumpsys', 'si', { arr: 'p' }, 'Operating flow'); }, 0.130931);
  c('pump series', function () { return val('wr-pumpsys', 'si', { arr: 's' }, 'Operating flow'); }, 0.115470);
  c('pump us', function () { return val('wr-pumpsys', 'us', {}, 'Operating flow'); }, 2.18282);
  c('npsh', function () { return val('wr-npsh', 'si', {}, 'NPSH available'); }, 6.08767);
  c('affinity Q', function () { return val('wr-affinity', 'si', {}, 'Flow Q₂'); }, 0.0828571);
  c('affinity H', function () { return val('wr-affinity', 'si', {}, 'Head H₂'); }, 20.5959);
  c('affinity P', function () { return val('wr-affinity', 'si', {}, 'Power P₂'); }, 22.7536);
  c('affinity trim P', function () { return val('wr-affinity', 'si', { mode: 'trim', N2: 1750, D2: 270 }, 'Power P₂'); }, 29.16);
  c('specific speed si', function () { return val('wr-specspeed', 'si', {}, 'SI form'); }, 43.1715);
  c('specific speed us', function () { return val('wr-specspeed', 'us', {}, 'US form'); }, 2030.67);
  // Open channel
  c('yc rect', function () { return val('wr-critical', 'si', {}, 'Critical depth'); }, 1.04239);
  c('Ec rect', function () { return val('wr-critical', 'si', {}, 'Minimum specific energy'); }, 1.56358);
  c('alternate depth', function () { return val('wr-critical', 'si', {}, 'Alternate depth'); }, 0.753049);
  c('yc trap', function () { return val('wr-critical', 'si', { s: 'trap' }, 'Critical depth'); }, 0.891649);
  c('yc circ', function () { return val('wr-critical', 'si', { s: 'circ' }, 'Critical depth'); }, 1.53296);
  c('gvf one step', function () { return val('wr-gvf', 'si', { N: 1 }, 'Profile length'); }, 1180.24);
  c('gvf yn', function () { return val('wr-gvf', 'si', {}, 'Normal depth'); }, 1.20762);
  c('gvf type', function () { return val('wr-gvf', 'si', {}, 'Profile type'); }, 'M1');
  c('broad weir', function () { return val('wr-weir2', 'si', {}, 'Discharge Q'); }, 1.20554);
  c('cipolletti', function () { return val('wr-weir2', 'si', { t: 'cip' }, 'Discharge Q'); }, 1.31451);
  c('cipolletti us', function () { return val('wr-weir2', 'us', { t: 'cip' }, 'Discharge Q'); }, 37.1134);
  c('sluice gate', function () { return val('wr-weir2', 'si', { t: 'gate' }, 'Discharge Q'); }, 2.19449);
  c('culvert inlet', function () { return val('wr-culvert', 'si', {}, 'Inlet control flow'); }, 3.55645);
  c('culvert outlet', function () { return val('wr-culvert', 'si', { TW: 1.5 }, 'Outlet control flow'); }, 3.23196);
  c('best rect', function () { return val('wr-bestsection', 'si', {}, 'Flow depth'); }, 1.55812);
  c('best hex', function () { return val('wr-bestsection', 'si', { s: 'hex' }, 'Flow depth'); }, 1.64447);
  c('best rect us', function () { return val('wr-bestsection', 'us', {}, 'Flow depth'); }, 5.09470);
  c('shear', function () { return val('wr-shear', 'si', {}, 'shear stress'); }, 9.81);
  c('shear velocity', function () { return val('wr-shear', 'si', {}, 'Shear velocity'); }, 0.0990454);
  // Water hammer
  c('hammer a', function () { return val('wr-hammer', 'si', {}, 'Wave speed in this pipe'); }, 1286.13);
  c('hammer dH', function () { return val('wr-hammer', 'si', {}, 'Head rise'); }, 262.208);
  c('hammer dp', function () { return val('wr-hammer', 'si', {}, 'Pressure rise'); }, 2572.26);
  c('hammer tc', function () { return val('wr-hammer', 'si', {}, 'Critical closure'); }, 1.55505);
  // Hydrology
  c('idf', function () { return val('wr-idf', 'si', {}, 'intensity'); }, 78.4230);
  c('idf us', function () { return val('wr-idf', 'us', {}, 'intensity'); }, 3.13692);
  c('risk', function () { return val('wr-risk', 'si', {}, 'Risk of at least'); }, 39.4994);
  c('risk T', function () { return val('wr-risk', 'si', {}, 'Return period needed'); }, 475.061);
  c('gumbel', function () { return val('wr-floodfreq', 'si', {}, 'Gumbel estimate'); }, 2843.06);
  c('lognormal', function () { return val('wr-floodfreq', 'si', {}, 'Log-normal estimate'); }, 2774.60);
  c('lp3', function () { return val('wr-floodfreq', 'si', {}, 'Log-Pearson III estimate'); }, 2912.15);
  c('lp3 skew', function () { return val('wr-floodfreq', 'si', {}, 'Skew of log'); }, 0.225095);
  c('uh peak', function () { return val('wr-uh', 'si', {}, 'Peak direct runoff'); }, 650);
  c('uh time', function () { return val('wr-uh', 'si', {}, 'Time of the peak'); }, 3);
  c('scs uh', function () { return val('wr-scsuh', 'si', {}, 'Peak discharge'); }, 45.2174);
  c('scs uh us', function () { return val('wr-scsuh', 'us', {}, 'Peak discharge'); }, 1683.48);
  c('muskingum C0', function () { return val('wr-muskingum', 'si', {}, 'C₀'); }, 0.047619);
  c('muskingum peak', function () { return val('wr-muskingum', 'si', {}, 'Peak outflow'); }, 56.3623);
  c('level pool linear', function () { return val('wr-levelpool', 'si', { SO: '0, 0\n720000, 100' }, 'Peak outflow'); }, 51.232);
  c('horton f', function () { return val('wr-horton', 'si', {}, 'capacity at time'); }, 18.7968);
  c('horton F', function () { return val('wr-horton', 'si', {}, 'Cumulative'); }, 38.1016);
  c('green ampt F', function () { return val('wr-greenampt', 'si', {}, 'Cumulative infiltration'); }, 30.0106);
  c('green ampt f', function () { return val('wr-greenampt', 'si', {}, 'Infiltration rate'); }, 17.3382);
  c('detention S', function () { return val('wr-detention', 'si', {}, 'Required storage'); }, 1079.32);
  c('detention td', function () { return val('wr-detention', 'si', {}, 'Critical storm'); }, 61);
  c('detention us', function () { return val('wr-detention', 'us', {}, 'Required storage'); }, 38650.1);
  c('budget', function () { return val('wr-budget', 'si', {}, 'Change in storage'); }, 179200);
  c('budget level', function () { return val('wr-budget', 'si', {}, 'Change in water level'); }, 0.1792);
  // Groundwater
  c('darcy Q', function () { return val('wr-gwdarcy', 'si', {}, 'Flow Q'); }, 25);
  c('seepage velocity', function () { return val('wr-gwdarcy', 'si', {}, 'Seepage velocity'); }, 0.2);
  c('thiem confined', function () { return val('wr-well', 'si', {}, 'Pumping rate'); }, 2719.42);
  c('thiem unconfined', function () { return val('wr-well', 'si', { t: 'unconf' }, 'Pumping rate'); }, 4169.77);
  c('theis W', function () { return val('wr-theis', 'si', {}, 'Well function'); }, 7.71708);
  c('theis s', function () { return val('wr-theis', 'si', {}, 'Drawdown by Theis'); }, 2.12235);
  c('theis W(1)', function () { return val('wr-theis', 'si', { r: 50, S: 0.8, T: 500, t: 1 }, 'Well function'); }, 0.219384);
  c('cooper jacob', function () { return val('wr-theis', 'si', {}, 'Cooper-Jacob'); }, 2.12279);
})();
