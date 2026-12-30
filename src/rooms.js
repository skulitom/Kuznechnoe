import { cast } from './surfaces.js'

const stale = 400 // milliseconds before a door may have moved
const wide = .6 // metres across a column of `columns`

function contains(box, x, y, z) {
  return x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1 && z >= box.z0 && z <= box.z1 &&
    (!box.crosses || box.crosses(x, y, z))
}

// The enclosing box of a diagonal reach can include most of a display.
// Keep only boxes whose padded projections cross the line in all three
// planes. Any two points inside this region can share the same faces.
function corridor(x, y, z, dx, dy, dz, pad) {
  if (!dx && !dy || !dy && !dz || !dx && !dz) return
  const ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz)
  return (x0, y0, z0, x1 = x0, y1 = y0, z1 = z0) => {
    // Doubled centre relative to the ray, and doubled half extents.
    const u = x0 + x1 - 2 * x, v = y0 + y1 - 2 * y, w = z0 + z1 - 2 * z
    const a = x1 - x0 + 2 * pad, b = y1 - y0 + 2 * pad, c = z1 - z0 + 2 * pad
    return Math.abs(u * dy - v * dx) <= a * ay + b * ax &&
      Math.abs(u * dz - w * dx) <= a * az + c * ax &&
      Math.abs(v * dz - w * dy) <= b * az + c * ay
  }
}

// People walk around a shelf, but something thrown should land on it. Look
// for the drawn walls, counters and steps around each thing in the air.
export function drawnRooms(surfaces) {
  const sets = new WeakMap()
  return {
    get ready() { return !!surfaces.ready },
    // The nearest face along a line, null if nothing is there, and undefined
    // while the town is still being measured.
    touch(item, x, y, z, dx, dy, dz, far) {
      if (!surfaces.ready) return
      let at = sets.get(item)
      const now = performance.now(), u = x + dx * far, v = y + dy * far, w = z + dz * far
      if (!at || at.revision !== surfaces.revision || now - at.time > stale || !contains(at, x, y, z) || !contains(at, u, v, w)) {
        // A long probe, like the six metres below broken glass, needs only
        // the faces along that line. For short hops keep room for the next
        // few rays, less among furniture where each extra face costs a test.
        const pad = far > .75 ? .02 : at?.faces.count > 128 ? .25 : .55
        const x0 = Math.min(x, u) - pad, y0 = Math.min(y, v) - pad, z0 = Math.min(z, w) - pad
        const x1 = Math.max(x, u) + pad, y1 = Math.max(y, v) + pad, z1 = Math.max(z, w) + pad
        const crosses = far > .75 ? corridor(x, y, z, dx, dy, dz, pad) : undefined
        const faces = surfaces.collect(x0, y0, z0, x1, y1, z1, true, true, null, false, crosses)
        at = { x0, y0, z0, x1, y1, z1, time: now, revision: surfaces.revision, crosses, faces }
        sets.set(item, at)
      }
      return cast(at.faces, x, y, z, dx, dy, dz, far) ?? null
    },
    // Heights of whatever lies under a point, for a lot of paper at once.
    below(x, y, z, reach, depth) {
      if (!surfaces.ready) return
      const { data, count } = surfaces.collect(x - reach, y - depth, z - reach, x + reach, y + .02, z + reach)
      const size = data.length / count, level = []
      for (let i = 0; i < count; i++) if (Math.abs(data[i * size + 19]) > .4) level.push(i)
      const flat = new Float32Array(level.length * size)
      level.forEach((i, n) => flat.set(data.subarray(i * size, (i + 1) * size), n * size))
      return (a, b, from = y) => cast({ data: flat, count: level.length }, a, from, b, 0, -1, 0, depth)?.y
    },
    // The same for things that fly some way first. A furnished room has a hundred
    // thousand faces, so they are gathered in narrow columns, each when it is needed.
    columns(low, high) {
      if (!surfaces.ready) return
      const kept = new Map()
      let revision = surfaces.revision
      const at = (i, j) => {
        if (revision !== surfaces.revision) {
          kept.clear()
          revision = surfaces.revision
        }
        const key = i + ' ' + j
        let faces = kept.get(key)
        if (!faces) kept.set(key, faces = surfaces.collect(i * wide, low, j * wide, (i + 1) * wide, high, (j + 1) * wide))
        return faces
      }
      return {
        gather: (x, z) => void at(Math.floor(x / wide), Math.floor(z / wide)),
        // The height of whatever lies under a point.
        down: (x, y, z) => cast(at(Math.floor(x / wide), Math.floor(z / wide)), x, y, z, 0, -1, 0, y - low)?.y,
        // How far a straight line gets.
        along(x, y, z, dx, dy, dz, far) {
          for (let t = 0; t < far;) {
            const i = Math.floor((x + dx * (t + 1e-4)) / wide), j = Math.floor((z + dz * (t + 1e-4)) / wide)
            const out = Math.min(far, dx ? ((i + (dx > 0 ? 1 : 0)) * wide - x) / dx : far, dz ? ((j + (dz > 0 ? 1 : 0)) * wide - z) / dz : far)
            const hit = cast(at(i, j), x, y, z, dx, dy, dz, out + .001)
            if (hit) return hit.distance
            t = Math.max(out, t + .001)
          }
        },
      }
    },
  }
}

