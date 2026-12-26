import { roadFurniture } from './roadFurniture.js'
import { joined } from './streetLine.js'
import { crossSection, roadSections } from './paving.js'
import { dist, mix } from './lineGeometry.js'
import { driveStart, onRailApron } from './zelyonaya.js'
import {
  zelyonayaName, laneWidth, laneLength, spot, backLane, plotDrive, sideTracks, plotTrees, woodTrees, polePlaces, bracedPole, lampPoles, cellar, slab, beds,
  hedges, rubble, gasPost, woodpiles, onPlotFloor,
} from './zelyonayaPlan.js'

const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// Packed pinkish dirt from the highway to the ponds, and the drives between the plots.
// Returns true when it has laid this line of the map.
export function zelyonayaRoad(line, name, w, { strip, gravel, footway, boulder }) {
  if (name === zelyonayaName && w === laneWidth) {
    strip(gravel, joined(line, [driveStart]), w, .087, 0xc3b3a6)
    for (const stone of rubble) boulder(...stone, 0xcfc8b8)
    return true
  }
  if (same(line, backLane)) {
    strip(gravel, line.slice(0, 7), 4, .078, 0xb5aba0)
    // At either end of the grass track the wheels still share a bed
    // of loose gravel. Leave those nodes intact for the junctions.
    const start = mix(line[6], line[7], 5 / dist(line[6], line[7]))
    const end = mix(line[15], line[14], 6 / dist(line[15], line[14]))
    for (const pair of [[line[6], start], [end, line[15]]])
      strip(footway, pair, 2.3, .044, 0xb0a48a, 2.9)
    // Match the spacing of the gravel ruts around each bend. Both
    // treads use the shared path tiles, leaving the grass between them.
    const bends = roadSections([start, ...line.slice(7, 15), end], 1.15)
    for (const side of [-.79, .79])
      strip(footway, bends.map(p => crossSection(p, side)), .72, .044, 0xb0a48a, 2.9)
    strip(gravel, line.slice(15), 5.2, .078, 0xbfb1a4)
    return true
  }
  if (same(line, plotDrive)) {
    strip(gravel, line.slice(0, 3), 3.7, .07, 0xb7ada3)
    strip(footway, line.slice(2), 1.5, .044, 0xa69a80, 2.6)
    return true
  }
  if (w === 4 && sideTracks.has(line[0].join())) {
    const wide = sideTracks.get(line[0].join())
    if (wide) strip(gravel, line, wide, .07, 0xada393)
    else strip(footway, line, 1.9, .044, 0xa69a80, 2.6)
    return true
  }
  return false
}

export function plotAccess({ strip, apron, gravel }) {
  // The pale drive turns between the shed and the small tree, then
  // passes through the fence opening to the middle of the back lane.
  const drive = [[596.6, 491.4], [596.2, 494.4], [596.05, 497.9], [597.7, 500.7],
    [600.4, 503.7], [602.8, 507.6], mix(backLane[15], backLane[14], .14)]
  strip(apron, drive, 3.3, .05, 0xc6c0b2, 3.6)
  // Keep the rear edge under the timber and old concrete. The near
  // edge of the turning place meets the narrower drive along its length.
  strip(gravel, [[497.8, 315.1], [512.6, 312.7]], 11.2, .033, 0xb8ac9f, 4.6)
}

