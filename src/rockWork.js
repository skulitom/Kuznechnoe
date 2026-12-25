import { pineDistance } from './eastRidge.js'
import { browSite, scarpFaces } from './churchScarp.js'
import { climbFaces } from './climbPlan.js'
import { ridge, ruinsFloor, ruinsZone } from './forestPlan.js'
import { heath } from './heath.js'
import { hikeHeath } from './hikePlan.js'
import { lakeHeath } from './lakeWoods.js'
import { hillRock } from './lookout.js'
import { loversFaces, loversSites } from './loversRockPlan.js'
import { outcropBuffers, outcropLevel, outcrops, outcropShape } from './outcropShape.js'
import { planCoordinates } from './plazas.js'
import { pathDistance, sandDistance } from './ridgeClearings.js'
import { rise } from './ridgeShapes.js'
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
export const cliffTop = (plan, H) => (x, z) => plan.level(x, z, H(x, z))
export const highShapes = (H, top) => highSites(H).map(site => outcropShape(site, top))

// The rock in the woods beside the town: the bank of the lookout, the ledges behind the school, the ruins and the ridge.
export const ridgeLevel = (hill, school) => (x, z, base) => {
  if (z < schoolSide) return school(x, z, base)
  if (ruinsZone(x, z)) return ruinsFloor(x, z, base)
  if (z < -7) return hill(x, z, base)
  if (x < 1064 || x > 1154 || z > 180) return base
  const [u, v] = planCoordinates(ridge, x, z)
  return Math.abs(u) > ridge.rx || Math.abs(v) > ridge.rz ? base : base + Math.max(0, rise(u, v))
}
// What the roots of a tree find, on the rocks as well. Those of the cliffs hold on to the ledges that are drawn, so that
// no trunk is stuck in a block. `onRock` knows the other rocks.
export const rootLevel = (streams, ridges, crags, cliffRock, onRock) => (x, z) =>
  onRock(x, z, (crags.front(x, z) ? cliffRock : crags).level(x, z, ridges(x, z, streams.treeGround(x, z))))
// The same for the worker, from nothing but shapes.
export function rootGround(H, streams, crags, cliffRock, lakes, banks, high, low) {
  const levels = (sites, shapes) => sites.map((site, i) => outcropLevel(site, shapes[i]))
  const sites = [...highSites(H), ...shoreSites(H, lakes)]
  return rootLevel(streams, ridgeLevel(...levels([hillRock, schoolSite], banks)), crags, cliffRock, outcrops(sites, levels(sites, [...high, ...low])))
}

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
