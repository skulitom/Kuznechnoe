import * as T from 'three'
import { aisle, counter, entry, freezer, height, opening, radiator, reach, room, seller, shelf, staffDoor, table, windows, wings } from './everestPlan.js'
import { cards } from './everestPrint.js'
import { geranium, foldedRod, offered } from './grocerStock.js'
import { loaf, loafSize } from './loaves.js'
import { bright, cycle, faces, pierced, side as against, spread } from './shopKit.js'
import { pastry, shopkeeper } from './sunStock.js'
import { rubberBall } from './umkaStock.js'

const { PI, sin, cos, max, floor } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.3) => new T.Color(color).multiplyScalar(k)
const plaster = lit(0xf4efe2, 1.28), paint = lit(0xa9cdd0, 1.26), band = 0x4f8a9c, trim = lit(0xf6f3ea, 1.2)
const pine = 0xdcb071, oak = 0xb98148, dark = 0x6f4a30, blue = 0x2f6f9f, white = lit(0xf7f7f2, 1.2), steel = 0xb4b8b6, ink = 0x2b2f35
const pale = lit(0x5f9cc4, 1.15)
const long = room.back - room.front, wide = room.right - room.left

// Each bay of the wall shelves, lowest shelf first, read from left to right.
export const stock = {
  sweets: ['sushki korovka klyuchik barbaris', 'mishka belochka shapochka karakum', 'ptichka zefir pryanik', 'alenka babaev vdohnov limon', 'halva gematogen limon halva'],
  tea: ['beseda nuri krasnodar maisky', 'slon tea36 ivan slon', 'indian pele nescafe indian', 'yarlyk tsikory jockey yachmen', 'rafinad kisel rafinad'],
  bread: ['muka manka gerkules muka', null, null, null, 'palochki kartofel kirieshki'],
  home: ['lotos nyan pemolux belizna', 'chelny salfetki vata', 'hozmylo detmylo zemlyanika spichki', 'zhemchug troynoy znak', 'tetrad lotos tetrad'],
  tins: ['ogurtsy lecho kabachok ogurtsy', 'goroshek kukuruza tushonka vetchina', 'tushonka turist tushonka goroshek', 'sgush varenka kakao sgush'],
  fish: ['kabachok ogurtsy lecho', 'shproty kilka saira shproty', 'kapusta tresk shproty saira', 'ikra ikorka kapusta kilka'],
  grocery: ['grechka ris grechka ris', 'gerkules manka muka gerkules', 'sol soda kisel sol soda', 'gorchitsa hren provansal'],
  pasta: ['makfa shebek perya makfa', 'zlato oleina sloboda', 'rollton bigbon doshirak kurochka', 'mayonez ketchup provansal'],
  water: ['istochnik polustrovo nikola ochakovo', 'borjomi narzan ess17 ess4', 'polustrovo ochakovo nikola istochnik'],
  drinks: ['nikola ochakovo istochnik nikola', 'buratino kremsoda sayany buratino', 'pepsi buratino pepsi kremsoda', 'sayany kremsoda buratino pepsi'],
  snacks: ['kartofel palochki kartofel', 'semechki kirieshki semechki', 'sushki pryanik sushki', 'kirieshki kartofel palochki', 'gematogen halva alenka'],
}
const five = [0.56, 0.9, 1.24, 1.58, 1.92], four = five.slice(0, 4), tall = [0.56, 0.98, 1.4, 1.82], low = [0.56, 1, 1.45]
// What the glass counters hold, on the lower and the upper shelf.
export const cases = {
  sweets: ['ptichka zefir pryanik ptichka zefir', 'alenka babaev vdohnov limon gematogen halva alenka'],
  deli: ['doktor servelat lyubit molochnaya sosiski', 'prosto domik smetana tvorog yantar druzhba syrok', 'rossiysky gollandsky kosichka'],
  quick: ['doshirak rollton bigbon kurochka', 'druzhba volna gematogen halva'],
}
export const flavours = [
  [['kopeek', 'lakomka', 'leningrad', 'stakan'], ['vafli', 'lasunka', 'sovcup', 'fruktovoe']],
  [['lasunka', 'stakan', 'vafli', 'sovcup'], ['leningrad', 'fruktovoe', 'kopeek', 'lakomka']],
]

function shellOfRoom({ box, panel, print, produce, cylinder }, floorMap) {
  const { left, right, front, back } = room, mid = (left + right) / 2, deep = (front + back) / 2
  panel(floorMap, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], [0, 0, 1, 1], bright(1.85))
  box((opening.left + opening.right) / 2, -0.012, 0.13, opening.right - opening.left, 0.034, 0.3, 0x7a5a40)
  print.glow([[left, height, front], [right, height, front], [right, height, back], [left, height, back]], 0xdcdad0)
  for (let d = front + 1.18; d < back; d += 1.18) box(mid, height - 0.008, d, wide, 0.018, 0.04, 0xe9e6dc)
  for (const x of [left + 2.9, right - 2.9]) box(x, height - 0.009, deep, 0.04, 0.018, long, 0xe9e6dc)
  // Oil paint to shoulder height, whitewash above it.
  const gaps = [{ ...opening, sill: 0 }, ...windows]
  const coats = [[0, 0.1, 0x6f8f96, 0.02], [0.1, 1.46, paint, 0], [1.46, 1.5, band, 0.004], [1.5, height, plaster, 0]]
  for (const [lo, hi, color, out] of coats) {
    const cut = gaps.filter(g => g.sill < hi && g.top > lo).map(g => ({ ...g, sill: max(lo, g.sill), top: Math.min(hi, g.top) }))
    pierced(left, right, lo, hi, cut, (l, r, a, b) => box((l + r) / 2, (a + b) / 2, front - 0.02 + out / 2, r - l, b - a, 0.04 + out, color))
    for (const [x, s] of [[left, -1], [right, 1]]) box(x + s * (0.05 - out / 2), (lo + hi) / 2, deep, 0.1 + out, hi - lo, long + 0.1, color)
    box(mid, (lo + hi) / 2, back + 0.05 - out / 2, wide, hi - lo, 0.1 + out, color)
  }
  for (const { left: l, right: r, top, sill = 0 } of gaps) {
    for (const x of [l - 0.035, r + 0.035]) box(x, (sill + top) / 2, front + 0.01, 0.07, top - sill, 0.024, trim)
    box((l + r) / 2, top + 0.035, front + 0.01, r - l + 0.14, 0.07, 0.024, trim)
    if (sill) box((l + r) / 2, sill - 0.02, front + 0.05, r - l + 0.2, 0.04, 0.2, white)
  }
  // Fluorescent tubes in three rows.
  for (const x of [3.4, 5.85, 8.3]) for (const d of [1.9, 4.7, 7.5, 9.9]) {
    const y = height - 0.12, a = 0.055, b = 0.61
    box(x, height - 0.055, d, 0.15, 0.09, 1.28, 0xdcddd6)
    print.glow([[x - a, y, d - b], [x + a, y, d - b], [x + a, y, d + b], [x - a, y, d + b]])
    for (const s of [-1, 1]) {
      print.glow([[x + s * a, y, d - b], [x + s * a, y, d + b], [x + s * a, y + 0.03, d + b], [x + s * a, y + 0.03, d - b]])
      print.glow([[x - a, y, d + s * b], [x + a, y, d + s * b], [x + a, y + 0.03, d + s * b], [x - a, y + 0.03, d + s * b]])
    }
  }
  geranium({ produce, cylinder }, windows[1].left + 0.36, windows[1].sill, front + 0.05, 0.8)
  geranium({ produce, cylinder }, windows[1].right - 0.34, windows[1].sill, front + 0.05, 0.66)
}

