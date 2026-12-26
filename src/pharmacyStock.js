import * as T from 'three'
import { chairs, counter, desk, entry, fridge, height, partition, pharmacy, room, row, scales, seller, wing } from './pharmacyPlan.js'
import { bottles, packs } from './pharmacyPrint.js'
import { blade, bright, plainWalls, side, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'

const lilac = bright(0.8, 0.79, 0.89), edge = bright(1.04, 1.04, 1.08), white = bright(1.08, 1.08, 1.06), chrome = 0xb9bdbf, steel = 0x8d9297

// What stands on every cabinet, from the bottom shelf up.
export const shelves = {
  care: [['Предметы ухода', 'heater cups cotton heater'], ['', 'thermometer mustard pepper gauze thermometer'], ['Настойки', 'green iodine peroxide spirit chlorhex hawthorn'], ['', 'plaster gauze bandage plaster'], ['Перевязочные средства', 'bandage cotton bandage gauze']],
  heart: [['От простуды', 'syrup licorice fishoil syrup honey'], ['', 'tonsil lozenge mucaltin inhaler paracetamol'], ['Настойки', 'tincture hawthorn marigold green tincture'], ['Сердечные средства', 'valerian motherwort corvalol validol'], ['', 'citramon analgin charcoal validol aspirin']],
  herbs: [['Для малышей', 'powder baby soap powder'], ['Лекарственные травы', 'chamomile nettle hypericum calendula mint oak'], ['', 'rosehip linden coltsfoot thyme sage ivan'], ['Травы и чаи', 'ivan chamomile rosehip mint hypericum'], ['Витамины', 'revit undevit fishoil hematogen vitaminC']],
  creams: [['Лекарственные средства', 'ibuprofen drotaverine loperamide allergy paracetamol'], ['', 'aspirin loperamide drotaverine ibuprofen allergy'], ['Средства для суставов', 'comfrey cinquefoil bischofite comfrey'], ['Наружные средства', 'ointment ichthyol zinc fir ointment'], ['Косметические средства', 'cream baby toothpaste soap cream']],
}
const levels = [0.7, 0.985, 1.26, 1.525, 1.79], roof = 2.05

function bottle(w, id, t, y, v, k = 1) {
  const [, , glass] = bottles[id], r = 0.021 * k, h = 0.066 * k
  w.rod(t, y + h / 2, v, r, h, glass)
  w.ball(t, y + h, v, r, 0.014 * k, r, glass)
  w.rod(t, y + h + 0.022 * k, v, r * 0.56, 0.028 * k, id === 'peroxide' || id === 'chlorhex' ? 0x3b86b8 : 0xe9e6dc)
  const arc = [-1, -0.5, 0, 0.5, 1].map(a => [t + r * 1.03 * Math.sin(a), v + r * 1.03 * Math.cos(a)])
  w.cloth(w.crop('label-' + id), [y + h * 0.82, y + h * 0.16].map(q => arc.map(([a, b]) => [a, q, b])), bright(1.1))
}
function carton(w, id, t, y, v, deep = 1) {
  const { size: [a, h, l], bg } = packs[id]
  w.box(t, y + h / 2, v - l * deep / 2, a, h, l * deep, bg)
  w.art(id, t, y + h / 2, v + 0.001, a, h, bright(0.97))
}
// Fill a shelf from left to right, small packs in piles and a few of each.
export function fill(w, l, r, y, keys, v, tall, seed = 0) {
  let t = l, i = 0
  while (i < 40) {
    const id = keys[i % keys.length], jar = bottles[id], [a, h, deep] = jar ? [0.046, 0.1, 0.046] : packs[id].size
    const n = a < 0.06 ? 4 : a < 0.11 ? 3 : a < 0.15 ? 2 : 1, pile = jar ? 1 : Math.max(1, Math.min(h < 0.05 ? 4 : 2, Math.floor(tall / h)))
    const start = t
    for (let k = 0; k < n && t + a < r; k++) {
      const high = Math.max(1, pile - ((k * 5 + i + seed) % 3 === 0 ? 1 : 0))
      const x = t + a / 2, out = v - 0.012 * ((k + i + seed) % 3)
      if (jar) for (const back of [0, 0.055]) bottle(w, id, x, y, out - back)
      else for (let j = 0; j < high; j++) carton(w, id, x + 0.004 * ((j + k) % 2), y + j * h, out, deep < 0.05 ? 3 : 1.6)
      t += a + 0.007
    }
    if (t > start) w.art('price', (start + t) / 2, y - 0.012, v + 0.034, 0.044, 0.024)
    if (t + 0.03 >= r || t === start) break
    t += 0.022
    i++
  }
}

// Pale lilac cabinets: a solid base with a bowed white deck, glass shelves
// above, and green tags to find things by.
function cabinet(w, l, r, stock, glass) {
  const mid = (l + r) / 2, wide = r - l, deep = 0.4
  w.box(mid, 0.05, 0.19, wide - 0.02, 0.1, 0.34, steel)
  w.box(mid, 0.38, 0.19, wide - 0.012, 0.58, 0.36, lilac)
  w.box(mid, 0.12, 0.374, wide - 0.012, 0.035, 0.012, chrome)
  const bow = s => 0.375 + 0.075 * Math.sin(Math.PI * s), steps = Array.from({ length: 9 }, (_, i) => i / 8)
  w.cloth(w.plain, [steps.map(s => [l + s * wide, 0.698, 0.02]), steps.map(s => [l + s * wide, 0.698, bow(s)]), steps.map(s => [l + s * wide, 0.655, bow(s)]), steps.map(s => [l + s * wide, 0.62, 0.372])], bright(0.93, 0.93, 0.97))
  for (const t of [l + 0.012, r - 0.012]) for (const v of [0.015, deep - 0.03]) w.box(t, 1.38, v, 0.024, 1.36, 0.024, lilac)
  for (const y of levels.slice(1)) {
    w.box(mid, y - 0.006, 0.19, wide - 0.05, 0.009, 0.34, 0xbfd6d2)
    w.box(mid, y - 0.006, 0.362, wide - 0.05, 0.011, 0.004, 0x7fb0a4)
  }
  w.box(mid, roof + 0.045, 0.2, wide, 0.13, deep, lilac)
  w.box(mid, roof + 0.115, 0.2, wide + 0.01, 0.016, deep + 0.02, edge)
  w.glow([[l + 0.05, roof - 0.022, 0.09], [r - 0.05, roof - 0.022, 0.09], [r - 0.05, roof - 0.022, 0.13], [l + 0.05, roof - 0.022, 0.13]])
  stock.forEach(([tag, keys], j) => {
    fill(w, l + 0.045, r - 0.03, levels[j], keys.split(' '), 0.32, (levels[j + 1] ?? roof) - levels[j] - 0.03, j * 3 + Math.round(l * 7))
    if (tag) w.art(tag, l + 0.25 + 0.18 * (j % 3), levels[j] + (j ? -0.03 : -0.045), j ? 0.372 : 0.448, 0.33, 0.038)
  })
  // Glass in front and behind.
  w.pane(glass, [[l + 0.02, 0.7, 0.375], [r - 0.02, 0.7, 0.375], [r - 0.02, roof, 0.375], [l + 0.02, roof, 0.375]])
}
function plants(kit) {
  const { cylinder } = kit
  const pot = (x, y, d, r, h) => {
    cylinder(x, y + h / 2, d, r * 0.86, h, white)
    cylinder(x, y + h - 0.012, d, r, 0.034, white)
    cylinder(x, y + h + 0.004, d, r * 0.9, 0.008, 0x3d2c20)
  }
  // The fern over the corner, and the big old houseplant beside it.
  const top = roof + 0.123, fern = [wing.right - 0.2, 0, 3.3]
  pot(fern[0], top, fern[2], 0.1, 0.13)
  for (let i = 0; i < 44; i++) blade(kit, [fern[0], top + 0.13, fern[2]], i * 2.4, 0.34 + 0.2 * ((i * 7) % 5) / 4, 0.045, { rise: 1.2 - 0.024 * i, droop: 1.35, color: [0x7fae3f, 0x6b9c38, 0x93bd4e][i % 3], teeth: 0.62, rows: 16 })
  const [x, d] = [4.3, row.back - 0.2]
  pot(x, top, d, 0.12, 0.17)
  for (const [i, [dx, dd, h]] of [[0, 0, 0.5], [-0.12, -0.05, 0.33], [0.13, -0.04, 0.38]].entries()) {
    cylinder(x + dx / 2, top + 0.17 + h / 2 - 0.05, d + dd / 2, 0.011, h - 0.08, 0x6c5a3c, -dd / h, -dx / h)
    for (let k = 0; k < 15; k++) blade(kit, [x + dx, top + 0.1 + h - 0.007 * k, d + dd], k * 2.4 + i, 0.16 + 0.008 * k, 0.042, { rise: 0.75 - 0.045 * k, droop: 0.42, color: [0x2f6b34, 0x3a7a3b, 0x2a5f30][k % 3], rows: 5 })
  }
}

// The till, and a low glass screen with a gap to pass things through.
function serving(kit, glass) {
  const { box, cylinder, produce, print } = kit
  const w = side(kit, counter.left, counter.back, 0, -1), long = counter.right - counter.left, deep = counter.back - counter.front
  w.box(long / 2, 0.05, deep / 2 - 0.02, long, 0.1, deep - 0.08, steel)
  w.box(long / 2, 0.51, deep / 2, long, 0.84, deep - 0.04, lilac)
  w.box(long / 2, 0.945, deep / 2, long, 0.035, deep, edge)
  w.box(long / 2, 0.14, deep - 0.012, long, 0.035, 0.012, chrome)
  for (const t of [0.02, 0.56, long - 0.02]) w.box(t, 1.38, deep - 0.06, 0.024, 0.86, 0.024, chrome)
  w.box(long / 2, 1.82, deep - 0.06, long, 0.03, 0.03, chrome)
  w.pane(glass, [[0.03, 1.0, deep - 0.06], [0.55, 1.0, deep - 0.06], [0.55, 1.81, deep - 0.06], [0.03, 1.81, deep - 0.06]])
  w.pane(glass, [[0.57, 1.24, deep - 0.06], [long - 0.03, 1.24, deep - 0.06], [long - 0.03, 1.81, deep - 0.06], [0.57, 1.81, deep - 0.06]])
  w.art('Касса', 0.86, 1.76, deep - 0.04, 0.33, 0.04)
  w.art('Отпуск по рецептам', 0.29, 1.76, deep - 0.04, 0.33, 0.04)
  w.box(0.86, 0.967, deep - 0.18, 0.2, 0.012, 0.16, 0x2f6d4a)
  // Lozenges and vitamins by the till, in little trays.
  for (const [t, id, n] of [[0.09, 'hematogen', 6], [0.235, 'hemonut', 6], [0.38, 'vitaminC', 5]]) for (let k = 0; k < n; k++) carton(w, id, t + 0.005 * (k % 2), 0.963 + k * packs[id].size[1] * 0.42, deep - 0.09 - 0.015 * k, 1)
  for (let k = 0; k < 9; k++) {
    // Red tins of star balm, stacked like coins.
    const t = 0.47 + (k % 3) * 0.032, y = 0.967 + Math.floor(k / 3) * 0.012
    w.rod(t, y, deep - 0.1, 0.0145, 0.011, 0xb5211d)
    if (k > 5) print.glow([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => w.at(t + a * 0.012, y + 0.007, deep - 0.1 - b * 0.012)), 0xd0302a)
  }
  w.box(0.99, 1.1, 0.16, 0.3, 0.22, 0.035, 0x2c3034, 0.12)
  w.rod(0.99, 0.985, 0.15, 0.05, 0.05, 0x2c3034)
  w.art('keys', 0.62, 0.99, 0.14, 0.24, 0.12)
  w.box(0.62, 0.972, 0.2, 0.26, 0.018, 0.13, 0xc9cdcf)
  // A brass balance and a white mortar, kept from the old pharmacy.
  const [sx, , sd] = w.at(0.13, 0, 0.2)
  cylinder(sx, 0.972, sd, 0.05, 0.016, 0x9a7433)
  cylinder(sx, 1.09, sd, 0.007, 0.24, 0xc49a4a)
  box(sx, 1.2, sd, 0.2, 0.008, 0.01, 0xc49a4a)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) cylinder(sx + s * 0.096 + k * 0.014, 1.145, sd, 0.0018, 0.112, 0xd8b566, 0, k * 0.26)
    produce(sx + s * 0.096, 1.088, sd, 0.036, 0.008, 0.036, 0xd2a852)
  }
  shopkeeper(kit, print, { position: seller, skin: 0xffcaa4, hair: 0x6a4630, apron: 0xf5f7f5, shirt: 0xeef3f2 })
}

