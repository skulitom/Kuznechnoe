import { doorGravel } from './garages.js'
import { gardenHouses, workshops, byTracks, greenBox, spurPole, newPlots, formerToilets, stationSteps, stationRails } from './railPlots.js'
import { datum } from './stationPlan.js'
import { gardenRoofs, officeApron, stationPaths, yardPoles } from './stationGardens.js'
import { shedDoor } from './yardDoors.js'
import { cottageWindows } from './villageHouses.js'
import { dressings } from './cottagePanes.js'
import { windowAspect } from './windowShadows.js'
import { hash } from './fallenSticks.js'

// Local +v faces the lane. Reset the footing at each plot so the end of
// the long railway building and the workshops sit down into the slope.
function foundation(site, { H, frame }) {
  const heights = site.ring.map(([x, z]) => H(x, z))
  const y = Math.max(...heights) - 0.09
  const base = Math.min(...heights) - y - 0.38
  const f = frame(site.x, y, site.z, site.a)
  f.box(0, (base + 0.21) / 2, 0, site.w + 0.03, 0.21 - base, site.d + 0.03, 0x736f66)
  return f
}

function glass(windows, p, u, v, bottom, w, h, dressing) {
  const corner = p(u - w / 2, bottom, v), { x, z } = corner
  const row = dressing ?? Math.floor(hash(x, z, 23) * dressings), lit = hash(x, z, 41)
  windows.add([corner, p(u + w / 2, bottom, v), p(u + w / 2, bottom + h, v), p(u - w / 2, bottom + h, v)],
    'plain', row, lit > .62 ? lit : lit * .5, windowAspect(w, h))
}

function windowFrame({ box, local }, u, v, bottom, width, height, paint, windows) {
  const mid = bottom + height / 2
  box(u, mid, v + 0.025, width + 0.15, height + 0.14, 0.085, paint)
  if (windows) glass(windows, local, u, v + .085, bottom, width, height)
  else box(u, mid, v + 0.072, width, height, 0.026, 0x364049)
  box(u, mid, v + 0.096, 0.049, height, 0.03, paint)
  box(u, mid + height * 0.23, v + 0.097, width, 0.046, 0.031, paint)
  box(u, bottom - 0.063, v + 0.079, width + 0.24, 0.064, 0.22, paint)
}

// The two broad windows of the mapped timber house keep their original
// positions. Carry the board joints across both openings at the same pitch.
// Rebate depth, the little opening lights and the side door are estimates.
function timberFront({ solid, garageBatches }, { local: p, box }, { w, d, eave, paint }, trim, windows) {
  const v = d / 2, low = .97, high = 2.33, half = w / 2
  const panel = (l, r, a, b) => {
    const u = x => (x + half) / 2.64, t = y => (y - .19) / 2.6
    garageBatches.boards.face([p(l, a, v), p(r, a, v), p(r, b, v), p(l, b, v)], paint,
      [u(l), t(a), u(r), t(a), u(r), t(b), u(l), t(b)])
  }
  panel(-half, half, .19, low)
  panel(-half, half, high, eave)
  let start = -half
  for (const u of [-1.52, 1.52]) {
    panel(start, u - .88, low, high)
    start = u + .88
    const at = (x, y, z) => p(u + x, y, v + z)
    for (const k of [-1, 1]) {
      const x = .88 * k
      solid.face([at(x, low, 0), at(x, high, 0), at(x, high, -.12), at(x, low, -.12)], 0x9a917c)
      box(u + .925 * k, 1.65, v + .026, .119, 1.48, .092, trim)
    }
    solid.face([at(-.88, high, 0), at(.88, high, 0), at(.88, high, -.12), at(-.88, high, -.12)], 0x827a6b)
    box(u, 1.65, v - .134, 1.77, 1.37, .052, 0xbab19c)
    // A geranium in one window and books in the other. The projecting
    // transoms and small ventilators stand in front of the glass.
    glass(windows, p, u, v - .097, low, 1.76, high - low, u < 0 ? 1 : 3)
    box(u, 1.65, v - .076, .078, 1.34, .079, trim)
    box(u, 1.959, v - .071, 1.75, .059, .086, trim)
    box(u + Math.sign(u) * .493, 2.13, v - .068, .046, .292, .07, trim)
    box(u, high + .054, v + .041, 2.04, .115, .122, trim)
    box(u, high + .126, v + .074, 2.13, .045, .161, 0x8b887e)
    box(u, low - .032, v + .026, 2.04, .09, .327, trim)
  }
  panel(start, half, low, high)
}

