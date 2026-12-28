// The ponds and small lakes that no other module looks after. Where lilies, sedge and reeds
// grow, and how much of a pond they cover, comes from satellite views of early and high summer.
// The map draws a shore as straight lines between a few points, so the small bays, the slope of
// the banks and the exact plants are estimates.
import { bogLake } from './volkovskoye.js'
import { gardenLake, onGardenFloor, reedBelt, wetFlatRing } from './gardenStreetsPlan.js'
import { covers, patch } from './patches.js'
import { streetLine } from './streetLine.js'
import { findPond } from './forestPondPlan.js'
import { okunovka } from './shoreRockPlan.js'
import { railwayLake } from './railMarsh.js'

const { sin, cos, hypot, min, max, floor, ceil, sqrt, round } = Math
const wetFlat = patch([0, wetFlatRing])
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
const mix = (a, b, t) => a + (b - a) * t

// The part of the map around the town: beyond it the ponds keep the shapes of the height map.
export const lifeBox = [-1100, -2480, 2140, 1960], lifeStep = 10
const [west, north, east, south] = lifeBox
// Further south only the bank of the long lake beside the path to the garden streets is shaped.
const farBank = [1740, 1960, 2110, 2801]
const apart = (x, z, u, v, [x0, z0, x1, z1]) => max(x, u) < x0 || min(x, u) > x1 || max(z, v) < z0 || min(z, v) > z1

// Lake Okunovka, the bog, the railway lake and the pond by the gardens have banks of their own.
// The lake at the bottom of the western quarry lies below sea level, far from any path.
export function wildPonds(lakes) {
  const garden = findPond(lakes), lake = okunovka(lakes), railway = railwayLake(lakes)
  return lakes.filter(pond => pond !== garden && pond !== lake && !bogLake(pond) && pond[0] > 0 &&
    !(railway && railway[1].includes(pond[1][0])))
}

// The sign tells the bank mesh and plants which side of the ring faces land.
// The magnitude tells the mirror how much water a pond covers.
export function signedArea(ring) {
  let area = 0
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length]
    area += x * v - u * z
  }
  return area / 2
}

// Round the corners of the map and let the bank wander by up to a metre.
const smoothed = new WeakMap()
export function shoreLine(ring) {
  if (smoothed.has(ring)) return smoothed.get(ring)
  let line = []
  for (const [i, [x, z]] of ring.entries()) {
    const [u, v] = ring[(i + 1) % ring.length], steps = max(1, ceil(hypot(u - x, v - z) / 3))
    for (let k = 0; k < steps; k++) line.push([mix(x, u, k / steps), mix(z, v, k / steps)])
  }
  for (let pass = 0; pass < 2; pass++) line = line.map(([x, z], i) => {
    const [a, b] = line.at(i - 1), [u, v] = line[(i + 1) % line.length]
    return [(a + 2 * x + u) / 4, (b + 2 * z + v) / 4]
  })
  line = line.map(([x, z], i) => {
    const [a, b] = line.at(i - 1), [u, v] = line[(i + 1) % line.length], length = hypot(u - a, v - b) || 1
    const off = .5 * sin(.41 * x + .23 * z) + .34 * sin(.29 * z - .52 * x + 1.3) + .18 * sin(.9 * x + .7 * z)
    return [x + (v - b) / length * off, z - (u - a) / length * off]
  })
  smoothed.set(ring, line)
  return line
}

