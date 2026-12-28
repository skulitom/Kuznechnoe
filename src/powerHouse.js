import { lightLevel } from './daylight.js'
import { directModel } from './directModel.js'
import { story } from './gameMode.js'
import * as T from 'three'
import { feederState, feederSupply } from './feeder.js'
import { feederModel } from './feederModel.js'
import { helmetGeometry } from './helmet.js'
import { crops, feeders, outCrops, outSize, powerPrint, powerSigns, size } from './powerPrint.js'
import { bench, boards, cabinets, chair, couch, desk, dialTurn, directPhone, entry, farBoards, farChair, farPanels, height, helmets, inner, keyDesk, keys, lampBanks, lengthways, mainEntry, mainOpening, opening, panels, phone, poles, powerHouse, racks, room, shelf, shell, sill, teaTable, windows } from './powerHousePlan.js'
import { printer } from './sheet.js'
import { batch } from './shopBatch.js'
import { blade, doorBlocks, lamplight, leafGroup, pierced, sheets, shopGlass, shopInside } from './shopKit.js'

// The control house of the substation, inside and out, with fittings of the 1960s and 1970s.
// The halls and the duty room are lit. Behind them only the small lamps on the panels shine
// until somebody turns the light on or brings a flashlight.
const { PI, abs, cos, hypot, max, min, sign, sin } = Math
const timber = 0x6b3d28, leafColor = 0x74432c, dark = 0x4a2a1c, white = 0xe8e4d8, iron = 0x3c4242, green = 0x9db3a4, greenDark = 0x7f9688, steel = 0x9da4a4, black = 0x1d1f20, copper = 0xc88450, porcelain = 0xe9e5d9
const dusk = new T.Color(0x5d5a50), lamp = new T.Color(0xf4e8c4), dull = new T.Color(0x4a4843)
const wide = opening.right - opening.left, mid = (opening.left + opening.right) / 2

// ----- Seen from the yard -----
// The two stoops face different ways. Give both their original walking
// heights, with a worn concrete edge and a ribbed mat below the swing.
function stoop(block, centre, width, depth, run, mat) {
  for (const [near, far, top] of [[0, depth, sill], [depth, depth + run, sill / 2]]) {
    const reach = far - near
    block(centre, (top - .25) / 2, near + reach / 2, width, top + .15, reach, 0x878173)
    block(centre, top - .025, near + reach / 2, width + .024, .05, reach, 0xa59f93)
    block(centre, top - .024, far + .007, width - .052, .044, .023, 0xb9b3a8)
  }
  block(centre, sill + .0015, .44, mat, .003, .442, 0x393937)
  for (let j = 0; j < 8; j++) block(centre, sill + .005, .25 + .054 * j, mat - .034, .004, .03, 0x595851)
}
function front({ local, box, rod }) {
  const lined = ({ left, right, low, high }, color) => {
    const y = sill + (low + high) / 2, w = -room.front / 2 + 0.01, deep = room.front + 0.02
    for (const [x, s] of [[left, 1], [right, -1]]) box(x + s * 0.008, y, w, 0.016, high - low, deep, color)
    for (const [v, s] of [[high, -1], [low, 1]]) box((left + right) / 2, sill + v + s * 0.008, w, right - left, 0.016, deep, color)
  }
  lined({ ...opening, low: 0, high: opening.top }, 0xb7ab94)
  for (const pane of windows) {
    lined(pane, white)
    const { left, right, low, high } = pane, y = sill + (low + high) / 2, x = (left + right) / 2, count = right - left > 2 ? 3 : 2
    // Painted wooden frames with a small pane to open at the top.
    for (const v of [low + 0.035, high - 0.035]) box(x, sill + v, -0.13, right - left, 0.07, 0.07, white)
    for (let i = 0; i <= count; i++) box(left + 0.03 + i * (right - left - 0.06) / count, y, -0.13, 0.06, high - low, 0.07, white)
    // The narrow top sash has its own rebate inside the left bay. Keep the
    // glazing at its existing depth, clear of the fittings on the sill.
    const pitch = (right - left - .06) / count, centre = left + .03 + pitch / 2
    box(centre, sill + high - .5, -.13, pitch - .06, .045, .074, white)
    for (const s of [-1, 1]) {
      box(centre + s * (pitch / 2 - .041), sill + high - .273, -.096, .038, .416, .043, 0xd7d2c7)
      box(centre, sill + high - .273 + s * .191, -.095, pitch - .1, .034, .042, 0xd7d2c7)
      box(centre + s * pitch * .3, sill + high - .481, -.068, .085, .044, .02, 0x857f72)
    }
    box(x, sill + low - .03, .016, right - left + .16, .035, .274, 0x8f9694)
    box(x, sill + low - .057, .149, right - left + .16, .041, .012, 0x6c7471)
  }
  // Two steps, a hood on brackets, a lamp under it and the frame that the door closes against.
  stoop(box, mid, 1.8, 1.05, .33, .72)
  for (const s of [-1, 1]) {
    box(mid + s * (wide / 2 - 0.02), sill + opening.top / 2, entry.w, 0.04, opening.top, 0.1, dark)
    const x = mid + s * .78
    box(x, sill + 2.182, .026, .073, .54, .058, iron)
    box(x, sill + 2.442, .49, .056, .072, .942, iron)
    rod(local(x, sill + 2.02, .03), local(x, sill + 2.45, .86), .018, iron)
    box(mid + s * .934, sill + 2.441, .5, .028, .114, 1.02, 0x6a7371)
    box(mid + s * .322, sill + 2.52, .5, .026, .035, 1.02, 0x9ea5a1)
  }
  box(mid, sill + opening.top - 0.015, entry.w, wide, 0.03, 0.1, dark)
  box(mid, sill + 2.49, 0.5, 1.9, 0.045, 1.02, 0x7d8684)
  box(mid, sill + 2.44, 1.0, 1.9, 0.12, 0.03, 0x6a7371)
  box(mid, sill + 2.33, 0.1, 0.13, 0.05, 0.16, iron)
  rod(local(mid, sill + 2.31, 0.14), local(mid, sill + 2.2, 0.14), 0.045, 0xf0e6bd)
  // The main door in the end wall: two broad steps, a slab for a roof on iron brackets and a lamp.
  // Here u runs along that wall and w out from it.
  const { left, right, top, pane } = mainOpening, m = (left + right) / 2, across = right - left
  const end = (u, y, w, a, b, c, color) => box(shell.right + w, y, -u, c, b, a, color)
  const reveal = shell.right - room.right, deep = -reveal / 2 + 0.01
  for (const [u, s] of [[left, 1], [right, -1]]) { end(u + s * 0.008, sill + pane / 2, deep, 0.016, pane, reveal + 0.02, 0xb7ab94); end(u + s * 0.02, sill + pane / 2, mainEntry.w, 0.04, pane, 0.1, dark) }
  for (const [y, s] of [[pane, -1], [0, 1]]) end(m, sill + y + s * 0.008, deep, across, 0.016, reveal + 0.02, 0xb7ab94)
  for (const y of [top, pane - 0.03]) end(m, sill + y, mainEntry.w, across, 0.06, 0.1, dark)
  for (const u of [m - across / 6, m + across / 6]) end(u, sill + (top + pane) / 2, mainEntry.w, 0.035, pane - top, 0.05, dark)
  stoop(end, m, 2.8, 1.35, .35, 1.2)
  end(m, sill + 3.12, 0.68, 3, 0.1, 1.36, 0x9c988e)
  end(m, sill + 3.18, 0.68, 3.04, 0.02, 1.4, 0x7d8684)
  end(m, sill + 3.132, 1.372, 3.04, .112, .026, 0x696f6c)
  for (const s of [-1, 1]) {
    const u = m + s * 1.34
    end(u, sill + 2.763, .03, .082, .595, .063, iron)
    end(u, sill + 3.038, .65, .076, .078, 1.295, iron)
    rod(local(shell.right + .03, sill + 2.55, -u), local(shell.right + 1.2, sill + 3.042, -u), .022, iron)
    end(m + s * 1.498, sill + 3.132, .68, .027, .112, 1.39, 0x6d7775)
  }
  end(m, sill + 3.03, 0.12, 0.16, 0.05, 0.18, iron)
  rod(local(shell.right + 0.17, sill + 3.0, -m), local(shell.right + 0.17, sill + 2.93, -m), 0.05, 0xf0e6bd)
  // The duct from the yard climbs into the wall.
  box(5.3, 0.22, 0.32, 0.9, 0.56, 0.64, 0x8d8a80)
  box(5.3, 0.515, 0.32, 0.98, 0.04, 0.72, 0xa09c90)
}

function leaf(root, Batch, map) {
  const hinge = leafGroup(root, { x: opening.right - 0.02, w: entry.w }), { parts, block } = doorBlocks(Batch)
  const w = entry.width - 0.012, h = entry.height - 0.012, x = -w / 2
  block(x, 0.008 + h / 2, 0, w, h, 0.046, leafColor)
  for (const k of [-1, 1]) {
    for (const [y, tall] of [[0.46, 0.62], [1.42, 1.04]]) { block(x, y, k * 0.026, w - 0.24, tall, 0.012, 0x7f4c33); block(x, y, k * 0.034, w - 0.36, tall - 0.12, 0.01, leafColor) }
    block(x, 0.075, k * 0.028, w - 0.02, 0.13, 0.01, 0x8a8f8c)
    block(-w + 0.075, 1.02, k * 0.03, 0.045, 0.2, 0.014, 0x8f8a7c)
    block(-w + 0.075, 1.05, k * 0.062, 0.02, 0.02, 0.06, 0xb0a88e)
    block(-w + 0.125, 1.05, k * 0.088, 0.12, 0.022, 0.018, 0xb0a88e)
  }
  for (const y of [0.28, 1.82]) block(-0.004, y, 0.028, 0.03, 0.13, 0.026, 0x55514a)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const signs = new Batch(), uv = id => { const [a, b, c, d] = outCrops[id].map(v => v / outSize); return [a, 1 - b - d, a + c, 1 - b - d, a + c, 1 - b, a, 1 - b] }
  const stick = (id, u, y, p, q) => signs.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [u + i * p / 2, y + j * q / 2, 0.042]), 0xffffff, uv(id))
  stick('doorSign', x, 1.66, 0.46, 0.184)
  stick('bolt', x, 1.36, 0.22, 0.205)
  signs.finish(hinge, map, { alphaTest: 0.4 }, true).material.userData.streetObjects = true
  return hinge
}

