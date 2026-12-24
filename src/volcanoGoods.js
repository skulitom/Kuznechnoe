import * as T from 'three'
import { foldedRod, offered } from './grocerStock.js'
import { ropeId } from './ropePlan.js'
import { blade, bright, cycle, side as against, spread } from './shopKit.js'
import { cloth, covered, kitchen, room, table, tools, wall, yard } from './volcanoPlan.js'

// The household side of «Вулкан»: enamel pots, buckets, tools, garden things,
// boots and cloth by the metre. In every helper t runs to the right along a
// wall, y up from the floor and v out into the room.
const { PI, sin, cos } = Math
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const wood = 0xc58d54, honey = 0xdab07a, dark = 0x7a4a2c, steel = 0xaeb4b4, zinc = 0xc3cbcd, ink = 0x2b2f35, rubber = 0x2f3331, iron = 0x4a4f52
const colors = [0xf4f2ea, 0xc8403a, 0x2f75b8, 0x4f9a63, 0xe8b53a, 0x7fb6c9]

// Part of a ring: standing along the wall, standing across it or lying flat.
function hoop(w, t, y, v, R, r, color, { from = 0, to = 2 * PI, lie = 'along' } = {}) {
  const n = Math.max(6, Math.round((to - from) * 3.2)), c = lit(color, 1.1)
  w.cloth(w.plain, Array.from({ length: 6 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (to - from) * i / n, b = j * 2 * PI / 5, k = R + r * cos(b), o = r * sin(b)
    return lie === 'flat' ? [t + k * sin(a), y + o, v + k * cos(a)] : lie === 'across' ? [t + o, y + k * cos(a), v + k * sin(a)] : [t + k * sin(a), y + k * cos(a), v + o]
  })), c)
}
const handle = (w, t, y, v, R, color, lie = 'along') => hoop(w, t, y, v, R, 0.005, color, { from: -PI / 2, to: PI / 2, lie })
// A print bent round the front of something round.
function wrap(w, id, t, y, v, r, h, half = 1.2) {
  w.cloth(w.crop(id), [h, 0].map(k => Array.from({ length: 9 }, (_, i) => { const a = -half + i * half / 4; return [t + r * sin(a), y + k, v + r * cos(a)] })), bright(1.12))
}
const tag = (w, id, t, y, v) => w.art('tag_' + id, t, y, v, 0.17, 0.0594, bright(1.1))

