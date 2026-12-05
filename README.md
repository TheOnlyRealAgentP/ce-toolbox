# CE Toolbox

Calculators and reference tables for civil engineering classes. Live at
https://theonlyrealagentp.github.io/ce-toolbox/

Every calculator shows the formula and assumptions it uses, works in US or SI
units, and updates as you type. Nothing is installed and nothing is sent
anywhere: it is a static page.

## Tools

| Area | Tools |
| --- | --- |
| Structures | Beam reactions, moment, deflection, and diagrams; section properties; Mohr's circle; axial deformation; Euler buckling; reinforced concrete beam strength (ACI 318) |
| Water resources | Manning's equation (open channel and circular pipe); Darcy-Weisbach with Colebrook; Hazen-Williams; hydrostatic force; weirs and orifices; hydraulic jump; pump power; rational method; Kirpich time of concentration; SCS curve number |
| Geotechnical | Soil phase relationships; Terzaghi bearing capacity; Rankine earth pressure; consolidation settlement |
| Transportation | Stopping sight distance; horizontal curve; minimum radius; vertical curve |
| Environmental | BOD |
| General | Unit converter; engineering economics factors; linear interpolation |
| Reference | Properties of water; hydraulic coefficients; materials and rebar; constants |

## Adding a calculator

There is no build step. Each calculator is one `CE.add({...})` call in a file
under `js/`. Give it:

- `id`, `cat`, `title`, `desc`, and optional search `keys`
- `inputs`: each with a key `k`, a `label`, a default `d` (`[SI, US]` if they
  differ), and either a unit type `u` from the table in `js/core.js` or a
  literal `unit` label
- `compute(v, sys)`: receives every input already converted to SI and returns
  `{ out: [{ l, v, u }], warn, note }` with values in SI
- `formula`: HTML shown under the results

The core converts inputs and outputs, so a calculator only ever does its math
in SI.

## Running locally

Open `index.html` in a browser, or serve the folder:

    python -m http.server 8000

## Disclaimer

This is a study aid. Check results against your textbook and your instructor's
conventions. Do not use it for design.

## License

MIT. See [LICENSE](LICENSE).
