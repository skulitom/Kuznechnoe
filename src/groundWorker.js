import './hypot.js'
import { sampler } from './paving.js'
import { roadIndex } from './roads.js'
import { channels } from './streams.js'
import { buffersOf, groundTiles } from './groundTiles.js'
import { besideGrid, groves } from './groveGround.js'
import { cragField } from './cragField.js'
import { cragPlan } from './cragPlan.js'
import { cragShapes } from './crags.js'
import { woodlandRoad } from './eastRidge.js'
import { clearing, cutGrass } from './cutGrass.js'
import { atOnce } from './frameBudget.js'
import { bankShapes, cliffTop, cragFaces, highShapes, rootGround, shoreGround, shoreShapes, wholeHeath } from './rockWork.js'
import { outcropStones } from './outcropStones.js'
import { lateShapes } from './lateShapes.js'
import { littleShapes } from './littleShapes.js'
import { oldGroves } from './oldTrees.js'
import { pathTiles } from './pathTiles.js'
import { pavedGround } from './pavedGround.js'
import { roadsideGrass } from './roadsideGrass.js'
import { shoreClearing, shoreRock } from './shoreRockPlan.js'
import { surveyedTrees } from './surveyedTrees.js'
import { noRoom, openGround } from './treeRoom.js'
import { buffersIn, waterline, waterside } from './waterside.js'

// In the order in which the page wants them. It waits for the first part, so send that alone.
onmessage = ({ data: [data, heights] }) => {
  const roads = roadIndex(data.roads), streams = channels(data, sampler(heights), roads)
  const H = streams.terrain
  const banks = bankShapes(H)
  postMessage(['banks', banks])
  const bank = shoreGround(H, data.lakes), low = shoreShapes(H, data.lakes, bank)
  postMessage(['shore', low])
  const cliffs = cragPlan(cragFaces(data.crags, H), H), top = cliffTop(cliffs, H), high = highShapes(H, top)
  postMessage(['high', high])
  const heath = wholeHeath(H, top, banks, low, high, data.lakes, bank)
  postMessage(['heath', heath], [heath.buffer])
  const trees = oldGroves(H)
  postMessage(['trees', trees], trees.flatMap(buffersIn))
  const growth = waterside(data.lakes, streams, H, roads)
  postMessage(['growth', growth], buffersIn(growth))
  // The blocks of the cliffs stay here as well, for the trees that stand on them.
  const drawn = cragShapes(cliffs)
  postMessage(['cliffs', drawn], drawn.batches.flatMap(buffersIn))
  const stones = outcropStones(data.outcrops, H, roads, waterline(data.lakes, streams))
  postMessage(['stones', stones], [stones.buffer])
  const late = lateShapes(H, streams.shoreHeight)
  postMessage(['late', late], buffersIn(late))
  const tiles = groundTiles(heights, streams, data.infill, true), dim = Math.sqrt(heights.length)
  // The tiles themselves go over to the page, so note for the last part where their corners are.
  const beside = tiles.map(({ position }, tile) => besideGrid(position, tile, dim))
  postMessage(['tiles', tiles], buffersOf(tiles))
  // The trees of the survey come in a message of their own, and the page wants to plant them next.
  onmessage = ({ data: trees }) => {
    const rock = shoreRock(data.lakes), tracks = roadIndex(data.streets.filter(([line]) => woodlandRoad(line)))
    const open = openGround(data, tracks, cliffs, (x, z, margin) => shoreClearing(rock, x, z, margin), streams)
    const trodden = roadIndex([...data.roads, ...data.doorways]), field = cragField(cliffs, drawn.blocks)
    const stands = atOnce(surveyedTrees(new Uint16Array(trees), {
      crowded: noRoom(trodden, streams.shoreHeight, open), H: streams.shoreHeight, roads: trodden, drowned: streams.inPond,
      ground: rootGround(H, streams, cliffs, field, data.lakes, banks, high, low), foothold: (x, z) => field.foothold(x, z, H),
      clear: (x, z, r) => !trodden.blocked(x, z, null, r) && !open(x, z) && !streams.inside(x, z, .1),
    }))
    postMessage(['stands', stands], buffersIn(stands))
    // Grass grows along the town's own streets only, not along the paths that were added to them.
    const along = roadsideGrass(data.streets, streams.pondGround, roads), little = littleShapes()
    postMessage(['little', little], buffersIn(little))
    // While it plants the trees, the page sends the rest of the grass, and the paths and yards on which none may grow.
    onmessage = ({ data: [sown, ways, yards] }) => {
      const grass = cutGrass(sown, along, clearing(pathTiles(undefined, ways), streams.inPond, pavedGround(yards).paved, H, streams.pondGround))
      postMessage(['grass', grass], [grass, ...grass.tiles].flatMap(buffersIn))
      onmessage = spread(beside, dim)
    }
  }
}

// By now the page plants the trees. It tells where they stand, and the woods spread over the ground. This does
// not hold on to the plans above, so while the worker waits for the trees it takes up less memory.
const spread = (beside, dim) => ({ data: [rows, count, share, species, total, cover, greens] }) => {
  const near = groves(rows, count, share, species, total, cover, beside, dim, greens)
  postMessage(['groves', near], near.flatMap(buffersIn))
}
