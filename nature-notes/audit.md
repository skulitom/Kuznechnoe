# Comparing the game with real photographs, by habitat

The owner of this 3D walk through the real village Kuznechnoye (Leningrad Oblast) wants nature as close to the
original as possible, from real plant data. Much was built already. Now we want to know what still differs MOST.

Files
- Pairs: S/shots/audit2_pairs/<number>.jpg, list in S/shots/audit2_pairs/index.json (habitat, date, position, photo file).
  Left the real photograph, middle the game from the photographer's crouch (0.9 m above the ground, looking down),
  right the game at walking height. The text on top says what was read from the photograph before.
- Sheets with six real photographs each: S/shots/cover/c00.jpg to c23.jpg, list in S/shots/cover/index.json.
- Notes on 1,161 photographs: S/readings_all.json (floor, trees, height, with, note).
- The code of the state in the pictures: S/audit (git worktree, read only!). README.md and docs/checklist.md there say
  what is known, remembered or estimated. Ground: src/landscape.js turf(), src/forestFloor.js (forestBed, litter),
  src/groveGround.js, src/gritLayers.js. Low plants: src/wildPlants.js (shapes, shader), src/woodPlants.js (forest
  plants, `habits`), src/fieldPlan.js + src/fieldView.js (meadows), src/edgePlants.js (road edges), src/shorePlants.js,
  src/knollPlants.js, src/berries.js. Trees: src/treeKinds.js, src/treeDetail.js, src/forestPlan.js.
(S = /tmp/claude-0/s/628813949715/scratchpad)

What you can and cannot conclude
- Positions of the photographs are off by 4 to 46 m, so the game never shows the same square metre. Do not report that
  a certain plant, stone, road or house is missing at the spot. Compare the KIND of place: how much of the ground is
  green, how tall and dense the low plants are, what lies between them, how trees and bushes stand, colours, contrast.
- Photographs are taken of plants, so they show richer corners than the average. Look at the background too.
- Phone cameras make greens stronger and shadows lighter. Compare hues only roughly, contrast and structure firmly.
- If the game picture stands in a bush or at a bad spot, say so and leave that pair out.
- The game has no photographs in it and may not get any. Everything is drawn: instanced plants near the walker (27 m),
  ground shader (no free texture units, compile time matters), trees with cards.
- Nothing in the project may be changed by you. No picture runs, no tests, no browser: the computer is busy. Only read
  files and look at pictures. Small Python scripts for measuring pictures are fine (S/venv/bin/python -I).
