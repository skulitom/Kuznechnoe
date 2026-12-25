import * as T from 'three'
import { outcrop, rockRoots } from './outcrop.js'
import { outcrops } from './outcropShape.js'
import { woodland } from './undergrowth.js'
import { pineSprays } from './bogForest.js'
import { rockPine } from './loversRock.js'
import { shoreBirches, shoreClearing, shorePines, shoreRock as plan, shoreSites } from './shoreRockPlan.js'

const { sin, cos } = Math
const V = (...p) => new T.Vector3(...p)

// `H` is the ground with the shoreline cut into it, `raw` the survey behind it. `shapes`
// hold the ledges when the worker has already shaped them.
export function shoreRock(scene, { lakes, H, raw, season, overcast, assets, plants, shapes = [] }) {
  const rock = plan(lakes)
  if (!rock) return { sites: [], level: (x, z, y) => y, faces() {}, clearing: () => false }
  const clearing = (x, z, margin) => shoreClearing(rock, x, z, margin)
  const sites = shoreSites(raw, lakes), level = outcrops(sites, sites.map((site, i) => outcrop(scene, site, H, season, assets, shapes[i])))
  const floor = (x, z) => level(x, z, H(x, z))

  // The older planting along this bank stood on soil. Leave the open rock clear of it.
  plants.trees = plants.trees.filter(([x, z, , , , crowns]) => crowns || !clearing(x, z, 0.8))
  for (const [rows, stride, margin] of [[plants.shrubs, 8, 0.6], [plants.grass, 4, 0], [plants.meadow, 4, 0]]) {
    let kept = 0
    for (let i = 0; i < rows.length; i += stride) {
      if (clearing(rows[i], rows[i + 2], margin)) continue
      if (kept !== i) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
      kept += stride
    }
    rows.length = kept
  }

  let seed = 415027
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { tree, wood, finish } = woodland(scene, H, assets, plants, rand, floor)
  const needles = [], spray = (x, y, z, size) => needles.push([x, y, z, size])
  const [edge, ...others] = shorePines
  for (const pine of others) rockPine(pine, floor, tree, wood, spray, rand)

  // The old pine at the edge leans out over the water. Its stem turns twice and parts in two.
  {
    const [x, z, h, r] = edge, base = V(x, floor(x, z) - 0.15, z)
    const stem = (from, count, step, thick, heading, bark) => {
      const joints = [from]
      let at = from
      for (let i = 0; i < count; i++) {
        const t = i / count, a = heading + 0.9 * sin(i * 0.8)
        const next = at.clone().add(V(cos(a) * step * 0.34, step * (0.93 - 0.15 * sin(i)), sin(a) * step * 0.34))
        wood(at, next, thick * (1 - 0.7 * t), thick * (1 - (0.7 * (i + 1)) / count), bark(t))
        joints.push((at = next))
      }
      return joints
    }
    const lower = stem(base, 8, h * 0.075, r, -1.75, (t) => (t < 0.4 ? 0x5d4b3e : 0x8a5a41))
    plants.posts?.push(lower[1].x, lower[8].y, lower[1].z, r + .1)
    const upper = [stem(lower.at(-1), 7, h * 0.07, r * 0.5, -2.7, () => 0xa9673f), stem(lower.at(-1), 6, h * 0.08, r * 0.42, 0.2, () => 0xa9673f)]
    for (const [n, joints] of [lower, ...upper].entries())
      for (let i = n ? 1 : 4; i < joints.length; i++) for (let j = 0; j < (n ? 3 : 1); j++) {
        const a = 2.4 * (i * 3 + j) + n, reach = h * (0.1 + 0.13 * rand()), from = joints[i]
        const elbow = from.clone().add(V(cos(a) * reach * 0.6, 0.16 - 0.3 * rand(), sin(a) * reach * 0.6))
        const tip = elbow.clone().add(V(cos(a + 0.7) * reach * 0.5, 0.05 + 0.3 * rand(), sin(a + 0.7) * reach * 0.5))
        wood(from, elbow, r * 0.17, r * 0.1, 0x7a5642)
        wood(elbow, tip, r * 0.1, 0.008, 0x6d5140)
        if (!n) continue
        spray(tip.x, tip.y, tip.z, 0.75 + 0.5 * rand())
        spray(elbow.x, elbow.y + 0.12, elbow.z, 0.5 + 0.3 * rand())
      }
  }
  pineSprays(scene, needles, season, overcast, rand)
  finish()
  rockRoots(scene, shorePines.filter((p) => p[2] > 3).map(([x, z, , r]) => [x, z, Math.max(0.1, r)]), floor, assets)
  for (const [x, z, h] of shoreBirches) {
    const lift = floor(x, z) - H(x, z) - 0.05
    if (lift < 0.45) plants.trees.push([x, z, h, h > 3.5 ? 0 : 1, Math.max(0, lift)])
    else for (let i = 0; i < 3; i++) plants.shrubs.push(x + (rand() - 0.5) * 0.7, floor(x, z) - 0.05, z + (rand() - 0.5) * 0.7, h * (0.5 + 0.3 * rand()), 5, rand(), rand(), rand())
  }
  // Grass and bilberry hold on where soil has gathered against the back of a ledge.
  for (let i = 0; i < 2600; i++) {
    const x = -836 + 98 * rand(), z = -1292 + 30 * rand(), h = 0.14 + 0.26 * rand(), bare = rock.bare(x, z)
    if (rock.shore(x, z) < 1 || bare < -2.4) continue
    const y = floor(x, z), over = y - H(x, z)
    const hollow = (floor(x + 0.4, z) + floor(x - 0.4, z) + floor(x, z + 0.4) + floor(x, z - 0.4)) / 4 - y
    if (over > 0.05 && hollow < 0.07) continue
    if (h > 0.3) plants.grass.push(x, y - 0.03, z, h)
    else plants.meadow.push(x, y - 0.02, z, h)
  }
  return { level, sites, faces: level.faces, clearing }
}
