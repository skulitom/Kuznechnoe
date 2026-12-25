import {
  storey, parapet, ledge, plinth, sills, windowSize, stairs, windowRow, fence, gate, wicket, high, kerbs, lamps,
  beds, hedge, paved, yards, standing, pines, doorway, portico,
} from './schoolFrontPlan.js'
import { Color } from 'three'
import { kerbLayer } from './kerbstones.js'
import { paving } from './paving.js'
import { dandelion } from './treePlacement.js'

const ochre = 0xffd793, brown = 0xb8917f, red = 0xd99a84, panel = 0xf0a785
const white = 0xffffff, coping = 0x4c423f

// One wall of the school: a red brick plinth, dark brown bricks up to a ledge, then two
// storeys of ochre with redder panels between the windows of the middle bays.
export function schoolWall(side, { bottom, ground, box, rod, local, face, image, bricks, solid, shadow, steps, angle, base, porchLight }) {
  const { x, z, length: L } = side, part = stairs.walls.get(x + ',' + z)
  const top = part ? stairs.top : parapet
  // Quads of brick with the courses level and to scale on every side of a block.
  const course = (points, tint, across, lo, hi) => bricks.face(points, tint, [0, lo / 1.19, across / 5, lo / 1.19, across / 5, hi / 1.19, 0, hi / 1.19])
  const skin = (a, b, lo, hi, tint, w = 0) => course(face(a, b, lo, hi, w), tint, b - a, lo, hi)
  const pier = (a, b, lo, hi, from, to, tint) => {
    skin(a, b, lo, hi, tint, to)
    for (const [u, p, q] of [[b, to, from], [a, from, to]])
      course([local(u, lo, p), local(u, lo, q), local(u, hi, q), local(u, hi, p)], tint, to - from, lo, hi)
  }
  // White casements with a transom light. `rows` splits the tall windows of the stairs.
  const casement = (u, y, w, h, pane, rows = [.74]) => {
    image(pane, u, y, w, h, .035)
    for (const s of [-1, 1]) box(u + s * (w / 2 - .035), y + h / 2, .05, .075, h, .07, white)
    for (const v of [.035, h - .035]) box(u, y + v, .05, w, .075, .07, white)
    for (const t of rows) box(u, y + h * t, .05, w, .07, .064, white)
    box(u, y + h * rows[0] / 2, .05, .085, h * rows[0], .064, white)
    if (rows.length > 1) box(u, y + h * (1 + rows[0]) / 2, .05, .07, h * (1 - rows[0]), .06, white)
    box(u, y - .03, .09, w + .1, .045, .2, 0xc9c6bd)
  }

  skin(0, L, bottom, plinth, red)
  if (part) skin(0, L, plinth, top, brown)
  else {
    skin(0, L, plinth, ledge, brown)
    skin(0, L, ledge, top, ochre)
    box(L / 2, ledge, .05, L + .12, .11, .14, 0x4b3f3a)
    box(L / 2, ledge - .1, .03, L + .06, .09, .09, 0x5d4c44)
  }
  box(L / 2, plinth + .02, .03, L + .06, .05, .08, 0x5a4a45)
  box(L / 2, top - .06, .05, L + .16, .3, .14, coping)
  shadow(L / 2, top - .2, L, .45)

  if (part === 'front') {
    for (const [y, h, rows] of [[10.2, 2.95, [.36, .68]], [6.5, 2.95, [.36, .68]], [4.92, .96, [.98]], [2.9, 1.12, [.97]]])
      casement(doorway, y, 1.16, h, 2, rows)
    door({ L, box, local, image, pier, solid, steps, angle, base, ground, porchLight, shadow })
    return
  }
  if (part === 'recess') {
    for (const [y, h] of [...sills.map((y) => [y, 2.1]), [12.9, .8]]) casement(3.3, y, 1.24, h, 5, h < 1 ? [.97] : [.74])
    return
  }
  if (part || L < 2.45) return
  // Short returns light the stairs from the landings.
  if (L < 5) {
    skin(.06, L - .06, ledge + .1, top - .22, brown, .014)
    for (let i = 0; i < 3; i++) casement(L / 2, 2.6 + storey * i, Math.min(1.16, L * .45), i === 2 ? 1.9 : 2.5, 2, [.36, .68])
    return
  }
  const [w, h] = windowSize, row = windowRow(x, z, L)
  // Real frames where people walk past, and painted ones towards the back drive.
  const close = Math.cos(angle) > .5 || Math.sin(angle) < -.5
  for (const [k, u] of row.entries()) for (const [i, sill] of sills.entries()) {
    const pane = [0, 1, 5, 2, 4][Math.abs(Math.round(7.3 * k + 3.1 * i + L)) % 5]
    if (close) casement(u, sill, w, h, pane)
    else {
      image(pane, u, sill, w, h, .03)
      box(u, sill + h * .74, .04, w - .1, .07, .05, white)
      box(u, sill - .03, .07, w + .1, .05, .16, 0xc9c6bd)
    }
  }
  if (row.length > 3) for (const u of row.slice(1, -1)) skin(u - w / 2, u + w / 2, sills[1] + h + .06, sills[2] - .06, panel, .02)

  if (x === 1021.9) {
    // The way down to the cellar, behind a low wall and under a lean-to of grey sheets.
    const end = 5.4, out = 1.35
    solid.face([local(-.3, 1.5, out + .15), local(end + .1, 1.5, out + .15), local(end + .1, 1.86, 0), local(-.3, 1.86, 0)], 0xb7b0a8)
    box(end / 2 - .1, 1.47, out + .13, end + .4, .07, .05, 0x57524d)
    pier(-.02, end, bottom, .78, out - .16, out, red)
    box(end / 2, .8, out - .08, end + .06, .06, .24, 0x8f897f)
    for (const u of [.1, 1.85, 3.6, end - .1]) rod(local(u, .8, out - .08), local(u, 1.5, out - .02), .03, 0x5a5550)
    solid.face(face(.02, end, .78, 1.6, .03), 0x342e2b)
    for (const t of [.59, .75]) box(t * L, .5, .05, .24, .22, .08, 0xdeddd6)
    // Wires come down the corner.
    rod(local(.16, 1.9, .05), local(.16, top - .3, .05), .018, 0x3b3633)
  }
}