// One of the two leaves of the main door: s is 1 for the right one. They hang in the end wall.
function mainLeaf(side, Batch, map, s) {
  const { left, right } = mainOpening
  const hinge = leafGroup(side, { x: s > 0 ? right - 0.02 : left + 0.02, w: mainEntry.w }), { parts, block } = doorBlocks(Batch)
  const w = mainEntry.width - 0.008, h = mainEntry.height - 0.012, x = -s * w / 2, inside = -s * (w - 0.075)
  block(x, 0.008 + h / 2, 0, w, h, 0.05, leafColor)
  for (const k of [-1, 1]) {
    for (const [y, tall] of [[0.42, 0.54], [1.14, 0.72], [1.95, 0.6]]) { block(x, y, k * 0.028, w - 0.24, tall, 0.012, 0x7f4c33); block(x, y, k * 0.036, w - 0.36, tall - 0.12, 0.01, leafColor) }
    block(x, 0.075, k * 0.03, w - 0.02, 0.13, 0.01, 0x8a8f8c)
    // Mount the brass pulls proud of both faces and keep the fittings
    // on the moving leaves as the pair swings into the yard.
    block(inside, 1.05, k * .101, .028, .318, .025, 0xb0a88e)
    for (const y of [.91, 1.19]) {
      block(inside, y, k * .029, .057, .057, .012, 0x766d57)
      block(inside, y, k * .064, .024, .024, .066, 0xb0a88e)
    }
  }
  // A strip on the right leaf covers the gap where the two meet.
  if (s > 0) block(-w - 0.002, 0.008 + h / 2, 0.03, 0.05, h, 0.012, 0x5f351f)
  for (const y of [0.28, 1.2, 2.06]) block(-s * 0.004, y, 0.03, 0.03, 0.13, 0.026, 0x55514a)
  parts.finish(hinge, null, {}, true).material.userData.streetObjects = true
  const sign = new Batch(), [id, p, q, y] = s > 0 ? ['bolt', 0.24, 0.224, 1.95] : ['doorSign', 0.5, 0.2, 1.95], [a, b, c, d] = outCrops[id].map(v => v / outSize)
  sign.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * p / 2, y + j * q / 2, 0.044]), 0xffffff, [a, 1 - b - d, a + c, 1 - b - d, a + c, 1 - b, a, 1 - b])
  sign.finish(hinge, map, { alphaTest: 0.4 }, true).material.userData.streetObjects = true
  return hinge
}

// ----- Small shapes -----
const ring = (n, at) => Array.from({ length: n + 1 }, (_, i) => at(i / n * 2 * PI))
// A round bar through a list of points, shaded as one piece.
function tube({ sheet, print }, points, r, color, n = 8, flat = 1) {
  const { map, uv } = print.plain, v = points.map(p => new T.Vector3(...p)), up = new T.Vector3(0, 1, 0), side = new T.Vector3(), over = new T.Vector3()
  sheet(map, v.map((p, i) => {
    const way = v[min(v.length - 1, i + 1)].clone().sub(v[max(0, i - 1)]).normalize()
    side.crossVectors(way, abs(way.y) > 0.95 ? new T.Vector3(1, 0, 0) : up).normalize(); over.crossVectors(side, way)
    const size = typeof r === 'function' ? r(i / (v.length - 1)) : r
    return ring(n, a => [p.x + size * (cos(a) * side.x + flat * sin(a) * over.x), p.y + size * (cos(a) * side.y + flat * sin(a) * over.y), p.z + size * (cos(a) * side.z + flat * sin(a) * over.z)])
  }), { uv, color, closed: true })
}
// A body whose level outlines are rounded rectangles: [y, x, d, half width, half depth].
function moulded({ sheet, print }, levels, color, power = 4, n = 24) {
  const { map, uv } = print.plain, p = 2 / power
  const at = v => sign(v) * abs(v) ** p
  sheet(map, levels.map(([y, x, d, a, b]) => ring(n, t => [x + a * at(cos(t)), y, d + b * at(sin(t))])), { uv, color, closed: true })
}

// The same things turned half round, about the point (x, d) in the room.
function turned(kit, x, d) {
  const { sheet, panel, print, box, cylinder, produce, label } = kit, way = ([a, y, b]) => [x - a, y, d - b]
  const half = (id, a, y, b, w, h, nx = 0, nd = -1, color) => print(id, x - a, y, d - b, w, h, -nx, -nd, color)
  return {
    ...kit, print: Object.assign(half, print),
    box: (a, y, b, w, h, l, color, angle = 0, tilt = 0, roll = 0) => box(x - a, y, d - b, w, h, l, color, angle, -tilt, -roll),
    cylinder: (a, y, b, r, h, color, tilt = 0, roll = 0) => cylinder(x - a, y, d - b, r, h, color, -tilt, -roll),
    produce: (a, y, b, w, h, l, color, tilt = 0, roll = 0) => produce(x - a, y, d - b, w, h, l, color, -tilt, -roll),
    label: (map, a, y, b, w, h, nx, nd, uv, color) => label(map, x - a, y, d - b, w, h, -nx, -nd, uv, color),
    panel: (map, pts, uv, color) => panel(map, pts.map(way), uv, color),
    sheet: (map, rows, look) => sheet(map, rows.map(row => row.map(way)), look),
  }
}

// The same things turned a quarter round. The new wall runs along x through d0, and what stood out
// from the old one by a stands out from this one, towards the yard for s = 1 and away from it for -1.
function quarter(kit, x0, d0, s = 1) {
  const { sheet, print, box, cylinder, produce } = kit
  return {
    ...kit, print: Object.assign((id, a, y, b, w, h, nx = 0, nd = -1, color) => print(id, x0 + s * b, y, d0 - s * a, w, h, s * nd, -s * nx, color), print),
    box: (a, y, b, w, h, l, color, angle = 0, tilt = 0, roll = 0) => box(x0 + s * b, y, d0 - s * a, l, h, w, color, angle, -s * roll, s * tilt),
    cylinder: (a, y, b, r, h, color, tilt = 0, roll = 0) => cylinder(x0 + s * b, y, d0 - s * a, r, h, color, -s * roll, s * tilt),
    produce: (a, y, b, w, h, l, color, tilt = 0, roll = 0) => produce(x0 + s * b, y, d0 - s * a, l, h, w, color, -s * roll, s * tilt),
    sheet: (map, rows, look) => sheet(map, rows.map(row => row.map(([a, y, b]) => [x0 + s * b, y, d0 - s * a])), look),
  }
}

// ----- Rooms -----
// Where the lamps hang: globes of milk glass in front, enamel shades and one bare bulb behind.
const lamps = {
  front: [[2.9, 2.1], [7.6, 1.95], [29.2, 2.8]], corridor: [[7.6, 4.87], [12.6, 2.67], [18.4, 2.67], [24.2, 2.67]],
  rooms: [[3.6, 4.87], [12, 4.87], [3.2, 7.6], [7.6, 7.6], [12, 7.6], [18.2, 6], [21.6, 7.9], [25, 6]],
}
const coats = [[0.1, 0x6a4030], [1.55, 0x86aaa0], [1.575, 0x54756d], [height, 0xf0ecdf]]
const levels = [0, 0.1, 0.91, 1.55, 1.575, 2.1, 2.45, height]
const coat = hi => coats.find(([top]) => hi <= top + 1e-9)[1]

function shellOf(kit) {
  const { box, cylinder, panel, print } = kit, { left, right, front, back } = room
  // Boards run along the front rooms. Small tiles cover the floor behind them.
  const lay = (id, x0, d0, x1, d1, w, l) => {
    const { map, uv: [u, v, a, b] } = print.crop(id)
    for (let x = x0; x < x1 - 1e-6; x += w) for (let d = d0; d < d1 - 1e-6; d += l) {
      const p = min(w, x1 - x), q = min(l, d1 - d)
      panel(map, [[x, 0.002, d + q], [x + p, 0.002, d + q], [x + p, 0.002, d], [x, 0.002, d]], [u, v + b * (1 - q / l), a * p / w, b * q / l], 0xfff4e6)
    }
  }
  lay('boards', left, 0, 9.6, 3.475, 1.72, 1.8)
  lay('boards', 27.225, front, shell.right, 5.675, 1.72, 1.8)
  lay('tiles', left, 3.475, 27.225, back, 1.2, 1.2)
  lay('tiles', 9.6, 1.875, 27.225, 3.475, 1.2, 1.2)
  box((left + right) / 2, height + 0.03, (front + back) / 2, right - left, 0.06, back - front, 0xfdfaf0)
  // Oil paint half way up and whitewash above, on the outer walls and on the thin ones.
  const gaps = [{ ...opening, low: 0, high: opening.top }, windows[0]]
  const high = [...new Set([...levels, opening.top, windows[0].low, windows[0].high, mainOpening.pane])].sort((a, b) => a - b)
  for (const [i, lo] of high.slice(0, -1).entries()) {
    const hi = high[i + 1], y = (lo + hi) / 2, color = coat(hi)
    pierced(left, 9.6, 0, 1, gaps.filter(g => g.low < hi - 1e-9 && g.high > lo + 1e-9).map(g => ({ left: g.left, right: g.right, top: 1 })), (l, r) => box((l + r) / 2, y, front - 0.02, r - l, hi - lo, 0.04, color))
    box(left - 0.05, y, (front + back) / 2, 0.1, hi - lo, back - front + 0.1, color)
    box((left + 27.3) / 2, y, back + 0.05, 27.3 - left, hi - lo, 0.1, color)
    // The main hall, with the way out in its right wall.
    box((27.3 + right) / 2, y, front - 0.02, right - 27.3, hi - lo, 0.04, color)
    const way = hi <= mainOpening.pane + 1e-9 ? [mainOpening] : []
    pierced(front, 5.65, 0, 1, way.map(g => ({ left: g.left, right: g.right, top: 1 })), (a, b) => box(right + 0.05, y, (a + b) / 2, 0.1, hi - lo, b - a, color))
    for (const wall of inner) {
      const x = (wall.left + wall.right) / 2, d = (wall.front + wall.back) / 2, put = (a, b) => lengthways(wall) ? box((a + b) / 2, y, d, b - a, hi - lo, wall.back - wall.front, color) : box(x, y, (a + b) / 2, wall.right - wall.left, hi - lo, b - a, color)
      const [a, b] = lengthways(wall) ? [wall.left, wall.right] : [wall.front, wall.back]
      if (wall.gap && lo < wall.top - 1e-9) { put(a, wall.gap[0]); put(wall.gap[1], b) } else put(a, b)
    }
  }
  // Wooden frames round the ways through.
  for (const wall of inner) if (wall.gap) {
    const along = lengthways(wall), t = 0.21, c = along ? (wall.front + wall.back) / 2 : (wall.left + wall.right) / 2, [a, b] = wall.gap
    for (const v of [a - 0.02, b + 0.02]) along ? box(v, wall.top / 2, c, 0.06, wall.top, t, white) : box(c, wall.top / 2, v, t, wall.top, 0.06, white)
    along ? box((a + b) / 2, wall.top + 0.02, c, b - a + 0.1, 0.06, t, white) : box(c, wall.top + 0.02, (a + b) / 2, t, 0.06, b - a + 0.1, white)
  }
  box(mid, 0.006, 0.86, 0.9, 0.012, 0.6, 0x4e4a40)
  box(30.7, 0.006, 2.75, 0.7, 0.012, 1.3, 0x4e4a40)
  for (const [x, d] of lamps.front) { cylinder(x, height - 0.02, d, 0.06, 0.05, 0x4a4540); cylinder(x, height - 0.22, d, 0.009, 0.42, 0x6d655a); cylinder(x, height - 0.43, d, 0.05, 0.07, 0x4a4540) }
  for (const [x, d] of [...lamps.corridor, ...lamps.rooms]) { cylinder(x, height - 0.25, d, 0.006, 0.5, 0x3a352f); cylinder(x, height - 0.52, d, 0.022, 0.07, 0x2a2826) }
  for (const [x, d] of lamps.rooms) moulded(kit, [[height - 0.52, x, d, 0.035, 0.035], [height - 0.56, x, d, 0.09, 0.09], [height - 0.6, x, d, 0.17, 0.17], [height - 0.605, x, d, 0.172, 0.172]], 0x4f6b5d, 2, 24)
  // The window sill and the radiator below it.
  const { left: a, right: b, low } = windows[0]
  box((a + b) / 2, low - 0.02, front - 0.1, b - a + 0.1, 0.035, 0.36, white)
}

