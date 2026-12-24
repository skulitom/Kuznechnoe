import { pineDistance } from './eastRidge.js'
import { browSite, scarpFaces } from './churchScarp.js'
import { climbFaces } from './climbPlan.js'
import { cragPlan } from './cragPlan.js'
import { heath } from './heath.js'
import { hikeHeath } from './hikePlan.js'
import { lakeHeath } from './lakeWoods.js'
import { hillRock } from './lookout.js'
import { loversFaces, loversSites } from './loversRockPlan.js'
import { outcropBuffers, outcropLevel, outcropShape } from './outcropShape.js'
import { pathDistance, sandDistance } from './ridgeClearings.js'
import { schoolSite } from './schoolLedges.js'
import { ratnoyeEdge } from './shoreline.js'
import { okunovka, shoreSites } from './shoreRockPlan.js'
import { ledgeFaces } from './waterTowerPlan.js'

// Rock and low growth that depend on nothing but the shape of the land. The
// worker that shapes the ground does these first, while the page goes on. The
// page does them itself if it has no worker.
const hollowHeath = {
  box: [1668, 246, 1852, 419],
  keep: (x, z) => pineDistance(x, z) > -1 && pathDistance(x, z) > 1.9 && sandDistance(x, z) > 0.7,
  open: 0.075,
  bare: true,
}

// The bank of the lookout and the ledges behind the school, which begin north of this line.
export const schoolSide = -505
// The ledges on the south shore of Okunovka stand on ground that slopes to the water.
export function shoreGround(H, lakes) {
  const shore = okunovka(lakes) && ratnoyeEdge(lakes, H, () => {})
  return (x, z) => { const y = H(x, z); return shore?.sample(x, z, y)?.y ?? y }
}
export const bankShapes = H => [hillRock, schoolSite].map(site => outcropShape(site, H))
export const shoreShapes = (H, lakes, bank = shoreGround(H, lakes)) => shoreSites(H, lakes).map(site => outcropShape(site, bank))
// Each wood starts its own row of random numbers.
export const openHeath = H => [[hollowHeath], [hikeHeath], lakeHeath].flatMap(sites => heath(sites, null, H))
export const rockBuffers = shapes => shapes.flatMap(outcropBuffers)

export const cragFaces = (crags, H) => [...(crags ?? []), ...scarpFaces(H), ...ledgeFaces, ...loversFaces(H), ...climbFaces(H)]
// The rock above the church and Lovers' Rock stand on top of the cliffs.
export const highSites = H => [browSite, ...loversSites(H)]
export const cliffTop = (crags, H) => {
  const plan = cragPlan(cragFaces(crags, H), H)
  return (x, z) => plan.level(x, z, H(x, z))
}
export const highShapes = (H, top) => highSites(H).map(site => outcropShape(site, top))

// All heath in the order of the page, on the rocks as well.
export function wholeHeath(H, top, banks, low, high, lakes, bank = shoreGround(H, lakes)) {
  const sites = highSites(H), [brow, ...lovers] = sites.map((site, i) => outcropLevel(site, high[i]))
  const [hill, school] = [hillRock, schoolSite].map((site, i) => outcropLevel(site, banks[i]))
  const shore = shoreSites(H, lakes), ledges = shore.map((site, i) => outcropLevel(site, low[i]))
  return Float64Array.from([
    ...heath([hillRock, schoolSite], (x, z, base) => (z < schoolSide ? school : hill)(x, z, base), H),
    ...heath([browSite], brow, top), ...openHeath(H),
    ...heath(sites.slice(1), (x, z, base) => lovers.reduce((y, level) => level(x, z, y), base), top),
    ...heath(shore, (x, z, base) => ledges.reduce((y, level) => level(x, z, y), base), bank),
  ])
}
