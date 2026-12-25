# Plan for: shore

Paths named .../scratchpad/rock/... mean the same file in your own worktree. The line numbers are from commit 577daf0 or a little older.


## What the model does today
Paths are in /tmp/claude-0/s/628813949715/scratchpad/rock (commit bf321bf). Counts come from running the plan code in node. No browser was opened.

Okunovka (Lake Ratnoye, level 43.49, box x -1048..-650, z -1542..-1187):
- No plant stands in the water or at the line, except two short reed runs on the beach (src/shoreAccess.js:88).
- `shoreFringe` (src/shoreAccess.js:103) sets 941 shrubs and 973 trees behind the line: 158, 176, 112, 92, 64, 46 shrubs in metres 0 to 6.
- The clear-water branch in src/landscape.js (about line 1040) draws no lilies. The pads are compiled in the same shader but only used in the last branch (`pondWater`).

Western lake (level 40.67, 4,743 m of shore in the walk):
- Bare. `lifeBox` (src/pondPlan.js:19) and `walked` (src/pondPlan.js:322) stop tufts, short grass and bank lip west of x -1100. Only painted pads.

Other wild ponds:
- `pondGreens` (src/pondPlan.js, about 312-400) gives 36,725 tufts, 3,657 shrubs, 1,980 trees and 26,476 grass tufts. Upright sedge (kind 0) and bulrush with brown heads (kind 1), willows, alders, birches. Bulrush is .14-.87 per metre of shore, on forest ponds too.
- Lilies are painted pads with leaves 20-33 cm wide (src/pondWater.js, q=p*2.7).

Own plans: footbridge marsh (src/marshPlants.js), railway lake and reed bed (src/railMarsh.js, src/railReedPlan.js, about 65,000 reeds), garden pond, real lily leaves on two ponds (src/waterLilies.js), bog lake with pale mat, rush fringe and saplings (src/volkovskoye.js, src/bogForest.js).

Brooks and ditches: `bankGrowth` (src/streams.js, about 380) gives 155,646 short grass tufts and 35,124 stones. Inside woods only, `damp` in src/woodPlants.js adds horsetail, fern and meadowsweet within 11 m of a brook.

Mapped wetlands (landCover kind 3, 27 polygons in the walk): meadow grass with dandelions, daisies, lupins, yarrow and tansy, since `grows[3]=.75` (src/fieldPlan.js).

Drawing: card plants (src/wildPlants.js, 28 kinds, fade at 27 m, 18 m on small screens, atlas 4x9 pictures) and geometry tufts (src/pondSedge.js, to 96 m, about 109 triangles near, 20 far). No dead wood lies in any lake.

## What is wrong with it
- {"what": "The water edge of Okunovka is empty. In reality soft plants grow out of the bank into the water.", "evidence": "158 of the 1,161 plant records in the map are from water edges (shore 68, fen or bog 56, in water 30, alder wood 4). Most of the photographed lake edges are on this lake. Marsh cinquefoil 10 or more records, bogbean 9, water arum 8. Pictures 303, 299, 301, 183, 147, 230-239 show closed belts 1-5 m wide. The model has 0 tufts per metre here.", "where": "Whole shore of Okunovka except the beach (x -866..-764, z below -1496) and the bare granite (x -846..-732, z -1304..-1254)."}
- {"what": "No water-lilies on Okunovka, and the painted leaves on the other lakes are about four times too wide for the common kind.", "evidence": "Least yellow water-lily (Nuphar pumila) 7 records, small white lily (Nymphaea candida) 5, large yellow lily only 1. Measured leaves: 5-9 cm for Nuphar pumila, 13-22 cm for the white one. Pictures 226, 231, 256, 269. The painted leaves are 20-33 cm.", "where": "src/landscape.js Okunovka branch (about 1040), src/pondWater.js padLayer(p*2.7)."}
- {"what": "The fine thread sedge that makes the visible fringe of these lakes is missing. The model has only upright, broader sedge.", "evidence": "Carex lasiocarpa 6 records. Pictures 217-229 and 356-359: leaves 1-2 mm wide, 70-100 cm, all leaning one way like combed hair, half of them bleached straw.", "where": "Okunovka, west and east shore; the western lake."}
- {"what": "No dead wood lies in or at the water.", "evidence": "Rotten stumps, white birch logs or sunken stems are in at least 16 pictures: 147, 151, 174, 198, 217-222, 225, 230, 256, 263, 267, 302, 308, 357.", "where": "All forest lakes, best documented on Okunovka."}
- {"what": "Mapped wetlands bloom like dry meadows, with daisies, lupins and dandelions.", "evidence": "src/fieldPlan.js treats kind 3 with .75 of full meadow. 56 fen or bog records show peat moss, sedge, cinquefoil, water arum, bogbean, leatherleaf (180-208, 281-286) and in the village meadowsweet, loosestrife, club-rush.", "where": "27 polygons of kind 3 in the walk, for example (-1197..-983, -1706..-1483) and (541..756, 929..1194)."}
- {"what": "The western lake has bare banks where the photographs show an open bog shore.", "evidence": "Pictures 194-208 of its east arm: dead sedge straw, peat moss, leatherleaf, bog bilberry, bog rosemary, small-reed, lobelia. The model has .04 sedge tufts per metre.", "where": "(-1200..-1193, -1529..-1505) and the rest of that lake in the walk."}
- {"what": "Bulrush with brown heads stands on forest ponds without any record there.", "evidence": "Typha is recorded twice in the map, both in the village: lake shore (1178,488), picture 563, and a ditch (766,739), picture 791. None at a forest lake.", "where": "pondGreens for ponds with their centre at z below -700 or x below -400."}
- {"what": "Village ditches and brooks in open ground carry only short grass and stones.", "evidence": "Yellow loosestrife 14, meadowsweet 8, melancholy thistle 10, water horsetail 9 records within 6 km. In the map at the places listed in step 7.", "where": "src/streams.js bankGrowth; the `damp` rule in src/woodPlants.js works only under trees."}

## Step 0: Belt of bogbean, marsh cinquefoil and water arum along Okunovka (priority 1)

**why**: Three of the most frequent plants of the water edge: cinquefoil 10+ records, bogbean 9, water arum 8, nearly all on this lake and photographed on 20 July 2025. Pictures 303 and 299 (carpet reaching out to open water), 301 and 281 (glossy arum in black water), 183 (closed cinquefoil), 147-153, 230-239, 277-310. The notes say in words that the lake edge has no reed belt, so this belt is what a walker sees first.

**where**: RULE. Walk the ring of Okunovka every .5 m. Skip the beach box (x -870..-760, z below -1490) and the granite (x -846..-732, z -1304..-1254), apart from place C. Skip within 2.5 m of a path or road. d = metres from the real water edge, plus towards the lake. The real edge lies about .5 m inside the map ring (shoreWander in src/shoreline.js). Belt where drift(x,z,38,901) > .45, about 55 % of the rest. Outer edge w = 2 + 3*drift(x,z,14,902) m. Bank type = ground 8 m inland minus water level: below 1 m (about 155 m of shore) all three plants; 1-2.2 m bogbean and cinquefoil; above 2.2 m (about 797 m) bogbean only, w*.6. Bogbean from d 0 to w. Arum in spots 3-5 m wide (drift(x,z,6,903) > .6) from d -.3 to 1.2. Cinquefoil from d -1.5 to .8.

