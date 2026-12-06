// Lessons for the tools in tools-geo-trans.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('phase', {
    what: 'Soil is a mix of solid grains, water, and air. Phase relationships connect the weights and volumes of those three parts, so that a few measured values (specific gravity, water content, void ratio) give you every unit weight you need. Unit weights feed almost every other geotechnical calculation, starting with the stress in the ground.',
    how: [
      'Draw a phase diagram with air, water, and solids stacked. Set the volume of solids to 1, so the volume of voids is e and the total volume is 1 + e.',
      'The solids then weigh G<sub>s</sub>γ<sub>w</sub> and the water weighs w·G<sub>s</sub>γ<sub>w</sub>.',
      'Saturation is the water volume over the void volume: S = wG<sub>s</sub>/e. Example (SI defaults): 0.15(2.65)/0.6 = 0.66, or 66%.',
      'Dry unit weight is the weight of solids over total volume: γ<sub>d</sub> = G<sub>s</sub>γ<sub>w</sub>/(1 + e) = 2.65(9.81)/1.6 = 16.25 kN/m³.',
      'Moist unit weight adds the water: γ = γ<sub>d</sub>(1 + w) = 18.68 kN/m³. Filling the voids with water gives γ<sub>sat</sub> = (G<sub>s</sub> + e)γ<sub>w</sub>/(1 + e) = 19.93 kN/m³.'
    ],
    why: 'Every formula here is a definition applied to the phase diagram, not a law of soil behavior. Void ratio, porosity, water content, and saturation are all ratios of the weights and volumes of the three phases. Setting the volume of solids to 1 makes the algebra short because void ratio is defined relative to the solids. The relation S·e = w·G<sub>s</sub> is the water volume written two ways.',
    watch: [
      'Using water content or saturation as a percent inside the formulas. Convert to a decimal first.',
      'Confusing void ratio e (voids over solids) with porosity n (voids over total volume).',
      'Defining water content by total weight. In soil mechanics it is weight of water over weight of dry solids.',
      'Accepting a result with S above 100%. That means the inputs do not belong together.'
    ],
    vids: [['franke', 'phase relationships soil'], ['soilmech', 'phase relationships void ratio'], ['genieprep', 'soil phase diagram']]
  });

  L('bearing', {
    what: 'Bearing capacity is the pressure at which the soil under a shallow footing fails in shear and the footing plunges. Terzaghi’s equation estimates that ultimate pressure from the soil’s cohesion, friction angle, and unit weight and the footing’s size and depth. Dividing by a factor of safety gives the allowable pressure used to size the footing.',
    how: [
      'Get the bearing capacity factors N<sub>c</sub>, N<sub>q</sub>, N<sub>γ</sub> for the friction angle, from your textbook table or from the formulas. For φ′ = 30° the tool gives 37.16, 22.46, and 20.12.',
      'Compute the surcharge at footing level: q = γD<sub>f</sub>. Example (SI defaults): 18(1) = 18 kPa.',
      'Add the three terms. For a strip footing q<sub>ult</sub> = c′N<sub>c</sub> + qN<sub>q</sub> + 0.5γBN<sub>γ</sub> = 10(37.16) + 18(22.46) + 0.5(18)(2)(20.12) = 372 + 404 + 362 = 1,138 kPa.',
      'For square or circular footings use the shape factors: 1.3 on the cohesion term, and 0.4 (square) or 0.3 (circular) in place of 0.5.',
      'Divide by the factor of safety: 1,138/3 = 379 kPa allowable.'
    ],
    why: 'Terzaghi assumed a failure surface made of a wedge under the footing, a spiral shear zone, and a passive zone that lifts the soil beside the footing. Three things resist that movement: cohesion along the surface, the weight of the soil above footing level acting as a surcharge, and the weight of the soil in the failure zone itself. Each gets its own term and its own factor, and all three factors grow quickly with friction angle. The N<sub>γ</sub> term has no closed form, so this tool uses an approximation that can differ from a textbook table by several percent.',
    watch: [
      'Reading the factors from a Meyerhof or Vesic table. They differ from Terzaghi’s, most of all N<sub>γ</sub>.',
      'Using the total depth of the footing excavation for B, or B for D<sub>f</sub>.',
      'Forgetting the shape factors for square and circular footings.',
      'Ignoring the water table. This tool assumes it is well below the footing. A high water table reduces the effective unit weight.'
    ],
    vids: [['franke', 'bearing capacity'], ['soilmech', 'Terzaghi bearing capacity'], ['genieprep', 'bearing capacity shallow foundation']]
  });

  L('rankine', {
    what: 'Soil pushes sideways on anything that holds it back. Rankine theory gives the lateral pressure as a fraction K of the vertical stress, with different K values depending on whether the wall moves away from the soil (active), into the soil (passive), or not at all (at rest). You use it to find the force on retaining walls and the resistance in front of them.',
    how: [
      'Compute the coefficients from the friction angle: K<sub>a</sub> = (1 − sin φ′)/(1 + sin φ′), K<sub>p</sub> = 1/K<sub>a</sub>, K₀ = 1 − sin φ′. For φ′ = 30° these are 1/3, 3, and 0.5.',
      'The active pressure at depth z is K<sub>a</sub>γz, a triangle from zero at the top to K<sub>a</sub>γH at the base. Example (SI defaults): (1/3)(18)(5) = 30 kPa at the base.',
      'The force is the area of the triangle: P<sub>a</sub> = ½K<sub>a</sub>γH² = 0.5(1/3)(18)(5²) = 75 kN per meter of wall, acting at H/3 = 1.67 m above the base.',
      'A uniform surcharge q adds a rectangle of pressure K<sub>a</sub>q, with force K<sub>a</sub>qH acting at H/2.',
      'Combine the parts by taking moments about the base to find where the total force acts.'
    ],
    why: 'When a wall moves away from the soil, the horizontal stress drops until the soil reaches shear failure. On Mohr’s circle, that is the smallest horizontal stress whose circle still fits under the failure line, which gives K<sub>a</sub> = tan²(45° − φ′/2). Pushing the wall into the soil raises the horizontal stress until the circle touches the failure line from the other side, giving K<sub>p</sub>. The at-rest value from Jaky is empirical and falls between the two.',
    watch: [
      'Using the passive coefficient for the soil behind a wall that moves outward, or the active one for a basement wall that cannot move.',
      'Placing the surcharge force at H/3. The rectangle acts at mid-height.',
      'Forgetting water. Below the water table use the buoyant unit weight for the soil and add the full water pressure separately.',
      'Applying these formulas to sloping backfill, cohesive soil, or a rough wall. The tool assumes a vertical frictionless wall, level backfill, and c′ = 0.'
    ],
    vids: [['franke', 'lateral earth pressure Rankine'], ['soilmech', 'Rankine active passive earth pressure'], ['genieprep', 'lateral earth pressure retaining wall']]
  });

  L('consol', {
    what: 'When a load is placed over saturated clay, water is slowly squeezed out and the clay compresses. This is primary consolidation, and it can go on for years. This tool finds the final settlement of a clay layer from its compression indices and the change in effective stress.',
    how: [
      'Find the initial vertical effective stress σ′₀ at the middle of the clay layer, and the stress increase Δσ there from the new load.',
      'Compare σ′₀ with the preconsolidation pressure σ′<sub>p</sub>. If they are equal the clay is normally consolidated. If σ′<sub>p</sub> is higher it is overconsolidated.',
      'Normally consolidated: S<sub>c</sub> = [C<sub>c</sub>H/(1 + e₀)]·log₁₀(σ′<sub>f</sub>/σ′₀), where σ′<sub>f</sub> = σ′₀ + Δσ.',
      'Example (SI defaults): H = 4 m, e₀ = 0.9, C<sub>c</sub> = 0.3, stress going from 100 to 150 kPa. S<sub>c</sub> = (0.3 × 4/1.9)·log₁₀(1.5) = 0.632(0.176) = 0.111 m, or 111 mm.',
      'Overconsolidated: use C<sub>r</sub> for the part of the stress change below σ′<sub>p</sub> and C<sub>c</sub> for the part above it.'
    ],
    why: 'In a lab consolidation test, void ratio plots as a straight line against the log of effective stress. The slope is C<sub>c</sub> for stresses the clay has never felt before and the much flatter C<sub>r</sub> for stresses it has already carried. Settlement is the change in void ratio converted to a change in thickness, Δe/(1 + e₀) times H. The log term is why doubling the stress on a lightly loaded clay causes as much settlement as doubling it on a heavily loaded one.',
    watch: [
      'Using total stress in place of effective stress for σ′₀.',
      'Using the natural log. The indices are defined with log base 10.',
      'Using C<sub>c</sub> for the whole stress change in an overconsolidated clay. That can overstate settlement several times over.',
      'Taking stresses at the top of the layer. Use mid-depth, or split a thick layer into sublayers.'
    ],
    vids: [['franke', 'consolidation settlement'], ['dra', 'consolidation settlement'], ['genieprep', 'consolidation settlement clay']]
  });

  L('ssd', {
    what: 'Stopping sight distance is how far a driver needs to see ahead in order to notice a hazard and brake to a stop before reaching it. It is the basic safety control in highway geometric design. Crest curves, horizontal curves, and intersections are all checked against it.',
    how: [
      'Convert the design speed to m/s or ft/s. Example (SI defaults): 100 km/h = 27.8 m/s.',
      'Reaction distance is speed times perception-reaction time: 27.8(2.5) = 69.4 m.',
      'Braking distance on a level road is V²/(2a): 27.8²/(2 × 3.4) = 113.5 m.',
      'On a grade, replace a with g(a/g ± G), where G is the grade as a decimal, positive uphill.',
      'Add the two parts: SSD = 69.4 + 113.5 = 182.9 m. Design tables round this up.'
    ],
    why: 'The vehicle keeps moving at full speed while the driver sees the hazard, decides, and moves a foot to the brake, so that distance is just speed times time. Braking distance comes from constant-deceleration kinematics, or equally from setting the kinetic energy equal to the work done by the braking force. A downgrade adds a component of weight along the road that works against the brakes, which is why the grade term is added to a/g. The AASHTO defaults of 2.5 s and 3.4 m/s² (11.2 ft/s²) are chosen so most drivers and vehicles can meet them on wet pavement.',
    watch: [
      'Putting mph or km/h straight into V²/(2a). Convert speed first, or use the 1.47 and 30 (US) or 0.278 and 254 (SI) forms.',
      'Getting the grade sign backward. Downhill is negative and makes the distance longer.',
      'Entering grade as a percent in the hand formula. Use a decimal.',
      'Expecting an exact match with AASHTO tables, which are rounded up.'
    ],
    vids: [['ce355', 'stopping sight distance'], ['genieprep', 'stopping sight distance'], ['mastercivil', 'stopping sight distance']]
  });

  L('hcurve', {
    what: 'A horizontal curve is the circular arc that joins two straight sections (tangents) of a road or rail line. This tool computes the standard parts of a simple curve and the stations where the curve begins (PC) and ends (PT). Designers and surveyors use these to draw and stake the alignment.',
    how: [
      'Start with the radius R and the deflection angle Δ between the tangents at the PI.',
      'Tangent length: T = R·tan(Δ/2). Example (SI defaults): 300·tan(20°) = 109.19 m.',
      'Curve length: L = πRΔ/180 = π(300)(40)/180 = 209.44 m.',
      'Stations: PC = PI − T = 1500 − 109.19 = 1390.81 m, and PT = PC + L = 1600.25 m.',
      'Other parts as needed: long chord LC = 2R·sin(Δ/2) = 205.21 m, external E = R[sec(Δ/2) − 1] = 19.25 m, middle ordinate M = R[1 − cos(Δ/2)] = 18.09 m.'
    ],
    why: 'Everything comes from the geometry of a circle and two tangent lines. The radii to the PC and PT are perpendicular to the tangents, so the central angle equals the deflection angle Δ. The line from the center to the PI splits that angle in half and forms two right triangles with legs R and T, which gives T = R·tan(Δ/2). Arc length is radius times angle in radians. Stationing runs along the route, so the PT is the PC plus the arc length, not the PI plus T.',
    watch: [
      'Computing PT as PI + T. Stations follow the curve, so PT = PC + L.',
      'Using Δ in degrees in L = RΔ. Convert to radians or use πRΔ/180.',
      'Using the full angle Δ where the formula needs Δ/2.',
      'Mixing the arc and chord definitions of degree of curve. This tool reports the arc definition.'
    ],
    vids: [['cahill', 'horizontal curve'], ['genieprep', 'horizontal curve'], ['ce355', 'horizontal curves']]
  });

  L('minradius', {
    what: 'A vehicle on a curve needs a sideways force to keep turning. That force comes from banking the road (superelevation) and from tire friction. This tool finds the sharpest curve a vehicle can take at the design speed with a given superelevation and side friction factor.',
    how: [
      'Choose the maximum superelevation e for the facility and the side friction factor f for the design speed.',
      'Convert e to a decimal. Example (SI defaults): 6% is 0.06, and f = 0.12, so e + f = 0.18.',
      'Apply R<sub>min</sub> = V²/[g(e + f)] with V in m/s or ft/s. At 100 km/h (27.8 m/s): 27.8²/(9.81 × 0.18) = 437 m.',
      'The shortcut forms give the same answer: R = V²/[127(e + f)] with V in km/h, or V²/[15(e + f)] with V in mph.'
    ],
    why: 'Going around a curve takes a centripetal acceleration of V²/R. On a banked road, part of that comes from the component of the vehicle’s weight pointing toward the center and the rest from side friction at the tires. Writing the force balance and dropping a small product term gives e + f = V²/(gR). The side friction factor used in design is well below what tires can actually deliver, because it is set by driver comfort and a margin for wet pavement.',
    watch: [
      'Using e as a percent in the formula.',
      'Using the friction coefficient from stopping calculations. Side friction factors are much smaller and drop as speed rises.',
      'Mixing the 15 and 127 constants between unit systems.',
      'Treating R<sub>min</sub> as a target. It is a limit, and larger radii are better where the site allows.'
    ],
    vids: [['ce355', 'horizontal curves superelevation'], ['genieprep', 'superelevation minimum radius'], ['mastercivil', 'minimum radius horizontal curve']]
  });

  L('vcurve', {
    what: 'A vertical curve is the parabola that smooths the change from one road grade to another. Crest curves go over hills and sag curves go through dips. This tool finds the elevation anywhere on the curve, its start (PVC) and end (PVT), and its high or low point, which you need for drainage and clearance checks.',
    how: [
      'Locate the ends. For an equal-tangent curve the PVC is L/2 before the PVI and the PVT is L/2 after. Example (SI defaults): PVI at 1000 m and L = 200 m put the PVC at 900 m and the PVT at 1100 m.',
      'Find the PVC elevation by backing down the entering grade: y<sub>PVC</sub> = 100 − 0.02(100) = 98 m.',
      'Elevation at distance x from the PVC: y = y<sub>PVC</sub> + g₁x + (g₂ − g₁)x²/(2L), with grades as decimals.',
      'At station 950 m, x = 50 m: y = 98 + 0.02(50) + (−0.05)(50²)/400 = 98 + 1 − 0.3125 = 98.69 m.',
      'The high or low point is where the slope is zero: x = −g₁L/(g₂ − g₁) = 0.02(200)/0.05 = 80 m, at station 980 m and elevation 98.8 m.'
    ],
    why: 'A parabola is used because its slope changes at a constant rate, so drivers feel a steady, gentle change in grade. That constant rate is (g₂ − g₁)/L, and integrating it twice from the PVC gives the elevation equation. Setting the slope g₁ + (g₂ − g₁)x/L to zero gives the high or low point. K = L/|A| is the length of curve per percent change in grade, and design tables give minimum K values for sight distance.',
    watch: [
      'Using grades as percents in the elevation equation while x and L are in meters or feet.',
      'Measuring x from the PVI. It is measured from the PVC.',
      'Assuming the high or low point is at the PVI or the middle of the curve. It is there only when the grades are equal and opposite.',
      'Dropping the sign of a downgrade.'
    ],
    vids: [['cahill', 'vertical curve'], ['genieprep', 'vertical curve high point'], ['mastercivil', 'vertical curve elevation']]
  });
})();
