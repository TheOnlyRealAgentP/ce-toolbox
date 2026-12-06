// Lessons for the tools in tools-geotech2.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('gt-uscs', {
    what: 'The Unified Soil Classification System sorts a soil into a group with a two-letter symbol, such as SW or CL, based on grain size and plasticity. The symbol tells another engineer at a glance how the soil is likely to behave. It is the standard classification for foundations, earthwork, and most geotechnical reports.',
    how: [
      'Check the fines. If less than 50% passes the No. 200 sieve the soil is coarse-grained, otherwise fine-grained.',
      'For a coarse soil, split the coarse fraction at the No. 4 sieve. Example (defaults): 85% passes No. 4 and 8% passes No. 200, so gravel is 15%, sand is 77%, and fines are 8%. More sand than gravel, so the first letter is S.',
      'Check gradation: a sand is well graded (W) when C<sub>u</sub> ≥ 6 and 1 ≤ C<sub>c</sub> ≤ 3. Here C<sub>u</sub> = 7 and C<sub>c</sub> = 1.5, so SW.',
      'With 5 to 12% fines the soil gets a dual symbol. Plot the fines on the plasticity chart: PI = 30 − 22 = 8, and the A-line at LL = 30 is 0.73(30 − 20) = 7.3. The point is above the A-line with PI over 7, so the fines are clay (C).',
      'The result is SW-SC. With 15% gravel the group name adds “with gravel”.'
    ],
    why: 'Coarse soils are controlled by their grain sizes and how well the sizes fill each other’s gaps, so they are classified by sieve results. Fine soils are controlled by how the clay minerals interact with water, which sieves cannot show, so they are classified by the Atterberg limits. The A-line on the plasticity chart is an empirical boundary between soils that behave as clays and those that behave as silts. A small amount of fines (under 5%) does not change how a sand or gravel behaves, and more than 12% dominates it, which is why those two limits set the symbol rules.',
    watch: [
      'Deciding gravel versus sand from the whole sample. Compare the two halves of the coarse fraction only.',
      'Using the gravel gradation limit (C<sub>u</sub> ≥ 4) for a sand, which needs C<sub>u</sub> ≥ 6.',
      'Forgetting the dual symbol when fines are between 5 and 12%.',
      'Classifying fines by the percent of silt and clay sizes. USCS uses the plasticity chart, not grain size, to tell silt from clay.'
    ],
    vids: [['franke', 'USCS soil classification'], ['soilmech', 'unified soil classification system'], ['genieprep', 'USCS soil classification']]
  });

  L('gt-aashto', {
    what: 'The AASHTO system rates soils by how well they serve as highway subgrade. Groups run from A-1 (best) to A-7 (worst), and a group index in parentheses ranks soils within a group. Highway agencies use it for pavement and embankment work.',
    how: [
      'Check the percent passing the No. 200 sieve. With 35% or less the soil is granular (A-1, A-2, A-3). With more it is silt-clay (A-4 to A-7).',
      'Work through the AASHTO table from left to right and take the first group whose limits all fit.',
      'Example (defaults): 45% passes No. 200, so it is a silt-clay material. LL = 38 is 40 or less and PI = 14 is 11 or more, which is A-6.',
      'Compute the group index: GI = (F − 35)[0.2 + 0.005(LL − 40)] + 0.01(F − 15)(PI − 10) = 10(0.19) + 0.01(30)(4) = 3.1.',
      'Round to a whole number and report A-6 (3). A negative GI is reported as 0.'
    ],
    why: 'Subgrade performance gets worse as the fines content and plasticity rise, because fine plastic soils hold water, lose strength when wet, and swell or heave. The table’s limits are set on those two things. The group index is an empirical score that grows with fines, liquid limit, and plasticity index, so a higher number within a group means a poorer subgrade.',
    watch: [
      'Picking the best-fitting group by eye. The rule is the first group from the left that fits.',
      'Using the full group index formula for A-2-6 and A-2-7. Those use only the second term.',
      'Reporting a negative or decimal group index.',
      'Mixing AASHTO and USCS terms. The two systems split gravel, sand, and fines at different sieves.'
    ],
    vids: [['franke', 'AASHTO soil classification'], ['genieprep', 'AASHTO soil classification group index'], ['mastercivil', 'AASHTO classification']]
  });

  L('gt-grain', {
    what: 'A grain size curve shows what percent of a soil is finer than each particle size. Two numbers summarize its shape: the uniformity coefficient C<sub>u</sub> (how wide the range of sizes is) and the coefficient of gradation C<sub>c</sub> (how smooth the curve is). USCS uses them to call a sand or gravel well graded or poorly graded.',
    how: [
      'Plot percent passing against particle size on a log scale, or work from the sieve table.',
      'Read D<sub>10</sub>, D<sub>30</sub>, and D<sub>60</sub>: the sizes at which 10, 30, and 60 percent of the soil is finer. Between sieves, interpolate on the log of size.',
      'C<sub>u</sub> = D<sub>60</sub>/D<sub>10</sub>. Example (defaults): 0.76/0.12 = 6.33.',
      'C<sub>c</sub> = D<sub>30</sub>²/(D<sub>10</sub>·D<sub>60</sub>) = 0.33²/(0.12 × 0.76) = 1.19.',
      'Compare with the criteria: a sand needs C<sub>u</sub> ≥ 6 and a gravel C<sub>u</sub> ≥ 4, both with C<sub>c</sub> between 1 and 3. This soil is well graded either way.'
    ],
    why: 'A well graded soil has a wide spread of sizes with no gaps, so small grains fill the spaces between large ones. That makes it denser, stronger, and less permeable when compacted. C<sub>u</sub> measures the spread and C<sub>c</sub> checks that the middle of the curve is not missing or bunched. D<sub>10</sub> is also called the effective size because the finest tenth of a soil controls how easily water moves through it.',
    watch: [
      'Reading the D values off a percent retained curve. They are defined on percent passing.',
      'Interpolating linearly in size between sieves when the curve is plotted on a log scale.',
      'Judging gradation from C<sub>u</sub> alone. Both coefficients must pass.',
      'Squaring the wrong term in C<sub>c</sub>. Only D<sub>30</sub> is squared.'
    ],
    vids: [['franke', 'grain size distribution'], ['soilmech', 'sieve analysis coefficient of uniformity'], ['genieprep', 'coefficient of uniformity gradation']]
  });

  L('gt-atterberg', {
    what: 'The Atterberg limits are the water contents at which a fine-grained soil changes state: the plastic limit (crumbly to moldable) and the liquid limit (moldable to flowing). The indices built from them tell you how plastic the soil is and where its natural water content sits between the limits. They are used to classify clays and to judge their stiffness and sensitivity to water.',
    how: [
      'Plasticity index: PI = LL − PL. Example (defaults): 50 − 25 = 25.',
      'Liquidity index: LI = (w − PL)/PI = (35 − 25)/25 = 0.4. A value between 0 and 1 means the soil is in its plastic range.',
      'Consistency index: CI = (LL − w)/PI = 0.6, which is 1 − LI.',
      'Activity: A = PI divided by the percent of clay finer than 0.002 mm = 25/40 = 0.625.',
      'Compare PI with the A-line value 0.73(LL − 20) = 21.9. A PI above the A-line means the soil plots as a clay.'
    ],
    why: 'Clay particles are tiny plates that hold water on their surfaces, so the amount of water a soil can take before changing state reflects how much clay it contains and what kind. The plasticity index is the range of water content over which the soil can be molded. The liquidity index scales the natural water content into that range, which makes soils with different limits comparable. Activity divides out the clay content to reveal how reactive the clay mineral itself is.',
    watch: [
      'Dividing by LL or PL when the indices divide by PI.',
      'Reading an LI above 1 as an error. It means the natural water content is above the liquid limit, as in sensitive clays.',
      'Using the percent passing the No. 200 sieve for the clay fraction in activity. Use the fraction finer than 0.002 mm.'
    ],
    vids: [['franke', 'Atterberg limits'], ['soilmech', 'Atterberg limits plasticity index'], ['genieprep', 'Atterberg limits liquidity index']]
  });

  L('gt-stress', {
    what: 'The weight of the soil above a point presses down on it. Total stress is that full weight per unit area, pore water pressure is the part carried by the water in the voids, and effective stress is what the soil grains carry. Strength and settlement depend on effective stress, so this profile is the first step in most geotechnical problems.',
    how: [
      'Total stress: add unit weight times thickness for everything above the point. Use the moist unit weight above the water table and the saturated unit weight below it.',
      'Example (SI defaults): at 7 m depth with the water table at 2 m, σ = 2(17) + 1(19) + 4(20) = 133 kPa.',
      'Pore pressure: u = γ<sub>w</sub> times the depth below the water table = 9.81(7 − 2) = 49.05 kPa.',
      'Effective stress: σ′ = σ − u = 133 − 49.05 = 83.95 kPa.',
      'Repeat at each layer boundary and at the water table to draw the three profiles. They are straight lines between those points.'
    ],
    why: 'In saturated soil the water pushes equally in all directions and holds part of the load, but it has no shear strength. Only the stress passed from grain to grain can resist shear or compress the soil skeleton. Terzaghi’s effective stress principle states that this grain stress is the total stress minus the pore pressure. A rising water table lowers effective stress even though nothing else changes, which is why slopes and excavations fail after heavy rain.',
    watch: [
      'Using the moist unit weight below the water table. Use the saturated value there.',
      'Starting the pore pressure at the ground surface when the water table is deeper.',
      'Subtracting γ<sub>w</sub> twice by using buoyant unit weights and also subtracting u. Pick one method.',
      'Splitting a layer in the wrong place. A layer crossed by the water table needs two pieces.'
    ],
    vids: [['franke', 'effective stress'], ['soilmech', 'effective stress total stress pore pressure'], ['genieprep', 'effective stress soil']]
  });

  L('gt-boussinesq', {
    what: 'A load at the ground surface spreads out as it goes down, so the added stress fades with depth and distance. This tool finds the increase in vertical stress at a point from a point load, a rectangular or circular loaded area, or the quick 2:1 approximation. You need that increase to compute settlement of the layers below a footing.',
    how: [
      'Point load: Δσ<sub>z</sub> = 3Pz³/[2π(r² + z²)<sup>5/2</sup>]. Example (SI defaults): P = 1000 kN, r = 2 m, z = 3 m gives 3(1000)(27)/[2π(13)<sup>2.5</sup>] = 21.2 kPa.',
      'Rectangle: compute m = B/z and n = L/z, get the influence factor I for a corner from the formula or a chart, and multiply by q.',
      'For a point that is not under a corner, split the area into rectangles that all share a corner above the point and add their results. Below the center, use four quarter rectangles.',
      'Circle, below the center: Δσ<sub>z</sub> = q{1 − 1/[1 + (R/z)²]<sup>3/2</sup>}.',
      '2:1 method: assume the load spreads 1 horizontal to 2 vertical, so Δσ<sub>z</sub> = qBL/[(B + z)(L + z)]. This is an average over the spread area.'
    ],
    why: 'Boussinesq solved for the stresses inside an elastic solid of infinite depth and extent with a point load on its surface. The solutions for loaded areas come from adding up point loads over the area, which is valid because the material is assumed linear elastic. Real soil is layered and not elastic, but vertical stress turns out not to depend on the elastic constants in this solution, so the results are close enough for settlement work. The 2:1 method is a simple rule that roughly matches the average stress.',
    watch: [
      'Using the corner influence factor for the center without splitting the footing into four parts.',
      'Swapping r and z in the point load formula. r is horizontal, z is depth.',
      'Using the gross pressure. Use the net increase over what was there before.',
      'Treating the 2:1 result as the stress under the center. The center value from Boussinesq is higher.'
    ],
    vids: [['franke', 'stress increase Boussinesq'], ['soilmech', 'Boussinesq stress distribution'], ['genieprep', 'stress increase under footing 2:1 method']]
  });

  L('gt-tv', {
    what: 'Consolidation settlement of clay takes time because water has to drain out through soil that barely lets it pass. Terzaghi’s one-dimensional theory predicts how much of the final settlement has happened at any time. You use it to estimate how long to wait before building, or how much settlement remains after construction.',
    how: [
      'Find the drainage path H<sub>dr</sub>: half the layer thickness if water can leave at the top and bottom, the full thickness if only one side drains. Example (SI defaults): a 4 m layer with double drainage has H<sub>dr</sub> = 2 m.',
      'Get the time factor for the degree of consolidation. For U of 60% or less, T<sub>v</sub> = (π/4)(U/100)². For U = 50%, T<sub>v</sub> = 0.196.',
      'Solve T<sub>v</sub> = c<sub>v</sub>t/H<sub>dr</sub>² for time: t = 0.196(2²)/2 = 0.39 years, about 143 days.',
      'Settlement at that time is U times the final value: 0.5(100) = 50 mm.',
      'To go the other way, compute T<sub>v</sub> from the time, then find U from the same relations.'
    ],
    why: 'When load is applied the pore water carries it at first, as excess pore pressure. That pressure drives flow toward the drainage boundaries, and as water leaves, load shifts to the soil skeleton and the clay compresses. The governing equation has the same form as heat conduction, and its solution depends only on the dimensionless time factor T<sub>v</sub>. Time scales with the square of the drainage path because water must travel farther and the gradient pushing it is flatter.',
    watch: [
      'Using the full layer thickness for H<sub>dr</sub> when the layer drains both ways. That error makes the time four times too long.',
      'Mixing time units between c<sub>v</sub> and t.',
      'Using the U ≤ 60% formula above 60%. The tool switches to T<sub>v</sub> = 1.781 − 0.933·log₁₀(100 − U).',
      'Entering U as a percent in a formula that expects a fraction, or the reverse.'
    ],
    vids: [['franke', 'time rate of consolidation'], ['dra', 'time rate of consolidation'], ['genieprep', 'time rate consolidation Tv']]
  });

  L('gt-mohr', {
    what: 'Soil fails in shear when the shear stress on some plane reaches the strength available there. The Mohr-Coulomb criterion says that strength is a cohesion c plus friction that grows with the normal stress, at angle φ. This tool finds c and φ from lab tests, or the stress at failure from known c and φ.',
    how: [
      'Triaxial tests give the principal stresses σ₃ and σ₁ at failure. Each test is one Mohr circle, and the failure envelope is tangent to all of them.',
      'With two tests, use σ₁ = σ₃·tan²(45° + φ/2) + 2c·tan(45° + φ/2) for each and solve the pair.',
      'Example (SI defaults): tests at σ₃ = 100 and 200 kPa fail at σ₁ = 369.3 and 669.3 kPa. Subtracting the equations gives tan²(45° + φ/2) = 300/100 = 3, so φ = 30°.',
      'Back-substitute: 369.3 = 100(3) + 2c(1.732), so c = 20 kPa.',
      'Direct shear tests give points (σ, τ) directly. The slope of the line through them is tan φ and the intercept is c.'
    ],
    why: 'Friction between grains makes soil stronger the harder it is squeezed, which is the σ·tan φ term. Cohesion is whatever strength remains at zero normal stress. On a Mohr diagram, a stress state is safe when its circle sits below the strength line and fails when the circle touches it. The point of tangency shows the failure plane, which is inclined at 45° + φ/2 to the plane the major principal stress acts on.',
    watch: [
      'Mixing total and effective stresses. For drained parameters, subtract the pore pressure at failure from both σ₁ and σ₃ first.',
      'Using the deviator stress σ₁ − σ₃ where the formula needs σ₁.',
      'Assuming failure happens on the plane of maximum shear stress (45°). It happens at 45° + φ/2.',
      'Fitting c and φ from one test. One circle gives φ only if you assume c = 0.'
    ],
    vids: [['franke', 'shear strength Mohr Coulomb'], ['soilmech', 'triaxial test Mohr Coulomb'], ['genieprep', 'triaxial test friction angle']]
  });

  L('gt-perm', {
    what: 'Hydraulic conductivity k measures how easily water flows through soil. This tool covers the two standard lab tests for k, Darcy’s law for flow rate, the equivalent k of layered soil, seepage from a flow net, and the upward gradient at which sand boils. You need these for dewatering, dams, drains, and anything else where water moves through the ground.',
    how: [
      'Constant head test (for sands): k = QL/(Aht). Example (defaults): 500 cm³ collected in 300 s through a 15 cm long, 40 cm² specimen under 50 cm of head gives k = 500(15)/(40 × 50 × 300) = 0.0125 cm/s.',
      'Falling head test (for fine soils): k = (aL/(At))·ln(h₁/h₂), where a is the standpipe area.',
      'Darcy’s law: q = kiA, with gradient i = head loss over flow length. The seepage velocity through the pores is v/n, faster than the Darcy velocity v = ki.',
      'Flow net: q = kH·N<sub>f</sub>/N<sub>d</sub> per unit length, counting flow channels and equipotential drops.',
      'Critical gradient: i<sub>cr</sub> = (G<sub>s</sub> − 1)/(1 + e). An upward gradient this large lifts the grains.'
    ],
    why: 'Darcy found by experiment that flow through sand is proportional to the head loss and inversely proportional to the flow length, as long as the flow is laminar. Both lab tests are Darcy’s law applied to a specimen, with the falling head version integrated over time because the head keeps dropping. In layered soil, flow along the layers is dominated by the most permeable layer and flow across them by the least permeable, which is why the horizontal and vertical equivalents differ. The critical gradient is where the upward seepage force equals the buoyant weight of the soil.',
    watch: [
      'Using log base 10 in the falling head formula. It needs the natural log.',
      'Confusing the standpipe area a with the specimen area A.',
      'Reporting the Darcy velocity as the speed of the water. Divide by porosity for travel time.',
      'Counting flow lines or equipotential lines. Count the channels and drops between them.'
    ],
    vids: [['franke', 'permeability seepage'], ['soilmech', 'constant head falling head permeability'], ['genieprep', 'flow net seepage']]
  });

  L('gt-compaction', {
    what: 'Compaction packs soil tighter to make fill stronger and less compressible. Specifications require the field dry unit weight to reach a set percentage of the lab (Proctor) maximum, and this ratio is the relative compaction. For clean sands, relative density does a similar job by placing the soil between its loosest and densest states.',
    how: [
      'Convert the field moist unit weight to dry: γ<sub>d</sub> = γ/(1 + w). Example (SI defaults): 19.5/1.12 = 17.41 kN/m³.',
      'Relative compaction: R = γ<sub>d,field</sub>/γ<sub>d,max</sub> = 17.41/18.5 = 94.1%. Compare with the specified minimum.',
      'Zero air voids line: γ<sub>d</sub> = G<sub>s</sub>γ<sub>w</sub>/(1 + wG<sub>s</sub>/S) with S = 100% is the highest dry unit weight possible at a given water content.',
      'Relative density from void ratios: D<sub>r</sub> = (e<sub>max</sub> − e)/(e<sub>max</sub> − e<sub>min</sub>).'
    ],
    why: 'Water content alone changes the moist unit weight, so compaction is judged on dry unit weight, which counts only the solids packed into the volume. Adding water at first lubricates the grains and lets them pack closer, but past the optimum the water takes up space the solids could fill, so the Proctor curve has a peak. No point can lie above the zero air voids line because that would require less than zero air. Relative density is used for sands because they do not show a clear Proctor peak.',
    watch: [
      'Comparing the field moist unit weight with the Proctor maximum, which is a dry value.',
      'Using w as a percent in γ/(1 + w).',
      'Confusing relative compaction with relative density. They are different ratios and are not interchangeable.',
      'Accepting a test point that plots above the zero air voids line. Something was measured wrong.'
    ],
    vids: [['franke', 'soil compaction Proctor'], ['soilmech', 'compaction relative density'], ['genieprep', 'relative compaction']]
  });

  L('gt-slope', {
    what: 'An infinite slope is a long, uniform slope where a thin layer of soil may slide on a plane parallel to the surface. It is the simplest slope stability model and fits shallow slides of soil over rock or over a weak layer. The factor of safety is the shear strength on the plane divided by the shear stress trying to move it.',
    how: [
      'Take a vertical slice of soil of depth H. On the plane below it, the normal stress is γH·cos²β and the shear stress is γH·cos β·sin β.',
      'Example (SI defaults, no seepage): β = 25°, H = 3 m, γ = 18 kN/m³ gives a normal stress of 44.4 kPa and a shear stress of 20.7 kPa.',
      'Strength on the plane is c′ + σ′·tan φ′ = 10 + 44.4(0.577) = 35.6 kPa.',
      'FS = 35.6/20.7 = 1.72. The closed form is FS = c′/(γH·cos²β·tan β) + tan φ′/tan β.',
      'With seepage parallel to the slope and the water table at the surface, use γ<sub>sat</sub> for the driving stress and multiply the friction term by γ′/γ<sub>sat</sub>.'
    ],
    why: 'Because the slope is long and uniform, the forces on the two sides of any slice cancel, and the slice’s weight is balanced only by the stresses on its base. Resolving the weight into components normal and parallel to the slope gives the stresses directly. For a dry cohesionless soil the depth cancels out and FS = tan φ′/tan β, so such a slope is stable only when it is flatter than the friction angle. Seepage adds pore pressure on the plane, which cuts the effective normal stress and so the friction, by roughly half.',
    watch: [
      'Measuring H perpendicular to the slope when the formula uses vertical depth.',
      'Forgetting the cos² in the normal stress.',
      'Using the dry formula for a saturated slope with seepage.',
      'Applying it to a short or curved slope, where a circular failure analysis is needed.'
    ],
    vids: [['franke', 'infinite slope stability'], ['soilmech', 'infinite slope stability'], ['genieprep', 'slope stability factor of safety']]
  });

  L('gt-coulomb', {
    what: 'Coulomb’s theory finds the earth pressure on a retaining wall by looking at a wedge of soil sliding behind it. Unlike Rankine, it can include friction between the soil and the wall, a tilted wall back, and sloping backfill. It is the usual method when those conditions matter.',
    how: [
      'Gather the angles: soil friction φ′, wall friction δ, wall back tilt θ from vertical, and backfill slope α.',
      'Compute K<sub>a</sub> from the Coulomb formula. Example (SI defaults): φ′ = 30°, δ = 20°, vertical wall, level backfill gives K<sub>a</sub> = 0.297, compared with the Rankine value of 0.333.',
      'Active force: P<sub>a</sub> = ½K<sub>a</sub>γH² = 0.5(0.297)(18)(5²) = 66.9 kN per meter of wall, acting at H/3 above the base.',
      'The force is inclined at δ to the normal of the wall back. Resolve it: horizontal = 66.9·cos 20° = 62.9 kN/m and vertical = 66.9·sin 20° = 22.9 kN/m.'
    ],
    why: 'Coulomb assumed the soil fails along a straight plane, forming a wedge between that plane and the wall. Three forces act on the wedge: its weight, the reaction on the failure plane (inclined at φ′ to the plane’s normal), and the reaction from the wall (inclined at δ). Force equilibrium gives the wall force for any trial plane, and the active force is the largest value over all planes. Wall friction tilts the force downward and reduces its horizontal part, which helps the wall. With δ, θ, and α all zero the result equals Rankine.',
    watch: [
      'Treating P<sub>a</sub> as horizontal. With wall friction or a tilted back it has a vertical component.',
      'Using the sign convention for θ or α from a different textbook. Check the figure that goes with your formula.',
      'Relying on Coulomb’s passive coefficient with large wall friction. The straight failure plane overstates passive resistance.',
      'Applying it to cohesive backfill or with groundwater. The tool assumes neither.'
    ],
    vids: [['franke', 'Coulomb earth pressure'], ['soilmech', 'Coulomb active earth pressure'], ['genieprep', 'Coulomb lateral earth pressure']]
  });

  L('gt-bearing', {
    what: 'The general bearing capacity equation extends Terzaghi’s by adding correction factors for footing shape, embedment depth, and inclined load. This tool uses Meyerhof’s factors and also adjusts for a water table near the footing. It is the form used for most real footings, which are rarely long strips with vertical loads on dry soil.',
    how: [
      'Compute the Meyerhof factors for the friction angle. For φ′ = 30°: N<sub>q</sub> = 18.4, N<sub>c</sub> = 30.14, N<sub>γ</sub> = 15.67.',
      'Compute K<sub>p</sub> = tan²(45° + φ′/2) = 3, then the shape factors. Example (SI defaults, 2 m square footing): s<sub>c</sub> = 1 + 0.2(3)(1) = 1.6 and s<sub>q</sub> = s<sub>γ</sub> = 1.3.',
      'Depth factors with D<sub>f</sub>/B = 0.5: d<sub>c</sub> = 1 + 0.2(1.732)(0.5) = 1.173 and d<sub>q</sub> = d<sub>γ</sub> = 1.087. A vertical load makes the inclination factors 1.',
      'Add the three terms: cohesion 10(30.14)(1.6)(1.173) = 566, surcharge 18(18.4)(1.3)(1.087) = 468, unit weight 0.5(18)(2)(15.67)(1.3)(1.087) = 398. Total q<sub>ult</sub> = 1,432 kPa.',
      'Divide by the factor of safety: 1,432/3 = 477 kPa, or 477(2 × 2) = 1,909 kN on this footing.'
    ],
    why: 'Terzaghi’s solution was for a strip footing, where the soil can only move sideways in one plane. A square or round footing fails in three dimensions, embedment adds shear resistance in the soil above the base, and an inclined load pushes the failure zone to one side and makes it shallower. Meyerhof’s factors adjust each term for those effects. A water table reduces the unit weight to its buoyant value in whichever terms the water reaches, because friction depends on effective stress.',
    watch: [
      'Mixing factor sets. Meyerhof, Hansen, and Vesic factors differ, so use the set your course uses throughout.',
      'Using Terzaghi’s N values with Meyerhof’s correction factors.',
      'Ignoring a water table within a depth B below the base.',
      'Using the long side for B. B is always the shorter dimension.'
    ],
    vids: [['franke', 'general bearing capacity equation'], ['soilmech', 'Meyerhof bearing capacity'], ['genieprep', 'bearing capacity shape depth factors']]
  });

  L('gt-elastic', {
    what: 'When a footing is loaded, the soil under it deforms right away, before any water has time to drain. This immediate or elastic settlement is the main settlement in sands and the first part of settlement in clays. The tool treats the soil as an elastic solid and gives settlement at the center, at a corner or edge, and on average.',
    how: [
      'Pick a soil modulus E<sub>s</sub> and Poisson’s ratio μ for the stress range of interest.',
      'Find the influence factor I for the footing shape and the point of interest. For a square, I is 0.561 at a corner and 1.122 at the center.',
      'Apply S<sub>e</sub> = qB(1 − μ²)I/E<sub>s</sub>.',
      'Example (SI defaults): q = 150 kPa, B = 2 m, μ = 0.3, E<sub>s</sub> = 20,000 kPa. At the center S<sub>e</sub> = 150(2)(0.91)(1.122)/20,000 = 0.0153 m, or 15.3 mm. At a corner it is half that, 7.7 mm.'
    ],
    why: 'The formula comes from integrating the vertical strains under a uniformly loaded area on an elastic half-space, the same model Boussinesq used for stresses. Settlement is proportional to pressure and footing width and inversely proportional to stiffness, and the influence factor carries the geometry. A flexible load settles most at the center because that point feels stress from all the surrounding load. A rigid footing must settle evenly, and its value is close to the average for a flexible one.',
    watch: [
      'Using the gross pressure when the net pressure is what causes settlement.',
      'Using the corner factor for the center or the reverse.',
      'Treating E<sub>s</sub> as a fixed property. It depends on stress level and strain, and the answer is only as good as that estimate.',
      'Forgetting that this model has no correction for embedment or for a hard layer at shallow depth. Both reduce the real settlement.'
    ],
    vids: [['franke', 'elastic settlement'], ['soilmech', 'immediate settlement footing'], ['genieprep', 'elastic settlement shallow foundation']]
  });

  L('gt-wall', {
    what: 'A cantilever retaining wall holds back soil using the weight of the backfill sitting on its heel. Before designing the concrete, you check that the wall as a whole will not tip over, slide forward, or overload the soil under its base. This tool runs those three external stability checks.',
    how: [
      'Find the active force on the vertical plane through the heel. Example (SI defaults): K<sub>a</sub> = 1/3 and H = 6 m give P<sub>a</sub> = 0.5(1/3)(18)(6²) = 108 kN/m at 2 m above the base, an overturning moment of 216 kN·m/m about the toe.',
      'List the vertical loads (stem, base slab, soil over the heel) with their lever arms from the toe. Here they sum to ΣV = 325.5 kN/m with a resisting moment of 695.6 kN·m/m.',
      'Overturning: FS = 695.6/216 = 3.22.',
      'Sliding: FS = ΣV·tan δ<sub>b</sub>/P<sub>a</sub> = 325.5·tan 28°/108 = 1.60.',
      'Base pressure: the resultant is (695.6 − 216)/325.5 = 1.47 m from the toe, so e = 1.8 − 1.47 = 0.33 m, inside B/6 = 0.6 m. Then q = (ΣV/B)(1 ± 6e/B) = 139.7 kPa at the toe and 41.2 kPa at the heel.'
    ],
    why: 'The wall and the soil over its heel act as one rigid block. Earth pressure pushes on the back of that block and tries to rotate it about the toe and slide it along the base, while its weight resists both. The base pressure follows from treating the base as a section under axial load and bending, P/A ± M/S, which for a strip gives the (1 ± 6e/B) form. Keeping the resultant in the middle third keeps the whole base in compression, since soil cannot pull down on the heel.',
    watch: [
      'Taking the wall height to the top of the base slab. The pressure acts over the full height H to the bottom of the base.',
      'Leaving the overturning moment out of the base pressure calculation.',
      'Counting passive resistance at the toe without checking that the soil there will stay in place.',
      'Using the pressure formula when e exceeds B/6. Part of the base then lifts off and the pressure is a triangle over a shorter length.'
    ],
    vids: [['franke', 'retaining wall stability'], ['genieprep', 'retaining wall overturning sliding'], ['kestava', 'cantilever retaining wall stability']]
  });

  L('gt-pile', {
    what: 'A pile carries load into the ground through friction along its shaft and bearing at its tip. This tool estimates the static capacity of a single pile in uniform clay with the α method or in sand with the β method. Piles are used where the soil near the surface is too weak or compressible for shallow footings.',
    how: [
      'Skin friction: Q<sub>s</sub> = f<sub>s</sub> × perimeter × length. End bearing: Q<sub>p</sub> = q<sub>p</sub> × tip area.',
      'In clay, f<sub>s</sub> = α·c<sub>u</sub> and q<sub>p</sub> = 9c<sub>u</sub>. Example (SI defaults): c<sub>u</sub> = 50 kPa with the API correlation gives α = 0.612, so f<sub>s</sub> = 30.6 kPa and q<sub>p</sub> = 450 kPa.',
      'For a 400 mm round pile 15 m long, the perimeter is π(0.4) = 1.257 m and the tip area is 0.1257 m². Q<sub>s</sub> = 30.6(1.257)(15) = 577 kN and Q<sub>p</sub> = 450(0.1257) = 57 kN.',
      'Q<sub>ult</sub> = 577 + 57 = 634 kN. Dividing by a factor of safety of 2.5 gives 253 kN allowable.',
      'In sand, f<sub>s</sub> = K·tan δ·σ′<sub>v,avg</sub> and q<sub>p</sub> = N<sub>q</sub>·σ′<sub>v,tip</sub>, with K, δ, and N<sub>q</sub> from your course tables.'
    ],
    why: 'Shaft resistance is shear strength mobilized on the pile surface. In clay loaded quickly, that strength is the undrained strength reduced by α, because driving remolds the clay next to the pile and stiff clays do not fully bond to it. In sand it is friction, so it grows with the horizontal effective stress pressing on the shaft. End bearing is a deep bearing capacity failure: in clay the factor is about 9, and in sand it scales with the effective stress at the tip. The example shows the usual pattern in clay, where most of the capacity comes from the shaft.',
    watch: [
      'Using the pile’s cross-sectional area for skin friction. Skin friction acts on perimeter times length.',
      'Using total stress in the sand formulas. They need effective stress.',
      'Taking α as 1 for stiff clay. It drops well below 1 as c<sub>u</sub> rises.',
      'Applying single-pile capacity to a group without checking group effects.'
    ],
    vids: [['franke', 'pile capacity'], ['soilmech', 'pile foundation capacity alpha method'], ['genieprep', 'pile capacity skin friction end bearing']]
  });
})();
