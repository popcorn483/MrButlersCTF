# Grounds v2 (Dec 2026)
- `proto.py` -> masks of the landscape plan (landhi.png, 150 dpi): passable white (`fill.npy`), white (`white.npy`).
- `roads2.py` / `land_build2.py`: roads and car parks = the plan's white flooded from `seeds.json` across thin markings, held inside the
  works (coloured content of the drawing), off the buildings (game footprints, `foot.npy` from /tmp/footmask.py) and off blank paper;
  every other surface by the legend's colours. Writes replica/data/fine.js (0.5 m, x -176..168, z -464..248; 255 = beyond the works).
- `bays.py`: parking bays (white cells between lines in the road mask, 2-3 x 4-6 m), open-ended and angled bays from parallel markings,
  gaps in rows filled; road markings as segments. Written with the towpath into replica/data/grounds2.js.
- The plan frame and the OpenStreetMap frame now agree: plans/osm2world.json composed with a similarity fitted on the Castle Lane
  houses and the boat shed (osm_fix_T.json: rot 0.84 deg, shift (5.9, -16.4) m).