// The height map has a point every four metres, all of them either in the water or on land, so
// a shore cut across it like the teeth of a saw. Setting the points beside the water by their
// distance from it brings the edge back to the line, and costs no more triangles than before.
const grow = 9
export function fitPonds(raw, lakes, roads) {
  const n = round(sqrt(raw.length)), step = 5600 / (n - 1)
  const col = v => (v + 2800) / step
  const clamp = v => max(0, min(n - 1, v))
  const near = new Float32Array(raw.length).fill(Infinity), wet = []
  for (const [level, outer, holes = []] of wildPonds(lakes)) {
    const lines = [outer, ...holes].map(shoreLine)
    const beside = [], cuts = new Map()
    for (const line of lines) for (const [i, [x, z]] of line.entries()) {
      const [u, v] = line[(i + 1) % line.length], dx = u - x, dz = v - z, len2 = dx * dx + dz * dz
      if (!len2) continue
      for (let row = clamp(ceil(col(min(z, v)))); row < n && row * step - 2800 < max(z, v); row++) {
        const b = row * step - 2800
        if (b < z === b < v) continue
        if (!cuts.has(row)) cuts.set(row, [])
        cuts.get(row).push(x + (b - z) * dx / dz)
      }
      const right = clamp(floor(col(max(x, u) + grow))), last = clamp(floor(col(max(z, v) + grow)))
      for (let row = clamp(ceil(col(min(z, v) - grow))); row <= last; row++)
        for (let k = clamp(ceil(col(min(x, u) - grow))); k <= right; k++) {
          const a = k * step - 2800 - x, b = row * step - 2800 - z
          const t = max(0, min(1, (a * dx + b * dz) / len2)), d = (a - t * dx) ** 2 + (b - t * dz) ** 2
          const at = row * n + k
          if (d >= grow * grow || d >= near[at]) continue
          if (near[at] === Infinity) beside.push(at)
          near[at] = d
        }
    }
    // What lies under the water, so that the rest beside it is land. A rock face that the
    // wandering line has crossed stays where it is.
    for (const [row, across] of cuts) {
      across.sort((a, b) => a - b)
      for (let k = 0; k + 1 < across.length; k += 2)
        for (let i = clamp(ceil(col(across[k]))); i <= clamp(floor(col(across[k + 1]))); i++) {
          const at = row * n + i, d = sqrt(near[at]), rise = raw[at] / 100 - level
          near[at] = Infinity
          if (roads?.blocked(i * step - 2800, row * step - 2800, null, 1.7)) wet.push(at, max(raw[at], round((level + .16) * 100)))
          else if (rise < 1 || d > 3) wet.push(at, d < 1.15 ? round((level - .05 - .2 * d) * 100) : min(raw[at], round((level - .28) * 100)))
        }
    }
    for (const at of beside) {
      const d = sqrt(near[at])
      if (d === Infinity) continue
      near[at] = Infinity
      const x = (at % n) * step - 2800, z = floor(at / n) * step - 2800
      // A road keeps its slope. Only what the water would cover beside it is filled.
      if (roads?.blocked(x, z, null, 1.7)) {
        if (raw[at] / 100 > level - 1) raw[at] = max(raw[at], round((level + .16) * 100))
        continue
      }
      const old = raw[at] / 100, rise = old - level
      // The ground falls away from here, often to another pond.
      if (rise < -1) continue
      // Steep banks and rock faces keep their height.
      const low = 1 - ease((rise - 1.1) / .9)
      const bank = level + .05 + .12 * d + .05 * sin(.7 * x + .3 * z) * min(1, d / 3)
      const wanted = max(level + .06, mix(bank, old, ease((d - 1) / 7)))
      raw[at] = round(mix(old, wanted, low) * 100)
    }
  }
  // Last, as one pond can lie within reach of the banks of the next.
  for (let i = 0; i < wet.length; i += 2) raw[wet[i]] = wet[i + 1]
}

// The narrow gravel causeway past the substation and the fork at its east end.
export const besideCauseway = (x, z) => x >= 484 && x <= 584 && z >= -132 && z <= -107

// On this steep bank the downhill edge of a clump may be suspended
// above the pond even when the centre of the clump touches the ground.
export function lowRoot(ground, x, z, r) {
  // Circumscribe the footprint so we also cover slopes between samples.
  r /= Math.cos(Math.PI / 8)
  const d = r * Math.SQRT1_2
  return min(ground(x - r, z), ground(x + r, z), ground(x, z - r), ground(x, z + r),
    ground(x - d, z - d), ground(x - d, z + d), ground(x + d, z - d), ground(x + d, z + d))
}

