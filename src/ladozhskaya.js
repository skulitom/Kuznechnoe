import * as T from 'three'
import { paving } from './paving.js'
import { blot, roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import { standingWater } from './hike.js'
import { dormitory } from './dormitory.js'
import {
  asphaltEnd, asphaltPads, beside, bushes, byFront, cracks, crumbled, dormitoryId, drives, frontAt, gasPost, gravelPads, greenFence, gritHeap, holes, ladozhskaya, laneLength,
  laneWidth, lampPole, levels, maple, onLadozhskaya, onLadozhskayaFloor, pole, porches, reeds, sheds, shop, shopPole, spot, stones, thickets, trees, wells, workshop, yardFrom,
} from './ladozhskayaPlan.js'

const { sin, cos, max, sqrt, hypot, atan2, ceil, floor, PI } = Math
const tar = 0xb9aba0, dirt = 0x9d8a77, grit = 0xb3a091

// Old asphalt from the kerbs of Pionerskaya to the yard, and again past the last door. The track to
// the east is brown dirt. Returns true when it has laid this line of the map.
export function ladozhskayaRoad(line, name, w, { strip, asphalt, gravel }) {
  const [x, z] = line[0]
  if (name === ladozhskaya) {
    strip(gravel, beside(13.4, yardFrom, 0), laneWidth + 1.1, .056, grit)
    strip(asphalt, beside(12.4, yardFrom, 0), laneWidth, .087, tar)
    strip(gravel, beside(asphaltEnd - 6, laneLength, 0), 4.6, .06, dirt)
    for (const { line, width } of drives) strip(gravel, line, width, .058, dirt)
    return true
  }
  // The track past No. 6 ends at the edge of the yard, and the loop on the map is the yard itself.
  if (x === 1348.2 && z === -390) { strip(gravel, line.slice(0, 6), 4.4, .064, dirt); return true }
  if (x === 1245.7 && z === -419.7) return true
  if (x === 1281.3 && line.length === 2 && w === 4) { strip(gravel, [line[0], [1281, -426], [1280.4, -434]], 4, .062, dirt); return true }
  return false
}

export function ladozhskayaStreet(kit) {
  const { data, H, V, frame, rod, cable, solid, tops, plants, petals, asphalt, gravel, roads, strip, boulder, garageBatches, roadLookup, scene, season, overcast } = kit
  if (!data.buildings.some(([id]) => id === dormitoryId)) return
  let seed = 1302596859
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const at = (x, z, a = 0) => frame(x, H(x, z), z, a)
  const { wire, heap } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)

  dormitory(kit)
  yard({ H, asphalt, gravel, roads, strip, plants, scene, season, overcast }, rand)
  blueShop({ at, H, solid, garageBatches, rod })
  workshopSix({ H, V, frame, rod, solid, garageBatches })
  // With the roofs, so that snow lies on it in winter.
  heap(at(gritHeap.x, gritHeap.z, .3), gritHeap, tops, [0x9c887d, 0xa08d83, 0x958177], rand)

  // Timber poles and their wires. The one by the track keeps its lamp and leans on a strut.
  const timber = ([x, z], high, turn, wood) => {
    const post = at(x, z, turn)
    rod(post.local(0, -.3, 0), post.local(.12, high, 0), .115, wood)
    post.box(.11, high - .4, 0, .09, .09, 1.1, 0x5f574d)
    for (const v of [-.46, .46]) rod(post.local(.11, high - .36, v), post.local(.11, high - .16, v), .034, 0xc9ccc6)
    return { ...post, ends: [-.46, .46].map(v => post.local(.11, high - .15, v)) }
  }
  const lit = timber(lampPole, 8.3, .3, 0x857866), first = timber(pole, 7.9, .5, 0x7c6f60), second = timber(shopPole, 7.6, -1.2, 0x8a7a63)
  lit.lamp([.1, 7.1, .1], [.1, 7.7, 1.9], .86)
  rod(lit.local(2.4, -.3, -.7), lit.local(.1, 6, 0), .1, 0x8d8068)
  const wall = (u, w, y) => { const [x, z] = byFront(u, w); return V(x, H(1217.2, -432.3) + y, z) }
  const block3 = (x, z, y) => V(x, H(1211.9, -359.6) + y, z)
  for (const i of [0, 1]) {
    wire(first.ends[i], second.ends[i])
    wire(second.ends[i], wall(62.8 - i * .2, -14.5, 6.1).lerp(wall(5 - i * .2, -14.5, 6.1), 1))
    wire(lit.ends[i], wall(44 + i, .06, 9.2))
    wire(lit.ends[i], V(1275 + i * .3, H(1275, -441.7) + 4.3, -441.6))
  }
  wire(first.local(.11, 7.6, 0), V(1148.4, H(1148.4, -383.1) + 12.4, -383.1), .5)
  for (const [i, [u, w]] of [[.6, -1], [.4, -5.2], [.4, -9.8]].entries()) wire(block3(1211.9 - i * .8, -359.6 + i * 2, 16.6 + .2 * i), wall(u, w, levels.eaves + .4 + .1 * i), 1.1 + .4 * i)
  wire(V(1148.4, H(1148.4, -383.1) + 16.4, -383.1), wall(.4, -13.7, levels.eaves + .5), 1.6)

  // Concrete rings of the wells, a rusty marker over the gas main and field stones.
  for (const [i, [x, z, r, h]] of wells.entries()) {
    const { local } = at(x, z)
    rod(local(0, -.3, 0), local(0, h, 0), r, [0xa6a297, 0x9c978b, 0xb0aca1][i])
    rod(local(0, h, 0), local(0, h + .09, 0), r + .05, 0x8f8b80)
    rod(local(.1 * r, h + .08, 0), local(.1 * r, h + .115, 0), r * .42, 0x55504a)
  }
  {
    const { local, box } = at(...gasPost)
    rod(local(0, -.2, 0), local(0, 1.5, 0), .03, 0x8b4f38)
    box(0, 1.42, .04, .27, .17, .012, 0xd06a2c)
  }
  for (const [x, z, w, h, turn] of stones) boulder(x, z, w, h, turn, 0xa89a90, -.12 * h)
  for (const [x, z, a, w, d, h] of sheds) {
    const { local: p, box } = at(x, z, a), r = w / 2, l = d / 2, { boards, cover } = garageBatches
    for (const [[u, v], [U, W]] of [[[-r, l], [r, l]], [[r, l], [r, -l]], [[r, -l], [-r, -l]], [[-r, -l], [-r, l]]]) {
      const n = hypot(U - u, W - v) / 2.4, high = k => h + .32 * k / l
      boards.face([p(u, -.5, v), p(U, -.5, W), p(U, high(W), W), p(u, high(v), v)], 0x8b857a, [0, 0, n, 0, n, (high(W) + .5) / 2.4, 0, (high(v) + .5) / 2.4])
    }
    cover(p(-r - .2, h + .4, l + .2), p(r + .2, h + .4, l + .2), p(-r - .2, h - .3, -l - .2), 0x6d6a63)
    box(-.3, .85, l + .02, .85, 1.75, .04, 0x5f574b)
  }

  growth({ H, V, at, rod, plants, petals, roadLookup, scene, season, Batch: kit.Batch }, rand)
}

