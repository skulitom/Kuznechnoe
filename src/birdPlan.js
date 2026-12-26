// Which birds live here, where, and when they are about. All of them are common on
// the Karelian Isthmus. Everybody finds the same birds in the same places, but
// the places are made up.
import { raining } from './conditions.js'
import { hash } from './fallenSticks.js'

const { abs, ceil, cos, floor, hypot, min, sin, PI } = Math

// Length in metres from the bill to the tail. `shy` is how close somebody may come at a
// walk, `pace` how fast it flies, `beat` how often it beats its wings in a second.
export const birds = {
  drake: { length: .56, shy: 5, pace: 13, beat: 7, on: 'water' },
  duck: { length: .53, shy: 5, pace: 13, beat: 7, on: 'water' },
  duckling: { length: .17, shy: 5, pace: 0, beat: 0, on: 'water' },
  swan: { length: 1.45, shy: 14, pace: 0, beat: 0, on: 'water' },
  gull: { length: .39, shy: 12, pace: 8, beat: 2.6, on: 'air' },
  swift: { length: .17, shy: 0, pace: 15, beat: 8, on: 'air' },
  crow: { length: .47, shy: 8, pace: 9, beat: 4, on: 'ground' },
  magpie: { length: .45, shy: 10, pace: 8.5, beat: 7, on: 'ground' },
  pigeon: { length: .33, shy: 1.7, pace: 11, beat: 7, on: 'ground' },
  sparrow: { length: .15, shy: 3.6, pace: 8.5, beat: 14, on: 'ground' },
  tit: { length: .145, shy: 3.6, pace: 7.5, beat: 15, on: 'ground' },
  bullfinch: { length: .165, shy: 4.6, pace: 7.5, beat: 13, on: 'ground' },
  wagtail: { length: .185, shy: 4.5, pace: 8, beat: 11, on: 'ground' },
  crane: { length: 1.15, shy: 34, pace: 11, beat: 2.3, on: 'ground' },
}
export const birdIds = Object.keys(birds)

const [spring, summer, autumn, winter] = [0, 1, 2, 3]
const awake = s => s.timeOfDay !== 'night' && s.weather !== 'thunderstorm'
// The lakes freeze in winter, so the water birds have left by then.
const about = {
  drake: s => s.season !== winter && s.weather !== 'thunderstorm',
  swan: s => s.season !== winter && s.weather !== 'thunderstorm',
  gull: s => s.season !== winter && awake(s),
  swift: s => s.season === summer && awake(s) && !raining(s.weather) && s.weather !== 'mist' && s.weather !== 'snow',
  crow: awake, magpie: awake,
  pigeon: awake,
  sparrow: s => awake(s) && !raining(s.weather),
  tit: s => awake(s) && !raining(s.weather) && s.season !== summer,
  bullfinch: s => awake(s) && !raining(s.weather) && s.season === winter,
  wagtail: s => awake(s) && !raining(s.weather) && s.season < winter && s.weather !== 'snow',
  crane: s => awake(s) && s.season < autumn && s.weather !== 'snow',
}
about.duck = about.duckling = about.drake
export const isAbout = (kind, s) => about[kind](s)

// What a hand can offer them. Ducks, pigeons and sparrows know very well what bread is.
const crumbly = new Set(['borodinsky', 'darnitsky', 'nareznoy', 'kirpich', 'fire-bread', 'bublik', 'sushki', 'solomka', 'semechki', 'palochki',
  'bulochka', 'slivochnaya', 'vatrushka', 'kalitka', 'pirozhok', 'sloyka', 'pryanik', 'kurabye', 'ovsyanoe', 'sweets-jubilee', 'sweets-vanilla', 'sweets-tea'])
