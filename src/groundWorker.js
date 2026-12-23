import { sampler } from './paving.js'
import { roadIndex } from './roads.js'
import { channels } from './streams.js'
import { buffersOf, groundTiles } from './groundTiles.js'

onmessage = ({ data: [data, heights] }) => {
  const streams = channels(data, sampler(heights), roadIndex(data.roads))
  const tiles = groundTiles(heights, streams, data.infill)
  postMessage(tiles, buffersOf(tiles))
}