// Asphalt with patches, cracks and puddles, and packed gravel that has crept over its edges.
function yard({ H, asphalt, gravel, roads, strip, plants, scene, season, overcast }, rand) {
  const laid = (ring, scale) => ring.map(([x, z]) => [x, z, x / scale, z / scale])
  for (const ring of gravelPads) paving(gravel, laid(ring, 4), .061, new T.Color(grit), H)
  for (const [i, ring] of asphaltPads.entries()) paving(asphalt, laid(ring, 4), .0885 + .0005 * i, new T.Color(tar), H)
  const place = (x, z, turn) => (s, off) => [x + cos(turn) * s - sin(turn) * off, z + sin(turn) * s + cos(turn) * off]
  const pools = []
  for (const [x, z, long, wide, turn, water] of holes) {
    const spot = place(x, z, turn)
    if (water) { pools.push({ long: long * .85, wide: wide * .9, spot }); continue }
    blot(roads, [0, 0, long * 1.2, wide * 1.25], .101, 0x8d8073, { spot, H })
    blot(roads, [0, 0, long, wide], .104, 0x786c60, { spot, H })
  }
  for (const edge of crumbled) for (let i = 1; i < edge.length; i++) {
    const [[a, b], [c, d]] = [edge[i - 1], edge[i]], n = ceil(hypot(c - a, d - b) / .8)
    for (let k = 0; k < n; k++) {
      const t = (k + rand()) / n, r = .35 + .75 * rand() ** 2
      blot(asphalt, [0, 0, r * 1.5, r], .0865 + .0004 * (k % 4), tar, { spot: place(a + (c - a) * t, b + (d - b) * t, 3 * rand()), H })
    }
  }
  for (const line of cracks) {
    const points = []
    for (let i = 1; i < line.length; i++) {
      const [[a, b], [c, d]] = [line[i - 1], line[i]], n = ceil(hypot(c - a, d - b) / .45)
      for (let k = i > 1 ? 1 : 0; k <= n; k++) points.push([a + (c - a) * k / n + .14 * (rand() - .5), b + (d - b) * k / n + .14 * (rand() - .5)])
    }
    strip(roads, points, .032, .1125, 0x5f564d)
    for (const [x, z] of points) if (rand() < .3) plants.meadow.push(x, H(x, z) + .05, z, .07 + .09 * rand())
  }
  const water = standingWater(H, { overcast, season }, pools, { lift: .108, open: 1 })
  water.name = 'dormitory yard puddles'
  scene.add(water)
}