// Cupboards below, open shelves above and a painted name over every bay.
function bays(kit, w, pitch, list) {
  const { classics } = kit
  for (const [i, { id, levels, top }] of list.entries()) {
    const t = (i + 0.5) * pitch, inner = pitch - 0.05
    w.box(t, 0.27, shelf / 2 - 0.02, pitch - 0.01, 0.54, shelf - 0.05, oak)
    for (const s of [-1, 1]) {
      w.box(t + s * pitch / 4, 0.29, shelf - 0.04, pitch / 2 - 0.05, 0.42, 0.02, pine)
      w.box(t + s * 0.07, 0.4, shelf - 0.02, 0.02, 0.1, 0.02, ink)
    }
    w.box(t, (0.54 + top) / 2, 0.012, pitch, top - 0.54, 0.024, lit(0xe6d2ae, 1.15))
    for (const s of [-1, 1]) w.box(t + s * (pitch / 2 - 0.014), (0.54 + top) / 2, shelf / 2, 0.028, top - 0.54, shelf - 0.02, pine)
    for (const y of [...levels, top]) w.box(t, y - 0.012, shelf / 2, inner, 0.024, shelf - 0.02, pine)
    w.box(t, top + 0.105, shelf - 0.05, pitch - 0.01, 0.21, 0.06, dark)
    w.art('head_' + id, t, top + 0.105, shelf - 0.017, pitch - 0.05, 0.19)
    for (const [j, y] of levels.entries()) {
      const keys = stock[id]?.[j]
      if (!keys) continue
      const [x, , d] = w.at(t, y, 0.03)
      classics.row({ keys: keys.split(' '), x, y, d, nx: w.nx, nd: w.nd, length: inner - 0.02, front: shelf - 0.06, room: (levels[j + 1] ?? top) - y - 0.03 })
    }
  }
}
const named = (id, levels = five, top = 2.26) => ({ id, levels, top })

function breadShelves(kit, w, t, pitch) {
  for (const [j, kinds] of [['darnitsky', 'kirpich'], ['borodinsky', 'nareznoy'], ['bublik', 'darnitsky']].entries()) {
    const y = five[j + 1], n = 5
    w.box(t, y + 0.035, shelf - 0.02, pitch - 0.06, 0.07, 0.016, oak)
    for (let i = 0; i < n; i++) {
      const kind = kinds[i < 3 ? 0 : 1], a = t + (i - (n - 1) / 2) * (pitch - 0.1) / n
      for (let k = 0; k < 2; k++) {
        if ((i * 3 + j * 5 + k) % 9 === 4) continue
        const v = shelf - 0.12 - k * 0.17, [x, , d] = w.at(a, y, v), baked = 0.9 + ((i * 7 + k * 3 + j) % 5) * 0.045
        // The loaves lie along the wall, end to end.
        const turned = { ...kit, box: (u, h, z, p, q, r, c, ...more) => kit.box(x + (z - d), h, d + (u - x), r, q, p, c, ...more), produce: (u, h, z, p, q, r, c) => kit.produce(x + (z - d), h, d + (u - x), r, q, p, c) }
        const [p, q, r] = loafSize[kind]
        offered(kit, kind, [x, y + 0.012, d], [r, q, p], () => loaf(turned, kind, x, y + 0.012, d, baked), { open: true })
      }
    }
    for (const [i, kind] of kinds.entries()) {
      const [x, , d] = w.at(t + (i ? 0.3 : -0.24) * pitch, y, shelf - 0.01)
      kit.classics.ticket(kind, x, y + 0.035, d, 0.17, 0.056, w.nx, w.nd)
    }
  }
}

// Swimming rings, balls and the rest. t, y and v as for the wall they hang on.
function ring(w, t, y, v, R, r, id) {
  w.cloth(w.crop(id), Array.from({ length: 11 }, (_, j) => Array.from({ length: 29 }, (_, i) => {
    const b = j * 2 * PI / 10, a = i * 2 * PI / 28, k = R + r * cos(b)
    return [t + k * sin(a), y + k * cos(a), v + r * sin(b)]
  })), bright(1.12))
  w.box(t + R * 0.72, y + R * 0.72, v + r * 1.02, 0.02, 0.02, 0.02, 0xf4f1e6)
}
function bucket(w, t, y, v, color, spade) {
  for (const [h, r] of [[0.025, 0.058], [0.07, 0.064], [0.115, 0.07]]) w.rod(t, y + h, v, r, 0.048, color)
  w.rod(t, y + 0.142, v, 0.077, 0.012, color)
  w.rod(t, y + 0.147, v, 0.064, 0.004, 0x3a4a52)
  w.box(t + 0.032, y + 0.19, v, 0.012, 0.16, 0.008, spade, 0.1, 0.22)
  w.ball(t + 0.052, y + 0.272, v + 0.01, 0.026, 0.034, 0.008, spade, 0.1, 0.22)
}
function hat(w, t, y, v, color, ribbon) {
  w.rod(t, y + 0.006, v, 0.155, 0.01, color)
  w.rod(t, y + 0.03, v, 0.087, 0.05, color)
  w.rod(t, y + 0.028, v, 0.0885, 0.024, ribbon)
  w.ball(t, y + 0.055, v, 0.086, 0.045, 0.086, color)
}
function dolphin(w, t, y, v) {
  const back = 0x3f86c0, belly = 0xf2f5f6
  w.ball(t, y, v, 0.34, 0.125, 0.125, back)
  w.ball(t + 0.04, y - 0.035, v, 0.3, 0.105, 0.115, belly)
  w.ball(t + 0.3, y + 0.03, v, 0.15, 0.115, 0.115, back, 0, -0.1)
  w.ball(t + 0.32, y - 0.012, v, 0.13, 0.085, 0.1, belly)
  w.ball(t + 0.46, y - 0.012, v, 0.085, 0.032, 0.045, back)
  w.ball(t - 0.34, y + 0.035, v, 0.2, 0.066, 0.06, back, 0, -0.32)
  w.ball(t - 0.54, y + 0.11, v, 0.06, 0.018, 0.17, back, 0, -0.5)
  w.ball(t - 0.03, y + 0.15, v, 0.07, 0.1, 0.022, back, 0, 0.5)
  for (const s of [-1, 1]) {
    w.ball(t + 0.12, y - 0.09, v + s * 0.13, 0.055, 0.016, 0.11, back, -s * 0.5, -0.3)
    w.ball(t + 0.34, y + 0.05, v + s * 0.1, 0.014, 0.016, 0.01, 0x14181d)
  }
}
function slippers(w, t, y, v, k) {
  for (const s of [-1, 1]) w.cloth(w.crop('slipper'), [[[t + s * 0.052 - 0.046 * s, y + 0.235, v - 0.06], [t + s * 0.052 + 0.046 * s, y + 0.235, v - 0.06]], [[t + s * 0.052 - 0.046 * s, y, v], [t + s * 0.052 + 0.046 * s, y, v]]], cycle([bright(1.15), bright(1.5, 0.85, 0.7), bright(1.1, 1.3, 0.8)], k))
}
function bottle(w, t, y, v, id, r, h, color) {
  w.rod(t, y + h / 2, v, r, h, color)
  w.rod(t, y + h + 0.012, v, r * 0.62, 0.024, 0xf6f3e8)
  w.cloth(w.crop(id), [h * 0.96, h * 0.04].map(k => Array.from({ length: 7 }, (_, i) => { const a = -1.2 + i * 0.4; return [t + (r + 0.001) * sin(a), y + k, v + (r + 0.001) * cos(a)] })), bright(1.12))
}