FIXED PLACES, which replace the rule:
A) South-east bay, shore (-735,-1250),(-726,-1237),(-721,-1222),(-717,-1209),(-707,-1201),(-697,-1189),(-682,-1188),(-669,-1195): bogbean cover 80 %, w = 11 m between x -717 and -675, 4 m elsewhere; arum spots 4 m wide every 10 m; cinquefoil 1-3 m on the bank. The photographs fall 10-17 m inland in the model, on ground 3 m above the water. That is a position or height error, so always start at the model's water line.
B) Cove west of the granite, (-851,-1273) to (-836,-1278): w 4 m, bogbean 40 %, arum 25 %, cinquefoil 20 %, sedge 15 %.
D) West shore (-993..-986, -1412..-1395): cinquefoil 15 % in the sedge.
E) West shore (-955..-943, -1362..-1348): bogbean 75 %, w 4 m.
F) North-west bay (-1053..-1043, -1494..-1481): cinquefoil 75 %, w 2 m, with a strip of peat moss 2-4 m wide behind it (step 5) and single arums.

**looks**: BOGBEAN: 28 cm (22-35). 5 leaves per copy, each a 15-25 cm stalk with three smooth oval leaflets 6-11 x 3-5 cm, nearly level. #54754c, #739973, light #97be9c, shade #406545. From afar #3f643a. Cover 60-90 %, blue-black water in the gaps.
CINQUEFOIL: 35-50 cm. 4-5 leaves with 5-7 toothed leaflets 4-7 cm, spread like a hand. #4c7341, #6c9b6b, light #95c298, shade #4b6e4d. Wine-red stars 2-3 cm (#733639, #89324e, #9b405f) on every fourth copy, 2-3 stars each. Cover 60-80 %.
WATER ARUM: 20 cm (15-28). 5 glossy heart leaves 7-12 cm on 10-25 cm stalks, #476e24, #67943a, light #9ebe8d, one in fifteen yellow. One white bract 4-5 cm on a third of the copies in spring, one red berry head 2.5-3 cm (#bb4960) on one in ten in July. Cover 50-70 %.
Also single white umbels (cowbane and milk-parsley, 75-100 cm, #ddeae0), one per 12 m of belt: use the existing `cream` kind at size .85.

**seasons**: Late May (cards): bogbean .7 of full size, one white flower spike 10-15 cm on every fifth copy (region: 14 records in May, 59 in June). Arum at .7 with first bracts (14 in May, 78 in June; picture of 9 June). Cinquefoil 20 cm, blue-green #587c74, no flowers (9 June).
July: as above. Bogbean has no flowers (20 July).
Early October: estimate, there are few records after August. Bogbean .5 of the copies, olive-brown #7a7a45. Arum .4, yellow. Cinquefoil brown-red #7d5a3f.
Winter: nothing. Kinds not in `woodyKinds` already vanish.

**how**: 1. src/plantAtlas.js: atlasRows = 10 (line 42). New tiles at the end: bogbean 36, cinquefoil 37, calla 38, loosestrife 39. Add each `paint(tile.x, ...)` as the LAST paint calls, so rand() for the old pictures does not move. bogbean = one three-part leaf from above, stalk at the bottom centre. cinquefoil = one stem with 3 hand leaves and 2 stars. calla = one heart leaf, point up, sharp midrib. Tiles 36+ fall into the branch `if(id>${tile.fir}.5)` in src/wildPlants.js, which keeps photo colours. Add season tints for them there.
2. src/wildPlants.js: add 'bogbean','cinquefoil','calla','loosestrife' at the END of `kinds` (after 'orpine').
   bogbean: 5x { stem(foot, tip, .007), spray(tip, tip + .30 outward, width .30, tile.bogbean, arch .1, 2 parts) }, about 30 triangles.
   cinquefoil: 4 upright sprays .9 high, width .55, about 16 triangles.
   calla: 5x stem + 1 spray .45 long, .45 wide, tilted 35 degrees; plus one small spray with tile.calla+.25 (fraction trick) that the shader paints #f2f1e4 in spring and #bb4960 in July; about 24 triangles.
   Put the three into the exception list of `light` (as lichen and maylily), or low leaves turn black.
3. New module src/shorePlants.js. All randomness from hash(x,z,k) of src/fallenSticks.js and drift() of src/woodPlants.js with k from 900 on. No shared random sequence.
   export function shorePlan(lakes, streams, H, roads) -> { plants: Float32Array rows [kindIndex,x,y,z,size], tufts: Float32Array rows of 6, logs: Float32Array, cover: Float32Array }
   for each ring point p every .5 m with inner normal n:
     for (d = -1.5; d < w; d += .5) {
       q = p + n*(d + .5) + jitter .22
       if (!allowed(q)) continue
       kind = pick(d, bank, spots); if (hash(q.x,q.z,910) > cover(kind)) continue
       y = max(level - .03, streams.shoreHeight(q.x,q.z))
       push(kind, q.x, y, q.z, size(kind)*(.85 + .3*hash(q.x,q.z,911)))
     }
   Call it at the end of `waterside()` in src/waterside.js and return it as `shore`. It then runs in the worker and on the page alike. `buffersIn` needs typed arrays.
   export function shoreGrowth(rows) -> { grown(i,j) }, bucketed by the same 16 m squares as `ledges`.
4. src/world.js:666-670: (i,j) => [...onStones(i,j), ...lovers.grown(i,j), ...shoreGrowth.grown(i,j)]. Rows from this callback are placed without the clearing check, so do the checks in the plan.
5. Beyond 27 m the cards are gone. Tint the water where the belt is with the alpha channel from step 2: c = mix(c, vec3(.05,.127,.042)*(.7+.6*noise(p*2.)), .8*belt*smoothstep(14.,27.,range)*(1.-season.z)). On small screens use 9 to 18 m.

**cost**: Estimate, not measured in a browser. On an ordinary shore about 660 copies and 17,000 triangles within 27 m. In the south-east bay up to 3,000 copies and 80,000 triangles. Today there are 0 there. Atlas +11 %. Small screens fade at 18 m, about half. If the bay is too heavy, limit it to 6 copies per 4 m2 and size 1.15.

**risks**: tools/test_wood_plants.mjs demands that every key of `habits` and `floraRecords` grows in the woods. So keep these kinds out of both, and hold their records in shorePlants.js. It checks the triangle limit table `most` per kind: add the new kinds. Shape points must stay within 1.6 across and 1.35 high, and tile numbers below 4*atlasRows. src/flowerHeads.js reads shapes by kind name; new kinds are ignored there. Keep the beach, the two reed runs and the view from the lookout (-803.8,-1273.6) free; tools/test_lake_shore.mjs covers that. Check that plants never float: y is the larger of water level and bank.

### THE CHECK of step 0: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Belt of bogbean, marsh cinquefoil and water arum along Okunovka

**why**: The evidence holds. In the whole map there are 8 bogbean, 8 water arum and 10 marsh cinquefoil records. On this lake there are 7, 5 and 8. Pictures 303, 299, 301 and 153 show closed belts: 303 is a carpet to open water, 299 is bogbean with cinquefoil in front, 301 is glossy arum over black water. The model has nothing there. The hook at src/world.js:666-669 works on open ground too, because woodPlants calls ledges(i,j) for every 16 m square. The wander of about .5 m is right (shoreline.js). The colours are right (measured medians: 299 #436e54, 303 #54844b, 301 #678740). Leaf size, triangle counts, row format and bank types need fixing.

**corrected**: 1) COUNTS: bogbean 7 of 8 on this lake, arum 5 of 8, cinquefoil 8 of 10. Not 'nearly all' for arum.
2) LEAF SIZE: a card .30 long and .30 wide at size .28 is only 8 cm. That is one leaflet. A whole three-part leaf is 14-19 cm across. Use sprays .55 long and .60 wide at size .28. Keep the 5 leaves and turn them 2.4 rad apart. Cinquefoil (.9 high, .55 wide, size .42) and arum (.45 at size .20 = 9 cm) are right.
3) TRIANGLES: a stem has 3 sides = 6 triangles. A spray with 2 parts has 4, a flat one 2. So bogbean = 50 (not 30), arum = 42 (not 24), cinquefoil = 16 with 2 parts. To save, give bogbean only 2 stems: 32 triangles. The carpet hides the rest. Put these limits into the test table `most`.
4) COPIES: the rule gives about 6 copies per metre of belt, so 200-450 copies (10,000-20,000 triangles) within 27 m, not 660. South-east bay: 1,500-2,000 copies, 60,000-90,000 triangles. The lake mirror draws the scene again when it is refreshed, so count these twice there. Limit the bay to 3 copies per m2 at size .32.
5) SHORE TYPES in the model, measured 8 m inland on 1,024 m of ring (without beach and granite boxes): below 1 m 149 m, 1-2.2 m 80 m, above 2.2 m 795 m. So the steep rule covers 78 % of the shore and would leave it almost without cinquefoil and arum. The records do not support that: the model's ground is 2 to 6 m too high at many photo points. Take the type from the ground 2.5 m inland instead: below .7 m all three plants, else bogbean and cinquefoil. Use w*.6 only where the ground 2.5 m inland is above 1.2 m.
6) The share where drift(x,z,38,901) > .45 is 62 %, not 55 %. Use > .5.
7) ROWS: ledges returns [kind NAME, x, y, z, size], because put() calls kinds.indexOf(kind). Do not return an index. The rows pass no clearing check, so test roads.blocked(x,z,null,.5) in the plan.
8) FRACTIONS: id = floor(st.z+.5), so only +.25 (at most +.45) is safe. +.5 jumps to the next picture.
9) `light` is compared with == on surface.z. List tile.bogbean, tile.cinquefoil, tile.calla and tile.calla+.25 there one by one.
10) Place B lies partly inside the granite box. Fixed places must override the box.
11) SOUTH-EAST BAY: the mapped wetland polygon (-735..-674, -1243..-1174) starts behind this belt and holds records 280-298. Continue arum and bogbean at 30 % cover into the polygon wherever the ground is less than 1 m above the water.