// White ribbed sheets, blue corners and a low blue roof.
function blueShop({ at, H, solid, garageBatches, rod }) {
  const { x, z, angle, wide, deep, high, rise } = shop, { local, box } = at(x, z, angle), r = wide / 2, l = deep / 2, blue = 0x3272b8, dark = 0x1d3f8c
  const sill = max(0, ...[[-r, l], [r, l], [r, -l], [-r, -l]].map(([u, v]) => { const p = local(u, 0, v); return H(p.x, p.z) - H(x, z) })) + .12, top = sill + high
  const white = [0xe5e8e6, 0xd2d6d5]
  for (const [[u, v], [U, W]] of [[[-r, l], [r, l]], [[r, l], [r, -l]], [[r, -l], [-r, -l]], [[-r, -l], [-r, l]]]) {
    const long = hypot(U - u, W - v), n = ceil(long / .13), nx = (W - v) / long, nz = (u - U) / long
    const edge = (k, y) => { const t = k / n, out = k % 4 < 2 ? .02 : 0; return local(u + (U - u) * t - nx * -out, y, v + (W - v) * t - nz * out) }
    for (let k = 0; k < n; k++) solid.face([edge(k, sill), edge(k + 1, sill), edge(k + 1, top), edge(k, top)], white[k % 2])
    solid.face([local(u, -.7, v), local(U, -.7, W), local(U, sill, W), local(u, sill, v)], 0x8c887d)
  }
  for (const [u, v] of [[-r, l], [r, l], [r, -l], [-r, -l]]) box(u, (sill + top) / 2, v, .24, high, .24, blue)
  for (const k of [-1, 1]) {
    garageBatches.cover(local(-r - .35, top + .02, k * (l + .4)), local(r + .35, top + .02, k * (l + .4)), local(-r - .35, top + rise, 0), blue)
    box(0, top - .02, k * (l + .4), wide + .74, .2, .05, dark)
    box(0, top - .13, k * (l + .2), wide + .7, .03, .42, 0xb9bcba)
    solid.face([local(k * (r + .3), top - .1, -l - .4), local(k * (r + .3), top - .1, l + .4), local(k * (r + .3), top + rise - .02, 0)], blue, null, [0, 1, 2])
  }
  rod(local(-r - .35, top + rise + .02, 0), local(r + .35, top + rise + .02, 0), .06, dark)
  // A window of three panes left of the middle, and the door in the west end.
  for (const [u, w, panes] of [[-1.5, 1.9, 3]]) {
    const y = sill + 1.62, h = 1.25
    box(u, y, l + .035, w + .16, h + .16, .06, 0xf0f1ee)
    for (let i = 0; i < panes; i++) solid.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => local(u - w / 2 + (i + .5) * w / panes + a * (w / panes - .09) / 2, y + b * (h - .09) / 2, l + .08)), [0x38464a, 0x2f3c40, 0x414f52][i])
    box(u, y - h / 2 - .11, l + .1, w + .24, .04, .17, 0xb9bcba)
  }
  box(-r - .03, sill + 1.03, .55, .06, 2.1, 1, 0x3a2a22)
  box(-r - .07, sill + 1.02, .55, .04, 2, .88, 0x6d4634)
  box(-r - .1, sill + 1.05, .23, .03, .16, .05, 0xb6b0a0)
  box(-r - .6, sill - .26, .55, 1.2, .5, 1.7, 0x9d998d)
  box(-r - 1.32, sill - .4, .55, .36, .46, 1.7, 0x928e82)
  solid.face([local(-r, top - .5, -.3), local(-r - .95, top - .72, -.3), local(-r - .95, top - .72, 1.4), local(-r, top - .5, 1.4)], blue)
}

