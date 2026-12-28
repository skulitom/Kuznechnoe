import { Box3, Matrix4, Mesh, Sphere } from 'three'
import { courtyardSight } from './courtyardSight.js'
import { marketWalls } from './marketWalls.js'
import { flatSight } from './flatSight.js'
import { inHouse, wallAcross } from './solidHouses.js'
import { batchBox, batchReach } from './spatialBatches.js'

// How far the ground hides what lies behind it, in every direction from the walker and at
// every distance. The land is a grid of heights, so along each line of sight the steepest
// ground so far hides everything lower that comes after it.
//
// Only what is certain counts. A sector is as high as its lowest corner, over the whole width
// of the sector and as far to both sides as the walker may have moved since. From afar the
// ground is drawn with fewer points, so there the lowest of 8 and then of 16 m counts.
//
// A solid house works the same way. It stands on the ground, so whatever is behind it and below
// the line over its eaves is hidden, provided that its walls reach across the whole sector. Its
// own rooms, porches and balconies are never hidden by it, because one may look in at a door.
const sectors = 512, turn = sectors / (2 * Math.PI)
const slack = 2 // metres the walker may move before the answer is worked out again
const lift = .5 // and climb
const clear = slack + .6 // metres between the walker and a house before it counts
const farthest = 700 // metres. A house further away hides next to nothing
const rings = []
for (let d = 12; d < 3900; d += Math.max(4, d * .03)) rings.push(d)
// The last ring at this distance or before it, in steps of 4 m.
const ringAt = new Int16Array(1000)
for (let i = 0, k = -1; i < ringAt.length; i++) {
  while (rings[k + 1] <= 4 * i) k++
  ringAt[i] = k
}
const cos = new Float64Array(sectors + 1), sin = new Float64Array(sectors + 1)
for (let i = 0; i <= sectors; i++) {
  cos[i] = Math.cos(i / turn)
  sin[i] = Math.sin(i / turn)
}

// The lowest corner of each square of the grid, and of 2 by 2 and 4 by 4 of them.
function lowest(heights) {
  const dim = Math.sqrt(heights.length), grids = [{ low: heights, n: dim, scale: .25 }]
  let peak = -32768
  for (let level = 0; level < 3; level++) {
    const { low: from, n: wide, scale } = grids.at(-1), step = level ? 2 : 1, n = level ? wide >> 1 : wide - 1
    const low = new Int16Array(n * n)
    for (let j = 0, k = 0; j < n; j++) for (let i = 0, q = j * step * wide; i < n; i++, k++, q += step) {
      low[k] = Math.min(from[q], from[q + 1], from[q + wide], from[q + wide + 1])
      if (low[k] > peak) peak = low[k]
    }
    grids.push({ low, n, scale: scale / step })
  }
  grids.shift()
  return { grids, edge: 2 * (dim - 1), peak: peak * .01 }
}

function groundSlope(height, d, y) {
  const rise = height * .01 - y
  return rise / (rise > 0 ? d + slack : d - slack)
}