function pail(w, t, y, v, color, k = 1, stack = 1) {
  for (let n = 0; n < stack; n++) {
    const h = y + n * 0.05 * k
    if (!n) for (const [a, r] of [[0.035, 0.1], [0.1, 0.112], [0.165, 0.124]]) w.rod(t, h + a * k, v, r * k, 0.07 * k, color)
    w.rod(t, h + 0.225 * k, v, 0.136 * k, 0.055 * k, color)
    w.rod(t, h + 0.255 * k, v, 0.143 * k, 0.012 * k, color === zinc ? 0x9aa3a5 : 0x2f5f9e)
  }
  const top = y + (stack - 1) * 0.05 * k + 0.262 * k
  w.rod(t, top, v, 0.126 * k, 0.004, color === zinc ? 0x7f898b : 0xb9bfb8)
  hoop(w, t, top - 0.02 * k, v, 0.142 * k, 0.004, 0x5b6468, { from: 0.25, to: PI - 0.25, lie: 'flat' })
}
function basin(w, t, y, v, color, k = 1, stack = 1) {
  for (const [a, r] of [[0.02, 0.15], [0.06, 0.175], [0.1, 0.2]]) w.rod(t, y + a * k, v, r * k, 0.042 * k, color)
  for (let n = 0; n < stack; n++) w.rod(t, y + (0.125 + n * 0.028) * k, v, 0.225 * k, 0.012 * k, cycle([color, 0x2f75b8, 0xc8403a, 0x4f9a63], n))
  w.rod(t, y + (0.133 + (stack - 1) * 0.028) * k, v, 0.2 * k, 0.004, 0xb9bfb8)
}
function pot(w, t, y, v, k, color, print) {
  const r = 0.115 * k, h = 0.15 * k
  w.rod(t, y + h / 2, v, r, h, color)
  if (print) wrap(w, print, t, y + h * 0.18, v, r + 0.0015, h * 0.62)
  w.rod(t, y + h + 0.004, v, r + 0.005, 0.01, 0x2f5f9e)
  w.ball(t, y + h + 0.006, v, r, 0.03 * k, r, color)
  w.rod(t, y + h + 0.042 * k, v, 0.014 * k, 0.03 * k, ink)
  for (const s of [-1, 1]) w.box(t + s * (r + 0.014 * k), y + h * 0.74, v, 0.032 * k, 0.014 * k, 0.06 * k, 0x2f5f9e)
}
function kettle(w, t, y, v, color, print, k = 1) {
  const r = 0.115 * k
  w.rod(t, y + 0.02 * k, v, r * 0.92, 0.04 * k, color)
  w.ball(t, y + 0.085 * k, v, r, 0.085 * k, r, color)
  if (print) wrap(w, print, t, y + 0.045 * k, v, r + 0.002, 0.07 * k, 0.9)
  w.rod(t, y + 0.165 * k, v, 0.06 * k, 0.014 * k, 0x2f5f9e)
  w.ball(t, y + 0.18 * k, v, 0.014 * k, 0.014 * k, 0.014 * k, ink)
  w.rod(t + 0.135 * k, y + 0.12 * k, v, 0.017 * k, 0.13 * k, color, 0, -0.75)
  handle(w, t, y + 0.15 * k, v, 0.1 * k, 0x2f3331)
}
function flask(w, t, y, v, color) {
  w.rod(t, y + 0.13, v, 0.046, 0.26, color)
  for (const h of [0.02, 0.235]) w.rod(t, y + h, v, 0.0475, 0.016, steel)
  w.rod(t, y + 0.288, v, 0.036, 0.056, 0xf4f2ea)
}
function lantern(w, t, y, v) {
  const red = 0xb5302a
  w.rod(t, y + 0.03, v, 0.072, 0.06, red)
  w.rod(t, y + 0.075, v, 0.03, 0.03, steel)
  w.ball(t, y + 0.145, v, 0.045, 0.062, 0.045, 0xf6ecc4)
  w.rod(t, y + 0.215, v, 0.042, 0.03, red)
  w.rod(t, y + 0.24, v, 0.025, 0.03, red)
  for (const s of [-1, 1]) w.rod(t + s * 0.064, y + 0.13, v, 0.008, 0.18, red)
  hoop(w, t, y + 0.21, v, 0.09, 0.004, 0x5b6468, { from: -PI / 2, to: PI / 2 })
}
function boot(w, t, y, v, color, tall, felt = false) {
  w.ball(t, y + 0.045, v + 0.05, 0.046, 0.045, 0.125, color)
  w.box(t, y + 0.008, v + 0.045, 0.08, 0.016, 0.23, felt ? color : ink)
  w.rod(t, y + 0.04 + tall / 2, v - 0.025, felt ? 0.062 : 0.056, tall, color)
  w.rod(t, y + 0.042 + tall, v - 0.025, 0.045, 0.004, felt ? 0x3b3733 : 0xc9b98f)
}
const pair = (w, t, ...more) => { for (const s of [-1, 1]) boot(w, t + s * 0.066, ...more) }
function wateringCan(w, t, y, v, color) {
  w.rod(t, y + 0.13, v, 0.105, 0.26, color)
  w.rod(t, y + 0.262, v, 0.108, 0.01, steel)
  w.rod(t + 0.2, y + 0.2, v, 0.015, 0.3, color, 0, -0.85)
  w.rod(t + 0.318, y + 0.305, v, 0.045, 0.02, 0xd9b25a, 0, -0.85)
  hoop(w, t - 0.05, y + 0.2, v, 0.105, 0.008, color, { from: -PI, to: 0.4 })
}
// Plastic discs to slide on, hung by their handles, one in front of the other.
function sliders(w, t, y, v) {
  for (const [i, color] of [0x2f75b8, 0x3f9a58, 0xd42a3c].entries()) {
    const u = t + (i - 1) * 0.035, h = y + 0.2 + 0.012 * i, d = v + i * 0.022
    w.ball(u, h, d, 0.183, 0.2, 0.009, color)
    hoop(w, u, h, d + 0.004, 0.184, 0.0055, color)
    w.box(u, h + 0.22, d, 0.07, 0.07, 0.006, color)
    hoop(w, u, h + 0.305, d, 0.058, 0.0085, color)
  }
}

// An open rack with a painted name over it.
function rack(w, l, pitch, id, levels, deep, top, coat = wood) {
  const t = l + pitch / 2
  for (const s of [-1, 1]) w.box(t + s * (pitch / 2 - 0.014), top / 2, deep / 2, 0.028, top, deep, coat)
  w.box(t, top / 2, 0.01, pitch, top, 0.02, lit(0xefe3c6, 1.15))
  for (const y of [...levels, top]) w.box(t, y - 0.012, deep / 2, pitch - 0.04, 0.024, deep - 0.01, honey)
  if (id) {
    w.box(t, top + 0.09, deep - 0.04, pitch - 0.01, 0.18, 0.05, dark)
    w.art('head_' + id, t, top + 0.09, deep - 0.012, pitch - 0.05, 0.151)
  }
  return t
}

