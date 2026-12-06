// Lessons for the tools in tools-water.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('manning', {
    what: 'Manning’s equation relates the flow in an open channel to its shape, roughness, and slope when the flow is uniform (depth and velocity do not change along the channel). You use it to size ditches, canals, and storm channels, or to find the normal depth a given flow will run at. The tool also reports the Froude number and critical depth so you can tell whether the flow is subcritical or supercritical.',
    how: [
      'Compute the geometry at the flow depth: area A = (b + zy)y, wetted perimeter P = b + 2y√(1 + z²), and hydraulic radius R = A/P.',
      'Example (SI defaults): b = 3 m, z = 2, y = 1.2 m gives A = (3 + 2.4)(1.2) = 6.48 m², P = 8.37 m, R = 0.775 m.',
      'Apply Q = (1/n)·A·R<sup>2/3</sup>·S<sup>1/2</sup> (use 1.486/n in US units). With n = 0.025 and S = 0.001, Q = 6.91 m³/s and V = Q/A = 1.07 m/s.',
      'Check the regime: Fr = V/√(gA/T) with top width T = b + 2zy = 7.8 m. Here Fr = 0.37, so the flow is subcritical.',
      'If you are given Q and need the depth, the equation cannot be solved directly. Guess y, compute Q, and adjust until it matches. The tool does this by bisection.'
    ],
    why: 'In uniform flow the weight of the water pulling it down the slope is balanced by friction on the wetted boundary. That balance gives velocity proportional to √(RS), and Manning’s n with the R<sup>2/3</sup> power is the empirical fit for how boundary roughness resists the flow. The hydraulic radius appears because the driving force scales with area and the resisting force scales with wetted perimeter. Critical depth is separate from friction: it is the depth of minimum specific energy for the given flow, where Fr = 1.',
    watch: [
      'Leaving out the 1.486 factor in US units, or including it in SI.',
      'Using the top width or the bottom width in place of the wetted perimeter.',
      'Entering slope as a percent. A 0.1% slope is S = 0.001.',
      'Treating side slope z as vertical over horizontal. Here z is horizontal run per 1 vertical.'
    ],
    vids: [['hydromohsen', 'Manning equation normal depth'], ['genieprep', 'Manning equation open channel'], ['fluidmatters', 'open channel flow']]
  });

  L('pipe-manning', {
    what: 'Sewers and storm drains usually run partly full under gravity, so they behave as open channels with a circular shape. This tool applies Manning’s equation to the circular segment that is wet, and compares the result with the pipe flowing full. Designers use the ratio to full flow to check capacity and to keep velocity high enough to move solids.',
    how: [
      'Find the central angle of the wet segment: θ = 2·cos⁻¹(1 − 2y/D), in radians.',
      'Compute A = (D²/8)(θ − sin θ), P = Dθ/2, and R = A/P.',
      'Apply Q = (1/n)·A·R<sup>2/3</sup>·S<sup>1/2</sup> (1.486/n in US units).',
      'Example (SI defaults): D = 600 mm, y = 400 mm, n = 0.013, S = 0.005. Then y/D = 0.667, A = 0.200 m², R = 0.175 m, Q = 0.340 m³/s, and V = 1.70 m/s.',
      'Compare with full flow, where R = D/4: Q<sub>full</sub> = 0.434 m³/s, so the pipe carries 78% of its full capacity at two-thirds depth.'
    ],
    why: 'The physics is the same as any uniform open channel flow: gravity along the slope against boundary friction. Only the geometry changes, and a circle’s area and wetted perimeter both depend on the angle θ. Near the top of the pipe the wetted perimeter grows faster than the area, so the hydraulic radius falls. That is why discharge peaks near y/D = 0.94 and a pipe just short of full carries slightly more than a full one.',
    watch: [
      'Using θ in degrees inside θ − sin θ. The formula needs radians.',
      'Assuming a half-full pipe carries half of some other depth’s flow by simple proportion. Only at exactly half depth is Q half of Q<sub>full</sub>.',
      'Forgetting to convert diameter from mm or inches to m or ft before using Manning’s equation.'
    ],
    vids: [['hydromohsen', 'partially full pipe flow Manning'], ['genieprep', 'partially full pipe flow']]
  });

  L('darcy', {
    what: 'The Darcy-Weisbach equation gives the head lost to friction when a fluid flows through a full pipe. It works for any fluid, pipe size, and flow regime, which makes it the general method for pump sizing and pipeline design. The hard part is the friction factor f, which depends on the Reynolds number and the pipe’s relative roughness.',
    how: [
      'Find the velocity V = Q/A and the Reynolds number Re = VD/ν.',
      'Example (SI defaults): Q = 0.05 m³/s in a 200 mm pipe gives V = 1.59 m/s and Re = 317,000, so the flow is turbulent.',
      'Find f. For laminar flow (Re below 2,000) f = 64/Re. For turbulent flow read the Moody chart at Re and ε/D, or iterate the Colebrook equation. Here ε/D = 0.000225 and f = 0.0163.',
      'Compute h<sub>f</sub> = f·(L/D)·V²/(2g). For L = 300 m, h<sub>f</sub> = 3.16 m.',
      'Add minor losses h<sub>m</sub> = ΣK·V²/(2g) for fittings, valves, and entrances.'
    ],
    why: 'The form of the equation comes from dimensional analysis: wall shear stress in a pipe scales with the velocity head V²/2g, and the loss builds up in proportion to length over diameter. Everything that is hard to predict is packed into f. In laminar flow f follows exactly from the viscous velocity profile. In turbulent flow f comes from experiments on rough pipes, which the Colebrook equation and the Moody chart summarize.',
    watch: [
      'Mixing units in Re. Diameter must be in m or ft, and kinematic viscosity in m²/s or ft²/s.',
      'Confusing the Darcy friction factor with the Fanning friction factor, which is one quarter as large.',
      'Trusting f in the transitional range (Re between 2,000 and 4,000). The flow there switches between regimes.',
      'Using the nominal pipe size as the inside diameter.'
    ],
    vids: [['fluidmatters', 'Darcy Weisbach friction factor Moody chart'], ['efficient', 'pipe flow head loss'], ['genieprep', 'Darcy Weisbach head loss']]
  });

  L('hazen', {
    what: 'The Hazen-Williams equation is an empirical head loss formula for water in pressurized pipes. Water distribution engineers like it because the roughness coefficient C does not depend on the Reynolds number, so there is no iteration. It is only valid for water near room temperature in turbulent flow.',
    how: [
      'Choose C for the pipe material and age. Smoother pipes have higher C.',
      'Put the flow and dimensions in the units the formula expects: Q in m³/s and D, L in m for the SI form, or Q in cfs and D, L in ft for the US form.',
      'Compute h<sub>f</sub> = 10.67·L·Q<sup>1.852</sup> / (C<sup>1.852</sup>·D<sup>4.87</sup>) in SI (the US constant is 4.73).',
      'Example (SI defaults): Q = 0.05 m³/s, D = 0.2 m, L = 300 m, C = 130 gives h<sub>f</sub> = 3.85 m, a friction slope of 0.0128.'
    ],
    why: 'Hazen-Williams is a curve fit to measured losses in water pipes, not a derivation from first principles. The exponent 1.852 on Q is close to the 2 in Darcy-Weisbach because both describe turbulent friction. Because C lumps roughness and viscosity effects into one number, the fit breaks down for other fluids, very small pipes, and unusual velocities. For the default pipe it gives 3.85 m where Darcy-Weisbach gives 3.16 m, which shows how much the result depends on the C you pick.',
    watch: [
      'Using the SI constant with US units or the reverse. The constant depends on the unit system.',
      'Entering diameter in mm or inches in the hand formula.',
      'Applying it to fluids other than water, or to laminar flow.',
      'Using a new-pipe C for an old pipe. C drops as pipes corrode and scale.'
    ],
    vids: [['genieprep', 'Hazen Williams head loss'], ['directhub', 'Hazen Williams']]
  });

  L('hydrostatic', {
    what: 'Water at rest pushes on every submerged surface with a pressure that grows with depth. This tool finds the total force on a flat gate or wall and the point where that force acts, called the center of pressure. You need both to design gates, tank walls, and dams, and to find hinge and latch forces.',
    how: [
      'Find the vertical depth to the centroid of the surface, h<sub>c</sub>. For a surface at angle θ from horizontal, h<sub>c</sub> = depth to top edge + (length/2)·sin θ.',
      'The force is the pressure at the centroid times the area: F = γ·h<sub>c</sub>·A.',
      'Example (SI defaults): a vertical gate 2 m wide and 3 m tall with its top 1 m below the surface has h<sub>c</sub> = 2.5 m and A = 6 m², so F = 9.81(2.5)(6) = 147 kN.',
      'Locate the force along the plane: y<sub>cp</sub> = y<sub>c</sub> + I<sub>c</sub>/(y<sub>c</sub>·A), where y = h/sin θ. Here I<sub>c</sub> = 2(3³)/12 = 4.5 m⁴, so the force acts 4.5/(2.5 × 6) = 0.3 m below the centroid, at a depth of 2.8 m.'
    ],
    why: 'Pressure in a still fluid is p = γh, so it varies linearly over the surface. Integrating that pressure over the area gives a force equal to the pressure at the centroid times the area. The force does not act at the centroid because the deeper part of the surface carries more pressure. Taking moments of the pressure distribution brings in the second moment of area, which is where the I<sub>c</sub>/(y<sub>c</sub>A) offset comes from.',
    watch: [
      'Placing the force at the centroid. The center of pressure is always below it on a non-horizontal surface.',
      'Mixing vertical depths h with distances y along an inclined plane.',
      'Using I about the wrong axis. I<sub>c</sub> is about the horizontal axis through the centroid of the surface.',
      'Adding atmospheric pressure when it acts on both sides of the gate. Use gauge pressure.'
    ],
    vids: [['fluidmatters', 'hydrostatic force on plane surface'], ['jhanson', 'hydrostatic force submerged surface'], ['vanbiezen', 'fluid statics force on a gate']]
  });

  L('weir', {
    what: 'Weirs and orifices are openings with a known relation between the upstream water level and the flow. Measure the head and you know the discharge. They are used for flow measurement in channels and for outlet structures on detention ponds and tanks.',
    how: [
      'Measure the head H above the weir crest (or above the center of the orifice), far enough upstream to avoid the drawdown near the opening.',
      'Pick the formula. Rectangular weir: Q = (2/3)·C<sub>d</sub>·√(2g)·L·H<sup>3/2</sup>. V-notch: Q = (8/15)·C<sub>d</sub>·√(2g)·tan(θ/2)·H<sup>5/2</sup>. Orifice: Q = C<sub>d</sub>·A·√(2gH).',
      'Example (SI defaults): a rectangular weir with L = 2 m, H = 0.3 m, C<sub>d</sub> = 0.62 gives Q = (2/3)(0.62)(4.43)(2)(0.3<sup>1.5</sup>) = 0.60 m³/s.',
      'Use a discharge coefficient that fits the device. The tool’s notes give about 0.62 for a sharp-crested rectangular weir or sharp-edged orifice and about 0.58 for a 90° V-notch.'
    ],
    why: 'Each formula starts from Bernoulli’s equation: water falling through a head h leaves with velocity √(2gh). For an orifice the head is nearly the same across the opening, so Q is area times that velocity. For a weir the head varies from zero at the surface to H at the crest, and integrating the velocity over the opening gives the H<sup>3/2</sup> or H<sup>5/2</sup> power. Real flow contracts and loses a little energy, and C<sub>d</sub> corrects for that.',
    watch: [
      'Measuring H at the crest, where the surface has already dropped.',
      'Using the full notch angle in the tangent. The formula uses θ/2.',
      'Applying the orifice formula when the opening is not fully submerged on the upstream side. It then acts as a weir.',
      'Ignoring end contractions or approach velocity when they matter. This rectangular form leaves both out.'
    ],
    vids: [['genieprep', 'weir flow'], ['fluidmatters', 'orifice flow Bernoulli'], ['practical', 'weir']]
  });

  L('jump', {
    what: 'A hydraulic jump is the sudden rise in water surface where fast, shallow (supercritical) flow changes to slow, deep (subcritical) flow. It dissipates a lot of energy, so engineers force jumps to form in stilling basins below spillways and gates to protect the channel from erosion. This tool finds the depth after the jump and the energy lost.',
    how: [
      'Compute the upstream Froude number Fr₁ = V₁/√(g·y₁). A jump needs Fr₁ greater than 1.',
      'Example (SI defaults): y₁ = 0.5 m and V₁ = 8 m/s give Fr₁ = 8/√(9.81 × 0.5) = 3.61.',
      'Find the sequent depth: y₂ = (y₁/2)[√(1 + 8Fr₁²) − 1] = 2.32 m.',
      'Use continuity for the downstream velocity: V₂ = V₁y₁/y₂ = 1.73 m/s.',
      'Compute the energy loss h<sub>L</sub> = (y₂ − y₁)³/(4y₁y₂) = 1.29 m, about 34% of the upstream specific energy.'
    ],
    why: 'Energy is not conserved across a jump because turbulence turns it into heat, so the energy equation cannot give y₂. Momentum is conserved, since the only horizontal forces on a short jump in a flat rectangular channel are the hydrostatic forces at each end. Setting the change in momentum flux equal to the difference in hydrostatic force, together with continuity, gives the sequent depth equation. The energy loss then comes from comparing specific energy before and after.',
    watch: [
      'Using the energy equation across the jump. Use momentum to get y₂, then energy to get the loss.',
      'Applying the formula to a non-rectangular or sloping channel. It assumes a horizontal rectangular channel with no bed friction.',
      'Computing the Froude number with the downstream depth.',
      'Expecting a jump when Fr₁ is 1 or less.'
    ],
    vids: [['fluidmatters', 'hydraulic jump'], ['genieprep', 'hydraulic jump'], ['practical', 'hydraulic jump']]
  });

  L('pump', {
    what: 'A pump adds energy to water. The water power is the rate at which that energy reaches the fluid, and the brake power is what the motor must deliver to the pump shaft once losses inside the pump are counted. You need the brake power to select a motor and estimate energy cost.',
    how: [
      'Find the total dynamic head H the pump must supply: static lift plus friction and minor losses, plus any pressure or velocity head difference.',
      'Compute the water power P = γ·Q·H.',
      'Example (SI defaults): Q = 0.1 m³/s, H = 30 m, γ = 9.81 kN/m³ gives P = 9.81(0.1)(30) = 29.4 kW.',
      'Divide by efficiency as a decimal to get brake power: 29.4/0.75 = 39.2 kW.',
      'In US units, hp = γQH/(550η) with γ in lb/ft³, Q in cfs, and H in ft.'
    ],
    why: 'Head is energy per unit weight of fluid, and γQ is the weight of fluid passing per second. Multiplying them gives energy per second, which is power. No pump is perfect: friction, leakage, and turbulence inside the casing waste part of the shaft power, so the shaft must supply more than the water receives. Efficiency is the ratio of the two.',
    watch: [
      'Multiplying by efficiency when you should divide. Brake power is always larger than water power.',
      'Leaving out the 550 ft·lb/s per horsepower conversion in US units.',
      'Using only the static lift for H and forgetting friction losses.',
      'Confusing pump efficiency with motor efficiency. Electrical input is larger again.'
    ],
    vids: [['genieprep', 'pump power'], ['fluidmatters', 'pump head and power energy equation'], ['directhub', 'pump power efficiency']]
  });

  L('rational', {
    what: 'The rational method estimates the peak runoff rate from a small drainage area during a storm. It is the standard way to size storm drain inlets, pipes, and small culverts. It gives a peak flow only, not a hydrograph or a volume.',
    how: [
      'Find the time of concentration t<sub>c</sub>, the time for runoff from the farthest point to reach the outlet.',
      'Read the rainfall intensity i from the local intensity-duration-frequency curve for a duration equal to t<sub>c</sub> and the design return period.',
      'Choose the runoff coefficient C for the land cover. For mixed cover, use an area-weighted average.',
      'Compute Q = C·i·A. In US units i is in in/hr, A in acres, and Q in cfs. In SI, Q = C·i·A/360 with i in mm/hr, A in hectares, and Q in m³/s.',
      'Example (SI defaults): C = 0.6, i = 50 mm/hr, A = 10 ha gives Q = 0.6(50)(10)/360 = 0.83 m³/s.'
    ],
    why: 'If rain falls at a steady rate for at least the time of concentration, the whole area contributes at the outlet at once and outflow reaches a steady rate. That rate is the rainfall rate times the area, reduced by C for the share that soaks in or is stored. A storm lasting exactly t<sub>c</sub> is the critical one because shorter storms do not bring the whole area into play and longer storms have lower intensity. The US formula needs no conversion factor because 1 acre·in/hr happens to be about 1 cfs (1.008 exactly).',
    watch: [
      'Using an intensity for the wrong duration. The duration must equal t<sub>c</sub>.',
      'Averaging C values without weighting by area.',
      'Applying the method to large watersheds. The tool’s notes give a usual limit of about 80 ha (200 acres).',
      'Forgetting the 360 in SI units.'
    ],
    vids: [['clearcreek', 'rational method'], ['hydromohsen', 'rational method peak discharge'], ['genieprep', 'rational method']]
  });

  L('kirpich', {
    what: 'Time of concentration is how long runoff takes to travel from the hydraulically farthest point of a watershed to its outlet. The rational method needs it to pick the design rainfall intensity. The Kirpich equation estimates it from the flow path length and slope alone.',
    how: [
      'Measure the length L of the longest flow path from the divide to the outlet.',
      'Compute the average slope S as the elevation drop divided by L, as a decimal.',
      'Apply t<sub>c</sub> = 0.0195·L<sup>0.77</sup>·S<sup>−0.385</sup> with L in m, or 0.0078·L<sup>0.77</sup>·S<sup>−0.385</sup> with L in ft. The result is in minutes.',
      'Example (SI defaults): L = 600 m and S = 0.02 give t<sub>c</sub> = 12.1 minutes.',
      'Use that duration to read the rainfall intensity for the rational method.'
    ],
    why: 'Kirpich is an empirical fit to measured travel times on small agricultural watersheds with well-defined channels. The form makes sense physically: longer paths take more time, and steeper slopes move water faster. Because it is a regression and not a derivation, it is only as good as the match between your site and the watersheds it was built on. Some references apply multipliers for overland flow on paved or grassed surfaces.',
    watch: [
      'Entering slope in percent. Use m/m or ft/ft.',
      'Using the SI constant with length in feet, or the reverse.',
      'Reading the answer as hours. The equation gives minutes.',
      'Applying it to urban sites with pipes and gutters without checking whether another method fits better.'
    ],
    vids: [['hydromohsen', 'time of concentration Kirpich'], ['clearcreek', 'time of concentration']]
  });

  L('scs', {
    what: 'The SCS (now NRCS) curve number method turns a storm’s rainfall depth into a runoff depth. A single number, CN, describes how readily the land sheds water, based on soil type, cover, and moisture. It is the usual starting point for runoff volumes and hydrographs on small and mid-size watersheds.',
    how: [
      'Pick the curve number from soil group and land cover tables. Higher CN means more runoff.',
      'Compute the potential maximum retention: S = 25,400/CN − 254 in mm, or 1000/CN − 10 in inches.',
      'The initial abstraction is I<sub>a</sub> = 0.2S. If rainfall P does not exceed it, there is no runoff.',
      'Otherwise Q = (P − 0.2S)²/(P + 0.8S).',
      'Example (SI defaults): P = 100 mm and CN = 75 give S = 84.7 mm, I<sub>a</sub> = 16.9 mm, and Q = (100 − 16.9)²/(100 + 67.7) = 41.1 mm, about 41% of the rain. Multiply by the watershed area for runoff volume.'
    ],
    why: 'The method assumes that, after an initial loss to interception and wetting, the ratio of actual retention to potential retention equals the ratio of actual runoff to potential runoff. Combining that with a water balance gives the runoff equation. The 0.2 factor for initial abstraction and the mapping of S onto a 0 to 100 curve number scale are empirical choices from field data. This is why runoff is a growing share of rainfall as storms get larger: the ground’s capacity fills up.',
    watch: [
      'Mixing units: use the inch form of S with P in inches and the mm form with P in mm.',
      'Applying the equation when P is less than 0.2S. Runoff is zero there, not a small positive number.',
      'Averaging runoff depths when you should weight the curve numbers by area, or the reverse, without checking what your course expects.',
      'Treating Q as a flow rate. It is a depth over the watershed.'
    ],
    vids: [['merwade', 'SCS curve number'], ['hydromohsen', 'SCS curve number runoff'], ['clearcreek', 'SCS runoff curve number']]
  });
})();