export function zelyonayaStreet({ H, V, frame, rod, cable, solid, tops, apron, strip, gravel, plants, garageBatches, roadLookup }) {
  let seed = 61115920
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, spot)

  // Bare timber poles with one cross-arm. The first stands on the bend between two braces.
  const lit = new Set(lampPoles)
  let last
  for (const [i, pole] of polePlaces.entries()) {
    const [x, z, high = 8.4] = pole
    let turn = 0, nearest = Infinity
    for (let s = 0; s < laneLength; s += 6) {
      const [a, b, angle] = spot(s), d = Math.hypot(a - x, b - z)
      if (d < nearest) [nearest, turn] = [d, angle]
    }
    const site = frame(x, H(x, z), z, turn), { local, box } = site
    const wood = [0x7d7262, 0x867a68, 0x736959, 0x8a7f6e][i % 4], lean = pole === bracedPole ? 0 : .13 * Math.sin(i * 2.7)
    rod(local(0, -.3, 0), local(lean, high, .4 * lean), .122, wood)
    box(lean, high - .52, 0, .095, .095, 1.26, 0x5f574d)
    const ends = [-.52, .52].map((v) => {
      rod(local(lean, high - .48, v), local(lean, high - .28, v), .036, 0xc9ccc6)
      return local(lean, high - .27, v)
    })
    if (last) for (const k of [0, 1]) wire(last[k], ends[k])
    last = ends
    if (pole === bracedPole) {
      for (const [u, v] of [[-2.7, .8], [1.5, 2.4]]) {
        const foot = local(u, 0, v)
        foot.y = H(foot.x, foot.z) - .3
        rod(foot, local(0, high * .74, 0), .108, 0x81766a)
      }
      // Fuses under the arm, and the drop to the first house.
      for (const v of [-.3, 0, .3]) {
        rod(local(0, high - 1.5, v), local(.2, high - 1.14, v), .04, 0xb9b3a4)
        rod(local(.2, high - 1.14, v), local(.05, high - .6, v), .012, 0x3b3835)
      }
      box(0, high - 1.52, 0, .08, .08, .8, 0x5f574d)
      wire(local(0, high - .9, 0), V(680.6, H(680.6, 750.6) + 5.2, 750.6))
    }
    if (lit.has(pole)) site.lamp([lean, high - 1.05, -.1], [lean, high - .5, -2.1], .86)
  }
  for (const [from, x, z, high] of [[2, 650.6, 700.4, 4.4], [4, 564, 582, 4.1], [6, 545.6, 548.8, 4.4]]) {
    const [a, b] = polePlaces[from]
    wire(V(a, H(a, b) + 7.6, b), V(x, H(x, z) + high, z))
  }

  rootCellar({ H, frame, rod, solid, tops, garageBatches, plants }, rand)

  // A cast slab without a house, garden beds, stacks of firewood and the yellow gas marker.
  {
    const { x, z, w, d, a } = slab, { local, box } = frame(x, 0, z, a)
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p = local(u * w / 2, 0, v * d / 2); return H(p.x, p.z) })
    const top = Math.max(...ring) + .1, low = Math.min(...ring) - .3
    box(0, (top + low) / 2, 0, w, top - low, d, 0xbfb39b)
  }
  for (const [x, z, a, long] of beds) {
    const { local } = frame(x, 0, z, a), flat = (u, v) => { const p = local(u, 0, v); return [p.x, p.z] }
    for (let i = 0; i < 4; i++) {
      strip(gravel, [flat(-long / 2, i * 1.1 - 1.6), flat(long / 2, i * 1.1 - 1.6)], .8, .032, 0x6d5a43, 2.09)
      for (let u = -long / 2 + .3; u < long / 2; u += .52) {
        const [p, q] = flat(u, i * 1.1 - 1.6 + .2 * (rand() - .5))
        plants.shrubs.push(p, H(p, q) - .04, q, .26 + .3 * rand(), 5 + i % 3, rand(), rand(), rand())
      }
    }
  }
  for (const [x, z, a, long] of woodpiles) {
    const { on, laid } = frame(x, H(x, z), z, a), n = Math.floor(long / .21)
    laid(0, .5, 0, long, 1.1, .42, 0x4a3a2c)
    for (let row = 0; row < 6; row++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * .21 + (row % 2) * .08, h = .1 + row * .18
      rod(on(u, h, .3 + .05 * rand()), on(u, h, -.3 - .05 * rand()), .094, [0x8b7655, 0x77583a, 0xa98a5e, 0x65503a][Math.floor(4 * rand())])
    }
    laid(0, 1.15, 0, long + .3, .05, .84, 0x5a554c)
  }
  {
    const [x, z] = gasPost, { box } = frame(x, H(x, z), z, .5)
    box(0, .55, 0, .07, 1.3, .07, 0xd9b52c)
    box(0, 1.12, .045, .2, .27, .02, 0xe8c63a)
  }
  plotAccess({ strip, apron, gravel })
  for (const [x, z, a, w, h, d, tone] of [[509.4, 309.6, .2, 3.2, .42, .5, 0x9f9a8e], [508.8, 310.4, .34, 2.6, .36, .46, 0x8e897d], [511.2, 313.4, 1.1, 2.1, .5, .9, 0x7b6a54], [506.4, 308.8, .1, 1.1, .62, .8, 0xa39d90]])
    frame(x, H(x, z), z, a).box(0, h / 2 - .06, 0, w, h, d, tone)

  plant({ H, plants, roadLookup }, rand)
}