function backRacks(kit) {
  const { classics } = kit, w = against(kit, room.left, room.back, 0, -1), pitch = (kitchen.right - kitchen.left) / 4, deep = kitchen.back - kitchen.front, levels = [0.14, 0.56, 0.96, 1.34, 1.72], top = 2.12, half = pitch / 2 - 0.05
  const row = (t, y, keys, high = 0.34) => { const [x, , d] = w.at(t, y, 0.03); classics.row({ keys: keys.split(' '), x, y, d, nx: 0, nd: -1, length: pitch - 0.07, front: deep - 0.06, room: high }) }

  const a = rack(w, 0, pitch, 'dishes', levels, deep, top)
  spread(a - half, a + half, 3, (t, i) => pot(w, t, levels[0], 0.22, 1.32 - i * 0.08, colors[[0, 2, 0][i]], ['flowers', null, 'berries'][i]))
  spread(a - half, a + half, 3, (t, i) => pot(w, t, levels[1], 0.24, 1.12, colors[[5, 0, 1][i]], [null, 'berries', null][i]))
  spread(a - half, a + half, 3, (t, i) => kettle(w, t - 0.03, levels[2], 0.24, colors[[1, 0, 3][i]], [null, 'flowers', null][i], 1.05))
  spread(a - half, a + 0.1, 3, (t, i) => { for (let k = 0; k < 7; k++) w.rod(t, levels[3] + 0.008 + k * 0.011, 0.24, 0.092 - i * 0.008, 0.007, k % 2 ? 0xf6f5ee : [0x7fb6c9, 0xe8b53a, 0xc8403a][i]) })
  spread(a + 0.13, a + half, 3, (t, i) => { for (const v of [0.14, 0.27]) { w.rod(t, levels[3] + 0.045, v, 0.036, 0.09, colors[(i * 2 + (v > 0.2 ? 1 : 0)) % 5]); w.box(t + 0.042, levels[3] + 0.048, v, 0.016, 0.05, 0.01, 0x2f5f9e) } })
  spread(a - half, a + half, 5, (t, i) => flask(w, t, levels[4], 0.24, [0xb5302a, 0x2f5f9e, 0x3f7a55, 0xe0a02f, 0x7a3a5a][i]))
  for (const [id, t, j] of [['pot', a - 0.3, 0], ['pot', a + 0.25, 1], ['kettle', a - 0.2, 2], ['plate', a - 0.26, 3], ['cup', a + 0.3, 3], ['flask', a, 4]]) tag(w, id, t, levels[j] - 0.014, deep + 0.004)

  const b = rack(w, pitch, pitch, 'soap', levels, deep, top)
  for (const [j, keys] of ['lotos nyan lotos', 'nyan pemolux belizna', 'pemolux belizna troynoy', 'hozmylo zemlyanika detmylo', 'zhemchug troynoy vata'].entries()) row(b, levels[j], keys, 0.32)

  const c = rack(w, 2 * pitch, pitch, 'house', levels, deep, top)
  spread(c - half, c + half, 4, (t, i) => { w.rod(t, levels[0] + 0.12, 0.2, 0.086, 0.24, 0xcfe0dc); w.rod(t, levels[0] + 0.255, 0.2, 0.055, 0.03, 0xcfe0dc); w.rod(t, levels[0] + 0.28, 0.2, 0.058, 0.02, i % 2 ? 0xd9b25a : 0xe9e4d6) })
  spread(c - half, c + half, 4, (t, i) => { for (let k = 0; k < 2; k++) { const y = levels[1] + k * 0.135; w.rod(t, y + 0.064, 0.22, 0.082, 0.126, 0xd3d8d8); wrap(w, 'paint_' + ['white', 'red', 'green', 'blue'][(i + k) % 4], t, y + 0.016, 0.22, 0.0835, 0.1); w.rod(t, y + 0.13, 0.22, 0.078, 0.006, steel) } })
  spread(c - half, c + 0.06, 6, (t, i) => { for (let k = 0; k < 2 + i % 2; k++) { w.box(t, levels[2] + 0.052 + k * 0.105, 0.3, 0.064, 0.1, 0.064, 0xf4c93c); w.art('bulb', t, levels[2] + 0.052 + k * 0.105, 0.334, 0.064, 0.1, bright(1.1)) } })
  spread(c + 0.12, c + half, 6, (t, i) => { for (let k = 0; k < 2; k++) w.rod(t, levels[2] + 0.1, 0.2 + k * 0.1, 0.012, 0.2 - (i % 3) * 0.02, i % 4 ? 0xfbf6e4 : 0xd8443c) })
  row(c, levels[3], 'spichki chelny salfetki', 0.32)
  spread(c - half, c + half, 4, (t) => lantern(w, t, levels[4], 0.24))
  for (const [id, t, j] of [['lid', c - 0.22, 0], ['paint', c + 0.2, 1], ['bulb', c - 0.24, 2], ['candle', c + 0.3, 2], ['lamp', c, 4]]) tag(w, id, t, levels[j] - 0.014, deep + 0.004)

  const e = rack(w, 3 * pitch, pitch, 'school', levels, deep, top)
  tag(w, 'ball', e - half, levels[0] - 0.014, deep + 0.004)
  spread(e - half, e + half, 3, (t, i) => {
    if (i === 1) for (let k = 0; k < 4; k++) hoop(w, t, levels[0] + 0.03 + k * 0.045, 0.22, 0.1 - k * 0.018, 0.026, [0xc8403a, 0xe8b53a, 0x4f9a63, 0x2f75b8][k], { lie: 'flat' })
    // Rubber balls, one behind another.
    else for (const v of [0.12, 0.3]) {
      const [x, y, d] = w.at(t, levels[0], v)
      offered(kit, 'myach', [x, y, d], [0.16, 0.16, 0.16], () => { w.ball(t, levels[0] + 0.08, v, 0.079, 0.079, 0.079, 0xc8403a); w.rod(t, levels[0] + 0.08, v, 0.0797, 0.02, 0xf4e3a2, 0, 0.35) })
    }
  })
  spread(e - half, e + half, 2, (t, i) => {
    const y = levels[1], cab = i ? 0x2f75b8 : 0x4f9a63
    w.box(t, y + 0.055, 0.24, 0.38, 0.022, 0.13, ink)
    w.box(t + 0.13, y + 0.12, 0.24, 0.1, 0.12, 0.13, cab)
    w.box(t + 0.182, y + 0.14, 0.24, 0.004, 0.05, 0.1, 0xcfe3ea)
    for (const s of [-1, 1]) { w.box(t - 0.07, y + 0.105, 0.24 + s * 0.066, 0.25, 0.08, 0.01, 0xe8b53a); w.box(t - 0.07 + s * 0.125, y + 0.105, 0.24, 0.01, 0.08, 0.13, 0xe8b53a); for (const u of [-0.12, 0, 0.13]) w.rod(t + u, y + 0.036, 0.24 + s * 0.07, 0.034, 0.024, ink, PI / 2) }
  })
  spread(e - half, e + 0.14, 7, (t, i) => { w.box(t, levels[2] + 0.11, 0.24, 0.024 + (i % 3) * 0.006, 0.21 + (i % 2) * 0.02, 0.16, [0xb5302a, 0x2f5f9e, 0x3f7a55, 0xe0a02f, 0x7a3a5a][i % 5]) })
  for (const u of [0.24, 0.36]) w.art('book', e + u, levels[2] + 0.115, 0.3 - u * 0.1, 0.16, 0.207, bright(1.1))
  row(e, levels[3], 'tetrad znak tetrad', 0.32)
  spread(e - half, e + half, 4, (t, i) => { w.rod(t, levels[4] + 0.05, 0.25, 0.04, 0.1, [0x2f75b8, 0xc8403a, 0x4f9a63, 0xe8b53a][i]); for (let k = 0; k < 6; k++) w.rod(t + 0.02 * cos(k), levels[4] + 0.13, 0.25 + 0.02 * sin(k), 0.0045, 0.13, [0xc8403a, 0xe8b53a, 0x4f9a63, 0x2f75b8, 0x7a4a2c, 0xe07fae][k], 0.14 * sin(k * 2), 0.14 * cos(k * 2)) })
}

