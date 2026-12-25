import * as T from 'three'
import { care, chair, chemist, counter, height, herbs, opening, pane, room, spectacles, table } from './aptekaPlan.js'
import { board, register, saucer, showcase } from './everestStock.js'
import { geranium } from './grocerStock.js'
import { fill } from './pharmacyStock.js'
import { blade, bright, coatedWalls, side as against, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'

const { PI, sin, floor } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const white = lit(0xf8faf6), mint = lit(0xcdebd6, 1.24), laminate = lit(0xf3f5f0, 1.2), green = lit(0x2a8f5a, 1.1), deep = 0x1f6a45
const beech = 0xdcb98a, chrome = 0xb9bdbf, steel = 0x8d9297, ink = 0x2b3338
const wide = room.right - room.left

// Medicines behind the counter and on the right, from the bottom shelf up.
// They are there to be looked at. What the pharmacist sells is in `goods`.
export const cabinets = {
  cold: ['syrup licorice syrup', 'fishoil honey fir inhaler', 'tonsil lozenge mucaltin', 'paracetamol aspirin citramon'],
  heart: ['valerian motherwort valerian', 'validol corvalol hawthorn tincture', 'motherwort marigold valerian', 'analgin citramon validol'],
  belly: ['loperamide charcoal drotaverine', 'oak mint sage', 'charcoal loperamide drotaverine', 'drotaverine allergy charcoal'],
  vitamins: ['fishoil rosehip fishoil', 'undevit revit undevit revit', 'vitaminC hemonut vitaminC', 'revit fishoil undevit'],
  aid: ['cotton gauze bandage', 'bandage plaster gauze plaster', 'green iodine peroxide chlorhex spirit', 'ointment zinc ichthyol'],
}
export const kids = ['heater cups heater', 'cotton powder cotton', 'baby soap cream powder', 'toothpaste comfrey cream', 'thermometer mustard pepper thermometer']
export const goods = {
  herbs: ['istochnik borjomi ess17 istochnik', 'ess4 narzan borjomi', 'romashka ivan romashka', 'shipovnik gematogen shipovnik', 'romashka ivan askorbinka'],
  case: ['shipovnik romashka shipovnik ivan', 'gematogen askorbinka gematogen askorbinka'],
}

function shell(kit, ground) {
  const { box, panel, print } = kit, { left, right, front, back } = room, high = height
  panel(ground, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], [0, 0, 1, 1], bright(1.62, 1.62, 1.58))
  coatedWalls(kit, { room, height }, [{ ...opening, low: 0, high: opening.top }, pane], [[0.1, deep, 0.014], [1.18, mint], [1.23, green, 0.006], [high, white]])
  // Squares of a hung ceiling, with four of them lit.
  print.glow([[left, high, front], [right, high, front], [right, high, back], [left, high, back]], 0xe6e9e3)
  for (let x = left + 0.35; x < right; x += 0.6) box(x, high - 0.004, (front + back) / 2, 0.022, 0.012, back - front, 0xf4f6f1)
  for (let d = front + 0.35; d < back; d += 0.6) box((left + right) / 2, high - 0.004, d, wide, 0.012, 0.022, 0xf4f6f1)
  for (const [i, j] of [[2, 1], [6, 1], [2, 6], [6, 6]]) {
    const x = left + 0.35 + (i + 0.5) * 0.6, d = front + 0.35 + (j + 0.5) * 0.6
    print.glow([[x - 0.28, high - 0.012, d - 0.28], [x + 0.28, high - 0.012, d - 0.28], [x + 0.28, high - 0.012, d + 0.28], [x - 0.28, high - 0.012, d + 0.28]], bright(1.25))
  }
  // Trims of the doorway and the window, and the wide white sill.
  for (const x of [opening.left - 0.035, opening.right + 0.035]) box(x, opening.top / 2, front + 0.01, 0.07, opening.top, 0.024, laminate)
  box((opening.left + opening.right) / 2, opening.top + 0.035, front + 0.01, opening.right - opening.left + 0.14, 0.07, 0.024, laminate)
  const x = (pane.left + pane.right) / 2, y = (pane.low + pane.high) / 2, w = pane.right - pane.left, h = pane.high - pane.low
  for (const s of [-1, 0, 1]) box(x + s * (w / 2 - 0.03), y, 0.15, 0.06, h, 0.05, laminate)
  for (const v of [pane.low + 0.03, pane.high - 0.03]) box(x, v, 0.15, w, 0.06, 0.05, laminate)
  for (const s of [-1, 1]) box(x + s * (w / 2 + 0.03), y, front + 0.008, 0.06, h + 0.12, 0.02, laminate)
  box(x, pane.high + 0.03, front + 0.008, w, 0.06, 0.02, laminate)
  box(x, pane.low - 0.015, 0.29, w + 0.12, 0.035, 0.4, laminate)
}

