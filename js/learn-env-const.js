// Lessons for the tools in tools-env-const.js (environmental, construction and economics, general, math reference).
(function () {
  'use strict';
  const L = CE.learn;

  // ---------------- Environmental ----------------

  L('en-dosag', {
    what: 'When wastewater enters a river, bacteria eat the organic matter and use up dissolved oxygen (DO). The river takes oxygen back in from the air at the same time. The Streeter-Phelps model tracks the gap between saturation and actual DO, called the deficit, as the water moves downstream. You use it to find the lowest DO and where it happens, which decides whether fish survive and how much treatment the discharge needs.',
    how: [
      'Mix the river and the waste at the outfall with a flow-weighted average. SI example: L₀ = (5·2 + 0.5·40)/5.5 = 5.45 mg/L and DO = (5·8 + 0.5·2)/5.5 = 7.45 mg/L.',
      'Find the initial deficit: D₀ = DO<sub>sat</sub> − DO<sub>mix</sub> = 9.1 − 7.45 = 1.65 mg/L.',
      'Compute the critical time t<sub>c</sub> from the formula below. With k<sub>d</sub> = 0.3 and k<sub>r</sub> = 0.6 per day it is 1.11 days.',
      'Put t<sub>c</sub> into the deficit equation: D<sub>c</sub> = 1.95 mg/L, so the minimum DO is 9.1 − 1.95 = 7.15 mg/L.',
      'Convert time to distance with the stream velocity: x<sub>c</sub> = V·t<sub>c</sub> = 0.3 m/s × 1.11 days × 86,400 s/day ≈ 28.9 km.'
    ],
    why: 'Two first-order processes compete. BOD decay removes oxygen at a rate k<sub>d</sub>·L, and reaeration adds it at a rate k<sub>r</sub>·D, because oxygen transfer from air speeds up as the deficit grows. Just below the outfall decay wins and DO falls. Farther down, less BOD is left and the deficit is larger, so reaeration wins and DO recovers. The low point is where the two rates are equal.',
    watch: [
      'Using 5-day BOD where the model needs ultimate BOD. Convert first: L = BOD₅ / (1 − e<sup>−5k</sup>).',
      'Mixing base-10 and base-e rate constants. The base-e value is 2.303 times the base-10 value.',
      'Forgetting to correct k<sub>d</sub> and k<sub>r</sub> to the stream temperature before you use them.',
      'Reporting the deficit as the DO. The DO is saturation minus the deficit.'
    ],
    vids: [['sturm', 'Streeter-Phelps'], ['genieprep', 'dissolved oxygen sag curve'], ['directhub', 'Streeter Phelps oxygen sag']]
  });

  L('en-mix', {
    what: 'A mass balance at a junction: two streams with different concentrations join and mix completely. The result is a flow-weighted average concentration. This is the first step of almost every water quality problem, from a wastewater outfall to blending two water sources.',
    how: [
      'Draw a box around the mixing point. Mass in equals mass out because nothing reacts or settles inside the box.',
      'Write the balance: Q₁C₁ + Q₂C₂ = (Q₁ + Q₂)·C.',
      'Solve for C. SI example: (2·5 + 0.5·50) / (2 + 0.5) = 35 / 2.5 = 14 mg/L.',
      'For a mass load, multiply flow by concentration and convert units: 2.5 m³/s × 14 mg/L × 86.4 = 3,024 kg/day.'
    ],
    why: 'Mass is conserved. Flow times concentration is a mass rate (volume per time × mass per volume), so mass rates add even though concentrations do not. The factors 86.4 and 8.34 are only unit conversions: 86.4 turns (m³/s)(mg/L) into kg/day, and 8.34 lb/gal is the weight of water that turns (MGD)(mg/L) into lb/day.',
    watch: [
      'Averaging the two concentrations without weighting by flow.',
      'Mixing flow units between the two streams, such as m³/s for one and L/s for the other.',
      'Using this balance for something that reacts or settles between the two points. It only holds for a conservative substance at the mixing point.'
    ],
    vids: [['sturm', 'mass balance mixing'], ['genieprep', 'mass balance concentration'], ['learncheme', 'mixing mass balance']]
  });

  L('en-reactor', {
    what: 'A reactor is a tank where a contaminant breaks down while water flows through. The two ideal models are the CSTR, where the contents are fully mixed, and the PFR, where water moves through like a plug with no mixing along the length. You use them to find the effluent concentration from a tank, or the tank volume needed to reach a target.',
    how: [
      'Compute the hydraulic detention time θ = V/Q. Example: 1,000 / 500 per day = 2 days.',
      'Pick the reaction order from the rate law: zero order (r = −k), first order (r = −kC), or second order (r = −kC²).',
      'Use the matching equation from the table. First-order CSTR example: C = C₀ / (1 + kθ) = 100 / (1 + 0.5·2) = 50 mg/L.',
      'For comparison, a PFR with the same numbers gives C = C₀·e<sup>−kθ</sup> = 100·e<sup>−1</sup> ≈ 37 mg/L.',
      'To size a tank, rearrange the same equation for θ and multiply by Q.'
    ],
    why: 'Both models come from a mass balance: in − out − reacted = accumulation, which is zero at steady state. In a CSTR the whole tank sits at the effluent concentration, so the reaction runs at its slowest rate everywhere. In a PFR the concentration falls gradually along the length, so the early part reacts faster. That is why a PFR removes more than a CSTR of the same size for any order above zero, and why several CSTRs in series approach PFR behavior.',
    watch: [
      'Using the PFR equation for a mixed tank, or the reverse. Check the problem statement for "completely mixed" or "plug flow".',
      'Units of k that do not match the order: mg/L·day for zero, 1/day for first, L/mg·day for second.',
      'For tanks in series, putting the detention time of one tank where the formula wants the total.',
      'Rate constants given in base 10. Multiply by 2.303 to get base e.'
    ],
    vids: [['learncheme', 'CSTR PFR first order'], ['sturm', 'CSTR reactor mass balance'], ['genieprep', 'CSTR PFR']]
  });

  L('en-settle', {
    what: 'Sedimentation removes particles by letting them sink. This tool does two things: it finds how fast a single particle settles using Stokes’ law, and it computes the loading rates used to size a clarifier. The key design number is the overflow rate Q/A, which acts like a critical settling velocity.',
    how: [
      'Compute the Stokes settling velocity. Default example (0.05 mm sand, specific gravity 2.65, water at 20°C): v<sub>s</sub> = 9.81(2650 − 998.2)(5×10⁻⁵)² / (18 × 1.002×10⁻³) = 0.00225 m/s, about 194 m/day.',
      'Check the particle Reynolds number. Here it is 0.11, below 1, so Stokes’ law applies.',
      'Compute the overflow rate. SI example: plan area = 30 × 10 = 300 m², so Q/A = 10,000 / 300 = 33.3 m/day.',
      'Compare: v<sub>s</sub> (194 m/day) is greater than Q/A (33.3 m/day), so an ideal basin removes all particles of this size.',
      'Check detention time V/Q = (300 × 3.5) / 10,000 day = 2.52 hours and weir loading Q/L<sub>w</sub> = 10,000 / 40 = 250 m³/day per metre.'
    ],
    why: 'Stokes’ law is a force balance on a small sphere: its buoyant weight equals the viscous drag at terminal velocity. Drag grows with velocity, so the particle stops accelerating almost at once. In an ideal basin a particle entering at the surface must fall the full depth H during the detention time V/Q. The velocity needed is H / (V/Q) = Q/A, so removal depends on plan area and not on depth.',
    watch: [
      'Leaving the diameter in mm. Stokes’ law needs metres, and the diameter is squared.',
      'Using Stokes’ law when the Reynolds number is well above 1. The drag law changes and the real velocity is lower.',
      'Using the tank cross-section instead of the plan (surface) area for the overflow rate.',
      'Forgetting that slower particles are still partly removed, in the ratio v<sub>s</sub> / (Q/A).'
    ],
    vids: [['genieprep', 'Stokes law settling velocity'], ['directhub', 'overflow rate sedimentation tank'], ['awc', 'surface overflow rate']]
  });

  L('en-as', {
    what: 'Activated sludge is the most common biological wastewater treatment process: bacteria in an aerated tank eat the dissolved organic matter, then settle out in a clarifier and are returned to the tank. Operators and designers describe the process with a few ratios. This tool computes them: detention time, solids retention time (sludge age), food-to-microorganism ratio, sludge volume index, and the return sludge rate.',
    how: [
      'Hydraulic retention time: θ = V/Q. SI example: 3,000 / 10,000 day = 7.2 hours.',
      'F/M ratio: food in per day divided by bacteria in the tank. Q·S₀ / (V·X) = (10,000 × 200) / (3,000 × 2,500) = 0.27 per day.',
      'Solids retention time: solids in the tank divided by solids leaving per day. θ<sub>c</sub> = (3,000 × 2,500) / (150 × 8,000 + 9,850 × 15) = 5.6 days.',
      'Sludge volume index: SVI = 250 mL/L × 1,000 / 2,500 mg/L = 100 mL/g.',
      'Return ratio from a solids balance on the aeration tank: Q<sub>r</sub>/Q = X / (X<sub>r</sub> − X) = 2,500 / 5,500 = 0.45.'
    ],
    why: 'Every one of these is a mass balance or a ratio of masses. θ<sub>c</sub> is the average time a bacterial cell stays in the system, and it controls how fast the bacteria must grow, which sets effluent quality. Because the clarifier returns the solids, θ<sub>c</sub> is much longer than the water detention time. F/M says the same thing from the food side: a low F/M means hungry bacteria and cleaner effluent. SVI measures how well the sludge compacts, which tells you whether the clarifier will work.',
    watch: [
      'Confusing θ (hours, for the water) with θ<sub>c</sub> (days, for the solids).',
      'Mixing MLSS and MLVSS. Use the one your course defines F/M with, and use MLSS for SVI.',
      'Leaving the effluent solids term out of θ<sub>c</sub> when the problem gives it.',
      'In US units, forgetting the 8.34 lb/(MG·mg/L) factor when a mass per day is asked for.'
    ],
    vids: [['awc', 'F/M ratio activated sludge'], ['genieprep', 'activated sludge solids retention time'], ['directhub', 'activated sludge']]
  });

  L('en-disinfect', {
    what: 'Disinfection kills or inactivates pathogens with a chemical such as chlorine. Regulators set a required CT, the product of disinfectant residual C and contact time T, for each organism. This tool checks whether a contact tank provides enough CT and uses Chick’s law to estimate the kill for a given time.',
    how: [
      'Find the theoretical detention time V/Q, then reduce it for short-circuiting: T₁₀ = baffling factor × V/Q. Example: 0.5 × 60 = 30 min.',
      'Multiply by the residual: CT = 1 mg/L × 30 min = 30 mg·min/L.',
      'Compare with the required CT from the regulatory table: 30 / 20 = 1.5, so the tank meets the requirement.',
      'For Chick’s law, N/N₀ = e<sup>−kt</sup>. With k = 0.2 per minute and t = 30 min, N/N₀ = e<sup>−6</sup> = 0.0025, which is 6 / 2.303 = 2.6 log inactivation.',
      'For a target log removal, solve for time: t = 2.303 × 3 / 0.2 = 34.5 min for 3-log.'
    ],
    why: 'Chick’s law says organisms die at a rate proportional to how many are left, which gives exponential decay. The rate also rises with disinfectant concentration, so dose and time can trade off, and that is why the rule is written as a product CT. T₁₀ is the time that 90% of the water stays in the tank for at least. It is used instead of V/Q because real tanks short-circuit and the fastest water gets the least contact.',
    watch: [
      'Using the theoretical detention time V/Q for CT without applying the baffling factor.',
      'Confusing percent and log removal: 99% is 2-log, 99.9% is 3-log.',
      'Using the dose instead of the residual measured at the tank outlet for C.',
      'Reading required CT at the wrong temperature or pH. Colder water and higher pH need more CT for chlorine.'
    ],
    vids: [['awc', 'CT calculation chlorine'], ['genieprep', 'disinfection CT'], ['directhub', 'Chick law disinfection']]
  });

  L('en-chem', {
    what: 'Hardness is the calcium and magnesium in water, which cause scale and waste soap. Alkalinity is the water’s capacity to neutralize acid, mostly from bicarbonate. Both are reported "as CaCO₃" so that different ions can be added together. You need these numbers to classify a water and to plan softening.',
    how: [
      'Convert each ion from mg/L to milliequivalents per litre: meq/L = (mg/L) / equivalent weight. Example: Ca 80 / 20.04 = 3.99, Mg 24.3 / 12.15 = 2.00, HCO₃ 183 / 61.02 = 3.00.',
      'Multiply meq/L by 50.04 to get mg/L as CaCO₃: calcium hardness ≈ 200, magnesium hardness ≈ 100.',
      'Total hardness = 200 + 100 ≈ 300 mg/L as CaCO₃. Alkalinity = 3.00 × 50.04 ≈ 150 mg/L as CaCO₃.',
      'Carbonate hardness is the smaller of total hardness and alkalinity (150). Noncarbonate hardness is the rest (150).',
      'For pH: [H⁺] = 10<sup>−7.5</sup> = 3.2×10⁻⁸ mol/L.'
    ],
    why: 'Ions react in proportion to their charge, not their mass. The equivalent weight is the molar mass divided by the charge, so one milliequivalent of calcium balances one milliequivalent of bicarbonate. Expressing everything as CaCO₃ (equivalent weight 50.04) puts all species on that common scale. Carbonate hardness is the part paired with bicarbonate, which lime can remove. Noncarbonate hardness is paired with ions such as sulfate and chloride and needs soda ash.',
    watch: [
      'Adding mg/L of calcium and magnesium directly. Convert each to meq/L or to CaCO₃ first.',
      'Using molar mass where the equivalent weight is needed. Calcium is 40.08 g/mol but 20.04 g/eq.',
      'Treating alkalinity as bicarbonate only at high pH. Above about pH 8.5 carbonate and hydroxide matter, and this tool does not include them.',
      'Reporting carbonate hardness larger than total hardness.'
    ],
    vids: [['genieprep', 'hardness as CaCO3'], ['directhub', 'hardness alkalinity'], ['oct', 'pH and hydrogen ion concentration']]
  });

  L('en-pop', {
    what: 'Water and wastewater systems are sized for the population at the end of the design period, often 20 years or more ahead. This tool projects population from two census counts with three common models, then turns the result into average and peak water demand.',
    how: [
      'Arithmetic: add the same number of people each year. Rate = (28,000 − 20,000) / 10 = 800 per year, so P = 28,000 + 800 × 20 = 44,000.',
      'Geometric: grow by the same percentage each year. k = ln(28,000 / 20,000) / 10 = 0.0336 per year, so P = 28,000·e<sup>0.0336×20</sup> ≈ 54,900.',
      'Logistic: growth slows as the population nears a saturation value S. The tool fits the curve through the two counts and gives about 46,700.',
      'Choose the model that suits the community, then multiply by per capita demand. SI example with the arithmetic result: 44,000 × 400 L/day = 17,600 m³/day.',
      'Apply the peaking factor for the design flow: 17,600 × 1.8 = 31,680 m³/day.'
    ],
    why: 'Each model is an assumption about growth rate. Arithmetic assumes dP/dt is constant, which fits older, built-out towns. Geometric assumes dP/dt is proportional to P, which fits young, fast-growing areas but overshoots over long periods. Logistic assumes growth slows as land or resources run out. Pipes and plants are sized for peak demand, not the average, because demand swings through the day and the season.',
    watch: [
      'Measuring t from the wrong census. The arithmetic and geometric forms here start from the later count.',
      'Using geometric growth for a long horizon without checking that the answer is believable.',
      'Forgetting the peaking factor when sizing a pipe or pump.',
      'Unit slips in demand: litres per person per day to m³/day needs a divide by 1,000, and gallons per day to MGD a divide by 10⁶.'
    ],
    vids: [['genieprep', 'population projection'], ['directhub', 'population forecasting water demand'], ['mastercivil', 'population forecasting']]
  });

  L('en-ppm', {
    what: 'Air pollutant concentrations are reported either as parts per million by volume (ppm) or as mass per volume (mg/m³ or µg/m³). Standards and instruments do not always agree on which, so you often have to convert. Unlike water, the conversion for a gas depends on the molecular weight, temperature, and pressure.',
    how: [
      'Find the molar volume of air at the stated conditions: V<sub>m</sub> = RT/P. At 25°C and 1 atm it is 0.082057 × 298.15 / 1 = 24.47 L/mol.',
      'Convert: mg/m³ = ppm × MW / V<sub>m</sub>. Example for 9 ppm of carbon monoxide (MW 28.01): 9 × 28.01 / 24.47 = 10.3 mg/m³.',
      'To go the other way, ppm = (mg/m³) × V<sub>m</sub> / MW.',
      'Multiply mg/m³ by 1,000 if the standard is in µg/m³: 10,300 µg/m³.'
    ],
    why: 'For an ideal gas, a mole of any gas takes up the same volume at a given temperature and pressure. So a volume fraction (ppm) is also a mole fraction. Multiplying moles by molecular weight gives mass, and dividing by the molar volume gives mass per volume of air. Heavier molecules give more mg/m³ for the same ppm, and warm or thin air gives less.',
    watch: [
      'Using the water rule "1 ppm = 1 mg/L" for a gas. It does not apply to air.',
      'Using 22.4 L/mol (0°C) when the problem is at 25°C, where it is 24.47 L/mol.',
      'Leaving temperature in °C in RT/P. Use kelvin.'
    ],
    vids: [['genieprep', 'ppm to mg/m3 air'], ['directhub', 'ppm to ug/m3 conversion'], ['oct', 'ideal gas law molar volume']]
  });

  L('en-plume', {
    what: 'The Gaussian plume model estimates the concentration of a pollutant downwind of a continuous source such as a stack. The plume spreads sideways and vertically as it travels, and the model treats that spread as a bell curve in each direction. It is the standard classroom and screening method for air quality.',
    how: [
      'Get the effective stack height H (physical height plus plume rise) and the wind speed u at that height.',
      'Find the spread coefficients σ<sub>y</sub> and σ<sub>z</sub> for the downwind distance and stability class, from your course charts or the Briggs formulas below.',
      'For a receptor on the ground under the plume centerline, use C = Q / (π·u·σ<sub>y</sub>·σ<sub>z</sub>) × exp(−H² / 2σ<sub>z</sub>²).',
      'Example: Q = 100 g/s, u = 4 m/s, σ<sub>y</sub> = 80 m, σ<sub>z</sub> = 40 m, H = 50 m. The first part is 100 / (π × 4 × 80 × 40) = 0.00249 g/m³ and the exponential is exp(−0.781) = 0.458, so C = 0.00114 g/m³ = 1,139 µg/m³.',
      'For a receptor off the centerline or above the ground, use the full equation with the y and z terms.'
    ],
    why: 'Turbulence mixes the plume randomly, and many random steps add up to a normal distribution, which is why the cross-section is Gaussian. Wind speed is in the denominator because faster wind stretches the same emission through more air. The ground cannot absorb the plume, so the model adds a mirror-image source below ground. That reflection is the second exponential term, and it is why the ground-level formula has π instead of 2π.',
    watch: [
      'Using the physical stack height when the plume rises. H must include plume rise.',
      'Reading σ values for the wrong stability class or distance. They change the answer a lot.',
      'Unit slips: Q in g/s gives g/m³. Multiply by 10⁶ for µg/m³.',
      'Expecting the highest ground concentration at the stack. It occurs some distance downwind, after the plume has spread down to the ground.'
    ],
    vids: [['genieprep', 'Gaussian plume'], ['directhub', 'Gaussian dispersion model air pollution'], ['learncheme', 'Gaussian plume']]
  });

  L('en-noise', {
    what: 'Sound levels are measured in decibels, a logarithmic scale, so they do not add or fall off the way ordinary numbers do. This tool combines several sources into one level and predicts how the level drops with distance from a point source (a machine) or a line source (a busy road).',
    how: [
      'To combine levels, convert each to relative intensity with 10<sup>L/10</sup>, add them, and convert back: L = 10·log₁₀(Σ 10<sup>L/10</sup>).',
      'Example: 85, 88, and 90 dB combine to 92.9 dB, only 2.9 dB above the loudest source.',
      'For distance from a point source: L₂ = L₁ − 20·log₁₀(r₂/r₁). SI example: 90 dB at 15 m becomes 90 − 20·log₁₀(60/15) = 90 − 12.0 = 78.0 dB at 60 m.',
      'For a line source, use 10 instead of 20, so the drop is half as many decibels.'
    ],
    why: 'A decibel is ten times the log of an intensity ratio, so intensities add and decibels do not. Doubling the intensity adds 10·log₁₀(2) = 3 dB. Sound from a point spreads over a sphere whose area grows with r², so intensity falls as 1/r², or 6 dB per doubling of distance. Sound from a long line spreads over a cylinder whose area grows with r, so it falls only 3 dB per doubling.',
    watch: [
      'Adding decibels directly. Two 90 dB sources make 93 dB, not 180.',
      'Using the point-source rule for traffic on a long road.',
      'Inverting r₂/r₁. Moving farther away must lower the level.'
    ],
    vids: [['genieprep', 'adding decibels noise'], ['directhub', 'noise decibel addition'], ['oct', 'decibels sound intensity level']]
  });

  L('en-landfill', {
    what: 'A landfill has a fixed volume, and a community fills it at a steady rate. This tool estimates how much space the waste and its soil cover take each year and how long a site will last. It is the basic sizing calculation in solid waste planning.',
    how: [
      'Mass per year = population × generation rate × 365. SI example: 50,000 × 2 kg/day × 365 = 36,500 tonnes per year.',
      'Reduce it for any recycling or composting diversion.',
      'Divide by the compacted in-place density for volume: 36,500,000 kg / 600 kg/m³ = 60,833 m³ per year.',
      'Add cover soil. At a 4:1 waste to cover ratio, multiply by 1.25: 76,042 m³ per year.',
      'Site capacity = area × depth = 20 ha × 15 m = 3,000,000 m³. Life = 3,000,000 / 76,042 = 39.5 years.'
    ],
    why: 'It is a volume balance: capacity divided by the fill rate. Density matters because trucks deliver loose waste and compactors squeeze it, so the in-place density, not the density at the curb, sets the space used. Daily soil cover controls odor, litter, and pests, and it takes up real volume that never holds waste.',
    watch: [
      'Using the loose or as-collected density instead of the compacted in-place density.',
      'Leaving out cover soil, which shortens the real life by the cover fraction.',
      'Hectare and acre conversions: 1 ha = 10,000 m², 1 acre = 43,560 ft².',
      'Applying the cover ratio backwards. 4:1 means cover is one quarter of the waste volume.'
    ],
    vids: [['genieprep', 'landfill volume life'], ['directhub', 'landfill capacity solid waste'], ['mastercivil', 'landfill design life']]
  });

  L('en-gas', {
    what: 'The ideal gas law ties together the pressure, volume, temperature, and amount of a gas. In environmental work you use it to convert between mass and volume of a gas, correct a volume to standard conditions, and find gas density. This tool solves for any one of the four variables and gives density from the molecular weight.',
    how: [
      'Convert temperature to kelvin (K = °C + 273.15) and make sure pressure is absolute.',
      'Pick R to match your units. With Pa, m³, mol, and K, R = 8.314 J/(mol·K).',
      'Solve PV = nRT for the unknown. Example: V = nRT/P = 1 × 8.314 × 298.15 / 101,325 = 0.02447 m³, which is 24.47 L for one mole at 25°C and 1 atm.',
      'For density, ρ = P·MW / (RT). Air (MW 28.97) at these conditions is 1.18 kg/m³.'
    ],
    why: 'The law combines three observed behaviors: volume shrinks as pressure rises, grows with absolute temperature, and grows with the number of molecules. It treats molecules as points that do not attract each other, which is accurate for air and most gases near atmospheric pressure. Density follows directly, because mass is n × MW and volume is nRT/P.',
    watch: [
      'Using °C or °F instead of an absolute temperature.',
      'Using gauge pressure. Add atmospheric pressure first.',
      'Choosing an R whose units do not match the rest of the equation.',
      'Putting kPa into an equation with R = 8.314 and expecting m³. Use Pa, or expect litres.'
    ],
    vids: [['oct', 'ideal gas law'], ['khan', 'ideal gas equation PV = nRT'], ['vanbiezen', 'ideal gas law']]
  });

  L('en-thod', {
    what: 'Theoretical oxygen demand (ThOD) is the oxygen needed to fully oxidize a compound, worked out from its chemical formula. It is the upper limit for BOD and COD, so you use it to check lab results or to estimate the oxygen demand of a known chemical in a waste stream.',
    how: [
      'Write the compound as C<sub>a</sub>H<sub>b</sub>O<sub>c</sub>N<sub>d</sub> and balance its oxidation to CO₂, H₂O, and NH₃.',
      'The oxygen needed is a + b/4 − c/2 − 3d/4 moles of O₂ per mole. For glucose, C₆H₁₂O₆: 6 + 3 − 3 = 6 mol O₂.',
      'Convert to mass: 6 × 32.00 g O₂ / 180.16 g glucose = 1.066 g O₂ per g.',
      'Multiply by the concentration: 100 mg/L of glucose has a ThOD of 106.6 mg/L.',
      'If the compound has nitrogen, add 2 mol O₂ per mol N for the nitrogenous demand (ammonia to nitrate).'
    ],
    why: 'It is stoichiometry. Each carbon needs one O₂ to become CO₂, every four hydrogens need one O₂ to become water, and oxygen already in the molecule reduces the need. Nitrogen is first released as ammonia, which takes hydrogen with it, and that is the −3d/4 term. Oxidizing that ammonia to nitrate is a separate, slower step done by different bacteria, so it is counted as a separate demand.',
    watch: [
      'Forgetting to subtract the oxygen already in the compound.',
      'Using 16 g/mol for oxygen gas. O₂ is 32 g/mol.',
      'Expecting measured BOD₅ to equal ThOD. BOD₅ is always lower because the test stops after five days and some carbon goes into new cells.',
      'Leaving out the nitrogenous demand when the problem asks for total ThOD.'
    ],
    vids: [['genieprep', 'theoretical oxygen demand'], ['directhub', 'ThOD theoretical oxygen demand'], ['sturm', 'theoretical oxygen demand']]
  });

  // ---------------- Construction and economics ----------------

  L('cm-cpm', {
    what: 'The critical path method (CPM) schedules a project from a list of activities, their durations, and which ones must finish before others start. It finds the shortest possible project duration and the chain of activities that controls it, called the critical path. Any delay on that path delays the whole job, so that is where a manager watches closest.',
    how: [
      'Draw the network: one node per activity, with arrows from each predecessor to its successor.',
      'Forward pass, from the start: early start ES = the largest early finish of the predecessors, and EF = ES + duration. Example: A (3 days) finishes at 3, B (4) at 7, C (2) at 5, D (5) at 12, E (6) at 11. F needs both D and E, so it starts at 12 and finishes at 15.',
      'The project duration is the largest EF: 15.',
      'Backward pass, from the end: late finish LF = the smallest late start of the successors, and LS = LF − duration.',
      'Total float = LS − ES. Activities with zero float are critical: A, B, D, F. C and E each have 1 day of float.'
    ],
    why: 'An activity cannot start until all of its predecessors finish, so the forward pass takes the largest value. Working backward, an activity must finish in time for the earliest-needed successor, so the backward pass takes the smallest. The critical path is simply the longest path through the network, and float is the gap between when an activity can start and when it must.',
    watch: [
      'Taking the smallest EF instead of the largest at a merge in the forward pass.',
      'Taking the largest LS instead of the smallest at a burst in the backward pass.',
      'Treating total float as belonging to each activity. Activities on the same chain share it.',
      'Mixing the "start at day 0" and "start at day 1" conventions partway through.'
    ],
    vids: [['emmanuel', 'critical path method'], ['e4f', 'critical path forward pass backward pass'], ['genieprep', 'CPM critical path']]
  });

  L('cm-pert', {
    what: 'PERT handles schedules where activity durations are uncertain. Each activity gets three estimates: optimistic, most likely, and pessimistic. From those you get an expected duration and a variance, and then the probability of finishing the critical path by a target date.',
    how: [
      'Expected time for each activity: t<sub>e</sub> = (a + 4m + b) / 6. Example rows: (2, 4, 6) gives 4, (3, 5, 13) gives 6, (4, 6, 8) gives 6.',
      'Variance for each: σ² = [(b − a)/6]². The rows give 0.444, 2.778, and 0.444.',
      'Add along the critical path: T<sub>e</sub> = 16 and variance = 3.667, so σ = 1.915.',
      'Standardize the target: z = (18 − 16) / 1.915 = 1.04.',
      'Look up z in a normal table: about an 85% chance of finishing by time 18.'
    ],
    why: 'The weighting (a + 4m + b)/6 approximates the mean of a beta distribution, which can be skewed the way real durations are, with a long tail on the late side. Six standard deviations roughly span the range from optimistic to pessimistic, which gives the variance formula. Adding many independent activity times produces a roughly normal total, so the normal table gives the probability.',
    watch: [
      'Adding standard deviations along the path. Add variances, then take the square root.',
      'Including activities that are not on the critical path.',
      'Forgetting that a near-critical path with high variance can finish later than the critical one, so the true probability is lower.'
    ],
    vids: [['emmanuel', 'PERT three time estimates probability'], ['e4f', 'PERT'], ['genieprep', 'PERT expected time variance']]
  });

  L('cm-earth', {
    what: 'Soil changes volume when you move it. It swells when excavated and loaded, and it ends up denser than its natural state after compaction. Earthwork is paid for and planned in three different volumes (bank, loose, compacted), and this tool converts between them and estimates truck production and haul time.',
    how: [
      'Start from the bank (in-place) volume. Loose = bank × (1 + swell). SI example: 1,000 × 1.25 = 1,250 loose m³.',
      'Compacted = bank × (1 − shrinkage) = 1,000 × 0.90 = 900 compacted m³.',
      'Truck loads = loose volume / truck capacity = 1,250 / 12 ≈ 104 loads.',
      'Production per truck = capacity × working minutes per hour / cycle time = 12 × 50 / 20 = 30 loose m³/hr.',
      'Four trucks move 120 loose m³/hr, which is 120 × 0.8 = 96 bank m³/hr, so the job takes 1,000 / 96 = 10.4 hours.'
    ],
    why: 'The mass of soil stays the same while the air voids change. Digging breaks the soil apart and adds voids, so the same mass fills more space in the truck. Rollers squeeze voids out, often to a density above the natural state. Trucks are limited by loose volume, the excavation is measured in bank volume, and the fill is measured compacted, so you must convert before comparing them.',
    watch: [
      'Applying shrinkage to the loose volume. Here both swell and shrinkage are measured from bank volume.',
      'Dividing bank volume by truck capacity. Trucks carry loose volume.',
      'Assuming a 60-minute working hour. Real production uses 45 to 50 minutes.',
      'Ignoring the weight limit. Dense material can overload a truck before it is full.'
    ],
    vids: [['genieprep', 'swell shrinkage earthwork bank loose compacted'], ['cea', 'earthwork swell shrinkage'], ['directhub', 'bank loose compacted volume']]
  });

  L('cm-concrete', {
    what: 'A takeoff is the count of materials needed to build something. This tool computes the concrete volume for a slab, footing, wall, or round column, adds a waste allowance, and estimates the cement and the weight of reinforcing steel. Concrete is ordered by volume, so this is the number you give the supplier.',
    how: [
      'Compute the volume from the dimensions, all in the same length unit. SI slab example: 6 m × 4 m × 0.150 m = 3.6 m³.',
      'Multiply by the number of identical elements.',
      'Add waste: 3.6 × 1.05 = 3.78 m³ to order.',
      'Cement = cement content × volume = 335 kg/m³ × 3.78 = 1,266 kg, about 25 bags of 50 kg.',
      'Rebar weight = total bar length × weight per unit length for that bar size.'
    ],
    why: 'It is geometry plus an allowance. Waste covers spillage, uneven subgrade, form deflection, and the concrete left in the pump and truck. Running short in the middle of a pour creates a cold joint, which is much worse than paying for a little extra. Rebar is bought by weight, and each bar size has a fixed weight per length, so length converts directly to weight.',
    watch: [
      'Leaving the thickness in mm or inches while the plan dimensions are in m or ft.',
      'In US units, forgetting to divide cubic feet by 27 to get cubic yards.',
      'Ordering the net volume with no waste.',
      'Using the slab formula for a round column. Use πD²/4 for the area.'
    ],
    vids: [['cea', 'concrete volume quantity takeoff'], ['genieprep', 'quantity takeoff concrete'], ['oct', 'volume of a cylinder and rectangular prism']]
  });

  L('cm-cash', {
    what: 'Engineering economics compares money spent and received at different times. This tool takes a list of cash flows and finds the net present value (NPV), the internal rate of return (IRR), the equivalent annual worth, and the payback period. You use these to decide whether a project is worth doing.',
    how: [
      'Draw the cash flow diagram: costs down, income up, one arrow per period, starting at time 0.',
      'Discount each flow to the present: PV = CF / (1 + i)<sup>k</sup>.',
      'Add them. Example: −10,000 now and +3,000 a year for 5 years at 10%. The present worth of the income is 3,000 × 3.7908 = 11,372, so NPV = 1,372.',
      'NPV is positive, so the project earns more than 10% and is acceptable.',
      'IRR is the rate that makes NPV zero, found by trial and error: 15.2% here. Simple payback is 10,000 / 3,000 = 3.33 years.'
    ],
    why: 'Money has a time value because it can earn interest. A dollar next year is worth 1/(1 + i) dollars today, since that smaller amount invested now would grow to a dollar. Discounting puts every flow on the same date so they can be added. If the NPV at your minimum acceptable rate is positive, the project beats the alternative use of the money, and the IRR is the break-even rate.',
    watch: [
      'Discounting the time-0 cost. It is already a present value.',
      'Sign errors: costs negative, income positive.',
      'Relying on simple payback. It ignores interest and everything after the payback date.',
      'Using an annual rate with monthly cash flows. The rate must match the period.'
    ],
    vids: [['econguy', 'net present value'], ['e4f', 'present worth analysis engineering economics'], ['genieprep', 'engineering economics present worth']]
  });

  L('cm-loan', {
    what: 'A loan with level payments is the most common cash flow you will meet, and it is the same math as the capital recovery factor (A/P) in engineering economics. This tool finds the payment, the total interest, the balance at any point, and the effective annual rate when interest compounds more than once a year.',
    how: [
      'Convert to per-period values: i = r/m and N = m × years. Example: 6% a year paid monthly for 30 years gives i = 0.005 and N = 360.',
      'Payment A = P·i / [1 − (1 + i)<sup>−N</sup>] = 250,000 × 0.005 / (1 − 1.005<sup>−360</sup>) = $1,498.88.',
      'Total paid = 360 × 1,498.88 ≈ $539,600, so interest is about $289,600.',
      'Balance after k payments from the formula below: about $232,640 after 60 payments.',
      'Effective annual rate = (1 + 0.005)¹² − 1 = 6.17%.'
    ],
    why: 'The payment is the amount that makes the present value of all N payments equal the amount borrowed. Each payment first covers the interest on the current balance, and the rest reduces the balance. Early on the balance is large, so most of the payment is interest, which is why the balance falls so slowly at first. The effective rate is higher than the nominal rate because interest is charged on earlier interest within the year.',
    watch: [
      'Using the annual rate and the number of years in a monthly payment formula.',
      'Entering the rate as 6 instead of 0.06 in a hand calculation.',
      'Confusing nominal and effective rates. Compare loans on the effective rate.',
      'Assuming the balance falls in a straight line.'
    ],
    vids: [['econguy', 'nominal and effective interest rate'], ['e4f', 'capital recovery factor A/P'], ['oct', 'loan payment formula amortization']]
  });

  L('cm-depr', {
    what: 'Depreciation spreads the cost of an asset over the years it is used. It is an accounting deduction, not a cash payment, but it lowers taxable income and so changes after-tax cash flow. This tool computes the yearly depreciation and book value by four methods.',
    how: [
      'Straight line: the same amount every year, D = (B − S)/n. Example: (100,000 − 10,000) / 5 = $18,000 per year.',
      'Book value after year j is the cost minus the accumulated depreciation: 100,000 − 2 × 18,000 = $64,000 after year 2.',
      'Sum-of-years-digits: multiply (B − S) by the remaining life over the sum of the digits. For n = 5 the sum is 15, so the year 1 fraction is 5/15.',
      'Declining balance: multiply the previous book value by (multiplier / n) each year, and stop at the salvage value.',
      'MACRS: multiply the full cost by the table percentage for that year. Salvage is ignored.'
    ],
    why: 'Straight line assumes the asset loses value evenly. The accelerated methods put more of the deduction in the early years, which matches how equipment really loses value and, more to the point, delays taxes. A dollar of tax saved now is worth more than one saved later. MACRS is the schedule set by US tax law, with the half-year convention treating every asset as bought mid-year, which is why a 5-year class has six entries.',
    watch: [
      'Subtracting salvage in declining balance or MACRS. Those apply the rate to book value or to the full cost.',
      'Letting declining balance take the book value below salvage.',
      'Treating depreciation as a cash outflow in a before-tax analysis.',
      'Using MACRS percentages from memory. Check them against your course table. The values on this page should be checked the same way.'
    ],
    vids: [['econguy', 'depreciation straight line MACRS'], ['e4f', 'depreciation engineering economics'], ['genieprep', 'depreciation MACRS straight line']]
  });

  L('cm-bc', {
    what: 'Benefit-cost analysis is how public projects are judged: do the benefits to the public exceed the costs to the agency? A ratio of 1 or more means yes. When you have two options, the right question is whether the extra cost of the bigger one buys enough extra benefit, which is the incremental ratio.',
    how: [
      'Put everything in present worth at the same rate and study period. Here (P/A, 8%, 10) = 6.710.',
      'Alternative A: PW of benefits = 30,000 × 6.710 = 201,300. PW of costs = 100,000 + 5,000 × 6.710 − 10,000 × 0.4632 = 128,920. B/C = 1.56.',
      'Alternative B: PW of benefits = 268,400, PW of costs = 181,000, B/C = 1.48.',
      'Both pass. Now compare the increment: ΔB/ΔC = (268,400 − 201,300) / (181,000 − 128,920) = 1.29.',
      'The increment is at least 1, so the extra spending is justified: choose B.'
    ],
    why: 'A ratio above 1 means each dollar spent returns more than a dollar of benefit. But the option with the highest ratio is not always the best, because a ratio ignores scale. The incremental test treats the extra investment as its own project and asks whether it pays. This always gives the same choice as picking the larger net present worth, which here is B (87,400 against 72,400).',
    watch: [
      'Picking the alternative with the highest B/C ratio. A has the higher ratio here and B is still the better choice.',
      'Comparing alternatives with different lives on present worth. Use annual worth.',
      'Moving operating costs between the numerator and denominator partway through a problem. Stay with one convention.',
      'Forgetting that salvage is a credit against cost.'
    ],
    vids: [['econguy', 'benefit cost ratio incremental'], ['e4f', 'benefit cost analysis'], ['genieprep', 'benefit cost ratio']]
  });

  L('cm-capcost', {
    what: 'Capitalized cost is the present worth of something that lasts forever, such as a dam, a road right-of-way, or an endowment. It is the amount you would need today so that interest alone pays every future cost. The tool also converts between market and real (inflation-free) interest rates.',
    how: [
      'A cost of A every year forever has present worth A/i. Example: 20,000 / 0.06 = 333,333.',
      'Turn a cost that repeats every k years into an equal annual amount with the sinking fund factor: 100,000 × (A/F, 6%, 10) = 7,587 per year.',
      'Divide that by i as well: 7,587 / 0.06 = 126,447.',
      'Add the first cost: 500,000 + 333,333 + 126,447 = $959,780.',
      'Real rate: i′ = (1 + i)/(1 + f) − 1 = 1.06 / 1.03 − 1 = 2.91%.'
    ],
    why: 'If you bank an amount P at rate i, it earns P·i each year without touching the principal. Setting P·i equal to the annual cost gives P = A/i. It is also the limit of the P/A factor as the number of years goes to infinity. For inflation, money grows by (1 + i) while prices grow by (1 + f), so buying power grows by their ratio, which is slightly less than i − f.',
    watch: [
      'Dividing the periodic cost directly by i. Convert it to an annual amount first.',
      'Using (A/P) instead of (A/F) for a cost that falls at the end of each k-year cycle.',
      'Mixing dollar types: use the market rate with inflated dollars and the real rate with constant dollars.',
      'Approximating the real rate as i − f when the rates are large.'
    ],
    vids: [['econguy', 'capitalized cost'], ['e4f', 'capitalized cost perpetual'], ['genieprep', 'capitalized cost']]
  });

  L('cm-breakeven', {
    what: 'Break-even analysis finds the volume at which income just covers cost. Below that volume you lose money and above it you profit. It is used to decide whether to buy or rent equipment, whether a production run is worth setting up, or how many units a job must deliver to pay for itself.',
    how: [
      'Split costs into fixed (paid regardless of volume) and variable (per unit).',
      'Find the contribution margin, the amount each unit puts toward the fixed cost: p − v = 55 − 30 = $25.',
      'Break-even volume = FC / (p − v) = 50,000 / 25 = 2,000 units.',
      'Profit at any volume = (p − v)·Q − FC. At 3,000 units: 25 × 3,000 − 50,000 = $25,000.'
    ],
    why: 'Revenue and total cost are both straight lines in volume. Revenue starts at zero with slope p. Cost starts at the fixed cost with slope v. They cross where p·Q = FC + v·Q, which rearranges to the formula. Each unit sold beyond that point adds its full margin to profit.',
    watch: [
      'Dividing fixed cost by the price instead of the margin.',
      'Putting a per-unit cost into the fixed cost, or the reverse.',
      'Trusting the straight lines far outside the normal range, where discounts or overtime change the per-unit numbers.'
    ],
    vids: [['econguy', 'break even analysis'], ['e4f', 'breakeven analysis'], ['emmanuel', 'break even analysis']]
  });

  L('cm-learn', {
    what: 'Crews get faster as they repeat a task. The learning curve puts a number on that: with an 80% curve, each time the unit count doubles, the time per unit falls to 80% of what it was. Estimators use it to price repetitive work such as identical floors, piers, or precast pieces.',
    how: [
      'Find the exponent: b = log(learning rate) / log 2 = log(0.80) / log(2) = −0.322.',
      'Time for unit n: T<sub>n</sub> = T₁·n<sup>b</sup>. Example: unit 8 takes 100 × 8<sup>−0.322</sup> = 51.2 hours.',
      'Check it by doubling: unit 2 = 80, unit 4 = 64, unit 8 = 51.2. Each is 80% of the one before.',
      'For the total, add the unit times for 1 through n: 534.6 hours for 8 units, an average of 66.8 hours each.'
    ],
    why: 'The model is an observation, first made in aircraft production, that improvement is proportional rather than fixed: you save the same percentage with each doubling. A constant percentage per doubling is a power law, and the exponent b is what makes 2<sup>b</sup> equal to the learning rate. Gains are large at first and flatten out, which matches experience.',
    watch: [
      'Reading 80% as "20% faster every unit". The drop applies per doubling.',
      'Multiplying T<sub>n</sub> by n for the total. The early units took longer, so you must sum.',
      'Mixing the unit model used here with the cumulative-average model. They give different totals for the same rate.'
    ],
    vids: [['emmanuel', 'learning curve'], ['econguy', 'learning curve'], ['e4f', 'learning curve']]
  });

  // ---------------- General ----------------

  L('gn-stats', {
    what: 'Descriptive statistics summarize a set of measurements with a center (mean, median) and a spread (standard deviation). Linear regression fits the best straight line through paired data. Engineers use both constantly: for lab results, material strengths, and calibration curves.',
    how: [
      'Mean: add the values and divide by n. For the example x values 1 to 5 the mean is 3, and the y mean is 6.02.',
      'Sample standard deviation: subtract the mean from each value, square, add, divide by n − 1, and take the square root. For x this is √(10/4) = 1.58.',
      'Slope: m = Σ(x − x̄)(y − ȳ) / Σ(x − x̄)². The example gives 1.99.',
      'Intercept: b = ȳ − m·x̄ = 6.02 − 1.99 × 3 = 0.05.',
      'Check the fit with r². Here it is 0.997, so the line explains nearly all the variation. Predicted y at x = 6 is 1.99 × 6 + 0.05 = 11.99.'
    ],
    why: 'The regression line is the one that makes the sum of squared vertical errors as small as possible. Setting the derivatives of that sum to zero gives the slope and intercept formulas, and it is why the line always passes through the point (x̄, ȳ). The sample standard deviation divides by n − 1 because the mean was estimated from the same data, which uses up one degree of freedom.',
    watch: [
      'Using n instead of n − 1 for a sample. Use n only when you have the whole population.',
      'Reading a high r² as proof that x causes y, or that a straight line is the right model. Plot the data.',
      'Predicting far outside the range of the data.',
      'Confusing r and r². An r of 0.7 explains only 49% of the variation.'
    ],
    vids: [['oct', 'linear regression least squares'], ['leonard', 'standard deviation and variance'], ['khan', 'least squares regression line']]
  });

  L('gn-prob', {
    what: 'A probability distribution describes how likely each outcome of a random quantity is. This tool covers four that appear all through civil engineering: the normal (measurements, strengths), binomial (a count of successes in n tries), Poisson (arrivals or events in an interval), and exponential (time between events).',
    how: [
      'Normal: convert x to a z-score, z = (x − μ)/σ. Example: (120 − 100)/15 = 1.33.',
      'Look up z in the standard normal table: P(X ≤ 120) = 0.909, so P(X &gt; 120) = 0.091.',
      'For the inverse, find the z for the probability you want (0.95 gives z = 1.645) and convert back: x = μ + zσ = 100 + 1.645 × 15 = 124.7.',
      'Binomial: P(X = k) = C(n, k)·pᵏ(1 − p)ⁿ⁻ᵏ for exactly k successes in n independent trials.',
      'Poisson: P(X = k) = e<sup>−λ</sup>λᵏ/k! for k events when the average is λ. Exponential: P(X ≤ x) = 1 − e<sup>−λx</sup> for the wait until the next event.'
    ],
    why: 'The z-score works because every normal curve is the same shape, just shifted and stretched, so one table serves all of them. The binomial counts the ways to arrange k successes and multiplies by the chance of each arrangement. The Poisson is the limit of the binomial when there are many chances and each is unlikely, such as vehicles arriving in a time slot. If counts are Poisson, the gaps between events are exponential.',
    watch: [
      'Reading the wrong tail. Most tables give the area to the left of z.',
      'Confusing "exactly k" with "k or fewer". Cumulative values are sums.',
      'Using a rate λ whose time unit does not match the interval asked about.',
      'Applying the binomial when trials are not independent or p changes.'
    ],
    vids: [['oct', 'normal distribution z score'], ['leonard', 'binomial distribution'], ['khan', 'Poisson distribution']]
  });

  L('gn-poly', {
    what: 'Many engineering equations reduce to a quadratic or a cubic: critical depth, principal stresses, the neutral axis of a cracked section, time-of-flight problems. This tool finds all the roots, real and complex.',
    how: [
      'Write the equation in standard form, ax³ + bx² + cx + d = 0, with zero on one side. Set a = 0 for a quadratic.',
      'For a quadratic, use x = [−b ± √(b² − 4ac)] / (2a). The discriminant b² − 4ac tells you whether the roots are real.',
      'For a cubic by hand, find one root by trial (try small whole-number factors of d/a), then divide it out to leave a quadratic.',
      'Example: x³ − 6x² + 11x − 6 = 0. Try x = 1: 1 − 6 + 11 − 6 = 0, so it is a root. Dividing by (x − 1) leaves x² − 5x + 6 = (x − 2)(x − 3). Roots: 1, 2, 3.',
      'Pick the root that makes physical sense, such as a positive depth.'
    ],
    why: 'The quadratic formula comes from completing the square. A cubic always has at least one real root, because its graph runs from −∞ to +∞ and must cross zero. Once you know one root r, (x − r) is a factor, and what remains is a quadratic. The closed-form cubic solution used by the tool does the same job without guessing.',
    watch: [
      'Sign errors in −b and in the discriminant when c or a is negative.',
      'Forgetting to move everything to one side before reading off the coefficients.',
      'Dropping a root. A cubic has three, counting complex and repeated ones.',
      'Accepting a root that is mathematically right but physically impossible.'
    ],
    vids: [['oct', 'quadratic formula'], ['oct', 'solving cubic equations synthetic division'], ['khan', 'quadratic formula']]
  });

  L('gn-linsys', {
    what: 'A linear system is a set of equations in which each unknown appears only to the first power. They come from truss joints, pipe networks, circuit loops, and survey adjustments. This tool solves the system and also gives the determinant and the inverse of a square matrix.',
    how: [
      'Write the equations with the unknowns in the same order, and form the augmented matrix [A | b].',
      'Use row operations to make zeros below the diagonal: swap rows, scale a row, or add a multiple of one row to another.',
      'Back-substitute from the last equation up, or keep going until the left side is the identity (Gauss-Jordan).',
      'Example: 2x + y − z = 8, −3x − y + 2z = −11, −2x + y + 2z = −3 gives x = 2, y = 3, z = −1.',
      'Check by putting the answers back into every equation: 2(2) + 3 − (−1) = 8.'
    ],
    why: 'Row operations change the look of the equations without changing their solution, because adding one true equation to another gives a true equation. Elimination uses that to peel off one unknown at a time. The determinant tells you whether the equations are independent. If it is zero, at least one equation repeats information from the others and there is no unique solution.',
    watch: [
      'Arithmetic slips while eliminating. Always check the answer in the original equations.',
      'Listing the unknowns in a different order in different equations.',
      'Forgetting a zero coefficient for an unknown that is missing from an equation.',
      'Trusting a result when the determinant is very close to zero. Small input errors then make large changes in the answer.'
    ],
    vids: [['oct', 'Gaussian elimination'], ['3b1b', 'inverse matrices column space'], ['leonard', 'Gauss-Jordan elimination']]
  });

  L('gn-triangle', {
    what: 'Solving a triangle means finding all three sides and all three angles from the three you know. It is the core of surveying, truss geometry, and vector addition. The method depends on which three values you start with.',
    how: [
      'Label the triangle so that angle A is opposite side a, B opposite b, and C opposite c.',
      'Three sides (SSS) or two sides and the angle between them (SAS): use the law of cosines.',
      'Example with a = 7, b = 8, c = 9: cos C = (7² + 8² − 9²) / (2·7·8) = 32/112 = 0.2857, so C = 73.4°.',
      'Find a second angle the same way or with the law of sines, and the third from A + B + C = 180°. Here A = 48.2° and B = 58.4°.',
      'Area = ½ab·sin C = ½(7)(8) sin 73.4° = 26.8.'
    ],
    why: 'The law of cosines is the Pythagorean theorem with a correction term for a non-right angle. When C = 90° the term vanishes. The law of sines comes from writing the height of the triangle two ways, as b·sin A and as a·sin B. Three pieces of information fix a triangle, except in the SSA case, where the given side can swing to two positions.',
    watch: [
      'Calculator in radians when the angles are in degrees.',
      'The ambiguous SSA case: the law of sines gives an angle and its supplement, and both may be valid.',
      'Using the law of sines to find an obtuse angle. Inverse sine returns only the acute one.',
      'Pairing a side with the wrong angle. Each side goes with the angle opposite it.'
    ],
    vids: [['oct', 'law of cosines'], ['oct', 'law of sines ambiguous case'], ['khan', 'law of cosines']]
  });

  L('gn-shapes', {
    what: 'Areas and volumes of standard shapes come up in every quantity calculation: pipe cross-sections, tank volumes, stockpiles, channel sections. This tool computes them for the common plane shapes and solids.',
    how: [
      'Pick the shape and write down its formula from the table below.',
      'Put every dimension in the same length unit before you start.',
      'Substitute. Example: a circle of radius 2 has area πr² = π(2)² = 12.57 and circumference 2πr = 12.57.',
      'For formulas with an angle, such as a sector (A = ½r²θ), convert the angle to radians first: 60° = π/3.',
      'State the units: area in length squared, volume in length cubed.'
    ],
    why: 'Most of these come from integration. A circle is a stack of thin rings, each of area 2πr·dr, which sums to πr². A cone or pyramid has one third the volume of the cylinder or prism around it, because the cross-section area shrinks with the square of the distance from the tip. A sector is simply the fraction θ/2π of a full circle.',
    watch: [
      'Using the diameter where the formula wants the radius.',
      'Leaving θ in degrees in the sector and segment formulas.',
      'Using the slant height where the formula wants the vertical height of a cone, or the reverse.',
      'Mixing units, such as a diameter in inches and a length in feet.'
    ],
    vids: [['oct', 'area and volume formulas geometry'], ['khan', 'volume of cones cylinders spheres'], ['oct', 'area of a sector']]
  });

  L('gn-dyn', {
    what: 'Dynamics is the study of motion and the forces that cause it. This tool covers the five problem types that open most dynamics courses: constant acceleration, projectiles, work and energy, impulse and momentum, and the natural frequency of a spring-mass system.',
    how: [
      'Decide which method fits. Asked about time? Use kinematics or impulse-momentum. Asked about distance and speed with no time? Use work-energy.',
      'Constant acceleration, SI example: v = v₀ + at = 20 + 2(4) = 28 m/s, and s = v₀t + ½at² = 20(4) + ½(2)(4²) = 96 m.',
      'Projectile: split the launch speed into horizontal (constant) and vertical (accelerating at −g) parts and solve each separately. Time links them.',
      'Work-energy: starting kinetic energy plus work done by forces minus the gain in potential energy equals final kinetic energy.',
      'Spring-mass: ω<sub>n</sub> = √(k/m) in rad/s. Divide by 2π for hertz.'
    ],
    why: 'Everything here is Newton’s second law, F = ma, integrated in different ways. Integrating over time gives impulse and momentum. Integrating over distance gives work and energy. With constant acceleration the integrals are simple and give the kinematic equations. A spring-mass system oscillates because the restoring force is proportional to displacement, and stiffer springs or lighter masses vibrate faster.',
    watch: [
      'Signs: pick a positive direction and keep it, especially for gravity in projectile problems.',
      'In US units, using weight in pounds as mass. Mass in slugs is weight divided by 32.2.',
      'Using the constant-acceleration equations when the acceleration changes.',
      'Mixing rad/s and Hz for natural frequency.'
    ],
    vids: [['jhanson', 'dynamics constant acceleration'], ['jhanson', 'work energy dynamics'], ['oct', 'projectile motion']]
  });

  L('gn-integrate', {
    what: 'Field and lab data come as a table of points, not as a formula, so you cannot integrate them with calculus. Numerical integration estimates the area under the points. Civil engineers use it for cross-section areas, earthwork volumes, hydrograph volumes, and stream discharge.',
    how: [
      'List the points in order of increasing x.',
      'Trapezoidal rule: join neighboring points with straight lines and add the trapezoid areas, each (width) × (average of the two heights).',
      'Example with (0,0), (1,1), (2,4), (3,9), (4,16): ½(0+1) + ½(1+4) + ½(4+9) + ½(9+16) = 0.5 + 2.5 + 6.5 + 12.5 = 22.',
      'Simpson’s 1/3 rule (even number of equal intervals): (h/3)[y₀ + 4(y₁ + y₃) + 2(y₂) + y₄] = (1/3)[0 + 4(1 + 9) + 2(4) + 16] = 21.33.',
      'These points lie on y = x², whose exact integral from 0 to 4 is 64/3 = 21.33, so Simpson’s rule is exact here and the trapezoidal rule is 3% high.'
    ],
    why: 'The trapezoidal rule replaces the curve with straight segments, so it overestimates when the curve bends upward and underestimates when it bends down. Simpson’s rule fits a parabola through each set of three points, which follows curvature and is exact for polynomials up to third degree. More points reduce the error of both.',
    watch: [
      'Using Simpson’s 1/3 rule with an odd number of intervals or with unequal spacing.',
      'Mixing up the 4 and 2 weights: 4 goes on the odd-numbered interior points.',
      'Using the equal-spacing trapezoid shortcut when the x spacing varies. Compute each trapezoid separately.',
      'Counting points when the rule needs intervals. Five points make four intervals.'
    ],
    vids: [['oct', 'trapezoidal rule'], ['oct', 'Simpson’s rule'], ['leonard', 'numerical integration trapezoidal Simpson']]
  });

  // ---------------- Reference ----------------

  L('gn-mathref', {
    what: 'A lookup page for the algebra, trigonometry, calculus, geometry, and series formulas that engineering courses assume you know. Use it when a derivation or a homework step needs an identity you have not used in a while.',
    how: [
      'Find the section by the type of expression you have: a log, a trig product, a derivative, an integral, a centroid.',
      'Match your expression to the left side of a formula. Rewrite it first if needed, for example pull constants outside an integral.',
      'Substitute carefully, keeping track of what plays the role of x, a, or n. Example: ∫e<sup>ax</sup> dx with a = −0.3 gives e<sup>−0.3x</sup> / (−0.3).',
      'Check the result. Differentiate an integral to see whether you get the original back, or test an identity with a simple number.'
    ],
    why: 'Each formula has a short derivation worth seeing once. The trig identities come from the unit circle and the angle-sum formulas. The derivative rules come from the limit definition. The integrals are those derivatives run backward. The series come from matching a function’s derivatives at one point. Knowing where a formula comes from tells you when it applies, such as the small-angle approximations holding only in radians.',
    watch: [
      'Using degree values in formulas that assume radians (arc length, small angles, all calculus with trig).',
      'Forgetting the constant of integration, or the chain-rule factor when the argument is not plain x.',
      'Applying log rules to sums. log(x + y) is not log x + log y.',
      'Using a series outside its stated range.'
    ],
    vids: [['leonard', 'techniques of differentiation'], ['oct', 'trig identities'], ['3b1b', 'essence of calculus']]
  });
})();