// Tools on a pegboard over boxes of nails, then everything for the garden.
function toolWall(kit) {
  const { box } = kit, w = against(kit, room.left, tools.front, 1, 0), all = tools.back - tools.front, deep = tools.right - tools.left, mid = 2.42
  w.box(mid / 2, 1.5, 0.02, mid - 0.04, 1.24, 0.02, lit(0xe9dcc0, 1.2))
  for (let i = 0; i < 24; i++) for (let j = 0; j < 12; j++) w.box(0.07 + i * 0.1, 0.95 + j * 0.1, 0.031, 0.008, 0.008, 0.003, 0x8a7a60)
  for (const [id, l, long] of [['tools', 0, mid], ['garden', mid, all - mid]]) { w.box(l + long / 2, 2.24, 0.04, 1.32, 0.23, 0.05, dark); w.art('head_' + id, l + long / 2, 2.24, 0.068, 1.28, 0.202, bright(1.05)) }
  // Saws, axes, hammers, pliers, coils of rope and padlocks.
  for (const [i, y] of [2, 1.84, 1.68].entries()) { w.art('saw', 0.36, y, 0.055, 0.46, 0.12, bright(1.1)); w.box(0.1, y, 0.056, 0.1, 0.12, 0.022, cycle([0xc8403a, 0x2f75b8, 0xe8b53a], i)) }
  spread(0.7, 1.32, 3, (t, i) => { w.box(t, 1.76, 0.07, 0.026, 0.46, 0.02, honey, 0, 0.05); w.box(t + 0.04, 1.96, 0.07, 0.15, 0.07, 0.022, i === 1 ? 0xb5302a : iron); w.box(t + 0.112, 1.96, 0.07, 0.014, 0.12, 0.012, 0xdfe4e6) })
  spread(1.4, 2.34, 5, (t, i) => { w.box(t, 1.84, 0.065, 0.02, 0.27, 0.018, i % 2 ? honey : 0xc8403a); w.box(t, 1.975, 0.065, 0.1, 0.032, 0.03, iron) })
  spread(0.12, 1.0, 5, (t, i) => { for (const s of [-1, 1]) { w.box(t + s * 0.018, 1.3, 0.055, 0.013, 0.15, 0.014, cycle([0xc8403a, 0x2f75b8, 0xe8b53a], i), 0, s * 0.13); w.box(t + s * 0.007, 1.41, 0.055, 0.014, 0.07, 0.014, steel, 0, s * 0.08) } })
  for (let k = 0; k < 4; k++) hoop(w, 1.2, 1.36 + 0.004 * k, 0.05 + k * 0.016, 0.105, 0.0085, 0xe6d9b4)
  // The long one has knots for climbing.
  offered(kit, ropeId, w.at(1.52, 1.35, 0.09), [0.1, 0.34, 0.3], () => {
    for (let k = 0; k < 7; k++) {
      const t = 1.52 + 0.012 * sin(k * 2.4), y = 1.36 + 0.01 * cos(k * 1.7), v = 0.05 + k * 0.013
      hoop(w, t, y, v, 0.128, 0.0075, k % 3 ? 0xc8452c : 0xb83e28)
      for (let i = 0; i < 3; i++) w.ball(t + 0.128 * sin(k * 1.3 + i * 2.1), y + 0.128 * cos(k * 1.3 + i * 2.1), v, 0.014, 0.014, 0.014, 0xd2543a)
    }
    w.box(1.52, 1.488, 0.09, 0.05, 0.07, 0.12, 0xb83e28)
  }, { open: true })
  spread(1.8, 2.34, 4, (t, i) => { w.box(t, 1.36, 0.06, 0.06, 0.055, 0.024, i % 2 ? 0xc9a24d : iron); hoop(w, t, 1.388, 0.06, 0.02, 0.005, steel, { from: -PI / 2, to: PI / 2 }) })
  spread(1.72, 2.34, 3, (t, i) => { for (const s of [-1, 1]) w.ball(t + s * 0.04, 1.62, 0.06, 0.036, 0.075, 0.014, i % 2 ? 0x8fb7c0 : 0xf0ead8, 0, s * 0.1) })
  for (const [id, t, y] of [['axe', 1, 1.46], ['rope', 1.2, 1.2], ['knots', 1.52, 1.175], ['glove', 2.03, 1.5]]) tag(w, id, t, y, 0.05)
  // A bench of nail boxes, with paint cans underneath.
  w.box(mid / 2, 0.8, deep / 2, mid - 0.04, 0.04, deep - 0.02, honey)
  w.box(mid / 2, 0.24, deep / 2, mid - 0.08, 0.03, deep - 0.06, honey)
  for (const t of [0.04, mid / 2, mid - 0.04]) for (const v of [0.05, deep - 0.05]) w.box(t, 0.4, v, 0.05, 0.8, 0.05, wood)
  spread(0.06, mid - 0.06, 7, (t, i) => {
    for (const s of [-1, 1]) { w.box(t + s * 0.15, 0.87, deep / 2, 0.016, 0.1, deep - 0.08, wood); w.box(t, 0.87, deep / 2 + s * (deep / 2 - 0.045), 0.3, 0.1, 0.016, wood) }
    w.box(t, 0.86, deep / 2, 0.29, 0.05, deep - 0.1, cycle([0x8a9092, 0x6b7173, 0xb59a5a, 0x5b6063], i))
    for (let k = 0; k < 16; k++) w.rod(t + 0.11 * sin(k * 2.4), 0.892, deep / 2 + 0.13 * cos(k * 3.7), 0.0035 + (i % 3) * 0.0015, 0.06, k % 3 ? 0xb9bfc1 : 0x7b8285, PI / 2 + 0.3 * sin(k), 0.9 * sin(k * 5))
  })
  spread(0.1, mid - 0.1, 9, (t, i) => { w.rod(t, 0.335, 0.26, 0.095, 0.16, 0xd3d8d8); wrap(w, 'paint_' + ['green', 'white', 'blue', 'red'][i % 4], t, 0.285, 0.26, 0.0965, 0.11); w.rod(t, 0.418, 0.26, 0.09, 0.008, steel); w.rod(t, 0.43, 0.26, 0.05, 0.016, ink) })
  kit.shop.wall(room.left + deep / 2, 0.45, tools.front + mid / 2, deep, 0.9, mid)

  // Spades, rakes and hoes lean against the wall in a low frame.
  const l = mid + 0.12, r = mid + 1.3
  for (const v of [0.12, 0.42]) w.box((l + r) / 2, 0.42, v, r - l, 0.04, 0.03, wood)
  for (const t of [l, r]) { w.box(t, 0.22, 0.27, 0.04, 0.44, 0.34, wood) }
  spread(l + 0.04, r - 0.04, 8, (t, i) => {
    const v = 0.24 + (i % 2) * 0.08, lean = 0.1, back = y => v - (y - 0.3) * lean
    w.rod(t, 0.95, back(0.95), 0.0145, 1.42, i % 3 ? honey : 0xb5824c, -lean)
    if (i % 3 === 0) { w.box(t, 0.17, back(0.17), 0.2, 0.27, 0.012, iron, -lean); w.box(t, 1.67, back(1.67), 0.13, 0.026, 0.026, 0xb5302a) }
    else if (i % 3 === 1) { w.box(t, 0.16, back(0.16), 0.3, 0.026, 0.02, 0x3f7a55); for (let k = 0; k < 9; k++) w.box(t - 0.136 + k * 0.034, 0.1, back(0.1) + 0.02, 0.008, 0.1, 0.008, 0x3f7a55) }
    else { w.box(t, 0.14, back(0.14) + 0.04, 0.16, 0.012, 0.1, steel, 0.5); w.rod(t, 0.2, back(0.2), 0.016, 0.1, iron) }
  })
  tag(w, 'spade', l + 0.3, 0.42, 0.44)
  tag(w, 'rake', r - 0.3, 0.42, 0.44)
  // Coils of hose hang over the watering cans, next to packets of seeds.
  const s = mid + 1.42
  for (const [n, t] of [s + 0.22, s + 0.68].entries()) {
    for (let k = 0; k < 5; k++) hoop(w, t, 1.76, 0.05 + k * 0.022, 0.17 + 0.008 * (k % 2), 0.0115, n ? 0x2f75b8 : 0x4f8f45)
    w.box(t, 1.95, 0.09, 0.05, 0.03, 0.16, iron)
  }
  tag(w, 'hose', s + 0.45, 1.52, 0.03)
  w.box(s + 0.5, 1.14, 0.05, 0.98, 0.6, 0.02, lit(0xe9dcc0, 1.15))
  for (const [j, y] of [1.28, 0.99].entries()) {
    w.box(s + 0.5, y - 0.105, 0.09, 0.96, 0.03, 0.07, wood)
    spread(s + 0.03, s + 0.97, 8, (t, i) => { for (let k = 0; k < 3; k++) w.art('seed_' + (i + j * 3) % 8, t, y + k * 0.008, 0.115 - k * 0.018, 0.1, 0.139, bright(k ? 0.8 : 1.12)) })
  }
  tag(w, 'seed', s + 0.5, 0.86, 0.13)
  spread(s, s + 1, 3, (t, i) => wateringCan(w, t - 0.07, 0.02, 0.26, [0x4f9a63, zinc, 0x2f75b8][i]))
  tag(w, 'can', s + 0.5, 0.38, 0.03)
  box(room.left + 0.24, 0.01, tools.front + s + 0.5, 0.46, 0.02, 1.02, dark)
}