// Twisted wire on porcelain knobs, as in houses of that age, with round black switches.
function wiring(kit) {
  const { box, cylinder, produce } = kit
  const run = points => {
    const line = []
    points.slice(1).forEach((q, k) => {
      const p = points[k], n = max(1, Math.round(hypot(...q.map((v, i) => v - p[i])) / 0.62))
      for (let i = k ? 1 : 0; i <= n; i++) {
        const at = p.map((v, j) => v + (q[j] - v) * i / n)
        line.push(at)
        produce(...at, 0.014, 0.014, 0.014, porcelain)
        // It sags a little from one knob to the next.
        if (i < n) line.push(p.map((v, j) => v + (q[j] - v) * (i + 0.5) / n - (j === 1 && q[1] === p[1] ? 0.012 : 0)))
      }
    })
    for (const s of [0, 1]) tube(kit, line.flatMap((p, i) => i < line.length - 1 ? [0, 0.25, 0.5, 0.75].map(t => { const q = line[i + 1], a = (i + t) * PI * 2 + s * PI; return [p[0] + (q[0] - p[0]) * t + 0.004 * cos(a), p[1] + (q[1] - p[1]) * t + 0.004 * sin(a), p[2] + (q[2] - p[2]) * t + 0.004 * cos(a)] }) : [p]), 0.0032, s ? 0x5a4a38 : 0x6d5a44, 4)
  }
  const top = height - 0.02
  run([[8.44, 1.5, 3.38], [8.44, 3.05, 3.38], [7.6, 3.05, 3.38], [7.6, top, 3.36], [7.6, top, 1.95]])
  run([[5.74, 1.5, 2.72], [5.74, 3.05, 2.72], [5.74, 3.05, 2.05], [5.74, top, 2.05], [7.6, top, 1.95]])
  run([[5.51, 3.05, 2.1], [5.51, top, 2.1], [2.9, top, 2.1]])
  run([[8.28, 1.5, 5.62], [8.28, 3.05, 5.62], [8.28, 3.05, 4.87], [8.28, top, 4.87], [7.6, top, 4.87], [7.6, top, 7.6]])
  run([[3.2, top, 7.6], [12, top, 7.6]])
  run([[27.34, 1.5, 3.66], [27.34, 3.05, 3.66], [27.34, 3.05, 2.8], [27.34, top, 2.8], [29.2, top, 2.8]])
  run([[24.6, 1.5, 3.36], [24.6, top, 3.36], [24.6, top, 2.67]])
  run([[12.6, top, 2.67], [26.9, top, 2.67]])
  run([[18.2, top, 6], [25, top, 6]])
  const round = (x, y, d, nx, nd) => { cylinder(x + nx * 0.012, y, d + nd * 0.012, 0.038, 0.028, 0x1c1a19, nd ? PI / 2 : 0, nx ? PI / 2 : 0); box(x + nx * 0.034, y, d + nd * 0.034, nd ? 0.034 : 0.02, 0.012, nd ? 0.02 : 0.034, 0x0f0e0e) }
  for (const { spots } of keys) for (const [x, y, d, nx, nd] of spots) round(x - nx * 0.012, y, d - nd * 0.012, nx, nd)
  round(5.7, 1.42, 2.72, 1, 0)
}

// ----- Duty room -----
// Viewed from the desk, in the same order as the lamps on the exchange.
const dialLamps = lampBanks.map((n, bank) => Array.from({ length: n }, (_, i) =>
  (lampBanks.slice(0, bank).reduce((a, b) => a + b, 0) + bank + i - 7.5) * .025))

function dutyRoom(kit) {
  const { box, cylinder, print } = kit, f = room.front, w = 5.55, back = 3.4
  // The desk is drawn from the side of whoever sits at it, with its middle at the origin.
  const at = turned(kit, desk.x, desk.d)
  dutyDesk(at); dutyChair(turned(kit, ...chair)); dutyChair(shifted(kit, ...farChair))
  oldSofa(turned(kit, couch.left, (couch.front + couch.back) / 2))
  // The circuit diagram, papers of every switch and transformer, keys on numbered hooks.
  box(2.75, 1.96, back - 0.016, 1.86, 1.1, 0.03, 0x6d4a30)
  print('scheme', 2.75, 1.96, back - 0.034, 1.78, 1.03)
  const { left, right, front } = shelf, m = (left + right) / 2, deep = (front + back) / 2
  for (const x of [left + 0.015, right - 0.015]) box(x, 0.95, deep, 0.03, 1.9, back - front, timber)
  box(m, 0.95, back - 0.01, right - left, 1.9, 0.02, dark)
  for (let i = 0; i < 6; i++) box(m, 0.06 + i * 0.366, deep, right - left, 0.026, back - front, timber)
  for (let i = 0; i < 5; i++) { print('binders', m, 0.22 + i * 0.366, front + 0.05, right - left - 0.08, 0.28); box(m, 0.2 + i * 0.366, front + 0.19, right - left - 0.09, 0.24, 0.26, 0x2f2722) }
  box(w - 0.03, 1.66, 0.95, 0.06, 0.74, 0.64, timber)
  print('keys', w - 0.062, 1.66, 0.95, 0.58, 0.68, -1, 0)
  print('rules', w - 0.008, 1.64, 2.84, 0.3, 0.43, -1, 0)
  // The clock, the wire radio and a warning left on its hook.
  cylinder(4.78, 2.4, f + 0.03, 0.21, 0.06, 0x6d6f70, PI / 2)
  print('clock', 4.78, 2.4, f + 0.063, 0.4, 0.4, 0, 1)
  if (story()) {
    box(4.78, 2.16, f + .015, .018, .1, .016, 0x69665b)
    box(4.78, 2.12, f + .02, .446, .064, .04, 0x36534a)
    for (const x of [-.211, .211]) cylinder(4.78 + x, 2.12, f + .041, .005, .004, 0xc59e67, PI / 2)
    for (const x of dialLamps.flat()) cylinder(4.78 - x, 2.12, f + .041, .012, .005, 0x182d29, PI / 2)
  }
  box(0.82, 1.9, f + 0.05, 0.26, 0.26, 0.1, 0xcdbf9f)
  print('speaker', 0.82, 1.9, f + 0.103, 0.25, 0.25, 0, 1)
  tube(kit, [[0.82, 1.77, f + 0.02], [0.82, 1, f + 0.012], [0.8, 0.3, f + 0.012]], 0.004, 0x3a3530, 5)
  print('dontSwitch', 4.78, 1.95, f + 0.012, 0.3, 0.17, 0, 1)
  for (let x = windows[0].left + 0.2; x < windows[0].right - 0.15; x += 0.085) box(x, 0.47, f + 0.06, 0.066, 0.56, 0.08, 0xcfcabb)
  // Aloe in tins on the sill.
  for (const [u, k] of [[1.6, 1], [1.95, 0.7], [3.75, 0.9]]) {
    const low = windows[0].low, d = f - 0.12
    cylinder(u, low + 0.055, d, 0.065, 0.11, k > 0.8 ? 0x9a5f3f : 0xb9b39c); cylinder(u, low + 0.106, d, 0.058, 0.012, 0x3a2a1f)
    for (let i = 0; i < 13; i++) blade(kit, [u, low + 0.1, d], i * 2.4, k * (0.17 + 0.02 * (i % 4)), 0.017, { rise: 1.2 - 0.05 * i, droop: 0.35, color: 0x5f8f5a, rows: 5 })
  }
  teaThings(kit)
}

function dutyDesk(kit) {
  const { box, cylinder, panel, print, produce } = kit, { width, depth, top } = desk, wood = 0x9a6238, edge = 0x7a4a2a
  box(0, top - 0.02, 0, width, 0.04, depth, wood)
  box(0, top + 0.003, 0, width - 0.3, 0.004, depth - 0.2, 0x54705c)
  for (const s of [-1, 1]) {
    const u = s * (width / 2 - 0.24)
    box(u, 0.38, 0, 0.42, 0.68, depth - 0.08, edge)
    for (let k = 0; k < 3; k++) { box(u, 0.6 - k * 0.22, 0.032 - depth / 2, 0.38, 0.2, 0.02, wood); box(u, 0.6 - k * 0.22, 0.014 - depth / 2, 0.1, 0.018, 0.016, 0x3d3a34) }
  }
  box(0, 0.44, depth / 2 - 0.06, width - 0.9, 0.52, 0.02, edge)
  // The operations journal lies open, with a pen across it.
  const flat = (id, x, y, d, w, l) => { const { map, uv } = print.crop(id); panel(map, [[x - w / 2, y, d - l / 2], [x + w / 2, y, d - l / 2], [x + w / 2, y, d + l / 2], [x - w / 2, y, d + l / 2]], uv) }
  box(0.04, top + 0.012, -0.1, 0.45, 0.016, 0.31, 0x4c3a34)
  flat('journal', 0.04, top + 0.022, -0.1, 0.43, 0.296)
  tube(kit, [[0.09, top + 0.03, -0.12], [0.21, top + 0.03, -0.04]], 0.004, 0x2f4f8f, 6)
  box(0.54, top + 0.02, 0.18, 0.22, 0.04, 0.3, 0x4c3a34)
  flat('cover', 0.54, top + 0.042, 0.18, 0.218, 0.298)
  // A lamp with a green shade, tea in a glass with a metal holder, and a rubber stamp.
  const lx = 0.84, ld = 0.18
  cylinder(lx, top + 0.012, ld, 0.085, 0.024, 0x2b2a28)
  tube(kit, [[lx, top + 0.02, ld], [lx, top + 0.24, ld + 0.02], [lx - 0.03, top + 0.34, ld], [lx - 0.1, top + 0.37, ld - 0.05]], 0.008, 0xb49a5b)
  moulded(kit, [[top + 0.4, lx - 0.12, ld - 0.06, 0.02, 0.02], [top + 0.39, lx - 0.12, ld - 0.06, 0.055, 0.045], [top + 0.355, lx - 0.12, ld - 0.06, 0.12, 0.075], [top + 0.31, lx - 0.12, ld - 0.06, 0.145, 0.088]], 0x2f7d59, 3)
  const tea = -0.2, td = 0.24
  cylinder(tea, top + 0.055, td, 0.034, 0.1, 0x9b4a1d); cylinder(tea, top + 0.035, td, 0.037, 0.06, 0xb9b4a2); cylinder(tea, top + 0.108, td, 0.034, 0.006, 0x7d3a16)
  tube(kit, [[tea + 0.036, top + 0.06, td], [tea + 0.07, top + 0.056, td], [tea + 0.068, top + 0.026, td], [tea + 0.036, top + 0.016, td]], 0.004, 0xb9b4a2, 6)
  cylinder(0.32, top + 0.03, 0.26, 0.016, 0.06, 0x26221e); produce(0.32, top + 0.07, 0.26, 0.018, 0.018, 0.018, 0x5a2f22)
  // The direct line has no dial: a pale set beside the black one.
  const { u: px, v: pd } = directPhone, ivory = 0xd9cfb4
  moulded(kit, [[top + 0.075, px, pd + 0.02, 0.05, 0.03], [top + 0.07, px, pd + 0.015, 0.078, 0.055], [top + 0.045, px, pd, 0.094, 0.082], [top, px, pd - 0.005, 0.1, 0.095]], ivory)
  if (!story()) tube(kit, handset(px, top + 0.1, pd + 0.015, 0), t => 0.012 + 0.014 * abs(2 * t - 1) ** 3, ivory, 10)
}
// The bow of a receiver from one ear to the other, lying across the set.
const handset = (x, y, d, turn, long = 0.1) => Array.from({ length: 13 }, (_, i) => {
  const t = i / 6 - 1, u = t * long, drop = abs(t) > 0.8 ? (abs(t) - 0.8) * 0.16 : 0
  return [x + u * cos(turn), y + 0.022 * (1 - t * t) - drop, d + u * sin(turn)]
})

