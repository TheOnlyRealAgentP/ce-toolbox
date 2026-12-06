// Lessons for the tools in tools-degree.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('sa-failure', {
    what: 'A tension test gives you one strength number, but a real part usually has stress in more than one direction. A failure theory turns the combined stress state into a single value you can compare with that test strength. You use one to find the factor of safety against yielding for ductile materials such as steel, or against fracture for brittle materials such as cast iron and unreinforced concrete.',
    how: [
      'Find the principal stresses. In plane stress the third one is zero, so the three values are σ<sub>1</sub>, σ<sub>2</sub>, and 0. Example (SI defaults): 150 MPa, −50 MPa, and 0.',
      'Tresca: take the largest minus the smallest, 150 − (−50) = 200 MPa. The factor of safety is S<sub>y</sub> divided by that: 250/200 = 1.25.',
      'von Mises: σ′ = √(σ<sub>1</sub>² − σ<sub>1</sub>σ<sub>2</sub> + σ<sub>2</sub>²) = √(22,500 + 7,500 + 2,500) = 180.3 MPa, so n = 250/180.3 = 1.39.',
      'Maximum normal stress (brittle): compare tension with S<sub>ut</sub> and compression with S<sub>uc</sub>. Here 200/150 = 1.33 in tension and 600/50 = 12 in compression, so n = 1.33.',
      'Coulomb-Mohr (brittle): 1/n = σ<sub>max</sub>/S<sub>ut</sub> − σ<sub>min</sub>/S<sub>uc</sub> = 150/200 + 50/600 = 0.833, so n = 1.2.'
    ],
    why: 'Ductile metals yield by slip along planes of high shear, which is why both ductile theories are built on shear. Tresca says yield starts when the largest shear stress reaches the value it has at yield in a tension test. von Mises says it starts when the energy that distorts the shape (as opposed to changing the volume) reaches its tension-test value, and it matches experiments a little better. Brittle materials fail by cracking on the plane of largest tension and are much stronger in compression, so their theories use normal stress and two different strengths.',
    watch: [
      'Forgetting the zero principal stress. If σ<sub>1</sub> and σ<sub>2</sub> have the same sign, the largest shear is out of plane and Tresca uses the larger stress minus zero.',
      'Using a ductile theory for a brittle material, or the other way round.',
      'Entering S<sub>uc</sub> as a negative number. The formulas here take it as a positive magnitude.',
      'Expecting Tresca and von Mises to agree. Tresca is never higher, and the gap is largest in pure shear (about 15%).'
    ],
    vids: [['efficient', 'failure theories Tresca von Mises'], ['lessboring', 'failure theories'], ['structurefree', 'von Mises stress']]
  });

  L('sa-influence', {
    what: 'A shear or moment diagram shows the effect of fixed loads at every point along a beam. An influence line does the reverse: it shows the effect at one fixed point as a single unit load moves across the beam. You need it for bridges, crane girders, and floors with movable loads, where the question is where to put the load to get the worst case.',
    how: [
      'Pick the response you want (reaction, shear at a section, or moment at a section) and place a unit load at a distance x from the left support.',
      'Write the response as a function of x. For the moment at a on a simple span it is x(L − a)/L up to the section and a(L − x)/L beyond it, a triangle with its peak at the section.',
      'Example (SI defaults): L = 20 m and a = 8 m give a peak of 8(12)/20 = 4.8 m. The shear line jumps from −0.4 to +0.6 at the section.',
      'For concentrated loads, multiply each load by the ordinate under it and add. The worst case has a load sitting on the peak. Here a 145 kN axle at the section, the other 145 kN axle at 12.3 m (ordinate 3.08) and the 35 kN axle at 3.7 m (ordinate 2.22) give 145(4.8) + 145(3.08) + 35(2.22) = 1,220 kN·m.',
      'For a uniform load, multiply the intensity by the area under the line: 9.3 kN/m × ½(20)(4.8) = 446.4 kN·m. The total is 1,666.7 kN·m.',
      'Repeat with the shear and reaction lines. Put the lane load only over the part of the line with the sign you want.'
    ],
    why: 'The beam is linear, so the effect of a load P at x is just P times the effect of a unit load at x, and the effects of several loads add. That makes one unit-load solution enough for any loading. The Müller-Breslau principle gives the shape quickly: remove the restraint that carries the response, give it a unit displacement, and the deflected shape is the influence line. For a determinate beam those shapes are straight lines, which is why the peak effect always occurs with a load at a kink.',
    watch: [
      'Reading an influence line as a moment diagram. Its horizontal axis is the load position, not the location along the beam where the moment acts.',
      'Putting the heaviest axle on the peak without trying the other axles there, or the truck facing the other way.',
      'Loading the whole span with the lane load for shear. Load only the positive (or only the negative) part.',
      'Units: moment ordinates are lengths, shear and reaction ordinates have no units.'
    ],
    vids: [['drstructure', 'influence lines'], ['structurefree', 'influence lines beams'], ['michaelson', 'influence lines moving loads']]
  });

  L('wr-drag', {
    what: 'A fluid moving past a body pushes on it in the flow direction. That force is drag, and it comes from pressure differences around the body and from friction in the thin boundary layer next to the surface. You need it for wind and current loads on piers, signs, pipes, and vehicles, and the Reynolds number tells you which kind of flow you are in.',
    how: [
      'Compute the Reynolds number Re = ρVL/μ with the length the drag coefficient is based on. Example (SI defaults): 998.2(2)(0.5)/0.001002 = 996,000.',
      'Look up C<sub>D</sub> for your shape at that Reynolds number. The example uses 1.2.',
      'Drag is F<sub>D</sub> = C<sub>D</sub>·½ρV²·A = 1.2 × ½(998.2)(2²) × 0.2 = 479 N. Power is force times velocity: 479 × 2 = 958 W.',
      'For a flat plate, compute Re<sub>x</sub> at the distance x from the leading edge: 998.2(2)(0.1)/0.001002 = 199,000.',
      'If Re<sub>x</sub> is below about 5×10⁵ the layer is laminar and δ = 5x/√Re<sub>x</sub> = 5(0.1)/446 = 1.12 mm.'
    ],
    why: 'The Reynolds number is the ratio of inertia forces to viscous forces, so two flows with the same Re around the same shape look alike. That is why one chart of C<sub>D</sub> against Re covers every size, speed, and fluid. Drag scales with ½ρV², the pressure the flow would produce if it were brought to rest. At a wall the fluid sticks to the surface, and viscosity spreads that slowdown outward as the fluid travels downstream, so the boundary layer grows with distance and thins as the Reynolds number rises.',
    watch: [
      'Using a C<sub>D</sub> from a different Reynolds number range. For spheres and cylinders it drops sharply near Re of a few hundred thousand.',
      'Using the wrong area. Bluff bodies use frontal area, while wings and plates aligned with the flow usually use planform area.',
      'Mixing dynamic viscosity μ with kinematic viscosity ν = μ/ρ.',
      'Applying the Blasius thickness to a turbulent layer. Past about Re<sub>x</sub> = 5×10⁵ the layer is much thicker.'
    ],
    vids: [['fluidmatters', 'drag coefficient'], ['efficient', 'aerodynamic drag'], ['cimbala', 'flat plate boundary layer']]
  });

  L('gn-ci', {
    what: 'A sample mean is only an estimate of the true mean, and a different sample would give a different number. A confidence interval puts a range around the estimate, and a t-test asks whether the data are consistent with a claimed value. You use both for lab results such as concrete strengths, soil test values, and traffic counts.',
    how: [
      'Compute the sample mean and standard deviation. Example (defaults): ten values with mean 12.1 and s = 0.279.',
      'Standard error = s/√n = 0.279/√10 = 0.0882.',
      'Look up the t value for n − 1 = 9 degrees of freedom at your confidence level. For 95% two-sided it is 2.262.',
      'Confidence interval = mean ± t × standard error = 12.1 ± 2.262(0.0882) = 12.1 ± 0.20, or 11.90 to 12.30.',
      'To test H₀: μ = 12, compute t = (12.1 − 12)/0.0882 = 1.13. That is smaller than 2.262, and the p-value is 0.286, so you do not reject H₀.'
    ],
    why: 'Sample means vary less than single readings, and their spread is σ/√n. If you knew σ you could use the normal distribution. You only have the estimate s, and that extra uncertainty widens the distribution into Student’s t, which has heavier tails for small samples and approaches the normal curve as n grows. The interval and the test are the same calculation seen two ways: a value is rejected at the 5% level exactly when it lies outside the 95% interval.',
    watch: [
      'Reading a 95% interval as a 95% chance that the true mean is inside this particular interval. The 95% describes how often the method captures the mean over many samples.',
      'Dividing by n in place of n − 1 for the sample standard deviation.',
      'Using z = 1.96 with a small sample. With 10 values the right multiplier is 2.262.',
      'Saying H₀ is proven when it is not rejected. A large p-value only means the data do not contradict it.'
    ],
    vids: [['leonard', 'confidence interval for the mean t distribution'], ['oct', 'one sample t test'], ['khan', 'confidence interval t statistic']]
  });
})();