// An ochre brick portal in front of the dark tower, and a lower slab over the steps.
function door({ L, box, local, image, pier, solid, steps, angle, base, ground, porchLight, shadow }) {
  const u = doorway, { half, thick, from, to, beam: [lo, hi] } = portico, landing = .3
  for (const side of [-1, 1]) {
    const mid = u + side * (half - thick / 2)
    pier(mid - thick / 2, mid + thick / 2, ground(mid, to) - .3, lo, from, to, ochre)
    pier(mid + .2 * side - .2, mid + .2 * side + .2, lo, hi, 0, from, ochre)
  }
  pier(u - half, u + half, lo, hi, from, to, ochre)
  solid.face([local(u - half, lo, 0), local(u + half, lo, 0), local(u + half, lo, to), local(u - half, lo, to)], 0x9b9289)
  box(u, hi + .05, to / 2 + .05, 2 * half + .24, .12, to + .2, coping)
  box(u, 2.66, 1.32, 2 * (half - thick) + .08, .2, 2.64, 0x5a504a)
  box(u, 2.79, 1.32, 2 * (half - thick) + .16, .06, 2.74, 0x37302e)
  shadow(u, 2.56, 2.9, .8)
  porchLight(u, 2.53)
  // White glazed doors with a solid panel at the foot of each leaf.
  const w = 1.5, h = 2.12
  image(2, u, landing, w, h, .04)
  for (const s of [-1, 0, 1]) box(u + s * (w / 2 - .04), landing + h / 2, .06, s ? .09 : .12, h, .08, white)
  for (const y of [.04, .78, h - .04]) box(u, landing + y, .06, w, .08, .08, white)
  for (const s of [-1, 1]) {
    box(u + s * w / 4, landing + .41, .055, w / 2 - .1, .68, .05, 0xdadad4)
    box(u + s * .1, landing + 1.05, .125, .035, .34, .035, 0x8d9091)
  }
  for (const [rise, front, wide] of [[landing, 1.75, 3.4], [landing / 2, 2.1, 3.8]]) {
    const foot = Math.min(ground(u, front), 0) - .4
    box(u, (foot + rise) / 2, front / 2, wide, rise - foot, front, 0x9a958b)
    box(u, rise - .02, front / 2, wide + .03, .045, front + .03, 0xb3ada1)
    steps.add(local(u, 0, front / 2), angle, wide, front, base + rise)
  }
}

