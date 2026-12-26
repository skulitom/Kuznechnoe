import * as T from 'three'
import { pineTracks } from './ridgeClearings.js'
import { flareEnd } from './shopApproaches.js'
import { gravelWidth, roadProfiles } from './roadSurface.js'
import { footpaths, pathLift } from './footpaths.js'
import { woodland } from './patches.js'
import { pathNetwork, junctionSurface, onMouths, trimJunctions } from './pathJunctions.js'
import { roadCorners, cornerSurface, onCorners, trimCorners } from './roadCorners.js'
import { wornEdges } from './wornEdges.js'
import { drape, roadSections, crossSection, pavementLevels } from './paving.js'
import { smoothTar, wornTar } from './southRoadPlan.js'
import { freshTar } from './novostroyekRoadPlan.js'

// Record the paths and exposed edges while laying each strip. Street builders
// share these batches and add their own forecourts before the junctions close.
export function townPaving({ areas, buildings }, H, Batch) {
  const pavementLevel = pavementLevels()
  const wooded = woodland(areas)
  const paths = pathNetwork(wooded)
  const walks = footpaths(wooded)
  const edges = wornEdges(buildings)
  for (const { width, line } of pineTracks) walks.add(line, width)
  // Each strip follows the sampled terrain and shares its UV distance across bends.
  function strip(batch, points, width, dy, color, repeat = 8, offset = 0) {
    const laid = width >= 1 && dy >= 0.034 && dy <= 0.09 && offset === 0
    const profile = laid && profiles.get(batch)
    const first = batch.vertices.length / 3
    const nominal = width
    if (laid && batch === gravel) width = gravelWidth(width)
    const sections = roadSections(points, Math.abs(offset) + width / 2)
    // Leave the specially shaded strips under the rail footbridge and
    // the wide school yard on their own materials.
    const foot = batch === footway && nominal <= 3.25 &&
      !points.some(([x, z]) => Math.abs(x - 274) < 15 && Math.abs(z + 104) < 14)
    if (!offset && (foot || (laid && batch === gravel && nominal < 2))) {
      walks.add(sections, nominal, batch === gravel)
      paths.add(sections, nominal, pathLift, 'foot')
      return
    }
    if (laid) {
      const surface = pathTypes.get(batch)
      // A paved walk is narrow enough for the gravel to spread over its end.
      const kind = surface === 'asphalt' ? (nominal < 2.4 ? undefined : 'hard') : surface && 'soft'
      dy = pavementLevel(points, width, dy, kind)
      // The third and fourth kinds of asphalt are rolled coats, smooth and cracked.
      // Their joints are drawn in the colour that the strip comes out in.
      const coat = batch === northRoad ? color === freshTar ? [0x82868a, 2] : color === smoothTar || color === wornTar ? [0x91908d, 2] : [0x8c8a87, 3] :
        [color, batch === asphalt ? 0 : batch === turnoff ? .85 : 1]
      if (surface && nominal <= 9) paths.add(sections, nominal, dy, surface, ...coat)
      // The smooth asphalt has its loose margin in a strip of its own, on the other roads it is part of the picture.
      if (surface) edges.strip(sections, width, dy, surface, batch === asphalt ? 0 : .6)
    }
    if (batch === roads && width > .4 && dy < .1) {
      const middle = offset ? sections.map(p => crossSection(p, offset)).map(([x, z]) => ({ x, z })) : sections
      edges.strip(middle, width, dy, 'margin', width)
    }
    let prev,
      s = 0
    const col = new T.Color(color)
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i],
        b = sections[i + 1],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz)
      const count = Math.ceil(len / 24)
      const parts = b.arc ? 3 : 1
      for (let j = i ? 1 : 0; j < count + parts; j++) {
        const t = Math.min(1, j / count)
        const normal =
          j === 0 ? a : j >= count ? b : { x: a.x + t * dx, z: a.z + t * dz, nx: -dz / len, nz: dx / len }
        // Keep the blue beach fence outside the inside shoulder of the bend.
        // Crop the U coordinate by the same amount so the wheel paths stay put.
        const inset =
          batch === northRoad && normal.x < -725 && normal.z < -1480 && normal.z > -1575
            ? 1.49 * Math.min(1, (-normal.z - 1480) / 42, (1575 + normal.z) / 20)
            : 0
        const end = (k) => {
          const [X, Z] = crossSection(normal, k, j === 0 ? 2 : Math.max(0, j - count))
          return [X, H(X, Z) + dy, Z]
        }
        const flare = batch === gardenLane ? Math.max(0, (s + t * len - 38) * 0.31) : 0
        const left = end(offset - width / 2 + inset - flare),
          right = end(offset + width / 2 + flare)
        const v = (s + t * len) / repeat
        if (j > count && normal.turn * offset >= width / 2) continue
        if (prev) {
          const edge = [
            [prev[0][0], prev[0][2], prev[3], prev[2]],
            [prev[1][0], prev[1][2], 1, prev[2]],
            [right[0], right[2], 1, v],
            [left[0], left[2], inset / width, v],
          ]
          if (j > count && Math.abs(offset) <= width / 2) edge.splice(normal.turn > 0 ? 2 : 3, 1)
          drape(batch, edge, dy, col, H)
        }
        prev = [left, right, v, inset / width]
      }
      s += len
    }
    if (profile) profile.record(first, batch.vertices.length / 3, width, s / repeat * (flareEnd(points) ? -1 : 1))
    // The low sand under a shortcut has a frayed edge too, but no wheel
    // profile or flared end. Keep it below the walk and out of the road index.
    else if (batch === roads && width >= 1 && dy > 0 && dy < .034 && !offset)
      profiles.get(roads).record(first, batch.vertices.length / 3, width, 0)
  }
  const roseRoad = new Batch(),
    forestLane = new Batch(),
    downhill = new Batch(),
    turnoff = new Batch(),
    footway = new Batch(),
    sandyPath = new Batch(),
    stationRoad = new Batch(),
    gardenLane = new Batch(),
    northRoad = new Batch(),
    asphalt = new Batch(),
    gravel = new Batch(),
    roads = new Batch(),
    yard = new Batch(),
    paint = new Batch()
  const apron = new Batch(Float64Array)
  const profiles = new Map([asphalt, gravel, roads].map(batch => [batch, roadProfiles()]))
  edges.collect(asphalt, H, 'asphalt')
  edges.collect(gravel, H, 'gravel')
  edges.collect(apron, H, 'slab')
  edges.collect(roads, H, 'margin')
  const pathTypes = new Map([
    [asphalt, 'asphalt'], [stationRoad, 'asphalt'], [gardenLane, 'asphalt'], [northRoad, 'asphalt'],
    [gravel, 'gravel'], [roseRoad, 'red'], [downhill, 'trail'], [turnoff, 'trail'],
    [forestLane, 'trail'], [footway, 'trail'], [sandyPath, 'trail'],
  ])

  return {
    strip, paths, walks, edges, profiles, apron, yard, paint, roads, asphalt, gravel,
    roseRoad, forestLane, downhill, turnoff, footway, sandyPath, stationRoad, gardenLane, northRoad,
  }
}

export function finishJunctions({ paths, edges }, { scene, H, Batch, assets, season, plants }) {
  // The last forecourts are laid by now, and hide the edges that they cover.
  const joins = paths.junctions(edges.paved, edges.yard)
  trimJunctions(joins, plants)
  const corners = roadCorners(paths.nodes.values(), edges.paved, paths.beside)
  trimCorners(corners, plants)
  edges.ends(paths.nodes.values())
  edges.draw({ scene, H, Batch, assets, season, plants })
  cornerSurface(corners, { scene, H, Batch, assets, season })
  junctionSurface(joins, { scene, H, Batch, assets, season })
  // How high loose ground lies on the soil where plants of the road edge can stand, and nothing on the roads and yards themselves.
  const rounded = onCorners(corners), worn = onMouths(joins)
  return (x, z) => rounded(x, z, -.1) || worn(x, z) > .1 ? undefined : edges.footing(x, z)
}
