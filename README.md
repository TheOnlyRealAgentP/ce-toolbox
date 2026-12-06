# CE Toolbox

Calculators and reference tables for civil engineering classes. Live at
https://theonlyrealagentp.github.io/ce-toolbox/

Every calculator shows the formula and assumptions it uses, works in US or SI
units, and updates as you type. Nothing is installed and nothing is sent
anywhere: it is a static page.

## Tools

186 tools in eleven areas:

| Area | Examples |
| --- | --- |
| Structures | Beams with any mix of loads, 2D truss solver, composite sections, indeterminate beams, fixed-end moments, Mohr's circle, torsion, ASCE 7 load combinations |
| Steel design (AISC 360-16) | Tension members, columns, beam flexure with lateral-torsional buckling, shear, combined loading, bolts, welds, W-shape table |
| Concrete design (ACI 318-19) | Flexural design, doubly reinforced and T-beams, shear and stirrups, column interaction, slabs, development length, footings, deflection |
| Water resources | Manning, Darcy-Weisbach, Hardy Cross networks, pump and system curves, gradually varied flow, culverts, water hammer, flood frequency, unit hydrographs, routing, infiltration, wells |
| Geotechnical | USCS and AASHTO classification, effective stress profiles, Boussinesq, consolidation, Mohr-Coulomb, seepage, bearing capacity, slopes, retaining walls, piles |
| Transportation | Sight distance, horizontal and vertical curves, traffic flow, queuing, signal timing, pavement design, ESALs, travel demand |
| Surveying | Traverse adjustment, coordinate geometry, leveling notes, area by coordinates, earthwork and mass haul, curve layout |
| Environmental | BOD, dissolved oxygen sag, reactors, sedimentation, activated sludge, disinfection, water chemistry, plume dispersion, noise |
| Construction and economics | Critical path scheduling, PERT, earthmoving, takeoff, cash flow (NPV, IRR), loans, depreciation, benefit-cost |
| General | Unit converter, statistics and regression, probability, equation solvers, triangle solver, dynamics, interpolation |
| Reference | Properties of water, hydraulic coefficients, materials and rebar, constants, math formulas |

## Adding a calculator

There is no build step. Each calculator is one `CE.add({...})` call in a file
under `js/`. Give it:

- `id`, `cat`, `title`, `desc`, and optional search `keys`
- `inputs`: each with a key `k`, a `label`, a default `d` (`[SI, US]` if they
  differ), and either a unit type `u` from the table in `js/core.js` or a
  literal `unit` label
- `compute(v, sys)`: receives every input already converted to SI and returns
  `{ out: [{ l, v, u }], warn, note, diagram, html }` with values in SI
- inputs may also be `options` (a menu) or `text: true` (free-form lists such
  as loads, traverse legs, or schedule activities)
- `formula`: HTML shown under the results

The core converts inputs and outputs, so a calculator only ever does its math
in SI.

## Tests

`tests/run.sh` runs every calculator with its example values in both unit
systems in headless Chrome and compares results with hand calculations in
`tests/checks-*.js` (about 930 checks):

    sh tests/run.sh "tools-steel.js" checks-steel.js

## Running locally

Open `index.html` in a browser, or serve the folder:

    python -m http.server 8000

## Disclaimer

This is a study aid. Check results against your textbook and your instructor's
conventions. Do not use it for design.

## License

MIT. See [LICENSE](LICENSE).
