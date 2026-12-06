// Lessons for the tools in tools-steel.js. Worked numbers use the US example values.
(function () {
  'use strict';
  const L = CE.learn;

  L('st-tension', {
    what: 'A tension member is pulled along its axis: a truss diagonal, a hanger, a brace. It can fail three ways, and the weakest one sets the strength: the whole bar yields, the bar tears through the bolt holes, or a block of metal tears out around the bolts. You check all three any time you size a tension member or its connection.',
    how: [
      'Yielding on the gross area: P<sub>n</sub> = F<sub>y</sub>A<sub>g</sub>. US example: 36 ksi × 5 in² = 180 kip, so φP<sub>n</sub> = 0.90 × 180 = 162 kip.',
      'Find the net area A<sub>n</sub> by subtracting the bolt holes from the gross area, then the effective net area A<sub>e</sub> = U·A<sub>n</sub> = 0.85 × 4 = 3.4 in².',
      'Rupture on the net section: P<sub>n</sub> = F<sub>u</sub>A<sub>e</sub> = 58 × 3.4 = 197.2 kip, so φP<sub>n</sub> = 0.75 × 197.2 = 147.9 kip.',
      'Block shear: add the shear part (the smaller of 0.60F<sub>u</sub>A<sub>nv</sub> and 0.60F<sub>y</sub>A<sub>gv</sub>) to the tension part U<sub>bs</sub>F<sub>u</sub>A<sub>nt</sub>. Here 129.6 + 87 = 216.6 kip, and φR<sub>n</sub> = 162.5 kip.',
      'The smallest design strength governs: 147.9 kip, by rupture.'
    ],
    why: 'Yielding along the full length stretches the member so much that the structure is no longer usable, so it is a limit even though the steel has not broken. At the connection the holes remove area and the stress concentrates there, so the steel can reach F<sub>u</sub> and fracture over a short length. Rupture is sudden, which is why it gets the lower φ of 0.75. U accounts for shear lag: when only part of the cross-section is connected, the unconnected part is not fully stressed at the connection.',
    watch: [
      'Using the bolt diameter for the hole. The formula note says to deduct the nominal hole diameter plus 1/16 in (2 mm).',
      'Applying φ = 0.90 to rupture or φ = 0.75 to yielding.',
      'Forgetting U, or taking U = 1 for an angle connected by one leg.',
      'Skipping block shear on short connections with few bolts, where it often controls.'
    ],
    vids: [['kestava', 'tension member yielding rupture'], ['michaelson', 'tension members block shear'], ['structurefree', 'steel tension member']]
  });

  L('st-column', {
    what: 'A steel column fails by buckling sideways long before the steel crushes, unless it is very short. This tool finds the compressive strength from the slenderness KL/r. You use it for columns, truss compression chords, and braces.',
    how: [
      'Compute the slenderness. US example: KL/r = 1.0 × 15 ft × 12 / 3.02 in = 59.6.',
      'Compute the elastic (Euler) buckling stress F<sub>e</sub> = π²E/(KL/r)² = 80.6 ksi.',
      'Compare KL/r with 4.71√(E/F<sub>y</sub>) = 113.4. Below it the column buckles inelastically, above it elastically.',
      'Here it is inelastic: F<sub>cr</sub> = 0.658<sup>Fy/Fe</sup>·F<sub>y</sub> = 0.658<sup>50/80.6</sup> × 50 = 38.6 ksi.',
      'P<sub>n</sub> = F<sub>cr</sub>A<sub>g</sub> = 38.6 × 19.1 = 737 kip, and φP<sub>n</sub> = 0.90 × 737 = 663 kip.',
      'Repeat for the other axis and keep the smaller strength.'
    ],
    why: 'Euler’s formula gives the load at which a perfectly straight, elastic column becomes unstable. Real columns are slightly crooked and carry residual stresses from rolling, so parts of the section yield early and stocky columns buckle below the Euler load. The 0.658 curve is a fit to tests of such columns, and the 0.877 factor on F<sub>e</sub> covers initial crookedness for slender ones.',
    watch: [
      'Using r<sub>x</sub> when the column is free to buckle about the weak axis. Check both K<sub>x</sub>L<sub>x</sub>/r<sub>x</sub> and K<sub>y</sub>L<sub>y</sub>/r<sub>y</sub>.',
      'Leaving L in feet while r is in inches.',
      'Taking K = 1 for a column that is free to sway, where K is larger than 1.',
      'Using this tool on a shape with slender elements. It assumes there are none.'
    ],
    vids: [['kestava', 'steel column design AISC'], ['efficient', 'buckling'], ['michaelson', 'compression members']]
  });

  L('st-flexure', {
    what: 'A steel beam can reach its full plastic moment only if the compression flange is held from moving sideways. Between brace points the flange acts like a column and can buckle sideways while the beam twists, which is lateral-torsional buckling. This tool finds the bending strength of a compact I-shape for a given unbraced length L<sub>b</sub>.',
    how: [
      'Compute the plastic moment M<sub>p</sub> = F<sub>y</sub>Z<sub>x</sub>. US example: 50 × 101 = 5050 kip·in = 420.8 kip·ft.',
      'Compute the two limiting lengths: L<sub>p</sub> = 5.83 ft and L<sub>r</sub> = 16.95 ft for this shape.',
      'Place L<sub>b</sub>: at or below L<sub>p</sub> the beam reaches M<sub>p</sub>; between L<sub>p</sub> and L<sub>r</sub> the strength drops along a straight line from M<sub>p</sub> to 0.7F<sub>y</sub>S<sub>x</sub>; above L<sub>r</sub> buckling is elastic and M<sub>n</sub> = F<sub>cr</sub>S<sub>x</sub>.',
      'Here L<sub>b</sub> = 10 ft is between the two, so interpolate: M<sub>n</sub> = 360.2 kip·ft with C<sub>b</sub> = 1.',
      'Multiply by C<sub>b</sub> if the moment is not uniform, but never exceed M<sub>p</sub>. Then φM<sub>n</sub> = 0.90 × 360.2 = 324.2 kip·ft.'
    ],
    why: 'The compression flange wants to buckle like a column, but the tension flange holds it back, so the section must move sideways and twist together. Resistance comes from weak-axis bending stiffness and torsional stiffness, which is why r<sub>y</sub>, r<sub>ts</sub>, and J appear in the formulas. The 0.7F<sub>y</sub> level marks where residual stresses from rolling start to cause yielding, which separates elastic from inelastic buckling.',
    watch: [
      'Using the span for L<sub>b</sub>. L<sub>b</sub> is the distance between points where the compression flange is braced.',
      'Mixing kip·in and kip·ft when you multiply F<sub>y</sub> by Z<sub>x</sub>.',
      'Letting C<sub>b</sub> push M<sub>n</sub> above M<sub>p</sub>.',
      'Applying these formulas to a shape with noncompact flanges. Check compactness first.'
    ],
    vids: [['kestava', 'lateral torsional buckling beam design'], ['michaelson', 'steel beam design lateral torsional buckling'], ['efficient', 'bending stress beams']]
  });

  L('st-cb', {
    what: 'C<sub>b</sub> raises the lateral-torsional buckling strength of a beam segment when the moment varies along it. The buckling formulas assume the worst case, a constant moment, so a segment with a moment gradient is stronger than they predict. You compute C<sub>b</sub> for each unbraced segment.',
    how: [
      'Draw the moment diagram and mark the unbraced segment.',
      'Read four absolute values: the maximum moment in the segment and the moments at its quarter point, midpoint, and three-quarter point.',
      'Substitute into C<sub>b</sub> = 12.5M<sub>max</sub> / (2.5M<sub>max</sub> + 3M<sub>A</sub> + 4M<sub>B</sub> + 3M<sub>C</sub>).',
      'US example: 12.5(150) / [2.5(150) + 3(65.625) + 4(112.5) + 3(140.625)] = 1875 / 1443.75 = 1.30.'
    ],
    why: 'With constant moment the compression flange carries its full force over the whole unbraced length. When the moment falls off, part of the flange is lightly loaded and helps restrain the rest, so buckling needs a larger peak moment. The formula is a curve fit that weights the moment at the middle of the segment most heavily.',
    watch: [
      'Using the quarter points of the whole span when the beam is braced at intermediate points. Use the quarter points of each segment.',
      'Keeping the signs. All four moments go in as absolute values.',
      'Forgetting the cap: C<sub>b</sub>·M<sub>n</sub> cannot exceed M<sub>p</sub>.'
    ],
    vids: [['kestava', 'Cb lateral torsional buckling modification factor'], ['michaelson', 'Cb moment gradient']]
  });

  L('st-shear', {
    what: 'In an I-shape the web carries nearly all the shear. This tool finds the shear strength of an unstiffened web. Shear rarely controls a rolled beam, but you check it on short spans, near heavy point loads, and at coped ends.',
    how: [
      'Compute the web area A<sub>w</sub> = d·t<sub>w</sub>. US example: 18 × 0.355 = 6.39 in².',
      'Compare h/t<sub>w</sub> with 2.24√(E/F<sub>y</sub>) = 53.9. The example web has 45.2, so it is stocky and C<sub>v1</sub> = 1.0.',
      'V<sub>n</sub> = 0.6F<sub>y</sub>A<sub>w</sub>C<sub>v1</sub> = 0.6 × 50 × 6.39 = 191.7 kip.',
      'For this rolled-shape case φ = 1.00, so φV<sub>n</sub> = 191.7 kip. For ASD divide by 1.50: 127.8 kip.',
      'For a thinner web, use φ = 0.90 and reduce C<sub>v1</sub> by the formula in case (b).'
    ],
    why: 'Shear stress in an I-shape is close to uniform over the web depth, so strength is taken as a stress times d·t<sub>w</sub>. The 0.6F<sub>y</sub> is the shear yield stress, about F<sub>y</sub>/√3 from the von Mises yield criterion. A thin web buckles diagonally before it yields, and C<sub>v1</sub> below 1.0 accounts for that.',
    watch: [
      'Using the clear web height h instead of the full depth d in A<sub>w</sub>.',
      'Using φ = 0.90 for a rolled shape that qualifies for φ = 1.00, or the reverse.',
      'Checking shear at midspan. Maximum shear is at the supports.'
    ],
    vids: [['kestava', 'steel beam shear strength'], ['michaelson', 'steel beam shear design']]
  });

  L('st-combined', {
    what: 'A beam-column carries axial force and bending at the same time: a column in a moment frame, or a truss chord with load between panel points. Each effect uses up part of the member’s capacity. The interaction equations add the two usage ratios and require the total to stay at or below 1.0.',
    how: [
      'Find the available strengths on their own: P<sub>c</sub> from the column tool and M<sub>cx</sub>, M<sub>cy</sub> from the flexure tool.',
      'Compute the axial ratio. US example: P<sub>r</sub>/P<sub>c</sub> = 300/663 = 0.452.',
      'Because 0.452 ≥ 0.2, use H1-1a: P<sub>r</sub>/P<sub>c</sub> + (8/9)(M<sub>rx</sub>/M<sub>cx</sub> + M<sub>ry</sub>/M<sub>cy</sub>).',
      'Moment ratio = 120/356 = 0.337, so the total is 0.452 + (8/9)(0.337) = 0.752. That is below 1.0, so the member works.',
      'If the axial ratio is under 0.2, use H1-1b: half the axial ratio plus the full moment ratios.'
    ],
    why: 'If both effects were elastic stresses you could add P/A and M/S and compare with yield, a straight-line interaction. Real members do a little better because the section can yield and redistribute stress. The two-line code equation is a simple fit to that behavior, including buckling. The second line stops a small axial load from being penalized too heavily.',
    watch: [
      'Using first-order moments. The required moments must already include second-order (P-Δ and P-δ) amplification.',
      'Mixing LRFD required loads with ASD available strengths.',
      'Using the wrong equation for the axial ratio. The switch is at P<sub>r</sub>/P<sub>c</sub> = 0.2.'
    ],
    vids: [['kestava', 'beam column interaction equation'], ['michaelson', 'beam columns combined axial bending']]
  });

  L('st-bolt', {
    what: 'A bolt in a bearing-type connection transfers force by pressing against the side of its hole. The connection can fail in the bolt (shear across its shank) or in the plate (bearing deformation at the hole, or tearout to the next hole or edge). This tool finds the strength per bolt and for the group.',
    how: [
      'Bolt shear: R<sub>n</sub> = F<sub>nv</sub>A<sub>b</sub> per shear plane. US example, 3/4 in Group A bolt with threads in the shear plane: 54 ksi × 0.4418 in² = 23.9 kip.',
      'Bearing: R<sub>n</sub> = 2.4d<sub>b</sub>tF<sub>u</sub> = 2.4 × 0.75 × 0.5 × 58 = 52.2 kip.',
      'Tearout: R<sub>n</sub> = 1.2l<sub>c</sub>tF<sub>u</sub> = 1.2 × 1 × 0.5 × 58 = 34.8 kip.',
      'Take the smallest (bolt shear, 23.9 kip) and apply φ = 0.75: 17.9 kip per bolt.',
      'Multiply by the number of bolts: 4 × 17.9 = 71.6 kip.'
    ],
    why: 'The bolt shears on each plane where the plates try to slide, so double shear doubles the bolt strength. If the threads cross the shear plane, less steel is cut, which is why N bolts have a lower F<sub>nv</sub> than X bolts. The plate limits depend on the plate, not the bolt: bearing is the hole stretching into a slot, and tearout is a plug of plate shearing out on two planes of length l<sub>c</sub>.',
    watch: [
      'Using center-to-center spacing for l<sub>c</sub>. It is the clear distance from hole edge to the next hole edge or the plate edge.',
      'Forgetting to double bolt shear for double shear, or doubling the bearing strength as well.',
      'Checking bearing on only one ply when the plies have different thicknesses.',
      'Using this for a slip-critical connection, which the tool does not cover.'
    ],
    vids: [['kestava', 'bolted connection shear bearing tearout'], ['michaelson', 'bolted connections'], ['structurefree', 'bolt shear bearing']]
  });

  L('st-weld', {
    what: 'A fillet weld is the triangular bead that joins two surfaces at a right angle. Whatever the direction of load, its strength is checked as shear on the throat, the shortest distance through the triangle. This tool finds strength per unit length and for the whole weld.',
    how: [
      'Effective throat = 0.707 × leg size. US example: 0.707 × 0.25 = 0.177 in.',
      'Weld stress F<sub>nw</sub> = 0.60F<sub>EXX</sub>(1 + 0.5 sin<sup>1.5</sup>θ). For load along the weld (θ = 0°) with E70: 0.60 × 70 = 42 ksi.',
      'Strength per inch = 42 × 0.177 = 7.42 kip/in, and with φ = 0.75 it is 5.57 kip/in.',
      'Multiply by the length: 5.57 × 10 in = 55.7 kip.',
      'Check the base metal next to the weld in shear yielding and shear rupture, and use the smaller of weld and base metal.'
    ],
    why: 'A weld breaks along its thinnest plane, the throat, which for an equal-leg fillet is the leg times cos 45° = 0.707. The 0.60 converts the electrode tensile strength to a shear strength. Tests show that a weld loaded across its axis is about 50% stronger than one loaded along it, though less ductile, and the sin<sup>1.5</sup>θ term captures that.',
    watch: [
      'Using the leg size as the throat.',
      'Taking the 1.5 transverse bonus when longitudinal and transverse welds share the load. Use θ = 0° for both unless you apply the code’s combined rule.',
      'Forgetting the base metal check on thin plates.',
      'Ignoring the minimum and maximum weld size rules, which this tool does not check.'
    ],
    vids: [['kestava', 'fillet weld strength'], ['michaelson', 'welded connections fillet weld']]
  });

  L('st-compact', {
    what: 'The flanges and web of a steel shape are thin plates, and a thin plate in compression can buckle locally before the member reaches its strength. This check compares each element’s width-to-thickness ratio with code limits and labels it compact, noncompact, or slender. You run it before using the beam and column formulas, which assume no local buckling.',
    how: [
      'Flange ratio λ = b<sub>f</sub>/(2t<sub>f</sub>). US example: 7.5 / (2 × 0.57) = 6.58.',
      'Flexure limits: λ<sub>p</sub> = 0.38√(E/F<sub>y</sub>) = 9.15 and λ<sub>r</sub> = 1.0√(E/F<sub>y</sub>) = 24.1. Since 6.58 ≤ 9.15, the flange is compact.',
      'Web ratio h/t<sub>w</sub> = 45.2 comes from the shape table. The flexure limit λ<sub>p</sub> = 3.76√(E/F<sub>y</sub>) = 90.6, so the web is compact.',
      'For a column, compare with the compression limits instead: flange 0.56√(E/F<sub>y</sub>) = 13.5 (nonslender) and web 1.49√(E/F<sub>y</sub>) = 35.9. The web ratio of 45.2 exceeds it, so the web is slender in pure compression.'
    ],
    why: 'Plate buckling stress falls with the square of the width-to-thickness ratio. A compact element is stocky enough to yield fully and keep deforming, so the section can reach M<sub>p</sub>. A noncompact one reaches first yield but buckles before full plasticity, and a slender one buckles elastically. The limits scale with √(E/F<sub>y</sub>) because stronger steel must reach a higher stress before it yields, which gives buckling more chance to happen first.',
    watch: [
      'Using the full flange width b<sub>f</sub> instead of half of it. Each half flange is a plate held on one edge.',
      'Applying flexure limits to a column, or compression limits to a beam. The example web is compact in bending but slender in compression.',
      'Using the full depth d over t<sub>w</sub> for the web. h excludes the flanges and fillets.'
    ],
    vids: [['kestava', 'compact noncompact slender local buckling'], ['michaelson', 'local buckling width thickness ratio']]
  });

  L('st-defl', {
    what: 'A beam can be strong enough and still sag too much: cracked ceilings, bouncy floors, ponding on roofs. This is a serviceability check on a simply supported beam under uniform load. Deflection often controls the size of long steel beams.',
    how: [
      'Use service (unfactored) loads: live load alone for L/360, dead plus live for L/240.',
      'Put everything in consistent units. US example: w = 1 kip/ft = 1/12 kip/in and L = 30 ft = 360 in.',
      'δ = 5wL⁴/(384EI) = 5(1/12)(360)⁴ / (384 × 29,000 × 800) = 0.79 in.',
      'Allowable = L/360 = 360/360 = 1.0 in. Since 0.79 ≤ 1.0, the beam passes.',
      'To size a beam directly, solve for the required moment of inertia: here 628 in⁴.'
    ],
    why: 'The formula comes from integrating the curvature M/EI twice along a simply supported beam under uniform load. Deflection depends on E and I, not on F<sub>y</sub>, so a higher-strength steel does nothing for it. Limits are a fraction of the span because what people and finishes notice is the curvature, not the absolute sag.',
    watch: [
      'Using factored loads. Deflection is checked at service level.',
      'Unit errors with L⁴: a span left in feet is off by a factor of 12⁴.',
      'Using this formula for other support or load cases. It is for a simple span under full uniform load.'
    ],
    vids: [['kestava', 'steel beam deflection serviceability'], ['jhanson', 'beam deflection'], ['efficient', 'deflection of beams']]
  });

  L('st-baseplate', {
    what: 'A base plate spreads a column’s load over enough concrete that the concrete does not crush. It must be big enough in plan for bearing and thick enough that the part sticking out past the column does not bend too much. This tool covers a concentric axial load only.',
    how: [
      'Bearing: P<sub>p</sub> = 0.85f′<sub>c</sub>A₁√(A₂/A₁). US example, 14 × 14 in plate on 3 ksi concrete with A₂/A₁ = 1: 0.85 × 3 × 196 = 499.8 kip, and φP<sub>p</sub> = 0.65 × 499.8 = 324.9 kip, more than the 300 kip load.',
      'Cantilever lengths: m = (N − 0.95d)/2 = (14 − 0.95 × 9.98)/2 = 2.26 in and n = (B − 0.8b<sub>f</sub>)/2 = (14 − 8)/2 = 3.0 in.',
      'Also compute λn′ = √(d·b<sub>f</sub>)/4 = 2.50 in, with λ taken as 1.',
      'Take l as the largest of the three: 3.0 in.',
      'LRFD thickness: t = l·√[2P<sub>u</sub>/(0.9F<sub>y</sub>BN)] = 3.0 × √[2(300)/(0.9 × 36 × 196)] = 0.92 in. Round up to a stock plate thickness.'
    ],
    why: 'The plate is treated as loaded by uniform pressure from the concrete below and held by the column above. The parts that overhang the column bend as cantilevers, and the thickness formula sets the plate’s plastic bending strength equal to the cantilever moment. The 0.95d and 0.8b<sub>f</sub> dimensions locate where those cantilevers are assumed to be fixed. Concrete confined by a larger support area is stronger, which is the √(A₂/A₁) bonus.',
    watch: [
      'Letting √(A₂/A₁) exceed 2.',
      'Checking only m and n. For a small plate under a heavy column, λn′ can control.',
      'Using this with moment or uplift on the column. Those need anchor rod design and a different pressure distribution.'
    ],
    vids: [['kestava', 'column base plate design'], ['aisc', 'base plate design']]
  });

  L('st-select', {
    what: 'This is the first step in sizing a steel beam: turn the required moment into a required plastic section modulus Z<sub>x</sub> and pick the lightest shape that has it. Weight sets the cost of steel, so you look for the lightest section, not the shallowest.',
    how: [
      'Find the required moment from the factored loads (LRFD) or service loads (ASD).',
      'Required Z<sub>x</sub> = M<sub>u</sub>/(0.90F<sub>y</sub>). US example: 300 kip·ft × 12 / (0.90 × 50) = 80 in³.',
      'Scan the shape table for the lightest section with Z<sub>x</sub> ≥ 80 in³. The table here gives W21x44.',
      'Add the beam’s own weight to the load and recheck the moment.',
      'Then check the unbraced length, shear, and deflection with the other tools.'
    ],
    why: 'A compact beam with full lateral bracing fails when the whole cross-section has yielded, at M<sub>p</sub> = F<sub>y</sub>Z<sub>x</sub>. Setting φM<sub>p</sub> equal to the required moment and solving for Z<sub>x</sub> gives the formula. Deep, light shapes put the steel far from the neutral axis, so they give the most Z<sub>x</sub> per pound.',
    watch: [
      'Forgetting to convert kip·ft to kip·in before dividing by F<sub>y</sub> in ksi.',
      'Stopping here when the beam is not fully braced. A long unbraced length can cut the strength well below M<sub>p</sub>.',
      'Using the elastic modulus S<sub>x</sub> column of the table instead of Z<sub>x</sub>.',
      'Treating the result as final. The table here holds only a small set of shapes.'
    ],
    vids: [['kestava', 'steel beam design Zx selection'], ['michaelson', 'steel beam design']]
  });

  L('st-wshapes', {
    what: 'A W-shape is a rolled wide-flange section, the standard steel beam and column. This table lists the section properties the design formulas need. The name gives nominal depth and weight: a W18x50 is about 18 in deep and weighs 50 lb per foot.',
    how: [
      'Find the shape by name, or scan a column to find a shape with the property you need.',
      'For bending strength read Z<sub>x</sub> (plastic) and S<sub>x</sub> (elastic). For deflection read I<sub>x</sub>.',
      'For column buckling read A and the radii of gyration r<sub>x</sub> and r<sub>y</sub>. The weak axis, r<sub>y</sub>, usually governs.',
      'For shear and local buckling read d, t<sub>w</sub>, b<sub>f</sub>, and t<sub>f</sub>.',
      'Copy the values into the other steel tools.'
    ],
    why: 'Each property measures how the steel is arranged about an axis. I and S grow quickly with depth because area far from the neutral axis counts with the square of its distance. Z is the first moment of the two half areas about the plastic neutral axis and is a little larger than S. The radius of gyration r = √(I/A) is what the column slenderness KL/r uses.',
    watch: [
      'Treating the nominal depth in the name as the actual depth. Read d from the table.',
      'Mixing x-axis and y-axis properties.',
      'Relying on these values for real design. They were entered from memory and cover only some shapes, so confirm them against the AISC Manual.'
    ],
    vids: [['kestava', 'AISC steel manual shape properties'], ['efficient', 'area moment of inertia'], ['jhanson', 'moment of inertia']]
  });
})();
