// Degree maps: the courses of a degree in order, each linked to the tools and lessons on this site.
// Course codes, titles, credits, prerequisites, and semester order come from the official sources linked on each page
// (BYU 2026-2027 catalog and department flowchart, retrieved 2026-12-06). The layout and tool links are this site's own.
(function () {
  'use strict';
  // ---- renderer ----
  // A course is [code, title, credits, prerequisites 'A,B', tools 'id id @Category_name', note].
  const ML = 'Practice on <a href="https://theonlyrealagentp.github.io/math-ladder/" target="_blank" rel="noopener">Math Ladder</a>';
  function toolsFor(spec) {
    const out = [];
    (spec || '').split(' ').filter(Boolean).forEach(function (k) {
      if (k.charAt(0) === '@') {
        const cat = k.slice(1).replace(/_/g, ' ');
        CE.tools.forEach(function (t) { if (t.cat === cat && out.indexOf(t) < 0) out.push(t); });
      } else {
        const t = CE.tools.find(function (x) { return x.id === k; });
        if (t && out.indexOf(t) < 0) out.push(t);
      }
    });
    return out;
  }
  function course(c) {
    const tl = toolsFor(c[4]);
    return '<div class="dc' + (c[0] ? '' : ' ge') + '" data-code="' + c[0] + '" data-pre="' + (c[3] || '') + '" tabindex="0">' +
      '<div class="dh"><b>' + c[0] + '</b><span>' + (c[2] === '' ? '' : c[2] + ' cr') + '</span></div>' +
      '<div class="dt">' + c[1] + '</div>' +
      (c[3] ? '<div class="dp">After ' + c[3].split(',').join(', ') + '</div>' : '') +
      (c[5] ? '<div class="dn">' + c[5] + '</div>' : '') +
      (tl.length ? '<details><summary>' + tl.length + ' tool' + (tl.length === 1 ? '' : 's') + ' on this site</summary>' +
        tl.map(function (t) { return '<a href="#/' + t.id + '">' + t.title + '</a>'; }).join('') + '</details>' : '') +
      '</div>';
  }
  function page(P) {
    CE.add({
      id: P.id, cat: 'Degree maps', title: P.title, desc: P.desc, keys: P.keys,
      html: function () {
        let h = '<p>' + P.intro + '</p>' +
          '<p class="dsrc"><b>Official sources:</b> ' + P.src.map(function (s) { return '<a href="' + s[1] + '" target="_blank" rel="noopener">' + s[0] + '</a>'; }).join(' · ') + '</p>' +
          '<p class="note">Hover over or tap a course to see what it needs (amber) and what it leads to (green). Open “tools on this site” for the calculators and lessons that go with it. ' +
          'Requirements change, so confirm your plan with the catalog and your advisor.</p>' +
          '<div class="dmap">' + P.cols.map(function (col) {
            return '<section class="dcol"><h3>' + col.t + (col.s ? ' <span>' + col.s + '</span>' : '') + '</h3>' + col.c.map(course).join('') + '</section>';
          }).join('') + '</div>';
        (P.groups || []).forEach(function (g) {
          h += '<h2>' + g.t + '</h2>' + (g.p ? '<p>' + g.p + '</p>' : '') + (g.c ? '<div class="dgrid">' + g.c.map(course).join('') + '</div>' : '');
        });
        return h + (P.tail || '');
      }
    });
  }
  // Highlight prerequisites and follow-on courses.
  function mark(el) {
    const all = Array.from(document.querySelectorAll('.dc'));
    all.forEach(function (x) { x.classList.remove('sel', 'pre', 'post'); });
    if (!el || !el.dataset.code) return;
    const code = el.dataset.code, pre = el.dataset.pre.split(',');
    all.forEach(function (x) {
      if (!x.dataset.code) return;
      if (x.dataset.code === code) x.classList.add('sel');
      else if (pre.indexOf(x.dataset.code) >= 0) x.classList.add('pre');
      else if (x.dataset.pre.split(',').indexOf(code) >= 0) x.classList.add('post');
    });
  }
  ['mouseover', 'focusin', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      const el = e.target.closest && e.target.closest('.dc');
      if (el) mark(el); else if (ev === 'click' && document.querySelector('.dc.sel')) mark(null);
    });
  });
  const R = ['', 'Religion course', 2, '', '', ''];
  const SEM = ['CE 291R', 'Civil Engineering Seminar', 0.5, '', '', 'Taken six times, semesters 3 to 8.'];

  page({
    id: 'deg-byu-ce',
    title: 'BYU Civil Engineering degree map',
    desc: 'The BYU BS in Civil Engineering (2026–2027) semester by semester, with the tools and lessons that go with each course.',
    keys: 'byu degree flowchart map courses semester plan prerequisites cce ce civil curriculum major',
    intro: 'This follows the eight-semester layout of the department flowchart for the <b>BS in Civil Engineering, 2026–2027 (121 credit hours)</b>. ' +
      'Courses are 3 credit hours unless marked. The course prefixes are CCE (shared with construction) and CE.',
    src: [
      ['Department flowchart (PDF)', 'https://cce.byu.edu/00000194-fbff-d2ea-a1b5-fbff10e90000/ce-2024-flow-chart-pdf'],
      ['CE program requirements and focus-area cards', 'https://cce.byu.edu/course-scheduling'],
      ['Catalog: Civil Engineering (BS)', 'https://catalog.byu.edu/programs/34591'],
      ['Major information', 'https://cce.byu.edu/civil-engineering-major-information']
    ],
    cols: [
      { t: 'Semester 1', s: '15 cr', c: [
        ['CCE 101', 'Introduction to Civil and Construction Engineering', 1, '', '', 'Optional.'],
        ['CCE 102', 'Sustainable Infrastructure', 3, '', '', ''],
        ['PHSCS 121', 'Introduction to Newtonian Mechanics', 3, '', 'gn-dyn sa-resultant convert', ''],
        ['MATH 112', 'Calculus 1', 4, '', 'gn-mathref', ML],
        ['', 'A HTG 100 American Heritage', 3, '', '', ''],
        ['', 'UNIV 101 BYU Foundations', 2, '', '', '']
      ] },
      { t: 'Semester 2', s: '15 cr', c: [
        ['CCE 112/113/114', 'Engineering Drafting, Construction Modeling, or Geomatics', '2–3', '', 'sv-cogo sv-angle sv-area', 'Choose one.'],
        ['CCE 122', 'Surveying', 1, '', '@Surveying', ''],
        ['CCE 103', 'Engineering Mechanics: Statics', 3, 'MATH 112', 'sa-resultant sa-truss beam sa-multibeam section sa-composite sa-cable sa-arch gn-triangle', ''],
        ['MATH 113', 'Calculus 2', 4, 'MATH 112', 'gn-mathref gn-integrate', ML],
        ['', 'WRTG 150 First-year writing', 3, '', '', ''],
        R
      ] },
      { t: 'Semester 3', s: '15.5 cr', c: [
        SEM,
        ['CE 271', 'Civil Engineering Communication', 3, 'CCE 102', '', 'Also needs first-year writing.'],
        ['CCE 203', 'Engineering Mechanics: Mechanics of Materials', 3, 'CCE 103,PHSCS 121', 'axial sa-thermal sa-torsion beam sa-multibeam sa-shear sa-combined mohr sa-transform sa-rosette sa-vessel euler section sa-composite sa-failure', ''],
        ['CHEM 105', 'General College Chemistry 1 with Lab', 4, '', 'en-gas en-chem en-thod', ''],
        ['MATH 213', 'Elementary Linear Algebra', 2, 'MATH 112', 'gn-linsys', ''],
        ['MATH 215', 'Computational Linear Algebra', 1, 'MATH 112', 'gn-linsys', ''],
        R
      ] },
      { t: 'Semester 4', s: '17.5 cr', c: [
        SEM,
        ['CCE 270', 'Computational Methods', 3, 'CCE 102,CCE 112/113/114', 'gn-linsys gn-poly gn-integrate interp gn-stats', ''],
        ['CE 232', 'Fluid Mechanics', 3, 'CCE 103,PHSCS 121', 'ref-water hydrostatic wr-manometer wr-buoyancy wr-energy wr-bend wr-drag darcy hazen wr-pipes manning pipe-manning weir pump ref-hydraulics', ''],
        ['STAT 121', 'Introduction to Statistical Data Analysis', 3, '', 'gn-stats gn-prob gn-ci', ''],
        ['MATH 314', 'Calculus of Several Variables', 3, 'MATH 113', 'gn-mathref', ML],
        ['', 'Social science, arts, or letters elective', 3, '', '', ''],
        R
      ] },
      { t: 'Semester 5', s: '14.5 cr', c: [
        SEM,
        ['CCE 304', 'Civil Engineering Materials: Metals, Woods, and Composites', 1.5, 'CCE 270,CCE 203,STAT 121', 'sa-failure axial sa-transform mohr ref-materials st-wshapes', 'Breadth. First half of the semester.'],
        ['CCE 306', 'Civil Engineering Materials: Concrete, Masonry, and Asphalt', 1.5, 'CCE 203,CCE 270,STAT 121', 'rc-props rc-mix cm-concrete rc-bars ref-materials', 'Breadth. Second half of the semester.'],
        ['CE 331', 'Hydrology', 3, 'CE 232,CCE 270', 'rational kirpich scs wr-idf wr-risk wr-floodfreq wr-uh wr-scsuh wr-muskingum wr-levelpool wr-horton wr-greenampt wr-detention wr-budget wr-gwdarcy wr-well wr-theis', 'Breadth.'],
        ['CE 351', 'Introduction to Environmental Engineering', 3, 'CHEM 105,CCE 270', '@Environmental', 'Breadth.'],
        ['MATH 334', 'Ordinary Differential Equations', 3, 'MATH 213,MATH 113', 'gn-dyn en-reactor', ''],
        ['', 'Civilization 1', 3, '', '', ''],
        R
      ] },
      { t: 'Semester 6', s: '14.5 cr', c: [
        SEM,
        ['CE 321', 'Structural Analysis', 3, 'CCE 203,CCE 270', 'sa-truss sa-influence sa-indet sa-fem beam sa-multibeam sa-cable sa-arch sa-asce7', 'Breadth.'],
        ['CE 341', 'Elementary Soil Mechanics', 3, 'CCE 203,CCE 270,CE 232', 'phase gt-uscs gt-aashto gt-grain gt-atterberg gt-compaction gt-stress gt-boussinesq gt-perm consol gt-tv gt-mohr bearing', 'Breadth.'],
        ['CE 361', 'Transportation Engineering', 3, 'CCE 270,STAT 121', '@Transportation', 'Breadth.'],
        ['', 'Life science elective', 3, '', '', 'One of BIO 100, CELL 120, MMBIO 121, PWS 150, or an honors option.'],
        ['', 'Civilization 2', 3, '', '', ''],
        R
      ] },
      { t: 'Semester 7', s: '14.5 cr', c: [
        SEM,
        ['', 'Design elective', 3, '', '', 'From the design electives below.'],
        ['', 'Design elective', 3, '', '', 'From a second design group.'],
        ['', 'Advanced science elective', 3, '', '', 'For example GEOL 330, PHSCS 123, PHSCS 220, or STAT 230.'],
        ['', 'Technical elective', 3, '', '', ''],
        R
      ] },
      { t: 'Semester 8', s: '14.5 cr', c: [
        SEM,
        ['CE 472', 'Civil Engineering Design (capstone)', 3, 'CE 421,CE 424,CE 433,CE 442,CE 461,CE 453', 'sa-asce7 cm-cpm cm-cash cm-bc', 'Final semester. Needs the breadth requirement and one design elective.'],
        ['', 'Technical elective', 3, '', '', ''],
        ['', 'Technical elective', 3, '', '', ''],
        ['', 'Technical elective', 3, '', '', ''],
        R
      ] }
    ],
    groups: [
      { t: 'CE breadth (at least 12 hours)',
        p: 'Choose from CCE 304 and 306, CE 321, CE 331, CE 341, CE 351, and CE 361, shown in semesters 5 and 6 above. Extra breadth courses count as technical electives.' },
      { t: 'Design electives (complete two groups)',
        p: 'The groups are structures (CE 421 or CE 424), water (CE 433), geotechnical (CE 442), transportation (CE 461), and environmental (CE 453).',
        c: [
          ['CE 421', 'Structural Steel Design', 3, 'CCE 304,CE 321', '@Steel_design', 'Winter.'],
          ['CE 424', 'Reinforced Concrete Design', 3, 'CCE 306,CCE 304,CE 321', '@Concrete_design rcbeam', 'Fall.'],
          ['CE 433', 'Hydraulic Engineering', 3, 'CE 232', 'manning wr-critical wr-gvf jump wr-weir2 wr-culvert wr-bestsection wr-shear wr-hardycross wr-pumpsys wr-npsh wr-affinity wr-specspeed wr-hammer', 'Winter.'],
          ['CE 442', 'Foundation Engineering', 3, 'CE 341', 'bearing gt-bearing gt-elastic consol gt-tv gt-pile gt-wall rankine gt-coulomb rc-footing', 'Fall.'],
          ['CE 461', 'Geometric Design of Highways', 3, 'CE 361', 'ssd hcurve minradius vcurve tr-vclength tr-hso tr-super tr-runoff tr-spiral sv-layout tr-los', 'Fall.'],
          ['CE 453', 'Water and Wastewater Treatment Design', 3, 'CE 351', 'en-settle en-as en-disinfect en-reactor en-chem en-pop bod', 'Winter.']
        ] },
      { t: 'Technical electives with matching tools (12 hours)',
        p: 'At least 9 hours come from the CE list in the catalog; one approved construction management course may count. These are the electives this site has tools for. The catalog has the full list.',
        c: [
          ['CE 505', 'Portland Cement Concrete Mixture Design and Analysis', 3, 'CCE 306', 'rc-mix rc-props cm-concrete', ''],
          ['CE 508', 'Structural Vibrations', 3, 'CE 321', 'gn-dyn', ''],
          ['CE 524', 'Prestressed Concrete Design', 3, 'CE 424', 'rc-deflection rc-shear rc-devlength', 'Prestress itself is not covered here.'],
          ['CE 531', 'Principles of Hydrologic Modeling', 3, 'CE 331', 'wr-uh wr-scsuh wr-muskingum wr-levelpool wr-detention scs', ''],
          ['CE 533', 'Advanced Hydraulic Routing', 3, 'CE 433', 'wr-muskingum wr-levelpool wr-gvf', ''],
          ['CE 535', 'Hydraulic Design of Channels and Control Structures', 3, 'CE 433', 'wr-bestsection wr-weir2 weir jump wr-culvert wr-shear wr-gvf', ''],
          ['CE 540', 'Geo-Environmental Engineering', 3, 'CE 341', 'en-landfill wr-gwdarcy gt-perm', ''],
          ['CE 542', 'Deep Foundations', 3, 'CE 442', 'gt-pile', ''],
          ['CE 544', 'Seepage and Slope Stability', 3, 'CE 341', 'gt-perm gt-slope', ''],
          ['CE 547', 'Groundwater Modeling', 3, '', 'wr-gwdarcy wr-well wr-theis', ''],
          ['CE 562', 'Traffic Engineering', 3, 'CE 361', 'tr-stream tr-phf tr-queue tr-change tr-webster tr-lanegroup tr-los', ''],
          ['CE 563', 'Pavement Design', 3, 'CE 361', 'tr-flex tr-esal', ''],
          ['CE 565', 'Urban Transportation Planning', 3, 'CE 361', 'tr-tripgen tr-gravity tr-logit', ''],
          ['', 'Construction management elective (one may count)', 3, '', '@Construction_and_economics sv-earthwork', '']
        ] },
      { t: 'Focus-area cards',
        p: 'The department publishes six planning cards. They are templates, not formal tracks. Each lists breadth, design, and elective choices:' +
          '<ul><li><b>Civil Breadth:</b> CE 321, 331, 361; design CE 424, 433, 461; electives CE 505, 351, 341.</li>' +
          '<li><b>Computational Engineering:</b> CE 321, 331, 341; design CE 421, 433; electives CE 521, 504, 534, 507.</li>' +
          '<li><b>Environmental Hydrology:</b> CE 351, 331, 341; design CE 453, 433; electives CE 414, 534, 514, 531.</li>' +
          '<li><b>Resilient Infrastructure:</b> CE 321, 361, 341; design CE 424, 421, 442; electives CE 526, 525, 461.</li>' +
          '<li><b>Resilient Structures:</b> CE 321, 331, 341; design CE 421, 424, 442; electives CE 521, 528, 542.</li>' +
          '<li><b>Transport Systems:</b> CE 321, 331, 361, 351; design CE 461, 453; electives CE 414, 514, 562, 565.</li></ul>' +
          'The cards are on the <a href="https://cce.byu.edu/course-scheduling" target="_blank" rel="noopener">CE program requirements page</a>.' },
      { t: 'What this site does not cover',
        p: 'There are no tools here for GIS and geospatial software (CCE 114, CE 414, 514, 534), finite element and nonlinear analysis (CE 504, 507), wood, masonry, bridge, and seismic design (CE 521, 525, 528, 529), or prestressing (CE 524). Writing, seminar, and general education courses have no calculators.' }
    ]
  });
})();