## Step 1: Small lilies on Okunovka, and thin lobelia stems in the shallows (priority 1)

**why**: Least yellow water-lily 7 records, small white lily 5, water lobelia 3 on this lake and the western lake. Pictures 226 (small lilies, then thin stems further out), 231 (string of large pads with one white flower among small ones), 256 (raft of hundreds of small leaves over a sunken log), 269 (dense white-lily raft beside orange sand). Region: white lily June 21, July 49, August 20 records; lobelia July 51.

**where**: FIXED. C) East end of the granite: small-lily raft, cover 65 %, around (-760..-742,-1271) from the edge to 10 m out; white-lily raft 3x2 m at (-741,-1270). B) small lilies 40 % and a string of white pads at (-836,-1286), radius 4 m. D) small lilies 25 % from 1 to 6 m off (-993..-986,-1412..-1395). F) both kinds at (-1045,-1487), radius 5 m, 30 %. G) few, 8 %, at (-667,-1377), 1-5 m out.
RULE elsewhere on Okunovka: small lilies where drift(x,z,30,920) > .65 (about 35 % of the shore), d 1-10 m, cover .15-.45, thinning outward. White lilies only where drift(x,z,22,921) > .85, d 3-9 m, cover .3. None within 25 m of the beach or of the ice hole.
LOBELIA: 10 groups. About (-988,-1413) 35 stems, 5-8 m off the edge. (-950,-1355) 20 stems just outside the bogbean. Western lake east arm (-1199,-1522) 14 stems. The other 7 at ring points with drift(x,z,40,922) > .7 and gentle banks, 4-8 m out, water shallower than about .8 m by bed distance.

**looks**: Small lily: oval leaf 5-9 cm with a slit, #5b6c61, #7f9380, light #bdd1ac, one in eight brown-yellow. Yellow ball flower 1.5-2 cm, about 1 per m2 of raft. White lily: round leaf 13-22 cm, #5e795d, #83a286, light #c9d5ae, old ones orange-brown. White flower 6-8 cm, 1-5 per raft. Lobelia: dark thin stems 15-25 cm above the water, 12-40 in a loose group 10-30 cm apart, 3-6 tiny whitish bells (#dfe0ea) on each. Water around: dark blue-brown.

**seasons**: Late May: small lily leaves at .55 of the cover, no flowers. White lily .3. No lobelia. July: full, with flowers. Early October: cover .35, leaves yellow-brown #8a7a42, no flowers (estimate). Winter: nothing, ice.

**how**: src/lakeBed.js `bedTexture(lakes)`: 206x188 points at 2 m, today RedFormat. Make it RGBAFormat: r unchanged (distance to the bank), g = small-lily cover, b = white-lily cover, a = belt of step 1. Fill g, b, a from shorePlan().cover. `clearWater` reads only .r, so nothing else changes and there is no new texture.
src/landscape.js, Okunovka branch, after c=mix(blue,reflected,fresnel):
  vec4 bed = texture2D(<bed map>, <its uv>);
  if(season.z<.5 && bed.g+bed.b>.01){
    float open=season.x*.55+season.y*.35+(1.-season.x-season.y);
    small = padLayer(p*9., bed.g*open, blur)   // leaves 6-10 cm
    white = padLayer(p*4.4, bed.b*open, blur)  // leaves 12-20 cm
    mix tone, then flower: small #e8c81e, white #f4f3ee, both times (1.-season.x)*(1.-season.y)
  }
padLayer(p,crowd,blur) returns vec3 (tone, leaf, bloom) and is already compiled in this shader. When a leaf is smaller than a pixel, blend to a flat colour #6f846a times the cover. Other lakes: change only the inner scale from 2.7 to 4.4 for the pale second layer if there is one; leave the satellite-based beds and their outlines alone.
Lobelia: a kind 'lobelia' at the end of `kinds`, built only from stem(): 5 stems .2 high within .3 m, about 20 triangles, no picture. 3-8 copies per group. Colour #3d4436.

**cost**: Two pad layers per pixel only on this lake and only where cover > .01. No new texture, texture memory 39 kB to 155 kB. Lobelia about 50 copies in all, 1,000 triangles.

**risks**: The ground and water shader compile time: reuse padLayer, add no new noise function. Texture limit of 16 is not touched. The clear-water look of the beach must stay the same: g and b are 0 there. padLayer may use `p` in a way that lines up with the world grid; turn the second layer by 37 degrees. Check the reflection of the camera on mobile: `blur` must grow with distance or the small leaves flicker.

### THE CHECK of step 1: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Small lilies on Okunovka, and thin lobelia stems in the shallows

**why**: Counted again: Nuphar pumila 7, Nymphaea candida 5, Lobelia 3, Nuphar lutea 1. Picture 256 shows the raft of hundreds of small leaves over sunken logs. Picture 231 shows large pads with one flower among small ones. Picture 226 shows small lilies, then thin stems farther out, then open water. padLayer is compiled in the water shader and used only in the pondWater branch. The present first layer gives leaves of 20-33 cm (scale 2.7, radius .27-.44). Scale 9 gives 6-10 cm and 4.4 gives 12-20 cm. bedTexture is read only through .r, and no test checks its format.