export const crumbs = food => crumbly.has(food)
export const crumbIds = [...crumbly]
export const beggars = new Set(['drake', 'duck', 'duckling', 'pigeon', 'sparrow'])
// What a cat would like to catch. Crows and magpies are too much for it.
export const catches = new Set(['pigeon', 'sparrow', 'tit', 'bullfinch', 'wagtail'])
// Small birds also feed beside the streets that the cats use, a few steps from the edge. `ways`
// are the streets, each with its `path` and `length`.
export function besideWays(ways, every = 42) {
  const list = []
  ;[...ways].forEach(({ path, length }, n) => {
    for (let i = 0; i < Math.floor(length / every) || !i && length > 16; i++) {
      const u = min(.92, (i + .3 + .4 * hash(n, i, 251)) * every / length), at = path.getPointAt(u), way = path.getTangentAt(u), off = 3.5 + 3.5 * hash(n, i, 253), kind = hash(n, i, 254)
      if (list.some(o => hypot(o.x - at.x, o.z - at.z) < 20)) continue
      // On the other side of the street where there is a wall or a pond on this one.
      const sides = (hash(n, i, 252) < .5 ? [off, -off] : [-off, off]).map(d => [at.x + way.z * d, at.z - way.x * d])
      list.push({ kinds: kind < .25 ? ['tit', 'sparrow'] : kind < .75 ? ['sparrow'] : ['wagtail', 'sparrow'], x: at.x, z: at.z, sides, id: `c${n}.${i}`, seed: hash(n, i, 255), count: 2 + floor(3 * hash(n, i, 256)) })
    }
  })
  return list
}

// Flocks on the water, close enough to the bank to be seen from there. `water` gives the
// level and the depth at a spot, or nothing on land.
export function waterFlocks(lakes, water) {
  const flocks = [], deep = (x, z) => water(x, z)?.depth > .25
  lakes.forEach(([, ring], lake) => {
    let area = 0
    ring.forEach(([a, b], i) => {
      const [c, d] = ring[(i || ring.length) - 1]
      area += (c * b - a * d) / 2
    })
    const size = abs(area)
    if (size < 900) return
    const groups = min(9, 1 + floor(size / 16000))
    for (let n = 0; n < groups; n++) {
      // From some way along the bank, straight out until there is room to swim.
      for (let go = 0; go < 14; go++) {
        const i = floor(hash(lake, n * 31 + go, 201) * ring.length), [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length]
        const long = hypot(c - a, d - b) || 1, out = 6 + 13 * hash(lake, n * 31 + go, 202), side = area > 0 ? -1 : 1, t = hash(lake, n * 31 + go, 203)
        const x = a + (c - a) * t + side * (d - b) / long * out, z = b + (d - b) * t - side * (c - a) / long * out
        const free = r => [0, 1, 2, 3, 4, 5].every(k => deep(x + r * cos(k * PI / 3), z + r * sin(k * PI / 3)))
        if (!deep(x, z) || !free(3) || flocks.some(f => hypot(f.x - x, f.z - z) < 60)) continue
        flocks.push({ x, z, level: water(x, z).level, id: `w${lake}.${n}`, seed: hash(x, z, 204), size })
        break
      }
    }
  })
  // One pair of swans keeps to the nearest wide lake.
  const wide = flocks.filter(f => f.size > 60000).sort((a, b) => hypot(a.x, a.z) - hypot(b.x, b.z))
  if (wide.length) wide[0].swans = true
  return flocks
}
// Who swims in a flock. Drakes and ducks stay in pairs in spring, in summer some ducks
// lead a brood, and in autumn they gather before they leave.
export function crew(flock, season) {
  const { seed, swans } = flock
  if (swans) return ['swan', 'swan']
  if (season === summer) return seed < .55 ? ['duck', ...Array(5 + floor(seed * 7)).fill('duckling')] : ['drake', 'duck', 'drake'].slice(0, 2 + floor(seed * 1.6))
  const pairs = season === autumn ? 2 + floor(seed * 3) : 1 + floor(seed * 2)
  return Array.from({ length: pairs * 2 }, (_, i) => i % 2 ? 'duck' : 'drake')
}
// Gulls over the larger lakes, and swifts round the blocks of flats.
export function gulls(lakes) {
  const out = []
  lakes.forEach(([level, ring], lake) => {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), wide = Math.max(...xs) - Math.min(...xs), deep = Math.max(...zs) - Math.min(...zs)
    if (wide * deep < 24000) return
    const count = min(6, 1 + floor(wide * deep / 60000))
    for (let n = 0; n < count; n++) {
      // They keep near the banks, where people are.
      const [x, z] = ring[floor(hash(lake, n, 211) * ring.length)]
      out.push({ x, z, level, id: `g${lake}.${n}`, seed: hash(lake, n, 212), count: 1 + floor(3 * hash(lake, n, 213)) })
    }
  })
  return out
}