// Water pistols and soap bubbles on the pegs, and frisbees below them.
function pistol(w, t, y, v) {
  w.box(t, y + 0.03, v, 0.15, 0.04, 0.03, 0x3fbf6a)
  w.box(t + 0.02, y + 0.056, v, 0.1, 0.012, 0.018, 0x23804a)
  w.box(t + 0.05, y - 0.025, v, 0.032, 0.08, 0.026, 0x3fbf6a, 0, 0.16)
  w.box(t + 0.02, y + 0.03, v + 0.0005, 0.07, 0.024, 0.0312, 0x9fe0f2)
  w.rod(t - 0.09, y + 0.034, v, 0.0085, 0.04, 0xf07f2c, 0, PI / 2)
  w.rod(t + 0.062, y + 0.066, v, 0.0135, 0.016, 0xf07f2c)
}
function soap(w, t, y, v, color) {
  w.rod(t, y + 0.039, v, 0.023, 0.078, color)
  w.rod(t, y + 0.037, v, 0.0236, 0.016, 0xf6f3e6)
  w.rod(t, y + 0.089, v, 0.0165, 0.022, 0xf0c23a)
}
function beachBays(kit, w, pitch, first) {
  const sell = (id, t, y, v, size, lay) => offered(kit, id, w.at(t, y, v), size, lay, { angle: faces(w) })
  const a = (first + 0.5) * pitch, b = (first + 1.5) * pitch, half = pitch / 2 - 0.05
  const tag = (id, t, y) => w.art('tag_' + id, t, y - 0.014, shelf + 0.003, 0.13, 0.047)
  spread(a - half, a + half, 5, t => sell('myach', t, five[0], 0.24, [0.16, 0.16, 0.16], () => rubberBall(w, t, five[0], 0.24)))
  tag('ball', a - 0.3, five[0])
  const paints = [0xd8443c, 0x2f75b8, 0xf0b52e, 0x4f9a63, 0xe07fae, 0xef7f2c]
  spread(a - half, a + half, 6, (t, i) => bucket(w, t, five[1], 0.24 - (i % 2) * 0.05, paints[i], paints[(i + 2) % 6]))
  tag('bucket', a + 0.24, five[1])
  spread(a - half, a + half, 4, (t, i) => {
    for (let k = 0; k < 4 - (i % 2); k++) {
      const id = 'towel' + (i + k * 2) % 5, y = five[2] + 0.033 + k * 0.062
      w.box(t, y, 0.21, 0.31, 0.056, 0.3, [0xd9e2ea, 0xf2b63f, 0x2b93a6, 0xe8eee2, 0xe59ab4][(i + k * 2) % 5])
      w.art(id, t, y, 0.362, 0.31, 0.056, bright(1.1))
    }
  })
  tag('towel', a - 0.18, five[2])
  spread(a - half, a + 0.1, 3, (t, i) => slippers(w, t, five[3], 0.33, i))
  spread(a + 0.14, a + half, 5, (t, i) => { for (let k = 0; k < 2; k++) i < 3 ? bottle(w, t, five[3], 0.33 - k * 0.09, 'cream', 0.027, 0.13, 0xf7a62a) : bottle(w, t, five[3], 0.33 - k * 0.09, 'spray', 0.024, 0.16, 0x2f8a4c) })
  tag('slippers', a - 0.36, five[3])
  tag('cream', a + 0.3, five[3])
  spread(a - half, a + half, 4, (t, i) => { for (let k = 0; k < 2 + i % 2; k++) hat(w, t, five[4] + k * 0.03, 0.2, [0xe8cb8b, 0xf3ead2, 0xdfb878, 0xf0dcae][i], [0xc23a34, 0x2f66a8, 0x3d7a4c, 0x26262b][i]) })
  tag('hat', a + 0.2, five[4])

  // The lake bay: a pegboard of small things over charcoal and flasks.
  w.box(b, 1.56, 0.05, pitch - 0.06, 1.34, 0.02, lit(0xe9ddc2, 1.2))
  for (let i = 0; i < 15; i++) for (let j = 0; j < 13; j++) w.box(b + (i - 7) * 0.095, 0.96 + j * 0.1, 0.061, 0.008, 0.008, 0.003, 0x8a7a60)
  spread(b - half, b + half, 7, (t, i) => {
    w.rod(t, 1.6, 0.11, 0.004, 0.13, steel, PI / 2)
    if (i % 2) sell('puzyri', t, 1.42, 0.13, [0.06, 0.12, 0.06], () => soap(w, t, 1.42, 0.13, [0x4fb3e0, 0xe07fae, 0x7fc06a][i >> 1]))
    else sell('pistolet', t, 1.43, 0.12, [0.23, 0.17, 0.06], () => pistol(w, t, 1.5, 0.12))
  })
  for (const [j, y] of [2.08, 1.79].entries()) spread(b - half, b + half, 7, (t, i) => {
    if ((i * 5 + j * 3) % 17 === 9) return
    const id = cards[(i + j * 3) % cards.length]
    for (let k = 0; k < 3; k++) w.art(id, t, y, 0.09 + k * 0.022, 0.158, 0.215, bright(k === 2 ? 1.12 : 0.6))
    w.rod(t, y + 0.095, 0.11, 0.004, 0.13, steel, PI / 2)
  })
  // Sand moulds in nets, frisbees and two flasks.
  spread(b - half, b + 0.16, 4, (t, i) => {
    for (const [k, [u, h]] of [[-0.04, 0.02], [0.04, 0.03], [0, 0.08], [-0.03, 0.12], [0.035, 0.13]].entries()) w.ball(t + u, five[1] + 0.14 + h, 0.12, 0.036, 0.03, 0.04, paints[(i + k) % 6])
    w.art('set', t, five[1] + 0.215, 0.165, 0.17, 0.21, bright(1.2))
    w.rod(t, five[1] + 0.35, 0.12, 0.003, 0.08, 0xf4f1e6)
  })
  spread(b + 0.2, b + half, 2, (t, i) => { for (const back of [0, 1]) {
    const y = five[1] + 0.02 + 0.02 * back, v = 0.17 - 0.045 * back
    sell('tarelka', t, y, v, [0.23, 0.23, 0.035], () => {
      w.rod(t, y + 0.115, v, 0.115, 0.018, 0xf07f2c, PI / 2)
      w.rod(t, y + 0.115, v + 0.004, 0.098, 0.014, 0xf9c23a, PI / 2)
      w.rod(t, y + 0.115, v + 0.006, 0.088, 0.014, 0xf07f2c, PI / 2)
      w.rod(t, y + 0.115, v + 0.008, 0.045, 0.014, 0xf9c23a, PI / 2)
      w.rod(t, y + 0.115, v + 0.01, 0.032, 0.014, 0xf07f2c, PI / 2)
    })
  } })
  tag('set', b - 0.3, five[1])
  tag('frisbee', b + 0.42, five[1])
  spread(b - half, b + 0.24, 3, (t, i) => {
    w.box(t, five[0] + 0.15, 0.2, 0.25, 0.3, 0.16, 0xb98f5c, 0, 0.02 * (i - 1))
    w.art('coal', t, five[0] + 0.15, 0.284, 0.245, 0.3, bright(1.08))
  })
  spread(b + 0.28, b + half, 3, (t, i) => {
    w.rod(t, five[0] + 0.12, 0.26, 0.043, 0.24, [0x2f6f9f, 0xa53a32, 0x3f7a52][i])
    w.rod(t, five[0] + 0.263, 0.26, 0.034, 0.05, 0xd5d9d9)
  })
  tag('coal', b - 0.2, five[0])
  tag('flask', b + 0.5, five[0])
}