// Buckets, tubs, boots, snow sliders and fishing rods under the covered window.
function underWindow(kit) {
  const w = against(kit, wall.left, room.front, 0, 1), l = wall.left - yard.right, r = wall.left - yard.left, deep = yard.back - yard.front, high = 0.3, low = covered[0].low
  w.box((l + r) / 2, high / 2, 0.17, r - l, high, 0.34, wood)
  w.box((l + r) / 2, high + 0.012, 0.17, r - l + 0.02, 0.024, 0.36, honey)
  w.box((l + r) / 2, 0.02, deep / 2 + 0.17, r - l, 0.04, deep - 0.34, honey)
  // From the right: rods in a bin, snow sliders, buckets, basins, tubs, boots.
  w.rod(l + 0.17, 0.27, 0.52, 0.13, 0.46, 0x6f7f86)
  for (const y of [0.06, 0.48]) w.rod(l + 0.17, y, 0.52, 0.136, 0.025, 0x55636a)
  for (let i = 0; i < 5; i++) { const a = i * 1.26, t = l + 0.17 + 0.07 * sin(a), v = 0.52 + 0.07 * cos(a); w.rod(t, 1.15, v, 0.007, 2.1, cycle([0xc79a52, 0x8a5a34, 0xd2ab63], i), 0.03 * cos(a), -0.03 * sin(a)); w.rod(t, 0.62, v, 0.013, 0.26, 0xb88a5a); w.rod(t, 2.15, v, 0.006, 0.03, 0xc8403a) }
  tag(w, 'rod', l + 0.17, 0.3, 0.654)
  offered(kit, 'udochka', w.at(l + 0.17, 0.36, 0.6), [0.13, 1.06, 0.13], () => foldedRod(w, l + 0.17, 0.36, 0.6), { open: true })
  offered(kit, 'ledyanka', w.at(l + 0.6, high + 0.26, 0.05), [0.4, 0.58, 0.1], () => sliders(w, l + 0.6, high + 0.26, 0.05), { open: true })
  tag(w, 'slider', l + 0.6, high + 0.17, 0.05)
  spread(l + 0.86, l + 1.92, 3, (t, i) => { pail(w, t, high + 0.024, 0.17, [colors[0], 0x4f9a63, zinc][i], 1.05, 3 - i % 2); pail(w, t + 0.02, 0.04, 0.54, [0x2f75b8, zinc, colors[0]][i], 1.1, 2) })
  tag(w, 'pail', l + 1.4, 0.24, 0.35)
  basin(w, l + 2.2, high + 0.024, 0.19, colors[0], 0.95, 5)
  // A zinc tank with a lid, and a wash tub leaning on the wall above it.
  w.rod(l + 2.2, 0.25, 0.53, 0.18, 0.42, zinc); w.rod(l + 2.2, 0.47, 0.53, 0.186, 0.02, 0x9aa3a5); w.ball(l + 2.2, 0.475, 0.53, 0.175, 0.035, 0.175, zinc); handle(w, l + 2.2, 0.5, 0.53, 0.035, 0x5b6468)
  for (const h of [0.14, 0.36]) w.rod(l + 2.2, h, 0.53, 0.183, 0.012, 0x9aa3a5)
  tag(w, 'tub', l + 2.2, 0.26, 0.716)
  tag(w, 'basin', l + 2.2, high - 0.05, 0.35)
  spread(l + 2.44, r - 0.04, 4, (t, i) => { pair(w, t, 0.04, 0.52, [rubber, 0x3f6a4a, 0x2f4f86, rubber][i], 0.27); pair(w, t, high + 0.024, 0.15, [0x8d877c, 0x5b554d, 0xb3aca0, 0x6d675f][i], 0.3, true) })
  tag(w, 'boots', l + 2.75, 0.13, 0.7)
  tag(w, 'valenki', l + 2.98, high - 0.05, 0.35)
  // Galoshes and slippers on the sill.
  const sill = wall.left - (covered[0].left + covered[0].right) / 2
  spread(sill - 0.7, sill + 0.7, 4, (t, i) => { for (const s of [-1, 1]) { w.ball(t + s * 0.05, low + 0.012, 0.1, 0.04, 0.032, 0.085, i % 2 ? 0x8d3b36 : ink); w.ball(t + s * 0.05, low + 0.032, 0.066, 0.027, 0.014, 0.034, i % 2 ? 0xe9d9b0 : 0xb5302a) } })
}

