import * as T from 'three'
import {
  beds, birch, gardenFence, greenhouse, huts, inTower, knollShrubs, knollTrees, lean, lotMeadow, lotTrees, oldTrees, pines, round, shed, shedPath, slabs, spoil, tower, towerFloor,
  wallGap, wallPoint, wallThick, walls, landing, hatchway, tank as cistern, iron,
} from './waterTowerPlan.js'
import { reach, tall, towerWall } from './towerGraffiti.js'
import { numbers, towerBoards, towerBricks } from './towerPaint.js'
import { trodden } from './pionerskayaPlan.js'
import { addCrown, dandelion } from './treePlacement.js'
import { pineSprays } from './bogForest.js'
import { smoothWood } from './smoothWood.js'
import { barkFinish } from './undergrowth.js'
import { looseGround } from './grit.js'

const { sin, cos, PI, hypot, sqrt, asin, atan2 } = Math
const { foot, plinth, ceiling, shaft, tank, plinthRadius, shaftRadius, tankRadius, eaves, inner, door, windows } = tower
const step = 7.5
// Lengths on the drawn surfaces, in metres: one sheet of brick, and one of concrete.
const brickWide = 2 * PI * shaftRadius / 8, brickTall = 28 * .077, boardWide = 2.4, boardTall = 1.2