// What hangs at the near end of the right-hand counter, facing the door.
function beachEnd(kit) {
  const w = against(kit, room.right, reach + 0.05, 0, -1)
  // t runs right from the wall, so everything here has t below zero.
  const l = -(shelf + aisle), top = 2.62
  for (const t of [l + 0.02, -0.02]) w.box(t, top / 2 + 0.46, 0, 0.04, top - 0.92, 0.04, oak)
  for (let i = 0; i < 6; i++) w.box(l / 2, 1.1 + i * 0.3, 0, -l, 0.03, 0.02, oak)
  // A ribbed air mattress, hung by one end.
  w.cloth(w.crop('mattress'), Array.from({ length: 9 }, (_, j) => Array.from({ length: 29 }, (_, i) => {
    const s = i / 28, h = j / 8, bulge = 0.052 * Math.abs(sin(s * 7 * PI)) * (h === 0 || h === 1 ? 0.2 : 1)
    return [-0.6 + s * 0.52, 2.5 - h * 1.36, 0.05 + bulge + (h > 0.75 && h < 0.79 ? -0.02 : 0)]
  })), bright(1.12))
  w.art('tag_mattress', -0.34, 1.07, 0.06, 0.2, 0.073)
  ring(w, l + 0.3, 2.2, 0.1, 0.19, 0.075, 'ring0')
  ring(w, l + 0.3, 1.7, 0.1, 0.17, 0.07, 'ring1')
  ring(w, l + 0.3, 1.26, 0.1, 0.135, 0.058, 'ring3')
  ring(w, l + 0.06, 1.98, 0.17, 0.12, 0.05, 'ring2')
  w.art('tag_ring', l + 0.3, 1.02, 0.03, 0.2, 0.073)
  w.art('towel1', l - 0.29, 1.98, 0.02, 0.44, 0.62, bright(1.1))
  w.box(l - 0.29, 2.3, 0.01, 0.5, 0.02, 0.02, oak)
  for (const t of [l - 0.5, l - 0.08]) w.rod(t, 2.55, 0.01, 0.003, 0.5, steel)
}

// The cases and the serving boards stand on the same recessed kick plates.
function cupboard(w, l, r, deep, high, coat, inset) {
  const t = (l + r) / 2, long = r - l, n = max(1, Math.round(long / 0.78))
  const mid = (0.12 + high) / 2, h = high - 0.12 - (high > 0.6 ? 0.14 : 0.08)
  w.box(t, 0.06, deep / 2 - 0.02, long, 0.12, deep - 0.1, ink)
  w.box(t, mid, deep / 2, long, high - 0.12, deep, coat)
  w.box(t, 0.125, deep, long, 0.012, 0.009, lit(coat, 0.58))
  spread(l, r, n, u => {
    w.box(u, mid, deep + 0.004, long / n - 0.074, h + 0.016, 0.012, lit(coat, 0.55))
    w.box(u, mid, deep + 0.006, long / n - 0.09, h, 0.016, inset)
    w.box(u, mid - h / 2 - 0.003, deep + 0.01, long / n - 0.088, 0.006, 0.009, lit(inset, 1.45))
  })
  return n
}

// A glass case on a painted base. v runs from the seller to the customer.
export function showcase({ classics, glass, shop }, w, l, r, rows, { base = 0.46, top = 0.98, shelves = [0.5, 0.75], deep = counter, coat = blue, inset = pale } = {}) {
  const t = (l + r) / 2, long = r - l, foot = base - 0.016
  const n = cupboard(w, l, r, deep, foot, coat, inset)
  w.box(t, (base + top) / 2, 0.012, long, top - base, 0.02, white)
  const [x, , d] = w.at(t, 0, deep / 2), along = w.nx ? [deep, base, long] : [long, base, deep]
  shop.wall(x, base / 2, d, ...along)
  const post = (base + top) / 2
  for (const u of [l + 0.012, r - 0.012]) {
    for (const v of [0.02, deep - 0.012]) w.box(u, post, v, 0.024, top - base, 0.024, steel)
    w.box(u, top - 0.008, deep / 2, 0.024, 0.024, deep, steel)
    for (const y of shelves.slice(1)) w.box(u, y - 0.014, deep / 2, 0.023, 0.02, deep - 0.046, 0x849194)
  }
  for (let i = 1; i < n; i++) w.box(l + i * long / n, post, deep - 0.005, 0.014, top - base, 0.014, steel)
  for (const v of [0.014, deep - 0.01]) w.box(t, top - 0.008, v, long, 0.024, 0.028, steel)
  // Rubber glazing strip and the polished outer lip of the aluminium extrusion.
  w.box(t, top - 0.021, deep, long, 0.008, 0.006, 0x536667)
  w.box(t, top, deep + 0.004, long, 0.006, 0.004, white)
  w.box(t, foot - 0.007, deep, long, 0.016, 0.011, steel)
  // Leave the entire price card in front of its shelf. The upper one is
  // stepped back 9 cm and has a folded channel to hold the tickets.
  const sill = rows?.[0] ? shelves[0] : base + 0.025
  w.box(t, (foot + sill) / 2, (deep - 0.03) / 2, long, sill - foot, deep - 0.03, white)
  for (const [j, y] of shelves.entries()) {
    if (!j) continue
    const edge = deep - 0.122
    w.box(t, y - 0.006, (edge + 0.03) / 2, long - 0.04, 0.012, edge - 0.03, 0xd8e8e7)
    w.box(t, y - 0.006, edge, long - 0.04, 0.011, 0.006, 0x65938d)
    if (rows?.[j]) w.box(t, y - 0.031, edge - 0.002, long - 0.04, 0.042, 0.008, 0x98a9ad)
  }
  const sheet = pts => w.pane(glass, pts)
  sheet([[l, foot, deep], [r, foot, deep], [r, top, deep], [l, top, deep]])
  sheet([[l, top, 0], [r, top, 0], [r, top, deep], [l, top, deep]])
  for (const u of [l, r]) sheet([[u, base, 0], [u, base, deep], [u, top, deep], [u, top, 0]])
  for (const [j, y] of shelves.entries()) {
    if (!rows?.[j]) continue
    const [a, , b] = w.at(t, y, 0.03)
    classics.row({ keys: rows[j].split(' '), x: a, y, d: b, nx: w.nx, nd: w.nd, length: long - 0.08, front: j ? deep - 0.17 : deep - 0.08, room: (shelves[j + 1] ?? top) - y - 0.03, deep: 2 })
  }
}