**corrected**: 1) Shader colours are linear. #6f846a is vec3(.159,.231,.144). Do not write the hex value divided by 255. Add the same `glaze` as in pondWater. Small-lily leaf by day: mix(vec3(.105,.153,.12), vec3(.21,.29,.22), noise). White-lily leaf: vec3(.112,.19,.108) to vec3(.23,.36,.24).
2) blur must be worked out for each scaled coordinate: blur = max(.012, .5*max(length(dFdx(q)), length(dFdy(q)))). Fade to the flat colour with 1-smoothstep(.22,.6,blur), as pondWater does. At scale 9 the single small leaves are gone after about 8-12 m, so the flat colour matters.
3) The bed grid has points every 2 m. A 3x2 m raft is one or two points. Give the white raft at (-741,-1270) a radius of 2 m and cover .8. Do not expect a sharper outline.
4) RGBAFormat: fill r exactly as now and keep unpackAlignment. Texture memory 39 kB to 155 kB is right.
5) padLayer already gives flowers to 4.5 % of the leaves. That is about 1.5 per m2 for the small lily and .25 per m2 for the white one. Do not add more.
6) The share where drift(x,z,30,920) > .65 is 30 %, not 35 %. That is fine.
7) Start the lilies OUTSIDE the bogbean belt: multiply g by 1-a (a = belt).
8) LOBELIA: 5 stems are 30 triangles, not 20. Stem radius .003 at size 1. It is visible only to about 10 m. Three groups are documented: about (-989,-1413) 35 stems, (-949,-1355) about 15 stems, (-1199,-1522) 14 stems. The other 7 are an estimate: make it 3 more, not 7.
9) Leave the lilies on the other lakes as they are. The satellite views show only where lilies are, and no photograph gives their leaf size. If they are changed, change only the second and third layer, and call it an estimate.
10) October .35 and May .55 are estimates.

## Step 2: Combed thread sedge instead of bare banks and forest bulrush (priority 1)

**why**: Thread sedge 6 records. Closed stand at pictures 356-359 (80-90 %), fringe with cinquefoil and stumps at 217-229, thin stems among bogbean at 147-153. It is the only tall green edge of these lakes and is visible to 96 m. Common reed was seen at one place only (182). Bulrush is recorded only in the village (563, 791).

**where**: RULE. Okunovka without beach and granite: where drift(x,z,26,930) > .4 (about 60 % of the shore), d from -.8 to +.8 m, fringe 1-3 m wide, about 2.5 tufts per m2, about 3,100 tufts. Behind and thinly inside the bogbean (.4 tufts per m2). Western lake: same rule on shore with x > -1330 and z > -1700, about 1,800 tufts.
FIXED. G) East shore (-672..-662,-1383..-1371): closed, 3 m wide, 4 tufts per m2. D) (-993..-986,-1412..-1395): 75 %, 2 m wide. E) (-955..-943,-1362..-1348): .8 tufts per m2. H) see step 6. F) one open reed stand 3x8 m at (-1043,-1491), about 60 tufts of kind 2 at size 1.9, with old plumes.
BULRUSH: in pondGreens turn kind 1 into kind 0 for ponds whose centre has z < -700 or x < -400. Keep the bulrush in the village and at the long lake.

**looks**: 70-100 cm. Leaves 1-2 mm wide, all of one tuft and its neighbours leaning the same way, tips hanging, like combed hair. Green #30552a, #527a4c, #768f4b, lights #a8c07d. Half of the leaves bleached straw #c1af76. A few spikes 1.5-3 cm, red-brown #764446. Straw at the foot #6e6c51, #9c937a, #d1c4b0. Cover 60-90 % in the fringe. Reed stand 1.8-2 m, blades #6a7f56, old beige plumes #c2ad9d.

**seasons**: Late May: mostly straw, green .4 of the height (estimate from the straw still there in July). July: as above. Early October: straw-gold #b89c5c, a third green (estimate). Winter: straw .5 high, bent, with snow, same handling as kind 0.

**how**: src/pondSedge.js, new kind 5. In the vertex shader `hay=step(3.5,kind.x)` would catch kind 5, so write hay=step(3.5,kind.x)*step(kind.x,4.5) and add comb=step(4.5,kind.x). Then:
  width *= mix(1., mix(.28,.75,smoothstep(8.,40.,range)), comb);   // 6 mm drawn near, thicker far so it does not flicker
  float turn = .9*sin(root.x*.021+1.3)+.8*cos(root.z*.027);
  p.xz += comb*vec2(cos(turn),sin(turn))*t*t*.35*size;             // t = height along the blade
  p.y  -= comb*t*t*.10*size;
  colour = mix(green, straw, step(.5, bladeHash)) for comb; spikes on 1 blade in 9: #764446 between t .80 and .86.
Check every other use of kind.x >= 3.5 or > 2.5 in the file in the same way.
Tufts come from shorePlan().tufts (step 1). Join them at src/world.js:572 where greens.tufts go into pondSedge(). Do NOT push them into pondGreens. The reed stand: one entry {centre,radius,make,reed:true} in the `beds` list next to reedPlots().
Bulrush: in pondGreens only change the written kind value (kind = forest ? 0 : kind). Keep every random() call in place.
If 1-2 mm looks too thin, 6-8 mm drawn width is fine: a tuft stands for a bundle.

**cost**: Estimate. About 400 near tufts x 109 plus 900 far tufts x 20 triangles = 62,000 at a dense shore. An ordinary forest pond has about the same today. Small screens draw 11 blades instead of 17.

**risks**: tools/test_ponds.mjs keeps pondGreens tufts between 20,000 and 40,000 (now 36,725). It also wants pondGreens grass only at x > -1110. Its count of bulrush may be checked per pond, so run it first. tools/test_marsh_reeds.mjs filters by kind 2 and 3; the new reed stand must not enter reedPlots(). tools/check_audio.mjs and src/ambience.js use the beach reeds and marsh outlines only. The footbridge marsh and the railway mat also use this shader: kinds 0-4 must look the same as before.

### THE CHECK of step 2: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Combed thread sedge instead of bare banks and forest bulrush

**why**: Thread sedge is well shown at 356-359 (closed, 80-90 %, all leaning one way), 217-229 and 149. Pictures 227 and 357 show the thin leaning blades in the water, many of them straw. The notes on pondSedge.js are right: hay = step(3.5,kind.x) would catch a kind 5, a near tuft has 109 triangles and a far one 20. The bulrush part rests on the lack of records only. No visitor photographed any other forest pond inside the walk, so nothing speaks for or against bulrush there.

**corrected**: 1) Thread sedge has 5 records in the map, not 6: 149, 198, 227, 280, 359.
2) TUFT SIZE is missing in the plan. Height = size*(.8-1.2)*(.55-1), so use size .85-1.05 for 70-100 cm.
3) The names in the shader are `wide` (not width), root.w (not size) and look.y (not bladeHash). Exclude kind 5 from hay at the declaration: hay=step(3.5,kind.x)*step(kind.x,4.5). mat, plume and reeds need no change. Stalks stay hidden for kind 5, so paint the spikes on blades.
4) The share where drift(x,z,26,930) > .4 is 72 % of the shore, not 60 %. Use > .5 for about half. Keep 2-2.5 tufts per m2.
5) The western lake has 1,920 m of shore with x > -1330 and z > -1700. At 1,800 tufts that is one per metre, too thin for a fringe and spread over shore that nobody photographed. Put 3 per m2 on the photographed arm (x -1215..-1185, z -1535..-1495) and let the rule cover 40 % of the rest.
6) BULRUSH: pondGreens has 8,492 bulrush tufts of 36,725. About 1,890 stand on the forest ponds that the plan wants to change. Change only the kind value and call it an estimate. Leave the old quarry pond (centre 1030,-1304), the pond at (1161,-888) and the lake west of the freight yard (centre 256,-815) alone, for they are disturbed ground. The total number of tufts stays the same, so tools/test_ponds.mjs passes.
7) REED: one record (182), 1.8 m high. One stand of 3x8 m at (-1043,-1491) is right. That point lies 3 m inside the water in the model, so centre the stand there and use y = level-.3.
8) The cost of 62,000 triangles at a dense shore is right.

