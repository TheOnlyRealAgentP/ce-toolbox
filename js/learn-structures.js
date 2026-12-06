// Lessons for the tools in tools-structures.js.
(function () {
  'use strict';
  const L = CE.learn;

  L('beam', {
    what: 'A beam carries load sideways to its supports. This tool finds the support reactions, the largest internal shear V and bending moment M, and how far the beam sags. You size a beam for M (bending stress), check V (shear stress), and limit deflection so floors and ceilings stay serviceable.',
    how: [
      'Draw the free-body diagram: the beam, its loads, and an unknown reaction at each support.',
      'Sum moments about one support to get the other reaction, then sum vertical forces. Example (SI defaults): 50 kN at midspan of a 6 m simple span gives 25 kN at each end.',
      'Cut the beam at a distance x and sum forces on one side to get V(x) and M(x). Shear jumps at point loads, and moment peaks where shear crosses zero.',
      'Here the peak is under the load: M = P·a·b/L = 50(3)(3)/6 = 75 kN·m.',
      'Deflection comes from a table formula or from integrating M/EI twice. For this case δ = PL³/(48EI) at midspan.'
    ],
    why: 'Reactions follow from equilibrium alone when there are only as many unknowns as equations (a statically determinate beam). Shear is the slope of the moment diagram (dM/dx = V), so moment is largest where shear is zero. Deflection depends on curvature, M/EI, which is why a stiffer material (E) or a deeper section (I) sags less. Fixed ends add restraint moments that equilibrium cannot find, so those cases also use compatibility: the slope at a fixed end is zero.',
    watch: [
      'Mixing units in δ: with E in MPa and I in mm⁴, put lengths in mm and forces in N.',
      'Using wL²/8 for a beam that is not simply supported. A fixed-fixed beam has wL²/12 at the ends and wL²/24 at midspan.',
      'Forgetting that a distributed load acts at its centroid when you take moments.'
    ],
    vids: [['jhanson', 'shear and moment diagrams'], ['efficient', 'shear force and bending moment diagrams'], ['structurefree', 'beam deflection']]
  });

  L('section', {
    what: 'Section properties describe the shape of a cross-section, apart from its material. Area A resists axial load, moment of inertia I resists bending and buckling, section modulus S converts moment to stress, and radius of gyration r measures slenderness. You need them before you can compute any stress or deflection.',
    how: [
      'Pick the bending axis. The x axis here is the horizontal axis through the centroid.',
      'Compute the area and I from the shape formula. Example (SI defaults): a 200 × 400 mm rectangle has A = 200(400) = 80,000 mm² and I<sub>x</sub> = bh³/12 = 200(400)³/12 = 1,066.7 × 10⁶ mm⁴.',
      'Divide I by the distance c to the extreme fiber to get S. Here c = 200 mm, so S<sub>x</sub> = 5,333 × 10³ mm³.',
      'Take r = √(I/A). Here r<sub>x</sub> = 115.5 mm.',
      'For the plastic modulus Z, split the area in half and multiply each half by the distance to its own centroid: bh²/4 = 8,000 × 10³ mm³ for this rectangle.'
    ],
    why: 'I is the integral of y² dA, so material far from the neutral axis counts much more than material near it. That is why I-shapes put most of their steel in the flanges, and why the same rectangle is four times stiffer on edge than flat when it is twice as deep as it is wide. S assumes the stress varies linearly up to first yield. Z assumes the whole section has yielded, so Z is always larger than S.',
    watch: [
      'Using I<sub>x</sub> when the member bends or buckles about the y axis. Columns buckle about the axis with the smaller r.',
      'Swapping b and h. The dimension that is cubed is the one perpendicular to the bending axis.',
      'Expecting the I-shape result to match a rolled shape table exactly. The tool ignores fillets, so table values are slightly higher.'
    ],
    vids: [['jhanson', 'moment of inertia'], ['efficient', 'area moment of inertia'], ['structurefree', 'section modulus']]
  });

  L('mohr', {
    what: 'The stresses on a small element change as you rotate the element. Mohr’s circle finds the orientation where the normal stresses are largest and smallest (the principal stresses) and where the shear stress is largest. Failure theories compare these values with the strength of the material.',
    how: [
      'Find the center: σ<sub>avg</sub> = (σ<sub>x</sub> + σ<sub>y</sub>)/2. Example (SI defaults): (80 + (−40))/2 = 20 MPa.',
      'Find the radius: R = √[((σ<sub>x</sub> − σ<sub>y</sub>)/2)² + τ<sub>xy</sub>²] = √(60² + 30²) = 67.08 MPa.',
      'Principal stresses are center ± radius: σ₁ = 87.08 MPa and σ₂ = −47.08 MPa.',
      'The maximum in-plane shear stress equals the radius, 67.08 MPa.',
      'The principal angle comes from tan 2θ<sub>p</sub> = 2τ<sub>xy</sub>/(σ<sub>x</sub> − σ<sub>y</sub>) = 60/120, so θ<sub>p</sub> = 13.28°.'
    ],
    why: 'The stress transformation equations come from equilibrium of a wedge cut from the element. Written in terms of 2θ, they are the equation of a circle in the (σ, τ) plane. Every point on the circle is the stress on some plane, and a rotation of θ on the element is 2θ on the circle. The principal planes sit where the circle crosses the σ axis, so the shear there is zero.',
    watch: [
      'Forgetting the factor of 2 between angles on the circle and angles on the element.',
      'Dropping the sign of a compressive stress. With σ<sub>y</sub> = −40, the difference σ<sub>x</sub> − σ<sub>y</sub> is 120, not 40.',
      'Reporting R as the absolute maximum shear when σ₁ and σ₂ have the same sign. Then the larger shear is out of plane.'
    ],
    vids: [['jhanson', 'Mohrs circle'], ['efficient', 'stress transformation Mohrs circle'], ['structurefree', 'principal stresses']]
  });

  L('axial', {
    what: 'A straight bar pulled or pushed along its axis has a uniform normal stress and changes length slightly. This tool gives the stress, the strain, and the change in length. You use it for truss members, rods, hangers, and short columns.',
    how: [
      'Stress is force over area: σ = P/A. Example (SI defaults): 100 kN on 1,000 mm² is 100,000 N / 1,000 mm² = 100 MPa.',
      'Strain is stress over modulus: ε = σ/E = 100/200,000 = 0.0005.',
      'Deformation is strain times length: δ = εL = 0.0005(3,000 mm) = 1.5 mm. This is the same as PL/(AE).',
      'Compare σ with the yield stress to confirm the bar is still elastic.'
    ],
    why: 'Hooke’s law says stress and strain are proportional for an elastic material, with E as the constant. Strain is the change in length per unit length, so multiplying by L gives the total change. Combining σ = P/A, ε = σ/E, and δ = εL gives δ = PL/(AE).',
    watch: [
      'Unit slips: kN with mm² gives GPa-scale numbers unless you convert kN to N first.',
      'Using the formula past yield. It only holds below the proportional limit.',
      'Using one PL/(AE) for a bar whose load or area changes along its length. Split it into segments and add them.'
    ],
    vids: [['jhanson', 'axial deformation PL/AE'], ['structurefree', 'axial stress strain deformation'], ['lessboring', 'axial loading']]
  });

  L('euler', {
    what: 'A slender column fails by bowing sideways long before the material crushes. The Euler load is the axial force at which a perfectly straight elastic column becomes unstable. It sets the upper limit on what a slender compression member can carry.',
    how: [
      'Choose K from the end conditions and compute the effective length KL. Example (SI defaults): pinned-pinned, K = 1, L = 4 m.',
      'Use the smallest moment of inertia of the section, because the column buckles about its weak axis.',
      'P<sub>cr</sub> = π²EI/(KL)². With EI = 200 GPa × 20 × 10⁶ mm⁴ = 4,000 kN·m², P<sub>cr</sub> = π²(4,000)/4² = 2,467 kN.',
      'Find r = √(I/A) = 63.2 mm and the slenderness KL/r = 63.2.',
      'Compare σ<sub>cr</sub> = P<sub>cr</sub>/A = 493 MPa with the yield stress. If σ<sub>cr</sub> is higher than yield, the Euler load does not govern.'
    ],
    why: 'Give the column a small sideways deflection y. The axial load then causes a moment P·y, and the beam equation EI·y″ = −P·y has a nonzero solution only at certain loads. The lowest of them is π²EI/L² for pinned ends, with a half sine wave as the buckled shape. K rescales the length to the distance between inflection points for other end conditions.',
    watch: [
      'Using the strong-axis I. Unless the weak axis is braced, the weak axis controls.',
      'Forgetting to square K. A fixed-free column (K = 2) carries one quarter of the pinned-pinned load.',
      'Applying Euler to a stocky column. In the default example σ<sub>cr</sub> is above the yield stress of common steel, so the real capacity is lower.'
    ],
    vids: [['efficient', 'buckling'], ['jhanson', 'column buckling Euler'], ['structurefree', 'Euler buckling']]
  });

  L('rcbeam', {
    what: 'Concrete is weak in tension, so steel bars near the tension face carry the tension while concrete carries the compression. This tool finds the moment a singly reinforced rectangular section can resist, using the ACI 318 rectangular stress block. You compare the design strength φM<sub>n</sub> with the factored moment M<sub>u</sub>.',
    how: [
      'Assume the steel yields, so the tension force is T = A<sub>s</sub>f<sub>y</sub>.',
      'Set compression equal to tension to get the stress block depth: a = A<sub>s</sub>f<sub>y</sub>/(0.85f′<sub>c</sub>b). Example (SI defaults): 1,500(420)/(0.85 × 28 × 300) = 88.2 mm.',
      'Nominal moment is the force times the lever arm: M<sub>n</sub> = A<sub>s</sub>f<sub>y</sub>(d − a/2) = 1,500(420)(500 − 44.1) = 287 kN·m.',
      'Check the strain. c = a/β₁ = 103.8 mm, and ε<sub>t</sub> = 0.003(d − c)/c = 0.0115. That is well past yield, so the section is tension-controlled and φ = 0.9.',
      'Design strength: φM<sub>n</sub> = 0.9(287) = 258 kN·m. Also check A<sub>s</sub> against the minimum, 500 mm² here.'
    ],
    why: 'At failure the concrete compression stress is curved, but a rectangle of stress 0.85f′<sub>c</sub> over depth a = β₁c gives the same force at nearly the same location and is far easier to work with. Plane sections remain plane, so strains vary linearly from 0.003 at the crushing concrete to ε<sub>t</sub> at the steel. A large steel strain means the bars stretch visibly before the concrete crushes, and the code rewards that warning with the highest φ.',
    watch: [
      'Using the overall depth h in place of the effective depth d, which runs to the centroid of the steel.',
      'Skipping the strain check. If the steel has not yielded, A<sub>s</sub>f<sub>y</sub> overstates the tension force.',
      'Mixing units: f′<sub>c</sub> in psi with f<sub>y</sub> in ksi is a common slip in US work.'
    ],
    vids: [['kestava', 'singly reinforced concrete beam'], ['profh', 'reinforced concrete beam flexural strength'], ['structurefree', 'reinforced concrete beam analysis']]
  });
})();