export function swifts(roofs) {
  const out = []
  for (const [x, z] of roofs) if (out.every(p => hypot(p.x - x, p.z - z) > 130)) out.push({ x, z, id: `s${out.length}`, seed: hash(x, z, 214), count: 4 + floor(5 * hash(x, z, 215)) })
  return out
}

// A row just inside the eaves, using the same roof faces that hold a walker.
// Skip short edges, missing roofs and places where a gable splits the row.
export function roofPigeons(buildings, roof) {
  const out = []
  for (const [id, ring, kind] of buildings) {
    if (kind !== 'apartments') continue
    let edge, longest = 6, area = 0
    ring.forEach(([x, z], i) => {
      const [u, v] = ring[(i + 1) % ring.length], d = hypot(u - x, v - z)
      area += x * v - z * u
      if (d > longest) {
        longest = d
        edge = [(x + u) / 2, (z + v) / 2, (u - x) / d, (v - z) / d]
      }
    })
    if (!edge) continue
    const [x, z, dx, dz] = edge, sign = area > 0 ? 1 : -1
    if (out.some(p => hypot(p.x - x, p.z - z) < 90)) continue
    const seed = hash(x, z, 216), count = 4 + floor(3 * seed)
    const ledge = Array.from({ length: count }, (_, i) => {
      const along = .68 * (i - (count - 1) / 2), inset = sign * (.18 + .2 * hash(x, i, 217))
      const a = x + along * dx - inset * dz, b = z + along * dz + inset * dx
      return { x: a, y: roof.height(a, b, true), z: b }
    })
    if (sign > 0) ledge.reverse() // left to right as they face out
    if (ledge.every(q => Number.isFinite(q.y) && abs(q.y - ledge[0].y) < .45))
      out.push({ x, z, id: 'roof' + id, kind: 'pigeon', seed, ledge, out: Math.atan2(sign * dz, -sign * dx) })
  }
  return out
}

// Where pigeons can always be found by day: open places by the shops, the bus stops, the
// station and the blocks of flats.
export const pigeonSpots = [
  ['kni', -60, -143, 7], ['pyaterochka', 1321, 19, 8], ['station', 801, 1086, 7], ['square', 1107, -131, 9],
  ['solnishko', 1206, 80, 8], ['market', 1293, -95, 9], ['courtyard', 1297, -171, 7],
].map(([id, x, z, count], i) => ({ kind: 'pigeon', x, z, where: 'square', id: 'p-' + id, seed: hash(x, z, 271 + i), count }))

// Whether a spot is under a roof, or as close to a wall as a bird would not go.
export function underRoof(buildings, margin = .7) {
  const grid = new Map(), cell = v => floor(v / 24)
  for (const [, ring] of buildings) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    for (let i = cell(Math.min(...xs) - margin); i <= cell(Math.max(...xs) + margin); i++) for (let j = cell(Math.min(...zs) - margin); j <= cell(Math.max(...zs) + margin); j++) {
      const key = i * 4096 + j
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(ring)
    }
  }
  return (x, z) => !!grid.get(cell(x) * 4096 + cell(z))?.some(ring => {
    let within = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[j], [c, d] = ring[i], u = c - a, v = d - b
      const t = Math.max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
      if (hypot(a + t * u - x, b + t * v - z) < margin) return true
      if (b > z !== d > z && x < a + (z - b) / v * u) within = !within
    }
    return within
  })
}

// Flocks and animal homes are picked in the middle eight tenths of a square.
// Skip whole squares only. The first suitable spot still wins even if it is
// just out of sight, so coming closer reveals the same flock in the same place.
export function* homeSquares({ x, z }, cell, sight) {
  const gap = (i, v) => Math.max(0, (i + .1) * cell - v, v - (i + .1 + .8) * cell)
  for (let i = floor((x - sight) / cell); i <= (x + sight) / cell; i++) {
    const dx = gap(i, x)
    for (let j = floor((z - sight) / cell); j <= (z + sight) / cell; j++)
      if (hypot(dx, gap(j, z)) <= sight) yield [i, j]
  }
}

