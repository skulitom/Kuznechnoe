# Plan for: verge

Paths named .../scratchpad/rock/... mean the same file in your own worktree. The line numbers are from commit 577daf0 or a little older.


## What the model does today
All paths are under /tmp/claude-0/s/628813949715/scratchpad/rock.

1. Roadside grass. src/landscape.js:1679-1779 (verges) sows one grass billboard about every 0.9 m on each side, 0.54 to 3.24 m from the road edge. Heights are 9 to 57 cm on paved roads and 15 to 97 cm on dirt roads. All roads get the same rule. Lines 1696-1734 hold a long list of places to skip. A second low tuft goes inside the margin of narrow dirt roads (1737-1746).

2. Low plants. src/wildPlants.js:281 (plantPatches) turns up to 44 % of those tufts into cards: mostly red clover (size .37-.58), some grass, umbels, mugwort, a few pines and shrubs. The kind follows the tuft height and a wave, not the distance to the road. I ran it on the real map without the hand made clearings. Within 27 m of a walker there are only 21 to 71 of these cards, for example 65 on the highway at 382,674, 59 on the gravel road at 260,300 and 36 at 1085,190. That is less than one plant to a metre of road edge.

3. Plantain. src/weedPlan.js:62-110 sets greater plantain 0.13 to 0.52 m from an edge, one group in 6.2 m. Nettles (12-37), burdock and dandelion stands (src/foragePlan.js) are fixed lists.

4. Wild meadow. src/fieldPlan.js:128 grows grass and eight flowers only 20 to 40 m away from houses, and leaves out ground already planted. src/woodPlants.js sows forest plants from 0.35 m beside a path, but with no edge plants of their own.

5. Ground. The loose shoulder is painted by shoulderWear (src/roadSurface.js:218-244) in #776D60 to #9C9081. Footpaths use the shader in src/footpaths.js (dirt #68523F to #927A65, gravel #9D9386, packed #B29E87). The shoulder strip reaches only 0.42 m past the asphalt (gravelWidth, src/roadSurface.js:6).

6. Railway. src/railTrack.js draws rails and ballast, half width 2.23 m. Forest and meadow plants keep 2 m or more away (src/world.js:662). No plant belt follows the rails, apart from the reeds and hand made plots.

