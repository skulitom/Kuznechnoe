import { seat } from './railTrack.js'
import { platformWays } from './stationPlan.js'

// Count every rail meeting at the point, including the two halves of a
// through way at a turnout. A lone leg gives the direction back up the siding.
export function sidingEnds(rails) {
  const ends = new Map()
  function leg([x, z], [X, Z], main, ref) {
    if (x === X && z === Z) return
    const key = x + ',' + z
    if (main || ends.has(key) || Math.max(Math.abs(x), Math.abs(z)) >= 2800) {
      ends.set(key, null)
      return
    }
    const length = Math.hypot(X - x, Z - z)
    ends.set(key, { x, z, dx: (X - x) / length, dz: (Z - z) / length, ref })
  }
  for (const [line, platform, main, ref] of rails) {
    if (platform || platformWays.has(ref)) continue
    for (let i = 1; i < line.length; i++) {
      leg(line[i - 1], line[i], main, ref)
      leg(line[i], line[i - 1], main, ref)
    }
  }
  return [...ends.values()].filter(Boolean)
}

export function bufferStops({ rails, H, frame, rod, solid, plants }) {
  for (const { x, z, dx, dz } of sidingEnds(rails)) {
    // Work from the rail heads. Each shoe follows the grade, but the
    // striking face stays upright a metre above the steel.
    const head = u => seat({ x: x + dx * u, z: z + dz * u, nx: dz, nz: -dx }, H) + .21
    const beam = .58, y = head(beam) + 1.04
    const front = 1.87, shoes = [.24, front].map(u => [u, head(u) - y])
    const { local, box } = frame(x, y, z, Math.atan2(dz, dx))
    function post(u, h, w, r) {
      const p = local(u, h, w)
      plants.posts.push(p.x, p.y, p.z, r)
    }
    box(beam, 0, 0, .24, .32, 2.94, 0x90392c)
    box(beam + .15, 0, 0, .07, .29, .46, 0x413a34)
    for (let i = -3; i <= 3; i++) post(beam, .16, i * .44, .17)
    for (const side of [-1, 1]) {
      const w = side * .76
      for (const [u, foot] of shoes) {
        box(u, foot, w, .44, .215, .21, 0x573c2e)
        rod(local(u, foot + .06, w), local(beam, -.08, w), .086, 0x493c33)
        post(u, foot + .11, w, .12)
        if (u === front) for (const t of [.25, .5, .75]) post(beam + t * (front - beam), t * foot + .1, w, .115)
      }

      // Faded stripes on both faces and a red reflector towards
      // the approaching train, just outside the stripes.
      for (const u of [beam - .125, beam + .125]) for (const off of [.33, .79]) {
        const stripe = (h, d) => local(u, h, side * (off + d))
        const points = [stripe(-.143, 0), stripe(-.143, .23), stripe(.143, .4), stripe(.143, .17)]
        solid.face((u - beam) * side > 0 ? points.reverse() : points, 0xe1d6bc)
      }
      box(beam + .13, 0, side * 1.32, .024, .222, .222, 0xede2ce)
      rod(local(beam + .14, 0, side * 1.32), local(beam + .17, 0, side * 1.32), .083, 0xe1261e)
    }
  }
}