// Metre by metre along the ponds that a walk can reach: a low lip of peat and roots, wet at the
// foot. `register(col, row)` hears of every four-metre cell that the line comes close to.
const lip = 2, edged = 2
export function pondEdges(lakes, register, onRoad = () => false) {
  const cells = new Map(), flood = new Uint8Array(1400 * 1400)
  const cell = v => floor((v + 2800) / 4)
  for (const [level, outer, holes = []] of wildPonds(lakes)) {
    const rows = new Map()
    for (const ring of [outer, ...holes]) {
      const line = shoreLine(ring)
      const out = (signedArea(line) > 0 ? 1 : -1) * (ring === outer ? 1 : -1)
      for (const [i, [x, z]] of line.entries()) {
        const [u, v] = line[(i + 1) % line.length], dx = u - x, dz = v - z, len2 = dx * dx + dz * dz
        if (!len2) continue
        for (let row = max(0, ceil((min(z, v) + 2798) / 4)); row < 1400 && row * 4 - 2798 < max(z, v); row++) {
          const b = row * 4 - 2798
          if (b < z === b < v) continue
          if (!rows.has(row)) rows.set(row, [])
          rows.get(row).push(x + (b - z) * dx / dz)
        }
        if (apart(x, z, u, v, lifeBox) && apart(x, z, u, v, farBank)) continue
        const edge = { x, z, dx, dz, len2, out, level }
        for (let row = max(0, cell(min(z, v) - lip)); row <= min(1399, cell(max(z, v) + lip)); row++)
          for (let col = max(0, cell(min(x, u) - lip)); col <= min(1399, cell(max(x, u) + lip)); col++) {
            const key = row * 1400 + col
            if (!cells.has(key)) {
              cells.set(key, [])
              register(col, row)
            }
            cells.get(key).push(edge)
          }
      }
    }
    for (const [row, across] of rows) {
      across.sort((a, b) => a - b)
      for (let k = 0; k + 1 < across.length; k += 2)
        for (let col = max(0, ceil((across[k] + 2798) / 4)); col <= min(1399, floor((across[k + 1] + 2798) / 4)); col++) flood[row * 1400 + col] = 1
    }
  }
  for (const key of cells.keys()) flood[key] = edged
  // Metres from the water, below zero in it, and its level.
  let away, level
  function measure(edges, x, z) {
    let best = Infinity
    for (const e of edges) {
      const u = x - e.x, v = z - e.z, t = max(0, min(1, (u * e.dx + v * e.dz) / e.len2))
      const d = (u - t * e.dx) ** 2 + (v - t * e.dz) ** 2
      if (d >= best) continue
      best = d
      level = e.level
      away = (u * e.dz - v * e.dx) * e.out
    }
    away = sqrt(best) * (away > 0 ? 1 : -1)
  }
  const at = (x, z) => cell(z) * 1400 + cell(x)
  function sample(x, z, h) {
    const key = at(x, z)
    if (flood[key] !== edged) return null
    measure(cells.get(key), x, z)
    if (away >= lip) return null
    // The causeway strip is 42 cm wider on each side than the mapped
    // lane. Keep the next metre of bank vertices too, or a triangle
    // sloping down to the water can start underneath the gravel.
    const causeway = besideCauseway(x, z)
    if (onRoad(x, z, causeway ? .42 + 1 : .05)) return null
    const deep = level - .3
    if (away <= -lip) return h > deep ? { y: deep, wet: -1 } : null
    const d = away + .17 * sin(1.9 * x + 1.1 * z) + .11 * sin(3.1 * z - 2.3 * x)
    const bank = level + (d > 0 ? .11 * ease(d / .55) + .1 * d + .035 * sin(2.7 * x) * sin(2.2 * z) : .24 * d)
    let y = mix(bank, away < 0 ? min(h, deep) : h, onRoad(x, z, .8) ? .6 : ease((Math.abs(away) - .55) / (lip - .55)))
    // Carry the fill down one more row at the high point of the road.
    // The next row is already below the surface of the pond.
    if (causeway && h > y && onRoad(x, z, .42 + 2)) y = mix(y, h, .5)
    return { y, wet: -(1 - ease((away - .25) / 1.35)) }
  }
  function inside(x, z) {
    const key = at(x, z)
    if (flood[key] !== edged) return flood[key] > 0
    measure(cells.get(key), x, z)
    return away < 0
  }
  return { sample, inside, has: (col, row) => cells.has(row * 1400 + col), count: () => cells.size }
}