// The footpath comes round the corner to a house door. Stop the stone
// sill just short of its rounded end.
function timberDoor({ frame, rod, garageBatches }, site, p, trim) {
  const { box, local } = frame(...p(-site.w / 2, .2, 2.2), site.a + Math.PI / 2)
  box(0, -.084, .155, 1.29, .176, .36, 0x817965)
  box(0, 1.035, .03, 1.17, 2.12, .09, 0x362f2a)
  box(0, 1.04, .077, 1, 2.02, .068, 0x614335)
  for (const k of [-1, 1]) {
    box(.566 * k, 1.035, .074, .105, 2.07, .12, trim)
    box(.205 * k, .58, .115, .357, .817, .027, 0x795541)
    box(.208 * k, 1.562, .115, .37, .72, .028, 0x3e494a)
  }
  box(0, 2.127, .083, 1.29, .127, .127, trim)
  box(.398, 1.055, .132, .069, .19, .047, 0x393636)
  box(.344, 1.09, .178, .167, .031, .061, 0x9c9886)
  // The small corrugated hood falls away from the wall. The two
  // braces are fixed outside the casing, above head height.
  const lip = k => local(k * .789, 2.335, .694)
  garageBatches.cover(lip(-1), lip(1), local(-.789, 2.49, -.018), 0x717575)
  box(0, 2.302, .682, 1.59, .071, .048, 0x504d44)
  for (const k of [-1, 1]) {
    const tip = local(k * .695, 2.308, .663)
    rod(local(k * .695, 2.45, 0), tip, .031, 0x484842)
    rod(local(k * .695, 1.982, 0), tip, .026, 0x484842)
  }
}

function chimney({ solid, brick, tops }, p, { w, d, eave, rise }) {
  const u = w * .14, v = d * .22, peak = eave + rise
  const roof = x => peak - 2 * rise * (u + x) / w
  const cap = peak + .77, collar = roof(-.17) + .14
  // Fold the lower edge of the flashing over the sloping sheet. The
  // courses above its level top continue round all four corners.
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const foot = (x, z) => p(u + x * .29, roof(x * .29) - .012, v + z * .29)
  const edge = (x, z, h, r = .165) => p(u + x * r, h, v + z * r)
  const r = .33 / 4.2, t = (cap - collar) / 3.2
  for (const [i, [a, b]] of corners.entries()) {
    const [c, e] = corners[(i + 1) % 4]
    solid.face([foot(a, b), foot(c, e), edge(c, e, collar), edge(a, b, collar)], 0x585758)
    brick.face([edge(a, b, collar), edge(c, e, collar), edge(c, e, cap), edge(a, b, cap)],
      0xb98771, [i * r, 0, (i + 1) * r, 0, (i + 1) * r, t, i * r, t])
    const band = (r, h, R, H, tint) => solid.face([edge(a, b, cap + h, r), edge(c, e, cap + h, r),
      edge(c, e, cap + H, R), edge(a, b, cap + H, R)], tint)
    band(.165, 0, .215, .025, 0x554a41)
    band(.215, .025, .215, .1, 0x64564b)
    band(.215, .1, .108, .1, 0x72675d)
    band(.108, .1, .108, -.072, 0x342e29)
  }
  solid.face(corners.map(([a, b]) => edge(a, b, cap - .072, .108)), 0x211e1c)
  tops?.flues?.push(p(u, cap + .1, v))
}

