// Lessons for the tools in tools-transport2.js (transportation and surveying).
// Worked numbers use each tool's SI example values unless a step says otherwise.
(function () {
  'use strict';
  const L = CE.learn;

  // ---------- Transportation ----------

  L('tr-stream', {
    what: 'A traffic stream is described by three linked quantities: flow q (veh/h), speed u, and density k (veh per length of lane). This tool applies the Greenshields model, which ties speed to density with a straight line, to find capacity and the two operating states that carry a given flow. You need it for freeway and highway capacity questions in a traffic engineering course.',
    how: [
      'Start from the identity q = u·k. It holds for any stream when u is the space mean speed.',
      'Write the Greenshields line u = u<sub>f</sub>(1 − k/k<sub>j</sub>) and multiply by k to get flow: q = u<sub>f</sub>(k − k²/k<sub>j</sub>).',
      'Capacity is the top of that parabola, at k = k<sub>j</sub>/2 and u = u<sub>f</sub>/2. Example (SI): u<sub>f</sub> = 100 km/h and k<sub>j</sub> = 75 veh/km give q<sub>max</sub> = 100(75)/4 = 1875 veh/h at 50 km/h and 37.5 veh/km.',
      'For a flow below capacity, solve the quadratic in k. For q = 1500 veh/h the roots are 20.7 veh/km (uncongested, 72.4 km/h) and 54.3 veh/km (congested, 27.6 km/h).',
      'Headway is 3600/q = 2.4 s per vehicle, and spacing is 1/k.'
    ],
    why: 'q = u·k is just counting: vehicles per length times length passing per hour gives vehicles per hour. Greenshields fitted a straight line to observed speed and density, so speed falls from free-flow at an empty road to zero at jam density. A straight line times k is a parabola, which is why flow rises, peaks at half the jam density, and falls again. The same flow can happen on a fast, open road or a slow, crowded one.',
    watch: [
      'Using time mean speed (spot speeds averaged at a point) in q = u·k. The identity needs space mean speed.',
      'Reporting only one density for a given flow. Below capacity there are always two answers.',
      'Mixing per-lane and total values. Keep q and k both per lane or both for the whole roadway.',
      'Treating Greenshields as exact. It is a simple model, and real data bend away from a straight line.'
    ],
    vids: [['ce355', 'traffic flow speed density'], ['satish', 'Greenshields model'], ['genieprep', 'traffic flow density speed']]
  });

  L('tr-phf', {
    what: 'The peak hour factor (PHF) measures how uneven traffic is inside the busiest hour. This tool also turns a daily volume (AADT) into the design hourly volume with the K and D factors and projects it to a future year. These numbers set the demand you design lanes and signals for.',
    how: [
      'Add the four 15-minute counts to get the peak hour volume V. Example: 250 + 300 + 325 + 275 = 1150 veh.',
      'PHF = V / (4 × highest 15-minute count) = 1150 / (4 × 325) = 0.885.',
      'The peak flow rate is V/PHF = 1300 veh/h, which is the busiest 15 minutes expressed as an hourly rate.',
      'Design hourly volume: DHV = AADT·K = 20,000(0.10) = 2000 veh/h. In the peak direction, DDHV = DHV·D = 2000(0.60) = 1200 veh/h.',
      'Grow it with compound growth: (1.02)²⁰ = 1.486, so the future DDHV is about 1783 veh/h.'
    ],
    why: 'A road that handles the hourly total can still break down if the demand bunches into 15 minutes, so analysis uses the peak 15-minute rate. K and D come from count data: K is the share of the day’s traffic in the design hour and D is the share going the heavy way. Growth is compounded because each year’s increase is a percentage of the previous year’s traffic.',
    watch: [
      'Dividing by the highest count without the factor of 4.',
      'Entering K, D, or r as percents in the hand formulas. They are decimals there.',
      'Multiplying by PHF to get the peak flow rate. You divide, so the rate is larger than V.',
      'Using simple growth (1 + r·n) when the problem says compound growth.'
    ],
    vids: [['ce355', 'peak hour factor'], ['genieprep', 'peak hour factor'], ['mastercivil', 'design hourly volume K factor D factor']]
  });

  L('tr-queue', {
    what: 'Queuing models predict how long a line gets and how long vehicles wait when demand meets a limited service rate. D/D/1 handles a known, steady arrival rate at a bottleneck such as a lane closure or incident. M/M/1 and M/D/1 give long-run averages when arrivals are random, as at a toll booth or parking gate.',
    how: [
      'Pick the model from the problem wording: uniform arrivals and departures (D/D/1), random arrivals with random service times (M/M/1), or random arrivals with a fixed service time (M/D/1).',
      'For D/D/1, sketch cumulative arrivals and departures against time. The vertical gap is the queue and the horizontal gap is the delay.',
      'Example: λ = 1200 veh/h arrive, the restricted rate is 600 veh/h for 20 min. The queue grows at 600 veh/h, so Q<sub>max</sub> = 600(20/60) = 200 veh.',
      'After the restriction ends the queue drains at μ − λ = 600 veh/h, so it clears in 200/600 h = 20 min. The queue lasts 40 min in total.',
      'Total delay is the triangle area: ½(200)(40) = 4000 veh·min. Over the 800 vehicles that queued, that is 5 min each.',
      'For M/M/1 or M/D/1, compute ρ = λ/μ and use the formulas shown above for queue length and waiting time.'
    ],
    why: 'In D/D/1 nothing is random, so the queue is simple bookkeeping: vehicles in minus vehicles out. The area between the two cumulative curves counts vehicle-minutes of waiting. With random arrivals a queue forms even when the average arrival rate is below the service rate, because vehicles sometimes arrive in bunches. Constant service (M/D/1) removes half of that randomness, which is why its average queue is half the M/M/1 value.',
    watch: [
      'Using the steady-state formulas when ρ is 1 or more. The queue grows without limit and the formulas do not apply.',
      'Mixing hours and minutes. Convert rates to veh/min before multiplying by minutes.',
      'Forgetting that the queue keeps existing after the restriction ends. Vehicles are still delayed while it drains.',
      'Confusing L<sub>q</sub> (vehicles waiting) with the number in the system, which also counts the one being served.'
    ],
    vids: [['ce355', 'queuing theory'], ['genieprep', 'queuing D/D/1'], ['emmanuel', 'M/M/1 queue']]
  });

  L('tr-change', {
    what: 'The yellow and all-red intervals are the time between one movement losing its green and the next one starting. Yellow gives a driver time to either stop or reach the intersection. All-red lets a vehicle that entered late clear the conflict area. You compute them whenever you time a signal.',
    how: [
      'Convert the approach speed to m/s or ft/s. Example (SI): 70 km/h = 19.44 m/s.',
      'Yellow: Y = t + v/(2a + 2gG). With t = 1.0 s, a = 3.05 m/s², and a level grade, Y = 1.0 + 19.44/6.10 = 4.19 s.',
      'All-red: AR = (W + L)/v = (18 + 6)/19.44 = 1.23 s.',
      'Add them for the change period, 5.42 s here, then round to the increment your agency uses.',
      'On a downgrade, enter G as negative. The denominator shrinks and the yellow gets longer.'
    ],
    why: 'The yellow comes from kinematics. A driver too close to stop comfortably must be able to reach the stop line before red, and the distance needed to stop is reaction distance plus v²/2a. Dividing that distance by speed gives t + v/2a. Grade adds or subtracts gravity’s help in braking. The all-red is the travel time for the back of the vehicle to cross the intersection.',
    watch: [
      'Leaving speed in km/h or mph in the formula.',
      'Entering grade as a percent in the hand formula. It is a decimal there.',
      'Flipping the grade sign. Downhill is negative and lengthens the yellow.',
      'Assuming one policy. Agencies differ on speed used and all-red reductions, so check what your course specifies.'
    ],
    vids: [['ce355', 'yellow change interval all red'], ['genieprep', 'yellow interval signal timing'], ['mastercivil', 'yellow and all-red clearance interval']]
  });

  L('tr-webster', {
    what: 'Webster’s method picks a signal cycle length that keeps average delay low at an isolated intersection, then divides the green among the phases. It is the standard first pass at signal timing in a traffic course.',
    how: [
      'For each phase, find the critical lane group: the one with the highest flow ratio y = v/s.',
      'Add the critical ratios to get Y. Example: 0.30 + 0.25 = 0.55.',
      'Add the lost time per phase to get L. Two phases at 4 s give L = 8 s.',
      'Optimum cycle: C<sub>o</sub> = (1.5L + 5)/(1 − Y) = (12 + 5)/0.45 = 37.8 s. In practice you round up to a convenient value.',
      'Split the effective green in proportion to the flow ratios: g₁ = (37.8 − 8)(0.30/0.55) = 16.2 s and g₂ = 13.5 s.',
      'Check the critical v/c ratio X<sub>c</sub> = Y·C/(C − L) = 0.70. It must be below 1.'
    ],
    why: 'Each phase needs a share of the hour at least equal to its flow ratio, and the lost time is taken off the top every cycle. A short cycle wastes a large fraction on lost time, and a long cycle makes drivers wait through long reds. Webster found the cycle that balances the two by fitting a delay formula for random arrivals. Splitting green in proportion to y gives each critical group the same v/c ratio.',
    watch: [
      'Adding the flow ratios of every lane group. Use only the critical one in each phase.',
      'Using the minimum cycle L/(1 − Y) as the design cycle. It gives X<sub>c</sub> = 1 with no spare capacity.',
      'Forgetting to subtract lost time before splitting the green.',
      'Applying Webster when Y is close to or above 1. The intersection needs more capacity, not a longer cycle.'
    ],
    vids: [['ce355', 'signal timing Webster cycle length'], ['satish', 'Webster method signal design'], ['genieprep', 'Webster optimum cycle length']]
  });

  L('tr-lanegroup', {
    what: 'A lane group at a signal can only discharge during its green. This tool finds its capacity, its volume-to-capacity ratio, and the uniform delay d₁, which is the first term of the Highway Capacity Manual delay equation. Delay is what sets level of service at a signal.',
    how: [
      'Green ratio: g/C. Example: 30/60 = 0.5.',
      'Capacity: c = s·(g/C) = 1800(0.5) = 900 veh/h.',
      'Degree of saturation: X = v/c = 600/900 = 0.667.',
      'Uniform delay: d₁ = 0.5·C·(1 − g/C)²/(1 − X·g/C) = 0.5(60)(0.25)/(1 − 0.333) = 11.25 s per vehicle.',
      'For total control delay, add the incremental and initial queue terms from your textbook. This tool stops at d₁.'
    ],
    why: 'With steady arrivals, the queue grows through the red at rate v and drains in green at rate s − v. Plot queue against time and you get a triangle every cycle. The area of that triangle divided by the vehicles per cycle is d₁. It is a D/D/1 queue that repeats each cycle, which is why the result has the same form as the queuing diagram.',
    watch: [
      'Using displayed green in place of effective green. Effective green accounts for start-up loss and use of the yellow.',
      'Reporting d₁ as the total delay. Random arrivals and oversaturation add more.',
      'Letting X exceed 1 inside the d₁ formula. It is capped at 1 there.',
      'Mixing a per-lane saturation flow with a multi-lane volume.'
    ],
    vids: [['ce355', 'signalized intersection delay level of service'], ['genieprep', 'signalized intersection capacity delay'], ['satish', 'uniform delay signalized intersection']]
  });

  L('tr-vclength', {
    what: 'A vertical curve must be long enough for a driver to see far enough ahead to stop. On a crest the hill blocks the line of sight. On a sag at night the headlights limit what the driver can see. This tool gives the shortest curve that provides a chosen sight distance.',
    how: [
      'Find A, the absolute difference of the two grades in percent. Example: A = 5.',
      'Get the required sight distance S for the design speed. The SI example uses 185 m.',
      'Assume S is less than L and use that formula. Crest, SI defaults: L = A·S²/658 = 5(185)²/658 = 260 m.',
      'Check the assumption. 185 m is less than 260 m, so the case holds. If it did not, switch to the S greater than L formula.',
      'Divide by A to get K = 52 m per percent. K is what design tables list for each speed.'
    ],
    why: 'A vertical curve is a parabola, so its drop below the tangent grows with the square of distance. The crest formula comes from fitting a straight sight line from the driver’s eye to the top of an object, just touching the pavement in between. The sag formula does the same with the headlight beam rising at a small angle. Two cases exist because the eye and the object may both be on the curve or both be beyond its ends.',
    watch: [
      'Using the wrong case and not checking S against L afterward.',
      'Entering A as a decimal. These formulas take percent.',
      'Using the crest heights for a sag curve, or the reverse.',
      'Forgetting that 658 and 2158 only apply to the standard eye and object heights.'
    ],
    vids: [['ce355', 'vertical curve sight distance'], ['genieprep', 'crest vertical curve minimum length'], ['mastercivil', 'vertical curve stopping sight distance K value']]
  });

  L('tr-hso', {
    what: 'On a horizontal curve, a wall, cut slope, or building on the inside can block the driver’s view across the curve. The horizontal sight line offset (HSO) is how far that obstruction must sit from the centerline of the inside lane to keep the needed sight distance.',
    how: [
      'Use the radius to the centerline of the inside lane, not the roadway centerline.',
      'Find the half angle subtended by the sight distance: S/(2R) radians, or 28.65·S/R degrees. Example (SI): 28.65(185)/300 = 17.67°.',
      'HSO = R(1 − cos of that angle) = 300(1 − cos 17.67°) = 14.1 m.',
      'Compare with the actual clearance. If the obstruction is closer, increase the radius, move the obstruction, or lower the speed.'
    ],
    why: 'The driver’s path is an arc of length S and the line of sight is the chord across it. HSO is the middle ordinate of that arc: the gap between the arc and its chord at the midpoint. Geometry gives the middle ordinate as R(1 − cos(θ/2)), where θ is the angle the arc subtends.',
    watch: [
      'Using the roadway centerline radius. The inside lane has a smaller radius.',
      'Mixing radians and degrees in the cosine.',
      'Using the formula when the sight distance is longer than the curve. It then overstates the offset.'
    ],
    vids: [['ce355', 'horizontal curve sight distance'], ['genieprep', 'horizontal sightline offset'], ['mastercivil', 'middle ordinate sight distance horizontal curve']]
  });

  L('tr-super', {
    what: 'Superelevation is the banking of a roadway on a curve. Banking and tire side friction together supply the sideways force that turns the vehicle. This tool finds the banking rate needed for a speed and radius once you choose how much side friction to count on.',
    how: [
      'Compute the total demand e + f = V²/(gR). In practical units that is V²/(127R) with km/h and m, or V²/(15R) with mph and ft.',
      'Example (SI): 100²/(127 × 400) = 0.197.',
      'Subtract the side friction factor: e = 0.197 − 0.12 = 0.077, or about 7.7%.',
      'Compare with the maximum rate your agency allows. If e is too high, increase the radius or lower the design speed.',
      'To get a minimum radius instead, set e and f to their maximums and solve for R.'
    ],
    why: 'A vehicle on a curve needs a centripetal acceleration of v²/R. On a banked road, part of the vehicle’s weight points toward the center of the curve and friction supplies the rest. Summing forces along the pavement gives e + f = v²/(gR) after dropping a small e·f term. The numbers 127 and 15 are g with the unit conversions built in.',
    watch: [
      'Using km/h or mph in the form with g. That form needs m/s or ft/s.',
      'Entering e as a percent in the equation. It is a decimal there.',
      'Expecting this to match a design table. AASHTO tables spread e and f differently for radii above the minimum, so they give higher rates.',
      'Using a friction factor from stopping, which is much higher than the side friction used in curve design.'
    ],
    vids: [['ce355', 'superelevation horizontal curve'], ['genieprep', 'superelevation minimum radius'], ['satish', 'superelevation design']]
  });

  L('tr-runoff', {
    what: 'A road cannot jump from a normal crown to full banking. Tangent runout removes the adverse crown on the outside lane, and superelevation runoff then rotates the pavement from flat to the full rate. This tool gives both lengths.',
    how: [
      'Gather the lane width, number of lanes rotated, design superelevation, and the maximum relative gradient Δ for your design speed.',
      'Runoff: L<sub>r</sub> = (w·n₁·e<sub>d</sub>/Δ)·b<sub>w</sub>. Example (SI): 3.6(1)(6)/0.45 × 1.0 = 48 m.',
      'Runout: L<sub>t</sub> = (e<sub>NC</sub>/e<sub>d</sub>)·L<sub>r</sub> = (2/6)(48) = 16 m.',
      'The whole transition is 48 + 16 = 64 m. Place it relative to the PC as your agency directs, or along the spiral if there is one.'
    ],
    why: 'As the pavement rotates, its outside edge rises relative to the centerline. Δ limits how steeply that edge can climb compared with the road profile, for comfort and appearance. The edge must rise w·n₁·e<sub>d</sub>, and dividing the rise by the allowed slope gives the length. Runout keeps the same rate of rotation, so its length is in proportion to the crown it removes.',
    watch: [
      'Mixing percent and decimal. e<sub>d</sub> and Δ must be in the same form.',
      'Using a Δ for the wrong design speed. It gets smaller as speed rises.',
      'Leaving b<sub>w</sub> at 1.0 when more than one lane is rotated.',
      'Counting all lanes of the road. n₁ is the number of lanes rotated about the axis.'
    ],
    vids: [['mastercivil', 'superelevation runoff tangent runout'], ['genieprep', 'superelevation runoff length'], ['satish', 'superelevation attainment transition']]
  });

  L('tr-spiral', {
    what: 'A spiral is a curve whose radius changes gradually from infinite on the tangent to R at the circular curve. It lets the driver turn the wheel steadily and gives room to develop superelevation. This tool sizes the spiral and gives the geometry needed to stake a spiral-curve-spiral alignment.',
    how: [
      'Minimum length: L<sub>s</sub> = v³/(R·C) with v in m/s or ft/s. Example (SI): 100 km/h = 27.78 m/s, so L<sub>s</sub> = 27.78³/(300 × 0.6) = 119 m.',
      'Spiral angle: θ<sub>s</sub> = L<sub>s</sub>/(2R) = 119.07/600 = 0.198 rad = 11.4°.',
      'Find X<sub>s</sub> and Y<sub>s</sub>, the coordinates of the spiral’s end, from the series above: 118.6 m along the tangent and 7.86 m offset.',
      'Compute the shift p = 1.97 m and tangent extension k = 59.5 m. Then T<sub>s</sub> = (R + p)·tan(Δ/2) + k = 169.4 m for Δ = 40°.',
      'The circular arc keeps what is left of the turn: Δ<sub>c</sub> = Δ − 2θ<sub>s</sub> = 17.3°, an arc of 90.4 m.'
    ],
    why: 'On a clothoid, curvature grows in direct proportion to distance along the curve. A vehicle at constant speed then gains lateral acceleration at a steady rate, and C is the limit on that rate. Integrating the changing direction along the curve gives the series for X<sub>s</sub> and Y<sub>s</sub>. Inserting the spiral pushes the circular curve inward by p, which is why the tangent length uses R + p.',
    watch: [
      'Using θ<sub>s</sub> in degrees in the series. It must be in radians.',
      'Forgetting that each spiral uses up θ<sub>s</sub> of the total deflection, so two spirals remove 2θ<sub>s</sub> from the circular arc.',
      'Getting a negative Δ<sub>c</sub>. The spirals are too long for the deflection angle.',
      'Using km/h or mph in v³/(RC) without the conversion constant.'
    ],
    vids: [['satish', 'transition curve spiral length'], ['mastercivil', 'spiral transition curve highway'], ['cahill', 'spiral curve']]
  });

  L('tr-flex', {
    what: 'The AASHTO 1993 method sizes an asphalt pavement by a structural number SN, a single index of how much structure sits above the subgrade. This tool solves the empirical design equation for the SN you need, then finds the subbase thickness that makes up what the surface and base do not provide.',
    how: [
      'Collect the inputs: design ESALs, reliability, overall standard deviation, serviceability loss, and subgrade resilient modulus.',
      'Look up Z<sub>R</sub> for the reliability. At 95% it is −1.645.',
      'Solve the design equation for SN by trial. SN appears in two places, so you guess, evaluate, and adjust. The SI example (5 million ESALs, M<sub>R</sub> = 50 MPa) gives SN = 4.65.',
      'Add up the layers: SN = a₁D₁ + a₂m₂D₂ + a₃m₃D₃ with thickness in inches. 150 mm of surface and 200 mm of base give 0.44(5.91) + 0.14(7.87) = 3.70.',
      'The subbase supplies the rest: D₃ = (4.65 − 3.70)/0.11 = 8.6 in, about 219 mm. Round up to a practical thickness.'
    ],
    why: 'The equation is a regression fitted to the AASHO Road Test, where trucks were driven over test sections until the ride quality fell. It relates the number of load repetitions a pavement survived to its structure, the soil under it, and the allowed loss in serviceability. The reliability term shifts the design traffic upward so the pavement is unlikely to fail early. Layer coefficients express how much each material contributes per inch.',
    watch: [
      'Using SI values inside the equation. It is written for psi and inches.',
      'Entering Z<sub>R</sub> as positive. It is negative for reliability above 50%.',
      'Forgetting the drainage coefficients on the base and subbase.',
      'Stopping at total SN. A full design also checks the SN needed above each layer, which sets minimum surface and base thicknesses.'
    ],
    vids: [['satish', 'AASHTO 1993 flexible pavement design'], ['mastercivil', 'structural number flexible pavement'], ['genieprep', 'flexible pavement structural number']]
  });

  L('tr-esal', {
    what: 'Pavement damage depends on how many heavy axles pass, not how many vehicles. An ESAL is one pass of a standard 18-kip single axle, and every truck is converted to that unit. This tool totals the ESALs in the design lane over the design period, which is the traffic input for pavement thickness design.',
    how: [
      'Find the trucks per day in the design lane: AADT × truck share × directional split × lane share. Example: 20,000(0.10)(0.50)(0.90) = 900.',
      'Multiply by the truck factor and 365 for first-year ESALs: 900(0.8)(365) = 262,800.',
      'Compute the growth factor G = [(1 + r)ⁿ − 1]/r. For 3% over 20 years, G = 26.87.',
      'Design ESALs W₁₈ = 262,800(26.87) = 7.06 million.'
    ],
    why: 'Road tests showed that damage rises steeply with axle load, so one loaded truck does as much harm as thousands of cars. Converting all traffic to one standard axle lets a single number represent a mixed stream. The growth factor is the sum of a geometric series: it adds each year’s traffic when traffic grows by a fixed percentage.',
    watch: [
      'Applying the truck factor to all vehicles. It applies to trucks only.',
      'Leaving out the directional or lane distribution, which overstates the design lane.',
      'Using (1 + r)ⁿ as the growth factor. That is the final-year multiplier, not the sum over all years.',
      'Entering percentages as whole numbers in the hand formula.'
    ],
    vids: [['satish', 'ESAL calculation pavement design'], ['mastercivil', 'equivalent single axle load design ESAL'], ['genieprep', 'ESAL']]
  });

  L('tr-gravity', {
    what: 'The gravity model is the trip distribution step of the four-step travel demand process. Given how many trips each zone produces and attracts, it estimates how many go between each pair of zones. More trips go to zones that attract more and that are closer.',
    how: [
      'Compute a friction factor for every zone pair: F = 1/tᵇ. Example with b = 2: a 5-minute trip gives 1/25 and a 10-minute trip gives 1/100.',
      'For one origin, multiply each destination’s attractions by its friction factor. Zone 1: 300/25 = 12 and 500/100 = 5.',
      'Add them: 12 + 5 = 17.',
      'Share out the origin’s productions in those proportions. Zone 1 to zone 1: 500(12/17) = 353 trips. Zone 1 to zone 2: 500(5/17) = 147 trips.',
      'Repeat for each origin. Each row adds up to that zone’s productions.'
    ],
    why: 'The name comes from Newton’s law of gravitation: interaction grows with the size of the two zones and falls with separation. Dividing by the row sum forces the trips leaving each zone to equal its productions. The exponent b sets how strongly travel time discourages trips and is calibrated from survey data.',
    watch: [
      'Forgetting to divide by the sum over all destinations, so the row does not total the productions.',
      'Using travel time itself as the friction factor in place of 1/tᵇ.',
      'Expecting column totals to match the attractions. This form constrains rows only, and matching both needs iteration.',
      'Swapping rows and columns of the travel time table.'
    ],
    vids: [['satish', 'gravity model trip distribution'], ['mastercivil', 'gravity model trip distribution example'], ['genieprep', 'gravity model']]
  });

  L('tr-logit', {
    what: 'The logit model is the mode choice step of travel demand forecasting. It turns the utility of each alternative, such as car, bus, and rail, into the share of travelers who choose it.',
    how: [
      'Write the utility of each alternative from its equation, for example U = a − b(time) − c(cost). The example uses −0.6, −1.1, and −2.0.',
      'Raise e to each utility: 0.549, 0.333, and 0.135.',
      'Add them: 1.017.',
      'Divide each by the sum: 54.0%, 32.7%, and 13.3%.',
      'Multiply by total trips. Of 1000 trips, about 540, 327, and 133 use each mode.'
    ],
    why: 'Each traveler is assumed to pick the alternative with the highest utility, but the analyst cannot measure everything a person values. Treating the unmeasured part as random with a particular distribution leads to the exponential share formula. Because shares depend on ratios of exponentials, adding the same constant to every utility changes nothing.',
    watch: [
      'Dropping the negative signs. Time and cost reduce utility.',
      'Dividing the utilities themselves by their sum in place of the exponentials.',
      'Using inconsistent units for time or cost across the alternatives.',
      'Checking that the shares total 100% is a quick way to catch arithmetic slips.'
    ],
    vids: [['satish', 'logit model mode choice'], ['mastercivil', 'multinomial logit mode choice example'], ['genieprep', 'mode choice logit']]
  });

  L('tr-tripgen', {
    what: 'Trip generation is the first step of travel demand forecasting. A regression equation estimates how many trips a household or land use makes from a few variables such as persons and vehicles per household.',
    how: [
      'Write out the equation with its coefficients. The example is T = 0.5 + 1.2(persons) + 0.8(vehicles).',
      'Plug in the average values for the zone: T = 0.5 + 1.2(2.5) + 0.8(1.5) = 4.7 trips per household.',
      'Multiply by the number of households: 4.7(1000) = 4700 trips.',
      'Check that the units of each variable match the ones used to fit the equation.'
    ],
    why: 'Surveys record how many trips real households make along with their size, income, and vehicles. Fitting a straight-line model to that data gives coefficients that say how much each variable adds. The model is only as good as the data behind it, and it describes average behavior, not any one household.',
    watch: [
      'Listing the variables in a different order from the coefficients.',
      'Forgetting the constant term.',
      'Using the equation far outside the range of the data it was fitted to.',
      'Confusing trips per household with total trips for the zone.'
    ],
    vids: [['satish', 'trip generation regression'], ['mastercivil', 'trip generation example'], ['genieprep', 'trip generation']]
  });

  L('tr-brake', {
    what: 'Braking distance is how far a vehicle travels while slowing from one speed to another under tire friction, on a level road or a grade. It is the second part of stopping sight distance and the basis for estimating speed from skid marks.',
    how: [
      'Use d = (V₁² − V₂²)/[2g(f ± G)] with speed in m/s or ft/s. The shortcut forms are V²/[254(f ± G)] in km/h and m, and V²/[30(f ± G)] in mph and ft.',
      'Add G for an upgrade and subtract it for a downgrade, as a decimal.',
      'Example (SI): 100 km/h to a stop with f = 0.30 on level ground gives d = 100²/(254 × 0.30) = 131 m.',
      'The deceleration is g·f = 9.81(0.30) = 2.94 m/s², and the stop takes 27.78/2.94 = 9.4 s.',
      'For stopping sight distance, add the distance covered during the reaction time.'
    ],
    why: 'Braking turns kinetic energy, ½mv², into work done by friction over the distance d. The friction force is f times the weight, and on a grade a component of the weight helps or opposes. Setting work equal to the change in kinetic energy and cancelling the mass gives the formula. The numbers 254 and 30 are 2g with the unit conversions folded in.',
    watch: [
      'Wrong sign on the grade. A downgrade lengthens the distance.',
      'Mixing km/h with the form that uses g directly.',
      'Forgetting V₂ when the vehicle does not come to a full stop.',
      'Calling this the stopping sight distance. That also includes the reaction distance.'
    ],
    vids: [['ce355', 'stopping sight distance braking distance'], ['genieprep', 'braking distance grade'], ['mastercivil', 'braking distance skid marks']]
  });

  L('tr-resist', {
    what: 'A moving vehicle must overcome air drag, rolling resistance, and the pull of gravity on a grade. Adding these gives the tractive force the engine must supply at the wheels, and force times speed gives the power. Highway courses use this to explain truck speeds on grades and vehicle performance.',
    how: [
      'Convert speed to m/s or ft/s. Example (SI): 100 km/h = 27.78 m/s.',
      'Aerodynamic: R<sub>a</sub> = (ρ/2)·C<sub>D</sub>·A<sub>f</sub>·V² = 0.5(1.2256)(0.35)(2)(27.78²) = 331 N.',
      'Rolling: f<sub>rl</sub> = 0.01(1 + 27.78/44.73) = 0.0162, so R<sub>rl</sub> = 0.0162(11,000) = 178 N.',
      'Grade: R<sub>g</sub> = W·G = 11,000(0.02) = 220 N.',
      'Total is 729 N. Power = 729(27.78) = 20.3 kW at the wheels.'
    ],
    why: 'Air drag is the dynamic pressure ½ρV² acting on the frontal area, scaled by a shape coefficient, so it grows with the square of speed. Rolling resistance comes from tire and pavement deformation and is roughly proportional to weight. Grade resistance is the component of weight along the slope, and for highway grades the sine of the angle is close to the grade itself. The rolling formula here is an approximation for passenger cars on pavement.',
    watch: [
      'In US units, using air density in lbm/ft³ in a hand calculation that needs slugs/ft³.',
      'Using speed in km/h or mph.',
      'Entering grade as a percent in W·G.',
      'Reading the power as engine power. Drivetrain losses are not included.'
    ],
    vids: [['mastercivil', 'vehicle resistance aerodynamic rolling grade'], ['ce355', 'vehicle performance tractive effort'], ['genieprep', 'grade resistance rolling resistance']]
  });

  L('tr-los', {
    what: 'Level of service (LOS) grades how well a freeway segment operates, from A (free flow) to F (breakdown). For a basic freeway segment the measure is density in passenger cars per length of lane. This tool follows the Highway Capacity Manual steps once the speed is known.',
    how: [
      'Heavy vehicle factor: f<sub>HV</sub> = 1/[1 + P<sub>T</sub>(E<sub>T</sub> − 1)] = 1/[1 + 0.05(2 − 1)] = 0.952.',
      'Convert the hourly volume to a peak flow rate in passenger cars per lane: v<sub>p</sub> = V/(PHF·N·f<sub>HV</sub>) = 4000/(0.92 × 3 × 0.952) = 1522 pc/h/ln.',
      'Density: D = v<sub>p</sub>/S. In US units, 1522/65 = 23.4 pc/mi/ln. In SI the same case is 14.5 pc/km/ln.',
      'Compare with the density limits listed above. 23.4 falls between 18 and 26, so the segment is LOS C.'
    ],
    why: 'Drivers judge a freeway by how much room they have to maneuver, and density measures exactly that. Trucks take more space and accelerate slowly, so each one counts as E<sub>T</sub> passenger cars. Dividing by PHF designs for the busiest 15 minutes of the hour. Density follows from q = u·k rearranged as k = q/u.',
    watch: [
      'Entering P<sub>T</sub> as a percent in the f<sub>HV</sub> formula.',
      'Forgetting to divide by the number of lanes.',
      'Using the total two-way volume. The analysis is one direction at a time.',
      'Using E<sub>T</sub> from a different HCM edition than your course. The values changed between editions.'
    ],
    vids: [['ce355', 'freeway level of service'], ['genieprep', 'freeway level of service density'], ['mastercivil', 'basic freeway segment level of service']]
  });

  // ---------- Surveying ----------

  L('sv-angle', {
    what: 'Survey directions are written three ways: degrees-minutes-seconds, decimal degrees, and as bearings or azimuths. Calculators and trig functions need decimal degrees, while field notes and plats use DMS and bearings. This tool converts between them.',
    how: [
      'DMS to decimal: D + M/60 + S/3600. Example: 123°27′36″ = 123 + 27/60 + 36/3600 = 123.46°.',
      'Decimal to DMS: keep the whole degrees, multiply the remainder by 60 for minutes, then the remainder of that by 60 for seconds. 215.5° = 215°30′00″.',
      'Azimuth to bearing: find the quadrant, then measure the acute angle from the north or south line. An azimuth of 123°27′36″ lies in the southeast, so the bearing is S (180° − 123°27′36″) E = S 56°32′24″ E.',
      'Bearing to azimuth: use the quadrant rules above. S 35.5° W = 180° + 35.5° = 215.5°.',
      'Back azimuth: add or subtract 180°. 123°27′36″ becomes 303°27′36″.'
    ],
    why: 'Degrees are divided into 60 minutes and minutes into 60 seconds, the same base-60 system used for time. An azimuth is one angle from 0° to 360° clockwise from north. A bearing describes the same line with an angle no larger than 90° from north or south, which is why you need the quadrant letters.',
    watch: [
      'Typing 123.2736 for 123°27′36″. Minutes and seconds are not decimals.',
      'Measuring a bearing angle from the east-west line. It is always from north or south.',
      'Using the wrong quadrant rule, especially SE (180° − β) against SW (180° + β).',
      'Leaving a calculator in radians.'
    ],
    vids: [['cahill', 'bearings and azimuths'], ['dra', 'azimuth bearing surveying'], ['droll', 'bearing to azimuth']]
  });

  L('sv-cogo', {
    what: 'Coordinate geometry (COGO) has two basic problems. The inverse finds the distance and direction between two points with known coordinates. The forward finds the coordinates of a new point from a known point, a direction, and a distance. Nearly all survey computation is built from these two.',
    how: [
      'Inverse: subtract coordinates to get ΔN and ΔE. Example: from (N 1000, E 1000) to (N 1300, E 1400), ΔN = 300 and ΔE = 400.',
      'Distance = √(300² + 400²) = 500.',
      'Azimuth = atan(ΔE/ΔN), placed in the right quadrant from the signs: atan(400/300) = 53.13° = 53°07′48″, or N 53°07′48″ E.',
      'Forward: ΔN = d·cos(Az) and ΔE = d·sin(Az). Add them to the starting coordinates.'
    ],
    why: 'ΔN and ΔE are the legs of a right triangle whose hypotenuse is the line between the points, so the distance is the Pythagorean theorem. Azimuth is measured from north, so the north leg is adjacent and the east leg is opposite. That is why cosine goes with northing and sine with easting, the reverse of the usual x and y convention in math class.',
    watch: [
      'Swapping sine and cosine. Latitude (north) uses cosine of the azimuth.',
      'Taking a plain arctangent and ignoring the quadrant. Check the signs of ΔN and ΔE.',
      'Subtracting in the wrong order, which reverses the direction by 180°.',
      'Mixing northing-easting order with x-y order.'
    ],
    vids: [['cahill', 'latitude and departure inverse'], ['tamimi', 'coordinate geometry inverse'], ['droll', 'inverse coordinates bearing distance']]
  });

  L('sv-traverse', {
    what: 'A closed traverse is a loop of measured lines that returns to its start. Because measurements are never perfect, the computed loop does not quite close. This tool measures that misclosure, reports the precision, and spreads the error over the legs with the compass (Bowditch) rule.',
    how: [
      'For each leg compute latitude = d·cos(Az) and departure = d·sin(Az).',
      'Add all latitudes and all departures. In a perfect loop both sums are zero. The example gives −0.030 and −0.020.',
      'Linear misclosure = √(0.030² + 0.020²) = 0.036.',
      'Precision = perimeter/misclosure = 399.99/0.036, about 1 : 11,100.',
      'Correct each leg in proportion to its length: latitude correction = −(Σlat)(d/perimeter), and the same for departure.',
      'Build coordinates from the adjusted latitudes and departures. The last point should land exactly on the first.'
    ],
    why: 'If you walk a loop and return to the start, your total movement north and east must both be zero. Whatever is left over is measurement error. The compass rule assumes angle and distance errors are about equally good, so a longer leg gets a larger share of the correction. The precision ratio tells you whether the work meets the standard for the job.',
    watch: [
      'Adjusting distances before balancing the angles. Fix angular misclosure first.',
      'Getting the correction sign wrong. It is opposite to the error.',
      'Using cosine for departure and sine for latitude.',
      'Quoting precision without rounding. 1 : 11,094 is normally reported as about 1 : 11,000.'
    ],
    vids: [['cahill', 'traverse compass rule adjustment'], ['tamimi', 'traverse closure'], ['dra', 'traverse latitudes departures compass rule']]
  });

  L('sv-area', {
    what: 'The coordinate method finds the area of any closed polygon from the coordinates of its corners. Surveyors use it for parcel areas after a traverse is adjusted. It is also called the shoelace formula.',
    how: [
      'List the corners in order around the figure and repeat the first one at the bottom of the list.',
      'Cross-multiply down the list: each x times the next y, and each y times the next x.',
      'Subtract the two sums, take the absolute value, and halve it.',
      'Example: corners (0, 0), (100, 0), (100, 50), (0, 50). The x·y sum is 0 + 5000 + 5000 + 0 = 10,000 and the y·x sum is 0. Area = 10,000/2 = 5000 m², or 0.5 ha.',
      'Convert at the end: 10,000 m² per hectare, 43,560 ft² per acre.'
    ],
    why: 'Each pair of neighboring corners forms a triangle with the origin, and half the cross product gives that triangle’s signed area. Going around the figure, areas outside the polygon are added on one side and subtracted on the other, so only the inside remains. The sign only tells you whether you went clockwise or counterclockwise.',
    watch: [
      'Listing corners out of order, which makes the sides cross.',
      'Forgetting the last term that links the final corner back to the first.',
      'Forgetting to divide by 2.',
      'Mixing up which column is easting and which is northing partway through.'
    ],
    vids: [['cahill', 'area by coordinates'], ['dra', 'area by coordinates surveying'], ['oct', 'shoelace formula area polygon']]
  });

  L('sv-level', {
    what: 'Differential leveling carries an elevation from a benchmark to other points with a level and a rod. Each setup has a backsight on a point of known elevation and a foresight on the next point. This tool reduces the notes and checks the closure.',
    how: [
      'Height of instrument: HI = known elevation + backsight. First setup: 100.000 + 1.255 = 101.255.',
      'Next elevation = HI − foresight: 101.255 − 0.875 = 100.380. That point becomes the known point for the next setup.',
      'Repeat for each setup.',
      'Check the arithmetic: final elevation = start + ΣBS − ΣFS = 100.000 + 3.845 − 3.850 = 99.995.',
      'Misclosure = computed − known = 99.995 − 100.000 = −0.005.',
      'If it is within tolerance, spread the correction over the setups. Here that is +0.0017 per setup, added cumulatively.'
    ],
    why: 'The level’s line of sight is horizontal, so every rod reading is how far that point lies below the same plane. A backsight tells you how high the plane is, and a foresight tells you how far the new point is below it. Summing backsights and foresights is the same calculation done all at once, which is why it works as a check on the arithmetic.',
    watch: [
      'Subtracting the backsight or adding the foresight.',
      'Thinking the ΣBS − ΣFS check proves the field work. It only checks arithmetic. Closure on a known elevation checks the readings.',
      'Unequal backsight and foresight distances, which let instrument and curvature errors build up.',
      'Applying the whole correction to the last point only.'
    ],
    vids: [['cahill', 'differential leveling'], ['afmath', 'differential leveling'], ['tamimi', 'level loop']]
  });

  L('sv-earthwork', {
    what: 'Earthwork volumes are computed from cross-section areas taken at stations along a road. The mass haul diagram then adds up cut and fill along the route to show where soil must be moved, wasted, or borrowed. Both feed directly into the cost of grading.',
    how: [
      'Between each pair of stations use the average end area: V = L(A₁ + A₂)/2, separately for cut and fill.',
      'Example (SI), cut: 100(100 + 150)/2 = 12,500, then 100(150 + 60)/2 = 10,500, then 100(60 + 0)/2 = 3000. Total cut is 26,000 m³.',
      'Fill by the same steps is 1000 + 5000 + 10,000 = 16,000 m³.',
      'Adjust fill for shrinkage. At 10%, the fill needs 16,000(1.10) = 17,600 m³ of bank material.',
      'Mass ordinate at each station is the running total of cut minus adjusted fill. It ends at 26,000 − 17,600 = +8400 m³, so that much is waste.',
      'In US units, divide ft³ by 27 for cubic yards.'
    ],
    why: 'The average end area method treats the ground between two sections as a prism with the mean of the two areas. It is quick and close enough for most work. Soil shrinks when it is compacted in a fill, so more than a cubic meter must be excavated for each cubic meter placed. The mass curve is a running balance, so where it returns to an earlier level, cut and fill between those stations balance.',
    watch: [
      'Averaging cut with fill. Keep them in separate columns.',
      'Forgetting to divide by 27 in US units.',
      'Applying shrinkage the opposite way from your textbook. Some multiply fill up, others multiply cut down.',
      'Reading a rising mass curve as fill. Rising means cut.'
    ],
    vids: [['cahill', 'earthwork average end area'], ['genieprep', 'average end area mass haul diagram'], ['e4f', 'mass haul diagram']]
  });

  L('sv-prismoidal', {
    what: 'The prismoidal formula gives the volume of a solid whose two end faces are parallel and whose sides are planes or straight-line surfaces. It is more accurate than the average end area method when the end sections differ a lot. You need a section at the midpoint to apply it.',
    how: [
      'Compute the two end areas A₁ and A₂.',
      'Compute the middle area A<sub>m</sub> from the average of the end dimensions. Do not average the areas.',
      'V = L(A₁ + 4A<sub>m</sub> + A₂)/6. Example (SI): 30(9 + 4 × 12 + 14)/6 = 355 m³.',
      'Compare with average end area: 30(9 + 14)/2 = 345 m³. The difference of 10 m³ is the prismoidal correction.'
    ],
    why: 'If the cross-section area varies as a quadratic along the length, the exact volume is the integral of that quadratic. Simpson’s rule integrates a quadratic exactly from three values, and the prismoidal formula is Simpson’s rule with the two ends and the middle. The average end area method is the trapezoidal rule, which is exact only when the area changes linearly.',
    watch: [
      'Using the average of A₁ and A₂ as the middle area. That just reproduces the average end area result.',
      'Forgetting the factor of 4 on the middle area.',
      'Dividing by 2 or 3 in place of 6.'
    ],
    vids: [['cahill', 'prismoidal formula volume'], ['dra', 'prismoidal formula earthwork'], ['genieprep', 'prismoidal formula']]
  });

  L('sv-curvref', {
    what: 'Over a long sight, the earth curves away beneath a horizontal line of sight, and the atmosphere bends the line slightly back down. Together they make a rod reading too high. This correction matters in leveling and trigonometric heights when sights are long or unbalanced.',
    how: [
      'Express the sight distance in km (SI) or thousands of feet (US).',
      'Combined correction: h = 0.0675·K² m, or 0.0206·M² ft.',
      'Example (SI): a 1000 m sight gives 0.0675(1²) = 0.0675 m, or 67.5 mm.',
      'Subtract it from the rod reading, or avoid it by keeping backsight and foresight distances equal.'
    ],
    why: 'A level line follows the curve of the earth, and a horizontal line is tangent to it. The gap between them grows with the square of distance, which gives the curvature term 0.0785K². Air is denser near the ground, so light bends downward and cancels about one seventh of that. With equal sight lengths the same error appears in the backsight and the foresight and subtracts out.',
    watch: [
      'Forgetting to square the distance.',
      'Putting meters or feet into a formula that expects km or thousands of feet.',
      'Applying it to short, balanced sights where it cancels.',
      'Adding the refraction term to curvature. Refraction reduces the correction.'
    ],
    vids: [['cahill', 'curvature and refraction correction'], ['dra', 'curvature and refraction leveling'], ['droll', 'curvature refraction']]
  });

  L('sv-slope', {
    what: 'A total station or tape measures along the slope, but plans and coordinates need the horizontal distance. This tool reduces a slope distance with a vertical or zenith angle to its horizontal and vertical parts and reports the grade.',
    how: [
      'If the angle is a zenith angle, convert it: α = 90° − zenith.',
      'Horizontal distance: H = S·cos α. Example (SI): 100·cos 5° = 99.62 m.',
      'Elevation difference: V = S·sin α = 100·sin 5° = 8.72 m.',
      'Grade = 100·tan α = 8.75%.',
      'For the elevation of the point, add the instrument height and subtract the target height.'
    ],
    why: 'The slope distance is the hypotenuse of a right triangle whose legs are the horizontal distance and the elevation difference. Cosine gives the adjacent leg and sine the opposite one. Grade is rise over run, which is the tangent of the angle, not the sine.',
    watch: [
      'Treating a zenith angle as a vertical angle. A zenith angle near 90° is a nearly level sight.',
      'Computing grade as V/S. Grade is V/H.',
      'Forgetting instrument and target heights when carrying an elevation.',
      'Calculator in radians.'
    ],
    vids: [['cahill', 'slope distance horizontal distance'], ['tamimi', 'slope distance zenith angle horizontal distance'], ['droll', 'slope distance reduction']]
  });

  L('sv-tape', {
    what: 'A steel tape is only its marked length at a standard temperature and tension, fully supported. In the field it expands in heat, stretches under extra pull, and sags between supports. These corrections bring a taped distance back to its true length.',
    how: [
      'Temperature: C<sub>t</sub> = α(T − T<sub>s</sub>)L. Example (SI): 11.6 × 10⁻⁶(30 − 20)(30) = +0.00348 m, or +3.48 mm.',
      'Tension: C<sub>p</sub> = (P − P<sub>s</sub>)L/(AE) = (100 − 50)(30)/(3 × 200,000) = +0.0025 m, or +2.5 mm.',
      'Sag: C<sub>s</sub> = −w²L³/(24P²) = −(0.25²)(30³)/(24 × 100²) = −0.00703 m, or −7.03 mm.',
      'Add the corrections with their signs: 3.48 + 2.5 − 7.03 = −1.05 mm.',
      'Corrected length = 30 − 0.00105 = 29.9989 m. When laying out a distance, reverse the signs.'
    ],
    why: 'Steel expands with temperature in proportion to its length, which is the thermal expansion law. Extra pull stretches it elastically, following Hooke’s law in the form PL/AE. A tape hanging between its ends forms a shallow curve, so its ends are closer together than its marked length, and the shortening follows from the geometry of that curve. A tape that is too long reads too short, so its correction is positive.',
    watch: [
      'Wrong sign logic. Hot or over-tensioned tape: measured value is too small, so add.',
      'Unit mismatch in AE. Area in mm² with E in MPa gives newtons.',
      'Using the total tape weight where the formula wants weight per unit length.',
      'Applying measuring signs when setting out a distance. They reverse.'
    ],
    vids: [['cahill', 'tape corrections temperature tension sag'], ['dra', 'tape correction surveying'], ['droll', 'taping corrections']]
  });

  L('sv-stadia', {
    what: 'Stadia is a fast way to get distance and elevation difference by reading a rod through the two extra crosshairs in a telescope. It was the standard method for topographic mapping before electronic distance measurement, and it is still taught because it shows how optics give distance.',
    how: [
      'Read the top and bottom stadia hairs and subtract to get the interval s. Also read the middle hair and the vertical angle.',
      'Horizontal distance: H = K·s·cos²α + C·cos α. Example (SI): 100(1.25)cos²5° = 124.05 m with C = 0.',
      'Vertical distance: V = ½·K·s·sin 2α = 0.5(100)(1.25)sin 10° = 10.85 m.',
      'Elevation = station elevation + instrument height + V − middle rod reading = 100 + 1.5 + 10.85 − 1.5 = 110.85 m.'
    ],
    why: 'The stadia hairs are spaced so the rod length seen between them is a fixed fraction of the distance, by similar triangles. That fraction is 1/K, normally 1/100. On an inclined sight the rod is not perpendicular to the line of sight, which introduces one cosine, and reducing the slope distance to horizontal introduces a second. That is where cos² comes from.',
    watch: [
      'Using a single cos α for horizontal distance. It is squared.',
      'Forgetting that sin 2α uses twice the vertical angle.',
      'Leaving out the instrument height and rod reading when computing elevation.',
      'Reading the interval from the middle hair to one stadia hair, which gives half the interval.'
    ],
    vids: [['cahill', 'stadia surveying'], ['dra', 'stadia method distance elevation'], ['droll', 'stadia reduction']]
  });

  L('sv-layout', {
    what: 'To build a horizontal curve, a surveyor sets stakes along the arc at regular stations. The classic method stands at the PC, turns a deflection angle from the tangent for each stake, and measures a chord. This tool produces the deflection angles and chords.',
    how: [
      'Curve length: L = R·Δ in radians. Example (SI): 300(20° × π/180) = 104.72 m. PT station = PC + L = 1136.03 + 104.72 = 1240.75.',
      'The first stake goes at the next full station. From PC 1136.03 to 1140 the arc is 3.97 m.',
      'Deflection angle: δ = l/(2R) radians = 3.97/600 = 0.00662 rad = 0.379°.',
      'Chord from the PC = 2R·sin δ. For this short arc it is 3.97 m, the same as the arc to two decimals.',
      'Each later stake adds the deflection for one stake interval. The last deflection, at the PT, must equal Δ/2 = 10°.'
    ],
    why: 'An angle between a tangent and a chord equals half the central angle subtended by that chord. The central angle for an arc of length l is l/R, so the deflection is l/(2R). That is why the deflection to the PT is exactly Δ/2, which gives you a built-in check. The chord follows from the isosceles triangle formed by two radii.',
    watch: [
      'Using the full central angle l/R as the deflection. It is half of that.',
      'Assuming the first stake is a full interval from the PC. The PC is rarely at a full station.',
      'Measuring arc lengths as if they were chords on sharp curves.',
      'Skipping the check that the final deflection equals Δ/2.'
    ],
    vids: [['cahill', 'horizontal curve deflection angles'], ['dra', 'horizontal curve layout deflection angle'], ['genieprep', 'horizontal curve deflection angle chord']]
  });
})();