// Drawers below and open shelves above, with a green heading over each bay.
function cabinet(kit, w, sick, l, r, id) {
  const t = (l + r) / 2, long = r - l, depth = 0.36, top = 2.02, levels = [0.92, 1.2, 1.48, 1.76]
  w.box(t, 0.05, 0.16, long - 0.01, 0.1, 0.3, steel)
  for (let j = 0; j < 4; j++) spread(l, r, 3, u => {
    w.box(u, 0.2 + j * 0.198, 0.17, long / 3 - 0.012, 0.186, 0.36, laminate)
    w.box(u, 0.25 + j * 0.198, 0.355, 0.13, 0.014, 0.014, green)
  })
  w.box(t, 0.904, 0.18, long, 0.024, depth, beech)
  w.box(t, (0.92 + top) / 2, 0.008, long, top - 0.92, 0.016, white)
  for (const u of [l + 0.009, r - 0.009]) w.box(u, (0.92 + top) / 2, 0.16, 0.018, top - 0.92, 0.3, laminate)
  for (const y of [...levels.slice(1), top]) w.box(t, y - 0.008, 0.16, long, 0.016, 0.3, laminate)
  w.box(t, top + 0.09, 0.17, long, 0.18, 0.32, laminate)
  w.art('head_' + id, t, top + 0.09, 0.335, long - 0.06, 0.13, bright(1.12))
  cabinets[id].forEach((keys, j) => fill(sick, l + 0.03, r - 0.02, levels[j], keys.split(' '), 0.27, (levels[j + 1] ?? top) - levels[j] - 0.03, j * 3 + floor(l * 7)))
}

// What stands behind the pharmacist: the cabinets, a lit cross, a small cold
// cupboard and the way out to the back.
function backWall(kit, ill) {
  const w = against(kit, room.left, room.back, 0, -1), sick = against(ill, room.left, room.back, 0, -1), pitch = 0.94
  for (const [i, id] of ['cold', 'heart', 'belly', 'vitamins', 'aid'].entries()) cabinet(kit, w, sick, 0.02 + i * pitch, 0.02 + (i + 1) * pitch, id)
  // The cross stands on top, in the middle.
  const c = 0.02 + 2.5 * pitch
  w.box(c, 2.4, 0.12, 0.3, 0.3, 0.06, ink)
  w.glow([[c - 0.14, 2.26, 0.152], [c + 0.14, 2.26, 0.152], [c + 0.14, 2.54, 0.152], [c - 0.14, 2.54, 0.152]], 0x103d2a)
  w.art('cross', c, 2.4, 0.156, 0.28, 0.28, bright(1.35))
  const l = 4.94, r = 5.68, t = (l + r) / 2
  w.box(t, 1.02, 0.02, r - l, 2.04, 0.05, laminate)
  for (const u of [l - 0.03, r + 0.03]) w.box(u, 1.03, 0.025, 0.06, 2.06, 0.06, beech)
  w.box(t, 2.07, 0.025, r - l + 0.12, 0.06, 0.06, beech)
  for (const y of [0.55, 1.5]) w.box(t, y, 0.049, r - l - 0.2, y > 1 ? 0.86 : 0.7, 0.012, lit(0xe9ede6, 1.2))
  w.box(l + 0.08, 1.02, 0.075, 0.11, 0.022, 0.03, chrome)
  w.art('staff', t, 1.62, 0.058, 0.34, 0.102, bright(1.1))
  // Plants on top of the cabinets like the damp warmth in here.
  for (const [u, n, k] of [[0.42, 26, 1], [4.3, 22, 0.86]]) {
    const [x, , d] = w.at(u, 0, 0.17)
    kit.cylinder(x, 2.28, d, 0.075, 0.12, lit(0xf0ede2, 1.1))
    for (let i = 0; i < n; i++) blade(kit, [x, 2.33, d], i * 2.4, (0.2 + 0.08 * (i % 4) / 3) * k, 0.03, { rise: 0.5 - 0.01 * i, droop: 1.15, color: [0x5f9a45, 0x4c8a3f, 0x76ad55][i % 3], rows: 5 })
  }
}