function dutyChair(kit) {
  const { box } = kit, wood = 0x7b4b2c
  for (const u of [-0.19, 0.19]) for (const v of [-0.18, 0.18]) box(u, v < 0 ? 0.46 : 0.22, v, 0.038, v < 0 ? 0.92 : 0.44, 0.038, wood)
  box(0, 0.445, 0, 0.43, 0.04, 0.42, wood)
  box(0, 0.472, 0.01, 0.39, 0.03, 0.36, 0x5c3a34)
  for (const y of [0.66, 0.84]) box(0, y, -0.185, 0.36, y > 0.8 ? 0.12 : 0.05, 0.022, wood)
  for (const v of [-0.18, 0.18]) box(0, 0.2, v, 0.36, 0.024, 0.02, wood)
}

// Brown oilcloth, with its back to a wall at x = 0.
function oldSofa({ box, cylinder, produce }) {
  const hide = 0x5d3a2a, rear = 0x4e3023
  box(-0.42, 0.2, 0, 0.8, 0.22, 1.9, rear)
  for (const s of [-1, 0, 1]) {
    const v = s * 0.6
    produce(-0.46, 0.38, v, 0.34, 0.085, 0.31, hide)
    box(-0.46, 0.36, v, 0.62, 0.13, 0.56, hide)
    box(-0.13, 0.66, v, 0.17, 0.52, 0.585, hide, 0, 0, 0.1)
  }
  for (const s of [-1, 1]) { box(-0.42, 0.44, s * 0.92, 0.78, 0.36, 0.12, rear); cylinder(-0.42, 0.62, s * 0.92, 0.08, 0.78, hide, 0, PI / 2) }
  for (const u of [0.1, 0.74]) for (const s of [-0.85, 0.85]) box(-u, 0.045, s, 0.05, 0.09, 0.05, dark)
}

function teaThings(kit) {
  const { box, cylinder, produce } = kit
  const tx = (teaTable.left + teaTable.right) / 2, td = (teaTable.front + teaTable.back) / 2, y = 0.74, long = teaTable.right - teaTable.left
  box(tx, y, td, long, 0.035, teaTable.back - teaTable.front, 0xc9bda0)
  for (const u of [-1, 1]) for (const v of [-0.19, 0.19]) box(tx + u * (long / 2 - 0.06), y / 2, td + v, 0.045, y, 0.045, timber)
  const kx = tx - 0.24
  moulded(kit, [[y + 0.2, kx, td, 0.045, 0.045], [y + 0.19, kx, td, 0.075, 0.075], [y + 0.12, kx, td, 0.105, 0.105], [y + 0.03, kx, td, 0.1, 0.1], [y + 0.018, kx, td, 0.085, 0.085]], 0xc7cbc9, 2, 20)
  produce(kx, y + 0.215, td, 0.014, 0.014, 0.014, black)
  tube(kit, [[kx - 0.09, y + 0.09, td], [kx - 0.15, y + 0.13, td], [kx - 0.18, y + 0.19, td]], t => 0.022 - 0.011 * t, 0xc7cbc9, 10)
  tube(kit, [[kx - 0.06, y + 0.19, td], [kx - 0.04, y + 0.27, td], [kx + 0.04, y + 0.27, td], [kx + 0.06, y + 0.19, td]], 0.008, black, 8)
  for (const [u, v] of [[0.1, -0.06], [0.24, 0.08]]) { cylinder(tx + u, y + 0.06, td + v, 0.032, 0.085, 0xdfe6e3); cylinder(tx + u, y + 0.045, td + v, 0.03, 0.05, 0xa8551f) }
  box(tx + 0.4, y + 0.05, td, 0.13, 0.07, 0.09, 0xd9d3c2)
}

// ----- The two halls -----
// Everything that keeps an electrician safe hangs on the right of the main hall. Here the wall is
// at u = 0 and v runs along it, back towards the door.
function gear(kit) {
  const { box, cylinder, produce, sheet, print } = kit, long = bench.right - bench.left, m = long / 2
  const peg = (y, v) => { cylinder(0.06, y + 0.01, v, 0.011, 0.1, 0xb7b2a6, 0, PI / 2 - 0.25); produce(0.11, y + 0.022, v, 0.017, 0.017, 0.017, 0xb7b2a6) }
  box(0.014, 1.94, m, 0.028, 0.12, long + 0.16, timber)
  for (const { spot: [x] } of helmets) peg(1.95, x - bench.left)
  // A second row lower down: gloves of thick rubber, a belt with its chain and irons for climbing poles.
  box(0.014, 1.47, m, 0.028, 0.09, long + 0.16, timber)
  const glove = (v, s, color) => {
    moulded(kit, [[1.45, 0.05, v, 0.02, 0.066], [1.21, 0.05, v, 0.024, 0.056], [1.09, 0.05, v, 0.026, 0.05], [0.99, 0.05, v, 0.024, 0.056], [0.91, 0.05, v, 0.018, 0.05], [0.83, 0.05, v, 0.008, 0.036]], color, 2.4, 16)
    box(0.055, 1.02, v + s * 0.066, 0.024, 0.09, 0.024, color, 0, s * 0.4)
  }
  for (const [v, color] of [[0.22, 0xc06a35], [1.36, 0xb7612f], [2.2, 0x8d7a58]]) for (const s of [-1, 1]) { peg(1.45, v + s * 0.08); glove(v + s * 0.08, s, color) }
  peg(1.46, 0.72)
  sheet(print.plain.map, [0, 1].map(k => ring(24, a => [0.05 + 0.03 * sin(a) ** 2 + k * 0.004, 1.17 + 0.27 * cos(a) - k * 0.055 * sign(cos(a) || 1), 0.72 + 0.2 * sin(a)])), { uv: print.plain.uv, color: 0x6a3f24, closed: true })
  tube(kit, ring(24, a => [0.075, 1.15 + 0.29 * cos(a), 0.72 + 0.215 * sin(a)]).slice(0, 25), 0.021, 0x6a3f24, 6, 0.4)
  tube(kit, Array.from({ length: 30 }, (_, i) => [0.1 + 0.006 * (i % 2), 0.98 - 0.32 * sin(i / 29 * PI), 0.6 + 0.24 * i / 29]), 0.006, steel, 5)
  for (const s of [-1, 1]) {
    const v = 1.79 + s * 0.09
    peg(1.46, v)
    tube(kit, [[0.09, 1.44, v], [0.09, 0.98, v], ...Array.from({ length: 11 }, (_, i) => { const a = i / 10 * 1.35 * PI; return [0.09, 0.84 + 0.14 * cos(a), v + s * 0.14 * sin(a)] })], 0.011, 0x5c5f5c, 7)
    box(0.09, 0.95, v, 0.09, 0.018, 0.1, 0x6e716d); box(0.09, 1.0, v, 0.06, 0.05, 0.075, 0x5a3a24)
  }
  // Rubber boots stand under the bench.
  box(0.21, 0.43, m, 0.36, 0.036, long, 0x8d5a38)
  for (const v of [0.14, m, long - 0.14]) box(0.21, 0.21, v, 0.3, 0.42, 0.035, timber)
  const boot = (v, color, tall = 0.27) => {
    for (const s of [0, 0.12]) {
      moulded(kit, [[tall, 0.13, v + s, 0.05, 0.047], [tall * 0.5, 0.13, v + s, 0.044, 0.043], [0.09, 0.14, v + s, 0.052, 0.045], [0.055, 0.19, v + s, 0.115, 0.047], [0.018, 0.195, v + s, 0.128, 0.05], [0.002, 0.195, v + s, 0.128, 0.05]], color, 2.6, 16)
      cylinder(0.13, tall - 0.006, v + s, 0.042, 0.004, 0x15120f)
    }
  }
  boot(0.32, 0x3a3432); boot(0.68, 0x6b4a30, 0.2); boot(1.46, 0x3a3432, 0.33); boot(1.86, 0x57514a, 0.2)
}

