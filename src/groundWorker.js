import { sampler } from './paving.js'
import { roadIndex } from './roads.js'
import { channels } from './streams.js'
import { buffersOf, groundTiles } from './groundTiles.js'
import { bankShapes, openHeath, rockBuffers } from './rockWork.js'

// In the order in which the page wants them.
onmessage = ({ data: [data, heights] }) => {
  const H = sampler(heights)
  const banks = bankShapes(H)
  postMessage(['banks', banks], rockBuffers(banks))
  const heath = openHeath(H)
  postMessage(['heath', heath], [heath.buffer])
  const streams = channels(data, H, roadIndex(data.roads))
  const tiles = groundTiles(heights, streams, data.infill)
  postMessage(['tiles', tiles], buffersOf(tiles))
}