// Birds on the ground: at most one flock in each square of this size.
export const block = 38
const habits = [
  // By the shops and blocks of flats, by the houses, in the meadows, by the water and at
  // the edge of a wood:
  // [kind, how likely, from, to].
  { place: 'square', list: [['pigeon', .19, 4, 10], ['sparrow', .2, 4, 8], ['crow', .07, 1, 2], ['wagtail', .06, 1, 2], ['bullfinch', .14, 3, 6]] },
  { place: 'yard', list: [['sparrow', .2, 4, 8], ['crow', .1, 1, 3], ['magpie', .1, 1, 2], ['wagtail', .1, 1, 2], ['tit', .09, 2, 4], ['bullfinch', .2, 3, 6]] },
  { place: 'meadow', list: [['crow', .14, 1, 4], ['magpie', .07, 1, 2], ['wagtail', .06, 1, 1]] },
  { place: 'shore', list: [['wagtail', .34, 1, 2], ['crow', .16, 1, 2], ['bullfinch', .1, 2, 5]] },
  { place: 'wood', list: [['tit', .1, 2, 4], ['magpie', .04, 1, 2], ['bullfinch', .13, 2, 5]] },
]
const byPlace = Object.fromEntries(habits.map(({ place, list }) => [place, list]))
function pick(list, roll, s) {
  for (const row of list) {
    const [kind, odds] = row
    if (isAbout(kind, s) && (roll -= odds) < 0) return row
  }
}
// `place(x, z)` names the kind of ground, or nothing where a bird could not stand.
export function groundFlock(i, j, s, place) {
  // One roll per square. Often no kind of ground would give a flock, so
  // there is no need to look for trees, water and walls at up to five spots.
  const roll = hash(i, j, 241)
  if (!habits.some(({ list }) => pick(list, roll, s))) return
  for (let go = 0; go < 5; go++) {
    const x = (i + .1 + .8 * hash(i, j, 221 + go)) * block, z = (j + .1 + .8 * hash(i, j, 231 + go)) * block, where = place(x, z)
    if (!where) continue
    const chosen = pick(byPlace[where], roll, s)
    if (!chosen) return
    const [kind, , least, most] = chosen
    return { kind, x, z, where, id: `${i}.${j}`, seed: hash(i, j, 242), count: least + floor((most - least + 1) * hash(i, j, 243)) }
  }
}

// A pair of cranes walks in the middle of a wide meadow, away from the houses but not
// so far that nobody would ever find them. `lush` is
// 1 where the grass is thickest.
export function cranePair(lush) {
  let best = null, most = 0
  for (let x = -1500; x < 1300; x += 50) for (let z = -1000; z < 1300; z += 50) {
    let sum = 0
    for (let k = 0; k < 9; k++) sum += lush(x + 38 * (k % 3 - 1), z + 38 * (floor(k / 3) - 1))
    sum -= hypot(x, z) / 1100
    if (sum > most) {
      most = sum
      best = { x, z }
    }
  }
  return best && most > 5 ? { kind: 'crane', ...best, where: 'meadow', id: 'cranes', seed: .4, count: 2 } : null
}

// In autumn cranes pass over high up in a wedge, on their way south, and in spring they
// come back. The clock is shared, so friends see the same wedge.
const every = 420, crossing = 95
export function wedge(clock, s) {
  if (s.season !== autumn && s.season !== spring || !awake(s) || raining(s.weather) || s.weather === 'mist' || s.weather === 'snow') return
  const n = floor(clock / every), t = clock - n * every
  if (t > crossing) return
  const count = 13 + 2 * floor(6 * hash(n, 3, 261)), way = (s.season === autumn ? PI * 1.2 : PI * .2) + .5 * (hash(n, 5, 262) - .5)
  return { n, count, way, along: (t / crossing - .5) * 1150, aside: 190 * (hash(n, 7, 263) - .5), height: 85 + 30 * hash(n, 9, 264), t }
}
// Where each bird of the wedge keeps, behind the first one. One side is longer.
export function inWedge(i, clock) {
  const side = i % 2 ? 1 : -1, row = ceil(i / 2) + (side > 0 && i > 8 ? 1 : 0)
  return [side * row * 2.6 + .5 * sin(.5 * clock + 2 * i), -row * 3.1 + .6 * sin(.37 * clock + 5 * i), .5 * sin(.6 * clock + i)]
}