// The stairs from behind: brick on three sides above the roof, and a flat roof with a hatch.
export function schoolStairs({ frame, base, bricks, tops }) {
  const [x, z] = stairs.at, { local, box } = frame(x, base, z, Math.atan2(-7.5, 2.7))
  const { top, deep } = stairs, l = 0, r = 7.98, lo = parapet - .4
  const wall = (a, b, c, d, across) => bricks.face([local(a, lo, b), local(c, lo, d), local(c, top, d), local(a, top, b)], brown, [
    0, lo / 1.19, across / 5, lo / 1.19, across / 5, top / 1.19, 0, top / 1.19])
  wall(l, -deep, l, 0, deep)
  wall(r, 0, r, -deep, deep)
  wall(r, -deep, l, -deep, r)
  tops.face([local(l, top, 0), local(r, top, 0), local(r, top, -deep), local(l, top, -deep)], 0x939495)
  tops.face([local(4.26, top, 1.72), local(r, top, 1.72), local(r, top, 0), local(4.26, top, 0)], 0x939495)
  for (const [u, w, a, b] of [[l, -deep / 2, .14, deep], [r, -deep / 2, .14, deep], [r / 2, -deep, r + .16, .14]]) box(u, top - .06, w, a, .3, b, coping)
}

// Asphalt fills the whole width between the kerbs, the yard behind the fence and the bay
// where cars stand. Returns true when it has laid this line of the map.
export function schoolDrive(points, w, { strip, asphalt, roads, H }) {
  if (w !== 4 || points[0][0] !== 1031.6 || points[0][1] !== -402.1) return false
  for (const [line, wide, height, tone] of paved) strip(asphalt, line, wide, height, tone)
  for (const [ring, height, tone] of yards) paving(asphalt, ring.map(([x, z]) => [x, z, x / 5.3, z / 5.3]), height, new Color(tone), H)
  for (const [line, wide] of standing) strip(roads, line, wide, .058, 0xa19283)
  return true
}