## Step 3: Birch logs, rotten stumps and alder bushes at the water line (priority 1)

**why**: Dead wood is in at least 16 pictures of this shore: 147, 151, 174, 198, 217-222, 225, 230, 256, 263, 267, 302, 308, 357. Black alder has 5 records, as a bush of 2-3 m or a small tree with several thin stems (pictures 250-269, 356-359, F). It also gives the shore something in winter.

**where**: RULE. Okunovka without beach and granite: one place per 18 m of ring. Take it if hash(x,z,940) < .8. Half are logs, half stumps, about 30 each. Western lake with x > -1330: about 15 logs and 10 stumps. Not within 4 m of a path end, 12 m of the lookout or 40 m of the beach.
FIXED. A) two birch logs in the bogbean at (-707,-1204) and (-690,-1192). C) one sunken log under the lily raft at (-752,-1272), top 5 cm under water. D) two stumps and one log at (-990,-1402). E) one dead thin stem at (-949,-1355). F) one log at (-1049,-1487). G) one sunken birch log at (-668,-1377).
ALDER BUSHES: C) (-767,-1275), (-750,-1266), (-749,-1265), 2-2.5 m high. F) (-1045,-1481), 3 m. G) three at (-664,-1381), (-663,-1376), (-665,-1371), 3-5 m.

**looks**: Log: birch, 2.5-6 m long, 12-24 cm thick, bark #c9c3b6 with dark patches, thin end out in the water, thick end on the bank. A third is grey without bark, #8d8a80. Lies at 5-15 degrees, half under water. Stump: 15-25 cm thick, 30-110 cm high, jagged top, #6b6459, moss-green foot #4e6629. One in three stands in the water up to 1 m out. Alder: 3-6 thin stems 4-10 cm, grey with lichen #858685, round leaves 5-9 cm, #3e6137, #5c885b, light #92bc8b.

**seasons**: The same all year. Winter: snow on top of logs and stumps as on other dead wood; alders bare. Alder leaves stay green in early October and only thin out (general knowledge, estimate).

**how**: Logs and stumps: rows [x,y,z,yaw,length,radius,kind] in shorePlan().logs. Draw them in one merged geometry, or in 64 m squares, with the same `rod(from,to,r,colour)` as in src/lakeWoods.js (0xc9c3b6 for birch). 7 sides, two parts per log with a slight bend, so 28 triangles. Stump: 7-sided rod with the top ring lifted by hash*.3 m, 21 triangles. y at the thick end = streams.shoreHeight + r*.6. y at the thin end = level - r*.4. Use the snow uniform that lakeWoods uses.
Alders: push to plants.shrubs AFTER every existing push, with the alder species the pond alders use, so no index or random sequence moves.
strewStones and the shoreFringe shrubs stay. Skip a log if a shoreFringe trunk is nearer than .5 m.

**cost**: About 45 logs and 40 stumps, about 2,100 triangles in all and 1-4 draw calls. 7 more shrubs.

**risks**: tools/test_lake_shore.mjs checks the open view of the lookout (-803.8,-1273.6) and the pines. tools/test_ponds.mjs wants shrubs and trees on dry ground: that test reads pondGreens, so add the alders elsewhere, but still place them at d < -.3. Logs are only for the eye; if walkers should not pass through, add the thick ends to the obstacles as lakeWoods does. People remember pike fishing from the sand and jumping off shoulders: keep that water free. The exact logs of the rule are an estimate.

### THE CHECK of step 3: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Birch logs, rotten stumps and alder bushes at the water line

**why**: The dead wood is real: notes on 147, 151, 174, 198, 217, 219-222, 225, 230, 256, 263, 267, 302, 308 and 357 name it, and I saw logs in 256 and 357. Nothing lies in the lake in the model (woodFloor keeps off lakes by lakeAt). But the alder bushes at C and G would never appear: forest() in src/landscape.js drops every shrub over 1.3 m and most trees where shoreOpening is true. I checked all six points: opening = true.

**corrected**: 1) NUMBERS: 1,024 m of shore / 18 m * .8 = 45 pieces, so about 23 logs and 22 stumps, not 30 of each. With the fixed places about 30 logs and 25 stumps. Western lake: only 4 logs and 4 stumps within 40 m of (-1198,-1512), where grey stumps are photographed. Drop the other 17, for there is no evidence.
2) ALDER AT C: do not use plants.shrubs. Push a row to plants.trees with a small negative lift, as shoreFringe does (-.06), which skips the shoreOpening test: [x, z, h, 2, -.06, undefined, undefined, hue, light, turn]. Kind 2 is alder. Give all three last numbers from hash(), then no random number is drawn and nothing moves. The points must be on land, because `drowned` drops trees in the water, and (-767,-1275) lies 3 m out in the lake in the model. Move each point to .5 m behind the ring. Height 2-2.5 m.
3) ALDER AT G: leave these three out. That gap in the trees belongs to the view from the lake road, which rests on street views.
4) F: (-1045,-1481) lies 1.3 m inside the water. Move it to the bank. No opening there, 3 m high is fine.
5) Records of black alder: 171, 252, 259, 298 and 356 = 5. Right. 298 is a 10 m tree beside the swamp, not a bush.
6) Birch logs in 256 and 357 lie wholly under water or with one end out, brown-yellow under the surface. Let a third of the logs lie 5-15 cm under the water, colour #8a7a4a. The clear-water shader is opaque, so a log under the surface would be hidden: keep at least the upper 3-4 cm above the water, or paint it into the bed.
7) Merged geometry of about 2,000 triangles is right. Split into 64 m squares, 4-8 draw calls. Add the thick ends to the obstacles.

## Step 4: Wetlands become peat mire in the forest and tall wet herbs in the village (priority 2)

**why**: 56 records are from fen or bog, but the model shows daisies and lupins there. Peat moss lawn with sedge and single arum: 180, 181, 281-286. Birch swamp with arum, cinquefoil, haircap, cotton grass, black pools and fallen birches at (-1266..-1309,-1875..-1911) and (-1390,-1970), pictures of 9 June and 29 June, 8 July. Village side: meadowsweet 8, loosestrife 14, wood club-rush at (605,914), water horsetail at (636,950) and (262: stems in lakeside grass).

**where**: All cells of landCover kind 3 except the railway reed bed (58..312, -722..-108), the bog (1384..1641, -772..-481) and the footbridge marsh.
FOREST MIRE where z < -700 or x < -300: for example (-1197..-983,-1706..-1483), (-735..-674,-1243..-1174), (-1448..-1138,-1989..-1730), (-1168..-1037,-1093..-927), (-548..-463,-1704..-1501), (-241..-39,-2021..-1571).
WET HERBS elsewhere: (541..756,929..1194), (587..965,1094..1458), (1677..1817,833..1009).
The split line is an estimate that fits all records.
In the mire: peat moss 75 % in the open (no tree within 4 m), 45 % under trees. Thread sedge .8 tufts per m2. Water arum in spots (drift(x,z,7,950) > .72). Cinquefoil where drift(x,z,11,951) > .6. Bogbean only in the lowest parts (ground lower than its mean at 12 m by .15 m). Haircap .5 per m2 and cotton-grass tussocks one per 14 m2.
In wet herbs: meadowsweet in groups of 3-5, one group per 12 m2; loosestrife one group per 25 m2; water horsetail groups of 10-30 stems one per 30 m2 in the lowest parts; club-rush clumps 1-2 m wide one per 40 m2.