// A plain wooden top on the same base, to serve over.
export function board(kit, w, l, r, { deep = counter, coat = blue, inset = pale, top = pine } = {}) {
  const t = (l + r) / 2, long = r - l, [x, , d] = w.at(t, 0, deep / 2)
  cupboard(w, l, r, deep, 0.94, coat, inset)
  w.box(t, 0.96, deep / 2, long + 0.02, 0.04, deep + 0.05, top)
  w.box(t, 0.935, deep, long, 0.012, 0.022, lit(coat, 0.48))
  w.box(t, 0.956, deep + 0.025, long + 0.02, 0.009, 0.004, steel)
  kit.shop.wall(x, 0.49, d, ...(w.nx ? [deep, 0.98, long] : [long, 0.98, deep]))
}

const pies = ['vatrushka', 'bulochka', 'pirozhok', 'sloyka']
function pieCase(kit, w, l, r) {
  const { glass } = kit, t = (l + r) / 2, y = 1.0, top = 1.32, n = 4
  w.box(t, 0.99, 0.3, r - l, 0.02, 0.5, white)
  for (let i = 0; i < n; i++) {
    const c = l + (i + 0.5) * (r - l) / n
    for (let m = 0; m < 3; m++) {
      if ((i + m * 2) % 7 === 2) continue
      const [x, , d] = w.at(c, y, 0.14 + m * 0.15)
      offered(kit, pies[i], [x, y + 0.01, d], [0.165, 0.095, 0.15], () => pastry(kit, x, y + 0.048, d, i), { open: true })
    }
  }
  for (const u of [l, r]) { w.pane(glass, [[u, y, 0.06], [u, y, 0.55], [u, top, 0.4], [u, top, 0.06]]); w.box(u, (y + top) / 2, 0.06, 0.014, top - y, 0.014, steel) }
  w.pane(glass, [[l, y, 0.55], [r, y, 0.55], [r, top, 0.4], [l, top, 0.4]])
  w.box(t, top, 0.23, r - l + 0.02, 0.014, 0.36, 0xd7e4e4)
}

// The enamel casting stands on four levelling feet. The two pressed pans
// have rolled rims and sit on the balance arms either side of the pillar.
export function scales({ box, cylinder, print }, s, top, d) {
  const enamel = 0xc5dcd4, edge = 0x668681, alloy = 0x858e8c
  for (const k of [-1, 1]) {
    const x = s + k * 0.158
    for (const v of [-0.065, 0.065]) cylinder(x, top + 0.01, d + v, 0.022, 0.02, ink)
    cylinder(x, top + 0.122, d, 0.027, 0.024, alloy)
    cylinder(x, top + 0.147, d, 0.014, 0.046, steel)
    cylinder(x, top + 0.166, d, 0.09, 0.013, alloy)
    cylinder(x, top + 0.176, d, 0.109, 0.012, 0xe1e6e4)
    cylinder(x, top + 0.182, d, 0.1, 0.003, 0x909c9c)
    cylinder(x, top + 0.184, d, 0.095, 0.003, 0xc7cecc)
  }
  box(s, top + 0.025, d, 0.468, 0.014, 0.187, edge)
  box(s, top + 0.07, d, 0.459, 0.08, 0.174, enamel)
  box(s, top + 0.11, d, 0.44, 0.009, 0.16, 0xdde8dd)
  box(s, top + 0.135, d, 0.093, 0.046, 0.107, edge)
  box(s, top + 0.259, d, 0.065, 0.216, 0.084, enamel)
  box(s, top + 0.353, d, 0.096, 0.03, 0.078, edge)
  box(s, top + 0.455, d, 0.248, 0.188, 0.065, enamel)
  for (const k of [-1, 1]) {
    // Round cheeks on the dial housing and slotted adjusters on the base.
    cylinder(s + k * 0.124, top + 0.455, d, 0.0325, 0.188, enamel)
    cylinder(s + k * 0.189, top + 0.068, d - 0.087, 0.011, 0.008, alloy, PI / 2)
    box(s + k * 0.189, top + 0.068, d - 0.092, 0.015, 0.0025, 0.002, ink, 0, 0, k * 0.4)
    box(s, top + 0.455, d + k * 0.033, 0.247, 0.177, 0.008, edge)
    print('dial', s, top + 0.455, d + k * 0.038, 0.238, 0.17, 0, k)
  }
}