// No. 6: a white garage under a red-brown roof, a lower one beside it, and dark boards behind.
function workshopSix({ H, V, frame, rod, solid, garageBatches }) {
  const { cover, boards } = garageBatches, { hall, garage, loft, porch, back } = workshop
  const base = H(1275.4, -441) - .02, roof = 0x6b3a30, white = [0xdcdcd4, 0xcfd0c9], timber = 0x5b4838
  const p = (x, y, z) => V(x, base + y, z)
  // Walls run south, east, north and west, so that the outside always lies on the right hand.
  const sides = ({ west, east, south, north }) => [[[west, south], [east, south]], [[east, south], [east, north]], [[east, north], [west, north]], [[west, north], [west, south]]]
  function siding(box, high, tones, top = () => high) {
    const n = ceil((high - .3) / .22)
    for (const [[a, b], [c, d]] of sides(box)) {
      solid.face([p(a, -1.4, b), p(c, -1.4, d), p(c, .3, d), p(a, .3, b)], 0x7f7b71)
      for (let i = 0; i < n; i++) {
        const lo = .3 + (high - .3) * i / n, hi = .3 + (high - .3) * (i + 1) / n
        solid.face([p(a, lo, b), p(c, lo, d), p(c, hi, d), p(a, hi, b)], tones[i % tones.length])
      }
      // Rip the last courses to the underside of the sloping sheets.
      // The high edge has complete boards, the ends taper to a point.
      const l = top(a, b) - high, r = top(c, d) - high
      const rows = ceil(max(l, r) / .22)
      const point = (u, t) => p(a + (c - a) * u, high + max(l, r) * t, b + (d - b) * u)
      for (let i = 0; i < rows; i++) {
        const lo = i / rows, hi = (i + 1) / rows
        const pts = [point(l ? 0 : lo, lo), point(r ? 1 : 1 - lo, lo), point(r ? 1 : 1 - hi, hi)]
        if (hi < 1 || (l && r)) pts.push(point(l ? 0 : hi, hi))
        solid.face(pts, tones[(i + n) % tones.length], null, pts.length === 3 ? [0, 1, 2] : undefined)
      }
    }
  }
  // Both lean-tos meet a taller wing. Use the actual overhanging sheet
  // to set the cut line on the walls, including the low end.
  function leanTo(box, first, last, opposite) {
    cover(p(...first), p(...last), p(...opposite), roof)
    const [x, y, z] = first, [X, Y, Z] = opposite
    const top = (u, w) => y + (Y - y) * (x === X ? (w - z) / (Z - z) : (u - x) / (X - x))
    const low = top(box.east, box.south)
    siding(box, low, white, top)
    const far = [last[0] + X - x, Y, last[2] + Z - z]
    for (const [a, b] of [[first, opposite], [last, far], [opposite, far]]) {
      const down = ([u, h, w]) => p(u, h - .115, w)
      solid.face([down(a), down(b), p(...b), p(...a)], 0x4b2b25)
    }
  }
  const planks = (a, b, tint, w = 0) => {
    const [x, z, lo, hi] = a, [X, Z, LO, HI] = b, n = hypot(X - x, Z - z) / 2.4
    boards.face([p(x, lo, z + w), p(X, LO, Z + w), p(X, HI, Z + w), p(x, hi, z + w)], tint, [0, lo / 2.4, n, LO / 2.4, n, HI / 2.4, 0, hi / 2.4])
  }
  // Two slopes over a box, with the ridge from west to east or from south to north.
  function gabled({ west, east, south, north }, eave, rise, lap = .45, tint = roof, wall = 0xd0d0c8) {
    const mid = (west + east) / 2
    for (const [x, k] of [[west, -1], [east, 1]]) cover(p(x + k * lap, eave - .12, south + lap), p(x + k * lap, eave - .12, north - lap), p(mid, eave + rise, south + lap), tint)
    const edge = eave - .12 + lap * (rise + .12) / (mid - west + lap)
    for (const z of [south, north]) solid.face([
      p(west, eave, z), p(east, eave, z), p(east, edge, z), p(mid, eave + rise, z), p(west, edge, z),
    ], wall, null, [0, 1, 2, 0, 2, 4, 4, 2, 3])
    for (const [x, k] of [[west, -1], [east, 1]]) for (const z of [south + lap, north - lap]) rod(p(x + k * lap, eave - .14, z), p(mid, eave + rise - .02, z), .05, 0x4b2b25)
  }
  siding(hall, hall.high, white)
  gabled(hall, hall.high, 1.15)
  leanTo(garage, [garage.west - .1, garage.high + .75, garage.north], [garage.east + .35, garage.high + .75, garage.north],
    [garage.west - .1, garage.high - .08, garage.south + .5])
  leanTo(porch, [porch.west, porch.high + .7, porch.south + .35], [porch.west, porch.high + .7, porch.north - .3],
    [porch.east + .35, porch.high - .05, porch.south + .35])

  // Garage doors of ribbed steel, the dark slit of a window, the brown door and a blue board without words.
  const face = hall.south + .03
  const gate = (x, w, h, z, tint) => {
    solid.face([p(x - w / 2 - .1, -.2, z), p(x + w / 2 + .1, -.2, z), p(x + w / 2 + .1, h + .1, z), p(x - w / 2 - .1, h + .1, z)], 0x6f6f69)
    const n = ceil(h / .5)
    for (let i = 0; i < n; i++) solid.face([p(x - w / 2, i * h / n, z + .02), p(x + w / 2, i * h / n, z + .02), p(x + w / 2, (i + .94) * h / n, z + .035), p(x - w / 2, (i + .94) * h / n, z + .035)], tint)
  }
  gate(1276, 3.4, 3, face, 0xc3c5bf)
  gate(1281.7, 2.6, 2.3, garage.south + .03, 0xb6b8b2)
  const plate = (x, y, w, h, z, tint, depth = .05) => frame(x, base + y, z, 0).box(0, 0, 0, w, h, depth, tint)
  plate(1273.1, 3.62, 1.5, .42, face, 0x2b3234)
  plate(1272.9, 1.02, .86, 2.05, face, 0x5e4334)
  plate(1278.7, 1.75, .7, .95, face, 0x3a5f92)

  // Two storeys of dark boards. The roof drops from a ridge near the east wall down to the west.
  const { west, east, south, north, low, high } = loft, ridge = east - 1.5, crest = high + .75
  planks([west, south, 2, low], [ridge, south, 2, crest], timber)
  planks([ridge, south, 2, crest], [east, south, 2, high], timber)
  planks([east, south, 0, high], [east, north, 0, high], timber)
  planks([east, north, 0, high], [ridge, north, 0, crest], timber)
  planks([ridge, north, 0, crest], [west, north, 0, low], timber)
  planks([west, north, 0, low], [west, south, 0, low], timber)
  cover(p(west - .4, low - .12, south + .45), p(west - .4, low - .12, north - .4), p(ridge, crest, south + .45), roof)
  cover(p(east + .4, high - .16, south + .45), p(east + .4, high - .16, north - .4), p(ridge, crest, south + .45), roof)
  rod(p(ridge, crest + .02, south + .45), p(ridge, crest + .02, north - .4), .07, 0x4b2b25)
  const wx = (west + east) / 2 + .7, wy = low - .2
  plate(wx, wy, 3.5, 1.5, south + .02, 0xe8e8e2)
  for (const i of [-1, 0, 1]) plate(wx + i * 1.12, wy, 1, 1.26, south + .04, 0x334046, .04)
  for (const z of [south - 3, south - 7.4]) { frame(east + .02, base + 4.9, z, PI / 2).box(0, 0, 0, 1.3, 1.3, .06, 0xe2e2da); frame(east + .05, base + 4.9, z, PI / 2).box(0, 0, 0, 1.06, 1.06, .04, 0x334046) }

  siding(back, back.high, [0x8a7560, 0x7f6b57])
  gabled(back, back.high, back.rise, .5, roof, 0x7a6552)

  // Green sheets round the yard on the east side.
  for (let i = 1; i < greenFence.length; i++) {
    const [[a, b], [c, d]] = [greenFence[i - 1], greenFence[i]], long = hypot(c - a, d - b), n = ceil(long / .22), nx = (d - b) / long, nz = (a - c) / long
    const edge = (k, up) => { const t = k / n, out = k % 4 < 2 ? .02 : -.02, x = a + (c - a) * t + nx * out, z = b + (d - b) * t + nz * out; return V(x, H(x, z) + up, z) }
    for (let k = 0; k < n; k++) solid.face([edge(k, .05), edge(k + 1, .05), edge(k + 1, 1.95), edge(k, 1.95)], k % 2 ? 0x2f5c3c : 0x37684a)
    for (let s = 0; s <= long; s += 2.5) { const x = a + (c - a) * s / long - nx * .06, z = b + (d - b) * s / long - nz * .06; rod(V(x, H(x, z) - .3, z), V(x, H(x, z) + 1.9, z), .03, 0x4c524e) }
  }
}