export function ridgeHorizon(heights, houses = []) {
  const { grids, edge, peak } = lowest(heights)
  const around = houses.map(({ ring, top }) => {
    const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length, z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length
    return { ring, top, x, z, radius: Math.max(...ring.map(p => Math.hypot(p[0] - x, p[1] - z))) }
  })
  // Notes which houses stand in each sector.
  function gather({ x, z, rays }) {
    for (const house of around) {
      const { ring, radius } = house, d = Math.hypot(house.x - x, house.z - z)
      // The walker may be inside, or go in at the door before the next answer.
      if (d > farthest + radius || d < radius + clear && inHouse(ring, x, z, clear)) continue
      const middle = Math.atan2(house.z - z, house.x - x)
      let low = 0, high = 0
      for (const [px, pz] of ring) {
        let a = Math.atan2(pz - z, px - x) - middle
        if (a > Math.PI) a -= 2 * Math.PI
        else if (a < -Math.PI) a += 2 * Math.PI
        if (a < low) low = a
        if (a > high) high = a
      }
      let first = Math.floor((middle + low) * turn), last = Math.floor((middle + high) * turn)
      // A wall must span the whole sector with room for the walker's
      // movement on both sides. Even the farthest corner needs at least
      // slack / distance radians to do so. Leave wraparound houses to
      // the exact wall test.
      if (high - low < Math.PI / 2) {
        const rim = slack / (d + radius)
        first = Math.ceil((middle + low + rim) * turn)
        last = Math.floor((middle + high - rim) * turn) - 1
      }
      for (let i = first; i <= last; i++) rays[i & sectors - 1].houses.push(house)
    }
  }
  // For each sector and ring the steepest ground or wall up to there. Nobody looks in all directions
  // at a time, so a sector is worked out when something in it is asked about. While the walker moves
  // on, a few of the next table are done in each frame, for the directions of the present one.
  // A quick turn may reveal many sectors but only a nearby street in each.
  // Keep how many rings were asked for and how far we have looked so far.
  const table = () => ({
    x: Infinity, y: 0, z: 0, buried: false, steep: new Float32Array(sectors * rings.length),
    rays: Array.from({ length: sectors }, () => ({ houses: [], walls: [], best: -Infinity, steepestWall: -Infinity, nextWall: Infinity, made: 0, wanted: 0 })),
  })
  let now = table(), next = table(), done = Infinity

  function begin({ x, y, z }) {
    const { low, n } = grids[0], i = Math.floor((x + edge) / 4), j = Math.floor((z + edge) / 4)
    // From below, as in a cellar, the ground hides nothing.
    Object.assign(next, { x, y: y + lift, z, buried: i >= 0 && j >= 0 && i < n && j < n && low[j * n + i] > -32768 && y < low[j * n + i] * .01 })
    for (const ray of next.rays) {
      ray.houses.length = ray.walls.length = 0
      ray.made = ray.wanted = 0
      ray.best = ray.steepestWall = -Infinity
      ray.nextWall = Infinity
    }
    if (houses.length) gather(next)
    done = 0
  }
  function work({ x, y, z, steep, rays }, sector, count) {
    const west = x + edge, north = z + edge, wide = slack + .1
    const c0 = cos[sector], s0 = sin[sector], c1 = cos[sector + 1], s1 = sin[sector + 1]
    // Keep the full precision slope and the walls beyond the last ring so
    // looking farther later gives the same result as looking there first.
    const ray = rays[sector], { walls } = ray
    let { best, steepestWall, nextWall } = ray
    if (!ray.made) for (const { ring, top } of ray.houses) {
      const wall = wallAcross(ring, x, z, c0, s0, c1, s1, wide), rise = top - y
      if (wall?.near > clear) {
        const slope = rise / (rise > 0 ? wall.far + slack : wall.near - slack)
        walls.push(wall.end, slope)
        nextWall = Math.min(nextWall, wall.end)
        if (slope > steepestWall) steepestWall = slope
      }
    }
    const left = Math.min(c0, c1), right = Math.max(c0, c1), top = Math.min(s0, s1), bottom = Math.max(s0, s1)
    for (let k = ray.made, at = sector * rings.length + k; k < count; k++, at++) {
      const d = rings[k], { low, n, scale } = grids[d < 150 ? 0 : d < 400 ? 1 : 2]
      // Once this rising line clears the highest ground, no later ring can
      // raise it. A taller wall further along must still get its turn.
      if (best >= 0 && best >= steepestWall && best * (d + slack) > peak - y) {
        steep.fill(best, at, (sector + 1) * rings.length)
        ray.made = rings.length
        return
      }
      // The lowest cell sets the slope. If even one cell falls below
      // the horizon, the rest of this patch cannot raise it.
      const i0 = Math.floor((west + d * left - wide) * scale), j0 = Math.floor((north + d * top - wide) * scale)
      if (i0 >= 0 && j0 >= 0 && i0 < n && j0 < n) {
        let least = low[j0 * n + i0]
        if (groundSlope(least, d, y) > best) {
          const i1 = Math.floor((west + d * right + wide) * scale), j1 = Math.floor((north + d * bottom + wide) * scale)
          if (i1 < n && j1 < n) {
            for (let j = j0; j <= j1; j++) {
              for (let q = j * n + i0, last = j * n + i1; q <= last; q++) least = Math.min(least, low[q])
            }
            best = Math.max(best, groundSlope(least, d, y))
          }
        }
      }
      // A house only starts screening things beyond its back wall.
      // Between houses no wall can change the answer.
      if (d >= nextWall) {
        nextWall = Infinity
        for (let i = 0; i < walls.length; i += 2) {
          if (walls[i] <= d) best = Math.max(best, walls[i + 1])
          else nextWall = Math.min(nextWall, walls[i])
        }
      }
      steep[at] = best
    }
    ray.made = count
    ray.nextWall = nextWall
    ray.best = best
    ray.steepestWall = steepestWall
  }
  // What is hidden from one height is hidden from anywhere below it too.
  const holds = (table, eye) => eye.y <= table.y && Math.hypot(eye.x - table.x, eye.z - table.z) <= slack

  // Returns whether the answers have changed.
  function update(eye) {
    if (!holds(now, eye)) {
      if (done > sectors || !holds(next, eye)) begin(eye)
      // The rest is worked out when it is asked for.
      done = sectors
    } else for (let left = 24; done < sectors && left; done++) if (now.rays[done].wanted) {
      work(next, done, now.rays[done].wanted)
      left--
    }
    if (done < sectors) return false
    if (done === sectors) {
      done = Infinity;
      [now, next] = [next, now]
      return true
    }
    // Begin well before the old answers run out.
    if (Math.hypot(eye.x - now.x, eye.z - now.z) > slack / 2 || eye.y > now.y - .4 * lift || eye.y < now.y - 4 * lift) begin(eye)
    return false
  }

  function hidden({ min, max }) {
    if (now.buried) return false
    const { x, y, z, steep, rays } = now
    const west = min.x - x, east = max.x - x, north = min.z - z, south = max.z - z
    const near = Math.hypot(Math.max(west, 0, -east), Math.max(north, 0, -south)) - slack
    const ring = ringAt[Math.min(ringAt.length - 1, near / 4 | 0)]
    if (near < rings[0] || ring < 0) return false
    const rise = max.y - y
    const slope = rise / (rise > 0 ? near : Math.hypot(Math.max(-west, east), Math.max(-north, south)) + slack)
    // Only the two outer corners set the angular span. To the east or
    // west they are on opposite edges in z. Across the north-south axis
    // they both lie on the nearer edge.
    const closer = north > 0 ? north : south
    const low = west >= 0 ? north : east <= 0 ? south : closer
    const high = west >= 0 ? south : east <= 0 ? north : closer
    const middle = Math.atan2(north + south, west + east)
    let left = Math.atan2(low, low > 0 ? east : west) - middle
    let right = Math.atan2(high, high > 0 ? west : east) - middle
    // A westward box may straddle the jump from pi to minus pi.
    if (left > Math.PI) left -= 2 * Math.PI
    if (right < -Math.PI) right += 2 * Math.PI
    for (let i = Math.floor((middle + left) * turn), last = Math.floor((middle + right) * turn); i <= last; i++) {
      const sector = i & sectors - 1, ray = rays[sector]
      if (ray.made <= ring) work(now, sector, ring + 1)
      if (ray.wanted <= ring) ray.wanted = ring + 1
      if (steep[sector * rings.length + ring] <= slope) return false
    }
    return true
  }
  return { update, hidden, get x() { return now.x }, get z() { return now.z } }
}

