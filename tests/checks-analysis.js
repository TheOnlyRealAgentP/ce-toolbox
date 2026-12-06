// Hand-calculation checks for js/tools-analysis.js. Expected values are worked by hand from textbook formulas.
(function () {
  var B = 'sa-multibeam', EI = { E: 200, I: 100 }; // EI = 20,000 kN·m²
  function mb(o) { var r = { sup: 'ss', L: 6, E: 200, I: 100 }; for (var k in o) r[k] = o[k]; return r; }

  // 1. Beam with multiple loads
  // Full uniform load 10 kN/m on 6 m: M = wL²/8 = 45, δ = 5wL⁴/(384EI) = 8.4375 mm
  check('multibeam udl R', val(B, 'si', mb({ loads: 'W, 10, 0, 6' }), 'Left reaction'), 30);
  check('multibeam udl M', val(B, 'si', mb({ loads: 'W, 10, 0, 6' }), 'Maximum sagging moment'), 45);
  check('multibeam udl defl', val(B, 'si', mb({ loads: 'W, 10, 0, 6' }), 'Maximum deflection'), 8.4375);
  check('multibeam udl Mloc', val(B, 'si', mb({ loads: 'W, 10, 0, 6' }), 'Location of maximum sagging'), 3);
  // Point load 50 at 2 m: R1 = 33.333, M = Pab/L = 66.667, δ = Pb(L²−b²)^1.5/(9√3·L·EI) = 9.677 mm
  check('multibeam pt R1', val(B, 'si', mb({ loads: 'P, 50, 2' }), 'Left reaction'), 33.3333);
  check('multibeam pt R2', val(B, 'si', mb({ loads: 'P, 50, 2' }), 'Right reaction'), 16.6667);
  check('multibeam pt M', val(B, 'si', mb({ loads: 'P, 50, 2' }), 'Maximum sagging moment'), 66.6667);
  check('multibeam pt defl', val(B, 'si', mb({ loads: 'P, 50, 2' }), 'Maximum deflection'), 9.677);
  check('multibeam pt V', val(B, 'si', mb({ loads: 'P, 50, 2' }), 'Maximum shear'), 33.3333);
  // Clockwise moment 12 at midspan: R1 = −2, M = ±6
  check('multibeam couple R1', val(B, 'si', mb({ loads: 'M, 12, 3' }), 'Left reaction'), -2);
  check('multibeam couple M+', val(B, 'si', mb({ loads: 'M, 12, 3' }), 'Maximum sagging moment'), 6);
  check('multibeam couple M-', val(B, 'si', mb({ loads: 'M, 12, 3' }), 'Maximum hogging moment'), 6);
  // Cantilever 3 m, 10 kN at tip: M = −30, δ = PL³/(3EI) = 4.5 mm
  check('multibeam cant M', val(B, 'si', mb({ sup: 'cant', L: 3, loads: 'P, 10, 3' }), 'Moment at fixed end'), -30);
  check('multibeam cant defl', val(B, 'si', mb({ sup: 'cant', L: 3, loads: 'P, 10, 3' }), 'Maximum deflection'), 4.5);
  // Cantilever 4 m, 6 kN/m on the outer 2 m: M = −36, δ = 164/EI = 8.2 mm (unit load integration)
  check('multibeam cant part M', val(B, 'si', mb({ sup: 'cant', L: 4, loads: 'W, 6, 2, 4' }), 'Moment at fixed end'), -36);
  check('multibeam cant part defl', val(B, 'si', mb({ sup: 'cant', L: 4, loads: 'W, 6, 2, 4' }), 'Maximum deflection'), 8.2);
  // US: 20 ft, 10 kip at midspan, E = 29,000 ksi, I = 500 in⁴: M = 50 kip·ft, δ = PL³/(48EI) = 0.19862 in
  check('multibeam us M', val(B, 'us', { sup: 'ss', L: 20, loads: 'P, 10, 10', E: 29000, I: 500 }, 'Maximum sagging moment'), 50);
  check('multibeam us defl', val(B, 'us', { sup: 'ss', L: 20, loads: 'P, 10, 10', E: 29000, I: 500 }, 'Maximum deflection'), 0.19862);

  // 2. Truss. Default Warren truss, 20 down at joint 2: by joints, F14 = −12.019, F45 = −13.333, F12 = 6.667
  check('truss F14', val('sa-truss', 'si', {}, 'Member 3 ('), -12.0185);
  check('truss F45', val('sa-truss', 'si', {}, 'Member 7 ('), -13.3333);
  check('truss F12', val('sa-truss', 'si', {}, 'Member 1 ('), 6.6667);
  check('truss F42', val('sa-truss', 'us', {}, 'Member 4 ('), 12.0185);
  check('truss R3y', val('sa-truss', 'si', {}, 'Reaction at joint 3, y'), 10);
  var tri = { joints: '0, 0\n4, 0\n2, 3', members: '1, 2\n1, 3\n2, 3', supports: '1, 1, 1\n2, 0, 1', loads: '3, 0, -10' };
  check('truss tri F13', val('sa-truss', 'si', tri, 'Member 2 ('), -6.0093);
  check('truss tri F12', val('sa-truss', 'si', tri, 'Member 1 ('), 3.3333);
  tri.loads = '3, 6, 0'; // horizontal 6 at apex: R2y = 6·3/4 = 4.5, R1x = −6
  check('truss tri R2y', val('sa-truss', 'si', tri, 'Reaction at joint 2, y'), 4.5);
  check('truss tri R1x', val('sa-truss', 'si', tri, 'Reaction at joint 1, x'), -6);
  check('truss unstable', run('sa-truss', 'si', { joints: '0, 0\n4, 0\n2, 3', members: '1, 2\n1, 3', supports: '1, 1, 1\n2, 0, 1', loads: '3, 0, -10' })._warn, 'unstable');
  check('truss mechanism', run('sa-truss', 'si', { joints: '0, 0\n4, 0\n4, 3\n0, 3', members: '1, 2\n2, 3\n3, 4\n4, 1', supports: '1, 1, 1\n2, 1, 1', loads: '3, 5, 0' })._warn, 'unstable');

  // 3. Composite section. T-section: web 40×200, flange 200×40: A = 16,000, ȳ = 160, Ix = 85.333e6, Iy = 27.733e6
  check('composite A', val('sa-composite', 'si', {}, 'Area'), 16000);
  check('composite ybar', val('sa-composite', 'si', {}, 'Centroid ȳ'), 160);
  check('composite Ix', val('sa-composite', 'si', {}, 'Ix about'), 85.3333);
  check('composite Iy', val('sa-composite', 'si', {}, 'Iy about'), 27.7333);
  check('composite Sx bottom', val('sa-composite', 'si', {}, 'bottom fiber'), 533.333);
  // US default T: A = 24, ȳ = 6.375, Ix = 201.625 in⁴
  check('composite us ybar', val('sa-composite', 'us', {}, 'Centroid ȳ'), 6.375);
  check('composite us Ix', val('sa-composite', 'us', {}, 'Ix about'), 201.625);
  // 100 square with a 50 square hole: Ix = (100⁴ − 50⁴)/12 = 7.8125e6
  check('composite hole', val('sa-composite', 'si', { parts: '100, 100, 50, 50\n-50, 50, 50, 50' }, 'Ix about'), 7.8125);

  // 4. Resultant: 10 along +x through (0,2) and 10 along +y through (3,0)
  var fs = { forces: '10, 0, 0, 2\n10, 90, 3, 0' };
  check('resultant R', val('sa-resultant', 'si', fs, 'Resultant magnitude'), 14.1421);
  check('resultant dir', val('sa-resultant', 'si', fs, 'Direction'), 45);
  check('resultant M', val('sa-resultant', 'si', fs, 'Moment about'), 10);
  check('resultant x', val('sa-resultant', 'us', fs, 'crosses the x axis'), 1);
  check('resultant y', val('sa-resultant', 'us', fs, 'crosses the y axis'), -1);

  // 5. Combined: P = −500 kN, M = 40 kN·m, 300×500: P/A = −3.3333, M/S = 3.2
  check('combined t', val('sa-combined', 'si', {}, 'adds tension'), -0.13333);
  check('combined c', val('sa-combined', 'si', {}, 'adds compression'), -6.53333);
  check('combined e', val('sa-combined', 'si', {}, 'Eccentricity'), 80);
  check('combined us c', val('sa-combined', 'us', {}, 'adds compression'), -0.716667);
  check('combined kern', run('sa-combined', 'si', {})['Middle-third check'], 'Inside');
  check('combined kern out', run('sa-combined', 'si', { M: 60 })['Middle-third check'], 'Outside');

  // 6. Torsion: solid 100 mm, T = 10 kN·m: J = 9.8175e6, τ = 50.93 MPa, φ = 1.5159°, P = T·ω = 314.16 kW
  check('torsion tau', val('sa-torsion', 'si', {}, 'Maximum shear stress'), 50.93);
  check('torsion phi', val('sa-torsion', 'si', {}, 'Angle of twist'), 1.5159);
  check('torsion power', val('sa-torsion', 'si', {}, 'Power'), 314.159);
  check('torsion hollow', val('sa-torsion', 'si', { s: 'hollow' }, 'Maximum shear stress'), 58.513);
  check('torsion us tau', val('sa-torsion', 'us', {}, 'Maximum shear stress'), 7.6394);
  check('torsion us hp', val('sa-torsion', 'us', {}, 'Power'), 456.96);

  // 7. Shear: rectangle 150×300, V = 100 kN: 1.5V/A = 3.3333 MPa. I-shape 400/200/16/10: VQ/(It) = 28.231 MPa
  check('shear rect', val('sa-shear', 'si', {}, 'Maximum shear stress'), 3.33333);
  check('shear I', val('sa-shear', 'si', { s: 'I' }, 'Maximum shear stress'), 28.231);
  check('shear I junction', val('sa-shear', 'si', { s: 'I' }, 'flange junction'), 22.133);
  check('shear us rect', val('sa-shear', 'us', {}, 'Maximum shear stress'), 1.5 * 25 / 72);

  // 8. Vessel: p = 1.5 MPa, r = 600, t = 12
  check('vessel hoop', val('sa-vessel', 'si', {}, 'Hoop'), 75);
  check('vessel long', val('sa-vessel', 'si', {}, 'Longitudinal'), 37.5);
  check('vessel sphere', val('sa-vessel', 'si', { s: 'sph' }, 'Membrane'), 37.5);
  check('vessel us hoop', val('sa-vessel', 'us', {}, 'Hoop'), 9.6);

  // 9. Thermal: α·ΔT = 4.8e-4, L = 5 m: δ = 2.4 mm, σ = −96 MPa, F = −192 kN
  check('thermal delta', val('sa-thermal', 'si', {}, 'Free change'), 2.4);
  check('thermal sigma', val('sa-thermal', 'si', {}, 'Stress in'), -96);
  check('thermal force', val('sa-thermal', 'si', {}, 'Force in'), -192);
  check('thermal gap', val('sa-thermal', 'si', { gap: 1 }, 'Stress in'), -56);
  check('thermal gap open', val('sa-thermal', 'si', { gap: 3 }, 'Stress in'), 0);
  check('thermal us delta', val('sa-thermal', 'us', {}, 'Free change'), 0.0819);
  check('thermal us sigma', val('sa-thermal', 'us', {}, 'Stress in'), -13.195);

  // 10. Indeterminate beams, L = 6, w = 10, P = 50, EI = 20,000
  check('indet propW R', val('sa-indet', 'si', {}, 'Reaction at the fixed end'), 37.5);
  check('indet propW M', val('sa-indet', 'si', {}, 'Moment at the fixed end'), 45);
  check('indet propW M+', val('sa-indet', 'si', {}, 'Maximum sagging moment'), 25.3125);
  check('indet propW defl', val('sa-indet', 'si', {}, 'Maximum deflection'), 3.5103);
  check('indet propP M', val('sa-indet', 'si', { c: 'propP' }, 'Moment at the fixed end'), 56.25);
  check('indet propP M+', val('sa-indet', 'si', { c: 'propP' }, 'under the load'), 46.875);
  check('indet propP defl', val('sa-indet', 'si', { c: 'propP' }, 'Maximum deflection'), 5.0311);
  check('indet two R', val('sa-indet', 'si', { c: 'two' }, 'Reaction at the center support'), 75);
  check('indet three R', val('sa-indet', 'si', { c: 'three' }, 'Reaction at each interior'), 66);
  check('indet three M', val('sa-indet', 'si', { c: 'three' }, 'Moment at each interior'), 36);
  check('indet us two M', val('sa-indet', 'us', { c: 'two' }, 'Moment at the center support'), 50);

  // 11. Fixed-end moments, L = 6
  check('fem udl AB', val('sa-fem', 'si', {}, 'moment at A'), -30);
  check('fem udl BA', val('sa-fem', 'si', {}, 'moment at B'), 30);
  check('fem udl RA', val('sa-fem', 'si', {}, 'reaction at A'), 30);
  check('fem pt AB', val('sa-fem', 'si', { c: 'pt' }, 'moment at A'), -44.4444);
  check('fem pt BA', val('sa-fem', 'si', { c: 'pt' }, 'moment at B'), 22.2222);
  check('fem pt RA', val('sa-fem', 'si', { c: 'pt' }, 'reaction at A'), 37.037);
  check('fem part full', val('sa-fem', 'si', { c: 'part', x1: 0, x2: 6 }, 'moment at A'), -30);
  check('fem part half AB', val('sa-fem', 'si', { c: 'part', x1: 0, x2: 3 }, 'moment at A'), -20.625); // 11wL²/192
  check('fem part half BA', val('sa-fem', 'si', { c: 'part', x1: 0, x2: 3 }, 'moment at B'), 9.375);   // 5wL²/192
  check('fem tri AB', val('sa-fem', 'si', { c: 'tri' }, 'moment at A'), -12);
  check('fem tri BA', val('sa-fem', 'si', { c: 'tri' }, 'moment at B'), 18);
  check('fem tri RB', val('sa-fem', 'si', { c: 'tri' }, 'reaction at B'), 21); // 7wL/20
  check('fem mom AB', val('sa-fem', 'si', { c: 'mom', a: 3 }, 'moment at A'), 7.5);
  check('fem mom RB', val('sa-fem', 'si', { c: 'mom', a: 3 }, 'reaction at B'), 7.5); // 3M/(2L)
  check('fem settle', val('sa-fem', 'si', { c: 'settle' }, 'moment at A'), -33.3333);
  check('fem pin udl', val('sa-fem', 'si', { far: 'pin' }, 'moment at A'), -45);
  check('fem pin pt', val('sa-fem', 'si', { c: 'pt', a: 3, far: 'pin' }, 'moment at A'), -56.25);
  check('fem pin settle', val('sa-fem', 'si', { c: 'settle', far: 'pin' }, 'moment at A'), -16.6667);
  check('fem us udl', val('sa-fem', 'us', {}, 'moment at B'), 33.3333);

  // 12. ASCE 7-16: D 50, L 40, Lr 20, S 30, R 0, W 25, E 15
  check('asce lrfd gov', val('sa-asce7', 'si', {}, 'Governing value'), 148);
  check('asce lrfd 2', val('sa-asce7', 'si', {}, '2. 1.2D'), 139);
  check('asce lrfd 4', val('sa-asce7', 'si', {}, '4. 1.2D'), 140);
  check('asce lrfd 6', val('sa-asce7', 'si', {}, '6. 1.2D'), 121);
  check('asce lrfd 7', val('sa-asce7', 'si', {}, '7. 0.9D'), 60);
  check('asce lrfd half L', val('sa-asce7', 'si', { fl: '0.5' }, 'Governing value'), 139);
  check('asce asd gov', val('sa-asce7', 'us', { m: 'asd' }, 'Governing value'), 113.75);
  check('asce asd 4', val('sa-asce7', 'us', { m: 'asd' }, '4. D'), 102.5);
  check('asce asd 9', val('sa-asce7', 'us', { m: 'asd' }, '9. D'), 110.375);
  check('asce asd 10', val('sa-asce7', 'us', { m: 'asd' }, '10. 0.6D'), 40.5);
  check('asce uplift', val('sa-asce7', 'si', { W: -60 }, 'Smallest value'), -15);

  // 13. Transformation: σx 80, σy −40, τxy 30 at 45°
  check('transform sx', val('sa-transform', 'si', { th: 45 }, "σx'"), 50);
  check('transform sy', val('sa-transform', 'si', { th: 45 }, "σy'"), -10);
  check('transform txy', val('sa-transform', 'si', { th: 45 }, "τx'y'"), -60);
  check('transform 90', val('sa-transform', 'us', { th: 90 }, "σx'"), -6);

  // 14. Rosette 400 / 200 / −100 με, E = 200 GPa, ν = 0.3
  check('rosette gxy', val('sa-rosette', 'si', {}, 'Shear strain'), 100);
  check('rosette e1', val('sa-rosette', 'si', {}, 'Principal strain ε₁'), 404.95);
  check('rosette e2', val('sa-rosette', 'si', {}, 'Principal strain ε₂'), -104.95);
  check('rosette s1', val('sa-rosette', 'si', {}, 'Principal stress σ₁'), 82.08);
  check('rosette s2', val('sa-rosette', 'si', {}, 'Principal stress σ₂'), 3.634);
  check('rosette delta ey', val('sa-rosette', 'si', { t: 'delta' }, 'Strain εy'), -66.6667);
  check('rosette delta gxy', val('sa-rosette', 'si', { t: 'delta' }, 'Shear strain'), 346.41);

  // 15. Cable: L 100, h 10, w 5: H = 625, V = 250, T = 673.15, length = 102.606
  check('cable H', val('sa-cable', 'si', {}, 'Horizontal tension'), 625);
  check('cable T', val('sa-cable', 'si', {}, 'Maximum tension'), 673.146);
  check('cable len', val('sa-cable', 'si', {}, 'Cable length'), 102.606, 0.01);
  check('cable us H', val('sa-cable', 'us', {}, 'Horizontal tension'), 187.5);

  // 16. Arch: L 30, h 6
  check('arch udl H', val('sa-arch', 'si', {}, 'Horizontal thrust'), 375);
  check('arch pt H', val('sa-arch', 'si', { c: 'pt' }, 'Horizontal thrust'), 83.3333);
  check('arch pt VA', val('sa-arch', 'si', { c: 'pt' }, 'left support'), 66.6667);
  check('arch pt right half', val('sa-arch', 'si', { c: 'pt', a: 20 }, 'Horizontal thrust'), 83.3333);
})();
