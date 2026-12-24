import { cast } from './surfaces.js'

const around = .9 // metres searched on each side of something in flight
const stale = 400 // milliseconds before a door may have moved
const wide = .6 // metres across a column of `columns`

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
      const now = performance.now()
      if (!at || now - at.time > stale || Math.max(Math.abs(x - at.x), Math.abs(y - at.y), Math.abs(z - at.z)) + far > around) {
        const r = Math.max(around, far)
        at = { x, y, z, time: now, faces: surfaces.collect(x - r, y - r, z - r, x + r, y + r, z + r) }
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
      const at = (i, j) => {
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
