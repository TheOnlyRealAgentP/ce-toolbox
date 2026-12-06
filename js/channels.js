// YouTube channels the lessons link to. Every handle was checked against the live channel page on 2026-12-06.
// Each row: key, name, handle (without @), what it covers.
(function () {
  'use strict';
  const C = CE.channels;
  const GROUPS = [];
  function grp(title, list) { GROUPS.push([title, list.map(function (r) { C[r[0]] = { n: r[1], h: r[2], f: r[3] }; return r[0]; })]); }
  grp("Civil engineering", [
    ["jhanson", "Jeff Hanson", "1234jhanson", "Statics, dynamics, mechanics of materials worked problems"],
    ["efficient", "The Efficient Engineer", "TheEfficientEngineer", "Animated concept explainers: stress, beams, trusses, fluids"],
    ["practical", "Practical Engineering", "PracticalEngineeringChannel", "Infrastructure concepts with demos: dams, hydraulics, soils, concrete"],
    ["structurefree", "structurefree", "structurefree", "Statics, mechanics of materials, structural analysis, some steel and concrete"],
    ["drstructure", "Dr. Structure", "DrStructure", "Structural analysis: trusses, frames, slope-deflection, moment distribution, influence lines"],
    ["michaelson", "Gregory Michaelson", "gregorymichaelson", "Course lectures: structural analysis, steel design, mechanics, FE review"],
    ["kestava", "Kestävä", "kestava_engineering", "Steel (AISC), concrete (ACI), and wood design examples; FE and PE review"],
    ["aisc", "AISC Education", "AISCEducation", "Steel design lectures and webinars from AISC"],
    ["profh", "Structures with Prof. H", "StructuresProfH", "ACI concrete design examples, structural analysis"],
    ["garber", "David Garber", "davidgarber1664", "Reinforced and prestressed concrete design lectures"],
    ["dra", "Math and Engineering with Dr. A", "mathandengineeringwithdr.a9515", "Steel, geotechnical, surveying, and mechanics examples"],
    ["afmath", "AF Math & Engineering", "AFMathandEngineering", "Structural analysis, steel, concrete, geotechnical, leveling, FE-style examples"],
    ["pettit", "Dr. Clayton Pettit", "ClaytonPettit", "Statics, mechanics of materials, structural topics"],
    ["fluidmatters", "Fluid Matters", "FluidMatters", "Complete introductory fluid mechanics course"],
    ["cimbala", "John Cimbala", "johncimbala", "Fluid mechanics lectures"],
    ["learncheme", "LearnChemE", "LearnChemE", "Fluid mechanics, mass balances, reactors (CSTR, PFR)"],
    ["hydromohsen", "HydroMohsen", "HydroMohsen", "Hydrology and hydraulics: curve number, unit hydrograph, normal depth"],
    ["merwade", "HydrologyVideos (Venkatesh Merwade)", "hydrologyvideos8253", "Hydrology: SCS curve number, Manning's equation, hydrographs"],
    ["clearcreek", "Clear Creek Solutions", "ClearCreekSolutionsHydrology", "Short explainers: rational method, SCS runoff, hydrographs, Manning's equation"],
    ["franke", "Office Hours (Kevin Franke, BYU)", "officehours4028", "BYU CEEN 341 soil mechanics lectures, foundations, earthquake engineering"],
    ["soilmech", "Soil Mechanics and Engineering Geology", "GeoEngineeringandScience", "University soil mechanics, rock mechanics, engineering geology"],
    ["useegeo", "uSeeGeo", "uSeeGeo", "Geotechnical engineering lectures"],
    ["ce355", "CE 355 Principles of Transportation Engineering", "ce355principlesoftransport4", "Sight distance, horizontal curves, signal design, level of service"],
    ["satish", "Transportation Engg Talks (Satish, IIT Roorkee)", "SatishIITR", "Traffic and highway engineering, AASHTO pavement design, signals"],
    ["mastercivil", "Master Civil Engineering", "MasterCivilEngineering", "Textbook problems: transportation, geotechnical, steel, concrete"],
    ["cahill", "Lorraine Cahill", "lorrainecahill4352", "Horizontal and vertical curves, traverse, bearings, leveling"],
    ["tamimi", "Rami Tamimi", "RamiTamimi", "Surveying practice: traverse closure, level loops, GNSS, total stations"],
    ["droll", "The Droll Teacher", "TheDrollTeacher", "Fundamentals of Surveying exam problems"],
    ["sturm", "Belinda Sturm", "belindasturm352", "Environmental engineering: BOD, mass balances, reactor models"],
    ["awc", "American Water College", "AmericanWaterCollege", "Water and wastewater operator math and treatment processes"],
    ["econguy", "Engineering Economics Guy", "EngineeringEconomicsGuy", "Time value of money, cash flow, rate of return, depreciation"],
    ["mattson", "Mark Mattson", "MarkMattsonPE", "FE Civil review, statics, strength of materials"],
    ["genieprep", "Genie Prep", "Genieprep", "FE Civil worked problems across all exam topics"],
    ["directhub", "DIRECTHUB FE Exam Prep", "directhubfeexam", "FE Civil and Environmental review problems"],
    ["cea", "Civil Engineering Academy", "CivilEngAcademy", "FE and PE Civil practice problems"]
  ]);
  grp("Math, physics, and general", [
    ["leonard", "Professor Leonard", "ProfessorLeonard", "Full-length calculus 1 to 3, differential equations, and statistics lectures"],
    ["3b1b", "3Blue1Brown", "3blue1brown", "Visual intuition for calculus, linear algebra, Fourier, differential equations"],
    ["oct", "The Organic Chemistry Tutor", "TheOrganicChemistryTutor", "Math, physics, chemistry, and basic circuits worked examples"],
    ["crow", "Steve Crow", "crowsmathclass", "Calculus lectures and worked examples"],
    ["khan", "Khan Academy", "khanacademy", "Math, physics, statistics, some circuits"],
    ["vanbiezen", "Michel van Biezen", "MichelvanBiezen", "Physics, math, mechanics, fluids, circuits in short worked examples"],
    ["e4f", "Engineer4Free", "Engineer4Free", "Statics, mechanics, structural analysis, circuits, engineering economics, CPM scheduling"],
    ["zakslab", "Zak's Lab", "ZaksLab", "Physics and math worked problems, including electricity and magnetism"],
    ["lessboring", "Less Boring Lectures", "LessBoringLectures", "Condensed statics, mechanics of materials, dynamics, fluids"],
    ["emmanuel", "Joshua Emmanuel", "joshemman", "CPM and PERT scheduling, time value of money, statistics"],
    ["mitocw", "MIT OpenCourseWare", "mitocw", "Full MIT courses: circuits, signals, electromagnetics, math, mechanics"]
  ]);
  CE.add({
    id: 'channels', cat: 'Reference', title: 'YouTube channels by subject',
    desc: 'Engineering teachers on YouTube that the lessons link to, with what each one covers.',
    keys: 'video youtube lecture tutorial channel',
    html: function () {
      return '<p>Each lesson links to a search of one or more of these channels. Handles were checked against the live channel pages in December 2026.</p>' +
        GROUPS.map(function (g) {
          return '<h2>' + g[0] + '</h2><div class="scroll"><table><tr><th>Channel</th><th>Covers</th></tr>' + g[1].map(function (k) {
            return '<tr><td><a href="https://www.youtube.com/@' + C[k].h + '" target="_blank" rel="noopener">' + C[k].n + '</a></td><td>' + C[k].f + '</td></tr>';
          }).join('') + '</table></div>';
        }).join('');
    }
  });
})();