// A red shield with a bucket, an axe and an extinguisher, on a wall at u = 0.
function fireShield(kit) {
  const { box, cylinder, produce } = kit
  box(0.012, 1.32, 0, 0.024, 0.9, 0.85, 0xa9352b)
  moulded(kit, [[1.42, 0.17, -0.18, 0.13, 0.13], [1.1, 0.17, -0.18, 0.012, 0.012]], 0xc23328, 2, 18)
  tube(kit, [[0.04, 1.72, 0.2], [0.04, 0.95, 0.2]], 0.016, 0xb98a58, 8); box(0.045, 0.93, 0.2, 0.03, 0.26, 0.18, 0x4b4f50)
  cylinder(0.13, 0.33, 0, 0.075, 0.5, 0xc23328); produce(0.13, 0.58, 0, 0.075, 0.05, 0.075, 0xc23328); cylinder(0.13, 0.64, 0, 0.02, 0.06, black)
}
function mainHall(kit) {
  const { box, cylinder, print } = kit, p = bench.back, arch = 27.3
  gear(quarter(kit, bench.left, p))
  // Insulated poles with hooks, and earthing wire in a coil.
  const { left, right } = poles
  for (const y of [0.42, 1.2]) box((left + right) / 2, y, p - 0.13, right - left, 0.04, 0.07, timber)
  for (const [i, tall] of [2.75, 2.75, 2.4, 2.4].entries()) {
    const u = left + 0.14 + i * 0.27, d = p - 0.13
    cylinder(u, tall * 0.62, d, 0.017, tall * 0.76, [0xb5532f, 0xb5532f, 0x8a5a34, 0xc9a14a][i])
    cylinder(u, tall * 0.13, d, 0.02, tall * 0.24, black)
    cylinder(u, tall * 0.25, d, 0.034, 0.014, black)
    tube(kit, [[u, tall, d], [u, tall + 0.09, d], [u + 0.045, tall + 0.12, d], [u + 0.07, tall + 0.07, d]], 0.007, steel, 6)
  }
  tube(kit, Array.from({ length: 40 }, (_, i) => { const a = i * 0.48; return [left + 0.88 + (0.13 + 0.01 * sin(i)) * cos(a), 1.62 + 0.17 * sin(a), p - 0.03 - 0.004 * (i % 7)] }), 0.009, 0xb87a45, 6)
  fireShield(quarter(kit, 30.3, room.front, -1))
  print('rules', 29.2, 1.66, room.front + 0.008, 0.3, 0.43, 0, 1)
  // The way into the dark is marked over the arch.
  print('stop', arch + 0.01, 2.72, 2.7, 0.5, 0.282, 1, 0)
}
function oldHall(kit) {
  const { box, print, sheet } = kit, p = 3.4
  // A wadded jacket and the first aid sheet on the piece of wall beside the corridor.
  const coat = print.crop('quilt'), c = 9.05
  box(c, 1.8, p - 0.03, 0.03, 0.03, 0.05, timber)
  sheet(coat.map, [[1.78, 0.05, 0.03], [1.68, 0.17, 0.07], [1.58, 0.24, 0.1], [1.2, 0.245, 0.11], [0.9, 0.265, 0.12]].map(([y, a, b]) => Array.from({ length: 13 }, (_, i) => { const t = i / 12 * PI; return [c - a * cos(t), y, p - 0.02 - b * sin(t) * (1 + 0.1 * sin(i * 2.4))] })), { uv: coat.uv, color: 0xd8dcda })
  for (const s of [-1, 1]) tube(kit, [[c + s * 0.18, 1.66, p - 0.07], [c + s * 0.27, 1.4, p - 0.09], [c + s * 0.27, 1.08, p - 0.1]], 0.055, 0x3f474a, 10)
  fireShield(shifted(kit, 5.7, 0.95))
  print('aid', 5.708, 1.78, 2.98, 0.4, 0.574, 1, 0)
  print('stop', mid, 2.72, p - 0.01, 0.5, 0.282)
}

// ----- Switch rooms -----
// A lens on a panel. A lit one shines by itself in the dark and has a soft halo.
function bulb(kit, x, y, d, color, on, nd = -1, r = 0.017) {
  kit.cylinder(x, y, d + nd * 0.01, r * 1.4, 0.02, 0x2b2d2c, PI / 2)
  if (!on) return kit.produce(x, y, d + nd * 0.024, r, r, r * 0.7, new T.Color(color).multiplyScalar(0.3))
  const tint = new T.Color(color)
  kit.glow.produce(x, y, d + nd * 0.024, r, r, r * 0.7, tint.clone().multiplyScalar(1.5))
  const { uv } = kit.print.crop('halo'), s = r * 6.5, e = d + nd * 0.034
  kit.glow.panel(kit.halo, [[x + nd * s, y - s, e], [x - nd * s, y - s, e], [x - nd * s, y + s, e], [x + nd * s, y + s, e]], uv, tint)
}
const blinkers = (kit, x, y, d) => { for (let k = 0; k < 6; k++) { kit.box(x - 0.3 + k * 0.12, y, d - 0.012, 0.07, 0.1, 0.02, 0x2a2c2b); kit.box(x - 0.3 + k * 0.12, y, d - 0.026, 0.02, 0.07, 0.012, 0xc9c5b6) } }
const redLamp = 0xff4630, greenLamp = 0x4fe07a, amber = 0xffc45a, whiteLamp = 0xffeccc

// A long wall of control panels from one side of a room to the other. One stands right across the
// end of the short corridor and one in the room of the key desk.
function controlPanels(kit, { left, right, front, back, count }, walls, first = 0) {
  const { box, cylinder, print, panel } = kit, pitch = (right - left) / count, face = front - 0.004
  for (const [a, b] of [[walls[0], left], [right, walls[1]]]) box((a + b) / 2, 1.15, front + 0.05, b - a, 2.3, 0.04, greenDark)
  const { map, uv } = print.crop('steel')
  for (let x = left; x < right - 0.3; x += 0.522) panel(map, [[x, 0.008, front - 0.06], [x + 0.516, 0.008, front - 0.06], [x + 0.516, 0.008, front - 0.6], [x, 0.008, front - 0.6]], uv)
  const sky = 0x4fb0cf, wine = 0x9a3a46
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * pitch
    box(x, 0.06, (front + back) / 2, pitch, 0.12, back - front - 0.04, black)
    box(x, 1.22, (front + back) / 2, pitch - 0.012, 2.2, back - front, green)
    box(x, 1.22, front - 0.002, pitch - 0.05, 2.14, 0.012, 0xa8bdae)
    print('plate' + (i + first) % feeders.length, x, 2.2, face - 0.012, 0.5, 0.11)
    if (i % 4 === 3) {
      for (let k = 0; k < 12; k++) { const u = x - 0.24 + k % 3 * 0.24, y = 1.88 - (k / 3 | 0) * 0.36; print('relay', u, y, face - 0.05, 0.17, 0.232); box(u, y, face - 0.022, 0.176, 0.24, 0.05, black) }
      blinkers(kit, x, 0.52, face); bulb(kit, x + 0.34, 2.03, face, amber, i !== 7)
      continue
    }
    if (i === 8) {
      // A board of small windows that light up with a message.
      for (let k = 0; k < 24; k++) {
        const u = x - 0.27 + k % 4 * 0.18, y = 1.98 - (k / 4 | 0) * 0.11, on = k === 9 || k === 2 || k === 19
        box(u, y, face - 0.01, 0.165, 0.095, 0.02, black)
        ;(on ? kit.glow : kit).box(u, y, face - 0.022, 0.15, 0.08, 0.008, on ? 0xffdf94 : 0xb9b7a6)
      }
      box(x, 1.2, face - 0.02, 0.3, 0.3, 0.03, 0x2a2c2b); cylinder(x, 1.2, face - 0.05, 0.11, 0.05, 0xc9a94d, PI / 2)
      for (const [u, c] of [[-0.2, redLamp], [0, greenLamp], [0.2, whiteLamp]]) bulb(kit, x + u, 0.86, face, c, true, -1, 0.024)
      continue
    }
    const three = i % 2 === 0
    for (const u of three ? [-0.24, 0, 0.24] : [-0.2, 0.2]) { print('gauge' + (i * 2 + (u > 0 ? 1 : u < 0 ? 0 : 2)) % 6, x + u, 1.92, face - 0.032, three ? 0.21 : 0.27, three ? 0.21 : 0.27); box(x + u, 1.92, face - 0.012, three ? 0.22 : 0.28, three ? 0.22 : 0.28, 0.034, black) }
    // The painted line of the circuit with its key and its two lamps.
    const c = i % 5 === 2 ? wine : sky, on = i % 6 !== 4
    box(x, 1.36, face - 0.008, 0.022, 0.62, 0.008, c)
    box(x, 1.05, face - 0.008, pitch - 0.05, 0.03, 0.008, c)
    box(x, 1.52, face - 0.01, 0.075, 0.075, 0.012, c)
    bulb(kit, x - 0.14, 1.33, face, greenLamp, !on); bulb(kit, x + 0.14, 1.33, face, redLamp, on)
    cylinder(x, 1.24, face - 0.02, 0.044, 0.035, black, PI / 2)
    box(x, 1.24, face - 0.055, on ? 0.02 : 0.1, on ? 0.1 : 0.02, 0.035, 0x2e3130)
    // Polished toggle switches in a row.
    for (let k = 0; k < 5; k++) { const u = x - 0.26 + k * 0.13; cylinder(u, 0.79, face - 0.012, 0.024, 0.024, 0xb9b3a4, PI / 2); cylinder(u, 0.8 + (k % 3 ? 0.014 : -0.014), face - 0.045, 0.0085, 0.05, 0xf0ece0, PI / 2 + (k % 3 ? 0.5 : -0.5)); kit.glow.produce(u, 0.8 + (k % 3 ? 0.03 : -0.022), face - 0.067, 0.009, 0.009, 0.009, 0xa39d8c); bulb(kit, u, 0.89, face, (i * 5 + k * 3) % 7 < 2 ? amber : k % 3 ? redLamp : greenLamp, (i * 3 + k * 5) % 8 > 1, -1, 0.0095) }
    blinkers(kit, x, 0.44, face)
  }
  print('dontSwitch', left + 4.5 * pitch, 1.52, face - 0.045, 0.24, 0.135)
  box((left + right) / 2, 2.35, front + 0.1, right - left, 0.06, 0.3, greenDark)
}

// Relays in open racks on three sides of a small room.
function relayRoom(kit) {
  const rack = (at, long) => {
    const { box, print } = at, n = Math.floor(long / 0.21)
    for (const u of [0, long / 2, long]) box(u - long / 2, 1.1, 0.12, 0.04, 2.2, 0.04, 0x59665f)
    for (let r = 0; r < 5; r++) {
      const y = 0.55 + r * 0.38
      box(0, y - 0.15, 0.1, long, 0.03, 0.2, 0x59665f)
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * long / n - long / 2, seen = (k * 7 + r * 3) % 11
        if (!seen) continue
        print('relay', u, y, -0.002, 0.165, 0.225); box(u, y, 0.06, 0.17, 0.232, 0.12, black)
        if (seen === 4 || seen === 9) bulb(at, u + 0.05, y - 0.075, -0.004, seen === 4 ? amber : k % 2 ? greenLamp : redLamp, true, -1, 0.009)
      }
    }
    box(0, 2.3, 0.12, long, 0.1, 0.3, greenDark)
  }
  // A rack looks towards smaller d. `turned` halves know nothing of the glow, so they get their own.
  const [near, far] = racks
  rack(shifted(kit, (far.left + far.right) / 2, far.front), far.right - far.left)
  rack(shifted(kit, (near.left + near.right) / 2, near.back, true), near.right - near.left)
  const { box, print } = kit, side = racks[2], m = (side.front + side.back) / 2, long = side.back - side.front
  box((side.left + side.right) / 2, 1.1, m, side.right - side.left, 2.2, long, green)
  for (let k = 0; k < 3; k++) { box(side.right + 0.006, 1.14, side.front + (k + 0.5) * long / 3, 0.014, 1.9, long / 3 - 0.05, 0xa8bdae); print('bolt', side.right + 0.016, 1.7, side.front + (k + 0.5) * long / 3, 0.2, 0.187, 1, 0) }
}
// The kit and its glow moved to (x, d), or turned half round there.
function shifted(kit, x, d, back) {
  if (back) return { ...turned(kit, x, d), glow: turned({ ...kit.glow, print: kit.print, label: kit.label, sheet: kit.sheet }, x, d) }
  const way = ([a, y, b]) => [x + a, y, d + b], move = of => ({
    ...of,
    box: (a, y, b, ...rest) => of.box(x + a, y, d + b, ...rest), cylinder: (a, y, b, ...rest) => of.cylinder(x + a, y, d + b, ...rest), produce: (a, y, b, ...rest) => of.produce(x + a, y, d + b, ...rest),
    panel: (map, pts, ...rest) => of.panel(map, pts.map(way), ...rest), sheet: (map, rows, ...rest) => of.sheet(map, rows.map(row => row.map(way)), ...rest),
  })
  return { ...move(kit), glow: move(kit.glow), print: Object.assign((id, a, y, b, ...rest) => kit.print(id, x + a, y, d + b, ...rest), kit.print) }
}

