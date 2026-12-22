// The unpaved road round the foot of the church hill (way 497650846) and the three lanes that
// leave it for the lake. Two summer photographs from a resident show the road: stony wheel
// tracks with a mossy strip between them, tall grass and umbels on the verges, and willow,
// alder and birch closing overhead. They don't say which stretch it is, so all of it is
// planted alike. The map gives the course. The lanes and their planting are estimates.
const { sin, cos, hypot, min } = Math
const has = (line, x, z) => line.some((p) => p[0] === x && p[1] === z)
export const footRoad = (line) => has(line, 1316, 506)
const lane = (line) => has(line, 1451.9, 729.5) || has(line, 1295.6, 675.2) || has(line, 1359.5, 713.6)
export const underHill = (line) => footRoad(line) || lane(line)
export const roadWidth = 2.9, laneWidth = 2.6

// Round the bends without moving a mapped point, so the lanes still meet the road.
function ease(line) {
  const slope = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[min(line.length - 1, i + 1)]
    const l = hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  })
  const out = [line[0]]
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], s = slope[i - 1], e = slope[i]
    const l = hypot(b[0] - a[0], b[1] - a[1]), pull = min(l, 46), n = Math.ceil(l / 7)
    for (let j = 1; j < n; j++) {
      const t = j / n, q = t * t, c = q * t
      out.push([0, 1].map((k) =>
        (2 * c - 3 * q + 1) * a[k] + (c - 2 * q + t) * pull * s[k] + (3 * q - 2 * c) * b[k] + (c - q) * pull * e[k]))
    }
    out.push(b)
  }
  return out
}

export function pastFoothill(road) {
  const [line, , , ...rest] = road
  return underHill(line) ? [ease(line), footRoad(line) ? roadWidth : laneWidth, true, ...rest] : road
}

// Every step along the road and its lanes, with a unit vector to the right.
export function* paces(data, step) {
  for (const [line, width] of data.roads) {
    if (!underHill(line)) continue
    let left = 0
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [u, v] = line[i], l = hypot(u - x, v - z)
      for (; left < l; left += step) {
        const t = left / l
        yield { line, main: footRoad(line), half: width / 2, x: x + (u - x) * t, z: z + (v - z) * t, dx: -(v - z) / l, dz: (u - x) / l }
      }
      left -= l
    }
  }
}

// Tall umbels grow where the shared flower card doesn't turn to willowherb in summer.
export const umbelSpot = (x, z) => sin(x * 0.47 + z * 0.32) + cos(z * 0.81 - x * 0.23) < 0.04

export function plantFoothill(data, H, { plants, roads, tree, bush, sprouts }) {
  let seed = 497650846
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // `off` is measured from the edge of the wheel tracks. Other roads keep their own verges.
  const beside = (p, side, off) => {
    const r = side * (p.half + off)
    return [p.x + p.dx * r, p.z + p.dz * r]
  }
  const free = (x, z, line, gap) => !roads.blocked(x, z, line, gap)
  const blade = (x, z, h) => plants.meadow.push(x, H(x, z) + 0.008, z, h)

  for (const p of paces(data, 0.08)) {
    for (const side of [-1, 1]) {
      if (!p.main && rand() < 0.5) continue
      // Short worn grass at the ruts rises to a knee-high verge.
      const off = -0.16 + 2.5 * rand() ** 1.15
      const [x, z] = beside(p, side, off)
      if (free(x, z, p.line, 0.3)) blade(x, z, 0.1 + min(1, Math.max(0, off) / 1.1) * (0.34 + 0.46 * rand()))
    }
    if (rand() < 0.27 && sin(p.x * 0.31 + p.z * 0.43) + rand() > -0.1) {
      const [x, z] = beside(p, 1, -p.half + 0.5 * (rand() - 0.5))
      if (free(x, z, p.line, 0.5)) blade(x, z, 0.03 + 0.08 * rand())
    }
  }
  for (const p of paces(data, 0.34)) {
    for (const side of [-1, 1]) {
      const [x, z] = beside(p, side, 0.75 + 1.75 * rand())
      if (!free(x, z, p.line, 0.6)) continue
      const [u, v] = beside(p, side, 0.35 + 1.9 * rand())
      plants.grass.push(u, H(u, v) - 0.05, v, 0.26 + 0.18 * rand())
      if (umbelSpot(x, z)) {
        if (rand() < 0.62) plants.flowers.push(x, H(x, z), z, 0.72 + 0.62 * rand())
      } else if (rand() < 0.2) plants.flowers.push(x, H(x, z), z, 0.3 + 0.14 * rand())
      if (rand() < 0.16) sprouts.push(beside(p, side, 1.6 + 1.6 * rand()))
    }
  }
  // Three ranks of willow and alder. The foliage of the first leans out over the grass.
  const rank = (step, low, high, gap, spread) => {
    for (const p of paces(data, step)) {
      for (const side of [-1, 1]) {
        if (!p.main && rand() < 0.4) continue
        const h = low + (high - low) * rand()
        const [x, z] = beside(p, side, gap + 0.75 * h + spread * rand())
        if (free(x, z, null, 0.32 + 0.75 * h)) bush(x, z, h)
      }
    }
  }
  rank(0.95, 1.1, 2.1, 0.6, 0.7)
  rank(0.9, 2.2, 3.9, 0.5, 1.2)
  rank(1.5, 3.4, 5.6, 0.7, 2.6)
  // Birch, aspen and a few rowans meet over the road.
  for (const p of paces(data, 2.9)) {
    for (const side of [-1, 1]) {
      const [x, z] = beside(p, side, 1.9 + 4.6 * rand())
      if (rand() < (p.main ? 0.86 : 0.5) && free(x, z, null, 1.7)) plants.trees.push([x, z, 6.4 + 6.2 * rand(), Math.floor(4 * rand())])
    }
  }
  // Younger wood behind them hides the open ground on both sides.
  for (const p of paces(data, 1.7)) {
    for (const side of [-1, 1]) {
      const [x, z] = beside(p, side, 6 + 15 * rand())
      if (rand() < (p.main ? 0.8 : 0.35) && free(x, z, null, 4)) {
        if (rand() < 0.6) plants.trees.push([x, z, 4.6 + 6.4 * rand(), Math.floor(4 * rand())])
        else bush(x, z, 1.6 + 2.6 * rand())
      }
    }
  }
  let turn = 0
  for (const p of paces(data, 5.6)) {
    if (!p.main) continue
    const side = turn++ % 2 ? 1 : -1
    const [x, z] = beside(p, side, 1.7 + 1.1 * rand())
    if (free(x, z, null, 1.5)) tree(x, z, 6.6 + 3.6 * rand(), 0.07 + 0.06 * rand())
  }
}