// [what, how much, half its width in metres, points along the middle]
const lily = 0, sedge = 1
export const growth = [
  // The two ponds below the garden steps. Both banks of the northern one have grown in.
  [sedge, .8, 7, [[451, -206], [478, -165], [500, -128]]],
  [sedge, .75, 8, [[557, -204], [562, -160], [570, -132]]],
  [lily, .8, 6, [[525, -149]]], [lily, .75, 5, [[529, -164]]], [lily, .8, 6, [[519, -131]]],
  [lily, .34, 12, [[557, -102], [556, -62]]],
  // Below the old quarry: a field of lilies over the western end, thinner ones in the long lake.
  [lily, .95, 24, [[926, -1228], [965, -1255], [1022, -1296]]],
  [lily, .5, 24, [[1180, -1322], [1212, -1392], [1236, -1448]]],
  // The wide lake west of the freight yard is half covered.
  [lily, .74, 62, [[126, -778], [186, -768], [246, -742]]], [lily, .95, 26, [[222, -758]]],
  [lily, .86, 27, [[347, -900], [392, -856], [400, -812]]], [lily, .86, 17, [[304, -690], [322, -642]]],
  [lily, .9, 7, [[327, -755]]],
  [sedge, .9, 20, [[92, -846], [150, -842], [204, -862]]],
  // A pond among alders above the garages, all but closed.
  [sedge, .9, 17, [[1152, -886], [1180, -870], [1197, -856]]],
  // Two narrow ones by the granite field, with a strip of dark water along the banks.
  [sedge, .74, 8, [[1684, 12], [1722, 26]]], [sedge, .7, 6, [[1723, -20]]],
  // By the road to the southern gardens.
  [sedge, .9, 13, [[1983, -80]]], [sedge, .6, 9, [[1762, 741], [1792, 750]]], [lily, .4, 16, [[1816, 716], [1846, 712]]],
  [sedge, .75, 9, [[2001, 792], [1994, 872]]],
  // The long green lake: small colonies along the north-eastern shore.
  [lily, .92, 8, [[1344, 761], [1362, 774]]], [lily, .92, 6, [[1414, 811], [1425, 823]]],
  // The tip of the lake in the mire. Two dragonflies were photographed on lily leaves here on 15 July 2022.
  [lily, .8, 6, [[1509, -701], [1521, -697]]],
  [lily, .92, 9, [[1672, 1014], [1728, 1049], [1766, 1081]]], [lily, .92, 8, [[1787, 1108], [1801, 1146]]],
]
// The pond in the northern woods is deep, blue and bare. The long lake is green with algae.
const bare = [[-200, -1862, -86, -1580]]
const green = [[905, 440, 1945, 1352]]

