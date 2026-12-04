# Eisenhower Playing Fields / Castle Lane reference captures (4 Dec 2026)
Georeferencing (all north-up): pixel -> lat/lon = centre - (py-cy)*m/111132, centre_lon + (px-cx)*m/(111320 cos lat)
- bing20.jpg   Bing aerial lvl20, centre (784,405) = 54.35428,-7.65918, 0.1066 m/px  (pavilion)
- houses20.jpg Bing aerial lvl20, centre (784,405) = 54.35365,-7.65815, 0.1066 m/px  (Castle Lane houses)
- bing18.jpg   Bing lvl18, centre (784,405) = 54.35400,-7.65950, 0.4264 m/px
- bing18s.jpg  Bing lvl18, centre (784,405) = 54.35280,-7.65820, 0.4264 m/px
- bing18n.jpg  Bing lvl18, centre (784,405) = 54.35520,-7.65990, 0.4264 m/px
- sat70.jpg    Google satellite, centre (784,372) = 54.3543,-7.6592, 0.1067 m/px
- sv_*.jpg     Google Street View (Sept 2025) on Lough Shore Rd: lane mouth (stone wall, trees), field fence (green weld mesh)
lat/lon -> world: OSM metres from Portora Gates (54.34964,-7.65273), then plans/osm2world.json (see plans/osm_site.py W()).
Checked: rugby posts on the aerial match OpenStreetMap's pitches to ~1 m.

The aerial and Street View captures themselves are not kept in the repo (third-party imagery); the scripts expect them in
/home/claude/sat/eis. lane_trees.py writes replica/data/lane_trees.js; overlay2.py draws the estate's pitches, pads and trees
back onto the aerial to check the fit.
Measured from the aerial (Bing lvl 20, 0.107 m/px): the pavilion - a brown-roofed block 4.0 x 10.8 m along the lane, a white
flat-roofed L 6.5 x 10 m on its pitch side, a grey-blue cabin 5.3 x 4.0 m at its south end, a gravel lay-by north of it;
Castle Lane's houses - three two-storey pairs 20 x 8 m, ridges along the lane, 23 m apart, outhouses behind their south gables.