// What something small meets on a short way through the air: the nearest of the faces you see, or
// whatever is solid without them, like a pane of glass, and all of it until the town is measured.
// `solid` then only answers yes or no, so the wall faces away from where most of it is around.
export function meets(touch, solid, item, x, y, z, dx, dy, dz, far) {
  let hit = touch?.(item, x, y, z, dx, dy, dz, far)
  const seen = hit !== undefined, flat = Math.hypot(dx, dz)
  // It is wider than a line, and does not slip through between the boards of a fence.
  if (seen && flat > .3 && !(hit?.ny <= .5)) for (const side of [-.05, .05]) {
    const l = Math.hypot(far, side), other = touch(item, x, y, z, (dx * far - dz / flat * side) / l, dy * far / l, (dz * far + dx / flat * side) / l, l)
    if (other?.ny <= .5 && other.nx * dx + other.ny * dy + other.nz * dz < -.3 && !(hit?.distance < other.distance)) hit = other
  }
  const a = x + dx * far, b = y + dy * far, c = z + dz * far
  // Where the ground ends at a wall, the wall comes first.
  if (hit?.ny <= .5 || !solid(a, b, c, seen)) return hit
  let distance = 0
  for (let i = 0, step = far / 2; i < 9; i++, step /= 2) {
    const t = distance + step
    if (!solid(x + dx * t, y + dy * t, z + dz * t, seen)) distance = t
  }
  // Nothing in the way at the height it comes from: a roof or a ceiling.
  if (Math.abs(dy) > .01 && !solid(a, y, c, seen)) return hit ?? { distance, y: y + dy * distance, nx: 0, ny: -Math.sign(dy), nz: 0, roof: true }
  let nx = 0, nz = 0
  for (let i = 0; i < 32; i++) {
    const u = Math.cos(i * Math.PI / 16), v = Math.sin(i * Math.PI / 16)
    if (solid(x + u * (far + .06), b, z + v * (far + .06), seen)) {
      nx -= u
      nz -= v
    }
  }
  const l = Math.hypot(nx, nz)
  // With as much on all sides it goes back where it came from.
  return l > .5 ? { distance, nx: nx / l, ny: 0, nz: nz / l } : { distance, nx: -dx, ny: Math.min(0, -dy), nz: -dz }
}
// Send it off again. `back` is how much is left of the speed into the wall, `on` of that along it.
export function rebound(p, { nx, ny, nz }, back, on = 1) {
  const into = Math.min(0, p.vx * nx + p.vy * ny + p.vz * nz), out = -into * (on + back)
  p.vx = on * p.vx + out * nx
  p.vy = on * p.vy + out * ny
  p.vz = on * p.vz + out * nz
}
// Where the right hand lets go, a little below the eyes. With something in between it is the middle
// of the body, so that nothing starts on the other side of a wall.
export function hand(touch, solid, { x, y, z, yaw }) {
  const dx = Math.cos(yaw) * .17 - Math.sin(yaw) * .42, dz = -Math.sin(yaw) * .17 - Math.cos(yaw) * .42, far = Math.hypot(dx, dz)
  return meets(touch, solid, {}, x, y - .16, z, dx / far, 0, dz / far, far + .05) ? { x, y: y - .16, z } : { x: x + dx, y: y - .16, z: z + dz }
}
// One step of something small through the air. It comes back from walls and ceilings with `back` of
// its speed, or without that they are what it returns. Otherwise that is whatever it comes down on
// at `y`, if anything: the ground, a roof, or a shelf that you see.
export function fall(p, h, size, player, touch, back, solid = player.snowBlocked) {
  const room = (x, y, z) => player.room?.(x, y, z), here = room(p.x, p.y, p.z), high = p.y + .06
  const speed = Math.hypot(p.vx, p.vy, p.vz) || 1e-9, dx = p.vx / speed, dy = p.vy / speed, dz = p.vz / speed
  // In a room there is nothing but what you see, except for the glass on the way in or out.
  const blocked = (x, y, z, seen) => !(seen && here && room(x, y, z)) && solid(x, y, z, seen)
  // From a little behind, so that nothing that it touches already is missed.
  const hit = meets(touch, blocked, p, p.x - dx * .04, p.y - dy * .04, p.z - dz * .04, dx, dy, dz, .04 + speed * h + size)
  const wall = hit?.ny <= .5, go = wall ? Math.max(0, Math.min(h, (hit.distance - .04 - size) / speed)) : h
  p.x += p.vx * go
  // Along an upright wall it goes on falling.
  p.y += p.vy * (p.vy < 0 && Math.abs(hit?.ny) < .1 ? h : go)
  p.z += p.vz * go
  if (wall) {
    if (back === undefined) return hit
    rebound(p, hit, back)
  }
  if (p.vy > 0) return
  const under = meets(touch, blocked, p, p.x, high, p.z, 0, -1, 0, high - p.y + size), seen = under !== undefined && !under?.roof
  const at = room(p.x, p.y, p.z) ?? here, ground = at?.floor ?? (seen && player.soil || player.surface)(p.x, p.z)
  const top = [hit, under].find(face => face?.ny > .5 && face.y > ground)
  if (top || p.y <= ground + size) return { ny: 1, y: top?.y ?? ground, roof: top?.roof, seen: seen || !!at }
}