// Snapshot individual outdoor shapes before the flat is furnished or
// players and their belongings join the scene. Groups can gain children.
export function exteriorScenery(scene) {
  const exterior = new WeakSet()
  function visit(object) {
    if (object.isCamera || object.userData.alive || object.userData.loose) return
    if ((object.isMesh || object.isLine || object.isPoints) && !object.material.userData?.cabin) exterior.add(object)
    for (const child of object.children) visit(child)
  }
  visit(scene)
  return exterior
}

export function ridgeCulling(scene, renderer, sun, heights, houses, exterior) {
  const horizon = ridgeHorizon(heights, houses), identity = new Matrix4()
  const shadow = sun.shadow.getFrustum(), flat = flatSight(), court = courtyardSight(), shop = marketWalls()
  let active = false, revision = 0, x, z, height, zoom, camera, shopCamera
  // For each batch: how it is tested against the view, how far it can be seen, and what was
  // found out for the present place of the walker.
  const tests = [], reaches = [], found = []
  function inSight(frustum) {
    const i = this.hillAt, state = found[i]
    // Only the walk uses this eye. The sun, lake reflections and the
    // one-pixel sight ray still get their own complete view.
    const walking = active && frustum !== shadow && !renderer.getRenderTarget()
    // What is hidden stays hidden until the walker has moved on.
    if (walking && state === -revision && this.matrixWorld.equals(identity)) return false
    if (!tests[i].call(this, frustum)) return false
    if (!walking || state === revision) return true
    const box = batchBox(this), reach = reaches[i]
    const visible = !(reach && beyond(box, reach(height, zoom))) && !shop.hidden(box) && !court.hidden(box) && !flat.hidden(box) && !horizon.hidden(box)
    found[i] = visible ? revision : -revision
    return visible || !this.matrixWorld.equals(identity)
  }
  scene.traverse(mesh => {
    if (!batchBox(mesh) || mesh.matrixAutoUpdate) return
    // cullCells may have split an outdoor mesh into smaller pieces since.
    if (exterior?.has(mesh.parent) && mesh.parent.geometry.attributes.position === mesh.geometry.attributes.position) exterior.add(mesh)
    mesh.hillAt = tests.length
    tests.push(mesh.intersectsFrustum)
    reaches.push(batchReach(mesh) ?? (renderer.software && mesh.material.userData?.softwareReach))
    found.push(0)
    mesh.intersectsFrustum = inSight
  })
  // The eye may have moved by the slack since this was last asked.
  function beyond({ min, max }, reach) {
    const dx = Math.max(0, min.x - x, x - max.x), dz = Math.max(0, min.z - z, z - max.z)
    return Math.hypot(dx, dz) > reach + 2 * slack
  }
  // Shelves and stock arrive after the outdoor batches were indexed.
  // Test the same bounds as Three's ordinary frustum check, in world
  // space. Never guess the extent of a custom or unbounded draw.
  const sphere = new Sphere(), bounds = new Box3()
  const behindWalls = {
    has(mesh) {
      if (!mesh.frustumCulled || mesh.intersectsFrustum !== Mesh.prototype.intersectsFrustum) return false
      const local = mesh.boundingSphere === undefined ? mesh.geometry.boundingSphere : mesh.boundingSphere
      if (!local || local.isEmpty()) return false
      return flat.hidden(sphere.copy(local).applyMatrix4(mesh.matrixWorld).getBoundingBox(bounds))
    },
  }
  // The renderer asks this for whatever stands still. The answer holds until the revision changes.
  const land = {
    get revision() { return active && !renderer.getRenderTarget() ? revision : 0 },
    hiddenScenery(eye) {
      if (!exterior || !active || renderer.getRenderTarget()) return null
      if (shopCamera && eye === shopCamera && shop.closed(eye)) return exterior
      if (!flat.active || eye !== camera) return null
      return flat.closed(camera) ? exterior : behindWalls
    },
    hidden(box, mesh) {
      const reach = reaches[mesh.hillAt]
      return !!reach && beyond(box, reach(height, zoom)) || shop.hidden(box) || court.hidden(box) || flat.hidden(box) || horizon.hidden(box)
    },
  }
  return Object.assign((eye, tall = 0, closer = 1, inside = null, market = null) => {
    active = !!eye
    camera = inside
    shopCamera = market
    if (!active) return
    const zoomed = tall !== height || closer !== zoom, changed = flat.update(eye, inside)
    const moved = court.update(eye), pastShop = shop.update(eye, market)
    if (!horizon.update(eye) && !zoomed && !changed && !moved && !pastShop) return
    revision++
    height = tall
    zoom = closer
    x = horizon.x
    z = horizon.z
  }, { land })
}