// The counter runs from wall to wall. Clear screens stand on it, with a wide
// gap in front of the pharmacist.
function serving(kit, ill) {
  const { box, print, glass, classics } = kit, w = against(kit, counter.left, counter.back, 0, -1), sick = against(ill, counter.left, counter.back, 0, -1)
  const thick = counter.back - counter.front, top = 1, how = { deep: thick, coat: laminate, inset: lit(0xe2efe4, 1.18), top }
  const [l, r] = [1.62, 3.3]
  showcase(kit, w, 0, l, goods.case, how)
  board(kit, w, l, r, { ...how, top: beech })
  showcase(kit, w, r, wide, null, how)
  for (const [y, keys, v] of [[0.476, 'cotton gauze heater bandage plaster', thick - 0.06], [0.754, 'thermometer lozenge hemonut vitaminC tonsil', thick - 0.16]]) fill(sick, r + 0.05, wide - 0.04, y, keys.split(' '), v, 0.2, 5)
  w.box(wide / 2, 0.15, thick + 0.002, wide, 0.04, 0.012, green)
  // The screens, their posts and the band across the top.
  const v = thick - 0.05, high = 2.02
  for (const t of [0.02, l, r, (r + wide) / 2, wide - 0.02]) w.box(t, (top + high) / 2, v, 0.03, high - top, 0.03, chrome)
  for (const [a, b] of [[0.03, l], [r, (r + wide) / 2], [(r + wide) / 2, wide - 0.03]]) w.pane(glass, [[a, top, v], [b, top, v], [b, high, v], [a, high, v]])
  w.box(wide / 2, high + 0.13, v, wide, 0.26, 0.05, deep)
  w.art('header', wide / 2, high + 0.13, v + 0.028, 2.6, 0.265, bright(1.14))
  for (const t of [0.82, wide - 0.82]) w.art(t < 1 ? 'otc' : 'head_aid', t, high + 0.13, v + 0.028, 0.9, t < 1 ? 0.162 : 0.132, bright(1.1))
  w.box((l + r) / 2, 1.945, v, 0.9, 0.13, 0.014, 0xe8ece8)
  w.art('desk', (l + r) / 2, 1.945, v + 0.009, 0.84, 0.12, bright(1.1))
  shopkeeper(kit, print, { position: chemist, skin: 0xf3c7a2, hair: 0x8a5a34, apron: 0xf6f8f5, shirt: 0xd4ecdc })
  // The till and a saucer for change stand on the counter, and two trays with
  // what children ask for.
  register(kit, chemist[0] + 0.52, top - 0.02, counter.front + 0.36)
  saucer(kit, chemist[0] + 0.12, top - 0.02, counter.front + 0.13)
  const turn = PI
  for (const [id, x, n, across, pitch, rise] of [['askorbinka', chemist[0] - 0.56, 12, 3, 0.094, 0.027], ['gematogen', chemist[0] - 0.24, 5, 1, 0.14, 0.037]]) {
    const span = across * pitch
    box(x, top - 0.013, counter.front + 0.12, span + 0.02, 0.012, 0.12, 0xdfe6df)
    for (const s of [-1, 1]) box(x + s * (span / 2 + 0.008), top + 0.02, counter.front + 0.12, 0.006, 0.066, 0.12, 0xdfe6df)
    for (let k = 0; k < n; k++) classics.place(id, x + (k % across - (across - 1) / 2) * pitch, top - 0.006 + floor(k / across) * rise, counter.front + 0.12, turn + 0.03 * sin(k * 5), {})
    classics.ticket(id, x, top - 0.02, counter.front - 0.034, 0.12, 0.04, 0, -1)
  }
}

// Herbal tea, mineral water and hematogen, for people to help themselves.
function selfService(kit, ill) {
  const { classics } = kit, w = against(kit, room.left, herbs.front, 1, 0), long = herbs.back - herbs.front - 0.02, depth = herbs.right - herbs.left - 0.02, top = 1.96, levels = [0.2, 0.62, 1, 1.3, 1.62]
  const rack = (w, long, depth, levels, top, id) => {
    w.box(long / 2, 0.09, depth / 2 - 0.02, long, 0.18, depth - 0.06, steel)
    w.box(long / 2, top / 2 + 0.09, 0.01, long, top - 0.18, 0.02, white)
    for (const t of [0.015, long - 0.015]) w.box(t, (top + 0.1) / 2, depth / 2, 0.03, top - 0.1, depth, laminate)
    for (const y of [...levels, top]) { w.box(long / 2, y - 0.01, depth / 2, long - 0.04, 0.02, depth - 0.01, laminate); w.box(long / 2, y - 0.012, depth - 0.002, long - 0.04, 0.034, 0.008, green) }
    w.box(long / 2, top + 0.1, depth / 2, long, 0.2, depth, laminate)
    w.art('head_' + id, long / 2, top + 0.1, depth + 0.004, Math.min(1.1, long - 0.1), 0.16, bright(1.12))
  }
  rack(w, long, depth, levels, top, 'herbs')
  for (const [j, y] of levels.entries()) {
    const [x, , d] = w.at(long / 2, y, 0.02)
    classics.row({ keys: goods.herbs[j].split(' '), x, y, d, nx: 1, nd: 0, length: long - 0.08, front: depth - 0.05, room: (levels[j + 1] ?? top) - y - 0.03 })
  }
  const r = against(kit, room.right, care.back, -1, 0), sick = against(ill, room.right, care.back, -1, 0), run = care.back - care.front - 0.02, thick = care.right - care.left - 0.02
  rack(r, run, thick, levels, top, 'care')
  kids.forEach((keys, j) => fill(sick, 0.05, run - 0.04, levels[j], keys.split(' '), thick - 0.05, (levels[j + 1] ?? top) - levels[j] - 0.03, j * 5 + 2))
}

