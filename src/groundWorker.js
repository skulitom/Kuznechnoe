import './hypot.js'
import { sampler } from './paving.js'
import { roadIndex } from './roads.js'
import { channels } from './streams.js'
import { buffersOf, groundTiles } from './groundTiles.js'
import { bankShapes, cliffTop, highShapes, shoreGround, shoreShapes, wholeHeath } from './rockWork.js'
import { outcropStones } from './outcropStones.js'
import { oldGroves } from './oldTrees.js'
import { roadsideGrass } from './roadsideGrass.js'
import { buffersIn, waterline, waterside } from './waterside.js'

// In the order in which the page wants them. It waits for the first part, so send that alone.
onmessage = ({ data: [data, heights] }) => {
  const H = sampler(heights)
  const banks = bankShapes(H)
  postMessage(['banks', banks])
  const bank = shoreGround(H, data.lakes), low = shoreShapes(H, data.lakes, bank)
  postMessage(['shore', low])
  const top = cliffTop(data.crags, H), high = highShapes(H, top)
  postMessage(['high', high])
  const heath = wholeHeath(H, top, banks, low, high, data.lakes, bank)
  postMessage(['heath', heath], [heath.buffer])
  const trees = oldGroves(H)
  postMessage(['trees', trees], trees.flatMap(buffersIn))
  const roads = roadIndex(data.roads), streams = channels(data, H, roads)
  const growth = waterside(data.lakes, streams, H, roads)
  postMessage(['growth', growth], buffersIn(growth))
  const stones = outcropStones(data.outcrops, H, roads, waterline(data.lakes, streams))
  postMessage(['stones', stones], [stones.buffer])
  const tiles = groundTiles(heights, streams, data.infill)
  postMessage(['tiles', tiles], buffersOf(tiles))
  // Grass grows along the town's own streets only, not along the paths that were added to them.
  const grass = roadsideGrass(data.streets, streams.pondGround, roads)
  postMessage(['grass', grass], buffersIn(grass))
}
