// Liquid in a round bottle or glass. Its surface stays level however the
// vessel leans, and the amount below the surface stays the same.
const { PI, acos, sqrt, abs, hypot, min, max } = Math
const slices = 44

// The share of a round slice on the wet side of a line, by how far the line is
// from the middle as a share of the radius.
const wet = t => t <= -1 ? 0 : t >= 1 ? 1 : 1 - (acos(t) - t * sqrt(1 - t * t)) / PI

// `outline` runs up the inside as [height, radius], and `full` is how high the
// drink stands before the first sip.
export function vessel(outline, full) {
  const low = outline[0][0], high = outline.at(-1)[0], step = (high - low) / slices
  const radius = y => {
    let i = 1
    while (i < outline.length - 1 && outline[i][0] < y) i++
    const [a, r] = outline[i - 1], [b, q] = outline[i]
    return b === a ? q : r + (q - r) * max(0, min(1, (y - a) / (b - a)))
  }
  const rings = Array.from({ length: slices }, (_, i) => {
    const y = low + (i + .5) * step, r = radius(y)
    return { y, r, area: r * r }
  })
  // How much lies under a plane that is `offset` along an upward direction
  // with the vertical part `rise`, seen from the vessel.
  function under(offset, rise) {
    const lean = sqrt(max(0, 1 - rise * rise))
    let sum = 0
    for (const { y, r, area } of rings) sum += area * wet((offset - rise * y) / max(lean * r, abs(rise) * step * .5))
    return sum
  }
  const most = under(full, 1)
  // Where the surface stands for some share of a full one.
  function surface(share, rise = 1) {
    const lean = sqrt(max(0, 1 - rise * rise)), wanted = most * share
    let a = Infinity, b = -Infinity
    for (const { y, r } of rings) {
      a = min(a, rise * y - lean * r - step)
      b = max(b, rise * y + lean * r + step)
    }
    for (let i = 0; i < 20; i++) {
      const c = (a + b) / 2
      if (under(c, rise) < wanted) a = c
      else b = c
    }
    return (a + b) / 2
  }
  return { surface, amount: (offset, rise = 1) => under(offset, rise) / most }
}

// The liquid swings after its vessel like a weight on a spring, and comes to
// rest in a second or two. `lean` is how far the surface is off level, east
// and south.
const spring = 21, drag = 6, swing = 13, tilted = .24
export function sloshing() {
  let time, x, y, z, vx = 0, vz = 0, lagX = 0, lagZ = 0, runX = 0, runZ = 0
  const lean = { x: 0, z: 0 }
  function settle() {
    vx = vz = lagX = lagZ = runX = runZ = lean.x = lean.z = 0
  }
  // True while it is still moving enough to be seen.
  function step(now, at) {
    const dt = now - time, dx = at.x - x, dz = at.z - z, moved = hypot(dx, at.y - y, dz)
    // The same moment drawn again, for a reflection or a shadow.
    if (dt === 0) return false
    time = now
    ;({ x, y, z } = at)
    if (!(dt > 0 && dt < .25 && moved < 1.5)) {
      settle()
      return false
    }
    const nextX = dx / dt, nextZ = dz / dt, jolt = hypot(nextX - vx, nextZ - vz), kept = jolt > .7 ? .7 / jolt : 1
    runX -= (nextX - vx) * kept
    runZ -= (nextZ - vz) * kept
    vx = nextX
    vz = nextZ
    const n = Math.ceil(dt / .012), h = dt / n
    for (let i = 0; i < n; i++) {
      runX -= (spring * spring * lagX + drag * runX) * h
      runZ -= (spring * spring * lagZ + drag * runZ) * h
      lagX += runX * h
      lagZ += runZ * h
    }
    const size = swing * hypot(lagX, lagZ), kind = size > tilted ? tilted / size : 1
    lean.x = -swing * lagX * kind
    lean.z = -swing * lagZ * kind
    return size > .012 || swing * hypot(runX, runZ) / spring > .012
  }
  return { lean, step, settle }
}