// Under the window: a table with the blood pressure monitor and a chair.
function windowTable(kit) {
  const { box, cylinder, produce, print } = kit, { left, right, front, back } = table, x = (left + right) / 2, d = (front + back) / 2, top = 0.57
  box(x, top - 0.015, d, right - left, 0.03, back - front, beech)
  for (const u of [left + 0.04, right - 0.04]) for (const v of [front + 0.05, back - 0.05]) cylinder(u, top / 2 - 0.01, v, 0.016, top - 0.02, chrome)
  box(x, top - 0.12, front + 0.03, right - left - 0.1, 0.16, 0.02, laminate)
  // The monitor looks into the room, with its cuff beside it.
  const m = x + 0.24
  box(m, top + 0.045, d + 0.02, 0.2, 0.09, 0.15, 0xf0f2ef, 0, 0.12)
  print('screen', m, top + 0.058, d + 0.102, 0.105, 0.075, 0, 1, bright(1.1))
  cylinder(m + 0.24, top + 0.055, d + 0.02, 0.055, 0.13, 0x4a5a66, PI / 2)
  cylinder(m + 0.24, top + 0.055, d + 0.02, 0.043, 0.134, 0x2c363d, PI / 2)
  for (let i = 0; i < 9; i++) { const a = i / 8; cylinder(m + 0.1 + a * 0.1, top + 0.02 + 0.016 * sin(a * PI), d + 0.08 + 0.02 * sin(a * 6), 0.006, 0.03, ink, 0, PI / 2) }
  // A card on a stand, leaflets and a bottle of hand gel.
  box(x - 0.12, top + 0.1, d - 0.06, 0.25, 0.17, 0.012, 0xe8ece8, 0, 0.16)
  print('cards', x - 0.12, top + 0.101, d - 0.05, 0.24, 0.163, 0, 1, bright(1.06))
  for (const [k, u] of [-0.5, -0.4].entries()) for (let i = 0; i < 7; i++) box(x + u, top + 0.004 + i * 0.004, d + 0.06, 0.085, 0.004, 0.12, i % 2 ? 0xdff1e4 : 0xf6faf5, 0.04 * sin(i * 3 + k))
  for (const u of [-0.5, -0.4]) print.glow([[x + u - 0.042, top + 0.034, d + 0.12], [x + u + 0.042, top + 0.034, d + 0.12], [x + u + 0.042, top + 0.034, d], [x + u - 0.042, top + 0.034, d]], 0xcfe8d6)
  cylinder(right - 0.12, top + 0.07, front + 0.12, 0.03, 0.14, 0xbfe0ea)
  cylinder(right - 0.12, top + 0.155, front + 0.12, 0.012, 0.04, white)
  box(right - 0.12, top + 0.18, front + 0.135, 0.02, 0.012, 0.06, white)
  // Geraniums on the sill.
  for (const [u, k] of [[pane.left + 0.2, 0.62], [pane.left + 0.52, 0.52], [pane.right - 0.24, 0.6]]) geranium({ produce, cylinder }, u, pane.low + 0.004, 0.31, k)
  const c = (chair.left + chair.right) / 2, z = (chair.front + chair.back) / 2
  box(c, 0.45, z, 0.42, 0.045, 0.42, green)
  box(c, 0.7, chair.front + 0.035, 0.42, 0.34, 0.035, green, 0, -0.08)
  for (const s of [-1, 1]) for (const k of [-1, 1]) cylinder(c + s * 0.18, 0.215, z + k * 0.18, 0.013, 0.43, chrome)
  for (const s of [-1, 1]) cylinder(c + s * 0.18, 0.56, chair.front + 0.03, 0.013, 0.34, chrome)
}

