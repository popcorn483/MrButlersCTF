/* ERGS new build + Portora House + Steele Hall, laid out by hand from the Isherwood + Ellis plans
   (Level 00 / Level 01 general arrangements, PH_GA and SH_GA sheets, adjacency sketch and renders).
   World units: 1 m = 1.6 units, storey 5.4, north = -z. Each part is built in its own frame [cx, cz, ang];
   rects are [x0, z0, x1, z1, kind, name, type] in that frame.
   kinds: room, corr (corridor / open circulation), stair (switchback; name = side the flights start from),
          void (stairwell above a stair), wc, open (no walls: porticoes, atria). */
(function (BC) {
  'use strict';
  var FH = 5.4;
  // ---- Portora House: rooms drawn straight from PH_GA_Level_00 / _01 (plan px -> world) ----
  function PX(px) { return -36.5 + (px - 245) * 0.02907; }   // true width 58 m (architects' Level -01/00 plans)
  function PZ(py) { return -5.6 - (1000 - py) * 0.0335; }
  function ph(x0, y0, x1, y1, kind, name, type) { return [PX(x0), PZ(y0), PX(x1), PZ(y1), kind, name, type]; }
  var PH0 = [
    ph(245, 130, 560, 730, 'room', 'rm_sixth', 'library'),            // Sixth Form
    ph(245, 730, 560, 820, 'corr'), ph(245, 820, 560, 1000, 'stair', 'N'),   // Stairs (south-west)
    ph(560, 130, 920, 440, 'room', 'rm_study', 'library'),            // Sixth Form Study
    ph(560, 440, 945, 545, 'corr'),
    ph(560, 545, 840, 870, 'room', 'rm_common', 'foyer'),             // Sixth Form Common Room
    ph(590, 870, 840, 1000, 'open'),                                  // west portico
    ph(945, 130, 1040, 420, 'stair', 'S'), ph(1040, 130, 1140, 420, 'room', 'lift', 'office'), ph(945, 420, 1140, 520, 'corr'),   // Staircore + lift
    ph(1145, 225, 1290, 335, 'wc'), ph(1145, 335, 1290, 445, 'wc'), ph(1290, 225, 1380, 445, 'corr'), ph(1145, 445, 1380, 520, 'corr'),   // Male / Female WC
    ph(840, 505, 1720, 560, 'corr'),                                  // spine corridor
    ph(850, 560, 1105, 1000, 'room', 'rm_careers', 'class'),           // Careers Suite
    ph(1110, 560, 1275, 680, 'room', 'rm_secretary', 'office'), ph(1110, 680, 1275, 760, 'corr'),
    ph(1110, 760, 1340, 1000, 'room', 'rm_principal', 'office'),       // Principal's Office
    ph(1275, 560, 1430, 760, 'corr'),
    ph(1430, 560, 1690, 725, 'room', 'rm_staff', 'office'),           // Kitchenette / Tea Point
    ph(1345, 760, 1690, 1000, 'room', 'rm_seale', 'office'),           // Seale Room
    ph(1690, 410, 1960, 462, 'corr'), ph(1690, 462, 1725, 870, 'corr'),
    ph(1725, 462, 1800, 610, 'stair', 'S'),
    ph(1800, 462, 1960, 610, 'room', 'rm_vp1', 'office'), ph(1725, 610, 1960, 700, 'corr'),
    ph(1725, 700, 1960, 870, 'room', 'rm_bursar', 'office'),
    ph(1700, 870, 1945, 1000, 'open'),                                // east portico
    ph(1960, 410, 2240, 560, 'room', 'rm_vp3', 'office'), ph(1960, 560, 2045, 720, 'corr'),
    ph(2045, 560, 2240, 720, 'room', 'rm_vp2', 'office'),
    ph(1960, 720, 2240, 1000, 'room', 'rm_board', 'office')            // Boardroom
  ];
  var PH1 = [
    ph(245, 130, 560, 730, 'room', 'rm_library', 'library'),          // Library
    ph(245, 730, 560, 820, 'corr'), ph(245, 820, 560, 1000, 'void'),
    ph(560, 130, 920, 440, 'room', 'rm_avict', 'ict'),                // AV / ICT Room, Group Activities
    ph(560, 440, 945, 545, 'corr'),
    ph(560, 545, 840, 870, 'room', 'rm_library2', 'library'),         // Library (second room)
    ph(945, 130, 1040, 420, 'void'), ph(1040, 130, 1140, 420, 'room', 'lift1', 'office'), ph(945, 420, 1140, 520, 'corr'),
    ph(840, 505, 1720, 560, 'corr'),
    ph(850, 560, 1105, 1000, 'room', 'rm_ph1', 'class'),
    ph(1110, 560, 1340, 1000, 'room', 'rm_ph2', 'class'),
    ph(1275, 560, 1430, 760, 'corr'),
    ph(1430, 560, 1690, 760, 'room', 'rm_ph3', 'office'),
    ph(1340, 760, 1690, 1000, 'room', 'rm_ph4', 'class'),
    ph(1690, 410, 1960, 462, 'corr'), ph(1690, 462, 1725, 870, 'corr'),
    ph(1725, 462, 1800, 610, 'void'),
    ph(1800, 462, 1960, 610, 'room', 'rm_ph5', 'office'), ph(1725, 610, 1960, 700, 'corr'),
    ph(1725, 700, 1960, 870, 'room', 'rm_ph6', 'office'),   // first floor stops at the back of the portico (photo)
    ph(1960, 410, 2240, 560, 'room', 'rm_ph7', 'office'), ph(1960, 560, 2045, 720, 'corr'),
    ph(2045, 560, 2240, 720, 'room', 'rm_ph8', 'office'),
    ph(1960, 720, 2240, 1000, 'room', 'rm_ph9', 'class')
  ];
  var PHX = { pav: [[PX(245), PX(590)], [PX(1945), PX(2240)]], por: [[PX(590), PX(840)], [PX(1700), PX(1945)]], cen: [PX(840), PX(1700)], core: [PX(945), PX(1385)], FZ: -5.6, back: PZ(130), backE: PZ(410), backC: PZ(520) };

  // ---- north wing (STEAM / STEM): an L, angled 15.5 deg as on the plans; local x runs east along the wing ----
  var NW0 = [
    // long arm, north row
    [0, 0, 7, 10.5, 'stair', 'S'], [7, 0, 19, 10.5, 'room', 'rm_bio', 'lab'], [19, 0, 31, 10.5, 'room', 'rm_chem', 'lab'], [31, 0, 43, 10.5, 'room', 'rm_phys1', 'lab'],
    [43, 0, 52, 10.5, 'room', 'rm_prep', 'office'], [52, 0, 64, 10.5, 'room', 'rm_phys2', 'lab'], [64, 0, 76, 10.5, 'room', 'rm_lab2', 'lab'], [76, 0, 88, 10.5, 'room', 'rm_lab3', 'lab'],
    [88, 0, 104, 10.5, 'room', 'rm_ict1', 'ict'],
    [0, 10.5, 124, 14, 'corr'],
    // long arm, south row
    [22, 14, 30, 25, 'wc'], [30, 14, 42, 25, 'room', 'rm_lab4', 'lab'], [42, 14, 54, 25, 'room', 'rm_lab5', 'lab'], [54, 14, 66, 25, 'room', 'rm_lab6', 'lab'],
    [66, 14, 76, 25, 'room', 'rm_prep2', 'office'], [76, 14, 84, 25, 'room', 'rm_comp', 'ict'], [84, 14, 92, 52, 'corr'],   // link down past the curved stair to the east range [92, 14, 104, 25, 'room', 'rm_server', 'ict'],
    [92, 25, 104, 37, 'stair', 'W'],                                   // the primary circulation core by the courtyard
    // STEAM hub, ICT and Technology & Design
    [104, 0, 124, 25, 'open', 'rm_hub', 'foyer'], [124, 0, 150, 12, 'room', 'rm_stem', 'ict'], [124, 12, 150, 30, 'room', 'rm_td', 'workshop'],
    [104, 25, 120, 48, 'room', 'rm_dt', 'workshop'], [120, 25, 124, 48, 'corr'], [124, 30, 150, 48, 'room', 'rm_store', 'workshop'],
    // west end of the south row (the wing is a straight double-loaded bar on the plans)
    [0, 14, 11, 25, 'room', 'rm_lab7', 'lab'], [11, 14, 22, 25, 'room', 'rm_lab8', 'lab']
  ];
  var NW1 = [
    [0, 0, 7, 10.5, 'void'], [7, 0, 22, 10.5, 'room', 'rm_he1', 'lab'], [22, 0, 36, 10.5, 'room', 'rm_he2', 'lab'], [36, 0, 50, 10.5, 'room', 'rm_he3', 'lab'],
    [50, 0, 62, 10.5, 'room', 'rm_art', 'art'], [62, 0, 74, 10.5, 'room', 'rm_art2', 'art'], [74, 0, 88, 10.5, 'room', 'rm_art3', 'art'], [88, 0, 104, 10.5, 'room', 'rm_art4', 'art'],
    [104, 0, 120, 10.5, 'room', 'rm_bus1', 'class'], [120, 0, 135, 10.5, 'room', 'rm_bus2', 'class'], [135, 0, 150, 10.5, 'room', 'rm_bus3', 'class'],
    [0, 10.5, 150, 14, 'corr'],
    [22, 14, 36, 25, 'room', 'rm_he4', 'lab'], [36, 14, 50, 25, 'room', 'rm_he5', 'lab'], [50, 14, 62, 25, 'room', 'rm_art5', 'art'], [62, 14, 76, 25, 'room', 'rm_kiln', 'office'], [76, 14, 84, 25, 'wc'],
    [84, 14, 92, 52, 'corr'], [92, 14, 104, 25, 'room', 'rm_artstore', 'office'], [92, 25, 104, 37, 'void'],
    [104, 14, 120, 25, 'room', 'rm_learn', 'class'], [120, 14, 124, 48, 'corr'], [124, 14, 150, 25, 'room', 'rm_hum', 'class'],
    [104, 25, 120, 48, 'room', 'rm_cad', 'ict'], [124, 25, 150, 48, 'room', 'rm_six2', 'class'],
    [0, 14, 11, 25, 'room', 'rm_maths5', 'class'], [11, 14, 22, 25, 'room', 'rm_maths4', 'class']
  ];
  // ---- east range (English, Languages, ICT and classrooms on Level 00; Geography, History, Maths, ICT on Level 01) ----
  var ER0 = [
    [18, -153, 32, -139.3, 'wc'], [18, -139.3, 32, -128.5, 'room', 'rm_eng1', 'class'], [18, -128.5, 24, -119.8, 'room', 'rm_lang1', 'office'], [24, -128.5, 32, -119.8, 'room', 'rm_eng2', 'class'],
    [18, -119.8, 32, -113.2, 'room', 'rm_lang2', 'office'], [18, -113.2, 32, -106.6, 'room', 'rm_mfl', 'class'], [18, -106.6, 32, -94.6, 'room', 'rm_lang3', 'class'], [18, -94.6, 32, -79.6, 'room', 'rm_eng3', 'class'],
    [18, -79.6, 32, -75.1, 'corr'],                                                                  // side entrance from the courtyard
    [18, -75.1, 32, -61.8, 'room', 'rm_eng4', 'class'], [18, -61.8, 26, -51, 'room', 'rm_office3', 'office'], [26, -61.8, 32, -51, 'wc'], [18, -51, 32, -37, 'room', 'rm_ictb', 'ict'],
    [32, -153, 36.5, -37, 'corr'],
    [36.5, -153, 50, -136.4, 'room', 'rm_lang4', 'library'], [36.5, -136.4, 50, -131.4, 'room', 'rm_learn', 'office'], [36.5, -131.4, 50, -120.3, 'room', 'rm_class1', 'class'], [36.5, -120.3, 50, -105.7, 'room', 'rm_class2', 'class'],
    [36.5, -105.7, 50, -99.1, 'room', 'rm_store4', 'office'], [36.5, -99.1, 50, -85.9, 'room', 'rm_class3', 'class'], [36.5, -85.9, 46, -78.8, 'stair', 'W'], [36.5, -78.8, 46, -75.1, 'room', 'rm_plant', 'office'],
    [36.5, -75.1, 50, -62.3, 'room', 'rm_class4', 'class'], [36.5, -62.3, 50, -56, 'room', 'rm_hod', 'office'], [36.5, -56, 50, -46, 'room', 'rm_class5', 'class'], [36.5, -46, 50, -37, 'stair', 'W']
  ];
  var ER1 = [
    [18, -153, 32, -139.3, 'wc'], [18, -139.3, 32, -128.5, 'room', 'rm_geo1', 'class'], [18, -128.5, 24, -119.8, 'room', 'rm_store3', 'office'], [24, -128.5, 32, -119.8, 'room', 'rm_geo2', 'ict'],
    [18, -119.8, 32, -113.2, 'room', 'rm_store7', 'office'], [18, -113.2, 32, -106.6, 'room', 'rm_geo3', 'class'], [18, -106.6, 32, -94.6, 'room', 'rm_hist', 'class'], [18, -94.6, 32, -79.6, 'room', 'rm_pol', 'class'],
    [18, -79.6, 32, -75.1, 'room', 'rm_store5', 'office'], [18, -75.1, 32, -61.8, 'room', 'rm_exam', 'class'], [18, -61.8, 26, -51, 'room', 'rm_office5', 'office'], [26, -61.8, 32, -51, 'wc'], [18, -51, 32, -37, 'room', 'rm_maths3', 'class'],
    [32, -153, 36.5, -37, 'corr'],
    [36.5, -153, 50, -136.4, 'room', 'rm_ict2', 'ict'], [36.5, -136.4, 50, -131.4, 'room', 'rm_learn2', 'office'], [36.5, -131.4, 50, -120.3, 'room', 'rm_maths1', 'class'], [36.5, -120.3, 50, -105.7, 'room', 'rm_maths2', 'class'],
    [36.5, -105.7, 50, -99.1, 'room', 'rm_store6', 'office'], [36.5, -99.1, 50, -85.9, 'room', 'rm_rel', 'class'], [36.5, -85.9, 46, -78.8, 'void'], [36.5, -78.8, 46, -75.1, 'room', 'rm_plant2', 'office'],
    [36.5, -75.1, 50, -62.3, 'room', 'rm_mathsd', 'class'], [36.5, -62.3, 50, -56, 'room', 'rm_hod2', 'office'], [36.5, -56, 50, -46, 'room', 'rm_mathse', 'class'], [36.5, -46, 50, -37, 'void']
  ];
  // the access corridor from the south end of the east range into the back of Portora House (by the kitchenette) - "Access room / corridor in eastern wing"
  var LK0 = [[8, -37, 36.5, -33, 'corr'], [8, -33, 12, PZ(505), 'corr']];
  // ---- west block: sports hall, fitness, school meals, music, multi-purpose hall, WCs, reception and admin, main street ----
  var WB0 = [
    [-128, -180, -74, -148, 'room', 'rm_sports', 'sports'], [-74, -180, -61, -164, 'room', 'rm_fitness', 'sports'], [-74, -164, -61, -150, 'room', 'rm_pe', 'office'],
    [-61, -150, -53, -50, 'corr'],                                    // the main street
    [-128, -148, -110, -126, 'room', 'rm_kitchen', 'office'], [-110, -148, -61, -126, 'room', 'rm_dining', 'dining'],
    [-128, -126, -61, -122, 'corr'], [-100, -122, -96, -76, 'corr'],
    [-128, -122, -108, -96, 'room', 'rm_music', 'music'], [-128, -96, -108, -76, 'room', 'rm_music2', 'music'],
    [-108, -122, -100, -106, 'room', 'rm_prac1', 'office'], [-108, -106, -100, -91, 'room', 'rm_prac2', 'office'], [-108, -91, -100, -76, 'room', 'rm_recital', 'office'],
    [-96, -122, -80, -116, 'wc'], [-80, -122, -70, -116, 'wc'], [-70, -122, -61, -116, 'room', 'rm_chairs', 'office'],
    [-96, -116, -66, -78, 'room', 'rm_hall', 'assembly'], [-66, -116, -61, -78, 'room', 'rm_stage', 'office'],
    [-128, -76, -61, -72, 'corr'],
    [-128, -72, -100, -60, 'room', 'rm_staffroom', 'office'], [-100, -72, -88, -60, 'stair', 'E'],
    [-88, -72, -61, -50, 'open', 'rm_foyer', 'foyer'],               // reception (Administration), entered from the visitor courtyard
    [-53, -90, -40, -78, 'room', 'rm_admin', 'office'], [-53, -78, -40, -68, 'room', 'rm_office', 'office'], [-53, -68, -40, -60, 'room', 'rm_med', 'office'], [-53, -60, -40, -50, 'room', 'rm_reception', 'office']
  ];
  var WB1 = [   // over the reception: staff and admin rooms
    [-128, -76, -61, -72, 'corr'], [-128, -72, -100, -60, 'room', 'rm_staff2', 'office'], [-100, -72, -88, -60, 'void'],
    [-88, -72, -61, -60, 'corr'], [-88, -60, -74, -50, 'room', 'rm_pol2', 'office'], [-74, -60, -61, -50, 'room', 'rm_careers2', 'office']
  ];
  // ---- Steele Hall (drama classroom with fixed stage at the south end, gallery above; stair core to the north) ----
  // Steele Hall at its true footprint (Level 00 plan: 10.2 m x 26.8 m, east wall on the visitor court); its Level 00 is level with
  // Portora House (y 0), its Level -01 with the new build's ground floor (y -FH)
  var SH0 = [[-50, -33.2, -49.5, -31.5, 'corr'], [-60.2, -35.4, -50, -30, 'room', 'rm_dress1', 'changing'], [-60.2, -30, -50, -8.6, 'room', 'rm_drama', 'assembly']];
  var SH1 = [[-60.2, -35.4, -50, -30, 'room', 'rm_shstore', 'office'], [-60.2, -30, -50, -8.6, 'void']];
  var SHB = [[-60.2, -35.4, -50, -27, 'room', 'rm_media', 'ict'], [-60.2, -27, -55, -8.6, 'room', 'rm_studio', 'music'], [-55, -27, -50, -8.6, 'corr']];
  // PE changing rooms north of the sports hall (Proposed Level -01 sheet): four changing rooms, showers, PE office; stores and first aid by the hall
  var PE0 = [
    [-131, -197, -122, -188.5, 'room', 'rm_chgA', 'changing'], [-122, -197, -116, -188.5, 'wc'], [-116, -197, -107.5, -188.5, 'room', 'rm_chgB', 'changing'],
    [-107.5, -197, -96.5, -188.5, 'room', 'rm_peoffice', 'office'], [-96.5, -197, -88, -188.5, 'room', 'rm_chgC', 'changing'], [-88, -197, -81.5, -188.5, 'wc'], [-81.5, -197, -72, -188.5, 'room', 'rm_chgD', 'changing'],
    [-131, -188.5, -72, -185.5, 'corr'],
    [-131, -185.5, -124.5, -180, 'room', 'rm_firstaid', 'office'], [-124.5, -185.5, -120, -180, 'room', 'rm_pest1', 'none'], [-120, -185.5, -116, -180, 'corr'],
    [-116, -185.5, -106.5, -180, 'room', 'rm_pestore', 'office'], [-106.5, -185.5, -102, -180, 'corr'], [-102, -185.5, -93, -180, 'room', 'rm_pe2', 'office'],
    [-93, -185.5, -86, -180, 'room', 'rm_pest2', 'office'], [-86, -185.5, -80, -180, 'room', 'rm_pekit', 'office'], [-80, -185.5, -76, -180, 'corr'], [-76, -185.5, -72, -180, 'room', 'rm_pest3', 'office']
  ];
  // additional (derogation) changing rooms below the west end of the north wing, down the west stair
  var NWB = [[0, 0, 7, 10.5, 'stair', 'S'], [0, 10.5, 22, 14, 'corr'], [7, 0, 22, 10.5, 'room', 'rm_chg1', 'changing'],
             [0, 14, 9, 25, 'room', 'rm_chg2', 'changing'], [9, 14, 15, 25, 'wc'], [15, 14, 22, 25, 'room', 'rm_chg3', 'changing']];

  var PARTS = [
    { id: 'ph', frame: [0, 0, 0], style: 'ph', levels: [{ y: 0, h: FH, rects: PH0, doors: [[PX(715), PZ(870), 2.2], [PX(1820), PZ(870), 2.2], [PX(245), PZ(780), 2.2], [PX(560), PZ(775), 2.2], [17, PZ(130), 3]] }, { y: FH, h: FH, rects: PH1, doors: [[PX(560), PZ(775), 2.2]] }] },
    { id: 'sh', frame: [0, 0, 0], style: 'sh', levels: [{ y: -FH, h: FH, rects: SHB, doors: [[-50, -31, 2.4], [-60.2, -14, 2.4]] }, { y: 0, h: FH, rects: SH0, doors: [[-55, -8.6, 2.4], [-50, -20, 2.4], [-55, -30, 1.8]] }], tall: [[-60.2, -30, -50, -8.6, 10.8]] }
  ].concat((BC.PLAN ? BC.PLAN.parts : []).map(function (p) { return { id: p.id, frame: p.frame, style: 'new', tallY: -FH, tall: p.tall, levels: p.levels.map(function (L) { return { y: L.y, h: FH, rects: L.rects, doors: L.doors, walls: L.walls, gaps: L.gaps, xw: L.xw, xg: L.xg }; }) }; }));
  // Portora House from the architects' drawings (tools/gen_ph.py): three floors, its rooms named as before
  // Steele Hall's walls exactly as drawn (tools/exact_sh.py): attached to its two storeys
  if (BC.SH_X) BC.SH_X.levels.forEach(function (X) { PARTS[1].levels.forEach(function (L) { if (Math.abs(L.y - X.y) < 0.01) { L.xw = X.xw; L.xg = X.xg; } }); });
  PARTS[1].levels.forEach(function (L) { if (L.y < 0) L.doors = [[-50, -31, 2.4], [-60.3, -22.45, 2.2]]; });
  if (BC.PH_PLAN) PARTS[0].levels = BC.PH_PLAN.levels.map(function (L) { return { y: L.y, h: FH, rects: L.rects, doors: L.doors, walls: L.walls, gaps: L.gaps, xw: L.xw, xg: L.xg }; });
  // footprints in world space (for the terrain, the map and 'is this inside a building?')
  var WELL = [-67, -30, -60.4, -12];   // the sunken stair down to Steele Hall's basement entrance
  function foot(below) {
    var out = [];
    PARTS.forEach(function (p) {
      var cx = p.frame[0], cz = p.frame[1], a = p.frame[2], ca = Math.cos(a), sa = Math.sin(a);
      p.levels.forEach(function (L) { if (below ? L.y >= 0 : L.y !== 0) return; L.rects.forEach(function (r) {
        var lx = (r[0] + r[2]) / 2, lz = (r[1] + r[3]) / 2;
        out.push([cx + lx * ca + lz * sa, cz - lx * sa + lz * ca, Math.abs(r[2] - r[0]) / 2, Math.abs(r[3] - r[1]) / 2, a]);
      }); });
    });
    if (below) out.push([(WELL[0] + WELL[2]) / 2, (WELL[1] + WELL[3]) / 2, (WELL[2] - WELL[0]) / 2, (WELL[3] - WELL[1]) / 2, 0]);
    return out;
  }
  function inR(r, x, z, m) { var dx = x - r[0], dz = z - r[1], ca = Math.cos(r[4]), sa = Math.sin(r[4]); return Math.abs(dx * ca - dz * sa) < r[2] + m && Math.abs(dx * sa + dz * ca) < r[3] + m; }
  // the visitor court is level with the paving in front of Portora House (consultation video). The stair core at its head runs down
  // to Level 00, so only the core's own footprint is dug out of the hill
  var COURT = [-50, -35.1, -36.6, -5.5], CORE = [-49.5, -35.1, -42.9, -27.5];
  function pad(a) { return [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2, (a[2] - a[0]) / 2, (a[3] - a[1]) / 2, 0]; }
  // the main courtyard (plans + video): a lower plaza at Level 00 (-5.4) to the north, an upper courtyard at -2.7 nearer Portora
  // House, broad stepped seating between them; its ground is built (slabs, steps, walls), not hillside
  var YARD = { lower: [-24, -112, 8, -95], steps: [-33, -95, -15, -89], bank: [-15, -95, 8, -89], upA: [-37.5, -89, 8, -58], upB: [-30, -58, 8, -34.7] };
  var BASE = foot(true).concat([pad(CORE), pad([-24, -112, 8, -95]), pad(YARD.steps), pad(YARD.bank), pad(YARD.upA), pad(YARD.upB)]);
  BC.SCHOOL = { FH: FH, parts: PARTS, PH: PHX, foot: foot(false), base: BASE, well: WELL, court: COURT, core: CORE, yard: YARD,
    inBase: function (x, z, m) { m = m === undefined ? 0.05 : m; for (var i = 0; i < BASE.length; i++) if (inR(BASE[i], x, z, m)) return true; return false; } };
})(window.BC = window.BC || {});
