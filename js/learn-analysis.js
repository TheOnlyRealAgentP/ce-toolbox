// Lessons for the tools in tools-analysis.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('sa-multibeam', {
    what: 'Real beams carry several loads at once: point loads, distributed loads, and applied moments. This tool finds the reactions and draws the shear and moment diagrams for any mix of them on a simple span or a cantilever. It is the general version of the single-load beam formulas.',
    how: [
      'Replace each distributed load with its total (intensity × length) acting at its centroid. Example (SI defaults, 8 m simple span): 5 kN/m over 8 m is 40 kN at x = 4 m.',
      'Sum moments about the left support. Clockwise applied moments add to the sum: R<sub>right</sub> = [20(2) + 40(4) + 10]/8 = 26.25 kN.',
      'Sum vertical forces: R<sub>left</sub> = 60 − 26.25 = 33.75 kN.',
      'Walk along the beam from the left. Shear starts at R<sub>left</sub>, drops by each point load, and slopes down at the rate w under a distributed load.',
      'Moment is the area under the shear diagram, with a jump at each applied moment. The peak sagging moment is where shear crosses zero: 58.9 kN·m at x = 2.75 m here.'
    ],
    why: 'The beam is linear, so the effect of several loads is the sum of the effects of each one (superposition). The relations dV/dx = −w and dM/dx = V come from equilibrium of a short slice of beam. They are why the shear diagram is the running total of the loads and the moment diagram is the running area of the shear.',
    watch: [
      'Leaving the applied moment out of the moment equation, or adding it to the force sum. A couple has no net force.',
      'Placing a partial distributed load at the middle of the beam when its centroid is at the middle of the loaded length.',
      'Looking for maximum moment only under point loads. It can fall inside a distributed load, where shear passes through zero.'
    ],
    vids: [['jhanson', 'shear and moment diagrams graphical method'], ['structurefree', 'shear moment diagram multiple loads'], ['e4f', 'shear and moment diagrams']]
  });

  L('sa-truss', {
    what: 'A truss is a frame of straight members joined at their ends and loaded only at the joints, so each member carries pure tension or compression. This tool finds every member force and the support reactions. You need those forces to size the members and connections of roofs and bridges.',
    how: [
      'Check determinacy: with m members, r reaction components, and j joints, the truss is determinate when m + r = 2j. The default truss has 7 + 3 = 2(5).',
      'Find the reactions from the whole truss. Example: a 20 kN load at the middle bottom joint of an 8 m span gives 10 kN up at each support.',
      'Method of joints: isolate a joint with at most two unknowns and write ΣF<sub>x</sub> = 0 and ΣF<sub>y</sub> = 0. At joint 1 the diagonal rises 3 m over 2 m (length 3.606 m), so its vertical part must balance 10 kN: F = 10/(3/3.606) = 12.02 kN compression.',
      'The bottom chord balances the horizontal part of the diagonal: 12.02(2/3.606) = 6.67 kN tension.',
      'Move joint to joint. To get one member in the middle quickly, cut through the truss (method of sections) and take moments about a point where the other cut members meet.'
    ],
    why: 'Pins cannot transmit moment, and loads act only at joints, so each member is a two-force member with its force along its axis. Each joint is then a point in equilibrium with two equations. The tool solves the same problem with the stiffness method: it builds K·u = F from each member’s axial stiffness and solves for joint displacements. For a determinate truss the two methods give the same forces.',
    watch: [
      'Getting the member angle wrong. Work from the joint coordinates, not from a sketch that is out of scale.',
      'Sign confusion. Assume every unknown is tension (pulling away from the joint), and a negative answer means compression.',
      'Trying to solve an unstable or indeterminate truss with the method of joints alone. Check m + r against 2j first.'
    ],
    vids: [['jhanson', 'truss method of joints'], ['efficient', 'understanding trusses'], ['drstructure', 'truss analysis method of sections']]
  });

  L('sa-composite', {
    what: 'Built-up shapes such as T-sections, channels, and box sections are made of simple rectangles. This tool finds the centroid of the combined shape and its moments of inertia about the centroid. You need these before computing bending stress in any section that is not a plain rectangle.',
    how: [
      'Split the shape into rectangles and list the area and centroid of each. Example (SI defaults, a T-section): a 40 × 200 mm web centered at y = 100 and a 200 × 40 mm flange centered at y = 220, each 8,000 mm².',
      'Centroid: ȳ = ΣA<sub>i</sub>y<sub>i</sub>/ΣA<sub>i</sub> = [8,000(100) + 8,000(220)]/16,000 = 160 mm.',
      'For each part, compute its own bh³/12 and add A·d², where d is the distance from its centroid to the overall centroid. Both parts are 60 mm away here.',
      'Sum: I<sub>x</sub> = 26.67 + 28.8 + 1.07 + 28.8 = 85.33 × 10⁶ mm⁴.',
      'Section modulus is I divided by the distance to each extreme fiber. The far fiber (the bottom, 160 mm away) gives the smaller S and the larger stress.'
    ],
    why: 'The centroid is the area-weighted average position, which is where the neutral axis sits in elastic bending. The parallel axis theorem, I = I<sub>own</sub> + A·d², follows from expanding the integral of (y + d)² dA: the cross term vanishes because y is measured from the part’s own centroid. The A·d² term is usually the larger one, which is why flanges far from the neutral axis are so effective.',
    watch: [
      'Measuring d from the bottom of the shape. It is the distance between the part centroid and the overall centroid.',
      'Adding the bh³/12 terms and forgetting A·d².',
      'For a hole, subtracting its area but adding its inertia. Both must be subtracted.'
    ],
    vids: [['jhanson', 'centroid of composite shapes'], ['jhanson', 'parallel axis theorem'], ['structurefree', 'moment of inertia composite section']]
  });

  L('sa-resultant', {
    what: 'Any set of forces in a plane can be replaced by one force that has the same push and the same turning effect. This tool finds that resultant, its direction, and the line it acts along. It is the first step in most statics problems and in checks like the overturning of a wall.',
    how: [
      'Resolve each force into components: F<sub>x</sub> = F·cos θ and F<sub>y</sub> = F·sin θ, with θ counterclockwise from +x.',
      'Add the components. Example (defaults): R<sub>x</sub> = 100cos 30° + 150cos 120° + 80cos 270° = 86.6 − 75 + 0 = 11.6.',
      'Likewise R<sub>y</sub> = 50 + 129.9 − 80 = 99.9, so R = √(11.6² + 99.9²) = 100.6 at 83.4° from +x.',
      'Sum the moments about the origin: M<sub>O</sub> = Σ(x·F<sub>y</sub> − y·F<sub>x</sub>) = −60.2, which is clockwise.',
      'Locate the line of action: it passes at a distance d = |M<sub>O</sub>|/R = 0.60 from the origin and crosses the x axis at M<sub>O</sub>/R<sub>y</sub> = −0.60.'
    ],
    why: 'Two force systems are equivalent when they have the same force sum and the same moment sum about any one point. A force can be slid along its line of action without changing either sum. So the resultant must have components ΣF<sub>x</sub> and ΣF<sub>y</sub>, and it must sit where its own moment about the origin equals M<sub>O</sub>.',
    watch: [
      'Measuring an angle from the y axis or clockwise and then using it as if it were counterclockwise from +x.',
      'Calculator in radians.',
      'Sign errors in the moment. Use x·F<sub>y</sub> − y·F<sub>x</sub> with signed components and counterclockwise positive.'
    ],
    vids: [['jhanson', 'resultant of a force system'], ['oct', 'resultant force vectors components'], ['e4f', 'equivalent force systems']]
  });

  L('sa-combined', {
    what: 'Columns, footings, and walls often carry an axial force and a bending moment together. The stress at any fiber is the axial stress plus the bending stress. This tool gives the stress at both edges of a rectangle and checks whether the load falls inside the kern, the middle third where no tension develops.',
    how: [
      'Axial stress: P/A. Example (SI defaults): −500 kN on 300 × 500 mm is −500,000/150,000 = −3.33 MPa (compression).',
      'Bending stress: M/S with S = bh²/6 = 300(500)²/6 = 12.5 × 10⁶ mm³, so 40 × 10⁶/12.5 × 10⁶ = 3.2 MPa.',
      'Add them with signs. One edge: −3.33 + 3.2 = −0.13 MPa. The other: −3.33 − 3.2 = −6.53 MPa.',
      'Find the eccentricity e = M/P = 40/500 = 0.08 m = 80 mm and compare it with h/6 = 83.3 mm. Since e is smaller, the whole section stays in compression.'
    ],
    why: 'For a linear elastic material, stresses from separate loads add (superposition). Axial load gives a uniform stress and bending gives a stress that varies linearly from the centroid, so the total is a straight line across the depth. A moment with an axial force is the same as the force applied off-center by e = M/P. Setting the stress at the far edge to zero gives the kern limit e = h/6.',
    watch: [
      'Losing the sign of the compressive axial load.',
      'Using h in the wrong direction. The depth that is squared in S is the dimension in the plane of bending.',
      'Applying this to a slender column. The formula leaves out buckling and P-delta moments.'
    ],
    vids: [['jhanson', 'combined loading axial and bending'], ['structurefree', 'combined axial and bending stress'], ['lessboring', 'eccentric axial loading']]
  });

  L('sa-torsion', {
    what: 'A torque twists a shaft and causes shear stress that is zero at the center and largest at the surface. This tool gives the maximum shear stress, the angle of twist, and the power the shaft transmits at a given speed. It applies to round solid or hollow shafts.',
    how: [
      'Polar moment of inertia: J = π(D<sub>o</sub>⁴ − D<sub>i</sub>⁴)/32. Example (SI defaults): a solid 100 mm shaft has J = π(100)⁴/32 = 9.82 × 10⁶ mm⁴.',
      'Maximum shear stress: τ = T·c/J with c = D<sub>o</sub>/2. For T = 10 kN·m: 10 × 10⁶(50)/9.82 × 10⁶ = 50.9 MPa.',
      'Angle of twist: φ = T·L/(G·J) = 10 × 10⁶(2,000)/(77,000 × 9.82 × 10⁶) = 0.0265 rad = 1.52°.',
      'Power: P = T·ω with ω = 2π(300)/60 = 31.4 rad/s, so P = 10(31.4) = 314 kW.'
    ],
    why: 'Cross-sections of a round shaft stay plane and rotate as rigid disks, so shear strain grows in proportion to the distance from the center. With Hooke’s law in shear (τ = Gγ), summing the moment of the stresses over the section gives T = τJ/c. The formulas for τ and φ have the same form as My/I and PL/(AE). Non-circular sections warp, so these formulas do not apply to them.',
    watch: [
      'Using the bending I (πD⁴/64) in place of J (πD⁴/32).',
      'Leaving φ in radians when the limit is in degrees, or the reverse.',
      'Using rpm directly in P = Tω. Convert to rad/s first.'
    ],
    vids: [['jhanson', 'torsion shear stress angle of twist'], ['efficient', 'understanding torsion'], ['structurefree', 'torsion circular shaft']]
  });

  L('sa-shear', {
    what: 'The shear force in a beam causes shear stress that is largest at the neutral axis and zero at the top and bottom. This tool computes that peak stress with τ = VQ/(It). It matters most for short, heavily loaded beams, timber beams, and the webs of I-shapes.',
    how: [
      'Compute I for the whole section. Example (SI defaults): 150 × 300 mm rectangle, I = 150(300)³/12 = 337.5 × 10⁶ mm⁴.',
      'Compute Q for the area above the neutral axis: that area times the distance from its centroid to the neutral axis. Q = (150 × 150)(75) = 1.6875 × 10⁶ mm³.',
      'Apply τ = VQ/(It) with t the width at the neutral axis: 100,000(1.6875 × 10⁶)/(337.5 × 10⁶ × 150) = 3.33 MPa.',
      'Check against the shortcut for a rectangle: 1.5·V/A = 1.5(100,000)/45,000 = 3.33 MPa.'
    ],
    why: 'When the moment changes along a beam, the bending stresses on the two faces of a short slice differ. A horizontal shear stress must act on any horizontal cut to balance that difference, and Q measures how much unbalanced bending force lies beyond the cut. Shear stresses on perpendicular planes are equal, so this horizontal stress is also the vertical shear stress at that level.',
    watch: [
      'Using Q of the whole section, which is zero about the neutral axis. Use only the area on one side of the cut.',
      'Using the flange width for t in an I-shape when the cut is through the web.',
      'Assuming τ = V/A. The peak is 1.5 times the average for a rectangle.'
    ],
    vids: [['jhanson', 'transverse shear VQ/It'], ['efficient', 'shear stress in beams'], ['structurefree', 'transverse shear stress']]
  });

  L('sa-vessel', {
    what: 'Tanks and pipes under internal pressure carry it as tension in their thin walls. This tool gives the hoop (circumferential) and longitudinal stresses for a cylinder or the single membrane stress for a sphere. You use them to pick a wall thickness.',
    how: [
      'Confirm the wall is thin: r/t should be at least 10. Example (SI defaults): r = 600 mm, t = 12 mm, r/t = 50.',
      'Hoop stress in a cylinder: σ₁ = p·r/t = 1.5 MPa(600)/12 = 75 MPa.',
      'Longitudinal stress: σ₂ = p·r/(2t) = 37.5 MPa. A sphere has this value in every direction.',
      'For yielding checks, the absolute maximum shear stress is σ₁/2 = 37.5 MPa, because the stress through the wall is taken as zero.'
    ],
    why: 'Cut the cylinder lengthwise and look at a half shell of length L. Pressure pushes on the projected area 2r·L, and two wall strips of area t·L resist it, so σ₁ = p·r/t. Cut across the cylinder: pressure on the end area πr² is resisted by the wall ring 2πr·t, giving half as much. This is why pipes and hot dogs split lengthwise.',
    watch: [
      'Using the diameter where the formula needs the radius.',
      'Mixing kPa and MPa. Convert pressure to MPa before dividing.',
      'Using the thin-wall formulas for thick pipes with r/t under 10.'
    ],
    vids: [['jhanson', 'thin walled pressure vessels'], ['structurefree', 'pressure vessel hoop stress'], ['lessboring', 'thin walled pressure vessels']]
  });

  L('sa-thermal', {
    what: 'Materials expand when heated and contract when cooled. A bar that is free to move just changes length, with no stress. A bar that is held between supports cannot move, so the blocked movement shows up as stress. This is why bridges and rails need expansion joints.',
    how: [
      'Thermal strain: α·ΔT. Example (SI defaults): 12 × 10⁻⁶(40) = 0.00048.',
      'Free change in length: δ<sub>T</sub> = α·ΔT·L = 0.00048(5,000 mm) = 2.4 mm.',
      'If the bar is fully restrained, the supports push it back by the same amount: σ = −E·α·ΔT = −200,000(0.00048) = −96 MPa (compression).',
      'Force = σ·A = 96(2,000) = 192 kN compression.',
      'With a gap g, only the part of the expansion beyond the gap is blocked: σ = −E(δ<sub>T</sub> − g)/L.'
    ],
    why: 'Treat it as two steps. First let the bar expand freely by δ<sub>T</sub>. Then apply the force needed to squeeze it back to the length the supports allow, using δ = PL/(AE). The total change must match what the supports permit, which is a compatibility condition. The restrained stress does not depend on the length or area of the bar, only on E, α, and ΔT.',
    watch: [
      'Mixing °C and °F. α per °F is smaller than α per °C by a factor of 1.8.',
      'Dropping the 10⁻⁶ on α.',
      'Reporting a stress for a free bar. No restraint means no stress.'
    ],
    vids: [['jhanson', 'thermal stress and strain'], ['structurefree', 'thermal deformation'], ['lessboring', 'thermal stress']]
  });

  L('sa-indet', {
    what: 'A beam with more supports than equilibrium can solve for is statically indeterminate. Propped cantilevers and continuous beams over several supports are the common cases. This tool gives the standard results for four of them.',
    how: [
      'Count unknowns. A propped cantilever has three reactions (vertical and moment at the wall, vertical at the roller) but only two useful equilibrium equations, so it has one redundant.',
      'Remove the redundant (say the roller) and find the deflection there from the load alone: wL⁴/(8EI) for a cantilever.',
      'Apply the redundant as a load and find the deflection it causes: R·L³/(3EI) upward.',
      'Set the total deflection at the roller to zero: R = 3wL/8. Example (SI defaults, w = 10 kN/m, L = 6 m): R<sub>roller</sub> = 22.5 kN.',
      'Finish with equilibrium: R<sub>fixed</sub> = 60 − 22.5 = 37.5 kN and M<sub>fixed</sub> = wL²/8 = 45 kN·m.'
    ],
    why: 'Equilibrium alone has many solutions for an indeterminate beam. Only one of them also gives a deflected shape that fits the supports, so you add compatibility equations: zero deflection at each extra support. Because deflection depends on EI, the reactions depend on stiffness. Here EI is constant along the beam, so it cancels.',
    watch: [
      'Using simple-span formulas such as wL²/8 at midspan. In a propped cantilever, wL²/8 is the moment at the wall and the peak span moment is 9wL²/128.',
      'Taking L as the total length of a continuous beam. In these formulas L is one span.',
      'Assuming these results hold with unequal spans, a settling support, or loads on only some spans.'
    ],
    vids: [['jhanson', 'statically indeterminate beams superposition'], ['drstructure', 'force method indeterminate beam'], ['structurefree', 'propped cantilever']]
  });

  L('sa-fem', {
    what: 'A fixed-end moment is the moment at the end of a beam when both ends are clamped against rotation. They are the starting values for the slope-deflection and moment distribution methods used to analyze continuous beams and frames.',
    how: [
      'Treat each span as if both ends were fixed.',
      'Look up the formula for its load. Example (SI defaults): uniform load, FEM = wL²/12 = 10(6)²/12 = 30 kN·m at each end.',
      'Assign signs by your convention. Here clockwise moments on the member end are positive, so FEM<sub>AB</sub> = −30 and FEM<sub>BA</sub> = +30 kN·m.',
      'If the far end is really a pin, release its moment and carry half to the near end: FEM′<sub>AB</sub> = FEM<sub>AB</sub> − FEM<sub>BA</sub>/2. The uniform load case becomes wL²/8.',
      'Feed these into slope-deflection equations or the first line of a moment distribution table.'
    ],
    why: 'The fixed-end moments come from solving the beam equation with zero slope and zero deflection at both ends. They are the moments needed to hold the joints still under the span load. The analysis methods then let the joints rotate and add the moments those rotations cause. A settling support bends the beam with no load on it at all, which is where 6EIΔ/L² comes from.',
    watch: [
      'Sign convention. Slope-deflection signs (clockwise on the member end is positive) differ from beam-diagram signs (sagging is positive).',
      'Swapping a and b for an off-center point load. The larger moment is at the end nearer the load.',
      'Applying the pinned-end modification and then also distributing moment to that pin.'
    ],
    vids: [['drstructure', 'fixed end moments'], ['drstructure', 'moment distribution method'], ['structurefree', 'slope deflection method']]
  });

  L('sa-asce7', {
    what: 'A structure carries dead, live, snow, wind, and earthquake loads, but not all at their maximum together. Load combinations say how to add them, with factors, for design. This tool evaluates the ASCE 7-16 combinations and reports the one that governs.',
    how: [
      'Find the effect of each load type separately (a moment, a shear, or an axial force), all in the same units.',
      'Choose the method your design standard uses: LRFD (strength design) or ASD.',
      'Evaluate each combination. Example (LRFD defaults: D = 50, L = 40, L<sub>r</sub> = 20, S = 30, W = 25, E = 15): combination 2 is 1.2(50) + 1.6(40) + 0.5(30) = 139.',
      'Where the combination says “L<sub>r</sub> or S or R”, use the largest of the three. Combination 3 is 1.2(50) + 1.6(30) + 40 = 148.',
      'The largest result is the required strength, 148 here. Also note the smallest (60), which governs uplift and overturning.'
    ],
    why: 'The factors reflect how uncertain each load is and how unlikely it is that two extreme events occur together. Dead load is well known, so it gets a small factor. Live and snow loads vary more, so each takes a large factor when it is the main load and a smaller one when it accompanies another. The 0.9D combinations exist because dead load helps resist uplift and overturning, and you should not count on all of it being there.',
    watch: [
      'Adding wind and earthquake in the same combination. They are never combined.',
      'Skipping the 0.9D combinations, which often control anchorage and footing uplift.',
      'Mixing LRFD combinations with ASD allowable strengths, or the reverse.',
      'Entering wind or earthquake with one sign only when the effect can reverse.'
    ],
    vids: [['kestava', 'ASCE 7 load combinations'], ['michaelson', 'LRFD load combinations'], ['genieprep', 'load combinations LRFD ASD']]
  });

  L('sa-transform', {
    what: 'Stress components depend on the orientation of the axes you describe them in. This tool rotates the stress state by an angle θ and gives the normal and shear stresses on the rotated element. You use it for welds, wood grain, or any plane that is not aligned with x and y.',
    how: [
      'Compute the average (σ<sub>x</sub> + σ<sub>y</sub>)/2 and the half-difference (σ<sub>x</sub> − σ<sub>y</sub>)/2. Example (SI defaults): 20 MPa and 60 MPa.',
      'Double the angle: θ = 25° gives 2θ = 50°.',
      'σ<sub>x′</sub> = 20 + 60cos 50° + 30sin 50° = 20 + 38.57 + 22.98 = 81.55 MPa.',
      'τ<sub>x′y′</sub> = −60sin 50° + 30cos 50° = −45.96 + 19.28 = −26.68 MPa.',
      'Check: σ<sub>x′</sub> + σ<sub>y′</sub> must equal σ<sub>x</sub> + σ<sub>y</sub>. Here 81.55 + (−41.55) = 40.'
    ],
    why: 'Cut the element along the inclined plane and write force equilibrium for the wedge. Stresses must be multiplied by the areas they act on, and the areas involve sin θ and cos θ, so products like cos²θ appear. Double-angle identities turn those into the 2θ form. The sum of the two normal stresses is the same in every orientation.',
    watch: [
      'Using θ where the formulas need 2θ.',
      'Wrong sign on θ. Counterclockwise is positive.',
      'Wrong sign on τ<sub>xy</sub>. It is positive when it points in +y on the +x face.'
    ],
    vids: [['jhanson', 'stress transformation equations'], ['efficient', 'stress transformation Mohrs circle'], ['structurefree', 'plane stress transformation']]
  });

  L('sa-rosette', {
    what: 'A strain gauge measures normal strain in one direction only. A rosette is three gauges at known angles, which is enough to find the full state of strain at a point on a surface. From it you get the principal strains and, with E and ν, the principal stresses.',
    how: [
      'Convert the three readings to ε<sub>x</sub>, ε<sub>y</sub>, γ<sub>xy</sub>. Rectangular rosette example (defaults 400, 200, −100 με): ε<sub>x</sub> = 400, ε<sub>y</sub> = −100, γ<sub>xy</sub> = 2(200) − 400 − (−100) = 100 με.',
      'Principal strains: center (400 − 100)/2 = 150, radius √(250² + 50²) = 254.95, so ε₁ = 404.95 and ε₂ = −104.95 με.',
      'Maximum in-plane shear strain is twice the radius: 509.9 με.',
      'Convert to stress with Hooke’s law for plane stress: σ₁ = E(ε₁ + νε₂)/(1 − ν²). With E = 200 GPa and ν = 0.3, σ₁ = 82.1 MPa and σ₂ = 3.6 MPa.'
    ],
    why: 'Strain transforms with angle the same way stress does, with γ/2 in the place of τ. Each gauge gives one equation relating its reading to ε<sub>x</sub>, ε<sub>y</sub>, and γ<sub>xy</sub>, and three gauges give three equations. A free surface carries no stress normal to it, so the surface is in plane stress and the two-dimensional form of Hooke’s law applies.',
    watch: [
      'Forgetting that the Mohr’s circle for strain uses γ/2, not γ.',
      'Computing stress as E·ε for each direction. That ignores the Poisson effect and gives the wrong answer in two dimensions.',
      'Leaving strains in microstrain when multiplying by E. Multiply by 10⁻⁶ first.'
    ],
    vids: [['jhanson', 'strain rosette'], ['structurefree', 'strain rosette'], ['efficient', 'strain']]
  });

  L('sa-cable', {
    what: 'A cable can carry only tension, and it takes whatever shape lets it do that. Under a load that is uniform along the horizontal span, such as a bridge deck hung from it, the shape is a parabola. This tool finds the cable tensions and length from the span and sag.',
    how: [
      'Vertical reaction at each support is half the load: V = wL/2. Example (SI defaults): 5(100)/2 = 250 kN.',
      'Cut the cable at midspan, where it is horizontal, and take moments about a support for one half: H·h = (wL/2)(L/4), so H = wL²/(8h) = 5(100)²/(8 × 10) = 625 kN.',
      'Maximum tension is at the supports, where the cable is steepest: T<sub>max</sub> = √(H² + V²) = √(625² + 250²) = 673 kN.',
      'For a flat cable, length ≈ L[1 + (8/3)(h/L)²] = 100(1 + 0.0267) = 102.7 m. The tool’s exact value is 102.6 m.'
    ],
    why: 'With only vertical loads, horizontal equilibrium makes the horizontal part of the tension the same everywhere, equal to H. Moment equilibrium of half the cable gives H, which is the same expression as the midspan moment of a simple beam, wL²/8, divided by the sag. A smaller sag means a longer lever arm is missing, so the tension rises sharply as the cable flattens.',
    watch: [
      'Using these formulas for a cable under its own weight. That load is uniform along the cable, and the shape is a catenary. The parabola is close only when the sag is small.',
      'Reporting H as the design tension. The maximum is at the supports.',
      'Using this when the supports are at different heights.'
    ],
    vids: [['jhanson', 'cables statics'], ['e4f', 'cable with distributed load'], ['drstructure', 'cables']]
  });

  L('sa-arch', {
    what: 'An arch carries load mainly in compression by pushing outward on its supports. A three-hinged arch has pins at both supports and at the crown, which makes it statically determinate. This tool finds the vertical reactions and the horizontal thrust.',
    how: [
      'Take moments about one support for the whole arch to get the vertical reactions, exactly as for a simple beam. Example (SI defaults): 20 kN/m over 30 m gives 300 kN at each support.',
      'Separate the arch at the crown hinge. The moment there is zero.',
      'Take moments about the crown for one half: V(L/2) − w(L/2)(L/4) − H·h = 0.',
      'Solve for the thrust: H = wL²/(8h) = 20(30)²/(8 × 6) = 375 kN.',
      'Resultant reaction at each support: √(300² + 375²) = 480 kN.'
    ],
    why: 'A two-hinged arch has four reaction components and only three equilibrium equations. The crown hinge adds a fourth equation, zero moment at the crown, so statics alone solves it. The thrust is the simple-beam midspan moment divided by the rise, the mirror image of the cable formula. A flatter arch needs a larger thrust, and the supports or a tie must resist it.',
    watch: [
      'Forgetting the horizontal thrust and treating the arch as a curved beam.',
      'Taking moments about the crown for the whole arch, which gives nothing new. Use one half.',
      'Using these formulas when the crown hinge is not at midspan or the supports are at different levels.'
    ],
    vids: [['drstructure', 'three hinged arch'], ['structurefree', 'three hinged arch'], ['e4f', 'three hinged arch']]
  });
})();