function staffRoom(kit) {
  const { box, cylinder, produce, print } = kit
  const w = side(kit, 0, room.back, 0, -1)
  for (const [l, r] of [[0.06, 1.86], [2.86, 4.56]]) {
    const mid = (l + r) / 2, wide = r - l
    w.box(mid, 1.05, 0.02, wide, 2.1, 0.02, white)
    for (const t of [l, r]) w.box(t, 1.05, 0.19, 0.03, 2.1, 0.36, white)
    // Drawers for everything small, then open shelves.
    for (let j = 0; j < 5; j++) spread(l + 0.02, r - 0.02, 5, t => {
      w.box(t, 0.13 + j * 0.19, 0.2, wide / 5 - 0.022, 0.176, 0.36, edge)
      w.box(t, 0.1 + j * 0.19, 0.388, 0.07, 0.012, 0.018, chrome)
      w.art('price', t, 0.16 + j * 0.19, 0.382, 0.07, 0.034)
    })
    for (const [j, keys] of ['aspirin loperamide paracetamol ibuprofen', 'drotaverine allergy valerian ibuprofen', 'cotton bandage heater cotton'].entries()) {
      const y = 1.09 + j * 0.34
      w.box(mid, y - 0.01, 0.19, wide, 0.02, 0.34, white)
      fill(w, l + 0.04, r - 0.04, y, keys.split(' '), 0.3, 0.29, j)
    }
    w.box(mid, 2.1, 0.19, wide + 0.03, 0.025, 0.38, white)
    spread(l + 0.1, r - 0.1, 7, (t, i) => bottle(w, ['tincture', 'green', 'spirit', 'iodine'][i % 4], t, 2.112, 0.2, 2.1))
  }
  {
    const { left, right, front, back } = fridge, x = (left + right) / 2, d = (front + back) / 2
    box(x, 0.93, d, right - left, 1.8, back - front, bright(1.25))
    box(x, 0.62, front - 0.006, right - left - 0.02, 0.012, 0.01, 0x9aa0a4)
    for (const y of [0.52, 1.0]) box(right - 0.07, y, front - 0.022, 0.024, 0.2, 0.03, chrome)
    print('calendar', x - 0.05, 1.38, front - 0.004, 0.23, 0.32)
  }
  // The work table under the barred window.
  {
    const { left, right, front, back } = desk, x = (left + right) / 2, d = (front + back) / 2
    box(x, 0.755, d, right - left, 0.035, back - front, 0xcfa873)
    for (const z of [front + 0.05, back - 0.05]) box(x, 0.37, z, right - left - 0.06, 0.74, 0.04, 0xb88f5b)
    cylinder(0.3, 0.81, 1.9, 0.05, 0.07, white)
    produce(0.3, 0.845, 1.9, 0.058, 0.014, 0.058, white)
    cylinder(0.33, 0.87, 1.92, 0.009, 0.12, white, 0.3, 0.4)
    box(0.32, 0.785, 1.4, 0.21, 0.02, 0.29, 0x2f5f8f)
  }
}
function windowInside({ box, print, cylinder, produce }) {
  const x = 48.7 - pharmacy.along, low = 0.9, tall = 1.59, wide = 1.5, d = room.front
  print.glow([[x - wide / 2, low, d + 0.004], [x + wide / 2, low, d + 0.004], [x + wide / 2, low + tall, d + 0.004], [x - wide / 2, low + tall, d + 0.004]], bright(1.02, 1.1, 1.14))
  for (let k = 0; k < 9; k++) box(x - wide / 2 + (k + 0.5) * wide / 9, low + tall / 2, d + 0.008, 0.012, tall, 0.008, 0xa7afb2)
  for (const s of [-1, 0, 1]) box(x + s * (wide / 2 - 0.03), low + tall / 2, d + 0.018, 0.065, tall, 0.03, white)
  for (const y of [low + 0.03, low + tall - 0.03]) box(x, y, d + 0.018, wide, 0.065, 0.03, white)
  box(x, low - 0.02, d + 0.09, wide + 0.14, 0.035, 0.2, white)
  cylinder(x - 0.42, low + 0.055, d + 0.1, 0.055, 0.11, 0xb5653f)
  for (let i = 0; i < 13; i++) produce(x - 0.42 + 0.07 * Math.sin(i * 2.4), low + 0.15 + 0.012 * i, d + 0.1 + 0.05 * Math.cos(i * 2.4), 0.04, 0.012, 0.036, i % 4 ? 0x4a7a3a : 0xd3403a, 0.3, 0.2)
}
function waiting(kit) {
  const { box, print, cylinder } = kit, { left, right, front, back } = chairs
  // Three joined seats and the herb calendar over them.
  for (const [i, d] of [0.17, 0.56, 0.95].entries()) {
    const z = front + d
    box((left + right) / 2 - 0.02, 0.45, z, 0.4, 0.03, 0.36, [0x3f7f5c, 0x4a8b67, 0x3f7f5c][i], 0, 0, 0.03)
    box(right - 0.045, 0.68, z, 0.03, 0.34, 0.36, 0x47876a, 0, 0, 0.1)
  }
  box((left + right) / 2, 0.41, (front + back) / 2, 0.05, 0.035, back - front, 0x35393d)
  for (const z of [front + 0.12, back - 0.12]) for (const x of [left + 0.08, right - 0.08]) cylinder(x, 0.2, z, 0.014, 0.4, 0x35393d, 0, x < 5.8 ? 0.12 : -0.05)
  print('poster', room.right - 0.006, 1.52, 2.06, 0.62, 0.86, -1, 0, bright(1.08))
  print('notice', room.right - 0.006, 1.5, 1.42, 0.21, 0.32, -1, 0, bright(1.08))
  print('ticks', room.right - 0.006, 1.56, 0.98, 0.42, 0.6, -1, 0, bright(1.02))
  // The floor scales by the wall, for anyone who dares.
  const [x, d] = scales
  box(x, 0.05, d, 0.36, 0.07, 0.42, 0xd9ddd8)
  box(x, 0.09, d, 0.3, 0.012, 0.34, 0x4a5250)
  box(x + 0.15, 0.66, d, 0.045, 1.16, 0.07, 0xd9ddd8)
  box(x + 0.13, 1.25, d, 0.05, 0.05, 0.44, 0xe6e9e4)
  for (let k = 0; k < 15; k++) box(x + 0.103, 1.25, d - 0.19 + k * 0.027, 0.004, k % 5 ? 0.02 : 0.036, 0.004, 0x2b3032)
  for (const [k, y] of [[0.06, 1.285], [-0.09, 1.21]]) box(x + 0.12, y, d + k, 0.05, 0.05, 0.035, 0xb0372e)
  // Over the street door: the clock, and a mat to wipe the snow off below.
  const c = [entry.x - 0.95, 2.05]
  print('clock', ...c, room.front + 0.03, 0.3, 0.3, 0, 1, bright(1.1))
  box(entry.x - 0.1, 0.012, room.front + 0.5, 1.15, 0.02, 0.7, 0x4b4f4d)
  for (let i = 0; i < 10; i++) box(entry.x - 0.1, 0.024, room.front + 0.2 + i * 0.066, 1.1, 0.005, 0.022, 0x33383a)
}