export function waterTower({ V, solid, late, plants, petals, roadLookup, H, scene, surface, assets, season, overcast, Batch, rod, frame, strip, footway, tops }) {
  const at = (r, deg, y) => { const [x, z] = round(r, deg); return V(x, y, z) }
  const spot = (x, d, y) => { const [a, b] = inTower(x, d); return V(a, y, b) }
  const brickwork = new Batch(), concrete = new Batch(), plaster = new Batch(), ash = new Batch()
  const rand = numbers(towerSeed)
  const shade = (k, warm = 1) => new T.Color(k * warm, k, k / warm)

  // ---- The shell. A band of wall runs from one angle to another and leaves its openings out.
  const wide = (half, r) => asin(half / r) * 180 / PI
  const gaps = {
    door: (r) => [[180, wide(door.half, r)]], windows: (r) => [-90, 0, 90, 180].map((a) => [a, wide(windows.half, r)]),
    tank: () => Array.from({ length: 8 }, (_, k) => [-157.5 + 45 * k, 5]), none: () => [], ring: () => [],
  }
  const apart = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
  // Every band is divided at the same places, openings or not, so that no light shows between them.
  function band(r, low, high, open, face) {
    const all = open === 'tank' || open === 'ring' ? gaps.tank() : [...gaps.door(r), ...gaps.windows(r)]
    const marks = [...Array.from({ length: 360 / step + 1 }, (_, i) => -180 + i * step), ...all.flatMap(([a, half]) => [a - half, a + half]).map((a) => a > 180 ? a - 360 : a)].sort((a, b) => a - b)
    for (let i = 1; i < marks.length; i++) {
      const a = marks[i - 1], b = marks[i]
      if (b - a > .001 && !gaps[open](r).some(([middle, half]) => apart((a + b) / 2, middle) < half)) face(a, b, low, high)
    }
  }
  // Rain has washed the brick unevenly, and the foot stays damp.
  const weather = (deg, y) => {
    const n = .5 * sin(deg * .061 + y * .4) + .5 * sin(deg * .13 - y * .9 + 2)
    return shade(.9 + .1 * n - .3 * Math.max(0, 1 - (y - foot) / .9) - .16 * Math.max(0, 1 - (shaft - y) ** 2 / .5), 1 + .02 * n)
  }
  const tiles = (r) => Math.round(2 * PI * r / brickWide)
  const outside = (r, dark = 1) => (a, b, low, high) => {
    const n = tiles(r) / 360, uv = [a * n, low / brickTall, b * n, low / brickTall, b * n, high / brickTall, a * n, high / brickTall]
    brickwork.face([at(r, a, low), at(r, b, low), at(r, b, high), at(r, a, high)], weather((a + b) / 2, (low + high) / 2).multiplyScalar(dark), uv)
  }
  const rise = (from, to, by) => { const n = Math.max(1, Math.round((to - from) / by)); return Array.from({ length: n }, (_, i) => [from + (to - from) * i / n, from + (to - from) * (i + 1) / n]) }
  band(plinthRadius, foot - 1.6, foot - .3, 'none', outside(plinthRadius))
  for (const [a, b] of rise(foot - .3, plinth - .16, .7)) band(plinthRadius, a, b, 'door', outside(plinthRadius))
  // Two courses stand out round the top of the plinth.
  band(plinthRadius + .06, plinth - .16, plinth, 'door', outside(plinthRadius + .06, .85))
  const flat = (batch, from, to, y, colour, open = 'none', scale = brickTall, up = true) => band(to, y, y, open, (a, b) => {
    const uv = [a, from, b, from, b, to, a, to].map((v, i) => i % 2 ? v / scale : v * .04)
    const face = [at(from, a, y), at(from, b, y), at(to, b, y), at(to, a, y)]
    batch.face(up ? face : face.reverse(), colour, up ? uv : [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]])
  })
  flat(brickwork, shaftRadius - .02, plinthRadius + .06, plinth, shade(.62), 'door')
  flat(brickwork, plinthRadius - .02, plinthRadius + .06, plinth - .16, shade(.3), 'door', brickTall, false)
  band(shaftRadius, plinth, door.head, 'door', outside(shaftRadius))
  band(shaftRadius, door.head, windows.sill, 'none', outside(shaftRadius))
  for (const [a, b] of rise(windows.sill, windows.head, .9)) band(shaftRadius, a, b, 'windows', outside(shaftRadius))
  for (const [a, b] of rise(windows.head, shaft, .8)) band(shaftRadius, a, b, 'none', outside(shaftRadius))

  // The concrete collar flares out under the tank, with the marks of its boards running up it.
  const lip = 3.24, cement = shade(.72, 1.02)
  band(shaftRadius, shaft, shaft, 'none', (a, b) => {
    concrete.face([at(shaftRadius, a, shaft), at(shaftRadius, b, shaft), at(lip, b, shaft + .42), at(lip, a, shaft + .42)].reverse(), shade(.46, 1.03), [.7, b / 21, 0, b / 21, 0, a / 21, .7, a / 21].map((v, i) => i % 2 ? v : v / 2))
    concrete.face([at(lip, a, shaft + .42), at(lip, b, shaft + .42), at(lip, b, shaft + .58), at(lip, a, shaft + .58)], shade(1.08), [a / 48, 0, b / 48, 0, b / 48, .13, a / 48, .13])
  })
  flat(concrete, tankRadius - .04, lip, shaft + .58, cement, 'ring', boardTall)

  // The tank. Eight small windows go right through its thin wall, and its roof has fallen in.
  const base = shaft + .58, sill = tank - 1.35, head = tank - .62, lining = tankRadius - .3
  for (const [a, b] of rise(base, sill, 1.1)) band(tankRadius, a, b, 'ring', outside(tankRadius))
  for (const y of [base + .5, base + .92, base + 1.85, tank - .3]) {
    band(tankRadius + .06, y, y + .08, 'ring', outside(tankRadius + .06, .8))
    flat(brickwork, tankRadius - .01, tankRadius + .06, y, shade(.25), 'ring', brickTall, false)
    flat(brickwork, tankRadius - .01, tankRadius + .06, y + .08, shade(.6))
  }
  const soot = (a, b, low, high) => {
    const n = tiles(lining) / 360
    brickwork.face([at(lining, b, low), at(lining, a, low), at(lining, a, high), at(lining, b, high)], shade(.42), [b * n, low / brickTall, a * n, low / brickTall, a * n, high / brickTall, b * n, high / brickTall])
  }
  band(tankRadius, head, tank, 'ring', outside(tankRadius))
  band(lining, head, tank, 'ring', soot)
  for (const [a, b] of rise(cistern.floor, sill, .9)) band(lining, a, b, 'ring', soot)
  band(tankRadius, sill, head, 'tank', outside(tankRadius))
  band(lining, sill, head, 'tank', soot)
  for (const [middle, half] of gaps.tank()) {
    for (const t of [-half, half]) brickwork.face([at(tankRadius, middle + t, sill), at(lining, middle + t, sill), at(lining, middle + t, head), at(tankRadius, middle + t, head)], shade(.5), [0, 0, .14, 0, .14, .34, 0, .34])
    for (const y of [sill, head]) brickwork.face([at(tankRadius, middle - half, y), at(tankRadius, middle + half, y), at(lining, middle + half, y), at(lining, middle - half, y)], shade(.45), [0, 0, .26, 0, .26, .14, 0, .14])
  }
  band(lining, 0, 0, 'ring', (a, b) => {
    solid.face([at(lining - .02, a, tank), at(lining - .02, b, tank), at(tankRadius, b, tank), at(tankRadius, a, tank)], 0x6d5a4f)
    tops?.roof?.face([at(lining - .02, a, tank), at(lining - .02, b, tank), at(tankRadius, b, tank), at(tankRadius, a, tank)])
  })
  // What is left of the eaves: black boards on rafter ends, gone at the back and broken at both sides.
  const tar = 0x1f1b18, old = 0x3a322b
  band(eaves, 0, 0, 'ring', (a, b) => {
    const m = (a + b) / 2
    if (Math.abs(m + 28) < 22 || Math.abs(m - 112) < 7) return
    const r = eaves - (Math.abs(m) < 90 ? .28 * (1 + sin(m * .7)) : .05 * (1 + sin(m * .9))), y = tank + .03, sag = .04 * sin(m * .21)
    // The tapers leave a joint below each board. The upper edges still meet underfoot.
    const ring = (h, inset) => [at(tankRadius - .1, a + inset, y + h), at(tankRadius - .1, b - inset, y + h), at(r, b - inset, y + h - .14 + sag), at(r, a + inset, y + h - .14 + sag)]
    const bottom = ring(0, .12), top = ring(.1, 0)
    solid.face(bottom, tar)
    solid.face(top, old)
    tops?.roof?.face(top)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      solid.face([bottom[i], bottom[j], top[j], top[i]], i === 2 ? (r < eaves - .14 ? 0x685142 : 0x483a30) : 0x2f261f)
    }
    if (r > 3.36 && a % 15 === 0 && b - a > 5) {
      beam(at(tankRadius - .06, m, tank - .04), at(r - .035, m, tank - .17 + sag), .105, .14, old)
    }
  })
  // A beam between two points, `w` across and `h` deep.
  function beam(a, b, w, h, colour, roll = V(0, 1, 0)) {
    const along = b.clone().sub(a).normalize(), side = along.clone().cross(Math.abs(along.dot(roll)) > .98 ? V(cos(1), 0, sin(1)) : roll).normalize(), up = side.clone().cross(along)
    const p = [a, b].map((end) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => end.clone().addScaledVector(side, i * w / 2).addScaledVector(up, j * h / 2)))
    const k = new T.Color(colour)
    for (let i = 0; i < 4; i++) solid.face([p[0][i], p[1][i], p[1][(i + 1) % 4], p[0][(i + 1) % 4]], k.clone().multiplyScalar([.7, .95, 1.1, .85][i]))
    for (const end of p) solid.face(end, k.clone().multiplyScalar(.8))
  }
  for (const [a, b] of [[-94, 4.5], [-104, 4.42]]) beam(at(2.9, a, tank + .02), at(b, a, tank - .1), .1, .14, tar)
  beam(at(4.5, -94, tank - .1), at(4.42, -104, tank - .1), .1, .12, tar)
  beam(at(4.48, -94, tank - .08), at(4.3, -95, tank - .95), .09, .1, tar)
  beam(at(4.3, -95, tank - .92), at(3.1, -93, tank - .84), .05, .06, old)
  for (let i = 0; i < 6; i++) {
    const a = 98 + 3.6 * i
    solid.face([at(3.4, a, tank + .02), at(3.4, a + 3.1, tank + .02), at(4.05 + .05 * (i % 3), a + 3.3, tank - 1.15 - .16 * (i % 2)), at(4 + .05 * (i % 2), a + .2, tank - 1.2)], i % 2 ? tar : old)
  }
  beam(at(3.4, 96, tank - .2), at(4.45, 103, tank - .24), .09, .12, tar)

  // ---- The openings: concrete frames that stand out of the brick, and what is left of the sashes.
  // A block across the axis of an opening: u to the side, r outwards and y up.
  const block = (batch, turn, u0, u1, r0, r1, y0, y1, colour) => {
    const p = (u, r, y) => { const a = turn * PI / 180, [x0, z0] = round(r, turn), [x1, z1] = round(1, turn + 90); return V(x0 + (x1 - tower.x) * u, y, z0 + (z1 - tower.z) * u) }
    const side = (a, b, c, d, k, w, h) => batch.face([a, b, c, d], colour.clone().multiplyScalar(k), batch === solid ? undefined : h > w ? [y0 / boardWide, u0, y0 / boardWide, u0 + w / boardTall, (y0 + h) / boardWide, u0 + w / boardTall, (y0 + h) / boardWide, u0] : [u0, y0, u0 + w / boardWide, y0, u0 + w / boardWide, y0 + h / boardTall, u0, y0 + h / boardTall])
    const U = Math.abs(u1 - u0), R = Math.abs(r1 - r0), Y = y1 - y0
    side(p(u1, r1, y0), p(u0, r1, y0), p(u0, r1, y1), p(u1, r1, y1), 1, U, Y)
    side(p(u0, r0, y0), p(u1, r0, y0), p(u1, r0, y1), p(u0, r0, y1), .55, U, Y)
    side(p(u0, r1, y0), p(u0, r0, y0), p(u0, r0, y1), p(u0, r1, y1), .8, R, Y)
    side(p(u1, r0, y0), p(u1, r1, y0), p(u1, r1, y1), p(u1, r0, y1), .8, R, Y)
    side(p(u0, r0, y1), p(u1, r0, y1), p(u1, r1, y1), p(u0, r1, y1), 1.05, U, R)
    side(p(u0, r1, y0), p(u1, r1, y0), p(u1, r0, y0), p(u0, r0, y0), .5, U, R)
  }
  const reveal = (turn, half, low, high, r0, r1, dark, paint = brickwork) => {
    const [x1, z1] = round(1, turn + 90), p = (u, r, y) => { const [x, z] = round(sqrt(r * r - u * u), turn); return V(x + (x1 - tower.x) * u, y, z + (z1 - tower.z) * u) }
    const d = (r1 - r0) / brickWide
    for (const u of [-half, half]) for (const [a, b] of rise(low, high, .9))
      paint.face([p(u, r1, a), p(u, r0, a), p(u, r0, b), p(u, r1, b)], shade(dark), [0, a / brickTall, d, a / brickTall, d, b / brickTall, 0, b / brickTall])
    for (const [y, k] of [[low, .8], [high, .5]]) concrete.face([p(-half, r1, y), p(half, r1, y), p(half, r0, y), p(-half, r0, y)], shade(dark * k), [0, 0, half / 1.2, 0, half / 1.2, .4, 0, .4])
  }
  const grey = new T.Color(.6, .58, .47)
  reveal(180, door.half, foot - .3, door.head, inner, hypot(2.5, door.half), .8)
  for (const turn of [-90, 90, 180]) reveal(turn, windows.half, windows.sill, windows.head, inner, hypot(2.42, windows.half), .8, concrete)
  reveal(0, windows.half, windows.sill, windows.head, inner, shaftRadius, 1.15, concrete)
  for (const s of [-1, 1]) block(concrete, 180, s * door.half, s * (door.half + .2), 2.5, plinthRadius + .05, foot - .5, door.head + .28, grey)
  block(concrete, 180, -door.half - .22, door.half + .22, 2.42, plinthRadius + .07, door.head, door.head + .3, grey)
  block(concrete, 180, -door.half, door.half, 2.4, 2.62, door.head - .12, door.head + .02, new T.Color(.36, .34, .28))
  for (const turn of [180, 90, -90]) {
    const { half, sill, head } = windows
    for (const s of [-1, 1]) block(concrete, turn, s * half, s * (half + .16), 2.42, shaftRadius + .06, sill - .1, head + .12, grey)
    block(concrete, turn, -half - .22, half + .22, 2.4, shaftRadius + .09, head, head + .17, grey)
    block(concrete, turn, -half - .2, half + .2, 2.36, shaftRadius + .1, sill - .13, sill, grey)
    const timber = shade(.2, 1.12), r = 2.5
    for (const s of [-1, 1]) block(solid, turn, s * half, s * (half - .07), r - .05, r, sill, head, timber)
    block(solid, turn, -half, half, r - .05, r, head - .07, head, timber)
    block(solid, turn, -half + .02, half - .02, r - .04, r - .005, sill + 1.12, sill + 1.18, timber)
    if (turn === 90) block(solid, turn, -.03, .03, r - .04, r - .005, sill, head, timber)
  }
  // Iron hooks for a cable that has gone.
  for (const [a, y] of [[108, 41.9], [106, 40.1], [-108, 41.7], [-106, 38.9]]) {
    rod(at(shaftRadius - .05, a, y), at(shaftRadius + .16, a, y), .018, 0x2b2725)
    rod(at(shaftRadius + .15, a, y - .02), at(shaftRadius + .15, a, y + .12), .026, 0x35302c)
  }

  // ---- Paint and cement outside. A line of paint follows the curve just off the brick.
  const daub = (r, points, w, colour) => points.slice(1).forEach(([b, v], i) => {
    const [a, u] = points[i], l = hypot((b - a) * r * PI / 180, v - u) || 1, da = (v - u) / l * w / 2 / (r * PI / 180), dy = -(b - a) * r * PI / 180 / l * w / 2
    solid.face([at(r, a - da, u - dy), at(r, b - da, v - dy), at(r, b + da, v + dy), at(r, a + da, u + dy)], colour)
  })
  const left = (u) => 180 + u // Degrees to the left of the doorway, seen from outside.
  const y0 = foot, R = plinthRadius + .007
  daub(R, [[left(41), y0 + 1.5], [left(39.2), y0 + 1.86], [left(37.6), y0 + 1.5]], .026, 0x33292a)
  daub(R, [[left(36), y0 + 1.5], [left(36), y0 + 1.87], [left(33.4), y0 + 1.8], [left(35.6), y0 + 1.7], [left(33), y0 + 1.58], [left(36), y0 + 1.5]], .026, 0x33292a)
  daub(R, [[left(27), y0 + 1.07], [left(25.6), y0 + 1.12], [left(24.8), y0 + 1.07], [left(23.4), y0 + 1.14], [left(22.8), y0 + 1.06], [left(21.6), y0 + 1.11], [left(20.4), y0 + 1.08]], .035, 0x2b2424)
  daub(R, [[left(25), y0 + 1.05], [left(23.6), y0 + 1.02], [left(22.4), y0 + 1.03]], .02, 0x2b2424)
  // Somebody patched the brick with cement.
  const patch = [[-15.6, .3, .9], [-17, .33, .98], [-18.4, .3, .93], [-19.8, .38, .99], [-21.4, .44, .96], [-22.8, .41, 1.05], [-24.4, .55, 1.02], [-25.6, .63, .91], [-27, .67, .95], [-28.6, .7, .88], [-30, .78, .83]]
  patch.slice(1).forEach(([to, b, d], i) => {
    const [from, a, c] = patch[i]
    concrete.face([at(R, left(from), y0 + a), at(R, left(to), y0 + b), at(R, left(to), y0 + d), at(R, left(from), y0 + c)], new T.Color(.66, .68, .68), [from / 48, a, to / 48, b, to / 48, d, from / 48, c])
  })
  // Right of the doorway a low concrete kerb shows at the foot, and a loose wire lies on the ledge.
  for (let i = 0; i < 9; i++) {
    const a = 180 - 20 - 6 * i, b = a - 6, r = plinthRadius + .12, y = y0 - .1 - .02 * i, v = y - .02
    concrete.face([at(r, a, y0 - .8), at(r, b, y0 - .8), at(r, b, v), at(r, a, y)], shade(.6, 1.03), [a / 48, 0, b / 48, 0, b / 48, .5, a / 48, .5])
    concrete.face([at(plinthRadius - .02, a, y + .02), at(plinthRadius - .02, b, v + .02), at(r, b, v), at(r, a, y)], shade(.8, 1.03), [a / 48, .5, b / 48, .5, b / 48, .6, a / 48, .6])
  }
  for (let i = 0; i < 16; i++) { const w = (k) => at(2.8 + .07 * sin(k * 1.7), 180 - 14 - 3.6 * k, plinth + .03 + .035 * Math.abs(sin(k * 1.1))); rod(w(i), w(i + 1), .006, 0x4a4643) }
  // On the right jamb: a heart and a few letters that nobody can read any more.
  const jamb = (u, y) => { const [x, z] = round(plinthRadius + .056, 180), [a, b] = round(1, 270); return V(x + (a - tower.x) * u, y, z + (b - tower.z) * u) }
  const scrawl = (points, w, colour) => points.slice(1).forEach(([b, v], i) => {
    const [a, u] = points[i], l = hypot(b - a, v - u), p = (v - u) / l * w / 2, q = -(b - a) / l * w / 2
    solid.face([jamb(-a - p, y0 + u + q), jamb(-b - p, y0 + v + q), jamb(-b + p, y0 + v - q), jamb(-a + p, y0 + u - q)], colour)
  })
  solid.face([[.745, 1.19], [.7, 1.27], [.704, 1.32], [.727, 1.33], [.745, 1.305], [.763, 1.33], [.787, 1.32], [.79, 1.27]].map(([u, y]) => jamb(-u, y0 + y)), 0x9e2430, null, [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 7])
  for (let i = 0; i < 6; i++) scrawl([[.71, 1.5 + .1 * i], [.78, 1.53 + .1 * i], [.72, 1.57 + .1 * i]].slice(i % 3 === 1 ? 1 : 0), .014, 0x99444a)

  // ---- Inside. The unrolled picture covers the wall from one jamb to the other.
  const lit = (deg, y) => {
    const glow = [-90, 0, 90, 180].reduce((s, a) => { const d = Math.abs(((deg - a + 540) % 360) - 180); return s + Math.exp(-((d / 38) ** 2) - ((y - 40.4) / 1.7) ** 2) }, 0)
    return 1.2 - .42 * Math.max(0, Math.min(1, (y - 40.5) / 4)) + .2 * glow
  }
  const u = (deg) => {
    // Above the doorway there was no picture, so the plain edge of the sheet is folded back.
    const x = deg * PI / 180 * inner * 100 / reach
    return (1 + (x > 1 ? 2 - x : x < -1 ? -2 - x : x)) / 2
  }
  const paper = (a, b, low, high) => {
    const v = (y) => (y - tower.floor) * 100 / tall, start = plaster.colours.length, ends = [[b, low], [a, low], [a, high], [b, high]]
    plaster.face(ends.map(([deg, y]) => at(inner, deg, y)), 0xffffff, ends.flatMap(([deg, y]) => [u(deg), v(y)]))
    for (const [i, end] of ends.entries()) { const k = lit(...end); plaster.colours.used.set([k * 1.03, k, k * .93], start + 3 * i) }
  }
  const rows = [[tower.floor - .4, door.head, 'door', .7], [door.head, windows.sill, 'none', .6], [windows.sill, windows.head, 'windows', .6], [windows.head, ceiling, 'none', .8]]
  for (const [low, high, open, by] of rows) for (const [a, b] of rise(low, high, by)) band(inner, a, b, open, paper)
  const dim = shade(.36, 1.04)
  const slab = (radius, y, up, colour) => {
    const cuts = [hatchway.f[0], hatchway.f[1]], n = 24, lines = [...Array.from({ length: n + 1 }, (_, i) => radius * -cos(i * PI / n)), ...cuts].sort((a, b) => a - b)
    const reachAt = f => sqrt(Math.max(0, radius * radius - f * f)), p = (f, r) => { const [x, z] = iron(f, r); return V(x, y, z) }
    for (let i = 1; i < lines.length; i++) {
      const [a, b] = [lines[i - 1], lines[i]], m = (a + b) / 2
      if (b - a < 1e-6) continue
      const open = m > cuts[0] && m < cuts[1], sides = open ? [[-1, hatchway.r[0]], [hatchway.r[1], 1]] : [[-1, 1]]
      for (const [l, r] of sides) {
        const at = (f, v) => v === -1 ? -reachAt(f) : v === 1 ? reachAt(f) : v, q = [p(a, at(a, l)), p(b, at(b, l)), p(b, at(b, r)), p(a, at(a, r))]
        concrete.face(up ? q : q.reverse(), colour, q.flatMap(v => [v.x / 1.2, v.z / 1.2]))
        if (up) tops?.roof?.face(q)
      }
    }
  }
  slab(inner + .02, ceiling, false, dim)
  slab(cistern.lining, cistern.floor, true, shade(.5, 1.04))
  {
    const { f: [a, b], r: [c, d] } = hatchway, p = (f, r, y) => { const [x, z] = iron(f, r); return V(x, y, z) }
    for (const [u, v] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]])
      concrete.face([p(...u, ceiling), p(...v, ceiling), p(...v, cistern.floor), p(...u, cistern.floor)], shade(.4, 1.03), [0, 0, 1, 0, 1, .4, 0, .4])
    // Where feet go: the boards of the landing, the top of the wall and the eaves.
    const { f: [f0, f1], r: [r0, r1], y } = landing
    tops?.roof?.face([p(f0, r0, y), p(f1, r0, y), p(f1, r1, y), p(f0, r1, y)])
    const middle = cistern.ladder, on = (t, y) => { const w = at(cistern.lining - .16, middle + t, y); return w }
    for (const t of [-4.2, 4.2]) rod(on(t, cistern.floor), on(t, tank + .5), .02, 0x3c2f28)
    for (let h = cistern.rungs[0]; h < cistern.rungs[1] + .01; h += .32) rod(on(-4.2, h), on(4.2, h), .011, 0x3c2f28)
  }

  // The ash floor and the heap, as rings that follow the plan.
  const dark = (r) => shade(.8 - .28 * (r / inner))
  const circles = [0, .6, 1.1, 1.6, inner + .03]
  const lie = (r, deg) => { const [x, z] = round(Math.min(r, inner - .02), deg), [a, b] = round(r, deg); return V(a, towerFloor(x, z), b) }
  for (let i = 1; i < circles.length; i++) for (let a = 0; a < 360; a += 15) {
    const p = [lie(circles[i - 1], a), lie(circles[i], a), lie(circles[i], a + 15), lie(circles[i - 1], a + 15)]
    ash.face(p, dark(circles[i]), p.flatMap((q) => [q.x / 1.7, q.z / 1.7]))
  }
  for (const [d0, d1] of [[-.4, .2], [.2, .82]]) {
    const p = [[-door.half, d0], [-door.half, d1], [door.half, d1], [door.half, d0]].map(([x, d]) => { const [a, b] = inTower(x * .98, Math.max(.13, Math.min(.79, d))); const q = spot(x, d, towerFloor(a, b) + (d < 0 ? -.34 : .004)); return q })
    ash.face(p, shade(.85), p.flatMap((q) => [q.x / 1.7, q.z / 1.7]))
  }

  // ---- Iron and rubbish inside. f runs from the axis away from the doorway, r to the right of it.
  const inIron = (f, r, y) => spot(r, f + plinthRadius, tower.floor + y), rust = 0x3c2f28, steel = 0x37322f
  const stile = [[inIron(-.72, -1.71, 1.4), inIron(-.38, -1.56, 5.5)], [inIron(-.29, -1.5, 1.4), inIron(.08, -1.52, 5.5)]]
  for (const [a, b] of stile) beam(a, b, .035, .14, rust, V(.24, 0, -.97))
  for (let i = 0; i < 13; i++) {
    const t = .04 + i * .076
    if (i === 1) continue
    for (const d of [-.007, .007]) rod(stile[0][0].clone().lerp(stile[0][1], t + d), stile[1][0].clone().lerp(stile[1][1], t + d + .006 * sin(i * 3)), .011, rust)
  }
  // The landing under the left window, and the caged ladder from it to the hatch.
  for (let i = 0; i < 5; i++) beam(inIron(-.08 + .19 * i, -1.98, 3.75), inIron(-.08 + .19 * i, -1.18, 3.75), .17, .02, steel)
  beam(inIron(-.18, -1.16, 3.71), inIron(.76, -1.16, 3.71), .05, .08, steel)
  for (const f of [.24, .62]) beam(inIron(f, -1.72, 3.75), inIron(f + .12, -1.5, 8.7), .03, .07, rust, V(.24, 0, -.97))
  for (let i = 0; i < 15; i++) rod(inIron(.245 + .0078 * i, -1.71 + .0142 * i, 3.98 + .32 * i), inIron(.625 + .0078 * i, -1.71 + .0142 * i, 3.98 + .32 * i), .011, rust)
  for (let i = 0; i < 4; i++) {
    const y = 5.7 + .74 * i, bent = [.02, .1, -.04, .06][i]
    for (let k = 0; k < 6; k++) {
      const p = (j) => { const a = PI * j / 6; return inIron(.49 + .33 * cos(a), -1.55 + .56 * sin(a) + bent * sin(a), y + bent * sin(2 * a)) }
      rod(p(k), p(k + 1), .012, rust)
    }
  }
  // An angle bar with ends of wire, which once held a pipe.
  beam(at(2.09, -116, tower.floor - .1), at(2.09, -116.6, tower.floor + 4.5), .09, .02, 0x3f3733)
  for (const [y, a, b, h] of [[2.02, -116, -105, -.02], [2.9, -116, -110, .02], [3.1, -118, -124, -.46], [3.9, -116, -112, .5], [4.3, -115, -119, .35]]) rod(at(2.1, a, tower.floor + y), at(2.02, b, tower.floor + y + h), .009, 0x2f2a28)
  // Two steel beams and the plate over the hatch.
  for (const r of [-.62, .74]) beam(inIron(-sqrt(4.4 - r * r), r, ceiling - tower.floor - .1), inIron(sqrt(4.4 - r * r), r, ceiling - tower.floor - .1), .12, .2, 0x46392f)
  // Bricks, planks and what visitors left behind.
  for (let i = 0; i < 420; i++) {
    const a = 360 * rand(), r = (inner - .08) * sqrt(.06 + .94 * rand()), [x, z] = round(r, a), away = Math.abs(((a + 180) % 360) - 180)
    if (away > 118 && rand() < .7) continue
    const y = towerFloor(x, z), s = i < 26 ? .07 + .06 * rand() : .012 + .055 * rand() ** 2, turn = 6.3 * rand(), half = i > 25 || rand() < .6
    const tint = i % 31 === 30 ? [0x47606a, 0x3e6b4c, 0x9a803a, 0x7f3a38][i % 4] : i % 3 === 2 ? [0x9b988f, 0xb3b0a7, 0x7c7a74][i % 9 % 3] : [0x6f4a3b, 0x7a5343, 0x54433a, 0x4b4742][i % 4]
    if (i > 20) {
      const size = .02 + .075 * rand() ** 2, n = 4 + i % 2, foot = Array.from({ length: n }, (_, k) => { const b = turn + k * 2 * PI / n + .5 * rand(), l = size * (.7 + .9 * rand()); return V(x + l * cos(b), y - .01, z + l * sin(b)) })
      const tip = foot.map((p, k) => p.clone().lerp(V(x, y, z), .25 + .3 * rand()).add(V(0, size * (.35 + .6 * rand()) + .012, 0)))
      foot.forEach((p, k) => solid.face([p, foot[(k + 1) % n], tip[(k + 1) % n], tip[k]], new T.Color(tint).multiplyScalar(.55 + .3 * (k % 2))))
      solid.face(tip, tint, null, n === 5 ? [0, 1, 2, 0, 2, 3, 0, 3, 4] : [0, 1, 2, 0, 2, 3])
      continue
    }
    const { box } = frame(x, y, z, turn)
    box(0, s * .3, 0, half ? .12 + .1 * rand() : 2 * s, s, half ? .11 : 1.5 * s, tint)
  }
  // Rest both ends on the heap. The second plank lies across the first.
  const onAsh = (f, r, lift = .01) => { const [x, z] = iron(f, r); return V(x, towerFloor(x, z) + lift, z) }
  beam(onAsh(-1.5, .86), onAsh(-.1, 1.42), .13, .028, 0x7f6d55)
  beam(onAsh(-.9, 1.16, .038), onAsh(.6, 1.72), .13, .028, 0x70604c)
  beam(onAsh(.5, -.9), onAsh(1.3, -.2), .13, .028, 0x7f6d55)

  // Turn a profile of [height, radius, finish] around the axis of the pail or bottle.
  function vessel(base, axis, n, profile) {
    const side = V(0, 0, 1).cross(axis).normalize(), up = axis.clone().cross(side)
    const rings = profile.map(([h, r]) => Array.from({ length: n }, (_, i) => {
      const a = 2 * PI * i / n
      return base.clone().addScaledVector(axis, h).addScaledVector(side, r * cos(a)).addScaledVector(up, r * sin(a))
    }))
    for (let k = 1; k < rings.length; k++) {
      const a = rings[k - 1], b = rings[k]
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n
        solid.face([a[i], a[j], b[j], b[i]], profile[k][2])
      }
    }
    const cap = Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat()
    solid.face(rings[0].reverse(), profile[0][2], null, cap)
    solid.face(rings.at(-1), profile[0][2], null, cap)
  }
  // A rolled rim, the dark inside of the pail and its wire handle folded down.
  const pail = onAsh(.4, 1.46, -.01)
  vessel(pail, V(0, 1, 0), 12, [
    [0, .104, 0x34302c], [.019, .104, 0x635349], [.249, .138, 0x848786],
    [.249, .144, 0x535454], [.26, .144, 0x929492], [.26, .134, 0xb2b1a9], [.022, .096, 0x535451],
  ])
  const handle = (a) => pail.clone().add(V(.15 * cos(a), .226 - .064 * sin(a), -.136 * sin(a)))
  for (const s of [-1, 1]) rod(pail.clone().add(V(s * .13, .226, 0)), pail.clone().add(V(s * .154, .226, 0)), .013, rust)
  for (let k = 0; k < 8; k++) rod(handle(k * PI / 8), handle((k + 1) * PI / 8), .004, steel)
  for (const [f, r, c] of [[1.1, .5, 0x33513c], [.9, -1.1, 0x59472a], [-.5, 1.1, 0x6f7d79]]) {
    const base = onAsh(f, r, .032), axis = onAsh(f + .19, r + .056, .032).sub(base).normalize()
    const lip = new T.Color(c).multiplyScalar(1.4)
    vessel(base, axis, 8, [
      [0, .029, 0x24221e], [.008, .034, c], [.17, .034, c], [.209, .013, lip],
      [.274, .013, c], [.275, .017, c], [.286, .017, lip],
    ])
  }

  // ---- The double wall round the brow, with soil between its two sides.
  const mossy = (k) => new T.Color(k * .8, k * .72, k * .56)
  for (const line of walls) {
    let run = 0
    line.forEach((s, i) => {
      const o = line[i - 1]
      if (!o) return
      const l = hypot(s.x - o.x, s.z - o.z), t = run, h = wallThick / 2
      run += l
      const p = (q, w, y) => { const [x, z] = wallPoint(q, w); return V(x, y, z) }
      const low = (w) => Math.min(H(...wallPoint(o, w)), H(...wallPoint(s, w))) - .7
      const upright = (w, a, b, flip, k) => {
        const ends = [p(o, w, a), p(s, w, a), p(s, w, b ?? s.top), p(o, w, b ?? o.top)], n = [t, run, run, t].flatMap((q, j) => [q / boardWide, ends[j].y / boardTall])
        concrete.face(flip ? [...ends].reverse() : ends, mossy(k), flip ? [n[6], n[7], n[4], n[5], n[2], n[3], n[0], n[1]] : n)
      }
      const outer = wallGap - (o.top > 35.6 ? .06 : 0)
      upright(-h, low(-h), null, false, .56)
      upright(h, Math.min(o.top, s.top) - .5, null, true, .5)
      upright(outer - h, Math.min(o.top, s.top) - .5, null, false, .5)
      upright(outer + h, low(outer + h), null, true, .62)
      for (const w of [0, outer]) concrete.face([p(o, w - h, o.top), p(o, w + h, o.top), p(s, w + h, s.top), p(s, w - h, s.top)], shade(.92, 1.03), [0, t, .1, t, .1, run, 0, run].map((v, j) => j % 2 ? v / boardWide : v))
      ash.face([p(o, h, o.top - .32), p(o, outer - h, o.top - .34), p(s, outer - h, s.top - .34), p(s, h, s.top - .32)], shade(.75, 1.12), [0, t / 1.7, .7, t / 1.7, .7, run / 1.7, 0, run / 1.7])
    })
    // The far ends are closed by a wall across.
    for (const [s, sign] of [[line === walls[0] ? line[0] : line.at(-1), line === walls[0] ? -1 : 1]]) {
      const c = (w, back, y) => { const [x, z] = wallPoint(s, w); return V(x - s.nz * back * sign, y, z + s.nx * back * sign) }
      const w0 = -wallThick / 2, w1 = wallGap + wallThick / 2, base = Math.min(H(...wallPoint(s, w0)), H(...wallPoint(s, w1))) - .8
      for (const d of [0, wallThick]) concrete.face([c(w0, d, base), c(w1, d, base), c(w1, d, s.top), c(w0, d, s.top)], mossy(.6), [0, base / boardTall, .65, base / boardTall, .65, s.top / boardTall, 0, s.top / boardTall])
      const lid = [c(w0, 0, s.top), c(w0, wallThick, s.top), c(w1, wallThick, s.top), c(w1, 0, s.top)]
      concrete.face(sign > 0 ? lid.reverse() : lid, shade(.92, 1.03), [0, 0, .1, 0, .1, .6, 0, .6])
    }
  }

  // ---- The shed down the slope and the allotments to the north.
  hutWork({ V, H, frame, solid, rod, tops })
  strip(footway, shedPath, 1.5, .038, 0xb0a48c, 2.15)
  for (const [x, z, w, h] of spoil) late(x, z, w * .6, h * .62, x, 0x6d6353)
  for (const [x, z, w, h, turn] of slabs) late(x, z, w * .56, h * .5, turn, 0x8e8b82)
  for (let i = 0; i < 9; i++) {
    const [x, z] = inTower(-3.4 + 6.8 * rand(), -1 - 6 * rand())
    if (hypot(x - tower.x, z - tower.z) < 3.2) continue
    const { box } = frame(x, H(x, z), z, 6.3 * rand())
    box(0, .025, 0, .13 + .1 * rand(), .07, .12, [0x74503f, 0x66473b, 0x7f6250][i % 3])
  }

  // ---- Trees. Pines with bare red stems stand in the open, thinned by the wind.
  const wood = smoothWood(), white = smoothWood(), needles = [], spray = (p, size) => needles.push([p.x, p.y, p.z, size])
  const blend = (list, t) => { const k = Math.min(list.length - 1.001, t * (list.length - 1)), i = Math.floor(k); return new T.Color(list[i]).lerp(new T.Color(list[i + 1]), k - i) }
  // A branch swells by `collar` where it leaves the stem, bends and gets thinner.
  // `ended` hears where each twig stops.
  function limb(from, way, long, r, bark, depth, ended, rising = .1, collar = 1.25) {
    const n = depth ? 3 + depth : 2, d = way.clone().normalize()
    const points = [from], radii = [r * collar]
    let p = from
    for (let k = 0; k < n; k++) {
      d.add(V((rand() - .5) * .5, (rand() - .5) * .3 + rising, (rand() - .5) * .5)).normalize()
      const q = p.clone().addScaledVector(d, long / n), thick = r * (1 - .72 * (k + .5) / n)
      points.push(q)
      radii.push(r * (1 - .72 * (k + 1) / n))
      if (depth && k) {
        const side = V(rand() - .5, .1 + .3 * rand(), rand() - .5).normalize()
        limb(q, d.clone().multiplyScalar(.75).add(side), long * (.62 - .3 * k / n), thick * .68, bark, depth - 1, ended, rising)
      }
      p = q
    }
    wood.stem([...points, p.clone().addScaledVector(d, radii[n])], [...radii, .002], [bark], { parts: depth > 1 ? 2 : 1 })
    ended(p, depth, d)
  }
  for (const [i, [x, z, h, r, dx, dz]] of pines.entries()) {
    const bottom = H(x, z) - .25
    // The stem leans from the foot and straightens towards the light.
    const stem = (t) => V(x + dx * (1.5 * t - .5 * t * t) + .12 * sin(5 * t + i), bottom + h * t, z + dz * t + .1 * sin(4 * t + 2 * i))
    const cuts = Array.from({ length: 25 }, (_, k) => k / 24)
    wood.stem(cuts.map(stem), cuts.map((t) => r * (1.12 - .96 * t + .5 * Math.max(0, 1 - 11 * t) ** 2)), cuts.map((t) => blend([0x463b32, 0x57463a, 0x74503d, 0x93603f, 0x9a6541, 0x8a5a3c], t)))
    const boughs = 30, clear = .4
    for (let k = 0; k < boughs; k++) {
      const t = clear + (1 - clear) * (k + .6 * rand()) / boughs, up = (t - clear) / (1 - clear), turn = 2.4 * k + i, long = h * (.27 - .2 * up ** 1.7) * (.6 + .65 * rand())
      if (k < 9 && k % 3 === 1) { rod(stem(t), stem(t).add(V(cos(turn) * .6, -.05, sin(turn) * .6)), .014, 0x514539); continue }
      const d = V(cos(turn), .05 + .35 * up, sin(turn)), side = V(-sin(turn), 0, cos(turn))
      const points = [stem(t)]
      let p = points[0]
      for (let j = 0; j < 4; j++) {
        d.add(V((rand() - .5) * .4, (rand() - .42) * .45, (rand() - .5) * .4)).normalize()
        const q = p.clone().addScaledVector(d, long / 4)
        points.push(q)
        if (j) for (const s of [-1, 1]) {
          const tip = q.clone().addScaledVector(side, s * long * (.2 - .03 * j) * (.6 + .8 * rand())).addScaledVector(d, .14 * long).add(V(0, .06 * long, 0))
          rod(q, tip, .013, 0x57473a)
          spray(tip, 1.02 + .5 * rand())
        }
        p = q
      }
      wood.stem(points, [.05, .037, .028, .019, .008], [0x7d5742, 0x7d5742, 0x6d5140, 0x5d4a3b, 0x5d4a3b])
      spray(p, 1.25 + .4 * rand())
    }
    spray(stem(1), 1.3)
    spray(stem(.96), 1.4)
  }
  pineSprays(scene, needles, season, overcast, rand, .3)
  // Every branch ends in fine twigs, and leaves that fall in autumn cover them. Neither may
  // reach through the wall of the tower.
  const crown = (size, kinds, bark) => (p, depth, d) => {
    const room = hypot(p.x - tower.x, p.z - tower.z) - tower.tankRadius
    if (depth < 1 && room > .9) for (let k = 0; k < 5; k++) {
      const way = V(rand() - .5, .7 * rand() - .3, rand() - .5).multiplyScalar(1.5).add(d).normalize(), q = p.clone().addScaledVector(way, .3 + .5 * rand())
      rod(p, q, .008, bark)
      if (k < 3) rod(q, q.clone().addScaledVector(way.add(V(rand() - .5, -.35, rand() - .5)), .4), .005, bark)
    }
    const s = size * (.7 + .5 * rand())
    if ((depth < 1 && rand() < .72) || room < .5 * s) return
    addCrown(plants, p.x, p.y - s * .4, p.z, s, kinds[Math.floor(rand() * kinds.length)], .2 + .5 * rand(), rand(), rand(), .4)
  }
  {
    // The birch leans a little, and dark scars break its white bark.
    const [x, z, h] = birch, y = H(x, z) - .25, stem = (t) => V(x + .55 * t * t + .1 * sin(4 * t), y + h * t, z + .3 * t * t + .08 * sin(6 * t))
    const girth = (t) => .165 * (1.06 - .88 * t + .45 * Math.max(0, 1 - 12 * t) ** 2), cuts = Array.from({ length: 37 }, (_, k) => k / 36)
    white.stem(cuts.map(stem), cuts.map(girth), cuts.map((t) => blend([0x575047, 0xa39d91, 0xd3d0c6, 0xc8c3b8, 0xb0a89b, 0x8d8176], t)))
    for (let k = 0; k < 90; k++) {
      const t = .05 + .8 * rand() ** 1.3, a = 6.3 * rand(), p = stem(t), wide = .2 + .5 * rand() * (1.1 - t), high = .008 + .03 * rand() * rand(), r = girth(t) + .005
      for (let j = 0; j < 3; j++) { const q = (b, v) => V(p.x + r * cos(b), p.y + v, p.z + r * sin(b)), b = a + wide * j / 3; const h0 = high * (j ? 1 : .2), h1 = high * (j < 2 ? 1 : .2); solid.face([q(b, -h0), q(b + wide / 3, -h1), q(b + wide / 3, h1), q(b, h0)], 0x37312c) }
    }
    for (let k = 0; k < 11; k++) { const t = .34 + .056 * k, a = 2.4 * k; limb(stem(t), V(cos(a), .75, sin(a)), h * (.36 - .2 * t), .055 * (1.3 - t), 0x5d544c, 2, crown(2.6, [4, 5], 0x5d544c), .02) }
    limb(stem(.98), V(.2, 1, .1), 1.3, .03, 0x5d544c, 1, crown(2.4, [4, 5], 0x5d544c), .1, 1)
  }
  for (const [x, z, h, stems] of oldTrees) for (let k = 0; k < stems; k++) {
    const a = k * 2 * PI / stems + .4, r = .1 * sqrt(stems), high = h * (.62 + .16 * rand()), X = x + r * cos(a), Z = z + r * sin(a), out = .16 + .12 * (k % 3)
    const thick = .25 - .017 * stems, bark = [0x6d665c, 0x645d54, 0x777066][k % 3]
    let p = V(X, H(x, z) - .3, Z)
    const d = V(cos(a) * out * .5, 1, sin(a) * out * .5)
    // The foot spreads into the ground, and the bark is darker there.
    const points = [p], girth = (j) => thick * (1.12 - .085 * j) * (j ? 1 : 1.45)
    for (let j = 0; j < 9; j++) {
      d.add(V(cos(a) * out * .22 + (rand() - .5) * .16, .12, sin(a) * out * .22 + (rand() - .5) * .16)).normalize()
      const q = p.clone().addScaledVector(d, high / 9), t = thick * (1.12 - .085 * j)
      points.push(q)
      if (j > 2 && j % 2 === k % 2) { const b = a + 2.4 * j + rand(); limb(q, V(cos(b), .9, sin(b)), h * (.4 - .02 * j), t * .55, bark, 2, crown(3.1, [6, 7], bark), .05) }
      p = q
    }
    wood.stem(points, points.map((_, j) => girth(j)), points.map((_, j) => blend([0x544d44, bark, bark], j / 9)), { parts: 3 })
    limb(p, d, h * .26, girth(9), bark, 2, crown(3.1, [6, 7], bark), .05, 1)
  }
  const furrowed = barkFinish(assets, 4)
  furrowed.color.setRGB(.87, .75, .65) // The picture is cooler than old bark.
  wood.finish(scene, furrowed).name = 'tower trees'
  white.finish(scene, new T.MeshLambertMaterial({ vertexColors: true })).name = 'tower birch'
  plants.trees.push(...lotTrees, ...knollTrees)
  for (const [x, z, h, r] of [...pines, [...birch, .165], ...oldTrees.map(([x, z, h, stems]) => [x, z, h, .15 + .06 * stems])]) plants.posts.push(x, H(x, z) + h, z, r)
  for (const [x, z, h] of knollShrubs) plants.shrubs.push(x, H(x, z) - .1, z, h, 5, .3, .55, .4)

  // Straw-coloured tufts come through the thin snow all winter.
  plants.straw ??= []
  for (let i = 0; i < 4200; i++) {
    const a = 6.283 * rand(), r = 2.6 + 44 * rand() ** 1.5, x = 1084.8 + r * cos(a), z = -454.5 + r * sin(a)
    const clump = sin(x * .9 + z * .31) + cos(z * .77 - x * .23)
    if (clump < .1 + .5 * rand() || tuftless(x, z) || roadLookup.blocked(x, z, null, .2)) continue
    plants.straw.push(x, H(x, z) + .008, z, -.24 - .3 * rand() ** 2)
  }
  // Long grass full of dandelions, from the lot up to the foot of the rock.
  const meadow = numbers(1365566201)
  for (let i = 0; i < 6800; i++) {
    const a = 1028 + 64 * meadow(), b = -448 + 50 * meadow()
    if (!lotMeadow(a, b, 6 * meadow() * meadow()) || roadLookup.blocked(a, b, null, .16) || trodden(a, b)) continue
    const y = H(a, b), patch = sin(a * .43 + b * .2) + cos(b * .37 - a * .11)
    plants.meadow.push(a, y + .012, b, Math.max(.12, Math.min(.41, .2 + .13 * meadow() + .05 * patch)))
    if (patch > .3 && i % 5 === 0) dandelion(petals, a, y, b, i, .8 + .4 * meadow())
  }

  // ---- Surfaces.
  const grime = { value: assets.concrete_moss }
  // Cloudy unevenness that never repeats, at any scale.
  const clouds = `
    float towerSpeck(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float towerCloud(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(towerSpeck(i),towerSpeck(i+vec2(1.,0.)),f.x),mix(towerSpeck(i+vec2(0.,1.)),towerSpeck(i+1.),f.x),f.y);}
    float towerMottle(vec2 p){float s=0.,a=.57;for(int k=0;k<3;k++){s+=a*towerCloud(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
    // To eyes used to daylight the inside is dark, until one steps in.
    float towerGloom(){return mix(1.,.36,smoothstep(2.4,5.5,distance(cameraPosition.xz,vec2(${tower.x.toFixed(2)},${tower.z.toFixed(2)}))));}
  `
  const outdoors = (mesh) => {
    mesh.material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { season, grime })
      s.fragmentShader = 'uniform vec3 season;uniform sampler2D grime;\n' + clouds + s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        float damp=texture2D(grime,vMapUv*vec2(.23,.31)).g+.6*texture2D(grime,vMapUv*vec2(.71,.87)).g;
        diffuseColor.rgb*=clamp(1.+6.*(damp-.155),.5,1.35)*(.62+.52*towerMottle(vMapUv*2.3)+.24*towerMottle(vMapUv*vec2(31.,37.)));
        // Snow lies on every ledge that faces the sky.
        float upward=(normalize(vNormal)*mat3(viewMatrix)).y*(gl_FrontFacing?1.:-1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),season.z*.92*smoothstep(.6,.9,upward));
      `)
    }
  }
  outdoors(brickwork.finish(scene, towerBricks(surface), {}, true))
  outdoors(concrete.finish(scene, towerBoards(surface), {}, true))
  ash.finish(scene, assets.rocky_gravel).material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader = 'uniform vec3 season;\n' + clouds + s.fragmentShader.replace('#include <map_fragment>', `
      // The cinders themselves come from grit.js.
      diffuseColor.rgb*=mix(vec3(.36,.27,.21),texture2D(map,vMapUv).rgb,.25);`).replace('#include <color_fragment>', `
      #include <color_fragment>
      float heaped=towerMottle(vMapUv*5.);
      // Soot has taken nearly all the colour out of it.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),.8)*vec3(.85,.77,.67)*(.62+.7*heaped);
      // Snow lies on the soil between the walls, and a little blows in over the threshold.
      float from=distance(vMapUv*1.7,vec2(${tower.x.toFixed(2)},${tower.z.toFixed(2)}));
      stony=from>9.?.2:mix(.5,.85,smoothstep(.35,.62,heaped));
      sandy=.6;
      sheltered=step(from,3.);
      if(from<2.15)diffuseColor.rgb*=towerGloom();
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.93),season.z*(from>9.?.94:.7*smoothstep(2.15,2.8,from)*smoothstep(.02,.12,diffuseColor.g)));
    `)
    looseGround(s, assets)
  }
  const sheet = towerWall(surface)
  sheet.wrapT = T.ClampToEdgeWrapping
  const room = plaster.finish(scene, sheet, {}, true)
  room.material.onBeforeCompile = (s) => {
    s.fragmentShader = clouds + s.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 spot=vMapUv*vec2(12.16,3.66);
      float close=1.-smoothstep(.004,.03,fwidth(spot.y));
      float broad=towerMottle(spot*.8+11.),skim=towerMottle(spot*4.6+2.*broad),grit=towerMottle(spot*46.);
      // Grit and flaking plaster break up the paint as well.
      float flake=smoothstep(.52,.74,.55*grit+.45*skim)*(.35+.65*close);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.37,.365,.345)*vColor.rgb,.34*flake);
      diffuseColor.rgb*=1.24+.85*(broad-.5)+.95*(skim-.5)+.8*close*(grit-.5);
      // Water has run down in thin dark lines, and damp left broad patches.
      float run=towerCloud(vec2(spot.x*17.,spot.y*.45))*towerCloud(vec2(spot.x*3.,spot.y*.8+9.));
      diffuseColor.rgb*=1.-.45*smoothstep(.42,.75,run);
      diffuseColor.rgb*=1.-.28*smoothstep(.55,.78,towerMottle(spot*vec2(1.5,.9)+40.));
      diffuseColor.rgb*=towerGloom();
    `)
  }
}
const towerSeed = 1365566201
// Bare soil and stone, where no tuft grows.
const tuftless = (x, z) => hypot(x - tower.x, z - tower.z) < 3.4 || walls.some((line) => line.some((s) => hypot(x - s.x - .65 * s.nx, z - s.z - .65 * s.nz) < 1.25)) ||
  shedPath.some(([a, b], i) => { const o = shedPath[i - 1]; if (!o) return false; const t = Math.max(0, Math.min(1, ((x - o[0]) * (a - o[0]) + (z - o[1]) * (b - o[1])) / ((a - o[0]) ** 2 + (b - o[1]) ** 2))); return hypot(x - o[0] - t * (a - o[0]), z - o[1] - t * (b - o[1])) < 1.1 })