// Reading glasses on a turning stand, with a mirror on top.
function glassesStand({ box, cylinder, produce, print, glass, panel }) {
  const x = (spectacles.left + spectacles.right) / 2, d = (spectacles.front + spectacles.back) / 2
  cylinder(x, 0.02, d, 0.17, 0.04, ink)
  cylinder(x, 0.78, d, 0.022, 1.5, chrome)
  box(x, 1.0, d, 0.16, 0.98, 0.16, laminate)
  for (const [nx, nd] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (let j = 0; j < 6; j++) {
    const y = 0.6 + j * 0.155, out = 0.1, color = [0x2b2f35, 0x8a4a2c, 0x7a2f3a, 0x35577a, 0x9a8a5c, 0x3f6f57][(j * 3 + nx + 2 * nd + 6) % 6]
    const at = (u, v) => [x + nx * v - nd * u, d + nd * v + nx * u]
    for (const s of [-1, 1]) {
      const [a, b] = at(s * 0.032, out + 0.02)
      // Lenses face outwards, each in its own frame.
      cylinder(a, y, b, 0.026, 0.006, color, nd ? PI / 2 : 0, nx ? PI / 2 : 0)
      const [p, q] = at(s * 0.032, out + 0.024)
      cylinder(p, y, q, 0.021, 0.003, 0xcfe2e6, nd ? PI / 2 : 0, nx ? PI / 2 : 0)
      const [e, f] = at(s * 0.064, out - 0.03)
      box(e, y + 0.004, f, nx ? 0.1 : 0.005, 0.006, nx ? 0.005 : 0.1, color)
    }
    const [a, b] = at(0, out + 0.022)
    box(a, y + 0.006, b, nx ? 0.005 : 0.016, 0.005, nx ? 0.016 : 0.005, color)
  }
  box(x, 1.6, d, 0.3, 0.1, 0.03, deep)
  for (const s of [-1, 1]) print('glasses', x, 1.6, d + s * 0.017, 0.29, 0.087, 0, s, bright(1.1))
  produce(x, 1.53, d, 0.03, 0.03, 0.03, chrome)
}

// What hangs on the walls, and the scales under the height chart.
function odds(kit) {
  const { box, cylinder, print } = kit, l = against(kit, room.left, room.front, 1, 0), r = against(kit, room.right, room.back, -1, 0), f = against(kit, room.right, room.front, 0, 1)
  l.art('growth', 0.58, 1.2, 0.012, 0.3, 1.2, bright(1.12))
  for (const s of [-1, 1]) l.box(0.58 + s * 0.155, 1.2, 0.01, 0.012, 1.22, 0.016, beech)
  l.art('tested', 0.21, 1.42, 0.012, 0.28, 0.14, bright(1.1))
  const [x, d] = [room.left + 0.24, room.front + 0.56]
  box(x, 0.022, d, 0.32, 0.03, 0.32, 0xdfe5e2)
  box(x, 0.04, d, 0.28, 0.006, 0.28, 0xb9d3c4)
  box(x + 0.08, 0.046, d, 0.05, 0.006, 0.1, ink)
  r.art('consumer', room.back - 1.05, 1.62, 0.012, 0.56, 0.44, bright(1.12))
  f.art('eyes', room.right - 3.3, 1.94, 0.012, 0.3, 0.446, bright(1.12))
  f.art('clock', room.right - (opening.left + opening.right) / 2, 2.36, 0.016, 0.24, 0.24, bright(1.12))
  // Over the herbs, and in the corner by the door.
  l.art('forest', 1.86, 2.4, 0.012, 0.46, 0.33, bright(1.12))
  f.art('health', room.right - 0.52, 1.6, 0.012, 0.44, 0.616, bright(1.12))
  f.art('calendar', room.right - 5.7, 1.62, 0.012, 0.32, 0.453, bright(1.1))
  // A ribbed mat, to knock the snow off.
  const m = (opening.left + opening.right) / 2
  box(m, 0.012, room.front + 0.42, 1.3, 0.02, 0.66, 0x49524c)
  for (let i = 0; i < 10; i++) box(m, 0.024, room.front + 0.14 + i * 0.062, 1.24, 0.005, 0.022, 0x2f3733)
}

export function* fitOut(kit, ground, ill) {
  shell(kit, ground)
  backWall(kit, ill)
  yield
  serving(kit, ill)
  selfService(kit, ill)
  yield
  windowTable(kit)
  glassesStand(kit)
  odds(kit)
}