// The desk of the second room: five rows of keys on a slope, the painted lines of the circuit
// between them, a lamp beside every key and small dials along the back.
function consoleDesk(kit) {
  const { box, cylinder, print, produce, glow } = kit, { left, right, front, back } = keyDesk, n = 5, w = (right - left) / n, m = (left + right) / 2
  const low = 0.78, rise = 0.2, reach = 0.6, tilt = Math.atan2(rise, reach), { map, uv } = print.plain
  // A place on the slope: t from its near edge to its far one, h above it.
  const on = (t, h = 0) => [low + t * rise + h * cos(tilt), front + 0.02 + t * reach - h * sin(tilt)]
  box(m, 0.05, (front + back) / 2 + 0.06, right - left - 0.1, 0.1, back - front - 0.2, black)
  box(m, 0.42, (front + back) / 2 + 0.05, right - left, 0.66, back - front - 0.12, green)
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) box(left + (i + 0.5) * w + s * w / 4, 0.42, front + 0.106, w / 2 - 0.03, 0.56, 0.012, 0xa8bdae)
  kit.sheet(map, [[1, 0], [0, 0], [0, -0.05]].map(([t, h]) => { const [y, d] = on(t, h); return [[left, y, d], [right, y, d]] }), { uv, color: 0xb9ccbd })
  for (const x of [left, right]) box(x, 0.86, (front + back) / 2 + 0.02, 0.03, 0.3, back - front - 0.04, greenDark)
  box(m, 1.1, back - 0.13, right - left, 0.36, 0.26, green)
  const lampOn = (x, t, color, lit) => {
    const [y, d] = on(t, 0.006), [Y, D] = on(t, 0.018), tint = new T.Color(color)
    cylinder(x, y, d, 0.017, 0.012, 0x2b2d2c, tilt)
    ;(lit ? glow : kit).produce(x, Y, D, 0.012, 0.012, 0.012, tint.multiplyScalar(lit ? 1.5 : 0.3))
  }
  for (let i = 0; i < n; i++) {
    const x = left + (i + 0.5) * w, line = i % 2 ? 0x9a3a46 : 0x4fb0cf
    const along = (t, u, wide, long) => { const [y, d] = on(t, 0.003); box(x + u, y, d, wide, 0.005, long, line, 0, tilt) }
    along(0.88, 0, w - 0.06, 0.022)
    for (let k = 0; k < 4; k++) {
      const u = (k - 1.5) * w / 4, up = (i * 4 + k) % 5 !== 3
      along(0.52, u, 0.016, 0.42)
      // The key itself: a black collar and a grip that points along the line or across it.
      const [y, d] = on(0.55, 0.012), [Y, D] = on(0.55, 0.04)
      cylinder(x + u, y, d, 0.03, 0.024, black, tilt)
      box(x + u, Y, D, up ? 0.016 : 0.07, 0.036, up ? 0.07 : 0.016, 0x34302c, 0, tilt)
      lampOn(x + u - 0.045, 0.3, greenLamp, !up); lampOn(x + u + 0.045, 0.3, redLamp, up)
      const [q, r] = on(0.1, 0.005); box(x + u, q, r, 0.13, 0.006, 0.035, 0xe6e2d2, 0, tilt)
      print('gauge' + (i + k * 2) % 6, x + u, 1.12, back - 0.266, 0.16, 0.16)
      box(x + u, 1.12, back - 0.262, 0.172, 0.172, 0.006, black)
    }
  }
  // The journal of the shift and a direct line.
  box(left + 0.32, 1.295, back - 0.13, 0.3, 0.03, 0.2, 0x4c3a34)
  moulded(kit, [[1.36, right - 0.4, back - 0.11, 0.05, 0.03], [1.35, right - 0.4, back - 0.115, 0.078, 0.055], [1.325, right - 0.4, back - 0.13, 0.094, 0.082], [1.28, right - 0.4, back - 0.135, 0.1, 0.095]], 0xd9cfb4)
  tube(kit, handset(right - 0.4, 1.38, back - 0.115, 0), t => 0.012 + 0.014 * abs(2 * t - 1) ** 3, 0xd9cfb4, 10)
}

// The oldest switches in the house: copper blades on slabs of grey marble.
function knives(kit, { left, right, front, back }, count) {
  const { box, cylinder, print, produce } = kit, pitch = (right - left) / count, face = front - 0.002
  for (let i = 0; i <= count; i++) box(left + i * pitch, 1.2, front + 0.03, 0.05, 2.4, 0.05, 0x4b5350)
  box((left + right) / 2, 2.4, front + 0.1, right - left + 0.05, 0.06, 0.24, 0x4b5350)
  box((left + right) / 2, 0.36, (front + back) / 2, right - left, 0.72, back - front, 0x59665f)
  for (let i = 0; i < count; i++) {
    const x = left + (i + 0.5) * pitch
    box(x, 1.5, front + 0.02, pitch - 0.05, 1.5, 0.036, 0xb9b8b2)
    print('marble', x, 1.5, face, pitch - 0.06, 1.48)
    // A round meter in a brass rim over each pair of switches.
    cylinder(x, 2.06, face - 0.02, 0.098, 0.04, 0xb9924e, PI / 2)
    print('meter', x, 2.06, face - 0.042, 0.176, 0.176)
    for (const [y, up] of [[1.62, i % 3 !== 1], [1.12, i % 4 !== 2]]) {
      for (const u of [-0.12, 0, 0.12]) {
        for (const v of [-0.1, 0.1]) { box(x + u, y + v, face - 0.012, 0.05, 0.05, 0.024, copper); for (const s of [-1, 1]) box(x + u + s * 0.013, y + v, face - 0.044, 0.006, 0.05, 0.044, 0xd99a62) }
        // Closed, a blade bridges both jaws. Open, it leans out into the room.
        const lean = up ? 0 : 0.95, reach = 0.24
        const cy = y - 0.1 + reach / 2 * cos(lean), cd = face - 0.05 - reach / 2 * sin(lean)
        box(x + u, cy, cd, 0.01, reach, 0.034, 0xd9955a, 0, lean)
        kit.glow.box(x + u + 0.0056, cy, cd - 0.004, 0.0016, reach * 0.8, 0.012, 0x7d5636, 0, lean)
      }
      const lean = up ? 0 : 0.95, hy = y - 0.1 + 0.26 * cos(lean), hd = face - 0.05 - 0.26 * sin(lean)
      box(x, hy, hd, 0.3, 0.022, 0.026, 0x2a2320); cylinder(x, hy + 0.05 * sin(lean), hd - 0.05 * cos(lean), 0.015, 0.1, 0x2a2320, PI / 2 - lean)
    }
    for (const u of [-0.12, 0, 0.12]) { cylinder(x + u, 0.86, face - 0.035, 0.02, 0.1, porcelain); for (const v of [-0.055, 0.055]) cylinder(x + u, 0.86 + v, face - 0.035, 0.022, 0.014, 0xc79a50) }
    for (const [u, c] of [[-0.3, amber], [0.3, redLamp]]) bulb(kit, x + u, 2.06, face, c, (i + (u > 0 ? 1 : 0)) % 3 > 0, -1, 0.014)
  }
}
function knifeRoom(kit) {
  const { box, print, produce } = kit
  knives(kit, boards, 7)
  // Cabinets opposite, each with the lamps of the three phases, and the locked battery room.
  const c = cabinets, n = 8, w = (c.right - c.left) / n, f = c.back + 0.002
  for (let i = 0; i < n; i++) {
    const x = c.left + (i + 0.5) * w
    box(x, 1.05, (c.front + c.back) / 2, w - 0.01, 2.1, c.back - c.front, green)
    box(x, 1.0, f, w - 0.07, 1.8, 0.012, 0xa8bdae)
    for (let k = 0; k < 6; k++) box(x, 0.3 + k * 0.04, f + 0.008, w * 0.5, 0.014, 0.01, 0x55625b)
    box(x + w * 0.36, 1.05, f + 0.02, 0.02, 0.16, 0.024, iron)
    ;[amber, greenLamp, redLamp].forEach((color, k) => bulb(kit, x - 0.12 + k * 0.12, 1.99, f, color, i !== 3 || k < 2, 1, 0.02))
    print('bolt', x, 1.55, f + 0.01, 0.17, 0.159, 0, 1)
  }
  const x = 14.2, d = 1.97
  box(x, 1.03, d, 0.96, 2.06, 0.05, leafColor); box(x, 1.03, d + 0.03, 0.7, 1.7, 0.02, 0x7f4c33)
  for (const s of [-1, 1]) box(x + s * 0.52, 1.05, d, 0.08, 2.1, 0.07, white)
  box(x, 2.12, d, 1.12, 0.08, 0.07, white); box(x - 0.38, 1.04, d + 0.06, 0.12, 0.022, 0.03, 0xb0a88e)
  print('battery', x, 1.62, d + 0.046, 0.5, 0.2, 0, 1)
  produce(x - 0.38, 1.04, d + 0.04, 0.02, 0.02, 0.02, 0xb0a88e)
}
// The room beside the main hall: keys and lamps in front, copper and marble behind.
function keyRoom(kit) {
  controlPanels(kit, farPanels, [15.95, 27.15], 5)
  consoleDesk(kit)
  knives(shifted(kit, farBoards.left + farBoards.right, farBoards.front + farBoards.back, true), farBoards, 6)
}

