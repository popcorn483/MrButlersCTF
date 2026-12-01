# Replica plan (from Mr Butler, 1 Dec 2026)

Order of work (publish after each stage; push without waiting for permission):

1. **Video match** — stepped run-through of the Feb 2023 public consultation walkthrough video
   (`ERGS_New_Build_Public_Consultation_Video_Feb_23.mp4`). Render the replica from the same viewpoints;
   there must be a direct match. Where it differs, the map is wrong: fix it.
   - Done: entrance approach (planter, 3 trees, fin block, porch, sign, glazed link), trees (leaf-card
     broadleaf trees, js/trees.js), ground flush at buildings, lawn in front of Steele Hall.
   - Entrance level: the video (glazed link over the porch, porch opening straight onto the quad) and the
     Stage 4 plans put the entrance at Level 00 (+72.15), reached by a gentle slope without steps.
2. **Audit every room** — reachable through a door, no gaps/exits, windows where they should be, floors and
   walls present, no floating buildings (ground under every building), no columns not on the plans, no
   inaccessible room. School on its hill.
3. **Rugby and rowing buildings**, **Portora gates** — from photos (internet), realistic.
4. **Furnishing** — classroom tables, teacher desk at the front of each classroom, monitors, whiteboards,
   displays/art, room names on doors, working doors (automatic sliding glass doors at the main entrance).
5. **Portora Castle ruins** (current state from photos) — the boss location; scaffolding parkour up to the
   boss arena.
6. **Extensive testing**, then bring back the robot NPCs and merge with the main game:
   open-world exploration with Hogwarts-Legacy-style tasks linked to the CCEA ICT / Digital Technology specs;
   difficulty select on load: KS3, Year 11, Year 12, AS Level (questions/tasks tailored to each spec);
   teacher NPCs talk about their subjects.
   - **Drone stays**: drone = tour-only mode (no NPCs, tasks or scaffolding), touring as a quadcopter.

Standing rules: teachers by title + surname only; hex only from Unit 4; fictional tech creators; pupils as
first name + initial; never type passwords; don't commit secrets; commits end with the attribution lines.

## Progress notes (for continuity)
- Landscape plan registered: world (x,z) -> plan px at 150 dpi: U = 4550 + 5.906 (z + 5.85), V = 1632.5 - 5.906 (x + 8.39)
  (plan up = world +x = north, plan right = world +z = east). tools/land_build.py -> replica/data/fine.js (0.5 m classes); world.js draws crisp surfaces.
- Room reachability: ALL 188 labelled rooms (L00/L01; 'LB1_' codes = Learning Block 1, not Level B1) and all 8 Level B1
  spaces reachable (test/racc2.py, test/racc_b1.py). Level B1 (+68.00, y -4.15) BUILT from the B1 sheet (exact_b1.py) - sports hall (floor at B1, double height), changing rooms north of it, rooms west of it,
  the north wing's B1 rooms, lower-courtyard stair. Sheets: /home/claude/b1/b1i-1.png (300 dpi, vector-stripped,
  same frame as L00i-1.png, offset 0,0). nb0 B1 extent approx x -86..-30, z -132..-55.
- Estate (replica/js/estate.js): sites from game/js/site.js BC.SITE.feat (satellite trace geo-referenced to Google markers;
  SAME frame as the replica - site_build.py reuses its water raster): castle 40.3,-599.2 (built at 26.5,-599 on the bank, water from
  x ~42), boat club sheds/clubhouse from feat.boathouses, gates -27.2,219 across feat gateDrive. Rugby: 3 slabs fitted to the landscape
  plan (grid a = -0.236), one levelled field at y -18; 3 pavilions from the plan's grey blocks. Pads: BC.ESTATE_PADS (applied after the
  drumlin hills); BC.ESTATE_GRASS polygons override the raster classes. Scaffolding to the boss arena: game mode only (later).
- GAME (v106): replica/js/learn.js (KS3 / y11 Unit 1 / y12 Unit 4 (hex here + AS only) / AS banks; staff->room/subject/topics)
  and replica/js/play.js (hooks in app.js: update/shadow/draw/alpha/fly/key/ready; colliders with .game only while BC.gameOn).
  Robot looks + names from game/js/story.js NPCS (title + surname). /game redirects here; old game at game/classic.html.
  Tests: test/gtest.py (?play=y11, steps js/key/down/up/gwait/shot) + test/gplay.js helpers (__t.near/ans/next).
- postfix.unblock(): wall stubs/seal pieces cleared from doorways (54 + 54 reopened).
- Video pose tool: test/rpose.py (one page, many poses; window.__fov). Frames: /home/claude/vid3/vNNN.jpg (1 fps).