// The drawer opens towards the cashier, the green display faces the queue.
export function register({ box, cylinder, print }, t, top, d) {
  const ivory = 0xdcd6c5, putty = 0xbeb9aa, charcoal = 0x414748
  box(t, top + 0.01, d + 0.04, 0.351, 0.02, 0.347, charcoal)
  box(t, top + 0.061, d + 0.04, 0.38, 0.086, 0.374, putty)
  box(t, top + 0.061, d + 0.227, 0.349, 0.062, 0.008, ivory)
  cylinder(t, top + 0.06, d + 0.232, 0.012, 0.005, steel, PI / 2)
  box(t, top + 0.06, d + 0.235, 0.003, 0.014, 0.002, ink)
  box(t, top + 0.107, d + 0.04, 0.374, 0.008, 0.366, charcoal)
  box(t, top + 0.13, d + 0.04, 0.378, 0.04, 0.372, ivory)
  box(t, top + 0.18, d - 0.089, 0.35, 0.068, 0.112, ivory)
  for (let i = 0; i < 8; i++) box(t - 0.148 + i * 0.013, top + 0.165, d - 0.146, 0.006, 0.024, 0.004, 0x746e62)
  box(t, top + 0.264, d - 0.106, 0.29, 0.112, 0.078, putty)
  box(t, top + 0.264, d - 0.146, 0.268, 0.092, 0.016, charcoal)
  print('till', t, top + 0.264, d - 0.155, 0.245, 0.07)
  // Keep the keys seated on the sloped deck. Red total key on the right.
  const tilt = -0.2
  box(t, top + 0.158, d + 0.072, 0.35, 0.07, 0.223, ivory, 0, tilt)
  box(t + 0.044, top + 0.195, d + 0.072, 0.242, 0.005, 0.165, charcoal, 0, tilt)
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) {
    const v = (k - 1.5) * 0.039, cap = i === 0 ? 0xb14839 : i > 3 ? 0x8a9f9c : 0xf2efe5
    box(t - 0.0535 + i * 0.039, top + 0.204 + v * Math.tan(tilt), d + 0.072 + v, 0.032, 0.017, 0.031, cap, 0, tilt)
  }
  // Paper feed, with the end of the last receipt still sticking out.
  const x = t - 0.123
  box(x, top + 0.207, d + 0.032, 0.082, 0.054, 0.126, putty)
  box(x, top + 0.235, d + 0.053, 0.07, 0.005, 0.009, ink)
  box(x, top + 0.261, d + 0.046, 0.056, 0.054, 0.002, white, 0, 0.27)
  for (let i = 0; i < 4; i++) box(x, top + 0.251 + i * 0.008, d + 0.047 - i * 0.0022, i === 3 ? 0.025 : 0.043, 0.0024, 0.002, 0x827e71, 0, 0.27)
}

// A glazed saucer for change, with a white lip and a blue pinstripe.
export function saucer({ cylinder }, x, top, d) {
  cylinder(x, top + 0.006, d, 0.057, 0.012, 0x9aafa9)
  cylinder(x, top + 0.012, d, 0.072, 0.008, 0xf4f1e7)
  cylinder(x, top + 0.016, d, 0.067, 0.002, 0x357495)
  cylinder(x, top + 0.017, d, 0.063, 0.002, 0xd2e6e4)
  for (const [u, v, r, color] of [[-0.031, 0.012, 0.012, steel], [-0.01, -0.017, 0.011, 0xc69b52], [0.004, 0.008, 0.013, steel], [0.033, -0.014, 0.01, 0xdab662]]) {
    cylinder(x + u, top + 0.019, d + v, r, 0.002, color)
    cylinder(x + u, top + 0.02, d + v, r - 0.002, 0.001, lit(color, 0.73))
  }
}

// An open wooden abacus. The four beads on one wire mark the decimal place.
export function abacus({ box, cylinder, produce }, u, top, v) {
  for (const k of [-1, 1]) {
    box(u + k * 0.125, top + 0.018, v, 0.016, 0.036, 0.22, dark)
    box(u, top + 0.018, v + k * 0.103, 0.234, 0.036, 0.014, oak)
  }
  for (let i = 0; i < 6; i++) {
    const d = v + (i - 2.5) * 0.032, n = i === 2 ? 4 : 10
    cylinder(u, top + 0.021, d, 0.0018, 0.24, steel, 0, PI / 2)
    for (let k = 0; k < n; k++) {
      const x = k < (i * 3 + 2) % n ? -0.107 + k * 0.018 : 0.107 - (n - 1 - k) * 0.018
      produce(u + x, top + 0.021, d, 0.0086, 0.013, 0.013, k === 4 || k === 5 ? ink : k % 2 ? oak : 0xc18446)
    }
  }
}

// Blue chest freezers side by side along a wall, with sliding glass lids. Each
// holds two rows of four sorts.
export function iceChests({ classics, glass, shop }, w, all, deep, list, coat = 0x2f7fbe) {
  const share = all / list.length, long = share - 0.03
  for (const [n, sorts] of list.entries()) {
    const t = (n + 0.5) * share, l = t - long / 2, r = t + long / 2
    for (const u of [l + 0.09, r - 0.09]) for (const v of [0.1, deep - 0.1]) {
      w.rod(u, 0.043, v, 0.041, 0.04, ink, 0, PI / 2)
      w.box(u, 0.079, v, 0.05, 0.025, 0.062, 0x7b8688)
    }
    w.box(t, 0.39, deep / 2, long, 0.6, deep, coat)
    w.box(t, 0.106, deep / 2, long + 0.008, 0.032, deep + 0.008, 0x234865)
    for (const v of [0.025, deep - 0.025]) w.box(t, 0.79, v, long, 0.2, 0.05, coat)
    for (const u of [l + 0.025, r - 0.025]) w.box(u, 0.79, deep / 2, 0.05, 0.2, deep - 0.1, coat)
    w.art('chest', t, 0.42, deep + 0.004, long - 0.06, 0.58, bright(1.2))
    for (const [u, s] of [[l, -1], [r, 1]]) w.cloth(w.crop('chestEnd'), [[[u + s * 0.004, 0.71, s > 0 ? deep - 0.04 : 0.04], [u + s * 0.004, 0.71, s > 0 ? 0.04 : deep - 0.04]], [[u + s * 0.004, 0.13, s > 0 ? deep - 0.04 : 0.04], [u + s * 0.004, 0.13, s > 0 ? 0.04 : deep - 0.04]]], bright(1.15))
    // Recessed thermostat, green power lamp and a red warning lens.
    const dial = r - 0.16
    w.box(dial - 0.037, 0.801, deep, 0.185, 0.08, 0.014, 0x273a45)
    w.rod(dial, 0.801, deep + 0.012, 0.027, 0.016, 0xdce2d9, PI / 2)
    w.box(dial + 0.005, 0.811, deep + 0.021, 0.005, 0.025, 0.003, ink, 0, 0.44)
    for (const [u, color] of [[-0.101, 0x67ee84], [-0.068, 0x713431]]) w.rod(dial + u, 0.801, deep + 0.008, 0.009, 0.008, color, PI / 2)
    for (const v of [0.025, deep - 0.025]) {
      w.box(t, 0.9, v, long + 0.02, 0.03, 0.07, 0xdfe3e3)
      w.box(t, 0.917, v, long, 0.006, 0.044, 0x596568)
      w.box(t, 0.927, v, long, 0.018, 0.008, 0xb0bfbf)
    }
    for (const u of [l + 0.02, r - 0.02]) w.box(u, 0.9, deep / 2, 0.06, 0.03, deep - 0.12, 0xdfe3e3)
    const [x, , d] = w.at(t, 0, deep / 2), bottom = 0.7
    shop.wall(x, 0.34, d, ...(w.nx ? [deep, 0.68, long] : [long, 0.68, deep]))
    w.box(t, bottom - 0.01, deep / 2, long - 0.1, 0.02, deep - 0.1, 0xeef4f5)
    // Wire baskets, four along and two across.
    const pitch = (long - 0.12) / 4, across = (deep - 0.12) / 2, turn = Math.atan2(w.nx, -w.nd)
    for (const y of [bottom + 0.04, bottom + 0.111]) w.box(t, y, deep / 2, long - 0.1, 0.007, 0.007, white)
    spread(l + 0.05, r - 0.05, 12, u => w.box(u, bottom + 0.055, deep / 2, 0.005, 0.11, 0.005, white))
    for (let i = 0; i < 4; i++) {
      const c = l + 0.06 + (i + 0.5) * pitch
      if (i) {
        const u = c - pitch / 2
        for (const y of [bottom + 0.042, bottom + 0.113]) w.box(u, y, deep / 2, 0.007, 0.007, deep - 0.1, white)
        spread(0.05, deep - 0.05, 6, v => w.box(u, bottom + 0.056, v, 0.005, 0.112, 0.005, white))
      }
      for (const [k, keys] of sorts.entries()) {
        const key = keys[i], cup = key === 'fruktovoe', [a, b, thick] = classics.slots.get(key).pack.size, run = cup ? thick : b
        const columns = max(1, floor((pitch - 0.03) / (a + 0.006))), rows = max(1, floor((across - 0.01) / (run + 0.004)))
        const layers = cup ? 1 : max(1, floor(0.11 / thick))
        for (let m = 0; m < columns * rows; m++) {
          if ((m * 7 + i * 5 + k * 3 + n) % 19 === 4) continue
          const u = c + (m % columns - (columns - 1) / 2) * (pitch - 0.03) / columns, v = 0.06 + (k + 0.5) * across + (floor(m / columns) - (rows - 1) / 2) * across / rows
          const [X, , D] = w.at(u, 0, v)
          for (let j = 0; j < layers; j++) classics.place(key, X, bottom + j * thick, D, turn + ((m * 5 + j * 3) % 7 - 3) * 0.02, { flat: !cup })
        }
      }
    }
    // One lid is pushed a little over the other.
    for (const [a, b, y] of [[l + 0.03, t + 0.05, 0.926], [t - 0.05 + 0.02 * n, r - 0.03, 0.944]]) {
      const mid = (a + b) / 2
      w.pane(glass, [[a, y, 0.04], [b, y, 0.04], [b, y, deep - 0.04], [a, y, deep - 0.04]])
      for (const u of [a, b]) w.box(u, y, deep / 2, 0.022, 0.016, deep - 0.09, 0xb6c4c5)
      for (const v of [0.037, deep - 0.037]) w.box(mid, y, v, b - a + 0.022, 0.016, 0.016, 0xd5dfe1)
      for (const u of [mid - 0.079, mid + 0.079]) w.box(u, y + 0.02, deep - 0.048, 0.019, 0.031, 0.034, 0x6b7980)
      w.box(mid, y + 0.037, deep - 0.052, 0.18, 0.013, 0.024, 0x42535e)
    }
  }
}
function iceCream(kit) {
  const w = against(kit, room.left, freezer.front, 1, 0), all = freezer.back - freezer.front
  iceChests(kit, w, all, freezer.right - freezer.left, flavours)
  w.box(all / 2, 2.12, 0.03, 2.3, 0.42, 0.06, 0x1b5a97)
  w.art('ice', all / 2, 2.12, 0.064, 2.24, 0.364, bright(1.15))
  w.art('menu', 0.62, 1.5, 0.012, 0.5, 0.667, bright(1.1))
}

