import { cast } from './surfaces.js'

const around = .9 // metres searched on each side of something in flight
const stale = 400 // milliseconds before a door may have moved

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
  }
}
