// Lessons for the tools in tools-general.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('bod', {
    what: 'Biochemical oxygen demand (BOD) is the oxygen that microorganisms use while breaking down the organic matter in a water sample. It measures how strong a wastewater is and how much it will deplete oxygen in a stream. This tool gives the BOD exerted after t days from the ultimate BOD and a first-order rate constant.',
    how: [
      'Correct the rate constant for temperature: k<sub>T</sub> = k₂₀·θ<sup>(T − 20)</sup>. At 20°C there is no change, so k = 0.23 per day in the default example.',
      'Compute the exponent: k·t = 0.23(5) = 1.15.',
      'BOD exerted: BOD<sub>t</sub> = L₀(1 − e<sup>−kt</sup>) = 300(1 − e<sup>−1.15</sup>) = 300(0.683) = 205 mg/L.',
      'BOD remaining is L₀ − BOD<sub>t</sub> = 95 mg/L.',
      'To go the other way, from a 5-day lab result to ultimate BOD, rearrange: L₀ = BOD₅/(1 − e<sup>−5k</sup>).'
    ],
    why: 'The model assumes the rate of oxygen use is proportional to the organic matter still left, which is first-order decay: dL/dt = −kL. Integrating gives L = L₀e<sup>−kt</sup> for what remains, and the oxygen already used is the difference from L₀. Microbes work faster in warm water, and the θ factor is an empirical way to scale k with temperature.',
    watch: [
      'Mixing base-e and base-10 rate constants. Multiply a base-10 constant by 2.303 before using it here.',
      'Confusing BOD exerted with BOD remaining.',
      'Treating BOD₅ as the ultimate BOD. In the example only 68% has been exerted at 5 days.'
    ],
    vids: [['sturm', 'BOD calculation'], ['genieprep', 'BOD ultimate BOD5'], ['directhub', 'BOD rate constant']]
  });

  L('econ', {
    what: 'Money now is worth more than the same amount later, because it can earn interest in between. Compound interest factors convert a cash flow at one time into its equivalent at another, so you can compare alternatives with different timing. This tool lists the standard factors for a given rate i and number of periods n.',
    how: [
      'Draw a cash flow diagram: a time line with arrows for each receipt and payment.',
      'Decide what you have and what you want. The factor name reads “find/given”, so P/F means find P given F.',
      'Compute or look up the factor. Example (defaults, 8%, 10 periods): F/P = (1.08)¹⁰ = 2.1589, so $1,000 now grows to $2,158.92.',
      'For a uniform series: P/A = 6.7101, so $1,000 at the end of each of 10 years is worth $6,710.08 today.',
      'Bring every cash flow to the same point in time, then add or compare.'
    ],
    why: 'Each period the balance is multiplied by (1 + i), so after n periods a present amount has grown by (1 + i)ⁿ. That single idea gives F/P and its reciprocal P/F. A uniform series is a sum of single payments, each compounded for a different number of periods. That sum is a geometric series, and its closed form is the F/A factor. The gradient factors come from the same kind of sum.',
    watch: [
      'Using an annual rate with monthly periods. The rate and the period must match: divide a nominal annual rate by 12 for months.',
      'Entering the rate as 8 where a formula needs 0.08.',
      'Off-by-one timing. P/A places P one period before the first payment, and the gradient series starts with zero in period 1.'
    ],
    vids: [['econguy', 'time value of money factors'], ['e4f', 'engineering economics present worth'], ['emmanuel', 'time value of money']]
  });

  L('interp', {
    what: 'Tables list values only at certain points. Linear interpolation estimates a value between two rows by assuming the quantity changes along a straight line between them. You use it constantly with property tables and design charts.',
    how: [
      'Pick the two rows that bracket your x. Example (defaults): kinematic viscosity of water is 1.003 at 20°C and 0.893 at 25°C, and you want 22°C.',
      'Find the fraction of the way across: (x − x₁)/(x₂ − x₁) = (22 − 20)/(25 − 20) = 0.4.',
      'Move the same fraction between the y values: y = 1.003 + 0.4(0.893 − 1.003) = 1.003 − 0.044 = 0.959.',
      'Sanity check: the answer must lie between y₁ and y₂ and be closer to the row that x is closer to.'
    ],
    why: 'Over a short interval most smooth curves are close to a straight line, and similar triangles give the formula. The error grows with the curvature of the function and with the spacing between rows. Outside the two points the same formula extrapolates, which is much less reliable.',
    watch: [
      'Pairing x₁ with y₂. Keep each row together.',
      'Losing the sign when y decreases as x increases.',
      'Interpolating linearly across a wide gap in a strongly curved table, such as vapor pressure.'
    ],
    vids: [['oct', 'linear interpolation'], ['e4f', 'linear interpolation'], ['khan', 'linear interpolation']]
  });

  L('convert', {
    what: 'Engineering work in the United States moves between US customary and SI units all the time. This tool converts one value into every other unit of the same kind. Knowing how to do it by hand, and how to check it, prevents the most common class of homework errors.',
    how: [
      'Write the value with its unit.',
      'Multiply by a fraction equal to one, with the unit you want on top and the unit you have on the bottom. Example: 1 ft × (0.3048 m / 1 ft) = 0.3048 m.',
      'Chain fractions for compound units, and raise the factor to the same power as the unit: 1 ft² = (0.3048)² m² = 0.0929 m².',
      'Cancel units on paper. If what is left is not the unit you wanted, the setup is wrong.',
      'Check the size of the answer against something you know: a meter is about 3.3 ft, and a kip is about 4.45 kN.'
    ],
    why: 'A conversion factor is a ratio of two equal quantities, so multiplying by it changes the number and the unit without changing the physical amount. Temperature is the exception, because the Celsius and Fahrenheit scales have different zero points, so a temperature needs an offset as well as a scale factor. Percent slope is the tangent of the angle times 100, which is not proportional to the angle.',
    watch: [
      'Confusing pound-mass with pound-force, or mass with weight. A slug is 32.2 lbm.',
      'Forgetting to square or cube the factor for area and volume.',
      'Converting a temperature difference with the offset. A change of 10°C is a change of 18°F.',
      'Mixing psi with psf, or ksi with ksf. They differ by a factor of 144.'
    ],
    vids: [['oct', 'unit conversion dimensional analysis'], ['khan', 'unit conversion'], ['vanbiezen', 'unit conversions']]
  });

  L('ref-water', {
    what: 'This table lists the properties of water you need for fluid mechanics and hydraulics: density ρ, unit weight γ, dynamic viscosity μ, kinematic viscosity ν, and vapor pressure, by temperature. They feed Reynolds number, head loss, hydrostatic force, and cavitation checks.',
    how: [
      'Find the row for your water temperature, in the SI or the US table.',
      'Read the column headings carefully. Viscosity columns carry a multiplier, so a table entry of 1.003 under ν (×10⁻⁶ m²/s) means 1.003 × 10⁻⁶ m²/s.',
      'Use γ for pressure and force (p = γh), ρ for momentum and mass flow, and ν for Reynolds number (Re = VD/ν).',
      'For a temperature between rows, interpolate. Example: ν at 22°C lies 40% of the way from 1.003 (20°C) to 0.893 (25°C), which is 0.959 × 10⁻⁶ m²/s.',
      'If no temperature is given, most textbook problems mean about 20°C (68°F) or 4°C, and many use γ = 9.81 kN/m³ or 62.4 lb/ft³.'
    ],
    why: 'Viscosity falls quickly as water warms because the molecules move more freely, which is why Reynolds number is sensitive to temperature. Density changes very little and peaks near 4°C. Vapor pressure rises steeply with temperature and reaches atmospheric pressure at the boiling point. The two viscosities are related by ν = μ/ρ.',
    watch: [
      'Dropping the power of ten on viscosity.',
      'Using μ where the formula needs ν, or the reverse.',
      'Comparing a gauge pressure with the vapor pressure, which is listed as absolute.',
      'Using ρ in lbm/ft³ where slugs are needed.'
    ],
    vids: [['fluidmatters', 'fluid properties viscosity'], ['efficient', 'understanding viscosity'], ['vanbiezen', 'fluid mechanics density viscosity']]
  });

  L('ref-hydraulics', {
    what: 'These are the empirical coefficients that hydraulic formulas depend on: Manning’s n for open channels, Hazen-Williams C for water pipes, absolute roughness ε for the Moody diagram, and the rational method runoff coefficient C. None of them can be derived. They come from experiments and field experience.',
    how: [
      'Match the coefficient to the formula: n goes with Manning’s equation, Hazen-Williams C with the Hazen-Williams equation, ε with Darcy-Weisbach friction factors, and runoff C with Q = CiA.',
      'Find the surface, pipe material, or land use that best matches your problem.',
      'If the table gives a range, use the value your course or local design manual specifies. If you have to choose, pick toward the conservative end for the question being asked.',
      'For a drainage area with several land uses, compute an area-weighted average runoff coefficient.'
    ],
    why: 'Friction in real channels and pipes depends on surface texture, which is too irregular to model from first principles, so each formula folds it into one measured number. A larger n or ε means a rougher surface and more head loss. A larger Hazen-Williams C means a smoother pipe, the opposite direction. The runoff coefficient is the fraction of rainfall that runs off, so paved surfaces are near 1 and lawns are much lower.',
    watch: [
      'Confusing Hazen-Williams C with the rational method C. They are unrelated.',
      'Using a new-pipe coefficient for an old pipe. Roughness grows with age.',
      'Using ε without dividing by the diameter in matching units. The Moody diagram needs ε/D.',
      'Using Hazen-Williams for fluids other than water at ordinary temperatures.'
    ],
    vids: [['clearcreek', 'Mannings equation'], ['hydromohsen', 'Manning roughness coefficient'], ['fluidmatters', 'Moody diagram friction factor']]
  });

  L('ref-materials', {
    what: 'This page lists typical properties of structural materials (modulus of elasticity, yield and ultimate strength, unit weight), typical unit weights of soils and other materials, and the standard US reinforcing bar sizes. They are the starting numbers for most structures and geotechnical homework.',
    how: [
      'Use E for stiffness calculations: deflection, axial deformation, and buckling.',
      'Use F<sub>y</sub> and F<sub>u</sub> for strength checks, and check which steel grade your problem names.',
      'Use unit weight times volume to get self-weight. For a beam, unit weight times cross-section area gives the weight per unit length.',
      'For rebar, read the bar area from the table and multiply by the number of bars to get A<sub>s</sub>.',
      'A US bar number is the diameter in eighths of an inch, so a No. 8 bar is 1 in. across.'
    ],
    why: 'E is nearly the same for all structural steels, so a stronger steel does not reduce deflection. Strength varies a lot with grade. Concrete properties depend on the mix, which is why design uses the specified strength f′<sub>c</sub>. Soil unit weights depend on density and water content, so the table gives only rough ranges.',
    watch: [
      'Assuming a higher grade of steel is stiffer. E does not change.',
      'Using a table unit weight for soil when the problem gives one.',
      'Using the nominal bar diameter to compute area for larger bars. Read the area from the table.',
      'Mixing ksi and psi, or kN/m³ and pcf.'
    ],
    vids: [['efficient', 'material properties stress strain curve'], ['jhanson', 'stress strain diagram'], ['kestava', 'rebar sizes and areas']]
  });

  L('ref-constants', {
    what: 'These are the constants and conversions that appear again and again in civil engineering problems, in both SI and US units. Having them in one place saves time, and memorizing the most common ones helps on closed-book exams.',
    how: [
      'Find the quantity in the table and read the value for your unit system.',
      'Stay in one system through a whole problem. Convert the given data first, not partway through.',
      'Carry units through every line of the calculation so a wrong constant shows up as units that do not cancel.',
      'Round at the end, not along the way.'
    ],
    why: 'Most of these values are definitions or agreed standards, such as standard gravity and standard atmospheric pressure. Textbooks round them differently, for example g = 9.81 or 9.807 m/s², so small differences from an answer key often come from the constants and not from the method.',
    watch: [
      'Using g = 9.81 with feet, or 32.2 with meters.',
      'Using the unit weight of water (62.4 lb/ft³) where the density in slugs (1.94) is needed.',
      'Assuming a different rounding of a constant is an error in your work. Check which value your course uses.'
    ],
    vids: [['oct', 'unit conversion dimensional analysis'], ['genieprep', 'FE exam units and conversions'], ['mattson', 'FE exam units']]
  });
})();