// The fence with its gates, kerbs, lamps and the dandelion lawn below the windows.
export function schoolGate({ H, V, frame, rod, solid, apron, plants, petals, roadLookup, net }) {
  let seed = 621965629
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const cover = (points, colour, indices) => apron.face(points, colour, points.flatMap(({ x, z }) => [x / 4.6, z / 4.6]), indices)
  const lay = kerbLayer({ H, V, solid, cover, rand })
  for (const kerb of kerbs) lay(kerb)
  const at = ([x, z], h) => V(x, H(x, z) + h, z)
  const green = 0x2f5b46, olive = 0x77803a, teal = 0x3f6b6a

  // The square net of the goals, turned to hang from its corners.
  const wire = (points, wide, tall) => {
    const k = 13, uv = [[0, 0], [wide, 0], [wide, tall], [0, tall]].flatMap(([a, b]) => [k * (a + b), k * (a - b)])
    net.face(points, 0x82998a, uv)
  }
  // Mesh panels in thin frames. Here and there a post was replaced and painted olive.
  let count = 0
  for (const line of fence) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(length / 2.1)), along = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    for (let k = 0; k < n; k++) {
      const p = along(k / n), q = along((k + 1) / n), mid = along((k + .5) / n), tall = high + .04 * rand()
      const thick = count++ % 3 === 0, tint = count % 7 === 3 ? olive : green
      rod(at(p, -.3), at(p, tall + (thick ? .06 : 0)), thick ? .05 : .034, tint)
      if (thick) rod(at(p, tall + .06), at(p, tall + .09), .056, tint)
      for (const h of [.07, tall - .03]) rod(at(p, h), at(q, h), .017, green)
      rod(at(mid, .07), at(mid, tall - .03), .014, green)
      wire([at(p, .07), at(q, .07), at(q, tall - .03), at(p, tall - .03)], length / n, tall - .1)
    }
    if (i === line.length - 1) rod(at(b, -.3), at(b, high + .05), .05, green)
  }

  // Teal gates: a double rail at the top, a few bars and a lattice along the foot.
  const leaf = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = (t, h) => at([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h)
    for (const t of [.012, .988]) rod(p(t, .08), p(t, high - .02), .021, teal)
    for (const [h, r] of [[.08, .02], [.44, .012], [high - .13, .011], [high - .02, .02]]) rod(p(.01, h), p(.99, h), r, teal)
    const n = Math.max(4, Math.round(l / .29))
    for (let i = 1; i < n; i++) rod(p(i / n, .44), p(i / n, high - .13), .0085, teal)
    // Crossed bars with a small point above each crossing.
    for (let i = 0; i < n; i++) {
      const [f, g, h] = [i / n, (i + .5) / n, (i + 1) / n]
      rod(p(f, .09), p(h, .43), .007, teal)
      rod(p(h, .09), p(f, .43), .007, teal)
      rod(p(g, .44), p(g, .56), .008, teal)
    }
  }
  const [l, r] = gate, mid = [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2]
  leaf([l[0] + .03, l[1] - .08], [mid[0] - .01, mid[1] + .03])
  leaf([mid[0] + .01, mid[1] - .03], [r[0] - .03, r[1] + .08])
  leaf([wicket[0][0] + .01, wicket[0][1] - .07], [wicket[1][0] - .01, wicket[1][1] + .07])
  for (const post of [l, r, ...wicket]) rod(at(post, -.3), at(post, high + .1), .052, post === r ? 0x54483f : teal)
  rod(at(mid, .02), at(mid, .6), .013, 0x4a4a47)

  // Tall black lamps with a bent neck.
  for (const [x, z, yaw] of lamps) {
    const { local, lamp } = frame(x, H(x, z), z, yaw), black = 0x2a2c2e
    rod(local(0, -.3, 0), local(0, 1.5, 0), .085, black)
    rod(local(0, 1.4, 0), local(0, 6.6, 0), .058, black)
    lamp([0, 6.5, .05], [0, 6.95, 1.3], .7)
  }

  // Grass and dandelions between the wall and the drive, and on the lawn beside the gate.
  const patch = (from, to, deep, n, flowers) => {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), c = (to[0] - from[0]) / l, s = (to[1] - from[1]) / l
    for (let i = 0; i < n; i++) {
      const u = rand() * l, w = .25 + rand() * (deep - .3), x = from[0] + c * u - s * w, z = from[1] + s * u + c * w
      if (roadLookup.blocked(x, z, null, .2)) continue
      const y = H(x, z)
      if (i < flowers) dandelion(petals, x, y + .01, z, i, .8)
      else plants.grass.push(x, y + .01, z, .12 + .1 * rand())
    }
  }
  for (const [from, to, deep] of beds) {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), u = (from[1] - to[1]) / l * deep, w = (to[0] - from[0]) / l * deep
    lay([[from[0] + u, from[1] + w], [to[0] + u, to[1] + w]])
    patch(from, to, deep - .1, Math.round(l * deep * 17.5), Math.round(l * deep * 16.5))
  }
  patch([1034.9, -395.2], [1040.9, -391.2], 5.4, 420, 370)
  for (const [x, z, h] of pines) plants.trees.push([x, z, h, -4])

  // The red-leaved hedge along the drive on the south side.
  const run = Math.hypot(hedge[1][0] - hedge[0][0], hedge[1][1] - hedge[0][1])
  for (let d = 0; d < run; d += .38) for (const row of [-.28, .28]) {
    const t = d / run, x = hedge[0][0] + (hedge[1][0] - hedge[0][0]) * t + row * .33 + .12 * rand(), z = hedge[0][1] + (hedge[1][1] - hedge[0][1]) * t + row * .94 + .12 * rand()
    plants.shrubs.push(x, H(x, z) - .05, z, 1 + .22 * rand(), 5 + Math.floor(3 * rand()), rand(), 2 + rand(), .6)
  }
}
