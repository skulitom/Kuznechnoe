import { pineDistance } from './eastRidge.js'
import { heath } from './heath.js'
import { hikeHeath } from './hikePlan.js'
import { lakeHeath } from './lakeWoods.js'
import { hillRock } from './lookout.js'
import { outcropBuffers, outcropShape } from './outcropShape.js'
import { pathDistance, sandDistance } from './ridgeClearings.js'
import { schoolSite } from './schoolLedges.js'

// Rock and low growth that depend on nothing but the shape of the land. The
// worker that shapes the ground does these first, while the page goes on. The
// page does them itself if it has no worker.
const hollowHeath = {
  box: [1668, 246, 1852, 419],
  keep: (x, z) => pineDistance(x, z) > -1 && pathDistance(x, z) > 1.9 && sandDistance(x, z) > 0.7,
  open: 0.075,
  bare: true,
}

// The bank of the lookout and the ledges behind the school.
export const bankShapes = H => [hillRock, schoolSite].map(site => outcropShape(site, H))
// Each wood starts its own row of random numbers.
export const openHeath = H => Float64Array.from([[hollowHeath], [hikeHeath], lakeHeath].flatMap(sites => heath(sites, null, H)))
export const rockBuffers = shapes => shapes.flatMap(outcropBuffers)