// Oilcloth on rolls, with towels, socks and gloves underneath.
function linen(kit) {
  const { box } = kit, w = against(kit, wall.left, cloth.back, -1, 0), all = cloth.back - cloth.front, deep = cloth.right - cloth.left, top = 2.05
  for (const t of [0.02, all - 0.02]) w.box(t, top / 2, deep / 2, 0.04, top, deep, wood)
  for (const y of [0.3, 0.72]) w.box(all / 2, y - 0.012, deep / 2, all - 0.05, 0.024, deep - 0.01, honey)
  w.box(all / 2, 0.07, deep / 2, all - 0.05, 0.14, deep - 0.05, wood)
  w.box(all / 2, 1.06, 0.012, all, 2.0, 0.02, lit(0xefe3c6, 1.15))
  w.box(all / 2, top + 0.1, deep - 0.04, 1.36, 0.21, 0.05, dark)
  w.art('head_linen', all / 2, top + 0.1, deep - 0.012, 1.32, 0.208)
  const prints = ['daisies', 'check', 'leaves', 'plaid']
  for (const [n, id] of prints.entries()) {
    const t = (n + 0.5) * (all - 0.08) / 4 + 0.04, wide = (all - 0.08) / 4 - 0.05, y = n % 2 ? 1.78 : 1.86, v = 0.27, r = 0.075, { map, uv } = w.crop(id)
    w.rod(t, y, v, 0.018, wide + 0.05, dark, 0, PI / 2)
    // Cloth comes over the roll and hangs down in front, repeated every 0.27 m.
    const rows = [], drop = 0.82
    for (let k = 0; k <= 10; k++) { const a = -2.6 + k * 0.417; rows.push([y + r * cos(a), v + r * sin(a)]) }
    for (const part of [0, 1]) {
      const c = t - wide / 2 + part * wide / 2, e = c + wide / 2
      w.cloth({ map, uv }, rows.map(([h, o]) => [[c, h, o], [e, h, o]]), bright(1.12))
      for (let k = 0; k < 3; k++) w.cloth({ map, uv }, [0, 1].map(j => { const h = y - (k + j) * drop / 3; return [[c, h, v + r], [(c + e) / 2, h, v + r + 0.006 * sin(h * 9 + n)], [e, h, v + r]] }), bright(1.12))
    }
  }
  for (let n = 0; n < 4; n++) tag(w, 'oilcloth', (n + 0.5) * (all - 0.08) / 4 + 0.04, 0.98 + (n % 2 ? 0 : 0.08) - 0.05, 0.36)
  spread(0.06, all - 0.06, 6, (t, i) => { for (let k = 0; k < 4 - i % 2; k++) { w.box(t, 0.3 + 0.032 + k * 0.06, 0.24, 0.3, 0.054, 0.34, cycle([0xe9e4d6, 0x7fb6c9, 0xe8b53a, 0xd98a8a, 0x8fb58a], i + k * 2)); w.box(t, 0.3 + 0.032 + k * 0.06, 0.412, 0.3, 0.014, 0.003, cycle([0xc8403a, 0xf6f5ee, 0x2f75b8], i + k)) } })
  spread(0.06, all - 0.06, 9, (t, i) => { for (let k = 0; k < 3; k++) { w.box(t, 0.72 + 0.02 + k * 0.036, 0.26, 0.17, 0.032, 0.26, cycle([0x5b6468, 0xb8443a, 0x3f7a55, 0xe6dfcc, 0x3a4c78], i + k)); w.box(t, 0.72 + 0.02 + k * 0.036, 0.392, 0.17, 0.01, 0.003, 0xf6f5ee) } })
  for (const [id, t, y] of [['towel', 0.7, 0.285], ['towel', 1.7, 0.285], ['sock', 0.6, 0.705], ['sock', 1.6, 0.705]]) tag(w, id, t, y, deep + 0.004)
  // The end of the racks by the arch carries brooms.
  for (let k = 0; k < 3; k++) {
    const d = cloth.front - 0.02, x = cloth.right - 0.1 - k * 0.15
    box(x, 0.98, d - 0.05, 0.024, 1.2, 0.024, honey)
    box(x, 0.24, d - 0.05, 0.1, 0.34, 0.06, 0xd9b25a)
    for (const y of [0.16, 0.36]) box(x, y, d - 0.05, 0.106, 0.014, 0.064, 0xb5302a)
  }
}