function growth({ H, V, at, rod, plants, petals, roadLookup, scene, season, Batch }, rand) {
  const free = (x, z, room) => !onLadozhskayaFloor(x, z, room) && !roadLookup.blocked(x, z, null, room)
  for (const tree of trees) plants.trees.push(tree)
  const bush = (x, z, h, room = .12 + .3 * h) => { if (free(x, z, room)) plants.shrubs.push(x, H(x, z) - .05 - .09 * h, z, h, 4 + floor(4 * rand()), .15 + .7 * rand(), .3 + .65 * rand(), rand()) }
  const grass = (x, z, h, room = .1) => { if (free(x, z, room)) plants.meadow.push(x, H(x, z) - .03, z, h) }
  for (const [x, z, r, h, n] of bushes) for (let i = 0; i < n; i++) {
    const t = 2.4 * i + rand(), q = r * sqrt((i + .4) / n)
    bush(x + q * cos(t), z + q * sin(t), h * (1.06 - .5 * (q / r) ** 2 + .24 * (rand() - .5)), .16)
  }
  for (const [x, z, rx, rz, n, low, high, birch] of thickets) for (let i = 0; i < n; i++) {
    const t = 2.4 * i + .5 * rand(), q = sqrt((i + .5) / n), a = x + rx * q * cos(t), b = z + rz * q * sin(t)
    if (free(a, b, 1.1)) plants.trees.push([a, b, low + (high - low) * rand(), rand() < birch ? floor(2 * rand()) : rand() < .55 ? 2 : 3])
    for (let k = 0; k < 2; k++) bush(a + 3 * (rand() - .5), b + 3 * (rand() - .5), 1 + 1.7 * rand())
  }

  leaningMaple({ at, rod, plants }, rand)
  // Nettles and long grass below the windows, on both long sides.
  for (let i = 0; i < 1500; i++) {
    const lane = i % 3 > 0, u = 68 * rand(), w = lane ? .15 + 3.4 * rand() : -14.6 - 5 * rand(), [x, z] = byFront(u, w)
    grass(x, z, .2 + .24 * rand() + .22 * max(0, 1 - (lane ? w : -14.4 - w)) * rand(), .06)
  }
  // Uncut hay between the west wall and the pines, with paths trodden to both porches.
  for (let i = 0; i < 5600; i++) {
    const u = -7 + 80 * rand(), w = -15.4 - 34 * rand() ** 1.2, [x, z] = byFront(u, w), patch = sin(.23 * x + sin(.19 * z)) + cos(.21 * z)
    if (porches.some(({ from, to }) => Math.abs(u - (from + to) / 2 - .3 * sin(.4 * w)) < .5)) continue
    if (free(x, z, .2)) (i % 4 ? plants.meadow : plants.grass).push(x, H(x, z) - .04, z, .26 + .3 * rand() + .08 * patch)
    if (i % 60 === 0) plants.flowers.push(x, H(x, z), z, .5 + .4 * rand())
  }
  for (const n of [0, 1]) for (let i = 0; i < 90; i++) bush(...byFront(68 * rand(), n ? .5 + 1.8 * rand() : -14.9 - 1.4 * rand()), .4 + .7 * rand(), .1)
  // The mown island by the lane, rough edges round the yard and the ground under the thickets.
  for (let i = 0; i < 1300; i++) {
    const x = 1190 + 26 * rand(), z = -388 + 24 * rand()
    grass(x, z, .09 + .1 * rand())
    if (i % 26 === 0 && free(x, z, .2)) dandelion(petals, x, H(x, z), z, i, .8 + .4 * rand())
  }
  // The green towards No. 1, thick with dandelions round the wells.
  for (let i = 0; i < 3400; i++) {
    const x = 1153 + 32 * rand(), z = -383 + 30 * rand(), patch = sin(.4 * x + sin(.3 * z)) + cos(.34 * z)
    grass(x, z, .15 + .16 * rand() + .04 * patch)
    if (i % 17 === 0 && patch > -.4 && free(x, z, .2)) dandelion(petals, x, H(x, z), z, i, .9 + .4 * rand())
  }
  for (let i = 0; i < 9400; i++) {
    const x = 1216 + 80 * rand(), z = -484 + 114 * rand(), [u, w] = frontAt(x, z)
    if (!onLadozhskaya(x, z) || (w < .1 && u > 0 && u < 68)) continue
    const patch = sin(.31 * x + sin(.17 * z)) + cos(.27 * z)
    grass(x, z, .17 + .26 * rand() + .07 * patch)
    if (i % 41 === 0 && patch > 0 && free(x, z, .2)) plants.flowers.push(x, H(x, z), z, .5 + .4 * rand())
  }
  // Tufts along the edge of the asphalt and in the packed gravel.
  for (let i = 0; i < 620; i++) {
    const s = 13 + (laneLength - 14) * rand(), off = (rand() < .5 ? -1 : 1) * (laneWidth / 2 + .15 + .8 * rand()), [x, z] = spot(s, off)
    if (s < yardFrom || s > asphaltEnd) plants.meadow.push(x, H(x, z) + .03, z, .07 + .13 * rand())
  }
  for (let i = 0; i < 520; i++) {
    const x = 1208 + 34 * rand(), z = -411 + 27 * rand()
    if (!gravelPads.slice(0, 3).some(ring => odd(ring, x, z)) || sin(.9 * x) + cos(.7 * z + .4 * x) < .3) continue
    plants.meadow.push(x, H(x, z) + .04, z, .06 + .1 * rand())
  }

  // Last year's reed, with its plumes, on the wet ground by the drive.
  const batch = new Batch()
  for (const [x, z, rx, rz, n] of reeds) for (let i = 0; i < n; i++) {
    const t = 2.4 * i, q = sqrt((i + .5) / n), a = x + rx * q * cos(t) + .5 * rand(), b = z + rz * q * sin(t) + .5 * rand()
    if (!free(a, b, .25)) continue
    const y = H(a, b), h = 1.3 + 1 * rand(), way = 6.28 * rand(), lean = .1 + .3 * rand(), c = cos(way), s = sin(way), tone = [0xc0ae83, 0xb39f74, 0xa8966e][floor(3 * rand())]
    const p = (k, off) => V(a + c * lean * k * k + s * off, y - .05 + h * k, b + s * lean * k * k - c * off)
    batch.face([p(0, -.009), p(0, .009), p(.86, .006), p(.86, -.006)], tone)
    batch.face([p(.8, -.004), p(.88, -.045), p(1.04, 0), p(.88, .045)], 0x8d7560)
    for (const k of [.35, .6]) { const d = .3 + .2 * rand(), e = rand() < .5 ? -1 : 1; batch.face([p(k, -.008), p(k, .012), V(a + c * lean * k * k + e * d * s, y + h * k + .16, b - e * d * c)], tone, null, [0, 1, 2]) }
  }
  const stand = batch.finish(scene)
  stand.name = 'reed by the workshop drive'
  stand.material.userData.streetObjects = true
  stand.material.onBeforeCompile = shader => {
    shader.uniforms.season = season
    // Thin stems take the light of the ground around them, whichever way they face.
    shader.fragmentShader = 'uniform vec3 season;\n' + shader.fragmentShader.replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);`).replace('#include <color_fragment>', `
      #include <color_fragment>
      // Green in summer, straw for the rest of the year.
      float summer = 1. - clamp(season.x + season.y + season.z, 0., 1.);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .84, .42), .72 * summer);`)
  }
}
const odd = (ring, x, z) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) hit = !hit
  }
  return hit
}

// The old ash-leaved maple by the canopy: one bowed trunk that leans over the yard, forks at three
// metres and carries a wide, loose crown up to the fourth floor.
function leaningMaple({ at, rod, plants }, rand) {
  const [x, z] = maple, { local } = at(x, z, atan2(.35393, .93526)), bark = [0x5d5349, 0x685d51, 0x544b42], crowns = []
  const limb = (points, r0, r1) => {
    for (let i = 1; i < points.length; i++) rod(local(...points[i - 1]), local(...points[i]), r0 + (r1 - r0) * (i - .5) / (points.length - 1), bark[i % 3])
  }
  // u leans away from the wall, w runs along it.
  limb([[-.1, -.35, 0], [.12, .7, .04], [.5, 1.7, .1], [1.05, 2.6, .12], [1.5, 3.3, .1]], .27, .2)
  for (let j = 0; j < 12; j++) {
    const t = j * 2.4 + .4 * rand(), low = j < 3 ? .5 : 1, reach = [2.9, 3.6, 1.2, 2.1][j % 4] + 1.1 * rand(), top = 5.6 + 5.6 * (1 - reach / 4.8) + 1.1 * rand()
    const from = j < 3 ? [1.05, 2.6, .12] : [1.5, 3.3, .1], to = [from[0] + .5 + reach * cos(t) * .86, top * low + 5.4 * (1 - low), from[2] + reach * sin(t) * 1.2]
    if (to[0] < -1.5) to[0] = -1.5 + .4 * rand()
    const points = [[0, 0], [.3, .36], [.66, .74], [1, 1]].map(([out, up]) => [from[0] + (to[0] - from[0]) * out, from[1] + (to[1] - from[1]) * up, from[2] + (to[2] - from[2]) * out])
    limb(points, .1, .03)
    for (const [i, k, size] of [[0, .95, 1.7], [1, .8, 2], [2, .5, 2.2], [2, 1, 2.5]]) {
      const [q, r] = [points[i], points[i + 1]], tip = q.map((v, n) => v + (r[n] - v) * k + [1.5, .9, 1.5][n] * (rand() - .5))
      rod(local(...q), local(...tip), .022, bark[2])
      const p = local(...tip)
      const wide = .9 + .3 * rand()
      crowns.push([p.x, p.y - .6 * size, p.z, size * wide, .6 / wide])
    }
  }
  plants.trees.push([x, z, 10.6, 2, 0, crowns])
}