// One picture for the shader and for planting: lilies, sedge, how readily lilies come up by
// themselves along the banks, and how green the water is.
export const lifeSize = [(east - west) / lifeStep + 1, (south - north) / lifeStep + 1]
let picture
export function pondLife() {
  if (picture) return picture
  const [cols, rows] = lifeSize
  picture = new Uint8Array(cols * rows * 4)
  for (let i = 2; i < picture.length; i += 4) picture[i] = 128
  function each([x0, z0, x1, z1], paint) {
    for (let j = max(1, ceil((z0 - north) / lifeStep)); j <= min(rows - 2, floor((z1 - north) / lifeStep)); j++)
      for (let i = max(1, ceil((x0 - west) / lifeStep)); i <= min(cols - 2, floor((x1 - west) / lifeStep)); i++)
        paint(4 * (j * cols + i), west + i * lifeStep, north + j * lifeStep)
  }
  for (const [kind, much, reach, line] of growth) {
    const fade = max(9, .5 * reach), far = reach + fade
    const xs = line.map(p => p[0]), zs = line.map(p => p[1])
    each([min(...xs) - far, min(...zs) - far, max(...xs) + far, max(...zs) + far], (at, x, z) => {
      const value = round(255 * much * (1 - ease((alongLine(line, x, z) - reach + .5 * fade) / fade)))
      picture[at + kind] = max(picture[at + kind], value)
    })
  }
  for (const box of bare) each(box, at => { picture[at + 2] = 0 })
  for (const box of green) each(box, at => { picture[at + 3] = 255 })
  return picture
}
function alongLine(line, x, z) {
  if (line.length === 1) return hypot(x - line[0][0], z - line[0][1])
  let best = Infinity
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], dx = line[i][0] - a, dz = line[i][1] - b
    const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    best = min(best, hypot(x - a - t * dx, z - b - t * dz))
  }
  return best
}
// The same picture read between its points, as the graphics card does. `part` is 0 to 3.
export function lifeAt(x, z, part) {
  const data = pondLife(), [cols, rows] = lifeSize
  const u = max(0, min(cols - 1.001, (x - west) / lifeStep)), v = max(0, min(rows - 1.001, (z - north) / lifeStep))
  const i = floor(u), j = floor(v), a = u - i, b = v - j, at = 4 * (j * cols + i) + part
  return mix(mix(data[at], data[at + 4], a), mix(data[at + 4 * cols], data[at + 4 * cols + 4], a), b) / 255
}

// Which pond a mirror should serve: the one that takes up most of the view from here.
export function pondFinder(levels) {
  const ponds = levels.map(([level, ring]) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return { level, ring, box: [min(...xs), min(...zs), max(...xs), max(...zs)], size: max(3, Math.abs(signedArea(ring))) ** .25 }
  })
  let lastX, lastY, lastZ, last = null
  return (x, y, z) => {
    if (hypot(x - lastX, y - lastY, z - lastZ) < 1.2) return last
    lastX = x; lastY = y; lastZ = z; last = null
    let best = Infinity, clearance = Infinity
    for (const { level, ring, box: [x0, z0, x1, z1], size } of ponds) {
      const apart = hypot(max(x0 - x, 0, x - x1), max(z0 - z, 0, z - z1))
      // A big distant lake can win the mirror even beside a small
      // pond. Use every bounding box to rule out nearby water.
      clearance = min(clearance, apart)
      if (level > y - .1) continue
      if ((apart + 8) / size >= best) continue
      let inside = false, d2 = Infinity
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [a, b] = ring[j], [u, v] = ring[i], dx = u - a, dz = v - b
        if (b > z !== v > z && x < a + (z - b) * dx / dz) inside = !inside
        const t = max(0, min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
        d2 = min(d2, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2)
      }
      const distance = inside ? 0 : sqrt(d2), score = (distance + 8) / size
      if (score < best) { best = score; last = { level, distance } }
    }
    // Reserve the 1.2 m cache radius and the 2.6 m bank extension.
    if (last) last.clearance = max(0, clearance - 4)
    return last
  }
}