// The customers' side: a table to pack at, posters and a radiator.
function customers(kit) {
  const { box, cylinder, print } = kit, { left, right, front, back } = table, x = (left + right) / 2, d = (front + back) / 2
  box(x, 0.76, d, right - left, 0.035, back - front, pine)
  for (const u of [left + 0.05, right - 0.05]) for (const v of [front + 0.06, back - 0.06]) box(u, 0.37, v, 0.045, 0.74, 0.045, oak)
  box(x, 0.68, d, right - left - 0.08, 0.09, back - front - 0.1, oak)
  // The customer can check the weight on a smaller single-pan scale.
  box(x + 0.06, 0.8325, front + 0.32, 0.26, 0.11, 0.3, 0xc5dcd4)
  box(x - 0.07, 0.835, front + 0.32, 0.008, 0.094, 0.142, 0x668681)
  cylinder(x + 0.06, 0.893, front + 0.32, 0.036, 0.019, steel)
  cylinder(x + 0.06, 0.905, front + 0.32, 0.12, 0.012, 0xe1e6e4)
  cylinder(x + 0.06, 0.912, front + 0.32, 0.113, 0.003, 0xc7cecc)
  print('dial', x - 0.076, 0.835, front + 0.32, 0.13, 0.085, -1, 0)
  // A carton for carrying things home, and a pile of local papers.
  box(x + 0.02, 0.785, back - 0.36, 0.36, 0.012, 0.46, 0xb98f5c)
  for (const s of [-1, 1]) {
    box(x + 0.02 + s * 0.18, 0.88, back - 0.36, 0.012, 0.2, 0.46, 0xc69b66)
    box(x + 0.02, 0.88, back - 0.36 + s * 0.23, 0.36, 0.2, 0.012, 0xc69b66)
    box(x + 0.02 + s * 0.235, 0.955, back - 0.36, 0.13, 0.01, 0.44, 0xcfa56f, 0, 0, -s * 0.6)
  }
  for (let i = 0; i < 6; i++) box(x + 0.02 + (i % 3) * 0.004, 0.783 + i * 0.007, d + 0.06, 0.29, 0.006, 0.21, i % 2 ? 0xe9e6da : 0xd9d6ca, (i % 3 - 1) * 0.03)
  const wall = against(kit, room.right, reach, -1, 0)
  // t runs from the counter towards the door.
  wall.box(1.1, 1.64, 0.012, 0.82, 1.1, 0.02, dark)
  wall.art('lakeside', 1.1, 1.64, 0.025, 0.77, 1.05, bright(1.12))
  wall.art('calendar', 2.0, 1.66, 0.014, 0.42, 0.607, bright(1.1))
  wall.art('notices', 3.05, 1.6, 0.02, 0.86, 0.63, bright(1.1))
  const other = against(kit, room.left, freezer.back, 1, 0)
  other.art('corner', 0.86, 1.62, 0.02, 1.0, 0.7, bright(1.1))
  // Fishing rods and closed beach umbrellas share a bin by the counter.
  other.rod(1.32, 0.2, 0.26, 0.16, 0.4, 0x6f7f86)
  for (const y of [0.05, 0.38]) other.rod(1.32, y, 0.26, 0.166, 0.025, 0x55636a)
  for (const [i, [t, v]] of [[1.24, 0.2], [1.3, 0.18], [1.36, 0.2]].entries()) {
    other.rod(t, 1.05, v, 0.007, 1.98, [0xc79a52, 0x8a5a34, 0xd2ab63][i])
    other.rod(t, 0.5, v, 0.014, 0.3, 0xb88a5a)
    other.rod(t, 0.7, v + 0.026, 0.024, 0.03, steel)
  }
  offered(kit, 'udochka', other.at(1.31, 0.42, 0.37), [0.13, 1.06, 0.13], () => foldedRod(other, 1.31, 0.42, 0.37), { open: true })
  for (const [t, v, a, b] of [[1.25, 0.33, 0xd8443c, 0xf4f1e6], [1.4, 0.31, 0x2f75b8, 0xf2c43a]]) {
    other.rod(t, 0.75, v, 0.012, 1.3, 0xe9ebe8)
    for (let k = 0; k < 6; k++) other.rod(t, 0.62 + k * 0.12, v, 0.052 - k * 0.007, 0.121, k % 2 ? b : a)
  }
  const street = against(kit, room.right, room.front, 0, 1)
  street.art('clock', room.right - entry.x + entry.width / 2, 2.47, 0.02, 0.32, 0.32, bright(1.1))
  street.art('hours', room.right - 7.32, 1.62, 0.015, 0.34, 0.476, bright(1.1))
  const n = 11, pitch = (radiator.right - radiator.left) / n
  for (let k = 0; k < n; k++) {
    const u = radiator.left + (k + 0.5) * pitch
    box(u, 0.33, 0.36, pitch * 0.62, 0.44, 0.1, 0xf1f0e6)
    cylinder(u, 0.33, 0.41, pitch * 0.32, 0.46, 0xf1f0e6)
  }
  for (const y of [0.13, 0.53]) box((radiator.left + radiator.right) / 2, y, 0.36, radiator.right - radiator.left, 0.05, 0.05, 0xf1f0e6)
}

