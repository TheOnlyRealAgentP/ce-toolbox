// Lessons for the tools in tools-concrete.js. Worked numbers use the US example values.
(function () {
  'use strict';
  const L = CE.learn;

  L('rc-design', {
    what: 'Concrete is strong in compression and weak in tension, so a beam needs steel bars on its tension side. This tool finds the steel area A<sub>s</sub> a rectangular beam needs to carry a factored moment M<sub>u</sub>. It is the most common calculation in a reinforced concrete course.',
    how: [
      'Compute the resistance coefficient R<sub>n</sub> = M<sub>u</sub>/(φbd²) with φ = 0.90. US example: 194.71 kip·ft × 12,000 / (0.90 × 12 × 20²) = 541 psi.',
      'Solve for the steel ratio: ρ = (0.85f′<sub>c</sub>/f<sub>y</sub>)[1 − √(1 − 2R<sub>n</sub>/(0.85f′<sub>c</sub>))] = 0.00987.',
      'A<sub>s</sub> = ρbd = 0.00987 × 12 × 20 = 2.37 in².',
      'Compare with the minimum steel (0.80 in² here) and provide the larger.',
      'Confirm φ = 0.90 was valid: a = 3.49 in, c = a/β₁ = 4.10 in, and the steel strain ε<sub>t</sub> = 0.0116 is well past the tension-controlled limit.',
      'Pick real bars with at least that area and check that they fit in the width.'
    ],
    why: 'At failure the compression concrete is modeled as a rectangular block of stress 0.85f′<sub>c</sub> and depth a, and the steel has yielded. Force balance (0.85f′<sub>c</sub>ab = A<sub>s</sub>f<sub>y</sub>) gives a, and the moment is the steel force times the lever arm d − a/2. The ρ formula is those two equations solved together for the steel. The steel strain check makes sure the bars yield well before the concrete crushes, so the beam sags and cracks as a warning before it fails.',
    watch: [
      'Units in R<sub>n</sub>: convert kip·ft to lb·in when f′<sub>c</sub> is in psi.',
      'Using the total depth h instead of the effective depth d, which is measured to the center of the bars.',
      'Forgetting the minimum steel check on lightly loaded beams.',
      'Assuming φ = 0.90 without checking the steel strain on heavily reinforced sections.'
    ],
    vids: [['kestava', 'reinforced concrete beam design required steel'], ['profh', 'singly reinforced beam design'], ['garber', 'flexural design rectangular beam']]
  });

  L('rc-doubly', {
    what: 'A doubly reinforced beam has bars in the compression zone as well as the tension zone. You use compression steel when the beam size is fixed and concrete alone cannot supply enough compression, or to reduce long-term deflection. This tool finds the moment strength of a section with both layers.',
    how: [
      'Assume a neutral axis depth c.',
      'From the linear strain diagram with 0.003 at the top, the compression steel stress is f′<sub>s</sub> = E<sub>s</sub>·0.003(c − d′)/c, capped at f<sub>y</sub>.',
      'Check force balance: concrete block plus compression steel must equal A<sub>s</sub>f<sub>y</sub>. Adjust c until it does. US example: c = 5.62 in and f′<sub>s</sub> = 48.3 ksi, so the compression steel has not yielded.',
      'Take moments about the tension steel: M<sub>n</sub> = 0.85f′<sub>c</sub>ab(d − a/2) + A′<sub>s</sub>(f′<sub>s</sub> − 0.85f′<sub>c</sub>)(d − d′) = 351.8 kip·ft.',
      'Find the tension steel strain (0.0077 here), read φ = 0.90, and get φM<sub>n</sub> = 316.6 kip·ft.'
    ],
    why: 'Plane sections stay plane, so strain varies in a straight line from 0.003 at the crushing face. That fixes the strain in every bar once c is known, and the stresses follow from the steel’s stress-strain curve. Compression bars sit close to the neutral axis, so they often have not reached yield, which is why you cannot assume f′<sub>s</sub> = f<sub>y</sub>. The 0.85f′<sub>c</sub> subtracted from the bar stress removes the concrete the bars displace, so it is not counted twice.',
    watch: [
      'Assuming the compression steel yields without checking its strain.',
      'Expecting compression steel to add much strength. It mainly improves ductility and deflection.',
      'Comparing with a textbook that ignores the displaced concrete. The answers differ by about 1%.'
    ],
    vids: [['kestava', 'doubly reinforced concrete beam'], ['profh', 'doubly reinforced beam analysis'], ['garber', 'doubly reinforced beam']]
  });

  L('rc-tbeam', {
    what: 'When a beam is cast together with a floor slab, part of the slab acts as a wide compression flange for the beam. The result is a T-shaped section that is much stronger in positive bending than the web alone. This tool finds its moment strength.',
    how: [
      'Assume the stress block stays in the flange and compute a = A<sub>s</sub>f<sub>y</sub>/(0.85f′<sub>c</sub>b<sub>f</sub>). US example: 6 × 60 / (0.85 × 4 × 30) = 3.53 in.',
      'Compare with the flange thickness. 3.53 in is less than 4 in, so the assumption holds and the beam acts as a rectangle of width b<sub>f</sub>.',
      'M<sub>n</sub> = A<sub>s</sub>f<sub>y</sub>(d − a/2) = 360 × (24 − 1.76) = 8,005 kip·in = 667 kip·ft.',
      'Check the steel strain for φ, then φM<sub>n</sub> = 0.90 × 667 = 600 kip·ft.',
      'If a had come out larger than h<sub>f</sub>, split the compression into the flange overhangs and the web, find a new a for the web part, and add the two moments.'
    ],
    why: 'Only the concrete in compression matters for strength, and its shape below the neutral axis is irrelevant because cracked concrete carries no tension. So if the stress block fits inside the flange, the T-beam behaves exactly like a rectangular beam as wide as the flange. The wide flange keeps a small, which gives a long lever arm. The effective width is limited because slab far from the web is less stressed than slab next to it.',
    watch: [
      'Using the web width b<sub>w</sub> to find a when the block is in the flange.',
      'Using the full beam spacing as b<sub>f</sub> without checking the code limits on effective width.',
      'Treating a section as a T-beam in negative bending. Over a support the flange is in tension and the section is a rectangle of width b<sub>w</sub>.',
      'Basing minimum steel on b<sub>f</sub>. It uses b<sub>w</sub>.'
    ],
    vids: [['kestava', 'T beam design concrete'], ['profh', 'T-beam analysis'], ['garber', 'T beam flexure']]
  });

  L('rc-shear', {
    what: 'Shear in a concrete beam causes diagonal tension, which opens inclined cracks near the supports. Stirrups are bars bent around the main steel that cross those cracks and hold the beam together. This tool finds the stirrup spacing a beam needs for a given factored shear.',
    how: [
      'Take V<sub>u</sub> at a distance d from the face of the support.',
      'Concrete contribution: V<sub>c</sub> = 2λ√f′<sub>c</sub>·b<sub>w</sub>d. US example: 2 × √4000 × 12 × 20 = 30,360 lb = 30.4 kip, and φV<sub>c</sub> = 0.75 × 30.4 = 22.8 kip.',
      'Steel must carry the rest: V<sub>s</sub> = V<sub>u</sub>/φ − V<sub>c</sub> = 60/0.75 − 30.4 = 49.6 kip.',
      'Spacing for strength: s = A<sub>v</sub>f<sub>yt</sub>d/V<sub>s</sub> = 0.22 × 60 × 20 / 49.6 = 5.3 in.',
      'Compare with the maximum spacing limits (d/2 = 10 in here, and the minimum-steel limit of 22 in). Use the smallest and round down to a practical value.'
    ],
    why: 'A diagonal crack runs at about 45°, so it spans a horizontal length of about d and crosses d/s stirrups. Each stirrup can carry A<sub>v</sub>f<sub>yt</sub>, which gives V<sub>s</sub> = A<sub>v</sub>f<sub>yt</sub>d/s. The concrete term V<sub>c</sub> is empirical, fitted to beam tests. The spacing limit of d/2 makes sure every possible crack crosses at least one stirrup, and φ is a low 0.75 because shear failure is sudden.',
    watch: [
      'Forgetting that A<sub>v</sub> counts every leg. A U-stirrup of #3 bar has 2 × 0.11 = 0.22 in².',
      'Subtracting φV<sub>c</sub> from V<sub>u</sub> and then forgetting to divide by φ.',
      'Using √f′<sub>c</sub> in ksi. In the US formula f′<sub>c</sub> is in psi and the result is in pounds.',
      'Using the strength spacing when a maximum spacing limit is smaller.'
    ],
    vids: [['kestava', 'concrete beam shear design stirrup spacing'], ['profh', 'shear design stirrups'], ['garber', 'shear design reinforced concrete beam']]
  });

  L('rc-column', {
    what: 'A concrete column almost always carries moment along with axial load, and its axial capacity drops as the moment grows. The interaction diagram plots every combination of P<sub>n</sub> and M<sub>n</sub> that causes failure. A load point inside the diagram is safe. This tool draws it for a rectangular column with bars on two faces.',
    how: [
      'Pure axial strength: P<sub>o</sub> = 0.85f′<sub>c</sub>(A<sub>g</sub> − A<sub>st</sub>) + f<sub>y</sub>A<sub>st</sub>. US example: 0.85 × 4 × (256 − 6.32) + 60 × 6.32 = 1,228 kip.',
      'Cap it for accidental eccentricity: for a tied column φP<sub>n,max</sub> = 0.80 × 0.65 × 1,228 = 639 kip.',
      'For any other point, pick a neutral axis depth c. Strain is 0.003 at the compression face and varies linearly, so find the strain and stress in each bar layer.',
      'Sum forces for P<sub>n</sub> and take moments about the mid-depth for M<sub>n</sub>.',
      'Repeat for several values of c. The balanced point, where the tension steel just yields as the concrete crushes, is P<sub>b</sub> = 358 kip and M<sub>b</sub> = 310 kip·ft here.',
      'Apply φ to each point and plot your factored (M<sub>u</sub>, P<sub>u</sub>) to see if it falls inside.'
    ],
    why: 'Every point on the diagram is one strain distribution at failure. A large c puts most of the section in compression, which gives high axial load and little moment. A small c puts the far steel in tension, like a beam. Above the balanced point the concrete crushes first and failure is brittle; below it the steel yields first. That is why φ rises from 0.65 toward 0.90 as the section becomes tension-controlled.',
    watch: [
      'Using P<sub>o</sub> as the design strength. The 0.80 (tied) or 0.85 (spiral) cap and φ both apply.',
      'Taking moments about the wrong axis. Moments are about the centroid of the section.',
      'Assuming more axial load always makes the column worse. Below the balanced point, less axial load reduces the moment strength.',
      'Using this for a slender column without magnifying the moments first.'
    ],
    vids: [['kestava', 'concrete column interaction diagram'], ['profh', 'column interaction diagram'], ['garber', 'column interaction diagram']]
  });

  L('rc-slab', {
    what: 'A one-way slab spans in one direction between beams or walls, so it is designed as a wide, shallow beam. You design a strip one foot (or one meter) wide and repeat it across the slab. This tool gives the minimum thickness, the main steel, and the shrinkage and temperature steel.',
    how: [
      'Pick the thickness from the span-to-depth rule for the support condition. US example: simply supported, 12 ft span, h<sub>min</sub> = 144/20 = 7.2 in. The example uses 7.5 in.',
      'Design the 12 in strip like a beam: R<sub>n</sub> = M<sub>u</sub>/(φbd²), then ρ and A<sub>s</sub>. Here A<sub>s</sub> = 0.219 in² per foot.',
      'Compare with the minimum 0.0018A<sub>g</sub> = 0.0018 × 12 × 7.5 = 0.162 in² per foot and use the larger.',
      'Convert to a spacing: s = A<sub>b</sub> × 12 / A<sub>s</sub> = 0.20 × 12 / 0.219 = 11.0 in for #4 bars.',
      'Check the maximum spacing (the lesser of 3h and 18 in) and add shrinkage and temperature bars at right angles to the main bars.'
    ],
    why: 'A slab much longer than it is wide carries almost all its load across the short span, so a unit strip behaves like a beam. The thickness rules exist so that you can skip a deflection calculation for ordinary slabs. Concrete shrinks as it dries and moves with temperature, and with no steel in the long direction it would open wide cracks, which is the reason for the second layer of bars.',
    watch: [
      'Forgetting the shrinkage and temperature steel in the other direction.',
      'Basing minimum steel on d. For slabs it is based on the gross area, b × h.',
      'Reporting steel as a number of bars. Slab steel is given as a bar size at a spacing.',
      'Skipping the slab shear check, which this tool does not do.'
    ],
    vids: [['kestava', 'one way slab design'], ['profh', 'one-way slab design'], ['garber', 'one way slab']]
  });

  L('rc-devlength', {
    what: 'A bar can only carry force if the concrete around it grips it. Development length l<sub>d</sub> is the embedment a bar needs on each side of a section to reach its yield stress there without pulling out. You check it at points of maximum moment, at bar cutoffs, and at splices.',
    how: [
      'Choose the method. The table equations are quick; the general equation gives shorter lengths when cover and spacing are generous.',
      'Collect the factors: ψ<sub>t</sub> for top bars, ψ<sub>e</sub> for epoxy coating, ψ<sub>g</sub> for steel grade, λ for lightweight concrete.',
      'US example, #8 bar, conditions met, all factors 1.0: l<sub>d</sub>/d<sub>b</sub> = f<sub>y</sub>/(20√f′<sub>c</sub>) = 60,000 / (20 × 63.2) = 47.4.',
      'Multiply by the bar diameter: 47.4 × 1.0 in = 47.4 in. It may not be less than 12 in.',
      'A Class B tension lap splice is 1.3l<sub>d</sub> = 61.7 in.'
    ],
    why: 'The bar’s force A<sub>b</sub>f<sub>y</sub> grows with d<sub>b</sub>², but the surface that bonds to the concrete grows only with d<sub>b</sub> times length. So the length needed is proportional to the bar diameter, and designers think in multiples of d<sub>b</sub>. Bond fails by the ribs splitting the surrounding concrete in tension, which is why the formula uses √f′<sub>c</sub> and why more cover, wider spacing, and stirrups shorten l<sub>d</sub>.',
    watch: [
      'Using the "conditions met" equation without checking the cover and spacing conditions.',
      'Forgetting the 1.3 factor for top bars with more than 12 in of fresh concrete below them.',
      'Using f′<sub>c</sub> where the formula needs √f′<sub>c</sub> in psi.',
      'Using the straight-bar length for a hooked bar. Hooks have their own equation, which this tool does not include.'
    ],
    vids: [['kestava', 'development length rebar'], ['profh', 'development length'], ['garber', 'development length bond']]
  });

  L('rc-footing', {
    what: 'A spread footing widens a column’s load onto the soil so the bearing pressure stays within what the soil allows. Service loads set the plan size. Factored loads then check the thickness for shear and size the bars for bending.',
    how: [
      'Size the footing with service loads: A = (P<sub>D</sub> + P<sub>L</sub>)/q<sub>a</sub>. US example: 350 kip / 4 ksf = 87.5 ft², so B = 9.35 ft, rounded up to 9.5 ft.',
      'Switch to factored loads: P<sub>u</sub> = 1.2(200) + 1.6(150) = 480 kip, and q<sub>u</sub> = 480 / 9.5² = 5.32 ksf.',
      'One-way shear: take the pressure on the strip beyond d from the column face. V<sub>u</sub> = 92.6 kip against φV<sub>c</sub> = 143.5 kip.',
      'Two-way (punching) shear: take the pressure outside a square at d/2 from the column. V<sub>u</sub> = 408 kip against φV<sub>c</sub> = 868 kip.',
      'Bending at the column face: M<sub>u</sub> = q<sub>u</sub>B(B/2 − c/2)²/2 = 404 kip·ft. Design steel as for a beam of width B, here 3.49 in².',
      'Compare with the minimum 0.0018Bh = 6.16 in², which governs. Place it in both directions.'
    ],
    why: 'Soil capacity is an allowable-stress value from the geotechnical report, so the area uses unfactored loads. The concrete is designed by strength, so the shear and moment checks use factored loads and the resulting pressure q<sub>u</sub>. The footing is an upside-down cantilever slab loaded by soil pressure. Footings rarely have stirrups, so thickness is chosen to make the concrete alone carry the shear.',
    watch: [
      'Using factored loads to size the area, or service loads for the shear and moment.',
      'Taking the critical sections in the wrong place: d from the face for one-way shear, d/2 for punching, and the face itself for moment.',
      'Using a net soil pressure without knowing whether it already allows for the footing weight.',
      'Forgetting that minimum steel often controls in thick footings.'
    ],
    vids: [['kestava', 'spread footing design'], ['profh', 'isolated footing design'], ['genieprep', 'footing punching shear']]
  });

  L('rc-deflection', {
    what: 'A concrete beam cracks under normal service loads, and a cracked beam is much less stiff than the gross section suggests. This tool finds an effective moment of inertia I<sub>e</sub> between the uncracked and fully cracked values and uses it to compute the immediate deflection.',
    how: [
      'Compute E<sub>c</sub> = 57,000√f′<sub>c</sub> and the modular ratio n = E<sub>s</sub>/E<sub>c</sub>. US example: E<sub>c</sub> = 3,605 ksi and n = 8.04.',
      'Gross section: I<sub>g</sub> = bh³/12 = 13,824 in⁴. Cracking moment M<sub>cr</sub> = f<sub>r</sub>I<sub>g</sub>/y<sub>t</sub> = 45.5 kip·ft with f<sub>r</sub> = 474 psi.',
      'Cracked section: replace the steel with an area nA<sub>s</sub> of concrete and solve b(kd)²/2 = nA<sub>s</sub>(d − kd). Here kd = 7.50 in and I<sub>cr</sub> = 6,418 in⁴.',
      'The service moment of 100 kip·ft exceeds the cracking threshold, so compute I<sub>e</sub> from the code formula: 6,751 in⁴ by the ACI 318-19 method.',
      'Use I<sub>e</sub> in the deflection formula: δ = 5M<sub>a</sub>L²/(48E<sub>c</sub>I<sub>e</sub>) = 0.30 in.'
    ],
    why: 'Where the moment exceeds M<sub>cr</sub> the concrete below the neutral axis has cracked and only the steel carries tension. Between cracks the concrete still helps, so the real stiffness lies between I<sub>cr</sub> and I<sub>g</sub>. The effective I formulas are empirical ways to interpolate between them based on how far M<sub>a</sub> is above M<sub>cr</sub>. The transformed section works because steel at the same strain carries n times the stress of concrete.',
    watch: [
      'Using I<sub>g</sub> for a beam that has cracked. It can understate the deflection by half.',
      'Using factored moments. Deflection uses service loads.',
      'Stopping at immediate deflection. Creep and shrinkage add long-term deflection, which this tool does not include.',
      'Mixing units: f<sub>r</sub> comes out in psi while moments are usually in kip·ft.'
    ],
    vids: [['kestava', 'concrete beam deflection effective moment of inertia'], ['profh', 'cracked moment of inertia'], ['garber', 'deflection reinforced concrete']]
  });

  L('rc-props', {
    what: 'Concrete is specified by one number, its 28-day compressive strength f′<sub>c</sub>. The other properties design needs are estimated from it: stiffness E<sub>c</sub>, tensile cracking strength f<sub>r</sub>, and the stress block factor β₁. This tool applies those formulas.',
    how: [
      'Take the square root of f′<sub>c</sub> in psi. US example: √4000 = 63.2.',
      'E<sub>c</sub> = 57,000√f′<sub>c</sub> = 57,000 × 63.2 = 3,605,000 psi = 3,605 ksi for normalweight concrete.',
      'Modular ratio n = E<sub>s</sub>/E<sub>c</sub> = 29,000/3,605 = 8.04.',
      'Modulus of rupture f<sub>r</sub> = 7.5λ√f′<sub>c</sub> = 7.5 × 63.2 = 474 psi.',
      'β₁ = 0.85 up to 4,000 psi, dropping 0.05 for each 1,000 psi above that, with a floor of 0.65.'
    ],
    why: 'These are empirical fits to test data, not derivations. Stiffness and tensile strength both rise with compressive strength, but more slowly, and a square root fits the data well. Tensile strength is only about a tenth of compressive strength, which is why concrete cracks and needs steel. β₁ falls for stronger concrete because its stress-strain curve is more linear and peaked, so the equivalent rectangular block is shallower.',
    watch: [
      'Putting f′<sub>c</sub> in ksi into a psi formula. √4 is not √4000.',
      'Reporting the result of the US formulas in ksi without dividing by 1,000.',
      'Using the normalweight E<sub>c</sub> formula for lightweight concrete. Use the density form.'
    ],
    vids: [['kestava', 'concrete modulus of elasticity modulus of rupture'], ['profh', 'concrete material properties'], ['practical', 'why concrete needs reinforcement']]
  });

  L('rc-bars', {
    what: 'Design gives you a required steel area. This table turns that into real bars: the diameter, area, and weight of each standard size, the total for a number of bars, or the area per unit width for bars at a spacing.',
    how: [
      'For a beam, divide the required area by the area of one bar and round up. US example: four #8 bars give 4 × 0.79 = 3.16 in².',
      'For a slab or wall, use area per foot: A<sub>b</sub> × 12 / s, where s is the spacing in inches.',
      'To find a spacing from a required area per foot, turn it around: s = A<sub>b</sub> × 12 / A<sub>s</sub>.',
      'Check that the bars fit in the width with the required cover and clear spacing.'
    ],
    why: 'US bar numbers are the diameter in eighths of an inch up to #8, so a #8 bar is 1 in across and a #4 is 1/2 in. The area is that of a plain round bar of the same weight per foot, since the ribs make the real cross-section irregular. The metric names are the same bars relabeled with the diameter rounded to the nearest millimeter.',
    watch: [
      'Computing area from the bar number for bars larger than #8. The eighths rule stops there, so read the table.',
      'Confusing a metric No. 25 with a 25 mm² area. The number is a diameter.',
      'Choosing bars that give enough area but do not fit in one layer.'
    ],
    vids: [['kestava', 'rebar sizes and areas'], ['practical', 'what is rebar']]
  });

  L('rc-mix', {
    what: 'A concrete mix is proportioned so that cement, water, aggregate, and air together fill exactly one unit volume. The absolute volume method converts each ingredient’s mass to the solid volume it occupies, then makes the sand fill whatever space is left. This tool does that bookkeeping.',
    how: [
      'Water mass = w/c × cement. US example: 0.45 × 600 = 270 lb per cubic yard.',
      'Convert each mass to absolute volume: mass / (specific gravity × 62.4). Water 270/62.4 = 4.33 ft³, cement 600/(3.15 × 62.4) = 3.05 ft³, coarse aggregate 1800/(2.68 × 62.4) = 10.76 ft³.',
      'Air volume = 2% of 27 ft³ = 0.54 ft³.',
      'Fine aggregate volume = 27 − 4.33 − 3.05 − 10.76 − 0.54 = 8.32 ft³.',
      'Convert back to mass: 8.32 × 2.64 × 62.4 = 1,370 lb of sand.'
    ],
    why: 'A pile of aggregate is partly voids, so its bulk volume says little about how much space the solid particles take in the mix. Absolute volume counts only the solid, which is mass divided by density. Because fresh concrete has no empty space other than the air you allow for, the absolute volumes must add up to the batch volume. Sand is solved for last because the tables fix the other ingredients first.',
    watch: [
      'Using bulk (rodded) unit weight instead of specific gravity to get volume.',
      'Forgetting the air.',
      'Ignoring aggregate moisture. These are saturated surface-dry weights, so wet or dry stockpiles need the batch water and aggregate weights adjusted.',
      'Expecting this to pick the mix. Water content, w/c, and coarse aggregate come from the ACI 211.1 tables.'
    ],
    vids: [['genieprep', 'concrete mix design absolute volume'], ['directhub', 'concrete mix design absolute volume method'], ['practical', 'what is concrete']]
  });
})();