**looks**: PEAT MOSS: soft hummocks 30-60 cm wide, 10-20 cm high. Green #536926, #7b8f4b, light #afbc8c; in the sun #a0b051; dry edge #93966e to #c7c3a6. COTTON GRASS: fountain 50-60 cm high, 70-100 cm wide, #8bac45, straw in the middle; white tufts 2-3 cm #eee8e1. MEADOWSWEET 80-110 cm, cream head 8-12 cm wide #e2e1c2. LOOSESTRIFE 60-90 cm, 2-5 stems, leaves 6-10 cm in twos and threes #718e44, #7d915a, flower pyramid 12-18 cm #ddc926, #f8ea2e. WATER HORSETAIL 60-110 cm, stems 4-7 mm with dark rings, #44633a, #628054. CLUB-RUSH 70-100 cm, blades 10-15 mm, #577138, #7aa73b, brown-green loose heads.

**seasons**: Late May: peat moss fresh, white cotton-grass tufts everywhere (June records, estimate for May), low leaves of the herbs at .4 height, no yellow or cream. July: all as above, only a few last wool tufts (8 July). Late August: loosestrife with last flowers, meadowsweet heads tan #b8a86a. Early October: brown stems, peat moss still green to straw (estimate). Winter: snow; only straw tufts look out.

**how**: 1. src/fieldPlan.js: grows[3] .75 -> .3 in wet herbs and .08 in mire. Skip `blooms` and the mugwort, clover, cream and yarrow herbs where the cell is kind 3. Everything there is placed by hash, so nothing else moves.
2. src/shorePlants.js: wetPlan(kindAt, trees, H, clear) adds rows to the same grown(i,j). Grid step .7 m for peat moss, 1 m for the rest, jittered with hash k 950-969.
3. Peat moss: the existing lichen cushion shape with tile.lichen + .25 (fraction trick) at size .5-.9 and flattened to .35. In the fragment branch mix(#7b8f4b, #afbc8c, noise) with #93966e at the dry edge. Keep it in the `light` exception list.
4. Thread sedge = tuft kind 5 at .6-.8. Cotton grass = tuft kind 3, exists. Club-rush = tuft kind 4 with size .85 and wider blades, exists. Horsetail and haircap and meadowsweet are kinds that exist: use horsetail at size 1.0 for the water one.
5. 'loosestrife' = new picture 39: 3 cards .8 high crossing, 6 triangles each, leafy stem with yellow pyramid. The shader turns the yellow to leaf green in spring and to brown #7a5b34 in autumn.
6. No change of the ground shader. If the bare soil shows, raise peat-moss cover to 90 %.

**cost**: Estimate. In the open mire about 1,700 cushions x 24 triangles within 27 m = 40,000 triangles, plus 20,000 for sedge. The meadow grass and flowers that go away save about the same. Small screens: step 1.0 m.

**risks**: The bog test and tools/test_marsh_reeds.mjs count only their own plans; leave those boxes out. tools/test_wood_plants.mjs: horsetail, haircap and meadowsweet counts are taken from woodPlants, not from the new rows. Butterflies and bees use flowers of `field` (src/flowerHeads.js); fewer daisies there is fine. Paths through the wetlands: use `clear` with 1 m. The wet-herb polygons touch gardens: skip cells within 6 m of a house.

### THE CHECK of step 4: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Wetlands become peat mire in the forest and tall wet herbs in the village

**why**: The fault is real. I ran fieldPlan on the kind 3 areas: about 4-5 grass tufts and 1-2.3 meadow flowers per m2, also in the birch swamp at (-1270,-1880) and on the bog. The mire half is supported by 280-298, 1046-1048, 1095, 1102 and by 1002-1009 and 1030-1032 just outside. The herb half is not. Only one wet-herb record lies at a village wetland (water horsetail 605 at (636,950)), and one club-rush (601) lies 60 m from it. The meadowsweet, loosestrife and thistle records are on road edges, waste ground and meadow. The cost for sedge is far too low.

**corrected**: 1) Order: do the blooms first. Skip `blooms`, and the mugwort, clover, cream herbs, in all kind 3 cells. That is one line and gives most of the gain. Do it on the bog and the railway bed too.
2) grows[3]: keep .35 in the mire and .6 in the village wetlands. With .08 nothing would stand beyond 27 m, where the cards end, and the brown needle floor would show up to the edge.
3) AREA: the forest mire polygons within the walk add up to about 21 ha, half of it in the south-west (-1658..-1091, 1681..2000). At .8 tufts per m2 that is some 170,000 tufts, against 36,725 for all ponds today, and up to 450,000 far triangles in view. Use .25 tufts per m2 and give them as `beds` with `make` (28 m plots, worked out on approach), not in shorePlan().tufts.
4) PEAT MOSS: the lichen shape has 42 triangles, not 24. 1,700 cushions are 71,000 triangles. Use a step of 1.0 m, size .8-1.1, flattened to .3: about 900 cushions, 38,000 triangles. tile.lichen+.25 must be added to the `light` list by its exact value.
5) MISSED IN THE CODE: woodPlants also plants cow-wheat, bracken, strawberry, small-reed and lily of the valley in these polygons, because trees stand there (about 1 within 8 m). Skip `choose`, juniper and fir where landKind is 3 and the cell is mire. Use a new optional argument with default false, so the tests hold.
6) Skip cells where streams.inPond is true. The polygon (-241..-39,-2021..-1571) is 40 % open water.
7) MIRE PLANTS: arum, cinquefoil, sedge, haircap in cushions 25 cm high, single cotton-grass tussocks (one record, 1048). No haircap kind exists in `kinds`: use the same cushion with colour #4f6b2a and red-brown tips in June. Bogbean in the mires has one record outside the walk: only within 20 m of Okunovka.
8) VILLAGE WETLANDS: call it an estimate. Mostly tall grass and sedge (tuft kinds 0 and 4 at .3 per m2), water horsetail in the lowest parts, one meadowsweet group per 40 m2, one loosestrife group per 80 m2, club-rush one clump per 100 m2. Fix only 605 (636,950) and 601 (605,914).
9) The split at z -700 or x -300 leaves (-234..309, 1355..2262) as herb land. No record there. Fine as an estimate.

## Step 5: Open bog shore on the east arm of the western lake (priority 2)

**why**: 15 pictures from one short stretch, 194-208 (20 July 2025), show a shore unlike any other: leatherleaf, bog bilberry, bog rosemary, peat moss and dead sedge straw. In the region within 6 km: bog bilberry 6, leatherleaf 2 and Labrador tea 1 record. The path (-1198,-1525) to (-1269,-1647) leads there. Today it is bare grass.

**where**: FIXED. H) (-1200..-1193,-1529..-1505), from the water line 8 m inland. Zones: 0-1 m a row of small-reed on sand; 1-4 m straw with leatherleaf, bog rosemary and thin sedge; 4-8 m closed leatherleaf, bog bilberry and grey stumps, one sallow bush 1.5 m at (-1194,-1512). Offshore 14 lobelia stems (step 2) and 6 large yellow-lily leaves at (-1200,-1529), radius 1.5 m. Labrador tea: 4 bushes at (-1191,-1559).
RULE. Same zones, 3-5 m wide, at half the density, on the western lake with x > -1330 where the ground 8 m inland is less than 1 m above the water and drift(x,z,30,970) > .5. On the mat of the bog lake (src/volkovskoye.js) leatherleaf one per 6 m2 and bog bilberry one per 15 m2, only on the inner side near the trees (estimate, no record there).

