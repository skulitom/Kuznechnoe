// Every open flower a butterfly or a bee could land on. Most plants are drawn
// by shaders, so this repeats their turning, flowering and swaying.
import * as T from 'three'
import { heatherHeight } from './heath.js'
import { tile } from './plantAtlas.js'
import { grownTo, kinds, plantShape } from './wildPlants.js'

const { sin, cos, floor, hypot, fround, sign, abs, PI } = Math
const fract = v => v - floor(v)
const block = 16
const wind = [1, .42]
const spring = 0, summer = 1, autumn = 2
const gust = (t, x, z) => .68 * sin(t * 1.39 - (.36 * x + .18 * z)) + .32 * sin(t * 2.49 + z * .74 - x * .41)

export function flowerHeads({ patches, painted, cards = [], drawn, wild = [], field = () => [], ground, open = () => true }) {
  const shapes = {}
  for (const kind of ['clover', 'cream', 'heath']) shapes[kind] = plantShape(kind).userData.blooms
  const boxes = (rows, step) => {
    const map = new Map()
    for (let i = 0; i < rows.length; i += step) {
      const p = step === 1 ? rows[i] : rows.slice(i, i + step)
      const key = floor((p.x ?? p[0]) / block) * 1000 + floor((p.z ?? p[2]) / block)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(p)
    }
    return map
  }
  let cardsIn, wildIn, known = new Map(), at
  const p = new T.Vector3()

  // The same numbers as in the plants' vertex shader.
  function bloom(kind, x, y, z, size, season, out) {
    const a = fract(fround(fround(x * 17.543) + fround(z * .75))), b = fract(fround(fround(z * 19.73) + fround(x * .23)))
    if (kind === 'clover' ? season !== summer || b < .37 : kind === 'cream' ? season > summer : season !== summer || size < heatherHeight || b < .6) return
    size *= grownTo(kind, season)
    const turn = a * 6.283, c = cos(turn), s = sin(turn), wide = .86 + .38 * b
    for (const { a: low, b: high, across, width, id } of shapes[kind]) {
      const spots = painted?.[id] ?? [[0, .72]]
      spots.forEach(([u, v], i) => {
        // One spike of heather out of several is plenty.
        if (kind === 'heath' && (i + floor(97 * a)) % 5) return
        p.copy(low).lerp(high, v).addScaledVector(across, u * width / 2)
        const bend = p.y * p.y * size * .108, X = p.x * size * wide, Z = p.z * size * wide
        out.push({ kind, x: x + c * X - s * Z, y: y + p.y * size, z: z + s * X + c * Z, rx: x, rz: z, sx: bend * wind[0], sz: bend * wind[1] })
      })
    }
  }
  function card([x, y, z, h], season, out) {
    if (season > summer || h <= 0) return
    const spire = h > .45 && season === summer && sin(x * .47 + z * .32) + cos(z * .81 - x * .23) > .12
    const blade = 6.28 * fract(z * 13.87 + x * 1.345), tall = spire ? h * 1.42 : h, flip = spire && fract(blade * 1.37) < .5 ? -1 : 1
    for (const [u, v] of drawn?.[spire ? 'spires' : 'umbels'] ?? [[0, .8]])
      out.push({ kind: spire ? 'fireweed' : 'umbel', x, y: y + .08 + (v - .18) * tall, z, rx: x, rz: z, sx: .13 * v * tall, sz: .055 * v * tall,
        side: u * flip * tall * (spire ? .4 : .56), ax: sin(blade), az: cos(blade) })
  }
  function dandelion(plant, season, out) {
    // Two of the three heads are still yellow in spring.
    if (plant.kind !== 'dandelion' || season !== spring) return
    const { x, z, yaw, size, seed } = plant, c = cos(yaw), s = sin(yaw)
    for (let k = 1; k < 3; k++) if (plant.crop >> k & 1) {
      const a = .5 + k * 2.2, r = .035 + .035 * k, h = .295 - .045 * k, X = sin(a) * r * size, Z = cos(a) * r * size, bend = .32 * h * h * size
      out.push({ kind: 'dandelion', plant, k, x: x + c * X + s * Z, y: (plant.y ?? ground(x, z)) + h * size + .012, z: z - s * X + c * Z,
        phase: seed * 5 - .36 * x - .18 * z, sx: bend * (c * wind[0] + s * wind[1]), sz: bend * (c * wind[1] - s * wind[0]) })
    }
  }
  // Warm bare ground between the plants, for the cool months.
  function warm(x, z, out) {
    const a = 2 * PI * fract(x * 7.31 + z * 3.17), u = x + .45 * cos(a), v = z + .45 * sin(a)
    if (open(u, v)) out.push({ kind: 'ground', x: u, y: ground(u, v) + .004, z: v, rx: u, rz: v, sx: 0, sz: 0 })
  }
  function inBlock(key, season) {
    const out = [], rows = patches.get(key) ?? []
    for (let i = 0; i < rows.length; i += 5) {
      const kind = kinds[rows[i + 4]]
      if (shapes[kind]) bloom(kind, rows[i], rows[i + 1], rows[i + 2], rows[i + 3], season, out)
      if ((season === spring || season === autumn) && (i / 5) % 6 === 0) warm(rows[i], rows[i + 2], out)
    }
    cardsIn ??= boxes(cards, 4)
    wildIn ??= boxes(wild, 1)
    for (const row of cardsIn.get(key) ?? []) card(row, season, out)
    for (const plant of wildIn.get(key) ?? []) dandelion(plant, season, out)
    // The wild meadow knows its own open flowers.
    const i = Math.round(key / 1000)
    return out.concat(field(i, key - 1000 * i, season))
  }
  function around(x, z, r, season) {
    if (season !== at || known.size > 300) {
      known = new Map()
      at = season
    }
    const found = []
    for (let i = floor((x - r) / block); i <= floor((x + r) / block); i++)
      for (let j = floor((z - r) / block); j <= floor((z + r) / block); j++) {
        const key = i * 1000 + j
        if (!known.has(key)) known.set(key, inBlock(key, season))
        for (const h of known.get(key)) if (hypot(h.x - x, h.z - z) < r) found.push(h)
      }
    return found
  }
  // Where the flower is right now, in the wind and for somebody looking from s.
  function place(h, time, s, out) {
    const sway = h.phase === undefined ? gust(time, h.rx, h.rz) : sin(time * 1.9 + h.phase)
    out.x = h.x + h.sx * sway
    out.y = h.y
    out.z = h.z + h.sz * sway
    if (h.side) {
      // These pictures turn a little towards the eye.
      const rx = cos(s.yaw), rz = -sin(s.yaw), face = sign(h.ax * rx + h.az * rz) || 1
      const f = .8 * (1 - T.MathUtils.smoothstep(hypot(h.x - s.x, h.z - s.z), 6, 19))
      out.x += h.side * (rx + (h.ax * face - rx) * f)
      out.z += h.side * (rz + (h.az * face - rz) * f)
    }
    return out
  }
  return { around, place }
}

