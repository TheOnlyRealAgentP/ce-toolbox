// Lessons for the tools in tools-water2.js.
// Worked numbers use the SI example values unless a step says otherwise.
(function () {
  'use strict';
  const L = CE.learn;

  L('wr-energy', {
    what: 'The energy equation tracks the head (energy per unit weight) of a flowing fluid between two points. Head comes in three forms: pressure head p/γ, velocity head V²/2g, and elevation z. Pumps add head, turbines and friction remove it. You use it to find an unknown pressure, the pump head a system needs, or the head lost in a pipe.',
    how: [
      'Pick point 1 upstream and point 2 downstream. Good choices are places where you know the most, such as a reservoir surface (p = 0 gauge, V ≈ 0).',
      'Write the total head at point 1: p₁/γ + V₁²/2g + z₁. SI example: 200/9.81 + 2²/(2·9.81) + 0 = 20.39 + 0.20 + 0 = 20.59 m.',
      'Add the pump head and subtract the turbine head and the head loss: 20.59 + 20 − 0 − 4 = 36.59 m. That is the total head at point 2.',
      'Subtract the velocity head and elevation at point 2 to leave the pressure head: 36.59 − 0.46 − 5 = 31.13 m.',
      'Convert to pressure: p₂ = γ·(31.13 m) = 305.4 kPa.'
    ],
    why: 'This is conservation of energy for steady, incompressible flow, divided through by weight so every term is a length. Bernoulli’s equation is the special case with no pump, no turbine, and no loss. Real fluids lose mechanical energy to friction, so the head loss term always takes head away in the direction of flow.',
    watch: [
      'Putting the pump head on the wrong side. A pump adds to the upstream side; losses and turbines sit on the downstream side.',
      'Mixing gauge and absolute pressure between the two points.',
      'Forgetting to convert pressure to head (divide by γ) before adding it to elevations.',
      'Using the reservoir’s tiny surface velocity as if it were the pipe velocity. At a large free surface, V is taken as zero.'
    ],
    vids: [['fluidmatters', 'energy equation pump head loss'], ['vanbiezen', 'Bernoulli equation'], ['efficient', 'Bernoulli equation']]
  });

  L('wr-manometer', {
    what: 'A manometer measures pressure by balancing it against a column of liquid. Pressure head is the height of fluid a pressure could support, h = p/γ. You need this to read lab gauges, to convert between pressure and head, and to work any hydrostatics problem with stacked fluids.',
    how: [
      'For pressure to head, divide the pressure by the unit weight of the fluid. SI example: 50 kPa of water gives 50/9.81 = 5.10 m of water.',
      'The same pressure in a heavier fluid stands lower. In mercury (SG 13.6) it is 5.10/13.6 = 0.375 m, or about 375 mm.',
      'For a U-tube, start at the open end where p = 0 gauge and walk through the fluid to the pipe. Add γ·h when you go down and subtract it when you go up.',
      'Use the rule that pressure is the same at equal elevations in the same connected fluid to jump across the bottom of the U.',
      'For a differential manometer between two taps at the same level, the pipe fluid columns partly cancel, which leaves p<sub>A</sub> − p<sub>B</sub> = γ<sub>w</sub>·h·(SG<sub>m</sub> − SG).'
    ],
    why: 'In a fluid at rest, pressure changes only with depth: dp/dz = −γ. A column of height h therefore weighs γ·h per unit area, and that weight is what balances the pressure. Mercury is used as a gauge fluid because its high density keeps the column short.',
    watch: [
      'Using SG<sub>m</sub> alone in a differential manometer. The pipe fluid fills the legs above the gauge fluid, so the factor is (SG<sub>m</sub> − SG).',
      'Sign errors when walking through the tube. Down adds pressure, up subtracts.',
      'Entering millimetres of deflection as metres.'
    ],
    vids: [['fluidmatters', 'manometer'], ['vanbiezen', 'manometer pressure'], ['lessboring', 'manometer']]
  });

  L('wr-buoyancy', {
    what: 'A submerged or floating body is pushed up by a force equal to the weight of the fluid it displaces. This tool finds that force and the apparent weight of a sunk object, or the draft and roll stability of a box-shaped barge. You need it for floating structures, pipelines that could float, and uplift on buried tanks.',
    how: [
      'Find the displaced volume. A fully submerged object displaces its own volume.',
      'Multiply by the unit weight of the fluid. SI example: 9.81 kN/m³ × 0.02 m³ = 0.196 kN = 196.2 N.',
      'Apparent weight is the weight in air minus the buoyant force: 500 − 196.2 = 303.8 N. It is positive, so the object sinks.',
      'Specific gravity of the object is weight divided by the weight of an equal volume of water: 500/196.2 = 2.55.',
      'For a barge, set weight equal to buoyancy to get the draft d = W/(γ·L·B). Then check GM = KB + BM − KG with KB = d/2 and BM = B²/(12d). A positive GM means it rights itself.'
    ],
    why: 'Pressure increases with depth, so the upward pressure force on the bottom of a body is larger than the downward force on its top. The net result is exactly the weight of the displaced fluid (Archimedes’ principle). A floating body is stable when tilting it moves the center of buoyancy sideways far enough to produce a righting moment, which is what a positive metacentric height GM measures.',
    watch: [
      'Using the object’s density to find the buoyant force. Buoyancy depends on the fluid’s unit weight and the displaced volume only.',
      'For a floating body, using the full volume. Only the part below the waterline displaces fluid.',
      'Measuring KG from the waterline. KB, BM, and KG are all measured from the keel.'
    ],
    vids: [['fluidmatters', 'buoyancy'], ['vanbiezen', 'buoyancy Archimedes principle'], ['genieprep', 'buoyancy']]
  });

  L('wr-bend', {
    what: 'When a pipe turns or narrows, the fluid changes momentum and pushes on the fitting. This tool finds that force so you can size a thrust block, anchor, or restrained joint. The same method gives the force on a nozzle.',
    how: [
      'Draw a control volume around the fitting. Take x along the inlet flow.',
      'Get the velocities from continuity, V = Q/A. SI example: Q = 0.2 m³/s through 300 mm and 200 mm gives V₁ = 2.83 m/s and V₂ = 6.37 m/s.',
      'Get the outlet pressure. With no losses, Bernoulli gives p₂ = 133.7 kPa from p₁ = 150 kPa. For a free jet, p₂ = 0 gauge.',
      'Apply the momentum equation in each direction: sum of forces on the fluid = ρQ(V<sub>out</sub> − V<sub>in</sub>). Pressure forces act inward on the control volume at each opening.',
      'For the 90° bend: F<sub>x</sub> = p₁A₁ + ρQV₁ = 10,603 + 566 = 11,169 N, and F<sub>y</sub> = −(p₂A₂ + ρQV₂) = −5,475 N. The resultant is 12,438 N.'
    ],
    why: 'This is Newton’s second law for a control volume: the net force on the fluid equals the rate at which momentum leaves minus the rate at which it enters. The fitting pushes on the fluid to turn it, and the fluid pushes back with an equal and opposite force. Pressure usually supplies most of the force in water mains, which is why a bend needs restraint even at low velocity.',
    watch: [
      'Leaving out the pressure forces and keeping only ρQV. In pressurized pipes the pressure terms dominate.',
      'Confusing the force on the fluid with the force on the fitting. They have opposite signs.',
      'Using absolute pressure. Atmospheric pressure acts on the outside of the fitting too, so use gauge.',
      'Treating velocity as a scalar. Resolve each velocity into x and y components before subtracting.'
    ],
    vids: [['fluidmatters', 'linear momentum equation pipe bend'], ['cimbala', 'momentum equation control volume'], ['lessboring', 'linear momentum pipe bend']]
  });

  L('wr-pipes', {
    what: 'Pipes in series carry the same flow one after another, and their head losses add. Pipes in parallel share the flow between two junctions, and each has the same head loss. You need this to simplify a system to an equivalent pipe or to find how flow splits between branches.',
    how: [
      'Write each pipe’s loss as h<sub>f</sub> = K·Q<sup>n</sup>. With Darcy-Weisbach, K = 8fL/(π²gD⁵) and n = 2.',
      'Series: the flow is the same in each pipe, so add the losses: h<sub>f</sub> = ΣK<sub>i</sub>·Q<sup>n</sup>.',
      'Parallel: the head loss is the same in each pipe. Solve each pipe for Q<sub>i</sub> = (h<sub>f</sub>/K<sub>i</sub>)<sup>1/n</sup> and require the flows to add up to the total.',
      'SI example, parallel with Darcy-Weisbach: 0.15 m³/s into a 300 m, 200 mm pipe (f = 0.020) and a 450 m, 250 mm pipe (f = 0.018). The common head loss is 5.56 m.',
      'The split is 0.060 m³/s in pipe 1 and 0.090 m³/s in pipe 2. Check that they sum to 0.15.'
    ],
    why: 'Continuity says flow in equals flow out at a junction. Energy says there is only one value of head at each junction, so every path between the same two junctions must lose the same head. These two rules are the same ones that govern resistors in an electric circuit, except that head loss grows with roughly the square of flow instead of in direct proportion.',
    watch: [
      'Adding head losses of parallel pipes. In parallel the losses are equal, and the flows add.',
      'Splitting flow in proportion to pipe area. The split depends on K, which changes with D⁵ and L.',
      'Mixing Hazen-Williams C and Darcy f in one calculation.',
      'Entering diameter in mm into a formula that expects metres.'
    ],
    vids: [['fluidmatters', 'pipes in series and parallel'], ['genieprep', 'parallel pipes flow'], ['vanbiezen', 'pipes in parallel head loss']]
  });

  L('wr-hardycross', {
    what: 'The Hardy Cross method finds the flow in every pipe of a looped water network. You guess flows that balance at each junction, then correct them loop by loop until the head losses around every loop add to zero. It is the classic hand method for distribution systems and the idea behind network software.',
    how: [
      'Sketch the network, number the pipes, and choose a positive direction for each.',
      'Assume a flow in every pipe so that inflow equals outflow at each junction.',
      'For each loop, compute h<sub>L</sub> = K·Q·|Q|<sup>n−1</sup> for each pipe, with clockwise flow positive. Sum the losses around the loop.',
      'Compute the correction ΔQ = −Σh<sub>L</sub> / Σ(n·|h<sub>L</sub>/Q|) and add it to every pipe in the loop. A pipe shared by two loops gets both corrections, with opposite signs.',
      'Repeat until the corrections are small. In the default example (a square with a diagonal, 1.0 in at A), the flows settle at 0.379, 0.179, 0.282, 0.161, and 0.339 in pipes 1 to 5 after 18 passes, and both loop sums are zero.'
    ],
    why: 'Head is a single value at each junction, so the head changes around any closed loop must sum to zero. The correction formula is one step of Newton’s method applied to that loop equation: the numerator is how far the loop is from balance, and the denominator is the slope of head loss with respect to flow. Adding the same ΔQ to every pipe in a loop keeps continuity intact at each junction.',
    watch: [
      'Starting with flows that do not satisfy continuity. The method never repairs that.',
      'Losing the sign of the flow. Use Q·|Q|<sup>n−1</sup>, not Q<sup>n</sup>, so that counterclockwise flow gives a negative loss.',
      'Forgetting that a shared pipe has opposite signs in its two loops.',
      'Stopping after one pass. One correction rarely balances the network.'
    ],
    vids: [['genieprep', 'Hardy Cross method'], ['directhub', 'Hardy Cross pipe network'], ['fluidmatters', 'pipe networks']]
  });

  L('wr-pumpsys', {
    what: 'A pump does not deliver a fixed flow. It runs where its head-flow curve crosses the system curve, which is the head the piping demands at each flow. This tool finds that operating point for one pump or for identical pumps in parallel or series.',
    how: [
      'Fit the pump curve H = a − bQ² to points from the manufacturer’s curve. The SI example points give H = 40 − 2,000Q².',
      'Build the system curve H = H<sub>static</sub> + KQ². Find K from a known loss: 8 m at 0.08 m³/s gives K = 8/0.08² = 1,250.',
      'Set pump head equal to system head and solve: Q = √[(40 − 10)/(2,000 + 1,250)] = 0.096 m³/s.',
      'Put Q back into either curve to get the head: H = 21.5 m. The water power is γQH = 20.3 kW.',
      'For n pumps in parallel, each carries Q/n, so the combined curve is H = a − b(Q/n)². For n in series, the heads add: H = n(a − bQ²).'
    ],
    why: 'At steady state the head the pump adds must equal the head the system uses, which is the static lift plus friction. Friction loss grows with about Q² in turbulent flow, so the system curve rises while the pump curve falls, and they cross at one point. Adding a second pump in parallel does not double the flow, because the higher flow raises the friction loss and pushes each pump back along its curve.',
    watch: [
      'Assuming two pumps in parallel give twice the flow. Read the new intersection instead.',
      'Leaving the static head out of the system curve.',
      'Reading the operating point off the pump curve alone at the “rated” flow.',
      'Using flow units in the curve fit that differ from the units of the known system flow.'
    ],
    vids: [['fluidmatters', 'pump and system curve operating point'], ['genieprep', 'pump system curve'], ['practical', 'how do pumps work']]
  });

  L('wr-npsh', {
    what: 'Net positive suction head available (NPSH<sub>A</sub>) is how far the absolute head at the pump inlet sits above the liquid’s vapor pressure. If it drops below the pump’s required NPSH, the liquid boils at the impeller and the pump cavitates. You check it whenever a pump lifts water from below or has a long suction line.',
    how: [
      'Start with the absolute pressure on the supply surface and subtract the vapor pressure, then convert to head. SI example: (101.3 − 2.34)/9.81 = 10.09 m.',
      'Add the height of the supply surface above the pump. For a 3 m lift this is −3 m.',
      'Subtract the suction line head loss, here 1 m. NPSH<sub>A</sub> = 10.09 − 3 − 1 = 6.09 m.',
      'Compare with the pump’s required NPSH from the manufacturer. Here 6.09 − 3 = 3.09 m of margin, so the pump is safe from cavitation.'
    ],
    why: 'This is the energy equation written from the supply surface to the pump inlet in absolute terms. Liquid turns to vapor when its pressure falls to the vapor pressure, and the lowest pressure in the system is just inside the impeller eye. The pump’s required NPSH covers that extra internal drop, which is why the inlet needs a margin above vapor pressure and not just a positive pressure.',
    watch: [
      'Using gauge pressure. NPSH needs absolute pressure, so an open tank starts at atmospheric, not zero.',
      'Getting the sign of the static term wrong. A suction lift subtracts; a flooded suction adds.',
      'Forgetting that vapor pressure rises fast with temperature and atmospheric pressure falls with altitude.'
    ],
    vids: [['genieprep', 'NPSH net positive suction head'], ['fluidmatters', 'cavitation NPSH'], ['learncheme', 'net positive suction head']]
  });

  L('wr-affinity', {
    what: 'The affinity laws predict how a pump’s flow, head, and power change when you change its speed or impeller diameter. You use them to estimate a new operating condition without a new pump curve, for example with a variable speed drive or a trimmed impeller.',
    how: [
      'Compute the speed ratio and diameter ratio. SI example: 1,450/1,750 = 0.829, with the diameter unchanged.',
      'Flow scales with the speed ratio: Q₂ = 0.1 × 0.829 = 0.083 m³/s.',
      'Head scales with the ratio squared: H₂ = 30 × 0.829² = 20.6 m.',
      'Power scales with the ratio cubed: P₂ = 40 × 0.829³ = 22.8 kW.',
      'For a diameter change, pick the right form. Geometrically similar pumps use D³, D², and D⁵. A trimmed impeller in the same casing uses D, D², and D³, which is an approximation for small trims.'
    ],
    why: 'The laws come from dimensional analysis. For similar pumps running at matching points, flow goes with tip speed times flow area, head goes with tip speed squared, and power is flow times head. Because power varies with the cube of speed, a small speed reduction saves a large amount of energy.',
    watch: [
      'Treating the result as the new operating point. The laws move a point on the pump curve; the pump still runs where the new curve meets the system curve.',
      'Applying the similar-pump exponents to a trimmed impeller, or the reverse.',
      'Using them across a large change, where efficiency no longer stays the same.'
    ],
    vids: [['genieprep', 'pump affinity laws'], ['fluidmatters', 'pump scaling laws'], ['directhub', 'pump affinity laws']]
  });

  L('wr-specspeed', {
    what: 'Specific speed is one number that describes the shape of a pump from its speed, flow, and head at best efficiency. Low values mean a radial (centrifugal) impeller for high head and low flow. High values mean an axial impeller for low head and high flow. You use it to pick the right type of pump for a job.',
    how: [
      'Take the speed, flow, and head at the best efficiency point.',
      'Compute N<sub>s</sub> = N·√Q / H<sup>3/4</sup> in a consistent set of units.',
      'SI example (rpm, m³/s, m): 1,750 × √0.1 / 30<sup>0.75</sup> = 43.2.',
      'In US units (rpm, gpm, ft) the same pump gives about 2,230, which is about 51.6 times the SI value.',
      'Compare with the rough US ranges in the tool: below about 4,000 is radial, 4,000 to 10,000 is mixed flow, above about 10,000 is axial. This pump is radial.'
    ],
    why: 'Specific speed comes from combining the flow and head scaling laws so that impeller diameter cancels out. What remains depends only on the shape of the pump, so all geometrically similar pumps share the same value. The common form is not dimensionless, which is why the number changes with the unit system.',
    watch: [
      'Comparing a value in one unit set with ranges given in another.',
      'Using an operating point away from best efficiency.',
      'Reading the type boundaries as exact. They are approximate.'
    ],
    vids: [['fluidmatters', 'pump specific speed'], ['genieprep', 'pump specific speed'], ['cimbala', 'pump specific speed']]
  });

  L('wr-critical', {
    what: 'Specific energy is the depth plus the velocity head, measured from the channel bed. For a given flow there is one depth, the critical depth, where specific energy is smallest and the Froude number is 1. Critical depth separates slow, deep (subcritical) flow from fast, shallow (supercritical) flow and is the control at weirs, drops, and steep-slope entrances.',
    how: [
      'For a rectangular channel, find the flow per unit width. SI example: q = 10/3 = 3.33 m²/s.',
      'Critical depth is y<sub>c</sub> = (q²/g)<sup>1/3</sup> = (3.33²/9.81)<sup>1/3</sup> = 1.04 m. The minimum specific energy is 1.5y<sub>c</sub> = 1.56 m.',
      'At any other depth, compute E = y + Q²/(2gA²). At y = 1.5 m, E = 1.75 m.',
      'Compute the Froude number, V/√(g·A/T). Here it is 0.58, which is below 1, so the flow is subcritical.',
      'The alternate depth is the other depth with the same E. For this example it is 0.75 m, on the supercritical side.',
      'For trapezoidal or circular sections, solve Q²T/(gA³) = 1 by trial, which is what the tool does by bisection.'
    ],
    why: 'Plot E against y for a fixed flow and you get a curve with a minimum. Setting dE/dy = 0 gives Q²T/(gA³) = 1, which is the same as Froude number = 1. At that point the flow velocity equals the speed of a small surface wave, so disturbances can no longer travel upstream. That is why critical sections act as controls that fix the relation between depth and discharge.',
    watch: [
      'Using the rectangular formula y<sub>c</sub> = (q²/g)<sup>1/3</sup> for a trapezoid or a pipe.',
      'Confusing alternate depths (same specific energy) with conjugate depths across a hydraulic jump (same momentum).',
      'Using depth in the Froude number for a non-rectangular section. Use the hydraulic depth A/T.'
    ],
    vids: [['fluidmatters', 'specific energy critical depth'], ['hydromohsen', 'critical depth open channel'], ['genieprep', 'critical depth specific energy']]
  });

  L('wr-gvf', {
    what: 'Gradually varied flow is steady open channel flow whose depth changes slowly along the channel, such as the backwater behind a dam or the drawdown toward a free overfall. The direct step method computes how far apart two depths are. You use it to find how far upstream a structure affects water levels.',
    how: [
      'Find normal depth y<sub>n</sub> and critical depth y<sub>c</sub>. SI example: y<sub>n</sub> = 1.21 m and y<sub>c</sub> = 0.70 m, so the slope is mild.',
      'Classify the profile from where the depth sits. A depth of 2.0 m is above both, so this is zone 1 on a mild slope: an M1 backwater curve.',
      'Split the depth range (2.0 m to 1.3 m) into equal steps. At each depth compute A, V, the specific energy E, and the friction slope S<sub>f</sub> from Manning’s equation.',
      'For each step, Δx = (E₂ − E₁)/(S₀ − S̄<sub>f</sub>), using the average friction slope of the two ends.',
      'Add the Δx values. The example profile is about 1,081 m long with 20 steps, running upstream from the control.',
      'Work upstream for subcritical profiles and downstream for supercritical ones.'
    ],
    why: 'Over a short reach, the drop in total energy equals the friction loss. Writing that balance in terms of specific energy gives dE/dx = S₀ − S<sub>f</sub>, and the direct step method is that equation applied over a finite depth step. Subcritical flow is controlled from downstream because disturbances can travel upstream in it, which sets the direction of the computation.',
    watch: [
      'Stepping all the way to normal depth. The profile only approaches it asymptotically, so the distance blows up.',
      'Computing in the wrong direction for the flow regime.',
      'Using too few steps. The average friction slope is only good over small depth changes.',
      'Forgetting the 1.486 factor (2.208 when squared) in the US form of Manning’s friction slope.'
    ],
    vids: [['hydromohsen', 'gradually varied flow direct step method'], ['fluidmatters', 'gradually varied flow'], ['genieprep', 'gradually varied flow profiles']]
  });

  L('wr-weir2', {
    what: 'Weirs and gates are structures that force a known relation between water level and discharge, so they are used to measure and control flow. This tool covers the broad-crested weir, the trapezoidal Cipolletti weir, and a sluice gate with free outflow.',
    how: [
      'Broad-crested weir: flow passes through critical depth on the crest, so Q = C<sub>d</sub>·b·(2/3)<sup>3/2</sup>·√g·H<sup>3/2</sup>. In SI with C<sub>d</sub> = 1 this is 1.705·b·H<sup>3/2</sup>.',
      'SI example: b = 2 m and H = 0.5 m give Q = 1.705 × 2 × 0.5<sup>1.5</sup> = 1.21 m³/s. The depth on the crest is 2H/3 = 0.33 m.',
      'Cipolletti weir: Q = 1.859·L·H<sup>3/2</sup> in SI, or 3.367·L·H<sup>3/2</sup> in US units.',
      'Sluice gate: Q = C<sub>d</sub>·b·a·√(2g·y₁), with C<sub>d</sub> = C<sub>c</sub>/√(1 + C<sub>c</sub>·a/y₁) and C<sub>c</sub> near 0.61 for a sharp-edged vertical gate.',
      'Measure H far enough upstream that the surface has not started to draw down.'
    ],
    why: 'Each formula is the energy equation between the upstream pool and the control section. On a broad crest the flow settles at critical depth, where depth is two thirds of the energy head, and that fixes the discharge. Under a gate the jet contracts to C<sub>c</sub> times the opening, and the energy balance between upstream and the contracted jet gives the gate formula. The coefficients cover the losses and contraction that the ideal analysis leaves out.',
    watch: [
      'Measuring head from the channel bed instead of from the weir crest.',
      'Using a coefficient from one unit system in the other. The 1.705 and 3.09 values already include √g.',
      'Applying the free-outflow gate formula when tailwater drowns the jet.',
      'Taking C<sub>d</sub> = 1 as a real value. It is the ideal case; real broad-crested weirs run lower.'
    ],
    vids: [['fluidmatters', 'weirs open channel flow'], ['genieprep', 'weir discharge'], ['practical', 'how do weirs work']]
  });

  L('wr-culvert', {
    what: 'A culvert’s capacity is limited either by how well water can get into the barrel (inlet control) or by the energy needed to push it through the barrel and out (outlet control). You compute both and the smaller flow governs. This tool handles a circular culvert and is meant for learning which control governs; its inlet control values are approximations.',
    how: [
      'Outlet control: write the full-barrel energy balance. The available head is H = HW + L·S₀ − h<sub>o</sub>, where h<sub>o</sub> is the larger of the tailwater depth and (d<sub>c</sub> + D)/2.',
      'Solve H = [1 + K<sub>e</sub> + 2g·n²L/R<sup>4/3</sup>]·V²/2g for V with R = D/4, then Q = V·A. SI example: Q = 3.91 m³/s.',
      'Inlet control: compare HW with 1.2D. Here HW/D = 2/1.2 = 1.67, so the inlet is submerged and treated as an orifice.',
      'Orifice flow: Q = C<sub>d</sub>·A·√[2g(HW − D/2)] = 0.6 × 1.131 × √(2 × 9.81 × 1.4) = 3.56 m³/s.',
      'Take the smaller value. Inlet control governs, and the capacity is 3.56 m³/s.'
    ],
    why: 'On a steep, short barrel the pipe could carry more than the entrance lets in, so the entrance geometry and headwater alone set the flow. On a long, flat, or drowned barrel, friction and exit losses use up the available head, and conditions along the whole culvert matter. Checking both and keeping the smaller flow is the same as asking which one is the bottleneck. Design practice replaces the simple orifice and critical-flow inlet estimates used here with the FHWA HDS-5 equations or nomographs.',
    watch: [
      'Computing only one control. You have to check both.',
      'Using the tailwater depth directly when it is below (d<sub>c</sub> + D)/2.',
      'Measuring headwater from the pipe crown instead of the inlet invert.',
      'Using this tool’s inlet control numbers for a final design.'
    ],
    vids: [['practical', 'culverts'], ['hydromohsen', 'culvert inlet control outlet control'], ['genieprep', 'culvert flow']]
  });

  L('wr-bestsection', {
    what: 'The best hydraulic section is the channel shape that carries the most flow for a given area, slope, and roughness. Equivalently, it has the least wetted perimeter for its area. You use it as a starting point when sizing a lined channel.',
    how: [
      'Pick the shape. A best rectangle has b = 2y. A best trapezoid has 60° sides (z = 1/√3), which is half of a hexagon. A best triangle has z = 1.',
      'Write area and hydraulic radius in terms of depth only. For the rectangle, A = 2y² and R = y/2.',
      'Substitute into Manning’s equation and solve for y.',
      'SI example: Q = 10 m³/s, n = 0.013, S = 0.001 gives y = 1.56 m and b = 2y = 3.12 m.',
      'Check: A = 4.86 m², R = 0.78 m, and V = Q/A = 2.06 m/s.'
    ],
    why: 'In Manning’s equation, flow for a fixed area goes up as the hydraulic radius A/P goes up, so you want the smallest wetted perimeter. Minimizing P for a fixed A with calculus gives the proportions above, and in each case R comes out to y/2 for the rectangle and trapezoid. The shape closest to a semicircle wins, since a semicircle has the least perimeter of all.',
    watch: [
      'Treating “best hydraulic” as “cheapest”. Excavation depth, side slope stability, freeboard, and land width often control.',
      'Using the best-section proportions with side slopes the soil cannot hold.',
      'Forgetting the 1.486 factor in US units.'
    ],
    vids: [['hydromohsen', 'best hydraulic section'], ['genieprep', 'most efficient channel section'], ['fluidmatters', 'best hydraulic cross section']]
  });

  L('wr-shear', {
    what: 'Flowing water drags on the channel bed and banks. The average boundary shear stress tells you whether the flow can move the bed material or tear up a lining. You use it to design stable channels and to choose riprap or grass linings.',
    how: [
      'Find the hydraulic radius R = A/P. For a wide channel R is close to the depth.',
      'Multiply: τ₀ = γ·R·S. SI example: 9,810 N/m³ × 1 m × 0.001 = 9.81 Pa.',
      'The shear velocity is u* = √(g·R·S) = √(9.81 × 1 × 0.001) = 0.099 m/s.',
      'Compare τ₀ with the permissible shear stress of the bed material or lining.'
    ],
    why: 'In uniform flow the water is not accelerating, so the downslope component of its weight must be balanced by friction on the boundary. Weight per unit length times slope is γ·A·S, and it is resisted over the wetted perimeter P, which gives τ₀ = γ·(A/P)·S. Shear velocity is the same stress written in velocity units, which is handy in sediment transport formulas.',
    watch: [
      'Using flow depth in a narrow channel where R is noticeably smaller than depth.',
      'Using the bed slope when the flow is not uniform. The energy slope is the correct one.',
      'Mixing kN/m³ with Pa. Use γ in N/m³ to get τ₀ in Pa.'
    ],
    vids: [['hydromohsen', 'channel shear stress tractive force'], ['fluidmatters', 'uniform flow open channel shear stress'], ['practical', 'erosion channel']]
  });

  L('wr-hammer', {
    what: 'Water hammer is the pressure surge that happens when flow in a pipe is stopped or changed quickly, as when a valve slams shut or a pump trips. The surge travels as a pressure wave at close to the speed of sound in water. You estimate it to check pipe pressure ratings and to decide whether slow-closing valves or surge protection are needed.',
    how: [
      'Find the wave speed. In a rigid pipe a = √(K/ρ), about 1,483 m/s for water. Pipe wall stretch slows it: a = √(K/ρ)/√[1 + (K/E)(D/e)].',
      'SI example: a 300 mm steel pipe with a 10 mm wall gives a = 1,286 m/s.',
      'The head rise for a sudden velocity change is ΔH = a·ΔV/g = 1,286 × 2/9.81 = 262 m. As pressure, Δp = ρ·a·ΔV = 2,572 kPa.',
      'Compute the critical time t<sub>c</sub> = 2L/a = 2 × 1,000/1,286 = 1.56 s. Any closure faster than this produces the full surge.'
    ],
    why: 'Stopping the water removes its momentum, and that takes a force, which shows up as a pressure rise (the Joukowsky equation). The water is slightly compressible and the pipe slightly elastic, so the stop does not happen everywhere at once. It spreads as a wave, reflects at the reservoir, and returns after 2L/a. If the valve is still closing when the reflected wave comes back, the relief it brings lowers the peak.',
    watch: [
      'Treating a closure of a few seconds as “slow”. Compare it with 2L/a for your pipe.',
      'Using the rigid-pipe wave speed for plastic pipe, where wall elasticity lowers it a lot.',
      'Forgetting that the surge adds to the steady operating pressure.',
      'Mixing units for K and E. Both must be in the same pressure units.'
    ],
    vids: [['practical', 'water hammer'], ['fluidmatters', 'water hammer'], ['genieprep', 'water hammer']]
  });

  L('wr-idf', {
    what: 'An intensity-duration-frequency (IDF) curve gives the average rainfall intensity for a storm of a given duration and return period at one location. An IDF equation is a fitted formula for one of those curves. You need the intensity for the rational method and for sizing storm drains and detention.',
    how: [
      'Get the coefficients a, b, and c for your location and return period from the problem or the local drainage manual.',
      'Set the duration t in minutes. For the rational method, use the time of concentration.',
      'Compute i = a/(t + b)<sup>c</sup>. SI example: 1,500/(30 + 10)<sup>0.8</sup> = 78.4 mm/hr.',
      'The rainfall depth is intensity times duration: 78.4 mm/hr × 0.5 hr = 39.2 mm.'
    ],
    why: 'Short bursts of rain are more intense than long storms, so average intensity falls as duration grows. The equation is an empirical fit to rainfall records, with one set of coefficients for each return period. It has no physical derivation, which is why the coefficients do not transfer between places.',
    watch: [
      'Using coefficients from another city or another return period. The defaults here are only an example.',
      'Entering duration in hours when the equation expects minutes.',
      'Using coefficients fitted for in/hr to get mm/hr, or the reverse.',
      'Forgetting to convert minutes to hours when turning intensity into depth.'
    ],
    vids: [['hydromohsen', 'IDF curve rainfall intensity'], ['clearcreek', 'rainfall intensity duration frequency'], ['merwade', 'IDF curves']]
  });

  L('wr-risk', {
    what: 'A T-year event has a 1/T chance of being exceeded in any one year. Risk is the chance it is exceeded at least once during a project’s life. You use it to choose a design return period and to explain why a “100-year flood” is not rare over the life of a structure.',
    how: [
      'Annual exceedance probability is p = 1/T. For T = 100 years, p = 1%.',
      'The chance of no exceedance in one year is 1 − p, and in n independent years it is (1 − p)<sup>n</sup>. For n = 50, that is 0.99<sup>50</sup> = 60.5%.',
      'Risk is the complement: 1 − 0.605 = 39.5%.',
      'To design for a target risk R over n years, invert the formula: T = 1/[1 − (1 − R)<sup>1/n</sup>]. A 10% risk over 50 years needs T = 475 years.'
    ],
    why: 'Each year is treated as an independent trial with the same probability, like repeated coin flips with a weighted coin. It is easier to compute the chance that the event never happens and subtract from one than to add up all the ways it could happen once, twice, and so on. The independence assumption is the weak point when climate or land use is changing.',
    watch: [
      'Thinking a 100-year flood happens once every 100 years. It has a 1% chance every year.',
      'Computing risk as n/T. That overstates it and can exceed 100%.',
      'Mixing percent and decimal forms of R in the inverse formula.'
    ],
    vids: [['hydromohsen', 'return period risk hydrology'], ['practical', '100 year flood'], ['genieprep', 'return period probability']]
  });

  L('wr-floodfreq', {
    what: 'Flood frequency analysis fits a probability distribution to a record of annual peak flows and reads off the flow for a chosen return period. This tool compares three common fits: Gumbel, log-normal, and log-Pearson Type III. You need it to estimate design floods such as the 100-year peak.',
    how: [
      'List the annual peak flows. Compute the mean and the sample standard deviation (dividing by n − 1). The example record of 20 years has a mean of 1,460 and s = 440.9.',
      'For Gumbel, compute the frequency factor K = −(√6/π)·[0.5772 + ln ln(T/(T − 1))]. For T = 100, K = 3.137, so x = 1,460 + 3.137 × 440.9 = 2,843.',
      'For the log methods, take log₁₀ of every flow and compute the mean, standard deviation, and skew of the logs.',
      'Log-normal uses the standard normal z for the return period (2.327 for T = 100) as the frequency factor on the logs. The example gives 2,775.',
      'Log-Pearson III adjusts the factor for the skew of the logs. With a skew of 0.225, K = 2.49 and the estimate is 2,913. Take the antilog at the end.'
    ],
    why: 'All three methods use the same form, x<sub>T</sub> = mean + K·s, where K says how many standard deviations above the mean the T-year value lies. The distributions differ in the shape of their upper tail, which is where design floods sit, so they give different answers from the same data. Flood records are skewed to the right, and taking logs pulls the tail in so a simpler distribution fits. The log-Pearson K here uses the Wilson-Hilferty approximation in place of the published table.',
    watch: [
      'Using the population standard deviation (dividing by n).',
      'Forgetting the antilog on the log-normal and log-Pearson results.',
      'Trusting a 100-year estimate from a 20-year record to more than a rough figure.',
      'Expecting an exact match with a textbook that uses a Gumbel K table based on record length, or a weighted regional skew.'
    ],
    vids: [['hydromohsen', 'flood frequency analysis log Pearson'], ['merwade', 'flood frequency analysis'], ['genieprep', 'flood frequency Gumbel']]
  });

  L('wr-uh', {
    what: 'A unit hydrograph is the direct runoff hydrograph produced by one unit of excess rainfall falling over a set duration. Convolution uses it to build the runoff hydrograph for a real storm made of several rainfall pulses. This is the standard way to turn a rainfall pattern into a flow hydrograph.',
    how: [
      'List the excess rainfall depth in each time step, and the unit hydrograph ordinates at the same spacing.',
      'Multiply the whole unit hydrograph by the first rainfall depth.',
      'Do the same for the second depth, but shift the result one time step later. Repeat for each pulse.',
      'Add the shifted hydrographs at each time. That sum is the direct runoff hydrograph: Q<sub>n</sub> = ΣP<sub>m</sub>·U<sub>n−m+1</sub>.',
      'In the default example, 3 units of excess rainfall produce a peak direct runoff of 650 at hour 3.',
      'Add baseflow if you need total streamflow.'
    ],
    why: 'The method assumes the watershed responds linearly. Twice the rain gives twice the runoff at every time (proportionality), and the response to rain in different time steps simply adds (superposition). Those two assumptions let you scale and shift one known response to get the response to any storm. Real watersheds are only roughly linear, so it works best for storms similar in size to the ones used to derive the unit hydrograph.',
    watch: [
      'Using total rainfall instead of excess rainfall. Subtract losses first.',
      'Using a unit hydrograph whose duration does not match the rainfall time step.',
      'Forgetting to shift each pulse’s hydrograph by one step.',
      'Checking nothing. The runoff volume should equal the total excess rainfall over the watershed area.'
    ],
    vids: [['hydromohsen', 'unit hydrograph convolution'], ['merwade', 'unit hydrograph'], ['genieprep', 'unit hydrograph']]
  });

  L('wr-scsuh', {
    what: 'The SCS (NRCS) triangular unit hydrograph is a synthetic hydrograph for watersheds with no streamflow record. It gives the peak flow and the time to peak from the drainage area, the time of concentration, and the runoff depth. You use it with the curve number method to estimate design flows.',
    how: [
      'Estimate the lag time from the time of concentration: t<sub>L</sub> = 0.6·t<sub>c</sub>. Example: 0.6 × 1.5 = 0.9 hr.',
      'Time to peak is half the rainfall duration plus the lag: T<sub>p</sub> = 0.5/2 + 0.9 = 1.15 hr.',
      'Peak flow in SI: q<sub>p</sub> = 0.208·A·Q/T<sub>p</sub> = 0.208 × 10 km² × 25 mm / 1.15 hr = 45.2 m³/s. In US units the constant is 484 with A in mi² and Q in inches.',
      'The base time of the triangle is T<sub>b</sub> = 2.67·T<sub>p</sub> = 3.07 hr.',
      'Enter a runoff depth of one unit to get the unit hydrograph peak.'
    ],
    why: 'The triangle is a simplified stand-in for the curved SCS dimensionless hydrograph, built so that 3/8 of the runoff volume arrives before the peak. Setting the triangle’s area equal to the runoff volume (depth times drainage area) and solving for its height gives the peak flow formula. The 484 (or 0.208) is a unit conversion combined with that 3/8 split, which is why it changes for unusually flat or steep terrain.',
    watch: [
      'Using total rainfall for Q. It is the runoff depth after losses.',
      'Entering t<sub>c</sub> or D in minutes when the formula expects hours.',
      'Using the 484 constant with SI units, or 0.208 with US units.',
      'Using t<sub>c</sub> in place of T<sub>p</sub> in the peak formula.'
    ],
    vids: [['hydromohsen', 'SCS triangular unit hydrograph'], ['merwade', 'SCS unit hydrograph'], ['clearcreek', 'SCS hydrograph method']]
  });

  L('wr-muskingum', {
    what: 'Muskingum routing predicts the outflow hydrograph at the downstream end of a river reach from the inflow hydrograph at the upstream end. It shows how a flood peak is delayed and flattened as it moves downstream. You use it in flood forecasting and in watershed models.',
    how: [
      'Choose K (the travel time through the reach) and X (a weighting factor between 0 and 0.5), and a time step Δt in the same units as K.',
      'Compute the coefficients. Example with K = 2 hr, X = 0.2, Δt = 1 hr: d = K − KX + 0.5Δt = 2.1, so C₀ = 0.048, C₁ = 0.429, C₂ = 0.524.',
      'Check that C₀ + C₁ + C₂ = 1.',
      'Start with outflow equal to the first inflow. Then step through time with O₂ = C₀I₂ + C₁I₁ + C₂O₁.',
      'In the example, a peak inflow of 80 becomes a peak outflow of 56.4, arriving 2 hr later.'
    ],
    why: 'The method combines continuity (inflow − outflow = rate of change of storage) with a simple storage model: S = K[X·I + (1 − X)·O]. The first part is prism storage that depends on outflow, and the X term is wedge storage that builds while the flood is rising. Writing continuity over one time step and substituting the storage relation gives the three-coefficient equation. With X = 0 the reach behaves like a reservoir and attenuates the most.',
    watch: [
      'Using K and Δt in different time units.',
      'Picking a Δt that makes C₀ negative, which can produce a dip in the outflow. A common guide is to keep Δt between 2KX and K.',
      'Applying I₁ and I₂ to the wrong coefficients.',
      'Coefficients that do not sum to 1, which signals an arithmetic error.'
    ],
    vids: [['hydromohsen', 'Muskingum routing'], ['merwade', 'Muskingum method flood routing'], ['genieprep', 'Muskingum routing']]
  });

  L('wr-levelpool', {
    what: 'Level pool routing computes the outflow hydrograph from a reservoir or detention pond with a horizontal water surface, given the inflow hydrograph and the storage-outflow relation. It shows how much the pond cuts the flood peak. You use it to design spillways and detention basins.',
    how: [
      'Build a table of storage S against outflow O from the stage-storage and stage-discharge curves.',
      'For your time step Δt, add a column of 2S/Δt + O. This is the storage indication curve.',
      'At each step compute the right side: I₁ + I₂ + (2S₁/Δt − O₁).',
      'That value equals 2S₂/Δt + O₂. Read O₂ from the storage indication curve by interpolation.',
      'Get the next (2S/Δt − O) by subtracting 2·O₂ and repeat.',
      'SI example: a peak inflow of 80 m³/s is cut to about 66 m³/s, a 17.6% reduction, with the outflow peak at hour 4.'
    ],
    why: 'It is continuity over one time step: average inflow minus average outflow equals the change in storage. That one equation has two unknowns, S₂ and O₂. Because the pool is level, storage and outflow both depend only on water level, so they are tied together by the table. Grouping the unknowns as 2S/Δt + O turns the problem into a single table lookup each step.',
    watch: [
      'Forgetting to convert Δt to seconds when storage is in m³ and flow in m³/s.',
      'Subtracting O instead of 2·O to get the next 2S/Δt − O.',
      'Extrapolating past the end of the storage-outflow table.',
      'Expecting the outflow peak anywhere but on the falling limb of the inflow. For an uncontrolled outlet it falls where the two hydrographs cross.'
    ],
    vids: [['hydromohsen', 'level pool reservoir routing'], ['merwade', 'reservoir routing storage indication'], ['genieprep', 'reservoir routing modified Puls']]
  });

  L('wr-horton', {
    what: 'Horton’s equation describes how the infiltration capacity of soil falls during a storm, from a high initial rate to a steady final rate. You use it to estimate how much rain soaks in and how much is left to run off.',
    how: [
      'Get the initial capacity f₀, the final capacity f<sub>c</sub>, and the decay constant k for the soil.',
      'The capacity at time t is f = f<sub>c</sub> + (f₀ − f<sub>c</sub>)·e<sup>−kt</sup>. SI example at t = 1 hr: 10 + 65·e<sup>−2</sup> = 18.8 mm/hr.',
      'The cumulative infiltration is the area under that curve: F = f<sub>c</sub>·t + [(f₀ − f<sub>c</sub>)/k]·(1 − e<sup>−kt</sup>) = 10 + 32.5 × 0.865 = 38.1 mm.',
      'Runoff in a period is the rainfall minus the infiltration, as long as the rain falls faster than the soil can take it.'
    ],
    why: 'Dry soil takes water quickly because surface pores are empty and suction is strong. As the soil wets up, the rate falls toward the steady rate set by the soil’s permeability. Horton modeled that fall as an exponential decay, which fits field measurements well but is empirical. The cumulative formula is just the integral of the rate.',
    watch: [
      'Applying the curve when rainfall intensity is below the infiltration capacity. Then the soil only takes what falls, and the decay is slower than the equation says.',
      'Mixing time units between k (per hour) and t (minutes).',
      'Multiplying the rate at time t by t to get the total. Use the cumulative formula.'
    ],
    vids: [['hydromohsen', 'Horton infiltration'], ['merwade', 'Horton infiltration equation'], ['genieprep', 'Horton infiltration']]
  });

  L('wr-greenampt', {
    what: 'The Green-Ampt model computes infiltration from physical soil properties: hydraulic conductivity K, suction head at the wetting front ψ, and the moisture deficit Δθ. It pictures a sharp wetting front moving down through the soil. You use it when you want an infiltration estimate tied to soil type instead of fitted constants.',
    how: [
      'Compute ψ·Δθ. SI example: 166.8 mm × 0.3 = 50.04 mm.',
      'Solve F − ψΔθ·ln(1 + F/(ψΔθ)) = K·t for the cumulative infiltration F. It is implicit, so guess F, evaluate, and adjust.',
      'For K = 6.5 mm/hr and t = 1 hr, the solution is F = 30.0 mm. Check: 30.0 − 50.04·ln(1 + 30.0/50.04) is about 6.5.',
      'The infiltration rate at that moment is f = K·(1 + ψΔθ/F) = 6.5 × (1 + 50.04/30.0) = 17.3 mm/hr.'
    ],
    why: 'The model applies Darcy’s law to the wetted column of soil. The driving head is the depth of the wetted zone plus the suction pulling at the wetting front, and it acts over the wetted length. As the front moves deeper, the suction is spread over a longer path, so the rate falls toward K. Writing the wetted depth as F/Δθ and integrating gives the implicit equation.',
    watch: [
      'Using porosity for Δθ. It is porosity (or effective porosity) minus the initial moisture content.',
      'Trying to solve for F directly. The equation needs iteration.',
      'Applying it from time zero when the surface is not yet ponded. This form assumes ponding from the start.',
      'Mixing mm and cm between K and ψ.'
    ],
    vids: [['hydromohsen', 'Green Ampt infiltration'], ['merwade', 'Green Ampt method'], ['genieprep', 'Green Ampt infiltration']]
  });

  L('wr-detention', {
    what: 'A detention basin holds stormwater from a developed site and releases it at a limited rate. The modified rational method gives a first estimate of the storage needed by testing storms of different durations. It is a preliminary sizing method for small sites.',
    how: [
      'Pick a storm duration t<sub>d</sub> at least as long as the time of concentration.',
      'Find the intensity from the IDF equation and the peak inflow Q<sub>p</sub> = C·i·A.',
      'Inflow volume is Q<sub>p</sub>·t<sub>d</sub>. Outflow volume during the same event is taken as Q<sub>a</sub>·(t<sub>d</sub> + t<sub>c</sub>)/2. Storage is the difference.',
      'Repeat for longer durations. Intensity falls but volume grows, so storage rises to a maximum and then drops.',
      'SI example: the critical duration is 61 min, with i = 49.6 mm/hr and Q<sub>p</sub> = 0.482 m³/s. Storage = 0.482 × 3,660 s − 0.3 × (76 × 60 s)/2 = 1,079 m³.'
    ],
    why: 'The storm that gives the highest peak flow is not the one that needs the most storage. A longer, gentler storm delivers more total volume above the release rate. The method stretches the rational hydrograph into a trapezoid for storms longer than t<sub>c</sub> and looks for the duration where inflow volume minus outflow volume is largest. Agencies use several versions of the outflow assumption, so results differ between manuals.',
    watch: [
      'Sizing storage from the storm with duration equal to t<sub>c</sub> only.',
      'Dropping unit conversions: minutes to seconds, hectares or acres to consistent area, mm/hr or in/hr to flow.',
      'Using the pre-development C for the inflow. Inflow uses the developed site; the allowable release usually comes from pre-development conditions.',
      'Treating the result as a final design. Route the hydrograph through the actual outlet for that.'
    ],
    vids: [['clearcreek', 'detention pond sizing rational method'], ['hydromohsen', 'detention basin design modified rational method'], ['practical', 'detention pond stormwater']]
  });

  L('wr-budget', {
    what: 'A water budget is conservation of mass for a lake or reservoir over a period of time. Everything that enters minus everything that leaves equals the change in storage. You use it to predict water levels or to back out a term you cannot measure, such as evaporation or seepage.',
    how: [
      'Convert every term to a volume over the period. Depths are multiplied by the surface area; flow rates are multiplied by the length of the period.',
      'SI example, 30 days on a 100 ha lake: inflow 0.5 m³/s × 2,592,000 s = 1,296,000 m³; outflow 0.4 m³/s gives 1,036,800 m³.',
      'Precipitation 50 mm × 1,000,000 m² = 50,000 m³. Evaporation is 120,000 m³ and seepage is 10,000 m³.',
      'Add the inputs and subtract the outputs: ΔS = 1,296,000 − 1,036,800 + 50,000 − 120,000 − 10,000 = 179,200 m³.',
      'Divide by the area for the level change: 179,200/1,000,000 = 0.18 m rise.'
    ],
    why: 'Water is neither created nor destroyed, so the control volume around the lake must balance. The only difficulty is bookkeeping: some terms come as depths over the surface and others as flow rates. Holding the surface area constant, as this tool does, is reasonable when the level change is small compared with the lake’s size.',
    watch: [
      'Adding depths and volumes without converting to one unit.',
      'Converting hectares or acres wrongly. One hectare is 10,000 m².',
      'Forgetting to convert the period to seconds for flow in m³/s.',
      'Sign errors on evaporation and seepage, which are losses.'
    ],
    vids: [['hydromohsen', 'water budget hydrology'], ['merwade', 'water balance reservoir'], ['genieprep', 'hydrologic budget']]
  });

  L('wr-gwdarcy', {
    what: 'Darcy’s law gives the rate of groundwater flow through soil or rock from the hydraulic conductivity, the hydraulic gradient, and the flow area. It also gives the seepage velocity, which is how fast the water itself (and anything dissolved in it) moves. It is the starting point for every groundwater problem.',
    how: [
      'Compute the hydraulic gradient, the head drop over the flow distance. SI example: i = (50 − 48)/400 = 0.005.',
      'Flow is Q = K·i·A = 10 m/day × 0.005 × 500 m² = 25 m³/day.',
      'Darcy velocity is q = K·i = 0.05 m/day. This is flow per unit of total area.',
      'Seepage velocity divides by the effective porosity: 0.05/0.25 = 0.2 m/day.',
      'Travel time is distance over seepage velocity: 400/0.2 = 2,000 days.'
    ],
    why: 'Darcy found by experiment that flow through sand is proportional to the head loss and inversely proportional to the length, which is what you expect for slow, laminar flow in tiny pores. The Darcy velocity treats the whole cross-section as open, but water only moves through the connected pores. Dividing by the effective porosity gives the true average speed of the water, which is always faster.',
    watch: [
      'Using the Darcy velocity for contaminant travel time. Use the seepage velocity.',
      'Using pressure difference in place of total head difference. Head includes elevation.',
      'Mixing units of K (m/day, m/s, cm/s) with the rest of the problem.',
      'Using the gradient as a percent instead of a ratio.'
    ],
    vids: [['hydromohsen', 'Darcy law groundwater'], ['franke', 'Darcy law permeability'], ['genieprep', 'Darcy law groundwater flow']]
  });

  L('wr-well', {
    what: 'The Thiem equations describe steady radial flow to a pumping well after the cone of depression has stopped changing. With the heads at two distances you can find the pumping rate, or work backward from a pumping test to get the hydraulic conductivity. There is one form for confined aquifers and one for unconfined.',
    how: [
      'Decide whether the aquifer is confined or unconfined.',
      'Measure the head at two radii, with r₂ farther out than r₁. In the unconfined case, measure head from the aquifer base.',
      'Confined: Q = 2πKb(h₂ − h₁)/ln(r₂/r₁). SI example: 2π × 20 × 15 × (24 − 22)/ln(120/30) = 3,770/1.386 = 2,719 m³/day.',
      'Unconfined: Q = πK(h₂² − h₁²)/ln(r₂/r₁).',
      'To find K from a pumping test, rearrange the same equation with the measured Q.'
    ],
    why: 'Apply Darcy’s law across a cylinder of radius r around the well. The same flow Q crosses every cylinder, but the area 2πr·b shrinks toward the well, so the gradient must steepen. Integrating between two radii gives the logarithm. In an unconfined aquifer the saturated thickness is the head itself, which changes with r, and that is where the h² terms come from.',
    watch: [
      'Using drawdowns in the unconfined formula. It needs heads above the aquifer base, squared.',
      'Using log₁₀ instead of the natural log.',
      'Swapping the two wells so that h₂ − h₁ and ln(r₂/r₁) have opposite signs.',
      'Applying a steady formula before drawdowns have stabilized.'
    ],
    vids: [['hydromohsen', 'Thiem equation steady flow to well'], ['genieprep', 'well drawdown confined unconfined aquifer'], ['directhub', 'groundwater well drawdown']]
  });

  L('wr-theis', {
    what: 'The Theis solution gives the drawdown around a well in a confined aquifer as it grows with time after pumping starts. Cooper-Jacob is a simpler approximation that works at later times or close to the well. You use them to predict drawdown or to get transmissivity and storativity from a pumping test.',
    how: [
      'Compute u = r²S/(4Tt) in consistent units. SI example: 50² × 0.0002/(4 × 500 × 1) = 0.00025.',
      'Find the well function W(u) from a table or from the series −0.5772 − ln u + u − …. Here W(u) = 7.72.',
      'Drawdown is s = Q·W(u)/(4πT). With Q = 20 L/s = 1,728 m³/day: 1,728 × 7.72/(4π × 500) = 2.12 m.',
      'Cooper-Jacob keeps only the first two terms of the series: s = [2.3Q/(4πT)]·log₁₀[2.25Tt/(r²S)]. It gives 2.12 m here too, because u is very small.'
    ],
    why: 'Before steady state, the water pumped comes out of storage in the aquifer as the head drops, so the cone of depression keeps spreading. Theis solved the unsteady radial flow equation for that case by analogy with heat conduction, and the answer is the exponential integral W(u). When u is small, the higher terms of the series are negligible, which leaves a straight line on a semi-log plot. That straight line is what makes pumping test analysis by Cooper-Jacob simple.',
    watch: [
      'Inconsistent units. Q, T, and t must share the same length and time units (convert L/s or gpm first).',
      'Using Cooper-Jacob when u is not small (above about 0.01 to 0.05).',
      'Using it for an unconfined aquifer without the proper corrections.',
      'Confusing storativity S with specific yield.'
    ],
    vids: [['hydromohsen', 'Theis equation well drawdown'], ['genieprep', 'Theis Cooper Jacob'], ['directhub', 'Theis equation']]
  });
})();