// Paint flaking off, damp in the corners, cracks and floors worn pale where people walk.
function age(kit) {
  const stain = new T.MeshBasicMaterial({ map: kit.print.plain.map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }), { panel, print } = kit
  const wall = (id, x, y, d, w, h, nx, nd) => kit.label(stain, x, y, d, w, h, nx, nd, print.crop(id).uv)
  const e = 0.006, f = room.front + e
  // [at x or d of the wall's face, the way it looks, places along it]
  for (const [face, nx, places] of [[room.left + e, 1, [7.1, 8.4]], [5.55 - e, -1, [0.95, 2.95]], [5.7 + e, 1, [1.0, 3.0]], [9.5 - e, -1, [1.1, 1.6]], [6.9 + e, 1, [3.95, 5.8]], [8.3 - e, -1, [4, 5.8]], [15.8 - e, -1, [7.9, 7.5]], [27.3 + e, 1, [1.1, 4.2]], [room.right - e, -1, [1, 4.6]], [27.15 - e, -1, [5, 7.6]]])
    for (const [k, d] of places.entries()) wall(k ? 'flakes' : 'scuff', face, 0.66, d, 0.95, 1.05, nx, 0)
  for (const [x, d, nd] of [[0.85, f, 1], [4.6, f, 1], [6.4, f, 1], [8.75, f, 1], [6.3, 3.4 - e, -1], [8.9, 3.4 - e, -1], [2.2, 3.4 - e, -1], [2.4, 6.35 + e, 1], [5, 6.35 + e, 1], [9.6, 6.35 + e, 1], [13, 6.35 + e, 1], [11.6, 1.95 + e, 1], [17.2, 1.95 + e, 1], [20.7, 1.95 + e, 1], [25.6, 1.95 + e, 1], [12.4, 3.4 - e, -1], [15, 3.4 - e, -1], [19.7, 3.4 - e, -1], [22.6, 3.4 - e, -1], [28, f, 1]]) wall(x % 1 > 0.5 ? 'flakes' : 'scuff', x, 0.66, d, 1, 1.05, 0, nd)
  wall('damp', room.left + e, 2.8, 1.2, 1.5, 0.95, 1, 0); wall('damp', 9.5 - e, 2.85, 0.9, 1.3, 0.8, -1, 0); wall('damp', 6.1, 2.85, 3.4 - e, 0.8, 0.8, 0, -1); wall('damp', 6.9 + e, 2.6, 5.5, 1.3, 1.2, 1, 0); wall('damp', 12.5, 2.7, 6.35 + e, 2, 1.1, 0, 1)
  wall('crack', 5.2, 2.75, f, 0.4, 1, 0, 1); wall('crack', 9.5 - e, 2.72, 1.5, 0.5, 1.05, -1, 0); wall('crack', 19.4, 2.7, 1.95 + e, 0.5, 1.1, 0, 1); wall('crack', 27.3 + e, 2.72, 4.6, 0.5, 1.05, 1, 0); wall('damp', 28.4, 2.85, f, 1.4, 0.85, 0, 1); wall('damp', 16.6, 2.8, 1.95 + e, 1.5, 0.95, 0, 1); wall('crack', 8.3 - e, 2.6, 4.0, 0.5, 1.2, -1, 0); wall('crack', 5.7 + e, 2.75, 2, 0.5, 1, 1, 0)
  const { uv } = print.crop('damp'), tread = print.crop('tread').uv
  for (const [x0, d0, x1, d1] of [[room.left, room.front, 1.9, 1.7], [8.1, room.front, 9.5, 1.5], [6.9, 5, 8.3, 6.2], [11, 8, 13.4, 9.6]]) panel(stain, [[x0, height - 0.004, d0], [x1, height - 0.004, d0], [x1, height - 0.004, d1], [x0, height - 0.004, d1]], uv)
  for (const [x0, d0, x1, d1] of [[6.9, 0.45, 8.3, 3.4], [5.7, 1.3, 7.2, 2.7], [4, 1.4, 5.6, 2.8], [2, 1.3, 3.6, 3], [27.4, 2.1, 29.6, 3.4], [29.4, 1.9, 31.2, 3.5]]) panel(stain, [[x0, 0.006, d1], [x1, 0.006, d1], [x1, 0.006, d0], [x0, 0.006, d0]], tread)
}

// ----- Light -----
// The last number is for the two front rooms. When the power fails, the batteries keep them dimly
// lit, and the lamps on the panels shine on.
const v3 = (...v) => `vec3(${v.map(n => n.toFixed(4)).join(',')})`
const { corner, angle, level } = powerHouse
const head = `vec3 bareColor; varying vec3 vHouse; uniform vec4 houseLamps;
  float bulbAt(vec3 p, vec3 lamp, float k) { vec3 v = p - lamp; return 1. / (1. + k * dot(v, v)); }
  vec3 houseLight(vec3 p) {
    vec3 warm = vec3(1.,.9,.72), day = vec3(.95,1.,1.05) * houseLamps.z;
    if (p.x > 27.225) return houseLamps.w * warm * (.29 + .76 * bulbAt(p, ${v3(29.2, 2.72, 2.8)}, .15)) + day * .06;
    if (p.x > 9.575 && p.z < 3.475) {
      // The long corridor. A little comes in from the hall at either end.
      float ends = exp(-.42 * (27.225 - p.x)) + .45 * exp(-.6 * (p.x - 9.575));
      return warm * (.035 + .5 * ends * houseLamps.w) + warm * houseLamps.x * (.11 + .95 * (bulbAt(p, ${v3(12.6, 2.7, 2.67)}, .42) + bulbAt(p, ${v3(18.4, 2.7, 2.67)}, .42) + bulbAt(p, ${v3(24.2, 2.7, 2.67)}, .42)));
    }
    if (p.x > 15.875) {
      // The room of the key desk, dark but for its small lamps.
      float way = exp(-.8 * (p.z - 3.4) - 1.2 * max(0., abs(p.x - 25.65) - .75));
      return warm * (.045 + .12 * way * houseLamps.w + .4 * way * houseLamps.x) + warm * houseLamps.y * (.16 + .78 * (bulbAt(p, ${v3(18.2, 2.68, 6)}, .2) + bulbAt(p, ${v3(21.6, 2.68, 7.9)}, .24) + bulbAt(p, ${v3(25, 2.68, 6)}, .2)))
        + vec3(.085,.05,.03) * smoothstep(5.4, 9., p.z) * smoothstep(3., 1.2, p.y);
    }
    if (p.z < 3.475) {
      // The two old front rooms. Daylight falls in through the window of the duty room.
      if (p.x < 5.625) return houseLamps.w * warm * (.3 + .72 * bulbAt(p, ${v3(2.9, 2.72, 2.1)}, .16)) + day * .5 * exp(-.32 * p.z) * (.55 + .45 * smoothstep(3.6, 0., abs(p.x - 2.7)));
      return houseLamps.w * warm * (.27 + .74 * bulbAt(p, ${v3(7.6, 2.72, 1.95)}, .17)) + day * .05;
    }
    // What the hall lets through the arch grows weaker down the corridor.
    float aside = max(0., abs(p.x - 7.6) - .72), arch = exp(-.62 * (p.z - 3.4) - 2.4 * aside);
    vec3 light = warm * (.05 + .5 * arch) * houseLamps.w;
    bool passage = abs(p.x - 7.6) < .775 && p.z < 6.275;
    if (passage) light += warm * houseLamps.x * (.12 + 1.05 * bulbAt(p, ${v3(7.6, 2.7, 4.87)}, .42));
    else light += warm * houseLamps.x * .28 * exp(-1.5 * aside - .9 * max(0., abs(p.z - 4.87) - .5));
    if (p.z < 6.275) {
      if (!passage) light += warm * houseLamps.y * (.16 + .95 * bulbAt(p, p.x < 7.6 ? ${v3(3.6, 2.68, 4.87)} : ${v3(12, 2.68, 4.87)}, .16));
    } else light += warm * houseLamps.y * (.16 + .8 * (bulbAt(p, ${v3(3.2, 2.68, 7.6)}, .24) + bulbAt(p, ${v3(7.6, 2.68, 7.6)}, .24) + bulbAt(p, ${v3(12, 2.68, 7.6)}, .24)));
    // Dozens of little lamps tint whatever is close to them.
    if (!passage) light += vec3(.085,.05,.03) * (p.z < 6.275 ? .8 : smoothstep(6.6, 9., p.z)) * smoothstep(3., 1.2, p.y);
    return light;
  }
`
function inHouse(material, lights) {
  if (material.userData.cabin) return
  const before = material.onBeforeCompile, key = material.customProgramCacheKey()
  material.userData.cabin = true
  material.userData.bare = 'bareColor'
  material.customProgramCacheKey = () => key + '-power-house'
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer)
    shader.uniforms.houseLamps = lights
    shader.vertexShader = 'varying vec3 vHouse;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      vec4 inHouse = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        inHouse = instanceMatrix * inHouse;
      #endif
      inHouse = modelMatrix * inHouse;
      vec2 away = inHouse.xz - vec2(${corner.map(n => n.toFixed(4)).join(',')});
      vHouse = vec3(${cos(angle).toFixed(7)} * away.x + ${sin(angle).toFixed(7)} * away.y, inHouse.y - ${level.toFixed(4)}, ${sin(angle).toFixed(7)} * away.x - ${cos(angle).toFixed(7)} * away.y);
      #include <project_vertex>`)
    shader.fragmentShader = head + shader.fragmentShader.replace('#include <opaque_fragment>', 'bareColor = min(outgoingLight, vec3(1.)); outgoingLight *= houseLight(vHouse);\n#include <opaque_fragment>')
  }
}
// The bulbs themselves, dull or shining.
function shades(group) {
  const make = (list, y, r, squash = 1) => {
    const material = new T.MeshBasicMaterial(), balls = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), material, list.length), m = new T.Matrix4()
    list.forEach(([x, d], i) => balls.setMatrixAt(i, m.makeScale(r, r * squash, r).setPosition(x, y, -d)))
    material.userData.cabin = true; group.add(balls)
    return material
  }
  const lit = new T.Color(1.5, 1.42, 1.2), off = new T.Color(0x3c3a34)
  const [front, corridor, rooms] = [make(lamps.front, height - 0.575, 0.145), make(lamps.corridor, height - 0.6, 0.034, 1.35), make(lamps.rooms, height - 0.6, 0.036, 1.3)]
  return (a, b, c) => { corridor.color.lerpColors(off, lit, a); rooms.color.lerpColors(off, lit, b); front.color.lerpColors(off, lit, c) }
}

// ----- Things that move -----
function rack(group) {
  // The room has no lights of its own, so each hat carries its shade with it.
  const shape = helmetGeometry().clone(), n = shape.getAttribute('normal'), shade = []
  for (let i = 0; i < n.count; i++) { const v = 0.62 + 0.32 * n.getY(i) + 0.14 * n.getX(i) - 0.08 * n.getZ(i); shade.push(v, v, v) }
  shape.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  const inside = new T.MeshBasicMaterial({ color: 0x3a3128, side: T.BackSide })
  return helmets.map(({ color, spot: [x, y, d] }) => {
    const hat = new T.Group(), skin = new T.Mesh(shape, new T.MeshBasicMaterial({ color, vertexColors: true }))
    hat.add(skin, new T.Mesh(shape, inside))
    // Hung by the strap inside, so it leans off the wall with its crown to the room.
    hat.position.set(x, y, -d); hat.rotation.set(0, PI, 0); hat.rotateX(-1.05)
    group.add(hat)
    return hat
  })
}