// A table in the middle: pans, tubs of enamel and pots of flowers.
function middleTable(kit) {
  const { box, cylinder, produce } = kit, { left, right, front, back } = table, x = (left + right) / 2, d = (front + back) / 2, wide = right - left, long = back - front, top = 0.74
  for (const u of [left + 0.07, right - 0.07]) for (const v of [front + 0.07, d, back - 0.07]) box(u, top / 2, v, 0.06, top, 0.06, wood)
  box(x, top - 0.02, d, wide, 0.04, long, honey)
  box(x, 0.2, d, wide - 0.1, 0.026, long - 0.1, honey)
  // A step along the middle lifts the inner row.
  box(x, top + 0.1, d, 0.34, 0.2, long - 0.5, wood)
  kit.shop.wall(x, top / 2, d, wide, top, long)
  for (const s of [-1, 1]) {
    const w = against(kit, x, s > 0 ? front : back, s, 0), edge = wide / 2
    spread(0.12, long - 0.12, 6, (t, i) => {
      const v = edge - 0.15, k = i + (s > 0 ? 0 : 3)
      if (k % 3 === 0) kettle(w, t - 0.03, top, v, cycle([0xc8403a, 0x2f75b8, colors[0]], k), k % 2 ? 'flowers' : null, 0.95)
      else if (k % 3 === 1) pot(w, t, top, v, 0.95, cycle([colors[0], 0x7fb6c9], k), k % 2 ? 'berries' : 'flowers')
      else {
        // Cast-iron pans, one inside another.
        for (let n = 0; n < 3; n++) w.rod(t, top + 0.022 + n * 0.02, v, 0.125 - n * 0.016, 0.04, n % 2 ? 0x34383a : 0x26292b)
        w.box(t + 0.19, top + 0.04, v, 0.15, 0.018, 0.028, 0x26292b)
      }
    })
    for (const [id, t] of [['kettle', 0.35], ['pot', 0.95], ['pot', 1.65]]) tag(w, id, t, top - 0.02, edge + 0.004)
    spread(0.2, long - 0.2, 4, (t, i) => (i + (s > 0 ? 0 : 1)) % 2 ? basin(w, t, 0.215, edge - 0.27, cycle([0xc8403a, 0x7fb6c9, 0x4f9a63], i), 0.95, 3) : pail(w, t, 0.215, edge - 0.24, cycle([zinc, colors[0]], i), 1, 2))
  }
  // Clay pots along the step, some of them already planted.
  for (let i = 0; i < 6; i++) {
    const v = front + 0.42 + i * (long - 0.84) / 5, y = top + 0.2
    for (const [h, r] of [[0.03, 0.062], [0.08, 0.072]]) cylinder(x, y + h, v, r, 0.056, 0xc06a3e)
    cylinder(x, y + 0.118, v, 0.084, 0.026, 0xcd7a4c)
    cylinder(x, y + 0.132, v, 0.072, 0.004, 0x4a3426)
    if (i % 2) for (let k = 0; k < 9; k++) blade({ sheet: kit.sheet, print: kit.print }, [x, y + 0.13, v], k * 2.4, 0.2 + 0.04 * (k % 3), 0.022, { rise: 1.1, droop: 0.7, color: k % 2 ? 0x4c8a3f : 0x5f9a4a, rows: 4 })
    else if (i === 2) for (let k = 0; k < 7; k++) { produce(x + 0.05 * sin(k * 0.9), y + 0.2 + 0.03 * (k % 2), v + 0.05 * cos(k * 0.9), 0.036, 0.03, 0.036, 0x4c8a3f); if (k % 2) produce(x + 0.055 * sin(k * 0.9), y + 0.26, v + 0.055 * cos(k * 0.9), 0.024, 0.022, 0.024, 0xd8443c) }
  }
}

export function household(kit) {
  backRacks(kit)
  toolWall(kit)
  underWindow(kit)
  linen(kit)
  middleTable(kit)
}
