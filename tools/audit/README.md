# Plan-vs-model audit (run after every change to the buildings)

1. Serve the repo (`python3 -m http.server 8765`) and sample the model: `python3 sampler.py /tmp/audit_model.json`
   (walkable surface at B1 / Level 00 / Level 01 on a 0.5 m grid, walls, and both sides of every door).
2. Compare with the plan sheets: `python3 audit.py` → `/tmp/audit/flags.json`
   - **A** space the plan draws open, joined to walkable space, where the model has no surface at that storey (a filled undercroft, a missing floor, ground at the wrong level) or a hole
   - **B** walkable model space where the plan draws solid wall
   - **C** a model wall standing in space the plan draws open
   - **D** a door with no walkable surface at its storey on one side (a door onto raised ground, a drop or nothing)
3. Review tiles: `python3 audit_tiles.py` → `/tmp/audit/revNN.jpg` (plan sheet, model walkable cells green, walls blue, flag red).
   Every A and D flag is checked against the sheets before publishing.