function telephone(group, map) {
  // It faces whoever sits at the desk, on the far side of the window.
  const set = new T.Group()
  set.position.set(desk.x - phone.u, desk.top + 0.005, phone.v - desk.d); set.rotation.y = PI + phone.turn; group.add(set)
  const parts = batch(set, { sides: 20 }), kit = { ...parts, print: printer(parts, map, crops, size) }, coal = 0x2a2a2c
  // The front slopes back under the dial.
  moulded(kit, [[0.105, 0, 0.045, 0.045, 0.022], [0.1, 0, 0.042, 0.075, 0.036], [0.085, 0, 0.03, 0.087, 0.056], [0.03, 0, 0.002, 0.106, 0.096], [0.012, 0, 0, 0.112, 0.103], [0, 0, 0, 0.112, 0.103]], coal, 5, 32)
  for (const s of [-1, 1]) for (const v of [0.022, 0.066]) { parts.box(s * 0.055, 0.112, v, 0.018, 0.032, 0.01, 0x232325); }
  for (const s of [-1, 1]) parts.box(s * 0.055, 0.1, 0.044, 0.024, 0.012, 0.05, 0x232325)
  // The flex runs off over the edge of the desk.
  tube(kit, [[0.08, 0.01, 0.09], [0.13, 0.006, 0.16], [0.1, 0.006, 0.26], [0.02, 0.006, 0.36], [0.02, -0.02, 0.45], [0.02, -0.4, 0.46]], 0.0035, 0x1a1a1a, 6)
  parts.finish()
  const slope = 0.62, dial = new T.Group(); dial.position.set(0, 0.062, 0.071); dial.rotation.x = -slope; set.add(dial)
  const crop = id => { const [a, b, w, h] = crops[id].map(v => v / size), g = new T.PlaneGeometry(1, 1), uv = g.getAttribute('uv'); for (let i = 0; i < 4; i++) uv.setXY(i, a + uv.getX(i) * w, 1 - b - h + uv.getY(i) * h); return g }
  const base = new T.Mesh(new T.CylinderGeometry(0.054, 0.058, 0.014, 28).rotateX(PI / 2), new T.MeshBasicMaterial({ color: 0x18181a })), face = new T.Mesh(crop('dial').scale(0.1, 0.1, 1), new T.MeshBasicMaterial({ map, alphaTest: 0.4 }))
  const wheel = new T.Mesh(crop('wheel').scale(0.102, 0.102, 1), new T.MeshBasicMaterial({ map, alphaTest: 0.4 })), stop = new T.Mesh(new T.BoxGeometry(0.006, 0.026, 0.006), new T.MeshBasicMaterial({ color: 0xb9b4a6 }))
  face.position.z = 0.0075; wheel.position.z = 0.0115; stop.position.set(0.041, -0.027, 0.014); stop.rotation.z = 0.95
  dial.add(base, face, wheel, stop)
  // The receiver, and the same one laid down beside the set.
  const receiver = new T.Group(); set.add(receiver)
  const grip = batch(receiver, { sides: 20 }), hold = { ...grip, print: printer(grip, map, crops, size) }
  tube(hold, handset(0, 0.142, 0.044, 0, 0.108), t => 0.0135 + 0.012 * abs(2 * t - 1) ** 3, coal, 14)
  for (const s of [-1, 1]) moulded(hold, [[0.146, s * 0.1, 0.044, 0.02, 0.02], [0.128, s * 0.101, 0.044, 0.028, 0.028], [0.112, s * 0.101, 0.044, 0.027, 0.027], [0.111, s * 0.101, 0.044, 0.002, 0.002]], coal, 2, 20)
  tube(hold, Array.from({ length: 90 }, (_, i) => { const a = i * 1.05, t = i / 89; return [-0.1 - 0.02 * sin(t * PI) + 0.006 * cos(a) * sin(t * PI), 0.118 - 0.112 * min(1, t * 1.6), 0.044 + 0.045 * t + 0.006 * sin(a)] }), 0.0022, 0x1d1d1f, 5)
  grip.finish()
  return state => {
    const up = state.dutyPhoneSwing || 0, e = up * up * (3 - 2 * up)
    // Leave room for the second instrument's call slip.
    const beside = story()
    receiver.position.set((beside ? .19 : -.2) * e, .1 * sin(e * PI) - .108 * e, (beside ? .245 : -.03) * e)
    receiver.rotation.set(0, 0.5 * e, 0)
    wheel.rotation.z = dialTurn(state.dutyDialSwing || 0) * (state.dutyDialOpen ? 1 : 0)
  }
}
// The hands of the clock follow the hour of the day.
const hours = { morning: [7, 20], daytime: [13, 10], evening: [19, 40], night: [1, 25] }
function callLamps(group) {
  const face = new T.MeshBasicMaterial({ color: 0xffbf53 })
  face.userData.cabin = true
  const lights = new T.InstancedMesh(new T.CircleGeometry(.009, 10), face, dialLamps.flat().length)
  lights.position.set(4.78, 2.12, -(room.front + .045))
  lights.rotation.y = PI
  lights.boundingSphere = new T.Sphere(new T.Vector3(), .23)
  lights.visible = false
  group.add(lights)
  const move = new T.Matrix4()
  let last = 0
  return counts => {
    const state = counts ? counts[0] + counts[1] * 8 + counts[2] * 64 : 0
    if (last === state) return
    last = state
    lights.visible = !!state
    if (!state) return
    lights.count = 0
    for (let bank = 0; bank < counts.length; bank++) for (let i = 0; i < counts[bank]; i++)
      lights.setMatrixAt(lights.count++, move.makeTranslation(dialLamps[bank][i], 0, 0))
    lights.instanceMatrix.needsUpdate = true
  }
}
export function clockHands(group) {
  const flat = new T.MeshBasicMaterial({ color: 0x222222 }), hub = new T.Group(); hub.position.set(4.78, 2.4, -(room.front + 0.068)); hub.rotation.y = PI; group.add(hub)
  const hands = [[0.1, 0.012], [0.15, 0.008]].map(([long, w]) => { const hand = new T.Mesh(new T.PlaneGeometry(w, long).translate(0, long / 2 - 0.02, 0), flat); hub.add(hand); return hand })
  const lamps = story() ? callLamps(group) : null
  return ({ timeOfDay, dutyLine }) => {
    const [h, m] = hours[dutyLine?.hour ?? timeOfDay] ?? hours.daytime
    hands[0].rotation.z = -(h % 12 + m / 60) * PI / 6
    hands[1].rotation.z = -m * PI / 30
    lamps?.(dutyLine?.lamps)
  }
}

// The town adds the flashlight and the like to whatever joins it, so the rooms are finished before that.
function* furnish(site, surface, lights, signal) {
  // This house has lamps of its own.
  site.userData.lamplit = false
  const group = new T.Group()
  const parts = batch(group, { sides: 16, ball: [14, 10] }), shining = batch(group, { ball: [10, 8] }), print = powerPrint(surface, parts), map = print.plain.map
  const halo = new T.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  const kit = { ...parts, print, halo, glow: { box: shining.box, cylinder: shining.cylinder, produce: shining.produce, panel: shining.panel } }
  controlPanels(kit, panels, [room.left, 15.8])
  yield
  for (const fit of [shellOf, wiring, dutyRoom, mainHall, oldHall, keyRoom, relayRoom, knifeRoom, age]) {
    fit(kit)
    yield
  }
  shining.finish()
  group.traverse(({ material }) => { if (material) material.userData.cabin = true })
  yield* parts.steps()
  const hats = rack(group), call = telephone(group, map), tick = clockHands(group), shine = shades(group)
  const meter = feederModel(group)
  const direct = story() && directModel(group)
  group.traverse(({ material }) => { if (material) inHouse(material, lights) })
  if (signal) {
    const plates = keys.flatMap(({ spots }, i) => spots.map(([x, y, d, nx, nd]) => {
      const side = i === 1 && nd ? -.24 : .24
      return [x - nd * side, y, -d - nx * side, .31, .155, Math.atan2(nx, -nd)]
    }))
    group.add(sheets(plates, signal))
  }
  site.add(group)
  return (state, worn, power) => {
    hats.forEach((hat, i) => { hat.visible = !worn.includes(i + 1) })
    call(state); tick(state)
    if (direct) direct(state)
    meter?.(feederState(state))
    const [a, b] = keys.map(key => (state[key.at] || 0) * power), c = 0.22 + 0.78 * power
    lights.value.set(a, b, lightLevel(state, daylight), c); shine(a, b, c)
  }
}
const daylight = { morning: 0.75, daytime: 1, evening: 0.35, night: 0.02 }

export function powerHouseFront({ scene, frame, rod, surface, Batch }, signal) {
  const { box, local } = frame(corner[0], level - sill, corner[1], angle), lights = { value: new T.Vector4(0, 0, 1, 1) }
  const hole = ({ left, right, low = 0, high = opening.top }) => [(left + right) / 2, (low + high) / 2, -0.38, right - left, high - low, 0], pane = z => ({ left, right, low, high }) => [(left + right) / 2, (low + high) / 2, z, right - left, high - low]
  let show
  const { root, shade, update, furnish: rest } = shopInside({ scene, local, angle }, powerHouse, dusk, function* (group) { show = yield* furnish(group, surface, lights, signal) },
    [...[opening, windows[0]].map(hole), [room.right + 0.02, mainOpening.pane / 2, -(mainOpening.left + mainOpening.right) / 2, mainOpening.right - mainOpening.left, mainOpening.pane, PI / 2]], shell.right / 2)
  front({ local, box, rod })
  root.add(sheets(windows.filter(w => !w.milky).map(pane(-0.13)), shopGlass()))
  const milk = new T.MeshLambertMaterial({ color: 0xc9cfc8 })
  milk.userData.streetObjects = true
  root.add(sheets(windows.filter(w => w.milky).map(pane(-0.135)), milk))
  const signs = powerSigns(surface), hinge = leaf(root, Batch, signs)
  // Looking at the end wall, its own right and front take the place of the yard side's.
  const side = new T.Group(), { left: a, right: b, top, pane: over } = mainOpening
  side.position.x = shell.right; side.rotation.y = PI / 2; root.add(side)
  const pair = [1, -1].map(s => mainLeaf(side, Batch, signs, s)), [, main] = powerHouse.doors
  side.add(sheets([[(a + b) / 2, (top + over) / 2, mainEntry.w, b - a, over - top]], shopGlass()))
  return Object.assign((eye, state, worn = []) => {
    hinge.rotation.y = powerHouse.door.rotation(state)
    const swing = main.rotation(state); pair[0].rotation.y = swing; pair[1].rotation.y = -swing
    const power = feederSupply(state)
    shade.color.lerpColors(dusk, lamp, lamplight(state, power))
    update(eye)
    show?.(state, worn, power)
  }, { furnish: rest })
}
