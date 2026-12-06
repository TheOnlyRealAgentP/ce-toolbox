// Hand-calculation checks for js/tools-concrete.js. Expected values were worked by hand
// from the ACI 318 equations, independent of the program.

// rc-design: phiMn of b=12, d=20, As=2.37, 4 ksi, 60 ksi is 194.71 kip-ft, so that Mu needs As = 2.37.
check('design us As', val('rc-design', 'us', {}, 'Steel required for strength'), 2.37, 0.3);
check('design us As,min', val('rc-design', 'us', {}, 'Minimum steel'), 0.8, 0.3);
// SI: As = 1500 mm2, b=300, d=500, 28/420 MPa gives phiMn = 258.49 kN-m.
check('design si As', val('rc-design', 'si', { Mu: 258.49 }, 'Steel required for strength'), 1500, 0.3);

// rc-doubly: b=12, d=20, d'=2.5, As=4, A's=1, 4 ksi, 60 ksi. Quadratic gives c = 5.625 in.
check('doubly c', val('rc-doubly', 'us', {}, 'Neutral axis depth'), 5.625, 0.3);
check("doubly f's", val('rc-doubly', 'us', {}, 'Compression steel stress'), 48.33, 0.5);
check('doubly Mn', val('rc-doubly', 'us', {}, 'Nominal strength'), 351.8, 0.5);
check('doubly phiMn', val('rc-doubly', 'us', {}, 'Design strength'), 316.6, 0.5);
check('doubly yield text', run('rc-doubly', 'us', {})['Compression steel'], 'Does not yield');

// rc-tbeam: bf=30, hf=4, bw=12, d=24, As=6, fy=60.
check('tbeam flange a', val('rc-tbeam', 'us', {}, 'Stress block depth'), 3.529, 0.3);
check('tbeam flange Mn', val('rc-tbeam', 'us', {}, 'Nominal strength'), 667.1, 0.3);
check('tbeam web a', val('rc-tbeam', 'us', { fc: 3000 }, 'Stress block depth'), 5.765, 0.3);
check('tbeam web Mn', val('rc-tbeam', 'us', { fc: 3000 }, 'Nominal strength'), 647.0, 0.3);
check('tbeam web phiMn', val('rc-tbeam', 'us', { fc: 3000 }, 'Design strength'), 582.3, 0.3);

// rc-shear: bw=12, d=20, 4000 psi, Vu=60 kip, #3 two-leg stirrup (0.22 in2), fyt=60 ksi.
check('shear Vc', val('rc-shear', 'us', {}, 'Concrete strength V'), 30.36, 0.3);
check('shear phiVc', val('rc-shear', 'us', {}, 'Design concrete strength'), 22.77, 0.3);
check('shear Vs', val('rc-shear', 'us', {}, 'Steel strength required'), 49.64, 0.3);
check('shear s strength', val('rc-shear', 'us', {}, 'Required spacing for strength'), 5.318, 0.3);
check('shear s depth', val('rc-shear', 'us', {}, 'Maximum spacing by depth'), 10, 0.1);
check('shear s Av,min', val('rc-shear', 'us', {}, 'minimum A'), 22, 0.3);
check('shear s use', val('rc-shear', 'us', {}, 'Spacing to use'), 5.318, 0.3);
check('shear none', run('rc-shear', 'us', { Vu: 10 })['Stirrup requirement'], 'None required');

// rc-column: 16 x 16 in, Ast = 6.32 in2, d' = 2.5 in, 4 ksi, 60 ksi.
check('column Po', val('rc-column', 'us', {}, 'Nominal axial strength'), 1228.1, 0.2);
check('column phiPn,max tied', val('rc-column', 'us', {}, 'Maximum design axial'), 638.6, 0.2);
check('column phiPn,max spiral', val('rc-column', 'us', { type: 'spiral' }, 'Maximum design axial'), 782.9, 0.2);
check('column Pb', val('rc-column', 'us', {}, 'Balanced axial'), 358.0, 1);
check('column Mb', val('rc-column', 'us', {}, 'Balanced moment'), 310.3, 1);

// rc-slab: simply supported 12 ft span, h=7.5, d=6.25, Mu = 6 kip-ft/ft, #4 bars.
check('slab hmin', val('rc-slab', 'us', {}, 'Minimum thickness'), 7.2, 0.1);
check('slab hmin both continuous', val('rc-slab', 'us', { sup: '28' }, 'Minimum thickness'), 5.143, 0.1);
check('slab As', val('rc-slab', 'us', {}, 'Required steel for strength'), 0.219, 0.5);
check('slab As,min', val('rc-slab', 'us', {}, 'Minimum flexural steel'), 0.162, 0.3);
check('slab spacing', val('rc-slab', 'us', {}, 'Main bar spacing'), 10.96, 0.5);
check('slab si hmin', val('rc-slab', 'si', {}, 'Minimum thickness'), 200, 0.1);