**looks**: LEATHERLEAF 30-50 cm: arching brown twigs, leathery leaves 2-3.5 cm standing in rows, #476b37, #6c843f, #94aa6a, golden-brown beneath, red-brown young tips. Cover from 20 % to closed. BOG BILBERRY clump 35-50 cm high, 50-100 cm wide, matt blue-green #4f7e54, #6b9171, light #89b58f, a few pink-red shoots #a27579. BOG ROSEMARY 15-25 cm, thin, #42673c with wine-red old shoots #5d292d. LABRADOR TEA 35-50 cm, #6d7c48, #889961, with rust-orange old leaves #b5652f below. SMALL-REED 80 cm, thin, straw-green #a8a878, 6-10 stems per m in one row. PEAT MOSS pale #93966e to #c7c3a6, 15-25 %. STRAW #c1af76 and #9c937a, 50-60 %. Large lily leaves 18-25 cm.

**seasons**: Late May: leatherleaf brown-green with small white bells (general knowledge, estimate), bog bilberry in young leaf. July: as above. Early October: bog bilberry wine-red #8a3b3a, leatherleaf bronze (estimate). Winter: leatherleaf and Labrador tea keep their leaves, brown, with snow; bog bilberry bare twigs.

**how**: src/wildPlants.js: kind 'leatherleaf' at the end of `kinds`: the heath shape with tile.lingon + .25, size .45, the sprays leaning 25 degrees; in the fragment branch multiply to #6c843f and mix #7a4a34 into the top tenth. Put it into `woodyKinds`, so it stays in winter and is seen to 43 m. Bog bilberry = the existing bilberry kind at size .42 (three per clump); if it looks too green, add tile.bilberry + .25 with colour #6b9171. Labrador tea = leatherleaf shape with +.5 variant: lower half #b5652f. Bog rosemary = leatherleaf at size .2.
Straw and thin sedge = tuft kind 5 with size .7, and a second one with .45 and all blades straw (own value > .5). Small-reed row = tuft kind 4 at .8, one every .35 m along the line.
Rows go into shorePlan() as zone 'bog'. Stumps as in step 4, 5 pieces, 20-40 cm high, grey #8d8a80. Large lily leaves: 6 flat discs in the peat of that lake are not worth a new system; paint them through the lily bed list `growth` of src/pondPlan.js with a radius of 1.5 m.

**cost**: Fixed place about 420 copies and 170 tufts, 26,000 triangles. By the rule about a third of that near a walker. No new picture.

**risks**: tools/test_ponds.mjs checks 37 wild ponds and the bed list `growth`: a new bed there may change its count, so read the test first and put the six leaves elsewhere if needed. pondGreens itself must not get rows here (its grass limit x > -1110). The path must stay free, 1 m each side. Do not cover the pale low mat of Volkovskoye that comes from the satellite view: at most 10 % of it.

### THE CHECK of step 5: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Open bog shore on the east arm of the western lake

**why**: Pictures 194-208 support the fixed place. I saw 201 (loose leatherleaf and blue-green bilberry leaves in straw and pale moss), 205 (bog rosemary over yellow moss) and 198 (sedge, grey stump, clear shallow water). The model's shore passes within 1 m of the photo points. But several parts do not work or rest on records from another habitat.

**corrected**: 1) Keep the fixed place H (-1200..-1193,-1529..-1505), 8 m deep. Sources: leatherleaf 199 and 201, bog rosemary 197 and 205, bog bilberry 203, small-reed 195, sedge 198, sallow 194.
2) LABRADOR TEA: its only record (212) and bog bilberry 211 and 213 stand at (-1191,-1557..-1562) on open pine ground on rock, 30 m from the water and 6-7 m above it. Plant 3-4 bushes there as pine-rock plants. Do not put them on the bog shore.
3) There is no `bilberry` kind in wildPlants.js and no tile.bilberry. bilberry() in plantAtlas.js only paints for the branch atlas. Bog bilberry = the new leatherleaf kind with its own fraction: tile.lingon+.25 for leatherleaf, tile.lingon+.4 for bog bilberry (#6b9171, clump 35-50 cm). Since the fraction is part of the shape, that needs two kinds. Or tell them apart by size, as heather does with heatherHeight.
4) A fraction of +.5 reads the next picture (lichen). Paint Labrador tea as leatherleaf with a rust tint on the lower third, or leave it out.
5) tile.lingon is multiplied by vec3(.78,.7,.6) in the shader. Skip that line for the new fractions.
6) woodyKinds makes a plant stay in winter, but this branch has no snow. Add a small mix to vec3(.67,.73,.79) at the tips.
7) LARGE LILY LEAVES through `growth`: cannot work. The picture pondLife covers only x > -1100 (lifeBox) and has points every 10 m. Leave these six leaves out.
8) RULE for the rest of the lake: only within 60 m of H, at half density. Beyond that nothing is known.
9) VOLKOVSKOYE: drop the dwarf shrubs. The plan itself says there is no record, and the mat rests on the satellite view.
10) Cost of about 26,000 triangles is right.

## Step 6: Flowers and tall leaves along village ditches and brooks (priority 3)

**why**: Within 6 km: yellow loosestrife 14, melancholy thistle 10, water horsetail 9, meadowsweet 8, kingcup 5 records. In the wider region kingcup has 153 records in May, so it is the best supported spring flower at the water. Picture 563 shows the bulrush belt at the long lake.

**where**: RULE. Along streams.lines in open ground (no tree within 5 m, landCover not house, road or yard), d 0.4-4 m from the water edge. Meadowsweet: one group of 3-5 per 14 m of bank. Loosestrife: one group of 2-5 stems per 25 m. Melancholy thistle: leaf patch 1-3 m across per 45 m, half shade first. Water horsetail: group of 10-30 stems per 40 m, d 0-.6. Kingcup: one clump per 9 m, d -.2 to .6, in runs (drift(x,z,20,980) > .5).
FIXED. Meadowsweet (537,800), (860,723), (722,874), (882,1098), (758,943). Loosestrife (537,800), (740,920), (397,946), (562,182), (267,238). Thistle (870,481), (879,414), (653,1258), (-704,-1110), (1338,-190). Club-rush (605,914). Water horsetail (636,950). Bulrush: belt 1-2 m wide, 12 m long, 150-200 cm at (1178,488); clump of about 8 heads in the ditch (766,739). Lodged slender tufted sedge bed 100 cm, 4 x 6 m, at (1214,533). Ditch closed with duckweed at (735,909).

**looks**: Meadowsweet, loosestrife, club-rush, horsetail as in step 5. THISTLE: 10-20 soft leaves 25-35 x 8-10 cm near the ground, #6a926f, #8db498; few stems 90-120 cm with one head 3-4.5 cm, #ae84c2 to #c45fd0. KINGCUP: clump 20-30 cm, round leaves 5-9 cm #4f7a35, yellow flowers 3-4 cm #f2c914 (general knowledge, no picture in the area measured). BULRUSH: leaves 1.5-2 cm wide, #5e6923 to #718c65, heads 12-16 x 2.2 cm #4a2a1a. SLENDER TUFTED SEDGE: blades 5-9 mm lying over in waves, #63631e to #b2b155. DUCKWEED: closed light green #8fae4a (estimate).

**seasons**: Late May: kingcup in full flower, the others are leaves only (loosestrife 50 cm on 6 June). July: loosestrife, meadowsweet and thistle in flower. Kingcup leaves only. 27 August: last loosestrife. Early October: brown stems, thistle leaves yellowing (estimate). Winter: nothing but bulrush, which keeps its straw and heads.