// Earth is banked against both sides and the back. Felt has torn off part of the board roof.
function rootCellar({ H, frame, rod, solid, tops, garageBatches, plants }, rand) {
  const { x, z, w, d, a, high, bank, ring } = cellar
  const y = Math.min(...ring.map((p) => H(...p))) + .04, r = w / 2, l = d / 2
  const { local: p, box } = frame(x, y, z, a)
  const ground = (u, v) => { const q = p(u, 0, v); q.y = H(q.x, q.z) - .12; return q }
  const pale = 0xa9a596
  // Plank front with a pale grey door, and the plain back above the bank.
  for (const k of [1, -1]) {
    garageBatches.boards.face([p(-k * r, -.2, k * l), p(k * r, -.2, k * l), p(k * r, bank, k * l), p(-k * r, bank, k * l)], 0x81786a, [0, 0, w / 2.35, 0, w / 2.35, .6, 0, .6])
    garageBatches.boards.face([p(-k * r, bank, k * l), p(k * r, bank, k * l), p(0, high, k * l)], 0x81786a, [0, .6, w / 2.35, .6, w / 4.7, 1.3], [0, 1, 2])
  }
  box(0, .86, l + .04, .98, 1.72, .07, pale)
  for (const h of [.32, .92, 1.5]) box(0, h, l + .085, .94, .1, .03, 0x969283)
  for (const u of [-.55, .55]) box(u, .88, l + .05, .11, 1.86, .1, 0x6d6456)
  box(0, 1.8, l + .05, 1.24, .12, .11, 0x6d6456)
  box(.35, .9, l + .11, .05, .16, .05, 0x37332f)
  for (const k of [-1, 1]) {
    // Boards run down the slope. Three sheets of felt lie over them with ragged lower ends.
    const slope = (t, v, lift = 0) => p(k * (r + .3) * t, high + .05 + lift - (high - bank + .28) * t, v)
    const quad = (batch, points, tone) => batch.face(k > 0 ? points : points.reverse(), tone)
    // A dark layer under the gaps, which snow can cover.
    quad(tops, [slope(0, l + .24, -.03), slope(1, l + .24, -.03), slope(1, -l - .24, -.03), slope(0, -l - .24, -.03)], 0x3a342b)
    const n = 22
    for (let i = 0; i < n; i++) {
      const v0 = -l - .25 + (d + .5) * i / n, v1 = v0 + (d + .5) / n - .015
      quad(tops, [slope(0, v1), slope(1, v1), slope(1, v0), slope(0, v0)], [0x7b6f5e, 0x6c6152, 0x857967][i % 3])
    }
    let v = -l - .22
    for (const [span, end] of k > 0 ? [[1.5, .94], [1.3, .5], [1.9, .86]] : [[1.7, .62], [1.6, .97], [1.4, .78]]) {
      const cuts = 4
      for (let i = 0; i < cuts; i++) {
        const a0 = v + span * i / cuts, a1 = v + span * (i + 1) / cuts, reach = end - .2 * rand()
        quad(tops, [slope(-.02, a1, .025), slope(reach, a1, .025), slope(reach - .06, a0, .025), slope(-.02, a0, .025)], 0x35342f)
      }
      v += span + .03
    }
    rod(slope(0, l + .27, .02), slope(1, l + .27, .02), .05, 0x5e5548)
    // The turf bank beside the wall, falling to the ground in two steps.
    const rows = [0, .35, .7, 1]
    const bankEnd = (at, i) => {
      for (let j = 0; j < 3; j++) {
        const foot = (t) => ground(k * (r - .05 + 1.3 * t), -l - .5 + (d + .4) * i / 8), [s, t] = [rows[j], rows[j + 1]]
        const end = [at(s, i), at(t, i), foot(t), foot(s)]
        quad(tops, i ? end.reverse() : end, 0x5b5a38)
      }
    }
    for (let i = 0; i < 8; i++) {
      const at = (t, j) => {
        const v = -l - .5 + (d + .4) * j / 8, low = ground(k * (r - .05 + 1.3 * t), v), top = y + bank - .1 + .07 * Math.sin(3 * j + k)
        low.y += (top - low.y) * (1 - t) ** 1.25
        return low
      }
      for (let j = 0; j < 3; j++) {
        const [s, t] = [rows[j], rows[j + 1]]
        quad(tops, [at(s, i + 1), at(t, i + 1), at(t, i), at(s, i)], [0x5d6b36, 0x566532, 0x66703d][(i + j) % 3])
      }
      if (i % 7 === 0) bankEnd(at, i && 8)
      for (let j = 0; j < 9; j++) {
        const q = at(rand(), i + rand())
        plants.meadow.push(q.x, q.y - .03, q.z, .2 + .34 * rand())
      }
    }
  }
}