7. Hand made edges: src/foothillRoad.js (tall grass and umbels after the resident's photographs), src/okunovkaVerge.js (only the ground shape of the ditch), Pionerskaya, Yubileynaya, Molodyozhnaya, Gagarina, Ladozhskaya, Shkolnaya, Zaozyornaya, garden streets, station yard.

The picture /tmp/claude-0/s/628813949715/scratchpad/after-a/footpath-summer.jpg shows the result: a grit path through flat brown ground with single plants metres apart.

## What is wrong with it
- {"what": "The edge of a road or path is almost empty. In the photographs the richest low layer stands directly at the edge.", "evidence": "Readers: 'the richest knee-high layer stands directly at their edge like a wall instead of fading out'; plants 10 to 50 cm apart on grit; clover mat 1 m wide at i 60; closed patches at i 342 and 346 (20 July). The model has less than one low plant per metre of edge.", "where": "All 97 km of roads and paths inside the walkable square"}
- {"what": "There are no belts. The kind of plant follows the height of a random tuft, not the distance from the road.", "evidence": "Reader note: 'Road edges change within one metre: silverweed runners and knotgrass on the grit, then Odontites and Euphrasia, then clover and medick, then tall grass; docks stand on the very edge of the hard road.' Photographs i 394-398 (20 July): grit 60 to 90 % bare, mats at its edge, plants to 1 m behind.", "where": "src/landscape.js:1690-1735, src/wildPlants.js:300-333"}
- {"what": "The commonest edge plants are missing as kinds: white clover mats, silverweed, mouse-ear hawkweed rosettes, bird's-foot trefoil, eyebright, maiden pink, toadflax, northern dock, narrow-leaved hawkweed, soapwort.", "evidence": "Records within the walkable square: Pilosella 15, white clover 8, Hieracium umbellatum 8, Euphrasia 10, Lotus 7, Odontites 6, Rumex longifolius 6 (the most often photographed roadside plant), Saponaria 6, silverweed 5, maiden pink 5, toadflax 5.", "where": "kinds in src/wildPlants.js:26, flowers in src/fieldPlan.js:72"}
- {"what": "Forest tracks have no strip of their own.", "evidence": "Reader note: 'Forest tracks have their own strip, 1 to 2 m wide, of meadow plants: Trifolium medium, Knautia, harebell, Galium verum, Viscaria, St John's wort.' i 331, 342, 98 show zigzag clover with a sharp edge on the track.", "where": "src/woodPlants.js, src/world.js:662"}
- {"what": "The railway bank has no belt. Its verge should not be plain grass.", "evidence": "i 382-383 (20 July, 107 to 114, 461): bare ballast with 1 to 3 % seedlings, right beside it a belt of Hieracium umbellatum 85 cm high, 60 to 70 % cover, 20 to 40 stems per square metre. i 612-616 (27 August, 745 to 787, 1058 to 1167): ballast 80 to 95 % bare, then a strip 0.5 to 1 m wide with 50 to 80 % herbs, then dry grass.", "where": "data.rails; no code plants there"}
- {"what": "Shoulders and village footpaths are too yellow-brown.", "evidence": "Readers: 'crushed local granite, pink-grey in sun and purple-grey in shade, not brown'. Hex read from pictures: #9F958F, #9D8E8E, #AD9B92, #AE9A8F, #AEA09A. My own boxes on the contact sheets: #B3A7A5 (396), #A9A09F (404), #A4A4A3 (342), but #8B8772 on 10 August (687). The model has #9C9081 and #927A65.", "where": "src/roadSurface.js:233, src/footpaths.js soil"}

## Step 0: Plant belts along every road, track and path, with mats of white clover, silverweed, hawkweed rosettes and fine tufts (priority 1)

**why**: 270 photographs are from roadsides (182, of them 105 in July and 75 in August) and waste ground (87). Belts: i 394-398 (grit 60-90 % bare, mats at the edge, tall plants behind), i 399-406 (grit shoulder 2 to 3 m beside asphalt, 50-70 % bare, then closed weeds), i 684-689 (50-80 % bare), i 60-62 (grit 50, grass 35, clover 10). Mats: white clover i 60, 71, 346, 348, 672, 798; silverweed i 63, 789, 912, 975; Pilosella i 30, 450, 581, 586, 658 (80 % over several metres), 701, 706; fine fescue tufts i 61, 395. Within 6 km there are 18 Pilosella officinarum, 10 white clover and 7 silverweed records.

**where**: Find the edge with trodden.near(x, z) (src/roads.js:77,87). It gives the segments {x,z,dx,dz,d2,width,dirt,stairs}. The edge is the distance to the segment minus width/2. Skip s.stairs. Classes: asphalt = not dirt and width >= 3.4; gravel road = dirt and width >= 3.4; forest or field track = width 2.2 to 3.4; path = width under 2.2, paved or not. Belts in metres from the edge:
- asphalt: A 0.10-1.30, B 1.30-2.00, C 2.00-3.20
- gravel: A 0.15-0.75, B 0.75-1.35, C 1.35-2.60
- track: A 0.08-0.35, B 0.35-1.10, C 1.10-1.90
- path: A 0.08-0.25, B 0.25-0.70, no C
The order of the belts is from photographs. The exact widths for each class are an estimate.
'Wood' mix (step 3) applies on tracks and paths with 3 or more trees within 7 m. All else uses the 'sun' mix below.
Documented lawns and streets (the list in plantPatches, src/wildPlants.js:304: mownLawn, streetLawn, youthLawn, onLakePlots, onShkolnayaPlots, onAlmazPlots, onGardenStreets, onMiddlePlots, onLadozhskaya) are 2.2 of 97 km. There use only belts A and B, only trefoil and hairgrass, half the share, no flowers and no tall plants.

**looks**: SUN MIX, weights: A trefoil .30, hairgrass .24, silverweed .16, rosette .14. B grass .30, trefoil .26, clover .26, rosette .18. C grass .52, clover .18, cream .06 (tall ones in step 5).
- trefoil (new, white clover): flat mat, size .30-.55, so 30 to 60 cm wide and 8 to 12 cm high. Leaves #51664C, #6C8469, #86A18B, dusty. Round heads 1.5-2 cm #DBDED3 to #F1F2E9, old ones tan.
- silverweed (new): flat rosettes, size .22-.36. Feather leaves 10-18 cm, 15-19 toothed leaflets, #5D7552, #75906D, #8BAA89, red runners #9A4A3A, one yellow flower #FBF50C 2 cm on some.
- rosette (new, mouse-ear hawkweed): flat, size .30-.55, 3-5 cm high. Tongue leaves 3-7 cm, #5F9758, #849F72, #5E8062, pale rims #DADCBA. In July it is a grey-green carpet, not a yellow one: most photographs of 20 July to 27 August show leaves or seed.
- hairgrass (existing kind) at size .13-.24 for the fine fescue tufts.
- clover (existing) .35-.50, grass .25-.45 in B and .50-.85 in C, cream .5-.8.
Cover to aim for: A 30 to 45 %, B 80 %, C 90 % together with the billboards of today.

**seasons**: Late May: leaves only. Trefoil shows no heads (the vertex shader turns tile.white into leaves). Dandelions come with step 2. July: as described (photographs of 20 July 2025 and 6 July 2024). Early October: trefoil stays green (estimate), a quarter to a third of the silverweed leaves #C8632E (seen on 10 August, i 789), rosettes stay grey-green (estimate). Winter: nothing, these kinds are not woody.

**how**: 1. src/plantAtlas.js: add a tenth row, atlasRows = 10, tiles silverweed 36, rosette 37, dock 38, hawkweed 39. Another plan may also want new tiles. Then add a row more and number on. Use a new own seed for the new pictures so the old ones do not change. 256 x 256 px each, 14 px free at the rim. silverweed: rosette seen from above, 9 feather leaves from the centre, two red runners, one yellow flower. rosette: seen from above, five rosettes of 7 tongue leaves with pale rim and pale midrib, gaps between.
2. src/wildPlants.js: append to `kinds` (line 26, at the very end): 'trefoil','silverweed','rosette','dock','hawkweed'. In plantShape:
 trefoil: for i<3: spray(radial(a,-.5+.08*i,-.07), radial(a,.62,-.03+.03*i), 1, tile.mat+.4, .1*cos(i), .1, 2) and spray(radial(a,.2,-.06), radial(a,.42,.30-.03*i), .42, tile.white, .5*i). About 18 triangles.
 silverweed: 3 flat sprays 1 unit long, offset .3, tile.silverweed, arch .1, 2 parts. 12 triangles.
 rosette: 4 flat sprays, tile.rosette, arch .05, 2 parts. 16 triangles.
 Vertex shader: flat plants would be dark, because `light` grows with position.y. In the smoothstep end value use .15 for silverweed, rosette and tile.mat+.4.
 Fragment shader: the mat line becomes st.z>.3 ? pale dusty factor : st.z>.1 ? the old sorrel factor : the old mat factor. Tune the first so that the picture shows about #6C8469. Keep the sorrel autumn rule for .1 to .5, so trefoil stays green. In the branch id>fir add for silverweed: c=mix(c, vec3(1.9,.72,.2)*c.g, season.y*step(.7,tone)).
3. src/landscape.js: move the place tests of lines 1696-1734 (all but roads.blocked(a,b,line,1.12)) into `export function vergeTaken(a, b, roads)` and call it in verges at the same spot. No rand() call may move.
4. New src/edgePlants.js: export edgePlants({ ways, rails, soil, clear, kept, trees }) returning (i, j) => ({ herbs, blooms }), rows of 5 numbers as in fieldPlan. Code:
 segs = Set of ways(x,z) at the four corners of the 16 m plot; for each s: ux,uz unit vector; clip t to the plot grown by width/2+belt end;
 for belt: wide = end-start; step = 1/(perM[belt]*clamp(wide/nominal,.5,1.6)); perM=[2.2,3,2], nominal=[1.2,.7,1.2];
 for n from ceil(lo/step), for side e: h=k=>hash(s.x+.37*n+3.1*e, s.z-.61*n, k+20*belt); t=(n+h(1)-.5)*step; off=start+wide*h(2); x=s.x+ux*t-uz*e*(width/2+off); z=s.z+uz*t+ux*e*(width/2+off); keep only points inside this plot;
 if (h(3) > [.45,.95,.7][belt]*(.5+drift(x,z,5,300+belt))) skip; if (!clear(x,z,.08)) skip;
 kind = the largest of weight*(.3+1.4*drift(x,z,3.5,400+17*belt+k))*(.6+.8*h(4+k)). This makes patches of 1 to 3 m.
 Height: soil(x,z)+.004, but within .45 m of a drawn strip lift it by the strip (.052 beside asphalt, .07 or .087 on dirt, .055 on paths, see src/model.js:1050-1061), fading to 0 at .6 m, so mats are not buried.
5. src/fieldPlan.js: new option edge = () => null. In grow() add edge(i,j).herbs to herbs and edge(i,j).blooms to blooms, also at the early `if (!any) return`. The low plants (world.js:636), the flowers, the butterflies and the work ahead then get them with no other change.
6. src/world.js: pass edge at line 678. Move `roofed` (777) and `weedy` (717) above it, because plots are asked for at once by the cairns (685). clear = (x,z,r) => weedy(x,z,r) && trackMargin(x,z) > r && !vergeTaken(x,z,roads).

**cost**: I ran this generator on the real map. New copies within 27 m: 789 at 382,674 (highway), 711 at 260,300, 516 at 1085,190, 426 at -620,-1230, 402 at -100,-160, 232 at the footpath picture. That is 4,600 to 13,600 triangles. Today there are 21 to 71 roadside cards there; the forest plants alone are 860 to 3,300 copies. Five more draw calls at most. A plot took about 0.5 to 1.5 ms, up to 4 ms while the code was still cold, so put a yield after each segment. The sheet grows from 1024 x 2304 to 1024 x 2560.

**risks**: tools/test_field.mjs builds fieldPlan without edge, so the option needs a default. tools/test_ponds.mjs:127 reads the source text of verges and wants the seed line before the road loop. tools/test_walk.mjs:4970 allows 7 kinds from plantPatches, so do not touch that function. test_weeds: plantain spots must not change. partPlants must still lower the new plants, it works on the joined rows. Plants must not cover the plantain and nettles of the memories (docs/memories.md:109) or the burdock (:100). Look at one picture on asphalt and one on a slope: mats must not float or sink.

### THE CHECK of step 0: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Plant belts along every road, track and path, with mats of white clover, silverweed, hawkweed rosettes and fine tufts

**why**: The need is real. I ran the planner's script again: today 21 to 71 roadside cards stand within 27 m. The pictures 60, 391, 394-398, 682, 685, 687 and 789 show grit, mats or tufts at the edge and a sudden wall behind. The line numbers in landscape.js, wildPlants.js and world.js are right, and no plant belts exist yet. The recipe itself does not do what the text promises. (1) 'The largest of weight * patch * luck' pushes the small weights almost to nothing. In belt A silverweed gets 6 % and rosettes 3 % instead of 16 and 14. In belt C grass gets 96 to 97 %. Near the walker at 382,674 there would be 9 silverweeds among 789 plants. (2) My cover estimate from shape sizes is about 8 % in belt A on roads, 33 % in B and 24 % in C from the new plants, not 30-45, 80 and 90 %. (3) trodden also holds the paved door yards (world.js:349), so belts would run round the paving at the staircases. (4) The clear test has no lying.covers, so plants grow through logs. (5) A mat 30 to 60 cm wide whose middle is 8 to 10 cm from the edge lies on the raised asphalt. (6) Mouse-ear hawkweed is not a plant of asphalt edges here. None of its 15 records is filed as roadside. They are 4 meadow, 4 waste ground, 2 path edge, 5 other (rock, pine wood, clearing). The closed carpets 658 and 706 are in open dry turf. (7) The loose shoulder is drawn only 0.42 m wide, so the outer two thirds of belt A on asphalt stand on painted turf, not on grit.

**corrected**: Find edges with an index of data.roads only: roadIndex(data.roads).near. Use trodden only to test what is free. Skip s.stairs and underHill(s.line).
Choose the kind fairly: kind = the largest of h(4+k) ** (1 / (weight * (.3 + 1.4*drift(x,z,3.5,400+17*belt+k)))). I tested it: shares then come out as the weights say.
Shares and density: perM = [3.2, 3.4, 2], chance [.65, .95, .7]. Sizes: trefoil .45-.80 (the notes give mats 40 to 100 cm wide), silverweed .24-.40, rosette .35-.60, grass in B .30-.50. My estimate is then about 29 % cover in A on roads, 49 % in B and 30 % in C, without today's billboards. Name these as the aim, not 80 and 90 %. The photographed grit is 50 to 90 % bare, so 29 % in A fits.
Trefoil heads must be lower because the mat is bigger: second spray from radial(a,.2,-.06) to radial(a,.42,.17-.02*i), width .28, so heads stand 8 to 13 cm high.
Flat mats (trefoil, silverweed, rosette): distance of the middle from the edge = max(off, .5*size). Where the ground rises more than 12 cm in a metre, cap their size at .40 so they follow the slope.
Rosette in belt A: weight 0 on asphalt, .10 on gravel, .14 on tracks and paths. On asphalt give its .14 to hairgrass (.30) and to the existing kind horsetail (.08, size .30-.40, green tufts on grit in pictures 682 and 685).
clear = weedy(x,z,r) && trackMargin(x,z) > r && !vergeTaken(x,z,roads) && !lying.covers(x,z,r).
grow() must return Float32Array also at the early return, because openFlowers and the shader need the same rounded numbers.
Counts: 'Roadside' is 182 notes, 143 of them inside the walkable square. Waste ground is 87, 79 inside. Together 269.
Cost with these numbers, measured with roads and rails cleared only: 995 copies and 21,100 triangles at 382,674; 807 and 17,800 at 260,300; 458 and 9,500 at -100,-160; 325 and 6,700 at the footpath picture. Forest plants near a walker are 860 to 3,300 copies by the plan's count. Phones draw them only to 18 m.

## Step 1: Small flowers on the grit edge: trefoil, eyebright, maiden pink, toadflax, chamomile, dandelion (priority 1)

**why**: Bird's-foot trefoil: 7 photographs, July and August (i 22, 81, 397, 435, 703, 705, 12). Eyebright: 10, of 10 and 27 August (i 609: about 40 stems per square metre; 553, 799, 498). Maiden pink: 5, 27 June to 27 August (i 61 in fescue between stones, 431, 695). Toadflax: 5 (i 391 spilling on the road grit, 597, 39, 87). Scentless chamomile: 4, all 20 July (i 78, 86, 400, 420). Dandelion: rosettes noted on many road edges (i 74-80, 394-398, 621-623); 8 of 13 regional records are from May.

**where**: Along the same edges as step 1, not on documented lawns. Chance per metre and side. Asphalt and gravel roads: belt A dandelion .15, lotus .12, chamomile (existing 'daisy') .05; belt B eyebright .35, lotus .15, yarrow .08, pink .06; belt C toadflax .06, knapweed .08, bellflower .05. In drifts of 4 m: multiply by 2*smoothstep(.4,.75, drift(x,z,4,500+k)). Tracks in the open: the same with half of dandelion and no chamomile. In wood only bellflower .06 and daisy none (step 3).

**looks**: Four new shapes, heights in cm:
- lotus 12-25, five to seven heads of 3 to 5 flowers, head 3 cm wide, #F4E72B, older #E3CD21, over small green leaves #5D7364.
- eyebright 10-20, bushy, red-brown stem, 8 to 12 white dots 8-10 mm #E9E6EE. From above the turf looks sprinkled with white.
- pink 15-25, hair-thin stems, 4 to 8 flat stars of 5 petals, 1.6-2 cm, #DE5FB8 (photographs read #C86FB7 to #F07AC8; phones make it too blue).
- toadflax 35-50, 2 or 3 stems with thin blue-green leaves #687B57, spike 8-12 cm of spurred flowers 2.5 cm, #EAE05A with orange lip #F1A324.
Reused: dandelion .12-.22, daisy .30-.50, yarrow .30-.45, knapweed .35-.6, bellflower .25-.35.

**seasons**: Late May: dandelions (existing 100 %). July: lotus, pink, toadflax, chamomile, half of the eyebright (3 July against 11 August records within 30 km). Early October: a few toadflax and lotus (one toadflax record from September), yarrow, the brown rest of knapweed. Winter: nothing new.

**how**: src/fieldPlan.js: append to flowers: 'lotus','eyebright','pink','toadflax' (and 'soapwort' of step 7). If the meadow plan adds one of these names, keep one entry. blooming: lotus [0,.85,.1,0], eyebright [0,.5,0,0], pink [0,.9,0,0], toadflax [0,.8,.25,0], soapwort [0,.9,.15,0]. reachOf: distance of the highest flower from the middle. In grow() put `if (!habits[name]) continue` first in the flower loop, so the new names are not sown in meadows; the hash uses k, so old flowers do not move. edgePlants returns blooms rows [x, y, z, height, index].
src/fieldView.js flowerShape: new branches before the final else. Linear colours: lotus [.905,.8,.024], eyebright [.815,.79,.855] with a small [.88,.62,.02] centre, pink [.73,.114,.479] with a darker heart, toadflax [.823,.745,.102] with lip [.88,.366,.018]. Use head() for lotus, eyebright and pink, bell() for toadflax. A colour must not pass the stalk test in the bloom shader (g > 1.5 r and g > 1.5 b). Keep every y below 1.3.

**cost**: About 0.8 plants per metre and side on roads. Near a walker (13 m) about 40 plants of at most 110 triangles, 4,400; to 62 m about 100 of at most 40 triangles, 4,000. Eight more draw calls at most, only where such flowers are in reach.

**risks**: tools/test_field.mjs:104-145 checks blooming, shapes and heights of every flower. openFlowers feeds butterflies and bees; more flowers at roads bring insects there, limit is most = 110 per plot. src/flowerHeads.js needs no change.

### THE CHECK of step 1: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Small flowers on the grit edge: trefoil, eyebright, maiden pink, toadflax, chamomile, dandelion

**why**: Bird's-foot trefoil is the best supported: 7 records, 4 at roadsides and 2 at path edges, all on grit or beside it, in July and August. Toadflax (5), maiden pink (5) and chamomile (4) are also there. The linear colours are right, they pass the stalk test, and the flower loop can skip unknown names as described. Eyebright is overdone. Of its 10 records only 2 are roadside and 1 path edge, the rest are meadow, clearing, rock and a lawn. All 10 are from August. The plan gives it the highest rate of all on every asphalt and gravel road, .35 per metre, and it leaves out red bartsia because it is 'all from August', which is just as true of eyebright. Bartsia has more edge records (4 roadside, 1 path edge of 6). In 'summer', about July, neither should be common.

**corrected**: Rates per metre and side on asphalt and gravel. Belt A: lotus .16, dandelion .12, chamomile .05. Belt B: lotus .16, eyebright .10, yarrow .08, pink .05. Belt C: knapweed .08, toadflax .06, bellflower .05.
Eyebright: blooming [0, .3, 0, 0] (regional records within 30 km: 4 in July, 12 in August). None on asphalt with houseDistance under 20 m. Keep the dense patches for the fixed places of step 7.
Pink: only where belt B stands on gravel, tracks or paths, not on asphalt streets. Its photographs are from fescue between stones and thin turf.
Toadflax 35-50 cm, lotus 12-25, pink 15-25 and eyebright 10-20 are right.
Dandelion heads show only in late May, as blooming already says, so it adds nothing in July.
Cost: about 0.7 plants per metre and side, a little under the plan's figure.

## Step 2: A rich strip at forest tracks and paths: zigzag clover, stone bramble, strawberry, lily, clover on the track (priority 1)

**why**: 140 photographs from forest path edges, most of 20 July and 10 August. Zigzag clover with a sharp edge on the track: i 331, 342, 98, 693. White clover on the track itself: i 346, 348, 24. Lily of the valley 7 at path edges, 'stops sharply at the trodden track' (i 28, 79, 122, 337, 371, 722, 769). Stone bramble on runners over grit i 340. Strawberry 3, harebell 5, Knautia 3, cow-wheat 4 (i 95 on crushed stone). Stretches 331-355 and 142-146.

**where**: Tracks (2.2 to 3.4 m) and paths (under 2.2 m) with 3 or more trees within 7 m. Belt A 0.08-0.35 m on tracks, 0.08-0.25 m on paths. Belt B 0.35-1.10 m on tracks, 0.25-0.70 m on paths. No belt C, there the forest plants begin already. About 26 km of path and 18 km of track lie inside the walkable square, not all of it under trees. Leave out ruinsZone, the hike trails of src/hikePlan.js and the foothill road (underHill in src/foothillRoad.js), which have their own planting.

**looks**: WOOD MIX: A trefoil .34 (.25-.45), strawberry .26 (.16-.24), bramble .18 (.18-.28), hairgrass .12 (.15-.25). B clover .34 as zigzag clover (.60-.85, so 30 to 42 cm high, closed patches 1 to 3 m long), lily .20 (.20-.26), cowwheat .18 (.20-.30), strawberry .14, sward .14 (.20-.35). Leaves of zigzag clover #71A262 in sun, #7E9378 under cloud; loose purple-pink heads 2.5-3 cm #BA748F to #DB9BB4, 8 to 15 per square metre. Harebells (existing 'bellflower', 25-40 cm) single, .06 per metre in B. The tread itself stays bare: brown litter 60 to 80 cm wide.

**seasons**: Late May: lilies in flower, clover and bramble in leaf (existing rules of the shader). July: as in the photographs. Early October: lilies yellow, bramble rust, clover heads brown (existing rules). Winter: nothing.

**how**: Only another mix in src/edgePlants.js, chosen by counting trees with woods.each(x, z, 7, ...) from everyTree. All kinds exist, no new picture. For the zigzag clover use the existing kind 'clover' with the larger size. Use separate drift numbers (600+) so these patches do not repeat those of the open roads. Keep clear(x,z,.08), so no plant stands on the tread.

**cost**: Measured with the generator at the forest track -620,-1230: 426 new copies, 6,800 triangles, against 2,831 forest plants already there (15 % more copies).

**risks**: tools/test_wood_plants.mjs tests woodPlants alone, so do not add the kinds there. Forest plants stand from 0.35 m on, so belt B overlaps with them on purpose. If it looks too full at -620,-1230, lower the share of B to .7. The snakes and hedgehogs ask lowPlants for cover, more plants at paths are fine for them.

### THE CHECK of step 2: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: A rich strip at forest tracks and paths: zigzag clover, stone bramble, strawberry, lily, clover on the track

**why**: The plants and sizes are supported. Pictures 331, 340, 342, 345 and 346 show the clover mound over pale sand, bramble on runners, harebells and the white clover mat. But the rule misses its own evidence. '3 or more trees within 7 m' is true at only 12 % of the track edges and 14 % of the path edges. At the photographed places the model has 0 to 2 trees within 7 m: 331 has 1, 342 has 2, 98 has 1, 346 has 1, 340 has 1, 28 has 1, 371 has 0. So the planner's own test at -620,-1230 planted the sun mix, with no lily, strawberry, bramble or cow-wheat, and the quoted cost of 426 copies is for the wrong mix. Second, four of these five clover and bramble pictures lie by the map on or near the 6.05 m paved lake road (331, 340, 346) or the 5.2 m gravel road (98). A mix only for tracks and paths would not grow there.

**corrected**: Wood mix where 3 or more trees stand within 12 m and houseDistance(x,z) > 40. Use it for all classes: tracks, paths, gravel roads, and asphalt. That covers up to 64 % of track edges, 59 % of path edges, 37 % of gravel and 26 % of asphalt before the house rule. The house rule is needed: without it lilies and strawberries come up between the flats at 1085,190.
On the paved lake road (width 6.05) and other asphalt under trees: belt A at half the share, because the street views show needles on the shoulders. Belt B 0.5-1.6 m. No belt C, also not on gravel under trees.
Same fair choice of kind as in step 1. Zigzag clover size .60-.85 stays, it makes patches some 60 to 90 cm wide. Bellflower .10 per metre in B, 5 harebell records are from path edges.
Inside the walkable square there are 90 path edge notes of the 140. Most are of 20 July.
Cost at -620,-1230 with the right mix: about 400 copies and 9,100 triangles, against 2,831 forest plants there.

## Step 3: Railway bank: a green strip at the foot of the ballast and a belt of narrow-leaved hawkweed (priority 2)

**why**: Only 8 photographs are filed as railway, but two stretches describe the ground well. i 382-383 (20 July 2025): ballast 3 to 6 cm with 1 to 3 % seedlings, next to it hawkweed 85 cm high, 60 to 70 % cover. i 612-616 (27 August 2023): ballast 80 to 95 % bare, a strip 0.5 to 1 m wide with 50 to 80 % herbs on mossy grit, then dry grass 80 %. Reader: 'a dense belt of Hieracium umbellatum, not grass, stands right beside it'. 'Bellflowers and timothy grow right up to the sleepers.'

**where**: Both sides of every track in data.rails that is no platform, where no other track runs within 2.2 m, no road is nearer than 0.08 m, and weedy() allows it. Measured from the middle of the track: strip 2.4 to 3.3 m, belt 3.3 to 5.1 m. Hawkweed fills patches where drift(x, z, 14, 610) > .52, else dry grass. That hawkweed belts occur along the whole line is an estimate from one place. Not on station ground, in the rail marsh or on the railway plots (vergeTaken covers most of it).

**looks**: Strip: hairgrass .40 (.15-.30), rosette .20, trefoil .20, clover .20 (.30-.45), with yarrow .1 and bellflower .1 per metre. Belt: hawkweed (new kind) .42, grass .42 (.5-.9), clover .20. Hawkweed: stiff unbranched stems 75-95 cm, here size .60-.95, 4 or 5 stems on a picture, many narrow leaves 5-9 x 0.6-1 cm, #5C6F31, #728A44, #90AB6C, few yellow heads 2.5-3 cm, #E2D435 to #F0C81A, some buds. On the ballast itself nothing but a seedling every 5 m at most; leave it out.

**seasons**: Late May: 35 % of the height, no heads. July: few heads open, as on 20 July. Early October: leaves yellow-brown, heads gone to tan tufts (estimate; last regional record is from September). Winter: nothing.

**how**: src/plantAtlas.js tile.hawkweed 39: side view, stems from the bottom middle, 5 px wide leaves on both sides, heads only on 3 of 5 stems. src/wildPlants.js plantShape 'hawkweed': three upright sprays, spray(radial(2.1*i,.12,-.05), radial(2.1*i,.2,1-.06*i), .62, tile.hawkweed, 1.05*i), 6 triangles. Vertex shader: like cowwheat, p *= season.x>.5 ? .35 : 1. Fragment shader in the branch id>fir: discard the yellow (rgb.r-rgb.b>.4 and st.y>.55) in spring; in autumn mix to vec3(1.35,1.,.45)*c.g by .75.
src/edgePlants.js: rails(x,z) = railLines.near; width there is 3, so belt offsets from its edge are .9-1.8 and 1.8-3.6. railLines finds points up to 5.5 m from the middle, enough. Test rails.blocked(x, z, null, .7) and ways.blocked(x, z, null, .08). Single plants of the same kind may also stand at sunny track edges in belt B of step 3 with weight .05 (i 623, 386).

**cost**: Measured where three tracks run side by side (752,1058): 1,836 copies within 27 m, 18,500 triangles. On a single line about 600 copies and 6,000 triangles. If it is too much, lower the belt to 2 per metre.

**risks**: tools/test_station.mjs, test_platform.mjs and test_marsh_reeds.mjs look at the places by the rails. The footbridge view and the station photographs of 2006 and 2008 (pink granite ballast) must stay: keep off stationGrounds and the reeds. Trains are wide 3.2 m, plants at 2.4 m stay clear.

### THE CHECK of step 3: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Railway bank: a green strip at the foot of the ballast and a belt of narrow-leaved hawkweed

**why**: Picture 383 shows a dense hawkweed belt with few open heads and the rails behind it, and pictures 613 and 615 show bare ballast with a narrow green strip at its foot. No code plants the rail edge today. The measures from the middle of the track are right: ballast half width 2.23 m, strip from 2.4 m. But the belt is one place. Of 8 hawkweed records inside the square, 1 is at the railway. The second stretch (612-616) shows dry grass and pink clover flowers and no hawkweed. The rule drift > .52 would fill 46 % of about 36 km of rail sides with it.

**corrected**: Hawkweed belt always within 40 m of 114,461 along the track. Elsewhere only where drift(x, z, 14, 610) > .75, which is 14 % of the length, and call that an estimate. All the rest of the belt: grass .70 (.5-.9) and clover .20.
Strip 2.4-3.3 m: clover .35 (.30-.45), hairgrass .30, trefoil .20, rosette .10, with knapweed .10, yarrow .08 and bellflower .12 per metre. The pictures 613 and 615 show pink heads there.
Build an own index: roadIndex(data.rails.filter(([, platform]) => !platform).map(([line]) => [line, 3, 1, ''])). The railLines of world.js:650 also holds platforms.
Lower perM for the belt to 2, and plant only the outer sides where tracks lie closer than 7 m together.
Hawkweed 75-95 cm, card colours #5C6F31 to #90AB6C and heads #E2D435 to #F0C81A are right.
Cost: at 752,1058 the planner's version is 1,836 copies and 18,500 triangles. Aim for at most 900 copies there.

## Step 4: Tall accents behind the edge: northern dock, mugwort, tansy (priority 2)

**why**: Rumex longifolius has the most roadside photographs of one species (5, and 1 on waste ground): i 398, 419 (20 July), 685, 792, 793 (10 August), 535 (27 August). Reader: 'the rust-brown accent of July verges'. Mugwort i 33, 43, 414, 570 (120 to 185 cm). Tansy i 44, 54, 406, 610 (50 to 110 cm). Stretch 36-46: tall weeds from joints and edges, single bushes 1 to 3 m apart; stretch 684-689.

**where**: One try every 4 m on each side of asphalt and gravel roads, only on open ground (fewer than 3 trees within 7 m), not on documented lawns and streets: dock .15 at 0.6 m to the end of belt C (it also stands on the very edge), mugwort .30 in belt C, tansy .16 in belt C. Twice as many where landCover is 6 (industry and railway) or 5, half where it is 7 (houses). The numbers are estimates.

**looks**: dock (new kind), size .75-1.20 m: 2 to 4 stems, wavy leaves 25-30 x 6-8 cm at the foot #56782F to #5E9242, dense fruit columns 25-35 cm long and 4-6 cm thick. First green #B7C668 with red flush, then #BB8482 to #8A6F47. Mugwort: existing kind at .80-1.35. Tansy: existing flower shape at .55-1.0, 2 or 3 plants together.

**seasons**: Late May: dock only leaves, no stems. July: half green-tan, half rust-brown (both seen on 20 July). Early October: dock dark brown #5A2F22 (dead stems seen on 10 August; that they stand so in October is an estimate), mugwort straw, tansy in flower. Winter: tansy keeps its brown heads (existing), dock and mugwort vanish.

**how**: src/plantAtlas.js tile.dock 38, side view, painted in the green-tan state with fruit in #C98A86 to #B7C668. plantShape 'dock': three upright sprays as in 'meadowsweet', width .55, 18 triangles. Fragment shader, branch id>fir: if dock: if (season.x>.5 && st.y>.4) discard; float fruit=smoothstep(.45,.55,st.y); c=mix(c, vec3(.29,.15,.075)*(.5+rgb.g), fruit*max(step(.5,tone)*.8, season.y)).
In src/edgePlants.js a separate loop with step 4 m and its own hash numbers (700+), so it does not hang on the belts. Tansy goes into blooms, dock and mugwort into herbs.

**cost**: Around 20 dock and mugwort and 10 tansy within 27 m: about 1,700 triangles, one more draw call.

**risks**: Tall plants may hide signs, doors and cats. Keep them 2.5 m from houses (houseDistance answers in steps of a few metres, use > 4) and out of vergeTaken places. The foothill road keeps its umbels. partPlants lowers them round found things.

### THE CHECK of step 4: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Tall accents behind the edge: northern dock, mugwort, tansy

**why**: Dock is real and striking. Pictures 398, 685 and 792 show the rust-brown and the green plumes, and in 792 it stands right on the edge of the hard road. It has 5 roadside records and 1 on waste ground. It is not alone at the top: meadowsweet also has 5 roadside records of 07-08 to 10 August (not all in the plan's reading, but in the same list) and exists as a kind already. Mugwort exists in today's roadside cards (2 to 13 within 27 m), so .30 per 4 m more is too much for 4 records.

**corrected**: One try every 4 m and side on asphalt and gravel, open ground only (fewer than 3 trees within 12 m): dock .15, half of them 0.15-0.6 m from the edge and half in belts B and C; mugwort .12 in belt C; tansy .14 in belt C.
Add meadowsweet (existing kind, .7-1.2) .06 in belt C, only where bushes or trees stand within 6 m. Records: 537,800 and 860,723 and 722,874 and 758,943.
Dock size .60-1.20 (55 to 120 cm in the notes). Fruit columns 25-35 cm long, 3-6 cm thick, #B7C668 and #C9C58A turning #BB8482 to #8A6F47, dead stems #5A2F22, leaves #56782F to #609242: right.
Keep off where houseDistance < 4 m, as planned, and out of vergeTaken ground.
Cost stays under 2,000 triangles.

## Step 5: Give loose shoulders and village paths the pink-grey of crushed granite (priority 2)

**why**: Four readers say it independently: #AD9B92 for road and path grit, #9D8E8E and #9F958F for shoulders, #AE9A8F and #AEA09A in the village, plain grey #928B8B in the quarry, #919294 for a path at -29,-84. My boxes on the contact sheets of 20 July: #B3A7A5, #A9A09F, #C1B6B3. In evening light of 10 August it reads warmer (#8B8772).

**where**: The loose part of the gravel shoulder beside asphalt, and footpaths outside woods. Not the packed reddish dirt of wide shoulders, not gravel roads (their colours are pink-grey already), not the sand of the beach, not the ground under trees.

**looks**: Shoulder: from #7A6E69 to #A2958F (today #776D60 to #9C9081). Village path: gravel part #A0958F (today #9D9386), packed middle #B1A6A1 (today #B29E87), a third of the way for the dirt part, so that earth paths stay brown.

**seasons**: Spring, summer and autumn the same. Winter is covered by snow as today.

**how**: src/roadSurface.js:233: dust = mix(vec3(.195,.156,.141), vec3(.361,.301,.275), ...). Leave `packed` and `soil` as they are.
src/footpaths.js in `soil`: vec3(.338,.292,.24) becomes vec3(.352,.301,.275); vec3(.45,.343,.245) becomes mix(vec3(.45,.343,.245), vec3(.44,.381,.356), gravel). For the dirt colours use mix(dirt, vec3(.352,.301,.275)*(.6+.6*tint), .3*(1.-wood)) before the wood part. No new texture, no new branch.

**cost**: No copies, no triangles. Two mixes more in the footpath shader.

**risks**: The checklist documents pinkish, red-brown and pale sandy shoulders on single streets. Those use `packed`, vertex colours or their own materials, so compare one picture each of Priozerskoye Shosse, Yubileynaya and Shkolnaya before and after. The three grey shortcuts below Gagarina 5 and the pine hollow keep their own colours (fade). tools/test_grit.mjs and test_shader_text.mjs read shader text. Do not widen the strip with gravelWidth: src/pathJunctions.js and tools/test_walk.mjs:6060 use it too.

### THE CHECK of step 5: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Give loose shoulders and village paths the pink-grey of crushed granite

**why**: Three independent notes say pink-grey and not brown. My own medians of grit in the pictures agree: #BDB2AD (396), #BFB3AC (395), #AEA2A0 (404), #A19191 (687), #A49892 (682), #A79C9B (792), #A49EA3 (60). Red is only 4 to 19 above blue there. In the model it is 27 above on shoulders and 23 to 45 above on paths, so the change goes the right way. It is a small change on shoulders, because the strip is only 0.42 m wide. It is clearer on the paths, where the packed middle is #B29E87. Two things are wrong: the line, and a second copy of the same colours that the plan missed. Left alone, every road corner would show a yellow patch.

**corrected**: The line is src/roadSurface.js:230, not 233. Change the same pair in src/roadCorners.js:203 too, both to mix(vec3(.195,.156,.141), vec3(.361,.301,.275), ...).
src/footpaths.js:180 and 181 are right as planned: vec3(.352,.301,.275) for gravel and mix(vec3(.45,.343,.245), vec3(.44,.381,.356), gravel) for the packed middle.
Measured colours reach from #A19191 in shade to #BFB3AC in sun, so the light end may go up to vec3(.40,.335,.305), about #AA9C96. #A2958F is the safe choice.
Leave `packed`, paleSand and forkMargin (src/model.js:1779) alone. Novostroyek and Zavodskaya are documented with pale sand, Zaozyornaya and Shkolnaya with red-brown shoulders. Compare Novostroyek as well, not only the three streets named.

## Step 6: Fixed places where a plant was really photographed (priority 3)

**why**: Each of these is a photograph from inside the walkable square with the plant as a patch: soapwort i 684, 687, 692 (three stands 1 to 2 m wide), 446; Pilosella carpets i 658, 701, 706; zigzag clover i 331, 98, 693; dock i 398, 685, 535, 419, 792; pinks i 61, 6, 695; toadflax i 391, 597, 39, 87; eyebright i 609, 799; silverweed i 63, 912, 789, 975; hawkweed i 383, 386.

**where**: [x, z]. Positions are 4 to 46 m off, so a spot that is on a road moves to the nearest free ground.
soapwort [443,711] [371,665] [307,600] [233,531]; silverweed [45,16] [298,1064] [433,1554] [864,723]; trefoil [194,145] [-591,-1263] [250,455]; zigzag clover (kind clover, .7-.85) [-560,-1144] [-664,-1045] [246,537]; rosette [198,1136] [215,516] [191,567] [1222,488]; eyebright [711,1036] [746,907] [212,559] [210,1122]; pink [176,141] [166,474] [218,547]; lotus [384,678] [229,519] [181,485] [-533,-457]; toadflax [333,618] [671,779] [271,264] [-637,-741]; dock [384,678] [387,678] [940,433] [905,1133] [743,761]; hawkweed [114,461] [245,551]; chamomile (daisy) [535,801] [-472,-446] [905,1133].

**looks**: soapwort (new flower shape), 45-80 cm: 10 stems in a stand 1 to 2 m wide, paired oval leaves 6-9 x 2-3 cm #386417 to #779C49, tight heads of 5 to 7 flowers 2.5-3 cm #EBCDD6, a third of the heads already dusty pink-brown #B2828F. Rosette carpet: 24 mats in a circle of 2.2 m, 80 % cover. Eyebright: 40 plants in 1.5 m. Silverweed: 10 mats in 1 m. Clover: 12 in 1.4 m. Hawkweed: 20 in a strip of 5 x 1.5 m along the track. Pinks 8, lotus 8, toadflax 5, chamomile 5, dock 1 to 3.

**seasons**: As in steps 1 to 5. Soapwort: July flowers and seed heads (seen 15 July to 27 August), early October only leaves turning yellow (estimate), late May low leaves are not drawn.

**how**: src/edgePlants.js: export const edgeRecords = { kind: [[x, z], ...] }. Do not put them in src/floraRecords.js: woodPlants takes unknown names there for single trees. For each record try up to 60 points in a spiral, 1.6*sqrt(n) m, angle 2.4*n, as recorded() in src/woodPlants.js:63 does, until clear(x, z, .3). File the group under the plot of each single plant, so plots stay complete. Work it out once, the first time a plot is asked for.
flowerShape 'soapwort': 3 stems, 5 leaf pairs each, head() with 5 petals, colours [.831,.61,.672] and [.445,.223,.275], at most 150 triangles near and 45 far.

**cost**: About 550 plants on the whole map, at most 60 in one place. Under 3,000 triangles near a walker.

**risks**: The spots at 299,1008 (white clover) lies on a documented plot, so it is left out. Check that no record ends in a garden or in vergeTaken ground; if 60 tries fail, drop it. A test like the one in tools/test_wood_plants.mjs:77 for the records would be good.

### THE CHECK of step 6: BUILD WITH CORRECTIONS (where it differs from the plan, the check is right)
Check looked at: Fixed places where a plant was really photographed

**why**: I checked every coordinate against the list of records and the map. All match a record. None lies on bare rock, quarry or beach, and none lies nearer than 20 m to a house. Twelve lie inside a road strip of the map and must move, as the plan says. Soapwort is well shown (687 and 692: stands 1 to 2 m wide). One silverweed spot is a double: the reader says that records 972-975 repeat 909-912 with other positions, and 912 and 975 (6 July 2024, same kind order) are such a pair. So silverweed has 4 records in the square, not 5.

**corrected**: Drop silverweed [433,1554] and keep [298,1064]. Silverweed: [45,16] [298,1064] [864,723]. At [864,723] make it a full carpet: 14 mats in 1.2 m, 80 % cover, a quarter of the leaves rust in autumn (picture 789).
Rosette carpets [198,1136] [215,516] [191,567] are open dry ground, so do not pull them to a road edge. Move them only if clear() says no.
Soapwort heads: on the pictures of 10 August most are over, but the only July record is in full white to pale pink flower. For the summer state use one third faded, as planned.
Add pineapple weed at [382,674] [383,678] [903,1124] and wood vetchling or medick only if a later step makes a shape. Everything else as planned.
Having at most 60 plants in one place is fine for the cost.

## Must stay
- The billboard grass of verges() with its own seed 48271, its order of rand() calls and its list of cleared places. It stays as the tall background. New plants come in addition and use hash and drift only.
- Plantain, nettle and burdock spots. They belong to remembered things (docs/memories.md:100 and 109). Nothing new may stand on them.
- The foothill road and its lanes (tall grass, umbels, moss strip): two photographs of the resident.
- Streets with street views in docs/checklist.md: mown lawns, sandy or red-brown shoulders, flower beds, the narrow sandy edges, the garden streets that are cut late. They get only flat plants at half the share, or none.
- The Okunovka road: needles on the shoulders and the ditch shape of src/okunovkaVerge.js. There use the wood mix only where trees stand, and nothing inside the ditch between the culvert and the bend.
- The three paths below Gagarina 5, the beach, the quarry haul roads. Quarry plants are lone individuals metres apart.
- The bare tread of paths and the nearly bare ballast. They are right as they are.

Left out on purpose:
- Coltsfoot. Its yellow flowers were photographed on 9 April (i 1146), a date that none of the four states shows. Only 3 photographs inside the walkable square show the leaves.
- Thyme. There is no roadside record inside the walkable square.
- Stonecrop at roads. Both roadside records are south of z 2600, out of reach; on the rocks it belongs to the finished knoll work.
- Sheep's sorrel. All 7 records are from rock and clearings, none from a road edge.
- Red bartsia (Odontites, 6 records, all from August). It would look like small purple grass in July and is hardly seen.
- Wider grit shoulders beside asphalt. The photographs show 2 to 3 m at 491 to 541, 750 to 804, but a wider strip would change documented streets and shared code.

## What the check found missing
1. Pineapple weed (Matricaria discoidea) is the clearest gap. It has 5 records in the square, 3 at roadsides (382,674; 903,1124; 383,678) and 2 on waste ground. It flowers in July. On trodden grit it is 8-15 cm, a feathery bush #608751 with yellow-green domes 7-9 mm #B8C03E and no white rays. In unmown weeds it is a closed stand 30-45 cm high. It is a truer plant of belt A in July than eyebright. It can be a small flower shape in belt A at about .15 per metre near houses and on gravel.
2. Silver cinquefoil (Potentilla argentea) has 5 records in the square: roadside, railway, path edge and waste ground 2. Flat mats 15-50 cm wide on bare grit, five-finger leaves #78A05C, white below, yellow flowers 1 cm. If only one new low flower more is possible, a yellow dot flower on belt A can stand for it.
3. Field horsetail tufts on bare grit (pictures 682 and 685, stretch 684-689). The kind 'horsetail' exists already, so this is free. Size .30-.40 in belt A.
4. The look of the edge is also the bare grit itself. The pictures show 1 to 3 m of it beside the asphalt at 382,674, 491-541, 750-804 and 540,800. The model draws 0.42 m and turf after that. The plan leaves this out openly to protect the documented streets. It should be named as a known gap in the checklist, because belts on turf will look greener than the photographs.
5. Plants by the roads are greyed by dust (white clover #6C8469 instead of fresh green). The plan does this only for the trefoil mat. The clover and grass in belts A and B keep the clean green.
6. The new tile numbers 36 to 39 and flower names may clash with the meadow and water plans. Whoever builds first should fix one common list.
My checks were run in Node on the real map with roads and rails cleared only. No browser was used. Cover figures are worked out from the shape sizes, not measured on a picture. No facts here come from the user's memory notes.

## Sources
README, in the list of nature sources: "Plants at road edges, forest tracks and the railway follow about 420 visitors' photographs from the village and its surroundings, 2013 to 2026, most from July and August, published as iNaturalist open data and read in December 2026. They show pink-grey granite grit that is half to nine tenths bare, then mats of white clover, silverweed and hawkweed rosettes, then taller clover and grass, with docks, mugwort and tansy behind. Which plants are there, how tall they are and their colours come from the photographs. How many stand on a metre, how wide each belt is on each kind of road, and October and winter are estimates."

docs/checklist.md, a new row 'Road edges and railway', state open. Sources: the same open data (182 photographs filed as roadside, 140 as forest path edge, 87 as waste ground, 8 as railway); the regional records for the months of flowering. Say what the counts mean: people photograph chosen flowers near paths, so counts show which kinds are there, not how much ground they cover. Positions are 4 to 46 m off.

Estimates to name there:
- the exact belt widths for asphalt, gravel road, track and path (the order of the belts is photographed);
- the number of plants per metre and the size of the patches;
- hawkweed belts along the whole railway (one place, 114, 461, shows it) and the strip at the ballast (one stretch, 745 to 787, 1058 to 1167);
- docks, mugwort and tansy per 4 m;
- the state in late May and early October: almost all photographs are from June to August;
- half of the eyebright open in July;
- the colour of maiden pink, because phones shift it;
- the exact spot of every plant, also of the fixed places.

Do not write names or ids of the people who took the photographs. The hex values are read from pictures and include the light of the day.

Limits of this plan: the generator was run in Node on the real town map with my own simplified clearing (roads and rails only), so the counts in the game will be a little lower. Nothing was built or looked at in a browser. No facts here come from the user's memory notes.