**how**: src/shorePlants.js ditchPlan(streams.lines, treesNear, clear): step 1 m along each line, both banks, side point = line +- (width/2 + d); hash k 980-999; same grown(i,j). Use the kinds meadowsweet, horsetail, loosestrife (39). Thistle: the kind that already draws thistle or lily-of-the-valley leaves with a purple head from `cream`; if none fits, use the maylily leaf shape at size .4 and one `clover` head on a stem. Kingcup: calla shape at size .28 with tile.calla + .5; in the shader the small spray is yellow #f2c914 in spring and discarded in other seasons, the leaves are #4f7a35.
Bulrush and tufted sedge: tufts kind 1 and kind 0 in shorePlan().tufts, only if pondGreens has no tuft of kind 1 within 6 m. Duckweed: one tint in the water of that ditch if the ditch water already has a colour per line; otherwise leave it out.
If there is too little time, do the fixed places and the kingcup first.

**cost**: About 60-120 copies within 27 m, 1,500-3,000 triangles.

**risks**: src/streams.js bankGrowth uses its own sequence: do not touch it. Street photographs of banks decide over this rule: skip the boxes of the garden pond, the footbridge marsh and the creek wood (298..374, -128..-9). Keep culverts, bridges and yards free with `clear` of 1.5 m. tools/test_walk.mjs is not affected, the plants do not block.

### THE CHECK of step 6: DROP (where it differs from the plan, the check is right)
Check looked at: Flowers and tall leaves along village ditches and brooks

**why**: The records do not stand at ditches or brooks. I read the habitat of each. Meadowsweet: 402, 788, 797 and 1041 roadside, 412 waste ground. Loosestrife: 401 and 436 roadside, 408 meadow, 50 and 643 clearing. Thistle: 632 roadside, 774 clearing, 1017 and 1109 meadow, 329 wood. In the model no stream lies near any of these points (nearest 25 m, mostly over 75 m). So a rule along streams.lines has no evidence. Kingcup has 5 records within 6 km and one in the map, outside the walk and in leaf only, and its look was not measured. Four of the five meadowsweet places are in src/floraRecords.js already and are planted. The bulrush at (1178,488) is there too: pondGreens puts 42 bulrush tufts within 25 m of it.

**corrected**: Keep only these few fixed places, as plants of road edges and meadows, and hand them to the meadow area. Loosestrife (needs the new picture), groups of 3-8 stems 60-90 cm: (537,800), (740,920), (397,946), (562,182), (267,238). Meadowsweet: only (758,943) is missing. Add it to floraRecords.js with 70 cm. Melancholy thistle: (879,414), (870,481), (1338,-190), (653,1258), (-704,-1110), if a fitting kind is made there.
True wet places with a picture: about 8 bulrush heads in the wet ditch at (766,739), 175 cm (791); a sedge bed 4x6 m, 100 cm, lying in waves at (1214,533) (571). Put both into the tufts of the sedge step: kind 1 and kind 5 at size 1.1.
Duckweed at (735,909): the model has no water there, so leave it out. If the ditch is ever built, the note gives #34512d in shade and #bdc53d in sun.
Kingcup: leave out, or one line in the notes as an open question for spring.

## Must stay
- The beach of Okunovka (x -866..-764, z below -1496) with its two short reed runs, driftwood, alder clump and ice hole. They come from photographs. People also remember pike fishing from the sand and jumping off shoulders there, so no belts, lilies or logs in that water.
- The granite shore with its pines and the open view from the lookout (-803.8,-1273.6). Photographed and tested.
- The bushes and trees of `shoreFringe`. The new plants stand in front of them.
- The view along the lake road, which rests on street views.
- The footbridge marsh, the railway lake with its floating mat, its reed bed of about 65,000 reeds, and the garden pond. They rest on street or visitor photographs and the satellite view.
- The outlines of lily and sedge beds in `growth` (src/pondPlan.js), the green algae lake and the bare northern pond. They come from satellite views. Only the size of the leaves is wrong.
- Bulrush at the long lake and in the village. It is recorded there.
- The low pale mat of the bog lake.
- No purple loosestrife and no yellow iris belt. The first has 0 records within 6 km, the second 1.
- No reed belt on the forest lakes, apart from the one small stand in the north-west bay.
- Every random() sequence in pondGreens, bankGrowth and plantAtlas. New things use hash() with their own numbers and are added at the end.

## What the check found missing
1) Forest plants in the wetlands: woodPlants plants cow-wheat, bracken, strawberry and small-reed in all mapped wetlands with trees. See the correction in the wetland step. Without it the mire would still look like a dry wood.

2) The model's ground is too high behind Okunovka's shore. At the photo points of swamp plants it stands 2.2-4.3 m above the lake in the south-east (281, 284, 299-303), 2.0-3.5 m on the east shore (356-359) and 3.0-3.9 m at 227 and 228 on the west shore. These plants stand at water level. The notes on 299-303 tell of a closed swamp carpet 20 to 30 m wide between the path and the open lake. In the model that strip is a dry slope. Lowering the ground there would show more than any plant, but it changes the terrain and the path. It needs its own step: polygon (-735..-674,-1243..-1174) to .1-.3 m above 43.49, blended over 6 m, with the path left as it is. Until then, say in the checklist that the belt is narrower than the real swamp.

3) Other well photographed plants of this shore: cowbane and milk-parsley (6 records on the lake), water horsetail in loose groups at (-745,-1262), 110 cm, 10-15 stems, and at (-683,-1183), 80 cm. The horsetail kind exists: add both as fixed places. Single yellow loosestrife stems at the lake: (-1003,-1393), (-1043,-1494), (-749,-1265). These three are the only loosestrife records at water, so the new picture belongs here first.

4) Floating pondweed (254, 257) forms the outer edge of the lily raft at C, and ribbons of floating bur-reed lie at (-747,-1270) and (-744,-1270). Too small to matter now.

5) Long lake, west side near (975,1460): frogbit, water soldier, hornwort and arrowhead (626-630) were photographed there. Today the model has only painted pads and sedge. Floating frogbit leaves are 3-5 cm. Low priority.

6) The mirror: Okunovka's reflection renders the scene again when it is refreshed, so every new plant beside the lake costs twice at that moment. Check it on a phone in the south-east bay.

7) Order of work: belt, lilies, thread sedge, wetland flowers off, fixed bog shore, logs. The belt, the lilies and the first half of the wetland step give most of what a walker sees.

## Sources
SOURCE NOTE for the README and the checklist:
"Plants of the water edges follow 158 photographed records from shores, bogs, wet woods and open water, out of 1,161 iNaturalist open-data plant records inside the map. Most are from 20 July 2025. Others are from June 2013, August 2023, and July and August 2024. Sizes and colours were measured in these pictures. Flowering months come from records in the wider region. The recorded positions are good to 4-46 m." Add the licence line that the project already uses for the other plant records. Do not name observers.

Remembered, documented or measured:
- Which plants grow at Okunovka, at the east arm of the western lake, in the birch swamp near (-1290,-1890) and at the listed village places.
- Their July size, colour and way of standing.
- Dead wood along the shore of Okunovka, and that this shore has no reed belt.

ESTIMATES, to be named as such:
- Everything between the fixed places: which part of the shore has a belt, its width, the cover, the split into low and steep banks.
- The place of the south-east belt. The photographs fall 10-17 m inland in the model, so the belt starts at the model's own water line.
- The look in late May, early October and winter. Few pictures exist outside June to August. Leatherleaf flowers, kingcup looks and autumn colours are general knowledge.
- Position, length and number of the logs and stumps that the rule sets.
- Where forest mire ends and wet herb meadow begins (z -700, x -300).
- Dwarf shrubs on the mat of the bog lake.
- Water depth, which decides where lilies and lobelia end.
- The copy and triangle numbers for the new plants. They were calculated from areas and shapes and not measured in a browser.

Not checked: the plan was not built or rendered. The counts for today come from running the plan code in node.