function cottage(context, site, i, windows) {
  const { solid, rod, frame, garageBatches: batches } = context
  const { w, d, paint, eave, rise } = site
  const large = site === byTracks[0]
  const f = foundation(site, context)
  const { box, local: p } = f
  const trim = large ? 0xe1ddd1 : [0xcfbc98, 0xc1cfc2, 0xded7bd][i % 3]
  const half = w / 2, length = d / 2
  const sheet = [0x686760, 0x735146, 0x565d60, 0x747578][i % 4]
  const wall = (a, b, span) => {
    const u = span / 2.64, v = (eave - 0.19) / 2.6
    batches.boards.face([a(0.19), b(0.19), b(eave), a(eave)], paint, [0, 0, 0, u, v, u, v, 0])
  }
  for (const k of [-1, 1]) {
    if (large && k === 1) timberFront(context, f, site, trim, windows)
    else wall(h => p(-w / 2, h, k * d / 2), h => p(w / 2, h, k * d / 2), w)
    wall(h => p(k * w / 2, h, -d / 2), h => p(k * w / 2, h, d / 2), d)
    // Continue the siding into the gable, with a cover board at the joint.
    batches.boards.face([p(-half, eave, k * length), p(half, eave, k * length),
      p(0, eave + rise, k * length)], paint, [0, 0, w / 2.64, 0, half / 2.64, rise / 2.6], [0, 1, 2])
    box(0, eave, k * (length + .016), w + .07, .114, .061, 0x58483c)
    const edge = z => p(k * (half + 0.23), eave - rise * 0.23 / half, z)
    const overhang = length + 0.28
    batches.cover(edge(-overhang), edge(overhang), p(0, eave + rise, -overhang), sheet)
    rod(edge(-overhang), edge(overhang), 0.074, 0x51483e)
    for (const j of [-1, 1]) {
      rod(edge(j * overhang), p(0, eave + rise, j * overhang), 0.078, trim)
      box(k * w / 2, eave / 2, j * d / 2, 0.12, eave, 0.12, 0x594639)
    }
  }
  const side = frame(...p(-w / 2, 0, 0), site.a + Math.PI / 2)
  const back = frame(...p(0, 0, -d / 2), site.a + Math.PI)
  const v = d / 2
  box(0, eave + rise * 0.35, v + 0.04, 0.56, 0.64, 0.14, trim)
  box(0, eave + rise * 0.35, v + 0.12, 0.42, 0.52, 0.04, 0x3a3d39)
  for (let j = -1; j <= 2; j++) {
    const y = eave + rise * .35 + .11 * j
    solid.face([p(-.21, y, v + .136), p(.21, y, v + .136),
      p(.21, y - .074, v + .185), p(-.21, y - .074, v + .185)], trim)
  }
  if (large) timberDoor(context, site, p, trim)
  else {
    shedDoor(frame(...p(-w * 0.233, 0.21, v), site.a), batches, 0.92, 1.95, paint, i, true)
    box(-w * 0.233, 0.11, v + 0.26, 1.29, 0.21, 0.62, 0x857d6b)
    windowFrame(f, w * 0.19, v, 0.93, w * 0.25, 1.16, trim, windows)
  }
  windowFrame(side, -d * 0.19, 0, 0.94, 1.02, 1.14, trim, windows)
  for (const k of [-1, 1]) windowFrame(back, k * w / 4, 0, 0.91, 0.84, 1.19, trim, windows)
  chimney(context, p, site)
}

