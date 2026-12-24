// The blocks between the joints of every cliff, from the lip down, as they are drawn. The
// climber's hands and feet need the same fronts and ledges, so they are laid out here.
const { abs, cos, floor, hypot, max, min, sin } = Math

export function cragBlocks(plan) {
  let seed = 90211
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  return plan.columns.map((c, order) => {
    const prior = c.before && hypot(c.before.x - c.x, c.before.z - c.z) < 9 ? c.before : null
    // Cut the column at the shared bedding joints, leaving some of them closed.
    const joints = [c.top - 0.34 + 0.12 * rand()], blocks = []
    for (let i = c.beds.length - 1; i >= 0; i--)
      if (rand() > (c.cut ? 0.36 : 0.24)) joints.push(c.beds[i] + (rand() - 0.5) * (c.cut ? 0.7 : 0.3))
    joints.push(c.foot - 1.6)
    joints.sort((a, b) => b - a)
    let ledge = 0
    const after = plan.columns[order + 1]?.before === c ? plan.columns[order + 1] : null
    // Height of the lip to either side, so that no corner of the top block breaks through it.
    const lip = (u) => {
      const p = u < 0 ? prior : after
      const t = p ? min(1, abs(u) / max(0.5, hypot(p.x - c.x, p.z - c.z))) : 0
      return min(plan.brow(c, c.out - 0.3), plan.brow(c, -2.2)) * (1 - t) +
        (p ? min(plan.brow(p, p.out - 0.3), plan.brow(p, -2.2)) : 0) * t
    }
    const left = lip(-c.half), right = lip(c.half), rake = (right - left) / (2 * c.half)
    joints[0] = (left + right) / 2 - 0.1 - max(0, lip(0) < (left + right) / 2 ? (left + right) / 2 - lip(0) : 0)
    const twist = (rand() - 0.5) * (c.cut ? 0.5 : 0.3), slant = c.slope + (rand() - 0.5) * 0.05
    for (let i = 1; i < joints.length; i++) {
      const high = joints[i - 1], low = joints[i], y = (high + low) / 2, tall = (high - low) / 2 + 0.03
      if (tall < 0.16) continue
      ledge += (rand() - 0.38) * (c.cut ? 0.62 : 0.5)
      const front = c.out + c.lean * (c.top - y) + max(-0.45, min(0.85, ledge)) * min(1, i - 1) - 0.12
      const deep = (front + 2.4) / 2, d = front - deep
      const first = i === 1 ? 0.25 : 1
      const yaw = (twist + (rand() - 0.5) * (c.cut ? 0.3 : 0.2)) * first, tilt = (rand() - 0.5) * 0.12 * first
      const roll = i === 1 ? rake : slant + (rand() - 0.5) * (c.cut ? 0.11 : 0.09)
      const nx = c.nx * cos(yaw) - c.tx * sin(yaw), nz = c.nz * cos(yaw) - c.tz * sin(yaw)
      const wide = c.half + 0.06 + 0.12 * rand()
      blocks.push({ y, tall, front, deep, d, yaw, tilt, roll, nx, nz, wide, bright: 0.8 + 0.42 * rand() })
    }
    return blocks
  })
}

// How high the drawn rock stands at a place, ledges and all. Walkers use the simpler
// `plan.level`, whose few high steps lie inside of these fronts.
const size = 9, square = 6, aside = 0.95
export function cragFace(plan, blocks) {
  const { columns } = plan, starts = new Uint32Array(columns.length + 1), squares = new Map()
  const data = new Float32Array(blocks.reduce((n, list) => n + list.length, 0) * size)
  const key = (i, j) => i * 4096 + j
  let n = 0
  columns.forEach((c, order) => {
    starts[order] = n
    let far = c.reach
    for (const b of blocks[order]) {
      data.set([b.y, b.tall, b.d, b.deep, sin(b.yaw), cos(b.yaw), b.roll, b.tilt * b.deep, b.wide], n)
      far = max(far, b.front + c.lean * b.tall + 0.35)
      n += size
    }
    const X = [], Z = []
    for (const u of [-c.half - aside, c.half + aside]) for (const v of [-0.5, far]) {
      X.push(c.x + c.tx * u + c.nx * v)
      Z.push(c.z + c.tz * u + c.nz * v)
    }
    for (let i = floor(min(...X) / square); i <= floor(max(...X) / square); i++)
      for (let j = floor(min(...Z) / square); j <= floor(max(...Z) / square); j++) {
        const k = key(i, j), here = squares.get(k)
        if (here) here.push(order)
        else squares.set(k, [order])
      }
  })
  starts[columns.length] = n
  // The highest rock at a place, or whether there is rock at the height `at`, which an
  // overhang above does not say.
  function find(x, z, top, at) {
    const near = squares.get(key(floor(x / square), floor(z / square)))
    if (near) for (const order of near) {
      const c = columns[order], a = x - c.x, b = z - c.z, u = a * c.tx + b * c.tz, d = a * c.nx + b * c.nz
      if (d < -0.5) continue
      // From the lip down. The first block that comes out this far is the highest.
      for (let i = starts[order]; i < starts[order + 1]; i += size) {
        const y = data[i], tall = data[i + 1], s = data[i + 4], k = data[i + 5]
        const front = data[i + 2] + (data[i + 3] + u * s) / k, out = min(d, front + c.lean * tall)
        if (at !== undefined ? abs(at - y) > tall || d > front - c.lean * (at - y) : d > out) continue
        if (abs(u * k + (d - data[i + 2]) * s) > data[i + 8]) continue
        if (at !== undefined) return true
        top = max(top, min(y + tall + data[i + 7], y + (front - d) / c.lean) + data[i + 6] * u)
        break
      }
    }
    return at === undefined && top
  }
  return { level: (x, z, ground) => find(x, z, plan.level(x, z, ground)), solid: (x, y, z) => find(x, z, 0, y) }
}