// Whether something small can fly straight from a to b without meeting a house.
export function betweenHouses(buildings) {
  const grid = new Map(), cell = v => floor(v / 16)
  const cells = (ax, az, bx, bz, visit) => {
    for (let i = cell(Math.min(ax, bx)); i <= cell(Math.max(ax, bx)); i++)
      for (let j = cell(Math.min(az, bz)); j <= cell(Math.max(az, bz)); j++) if (visit(i * 1000 + j)) return true
    return false
  }
  for (const [, ring] of buildings) ring.forEach(([bx, bz], i) => {
    const [ax, az] = ring.at(i - 1), wall = [ax, az, bx, bz]
    cells(...wall, key => {
      if (!grid.has(key)) grid.set(key, [])
      grid.get(key).push(wall)
    })
  })
  const turn = (ax, az, bx, bz, x, z) => (bx - ax) * (z - az) - (bz - az) * (x - ax)
  return (ax, az, bx, bz) => !cells(ax, az, bx, bz, key => grid.get(key)?.some(([cx, cz, dx, dz]) =>
    turn(ax, az, bx, bz, cx, cz) * turn(ax, az, bx, bz, dx, dz) < 0 && turn(cx, cz, dx, dz, ax, az) * turn(cx, cz, dx, dz, bx, bz) < 0))
}