export function* fitOut(kit, floorMap) {
  const { box, print } = kit
  shellOfRoom(kit, floorMap)
  const run = room.back - shelf - reach - 0.05, side = run / 4
  // Left of the customer, along the back and to the right.
  const left = against(kit, room.left, reach + 0.05, 1, 0), right = against(kit, room.right, room.back - shelf, -1, 0), back = against(kit, room.left, room.back, 0, -1)
  bays(kit, left, side, [named('sweets'), named('tea'), named('bread'), named('home')])
  breadShelves(kit, left, 2.5 * side, side)
  yield
  const end = staffDoor.left - 0.08 - room.left, part = end / 5
  bays(kit, back, part, [named('tins', four, 1.9), named('fish', four, 1.9), named('grocery', four, 1.9), named('pasta', four, 1.9), named('water', low, 1.9)])
  yield
  bays(kit, right, side, [named('drinks', tall), named('snacks'), named('beach'), named('lake', five.slice(0, 2))])
  beachBays(kit, right, side, 2)
  beachEnd(kit)
  yield
  // The mountain the shop is named after, over the back shelves.
  back.box(end / 2, 2.44, 0.03, 4.2, 0.66, 0.05, dark)
  back.art('mural', end / 2, 2.44, 0.06, 4.14, 0.61, bright(1.12))
  {
    const { left: l, right: r, top } = staffDoor, x = (l + r) / 2, d = room.back
    box(x, top / 2 + 0.02, d - 0.012, r - l + 0.14, top + 0.12, 0.024, trim)
    box(x, top / 2, d - 0.03, r - l, top, 0.03, 0x9a6b44)
    for (const y of [0.55, 1.45]) box(x, y, d - 0.05, r - l - 0.2, 0.66, 0.014, 0xaa7a50)
    box(l + 0.07, 1.02, d - 0.07, 0.03, 0.12, 0.04, steel)
    print('push', x, 1.88, d - 0.05, 0.24, 0.08)
  }
  // Glass counters down both sides. The gates at their near ends keep
  // customers out of the seller's way.
  const inner = room.left + shelf + aisle, outer = room.right - shelf - aisle, deep = wings.back.front - reach
  const west = against(kit, inner, reach, 1, 0), east = against(kit, outer, wings.back.front, -1, 0), north = against(kit, inner, wings.back.front + counter, 0, -1)
  showcase(kit, west, 0, deep * 0.62, cases.sweets)
  board(kit, west, deep * 0.62, deep)
  showcase(kit, east, 0, deep * 0.45, cases.quick)
  showcase(kit, east, deep * 0.45, deep, null)
  smallThings(east, deep * 0.45, deep)
  pieCase(kit, west, deep * 0.66, deep * 0.94)
  for (const x of [room.left + shelf, outer]) {
    box(x + aisle / 2, 0.5, reach + 0.03, aisle, 0.92, 0.045, blue)
    box(x + aisle / 2, 0.5, reach, aisle - 0.12, 0.74, 0.016, lit(0x5f9cc4, 1.15))
    box(x + aisle / 2, 0.97, reach + 0.03, aisle, 0.035, 0.1, pine)
  }
  yield
  // Along the back: a chilled case, the board with the till, and more glass.
  const from = counter, to = wings.right.left - inner + counter
  board(kit, north, 0, from)
  showcase(kit, north, from, from + 2.3, cases.deli, { base: 0.46, top: 1.26, shelves: [0.5, 0.76, 1.02] })
  board(kit, north, from + 2.3, to - 1.36)
  showcase(kit, north, to - 1.36, to - counter, ['zefir limon ptichka', 'vdohnov alenka babaev'])
  board(kit, north, to - counter, to)
  const desk = wings.back.front + 0.3
  scales(kit, 5.98, 0.98, desk)
  register(kit, 6.96, 0.98, desk)
  saucer(kit, 6.5, 0.98, desk - 0.12)
  abacus(kit, 6.5, 0.98, desk + 0.12)
  yield
  shopkeeper(kit, print, { position: seller, hair: 0x8a5a3a, apron: 0x2f6f9f, shirt: 0xf3efe4, skin: 0xf6c4a2 })
  iceCream(kit)
  customers(kit)
  // A blow-up dolphin on two threads, over the beach counter.
  dolphin(east, deep * 0.72, 2.44, 0.3)
  for (const t of [-0.2, 0.26]) east.rod(deep * 0.72 + t, 2.68, 0.3, 0.002, 0.26, 0xf4f1e6)
}

// Goggles, dark glasses, lotions and fishing tackle, laid out under the glass.
function smallThings(w, l, r) {
  for (const [j, y] of [0.5, 0.75].entries()) spread(l + 0.06, r - 0.06, 11, (t, i) => {
    const v = j ? 0.27 : 0.34, id = cards[(i * 3 + j) % cards.length]
    if (i % 4 === 3) { for (const s of [-0.05, 0.05]) bottle(w, t + s, y, v + 0.04, s < 0 ? 'cream' : 'spray', 0.024, 0.12, s < 0 ? 0xf7a62a : 0x2f8a4c); return }
    // The cards lean back so that they can be read from above.
    w.cloth(w.crop(id), [[[t - 0.075, y + 0.13, v - 0.13], [t + 0.075, y + 0.13, v - 0.13]], [[t - 0.075, y + 0.012, v + 0.04], [t + 0.075, y + 0.012, v + 0.04]]], bright(1.15))
  })
}