export function* fitOut(kit, floor, ceiling) {
  const { box, print, glass } = kit
  plainWalls(kit, { room, doors: pharmacy.doors, partitions: [partition] }, height, { floor, ceiling: { map: ceiling, size: 1.2, color: bright(0.86) }, wall: bright(1.06, 1.05, 1), shade: bright(1.6), trim: bright(0.98), skirt: 0xb9b4a8 })
  for (const [x, d] of [[3.6, 1.5], [5.4, 2.7], [0.9, 2.1], [3.6, 4.8]]) {
    box(x, height - 0.008, d, 0.6, 0.02, 0.6, bright(1.1))
    print.glow([[x - 0.27, height - 0.02, d - 0.27], [x + 0.27, height - 0.02, d - 0.27], [x + 0.27, height - 0.02, d + 0.27], [x - 0.27, height - 0.02, d + 0.27]], new T.Color(1.2, 1.2, 1.18))
  }
  windowInside(kit)
  yield
  const left = side(kit, wing.right - 0.42, 0, 1, 0), mid = 1.95
  left.box(0.14 + room.front, 1.05, 0.2, 0.28, 2.2, 0.4, lilac)
  cabinet(left, room.front + 0.28, mid, shelves.care, glass)
  yield
  cabinet(left, mid, row.front, shelves.heart, glass)
  yield
  const back = side(kit, row.left, row.back, 0, -1), half = (row.right - row.left) / 2
  cabinet(back, 0, half, shelves.herbs, glass)
  yield
  cabinet(back, half, 2 * half, shelves.creams, glass)
  yield
  // The corner post where the two runs meet.
  box((wing.left + wing.right) / 2, 1.09, (row.front + row.back) / 2, wing.right - wing.left, 2.18, row.back - row.front, lilac)
  plants(kit)
  yield
  serving(kit, glass)
  yield
  staffRoom(kit)
  waiting(kit)
}