// February 2021 view through the spruce. The wall openings and stair
// heights are estimates. Keep these in the same batches as the yard.
function stationOutbuilding({ frame, rod, garageBatches, strip, gravel }) {
  const { x, z, w, d, a } = formerToilets
  const { box, on, local: p } = frame(x, datum, z, a)
  const u = w / 2, v = d / 2, trim = 0xd4d0be
  box(0, .16, 0, w + .04, .94, d + .04, 0x595950)
  const wall = (l, r, width) => garageBatches.stone.face([l(.6), r(.6), r(3.28), l(3.28)],
    0xd9d9cb, [0, 0, width / 3, 0, width / 3, 1, 0, 1])
  for (const k of [-1, 1]) {
    wall(h => p(-u, h, k * v), h => p(u, h, k * v), w)
    wall(h => p(k * u, h, -v), h => p(k * u, h, v), d)
    const side = frame(...p(k * u, 0, 0), a - k * Math.PI / 2)
    for (const offset of [-1.18, 1.18]) windowFrame(side, offset, 0, 2.23, .95, .44, trim)
    box(k * (u - .08), 1.67, -v - .07, .11, 3.12, .11, 0x696c66)
  }
  box(0, 3.29, 0, w + .32, .17, d + .32, 0x464a48)
  garageBatches.cover(p(-u - .19, 3.39, -v - .19), p(u + .19, 3.39, -v - .19),
    p(-u - .19, 3.46, v + .19), 0x747a78)
  const sill = stationSteps[0].rise
  box(.5, sill + 1.04, v + .03, 1.19, 2.18, .12, 0x45453f)
  box(.5, sill + 1.01, v + .1, 1.02, 2.04, .045, 0x747e75)
  box(.5, sill + .13, v + .13, .99, .21, .023, 0x515751)
  box(.88, sill + .95, v + .15, .07, .25, .068, 0x333532)
  box(.82, sill + 1, v + .2, .19, .038, .038, 0xa7a594)
  box(.5, 2.94, v + .08, .37, .16, .23, 0x4a4741)
  box(.5, 2.88, v + .14, .28, .11, .17, 0xe2dac0)
  for (const { from, to, rise, w } of stationSteps)
    box(.5, (rise - .18) / 2, (from + to) / 2, w, rise + .18, to - from, 0xaba699)
  for (const rail of stationRails) {
    const point = (at, h) => p(rail.u, h, at)
    const steel = 0x494442
    const last = stationSteps.at(-1)
    const bend = stationSteps[0].to
    for (const at of [2.83, bend, 5.01, last.to]) {
      const height = sill - Math.max(0, (at - bend) / (last.to - bend)) * (sill - last.rise)
      rod(on(rail.u, -.1, at), point(at, height + .93), .025, steel)
    }
    for (const h of [.45, .93]) {
      rod(point(2.83, sill + h), point(bend, sill + h), .024, steel)
      rod(point(bend, sill + h), point(last.to, last.rise + h), .024, steel)
    }
  }
  strip(gravel, [formerToilets.point(.5, 5.86), [870.4, 1150.5]], 1.48, .038, 0x998c7b, 2.68)
}

// Five high industrial lights on each side of the two Zavodskaya halls.
// Keep the original spans and brick courses. The glazing bars and depth
// of the reveals are estimates, with a darker row below the transom.
function highWindows({ frame, solid }, site, side, height, panels, colour, p) {
  const x = side * site.w / 2, end = site.d / 2, mid = height - 1.53
  const masonry = (l, r, low, high) => {
    const a = (l + end) / 4.2, b = (r + end) / 4.2
    const v = y => (y - .19) * height / ((height - .19) * 3.2)
    panels.face([p(x, low, l), p(x, low, r), p(x, high, r), p(x, high, l)], colour,
      [a, v(low), b, v(low), b, v(high), a, v(high)])
  }
  masonry(-end, end, .19, mid - .65)
  masonry(-end, end, mid + .65, height)
  const paint = [0x455256, 0x515e61, 0x424e50, 0x4c5859]
  let left = -end
  for (let j = -2; j <= 2; j++) {
    const z = site.d * j / 5
    masonry(left, z - 1.91, mid - .65, mid + .65)
    left = z + 1.91
    const { box, local } = frame(...p(x, mid, z), site.a - side * Math.PI / 2)
    box(0, 0, -.196, 3.83, 1.31, .083, 0x9e9b8c)
    box(0, -.642, -.015, 4, .103, .421, 0xbeb59f)
    for (const k of [-1, 1]) {
      const edge = (y, d) => local(k * 1.91, y, d)
      solid.face([edge(-.65, 0), edge(-.65, -.18), edge(.65, -.18), edge(.65, 0)], 0x9d9789)
    }
    solid.face([local(-1.91, .65, 0), local(1.91, .65, 0), local(1.91, .65, -.18), local(-1.91, .65, -.18)], 0x7d7568)
    for (let col = 0; col < 4; col++) {
      const u = (col - 1.5) * .91, tone = paint[(j + 2 + col * 3) % 4]
      const glass = (a, b, tint) => solid.face([
        local(u - .429, a, -.14), local(u + .429, a, -.14), local(u + .429, b, -.14), local(u - .429, b, -.14),
      ], tint)
      glass(-.545, .126, tone)
      glass(.184, .545, tone + 0x15191b)
    }
  }
  masonry(left, end, mid - .65, mid + .65)
}

