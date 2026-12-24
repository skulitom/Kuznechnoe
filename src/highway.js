// The highway between the station and the southern plots, for the plans that share it.
const { max, min, hypot, ceil } = Math

// Planting asks this for hundreds of thousands of places, so only a piece that may be the nearest gets an exact distance.
export function toLine(line, x, z) {
  let near = Infinity, limit = Infinity
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1][0], b = line[i - 1][1], X = line[i][0], Z = line[i][1]
    const t = min(1, max(0, ((x - a) * (X - a) + (z - b) * (Z - b)) / ((X - a) ** 2 + (Z - b) ** 2 || 1)))
    const u = x - a - t * (X - a), v = z - b - t * (Z - b)
    if (u * u + v * v > limit) continue
    const d = hypot(u, v)
    if (d < near) {
      near = d
      limit = d * d * (1 + 1e-9)
    }
  }
  return near
}

// The mapped road, measured from its southern end.
export function pineRoad(roads) {
  const line = roads.find(([p]) => p[0][0] === 577 && p[0][1] === 832.4)?.[0]
  if (!line) return null
  const marks = [0]
  for (let i = 1; i < line.length; i++) marks.push(marks[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  // Offsets are positive to the northeast, towards the houses.
  const at = (d, o = 0) => {
    let i = 1
    while (i < line.length - 1 && marks[i] < d) i++
    const [x, z] = line[i - 1], [X, Z] = line[i], run = marks[i] - marks[i - 1], t = (d - marks[i - 1]) / run
    return [x + (X - x) * t - (Z - z) / run * o, z + (Z - z) * t + (X - x) / run * o]
  }
  return { line, at }
}

// Looks only at the lines whose surroundings, `reach` metres wide, contain the place.
export function boxed(lines, reach) {
  const boxes = lines.map((line, i) => {
    const xs = line.map(p => p[0]), zs = line.map(p => p[1]), r = reach(i)
    return [min(...xs) - r, max(...xs) + r, min(...zs) - r, max(...zs) + r]
  })
  return (x, z, passes) => {
    for (let i = 0; i < boxes.length; i++) {
      const [w, e, n, s] = boxes[i]
      if (x >= w && x <= e && z >= n && z <= s && !passes(lines[i], i)) return false
    }
    return true
  }
}

// Random places along one side of a road, off the other lanes and at least 2.6 m from any wall
// within `west, east, north, south`. `put` gets the place and two more random numbers.
export function vergePlanter(data, road, random, [west, east, north, south], free) {
  const homes = data.buildings.map(([, ring]) => ring).filter(ring => ring.some(([x, z]) => x > west && x < east && z > north && z < south))
  const streets = data.roads.filter(([line]) => line !== road.line && line.some(([x, z]) => x > west - 10 && x < east + 10 && z > north - 10 && z < south + 10))
  const lanes = boxed(streets.map(([line]) => line), i => streets[i][1] / 2 + 0.9), walls = boxed(homes, () => 2.6)
  const clear = (x, z) => lanes(x, z, (line, i) => toLine(line, x, z) > streets[i][1] / 2 + 0.9) && walls(x, z, ring => {
    let gap = Infinity, within = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[i], [A, B] = ring[j]
      const t = min(1, max(0, ((x - a) * (A - a) + (z - b) * (B - b)) / ((A - a) ** 2 + (B - b) ** 2)))
      gap = min(gap, hypot(x - a - t * (A - a), z - b - t * (B - b)))
      if (b > z !== B > z && x < a + (z - b) / (B - b) * (A - a)) within = !within
    }
    return !within && gap > 2.6
  })
  const spots = (side, from, to, near, far, spacing, put) => {
    for (let k = 0; k < ceil((to - from) / spacing); k++) {
      const depth = random() ** 1.3, [x, z] = road.at(from + (k + random()) * spacing, side * (near + (far - near) * depth))
      const size = random(), pick = random()
      if (clear(x, z) && free(x, z)) put(x, z, size, pick)
    }
  }
  return Object.assign(spots, { clear })
}