// Sheds of old boards under felt and slate, a plastic greenhouse, beds and a patched fence.
export function hutWork({ V, H, frame, solid, rod, tops }) {
  const plank = (colour, i) => new T.Color(colour).multiplyScalar(.8 + .3 * Math.abs(sin(i * 12.9)))
  function hut(x, z, wide, deep, high, roof, wall, cover, turn, sloping = false) {
    const ends = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * wide / 2, j * deep / 2]), c = cos(turn), s = sin(turn)
    const P = (u, w, y) => V(x + u * c - w * s, y, z + u * s + w * c), low = Math.min(...ends.map(([u, w]) => { const p = P(u, w, 0); return H(p.x, p.z) })), y = H(x, z) + high
    const top = (w) => y + (sloping ? roof * (.5 - w / deep) : 0)
    ends.forEach(([a, b], i) => {
      const [p, q] = ends[(i + 1) % 4], n = Math.round(hypot(p - a, q - b) / .32)
      for (let k = 0; k < n; k++) {
        const f = (t) => [a + (p - a) * t, b + (q - b) * t], [u0, w0] = f(k / n), [u1, w1] = f((k + 1) / n)
        solid.face([P(u0, w0, low - .3), P(u1, w1, low - .3), P(u1, w1, top(w1)), P(u0, w0, top(w0))], plank(wall, i * 31 + k))
      }
    })
    const over = .3, W = wide / 2 + over, D = deep / 2 + over, rim = new T.Color(cover).multiplyScalar(.6)
    // Join the underside to the sheet along every exposed edge. On the
    // pitched huts the two sheets already meet along the ridge (edge 2).
    function sheet(p, thickness) {
      const under = p.map(v => v.clone().add(V(0, -thickness, 0)))
      tops.face(p, cover)
      solid.face(under, rim)
      for (let i = 0; i < 4; i++) {
        if (i === 2 && !sloping) continue
        const j = (i + 1) % 4
        solid.face([under[i], under[j], p[j], p[i]], rim)
      }
    }
    if (sloping) {
      const at = (u, w, lift = 0) => P(u, w, top(w) + .06 + lift)
      sheet([at(-W, -D), at(W, -D), at(W, D), at(-W, D)], .09)
      const n = Math.ceil(2 * W / .9)
      for (let k = 1; k < n; k++) {
        const u = W * (2 * k / n - 1)
        for (const sign of [-1, 1]) solid.face([
          at(u, -D, .032), at(u, D, .032), at(u + sign * .035, D), at(u + sign * .035, -D),
        ], sign < 0 ? rim : cover)
      }
    } else {
      for (const j of [-1, 1]) {
        const edge = y + .05 - roof * over / (deep / 2)
        sheet([P(-W, j * D, edge), P(W, j * D, edge), P(W, 0, y + roof + .05), P(-W, 0, y + roof + .05)], .05)
      }
      for (const i of [-1, 1]) solid.face([P(i * wide / 2, -deep / 2, y), P(i * wide / 2, deep / 2, y), P(i * wide / 2, 0, y + roof)], plank(wall, 7 + i), null, [0, 1, 2])
    }
    return P
  }

  // The shed's dark opening and patches follow the winter view. The
  // boards and joinery, and the fronts on the allotments, are estimates.
  function boardedDoor(P, box, d, u, head, timber) {
    const bank = a => { const p = P(a, d, 0); return H(p.x, p.z) }
    const foot = Math.max(bank(u - .45), bank(u + .45)) + .055
    const mid = (head + foot) / 2, h = head - foot
    box(u, mid, d + .016, 1.03, h + .115, .055, 0x28231e)
    for (let k = -2; k <= 2; k++)
      box(u + k * .18, mid, d + .052, .174, h, .044, plank(timber, k + 7).getHex())
    for (const sign of [-1, 1]) {
      box(u + sign * .491, mid, d + .063, .074, h + .1, .072, 0x594638)
      const y = mid + sign * (h / 2 - .2)
      box(u, y, d + .092, .872, .114, .044, timber)
      box(u - .31, y, d + .12, .392, .045, .019, 0x413c36)
    }
    const brace = (x, y) => P(u + x, d + .092, y)
    solid.face([brace(-.43, foot + .254), brace(-.31, foot + .254),
      brace(.43, head - .254), brace(.31, head - .254)], timber)
    box(u + .407, mid, d + .09, .194, .054, .046, 0x524b42)
  }
  const S = shed, P = hut(S.x, S.z, S.wide, S.deep, S.high, .5, 0x3a302a, 0xb4b7b4, S.turn, true)
  const g = H(S.x, S.z), d = S.deep / 2
  const { box } = frame(S.x, 0, S.z, S.turn)
  boardedDoor(P, box, d, -2.65, g + 1.7, 0x362e28)
  for (let k = 0; k < 5; k++)
    box(-.5, g + .575 + .15 * k, d + .026, 2, .144, .061, plank(0x7d5a3e, k + 12).getHex())
  for (const u of [-1.41, .42]) box(u, g + .875, d + .069, .055, .842, .038, 0x554339)
  box(1.65, g + 1.2, d + .028, .5, .6, .067, 0x9da19d)
  const [leanX, leanZ, wide, deep] = lean
  hut(leanX, leanZ, wide, deep, 1.55, .35, 0x41362f, 0x8f8f89, S.turn, true)
  for (const h of huts) {
    const p = hut(...h), [x, z, wide, deep, high, , timber, , turn] = h
    const { box } = frame(x, 0, z, turn)
    const d = deep / 2, eave = H(x, z) + high
    // Put the leaf on the lower end of the bank, below the eaves.
    const point = a => { const v = p(a, d, 0); return H(v.x, v.z) }
    const offset = Math.min(1.48, wide / 4)
    const u = point(-offset) < point(offset) ? -offset : offset
    boardedDoor(p, box, d, u, Math.min(eave - .19, point(u) + 1.97), timber)
    box(-u, eave - .81, d + .032, 1.031, .761, .085, 0x423931)
    box(-u, eave - .81, d + .08, .886, .624, .021, 0x435154)
    box(-u, eave - .81, d + .095, .051, .681, .049, timber)
    box(-u, eave - 1.19, d + .086, 1.125, .071, .194, 0x92846f)
  }
  // The hoops of the greenhouse, with old turquoise film over them.
  const G = greenhouse, gy = Math.min(...[-1, 1].flatMap(k => [-1, 1].map(j => H(G.x + k * G.wide / 2, G.z + j * G.long / 2)))) - .1, arc = (k) => [G.wide / 2 * cos(PI * k / 8), G.high * sin(PI * k / 8) ** .8]
  for (let k = 0; k < 8; k++) {
    const [a, b] = arc(k), [p, q] = arc(k + 1), l = G.long / 2
    solid.face([V(G.x + a, gy + b, G.z - l), V(G.x + a, gy + b, G.z + l), V(G.x + p, gy + q, G.z + l), V(G.x + p, gy + q, G.z - l)], k % 2 ? 0x8fc0b8 : 0x9ccac0)
    for (const j of [-l, l]) solid.face([V(G.x, gy, G.z + j), V(G.x + a, gy + b, G.z + j), V(G.x + p, gy + q, G.z + j)], 0x86b5ad, null, [0, 1, 2])
  }
  for (const [x, z, w, d] of beds) frame(x, H(x, z), z, 0).laid(0, .02, 0, w, .26, d, 0x4d4034)
  // Old boards, a door and a mattress spring: whatever closed the gap.
  for (let i = 1; i < gardenFence.length; i++) {
    const [a, b] = gardenFence[i - 1], [p, q] = gardenFence[i], l = hypot(p - a, q - b), n = Math.round(l / .24), turn = atan2(q - b, p - a)
    for (let k = 0; k < n; k++) {
      const t = (k + .5) / n, x = a + (p - a) * t, z = b + (q - b) * t, high = 1.15 + .3 * Math.abs(sin(k * 7.7 + i)), y = H(x, z)
      if (sin(k * 3.3 + i) > .93) continue
      const { box } = frame(x, y, z, turn)
      box(0, high / 2 - .1, 0, .235, high, .03, plank(0x6c5c4c, k + 9 * i).getHex())
    }
    for (let k = 0; k <= l / 2.4; k++) { const t = Math.min(1, 2.4 * k / l), x = a + (p - a) * t, z = b + (q - b) * t; rod(V(x, H(x, z) - .3, z), V(x, H(x, z) + 1.4, z), .05, 0x5c4d40) }
  }
}