// rc-devlength: #8, 4000 psi, 60 ksi, bottom, uncoated.
check('ld table #8', val('rc-devlength', 'us', {}, 'Tension development length'), 47.43, 0.3);
check('ld table #5', val('rc-devlength', 'us', { bar: '2' }, 'Tension development length'), 23.72, 0.3);
check('ld other cases #8', val('rc-devlength', 'us', { m: 'b' }, 'Tension development length'), 71.15, 0.3);
check('ld general #8', val('rc-devlength', 'us', { m: 'g', cK: 2.5 }, 'Tension development length'), 28.46, 0.3);
check('ld top epoxy capped at 1.7', val('rc-devlength', 'us', { top: '1.3', coat: '1.5' }, 'Tension development length'), 80.63, 0.3);
check('ldc #8', val('rc-devlength', 'us', {}, 'Compression development length'), 18.97, 0.3);
check('ld si No. 25', val('rc-devlength', 'si', {}, 'Tension development length'), 1185.9, 0.3);

// rc-footing: PD=200, PL=150 kip, qa=4000 psf, 18 in column, h=30, d=26 in, 4 ksi, 60 ksi.
check('footing area', val('rc-footing', 'us', {}, 'Required area'), 87.5, 0.1);
check('footing B', val('rc-footing', 'us', {}, 'Side length used'), 9.5, 0.1);
check('footing qu', val('rc-footing', 'us', {}, 'Factored soil pressure'), 5318.6, 0.2);
check('footing Vu one-way', val('rc-footing', 'us', {}, 'One-way shear V'), 92.63, 0.3);
check('footing phiVc one-way 318-19', val('rc-footing', 'us', {}, 'One-way design strength'), 143.5, 0.5);
check('footing phiVc one-way 318-14', val('rc-footing', 'us', { m: '14' }, 'One-way design strength'), 281.2, 0.3);
check('footing Vu punching', val('rc-footing', 'us', {}, 'Punching shear V'), 408.5, 0.3);
check('footing phiVc punching', val('rc-footing', 'us', {}, 'Punching design strength'), 868.2, 0.3);
check('footing Mu', val('rc-footing', 'us', {}, 'Moment at the column face'), 404.2, 0.3);
check('footing As', val('rc-footing', 'us', {}, 'Steel required for strength'), 3.491, 0.5);
check('footing As,min', val('rc-footing', 'us', {}, 'Minimum steel'), 6.156, 0.2);

// rc-deflection: b=12, h=24, d=21.5, As=3, 4000 psi, Ma=100 kip-ft, L=20 ft.
check('defl n', val('rc-deflection', 'us', {}, 'Modular ratio'), 8.044, 0.3);
check('defl Mcr', val('rc-deflection', 'us', {}, 'Cracking moment'), 45.54, 0.3);
check('defl kd', val('rc-deflection', 'us', {}, 'Cracked neutral axis'), 7.503, 0.3);
check('defl Icr', val('rc-deflection', 'us', {}, 'Cracked moment of inertia'), 6417.5, 0.5);
check('defl Ie 318-19', val('rc-deflection', 'us', {}, 'Effective moment of inertia'), 6750.9, 0.5);
check('defl Ie Branson', val('rc-deflection', 'us', { m: 'br' }, 'Effective moment of inertia'), 7117.0, 0.5);
check('defl deflection', val('rc-deflection', 'us', {}, 'Immediate deflection'), 0.2958, 0.6);

// rc-props
check('props Ec us', val('rc-props', 'us', {}, 'for normalweight'), 3605, 0.2);
check('props Ec density us', val('rc-props', 'us', {}, 'from density'), 3644, 0.3);
check('props fr us', val('rc-props', 'us', {}, 'Modulus of rupture'), 474.3, 0.2);
check('props beta1 5000 psi', val('rc-props', 'us', { fc: 5000 }, 'β₁'), 0.80, 0.1);
check('props Ec si', val('rc-props', 'si', {}, 'for normalweight'), 24.87, 0.2);
check('props fr si', val('rc-props', 'si', {}, 'Modulus of rupture'), 3.281, 0.2);

// rc-bars
check('bars 4 #8', val('rc-bars', 'us', {}, 'Total area'), 3.16, 0.1);
check('bars #5 at 8 in', val('rc-bars', 'us', { bar: '2', mode: 's' }, 'Area per unit width'), 0.465, 0.2);
check('bars si No. 25 area', val('rc-bars', 'si', {}, 'Area of one bar'), 509.7, 0.2);

// rc-mix: 600 lb cement, w/c 0.45, 2% air, 1800 lb coarse, SG 3.15 / 2.68 / 2.64 per cubic yard.
check('mix water', val('rc-mix', 'us', {}, 'Water mass'), 270, 0.1);
check('mix fine aggregate', val('rc-mix', 'us', {}, 'Fine aggregate mass'), 1369.9, 0.3);
check('mix unit weight', val('rc-mix', 'us', {}, 'Fresh unit weight'), 149.6, 0.3);
check('mix si fine aggregate', val('rc-mix', 'si', {}, 'Fine aggregate mass'), 843.7, 0.3);