function plant({ H, plants, roadLookup }, rand) {
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onPlotFloor(x, z, margin) && !onRailApron(x, z, margin)
  for (const [x, z, h, kind] of plotTrees) plants.trees.push([x, z, h, kind])
  for (const [x, z, h, kind] of woodTrees) if (free(x, z, .8)) plants.trees.push([x, z, h, kind])
  const bush = (x, z, h) => {
    if (free(x, z, .3 + .5 * h)) plants.shrubs.push(x, H(x, z) - .05 - .1 * h, z, h, 4 + Math.floor(4 * rand()), rand(), rand(), rand())
  }
  const grass = (x, z, h) => { if (free(x, z, .16)) plants.meadow.push(x, H(x, z) - .03, z, h) }
  for (const [[x, z], [a, b], high, wide] of hedges) {
    const n = Math.ceil(Math.hypot(a - x, b - z) / .82)
    for (let i = 0; i <= n; i++) bush(x + (a - x) * i / n + wide * (rand() - .5), z + (b - z) * i / n + wide * (rand() - .5), high * (.62 + .5 * rand()))
  }
  // Undergrowth: the thicket inside the bend, the verge across the lane, the bank by the shed.
  for (const [x, z, rx, rz, n, high] of [[649, 757, 13, 10, 84, 4.1], [661, 759, 8, 8, 28, 3.2], [600, 762, 14, 15, 46, 2.3], [577, 731, 9, 7, 20, 1.7], [584, 699, 7, 8, 16, 2], [618, 783, 12, 6, 24, 1.9], [634, 735, 7, 12, 16, 1.7]])
    for (let i = 0; i < n; i++) {
      const t = 2.4 * i, q = Math.sqrt((i + .5) / n)
      bush(x + rx * q * Math.cos(t), z + rz * q * Math.sin(t), high * (.4 + .6 * rand()))
    }
  // Tall grass and umbels stand on the hump at the left of the mouth, and along both sides.
  for (let i = 0; i < 260; i++) grass(637 + 17 * rand(), 779 + 9.5 * rand(), .3 + .5 * rand())
  for (let i = 0; i < 2500; i++) {
    const s = 6 + (laneLength - 14) * rand(), side = rand() < .5 ? -1 : 1, off = side * (3.25 + 4.6 * rand() ** 1.6)
    const [x, z] = spot(s, off), patch = .5 + .5 * Math.sin(.21 * s + side) * Math.sin(.083 * s + 2)
    if (z > 512 && z < 594) continue // the older garden turn has its own verge
    grass(x, z, .16 + .16 * rand() + .3 * patch * rand())
  }
  // Rough grass and seedlings in the open meadow between the lane and the houses.
  for (let i = 0; i < 3400; i++) {
    const [x, z] = i % 9 ? spot(148 + 124 * rand(), 3.6 + (i % 6 ? 32 * rand() ** 1.5 : 34 + 72 * rand())) : spot(70 + 78 * rand(), -4 - 20 * rand()), patch = Math.sin(.19 * x + .4 * Math.sin(.13 * z)) + Math.sin(.23 * z)
    if (patch > -.5) grass(x, z, .2 + .3 * rand() + .08 * patch)
    if (i % 46 === 0 && patch > .1) bush(x, z, .6 + 1.1 * rand())
  }
  for (let i = 0; i < 150; i++) {
    const s = 30 + (laneLength - 60) * rand(), side = rand() < .5 ? -1 : 1, [x, z] = spot(s, side * (4.6 + 4 * rand()))
    if (Math.sin(.17 * s + 2 * side) > -.1 && !(z > 505 && z < 600)) bush(x, z, .7 + 1.3 * rand())
  }
}