function workshop(context, site, i) {
  const { brick, garageBatches, frame } = context
  const { box, local: p } = foundation(site, context)
  const { w, d } = site
  const h = [7.35, 6.22, 3.31, 4.15][i]
  const pale = i % 2 === 0
  const panels = pale ? garageBatches.stone : brick
  const color = pale ? 0xd7c9af : 0xdcad93
  const x = w / 2, z = d / 2
  const wall = (a, b, span) => {
    const u = span / 4.2, v = h / 3.2
    panels.face([a(0.19), b(0.19), b(h), a(h)], color, [0, 0, u, 0, u, v, 0, v])
  }
  for (const k of [-1, 1]) {
    wall(y => p(-x, y, k * z), y => p(x, y, k * z), w)
    if (i >= 2) wall(y => p(k * x, y, -z), y => p(k * x, y, z), d)
    else {
      highWindows(context, site, k, h, panels, color, p)
      for (let j = 0; j <= 5; j++)
        box(w * (j / 5 - 0.5), h / 2, k * z, 0.35, h, 0.27, pale ? 0xb5aa96 : 0x905039)
      box(k * x * 0.6, h + 0.56, z * 0.62, 0.98, 1.44, 1.02, 0x655e53)
      box(k * x * 0.6, h + 1.28, z * 0.62, 1.29, 0.13, 1.32, 0x484846)
    }
  }
  box(0, h, 0, w + 0.38, 0.24, d + 0.38, 0x535555)
  garageBatches.cover(p(-x - 0.24, h + 0.14, -z - 0.24), p(x + 0.24, h + 0.14, -z - 0.24),
    p(-x - 0.24, h + 0.14, z + 0.24), 0x6e706e)
  for (const u of i < 2 ? [-w / 5, w / 5] : [0]) {
    shedDoor(frame(...p(u, 0.15, z), site.a), garageBatches, i < 2 ? 4.34 : 2.22, h * 0.73, 0x646863, i)
    const hood = h * .73 + .43
    box(u, hood, z + 0.39, i < 2 ? 4.85 : 2.76, 0.15, 1.02, 0x77786b)
    if (i < 2) {
      // Tie the wide loading hoods back to the wall outside both leaves.
      box(u, hood - .065, z + .906, 4.87, .091, .039, 0x504f48)
      for (const k of [-1, 1]) {
        const post = u + k * 2.29
        box(post, hood - .424, z + .034, .118, .798, .076, 0x565449)
        context.rod(p(post, hood - .704, z + .043), p(post, hood - .064, z + .807), .041, 0x484b43)
      }
    }
  }
}

function feeder(context) {
  const { H, frame, rod, cable } = context
  const { box, local: p } = foundation(greenBox, context)
  box(0, 1.02, 0, 2.05, 1.68, 1.52, 0x4e6965)
  box(0, 1.89, 0, 2.21, 0.09, 1.64, 0x6b8381)
  for (const u of [-0.66, 0, 0.66]) {
    box(u, 1.01, 0.76, 0.62, 1.57, 0.09, 0x70948e)
    box(u - 0.22, 1, 0.82, 0.046, 0.19, 0.06, 0x363b37)
    for (const y of [0.37, 0.42, 0.47, 1.6, 1.65]) box(u, y, 0.81, 0.38, 0.024, 0.025, 0x3a5350)
  }
  const q = frame(spurPole.x, H(spurPole.x, spurPole.z), spurPole.z, greenBox.a).local
  rod(q(0, -0.34, 0), q(0, 6.92, 0), 0.11, 0x594b39)
  rod(q(-0.56, 6.6, 0), q(0.56, 6.6, 0), 0.055, 0x48463d)
  rod(p(0.74, 1.85, -0.4), p(0.74, 4.69, -0.4), 0.064, 0x4d5852)
  const [x, z, h] = yardPoles[3]
  cable([x, H(x, z) + h - 0.5, z], q(0, 6.62, 0))
  cable(q(0, 6.54, 0), p(0.74, 4.68, -0.4))
}