// Sedge, reeds, willow bushes and alders. `H` is the ground with its banks, `blocked(x, z, gap)`
// says where roads and paths are.
export function pondGreens(lakes, H, blocked) {
  let seed = 90417
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const tufts = [], shrubs = [], trees = [], grass = []
  const inBox = (x, z) => x > -2780 && x < 2140 && z > -2480 && z < 1960
  // Nobody walks to the ponds beyond the lake. Their bushes and trees show from afar.
  const walked = x => x > west
  // `kind`: 0 sedge, 1 reeds with brown heads
  function tuft(x, z, level, size, kind) {
    let foot = H(x, z)
    // The outer blades of tuftShape start up to .24 m from the centre.
    if (besideCauseway(x, z)) foot = min(foot, lowRoot(H, x, z, .24 * (.72 + .6 * size)))
    tufts.push(x, max(foot, level - .32) - .05, z, size, kind, random())
  }
  const banks = (level, outer, holes, inBox) => {
    for (const ring of [outer, ...holes]) {
      const line = shoreLine(ring)
      // Towards the land. Islands run the other way.
      const out = (signedArea(line) > 0 ? 1 : -1) * (ring === outer ? 1 : -1)
      for (const [i, [x, z]] of line.entries()) {
        if (!inBox(x, z)) continue
        const [u, v] = line[(i + 1) % line.length], length = hypot(u - x, v - z)
        if (length < .05) continue
        const dx = (u - x) / length, dz = (v - z) / length, nx = dz * out, nz = -dx * out
        const steep = H(x + nx * 4, z + nz * 4) - level > 1.8
        // Long stretches of sedge, reeds and bushes, and gaps where the water shows.
        const wave = .5 + .5 * sin(.061 * x + .047 * z + 1.7 * sin(.019 * z - .023 * x))
        const lush = steep ? .25 : .28 + .72 * wave
        const reeds = !steep && sin(.037 * x - .052 * z + 2.) > .45
        const gap = sin(.083 * x + .071 * z) > .72
        for (let s = random() * .4; walked(x) && s < length; s += .24 + .36 * random()) {
          if (random() > lush * (gap ? .45 : 1)) continue
          const d = reeds ? -2.3 * random() + .5 : 1.75 * random() ** 1.3 - .55
          const a = x + dx * s + nx * d, b = z + dz * s + nz * d
          if (blocked(a, b, .35)) continue
          tuft(a, b, level, (reeds ? .85 : .5) + .4 * random() * lush, reeds && random() < .6 ? 1 : 0)
        }
        // Short grass over the lip of the bank, thinner under the bushes farther up.
        for (let s = random() * .5; walked(x) && s < length; s += .3 + .5 * random()) {
          const d = .25 + 4 * random() ** 1.7, a = x + dx * s + nx * d, b = z + dz * s + nz * d
          if (!blocked(a, b, .3)) grass.push(a, H(a, b), b, .13 + .27 * random() * (.4 + .6 * wave))
        }
        if (random() < length * (steep ? .1 : .19) * (gap ? .12 : 1)) {
          const d = 1.2 + 3 * random(), a = u + nx * d, b = v + nz * d, h = 1.1 + 2.1 * random() * (.45 + .55 * wave)
          const wide = .55 * h, fall = max(Math.abs(H(a + wide, b) - H(a - wide, b)), Math.abs(H(a, b + wide) - H(a, b - wide)))
          const kind = random() < .84 ? 5 : 7, look = [random(), random(), random()]
          // A bush sinks into a slope, and leaves the steepest ones to the grass.
          if (!blocked(a, b, .5 + .6 * h) && fall < .5 * h) shrubs.push(a, H(a, b) - .1 - .35 * fall, b, h, kind, ...look)
        }
        if (random() < length * .085 * (gap ? .2 : 1)) {
          // Alders, some birches and grey willows lean over the water.
          const d = 1.8 + 5.5 * random(), a = u + nx * d, b = v + nz * d, birch = random() < .3
          const h = (birch ? 6.5 : 5) + 4.5 * random()
          if (!blocked(a, b, 1 + .28 * h)) trees.push([a, b, h, birch ? (random() < .5 ? 0 : 1) : 2])
        }
      }
    }
  }
  for (const [level, outer, holes = []] of wildPonds(lakes)) {
    banks(level, outer, holes, inBox)
    // The floating beds.
    const xs = outer.map(p => p[0]), zs = outer.map(p => p[1])
    const x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs)
    for (const [kind, , reach, bed] of growth) {
      if (kind !== sedge || bed[0][0] < x0 - 9 || bed[0][0] > x1 + 9 || bed[0][1] < z0 - 9 || bed[0][1] > z1 + 9) continue
      const far = reach + 5, bx = bed.map(p => p[0]), bz = bed.map(p => p[1])
      for (let b = max(z0, min(...bz) - far); b < min(z1, max(...bz) + far); b += .82)
        for (let a = max(x0, min(...bx) - far); a < min(x1, max(...bx) + far); a += .82) {
          const u = a + .8 * random(), v = b + .8 * random(), roll = random()
          if (roll > bedCover(u, v) || H(u, v) > level - .1) continue
          const tall = sin(.21 * u + .17 * v) + sin(.33 * v - .14 * u) > .9
          tuft(u, v, level, .6 + .36 * random() + (tall ? .35 : 0), tall && random() < .4 ? 1 : 0)
        }
    }
  }
  // The far bank comes last, with numbers of its own, so that all the others keep their plants.
  const [level, ring] = gardenLake(lakes) ?? []
  if (!ring) return { tufts, shrubs, trees, grass }
  seed = 27361
  const [x0, z0, x1, z1] = farBank
  banks(level, ring, [], (x, z) => x > x0 && x < x1 && z > z0 && z < z1 - 3 && hypot(x - 2019, z - 2751) > 9)
  // The view of 2016 shows a belt of reeds ten metres and more wide by the gardens, and none at the landing.
  const wide = streetLine(reedBelt)
  for (let s = 0; s < wide.length; s += .55) for (let off = -11; off < 3.5; off += .95) {
    const [a, b] = wide.spot(s + .5 * random(), off + .9 * random()), inner = off < -8 ? .45 : .86, size = random(), roll = random()
    if (roll > inner - .3 * max(0, sin(.09 * s + .4 * off)) || H(a, b) > level + .3 || H(a, b) < level - 1.4 || hypot(a - 2019, b - 2751) < 8) continue
    tuft(a, b, level, .95 + .5 * size, size < .7 ? 1 : 0)
  }
  // Tall sedge, brown by September, on the wet flat between the landing and the second pier.
  for (let b = 2752; b < 2799; b += .8) for (let a = 2030; a < 2094; a += .8) {
    const u = a + .8 * random(), v = b + .8 * random(), size = random()
    if (!covers(wetFlat, u, v) || random() > .66 || blocked(u, v, .3) || onGardenFloor(u, v, .3) || H(u, v) < level - .7) continue
    tuft(u, v, level, .6 + .5 * size, size > .82 ? 1 : 0)
  }
  return { tufts, shrubs, trees, grass }
}
// Boulders that the ice left, a few together, half in the water and deep in the peat.
export function pondBlocks(lakes, blocked) {
  let seed = 55219
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const blocks = []
  for (const [, ring] of wildPonds(lakes)) {
    const line = shoreLine(ring)
    let next = 20 * random()
    for (const [i, [x, z]] of line.entries()) {
      const [u, v] = line[(i + 1) % line.length], length = hypot(u - x, v - z)
      next -= length
      if (next > 0 || x < west || x > east || z < north || z > south) continue
      next = 14 + 74 * random() ** 1.6
      const many = 1 + floor(4.6 * random() ** 1.8), largest = .4 + 1.05 * random() ** 1.7
      for (let k = 0; k < many; k++) {
        const r = k ? largest * (.2 + .5 * random()) : largest, away = k ? largest + .3 + 2.3 * random() : 0, turn = 6.283 * random()
        const block = { x: x + cos(turn) * away, z: z + sin(turn) * away, r, spin: 6.283 * random(), flat: .44 + .36 * random(), deep: .66 + .32 * random(), cut: 0 }
        if (!blocked(block.x, block.z, r + .4) && blocks.slice(-6).every(b => hypot(b.x - block.x, b.z - block.z) > .8 * (b.r + r))) blocks.push(block)
      }
    }
  }
  return blocks
}
// How much of a spot in a sedge bed is covered, with small pools left open. The water shader has
// the same sum, so that the colour of the bed lies under the plants.
export const bedCover = (x, z) => ease((lifeAt(x, z, 1) + .22 * (sin(.31 * x + .4 * sin(.23 * z)) + sin(.27 * z + .5 * sin(.19 * x))) - .3) / .32)
export const bedCoverGLSL = 'smoothstep(0.,1.,(grown.g+.22*(sin(.31*p.x+.4*sin(.23*p.y))+sin(.27*p.y+.5*sin(.19*p.x)))-.3)/.32)'