function approaches({ strip, gravel, H }) {
  // A worn apron along the doors of both workshops and past the gap between them, and the access
  // onto Zavodskaya.
  const ends = workshops.slice(0, 2).flatMap((site) => [-1, 1].map((k) =>
    [0, 4.95].map((v) => site.point(k * site.w / 2, site.d / 2 + v))))
  for (let i = 1; i < 4; i++) doorGravel(gravel, [...ends[i - 1], ends[i][1], ends[i][0]], H, 0.036)
  // A short patch of worn gravel under the office windows. The door
  // itself is around the south end, facing the platform steps.
  doorGravel(gravel, officeApron, H, .036)
  for (const [line, width] of [
    [[[1076.4, 1124.9], [1082.8, 1126.8]], 4.9],
    stationPaths.office,
    stationPaths.cottage,
  ]) strip(gravel, line, width, 0.041, 0x968371, 2.68)
}

function orchard({ plants, roadLookup, H }) {
  const exclusions = [...newPlots, ...byTracks, formerToilets]
  for (const [x, z, n, size] of [
    [935, 1140, 26, 9], [943, 1141, 17, 11], [912, 1157, 17, 10], [902, 1160, 9, 7],
    [880, 1153, 13, 9], [918, 1186, 13, 8], [923, 1174, 18, 10],
    [946, 1184, 11, 6], [953, 1162, 9, 6], [964, 1196, 10, 7], [978, 1220, 13, 9],
    [1005, 1172, 10, 6], [1029, 1196, 13, 5], [1046, 1231, 14, 8], [1063, 1168, 10, 12],
    [929, 1146, 15, 9], [941, 1148, 13, 7], [913, 1161, 8, 9], [894, 1164, 9, 7],
    [911, 1189, 6, 8], [943, 1190, 12, 6], [956, 1180, 7, 4], [978, 1211, 8, 6],
    [999, 1178, 9, 5], [1021, 1194, 7, 5], [1047, 1166, 9, 9], [1058, 1153, 11, 12],
    [1006, 1221, 10, 6], [1036, 1237, 12, 7], [946, 1158, 6, 7], [1078, 1138, 8, 8],
  ]) {
    for (let i = 0; i < n * 3; i++) {
      const r = Math.sqrt(i + 1) * 1.41
      const X = x + Math.cos(i * 2.4 + x) * r, Z = z + Math.sin(i * 2.4 + x) * r
      if (roadLookup.blocked(X, Z, null, 1.33) || exclusions.some(s => s.contains(X, Z, 1.7)) ||
        gardenRoofs.some(s => Math.hypot(X - s.xz[0], Z - s.xz[1]) < 4.4)) continue
      for (let j = 0; j < 18; j++) {
        const u = X + Math.cos(2.4 * j) * j * 0.067, v = Z + Math.sin(2.4 * j) * j * 0.067
        plants.meadow.push(u, H(u, v) - 0.03, v, 0.21 + j % 5 * 0.065)
      }
      if (i % 3 === 1) plants.trees.push([X, Z, size * (0.78 + (i % 5) / 7), i % 4])
      else plants.shrubs.push(X, H(X, Z) - 0.14, Z, 0.94 + i % 6 * 0.21, 4 + i % 4, 0.3, 0.2, 0.7)
    }
  }
}

export function railCottages(context) {
  stationOutbuilding(context)
  // The duty office stands on the second plot, see dutyPost.js.
  const windows = cottageWindows(context)
  for (const [i, site] of [byTracks[0], null, ...gardenHouses].entries()) if (site) cottage(context, site, i, windows)
  windows.finish('station cottages')
  for (const [i, site] of workshops.entries()) workshop(context, site, i)
  feeder(context)
  approaches(context)
  orchard(context)
  context.plants.trees.push([877.5, 1128.7, 22.6, 1], [878.6, 1122.8, 15.4, 2],
    [876.8, 1134.7, 11.5, 2], [883.1, 1137.1, 9.8, 2])
}
