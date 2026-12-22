import { chest, cooler, counter, crates, entry, greens, rack, sacks, shell } from './grocerPlan.js'
import { loaf } from './loaves.js'
import { iceBaskets, shopkeeper } from './sunStock.js'

const cream = 0xf4ecd6, white = 0xfaf8f0, oak = 0xb5804c, dark = 0x5a3a26, honey = 0xd3a065, steel = 0xb4b8b6, ink = 0x2b2f35
const plaster = 0xf3ecd8, oil = 0x7fa99a, stripe = 0x3f6f64, enamel = 0xe9efec, blue = 0x2b6a94, red = 0xa8372c
const { width, depth, wall, height } = shell
const back = depth - wall, right = width - wall

// Every shelf, lowest first, read from left to right.
export const stock = {
  tins: ['kabachok ogurtsy lecho kabachok', 'sgush varenka kakao goroshek kukuruza', 'tushonka shproty saira kilka turist', 'vetchina tresk kapusta tushonka sgush'],
  bread: ['pryanik sushki zefir ptichka', 'sushki pryanik palochki'],
  tea: ['mishka korovka belochka karakum', 'slon tea36 krasnodar beseda nuri', 'indian yarlyk tsikory pele jockey', 'shampan buratino shampan sayany'],
  cereal: ['grechka ris makfa shebek', 'gerkules manka muka gerkules', 'sol soda kisel rafinad gorchitsa hren', 'zlato oleina sloboda provansal'],
  dairy: ['steklo kefirchik prosto piskar steklo', 'smetana ryazhenka tvorog snezhok', 'buratino kremsoda sayany pepsi', 'borjomi ess17 polustrovo narzan'],
  deli: ['doktor servelat lyubit molochnaya sosiski salo', 'rossiysky druzhba vologda yantar seld skumbria ikra'],
  sweets: ['shapochka ptichka sushki klyuchik zefir barbaris', 'alenka babaev limon vdohnov halva gematogen alenka'],
  rack: ['nikola istochnik ochakovo polustrovo', 'doshirak rollton kurochka bigbon perya', 'kartofel semechki palochki kirieshki', 'hozmylo spichki zemlyanika pemolux detmylo chelny', 'lotos salfetki nyan tetrad'],
}
export const levels = { back: [0.9, 1.27, 1.64, 2.01], dairy: [0.31, 0.68, 1.05, 1.42], rack: [0.14, 0.53, 0.89, 1.26, 1.57] }

export function room({ box, panel, print }, floor) {
  panel(floor, [[wall, 0, back], [right, 0, back], [right, 0, wall], [wall, 0, wall]])
  box(entry.x, -0.015, 0.1, entry.width, 0.036, 0.4, 0x6a4a35)
  box(entry.x, 0.012, 0.72, 1.04, 0.022, 0.62, 0x4d5a4a)
  for (let i = 0; i < 9; i++) box(entry.x, 0.025, 0.46 + i * 0.065, 0.98, 0.006, 0.018, 0x394338)
  print.glow([[wall, height, wall], [right, height, wall], [right, height, back], [wall, height, back]], 0xdcd8cb)
  // Oil paint to shoulder height, a dark line, and whitewash above.
  const [l, r] = [entry.x - entry.width / 2, entry.x + entry.width / 2]
  const sides = [
    (a, b, y, h, thick, color) => box((a + b) / 2, y, back - thick / 2, b - a, h, thick, color),
    (a, b, y, h, thick, color) => box((a + b) / 2, y, wall + thick / 2, b - a, h, thick, color),
  ]
  function band(put, a, b, low = 0) {
    if (low < 1.5) put(a, b, 0.75, 1.5, 0.014, oil)
    if (low < 1.5) put(a, b, 1.507, 0.026, 0.017, stripe)
    if (low < 1.5) put(a, b, 0.05, 0.1, 0.03, dark)
    put(a, b, (Math.max(1.52, low) + height) / 2, height - Math.max(1.52, low), 0.012, plaster)
  }
  band(sides[0], wall, right)
  band(sides[1], wall, l)
  band(sides[1], r, right)
  band(sides[1], l, r, entry.height)
  for (const [x, s] of [[wall, 1], [right, -1]])
    band((a, b, y, h, thick, color) => box(x + s * thick / 2, y, (a + b) / 2, thick, h, b - a, color), wall, back)
  for (const x of [1.9, 5.35, 8.8]) {
    const d = 1.95
    box(x, height - 0.035, d, 1.36, 0.07, 0.24, 0xd8d9d2)
    for (const k of [-1, 1]) {
      const at = d + k * 0.06, y = height - 0.074
      print.glow([[x - 0.63, y, at - 0.024], [x + 0.63, y, at - 0.024], [x + 0.63, y, at + 0.024], [x - 0.63, y, at + 0.024]])
    }
  }
}

// Closed cupboards below, four open shelves and a painted board on top.
export function backShelves({ box, print, classics }) {
  const front = back - 0.42
  for (const [i, name] of ['tins', 'bread', 'tea', 'cereal'].entries()) {
    const w = 2.09, x = 0.25 + w * (i + 0.5)
    box(x, 0.43, back - 0.23, w - 0.01, 0.86, 0.46, oak)
    for (const k of [-1, 1]) {
      box(x + k * w / 4, 0.45, front - 0.05, w / 2 - 0.06, 0.7, 0.02, honey)
      box(x + k * 0.07, 0.6, front - 0.07, 0.022, 0.12, 0.024, ink)
    }
    box(x, 1.62, back - 0.012, w, 1.54, 0.024, 0xcfae7f)
    for (const k of [-1, 1]) box(x + k * (w / 2 - 0.018), 1.62, back - 0.21, 0.036, 1.54, 0.42, oak)
    for (const y of [...levels.back, 2.38]) box(x, y - 0.013, back - 0.21, w - 0.03, 0.026, 0.42, honey)
    box(x, 2.5, front + 0.03, w, 0.262, 0.05, dark)
    print(name, x, 2.5, front, w - 0.03, 0.25)
    const open = name === 'bread' ? levels.back.slice(2) : levels.back
    for (const [j, y] of open.entries()) classics.row({
      keys: stock[name][j].split(' '), x, y, d: back - 0.03, nx: 0, nd: -1, length: w - 0.1, front: 0.375, room: 0.33,
    })
  }
}

export function bread({ box, produce, classics }) {
  const x = 0.25 + 2.09 * 1.5, front = back - 0.42
  for (const [j, kinds] of [['borodinsky', 'kirpich'], ['darnitsky', 'nareznoy']].entries()) {
    const y = levels.back[j]
    box(x, y + 0.035, front + 0.012, 1.98, 0.07, 0.02, oak)
    for (let i = 0; i < 7; i++) {
      const kind = kinds[i < 4 ? 0 : 1], u = x - 0.85 + i * 0.283
      for (let k = 0; k < 2; k++) {
        if ((i * 3 + j * 5 + k) % 11 === 4) continue
        loaf({ box, produce }, kind, u, y + 0.012, front + 0.12 + k * 0.17, 0.9 + ((i * 7 + k * 3 + j) % 5) * 0.045)
        if (kind !== 'nareznoy' && k && (i + j) % 3) loaf({ box, produce }, kind, u + 0.01, y + 0.15, front + 0.29, 0.96)
      }
    }
    for (const [i, kind] of kinds.entries()) classics.ticket(kind, x - 0.44 + i * 1.03, y + 0.036, front - 0.002, 0.19, 0.063, 0, -1)
  }
}

// The low glass case for sausage, cheese and fish.
export function deli({ box, panel, print, classics, glass, produce, cylinder }) {
  const left = 0.95, end = 3.86, x = (left + end) / 2, w = end - left, { front, back: rear } = counter
  box((counter.left + left) / 2, 0.5, (front + rear) / 2 + 0.02, left - counter.left, 1, rear - front - 0.04, oak)
  box((counter.left + left) / 2, 1.01, (front + rear) / 2, left - counter.left, 0.04, rear - front + 0.05, dark)
  geranium({ produce, cylinder }, 0.56, 1.03, 3.2)
  box(x, 0.05, 3.26, w - 0.05, 0.1, 0.5, ink)
  box(x, 0.33, 3.25, w, 0.46, 0.6, enamel)
  box(x, 0.33, front - 0.008, w - 0.02, 0.27, 0.016, blue)
  print('deli', x, 0.33, front - 0.018, 2.1, 0.262)
  box(x, 0.575, 3.25, w, 0.03, 0.6, steel)
  box(x, 0.905, 3.38, w - 0.06, 0.018, 0.32, 0xd9e6e6)
  box(x, 0.9, rear - 0.01, w, 0.62, 0.02, 0xdfe5e2)
  for (const u of [left + 0.02, end - 0.02]) {
    box(u, 0.9, rear - 0.16, 0.03, 0.62, 0.3, steel)
    panel(glass, [[u, 0.59, front + 0.02], [u, 0.59, rear], [u, 1.2, rear], [u, 1.2, front + 0.2]])
  }
  panel(glass, [[left, 0.59, front + 0.015], [end, 0.59, front + 0.015], [end, 1.2, front + 0.19], [left, 1.2, front + 0.19]])
  box(x, 1.215, 3.35, w + 0.02, 0.035, 0.42, white)
  box(x, 1.19, front + 0.2, w, 0.02, 0.03, steel)
  print.glow([[left + 0.1, 1.19, 3.3], [end - 0.1, 1.19, 3.3], [end - 0.1, 1.19, 3.34], [left + 0.1, 1.19, 3.34]])
  for (const [j, y] of [0.592, 0.915].entries()) classics.row({
    keys: stock.deli[j].split(' '), x, y, d: rear - 0.02, nx: 0, nd: -1, length: w - 0.12, front: j ? 0.31 : 0.52, room: 0.26, deep: j ? 1 : 2,
  })
  print('board', 2.95, 1.44, 3.36, 0.56, 0.38)
  box(2.95, 1.44, 3.375, 0.56, 0.38, 0.018, dark)
}

function geranium({ produce, cylinder }, x, y, d) {
  cylinder(x, y + 0.075, d, 0.083, 0.15, 0xb5653f)
  cylinder(x, y + 0.146, d, 0.092, 0.026, 0xc4754b)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = 0.03 + 0.028 * Math.sqrt(i)
    produce(x + r * Math.cos(a), y + 0.21 + 0.13 * Math.sin(i * 1.7) ** 2, d + r * Math.sin(a), 0.047, 0.012, 0.043, i % 3 ? 0x4a7a3a : 0x5f9247, 0.4 * Math.sin(a), -0.4 * Math.cos(a))
  }
  for (const [u, v, h] of [[-0.05, 0.02, 0.41], [0.07, -0.03, 0.46]]) {
    cylinder(x + u, y + h - 0.1, d + v, 0.004, 0.2, 0x5f8a45)
    for (let i = 0; i < 7; i++) produce(x + u + 0.024 * Math.cos(i * 1.05), y + h + (i === 6 ? 0.02 : 0), d + v + 0.024 * Math.sin(i * 1.05), 0.018, 0.017, 0.018, i % 2 ? 0xd3403a : 0xe2574a)
  }
}

// The wooden counter: scales, abacus, till and the shopkeeper.
export function serving(kit) {
  const { box, cylinder, produce, print } = kit
  const left = 3.87, end = 5.93, x = (left + end) / 2, w = end - left, { front, back: rear } = counter, mid = (front + rear) / 2
  box(x, 0.5, mid + 0.02, w, 1, rear - front - 0.04, oak)
  for (let i = 0; i < 14; i++) box(left + (i + 0.5) * w / 14, 0.54, front + 0.012, w / 14 - 0.018, 0.82, 0.02, i % 2 ? honey : 0xc7935a)
  box(x, 0.06, front + 0.014, w, 0.12, 0.03, dark)
  box(x, 1.01, mid, w + 0.02, 0.04, rear - front + 0.05, dark)
  const top = 1.03
  // Counter scales with a dial on both sides and a pan on each arm.
  const s = 4.36, d = 3.28
  box(s, top + 0.06, d, 0.56, 0.1, 0.26, 0xdfe4e1)
  box(s, top + 0.015, d, 0.6, 0.03, 0.29, 0x9aa3a3)
  for (const k of [-1, 1]) {
    cylinder(s + k * 0.19, top + 0.13, d, 0.014, 0.05, steel)
    cylinder(s + k * 0.19, top + 0.163, d, 0.123, 0.014, 0xd9dedd)
  }
  box(s, top + 0.27, d, 0.075, 0.36, 0.1, 0xdfe4e1)
  box(s, top + 0.5, d, 0.27, 0.2, 0.05, 0xdfe4e1)
  print('dial', s, top + 0.46, d - 0.052, 0.4, 0.4)
  print('dial', s, top + 0.46, d + 0.052, 0.34, 0.34, 0, 1)
  for (let i = 0; i < 3; i++) cylinder(s + 0.15 + i * 0.045, top + 0.183 + i * 0.004, d - 0.02 + (i % 2) * 0.04, 0.019 - i * 0.003, 0.036 - i * 0.006, 0xc9a24d)
  // Till.
  box(5.5, top + 0.075, 3.3, 0.42, 0.15, 0.4, 0xd8d3c2)
  box(5.5, top + 0.18, 3.24, 0.38, 0.08, 0.24, 0xc7c1ae, 0, -0.2)
  box(5.5, top + 0.27, 3.12, 0.3, 0.13, 0.07, 0x4c5054)
  print('till', 5.5, top + 0.275, 3.083, 0.26, 0.078)
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++)
    box(5.36 + i * 0.048, top + 0.226 + k * 0.008, 3.2 + k * 0.04, 0.036, 0.018, 0.03, i > 4 ? red : white)
  // Abacus.
  box(4.92, top + 0.012, 3.12, 0.3, 0.02, 0.22, dark)
  for (const k of [-1, 1]) {
    box(4.92 + k * 0.15, top + 0.022, 3.12, 0.018, 0.034, 0.24, oak)
    box(4.92, top + 0.022, 3.12 + k * 0.115, 0.3, 0.034, 0.016, oak)
  }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) {
    const gap = k > 2 + (i * 3) % 6 ? 0.055 : 0
    produce(4.795 + k * 0.021 + gap, top + 0.037, 3.03 + i * 0.036, 0.0095, 0.014, 0.014, k === 4 || k === 5 ? ink : 0xb8743a)
  }
  cylinder(5.13, top + 0.008, 3.1, 0.073, 0.014, 0x8fb7c0)
  for (let i = 0; i < 4; i++) cylinder(5.105 + 0.03 * (i % 2), top + 0.018, 3.085 + 0.03 * (i >> 1), 0.013, 0.004, i % 2 ? 0xd2b15d : steel)

  const at = [4.93, 3.98]
  shopkeeper(kit, print, { position: at, hair: 0x7d5238, apron: 0xf6f4ec, shirt: 0x4b86ad, skin: 0xf8c3a0 })
  // A starched cap pinned over her hair.
  produce(at[0], 1.78, at[1] + 0.02, 0.135, 0.055, 0.125, 0xfdfcf6)
  produce(at[0], 1.8, at[1] - 0.05, 0.12, 0.062, 0.06, 0xffffff)
}

// Sweets behind glass, with juice in cones and jars of loose candy on top.
export function sweets({ box, cylinder, produce, panel, print, classics, glass }) {
  const left = 5.94, end = counter.right, x = (left + end) / 2, w = end - left, { front, back: rear } = counter, mid = (front + rear) / 2
  box(x, 0.06, mid + 0.02, w - 0.04, 0.12, rear - front - 0.06, dark)
  box(x, 0.27, mid, w, 0.3, rear - front, oak)
  for (let i = 0; i < 4; i++) box(left + (i + 0.5) * w / 4, 0.27, front - 0.008, w / 4 - 0.05, 0.22, 0.016, honey)
  box(x, 0.7, rear - 0.01, w, 0.58, 0.02, 0xe7d5b0)
  box(x, 0.722, 3.35, w - 0.05, 0.016, 0.38, 0xd9e6e6)
  for (const [u, side] of [[left + 0.013, 0], [end - 0.013, 1]]) {
    box(u, 0.7, front + 0.013, 0.026, 0.58, 0.026, steel)
    if (side) panel(glass, [[u, 0.42, front], [u, 0.42, rear], [u, 0.98, rear], [u, 0.98, front]])
  }
  panel(glass, [[left, 0.42, front + 0.004], [end, 0.42, front + 0.004], [end, 0.98, front + 0.004], [left, 0.98, front + 0.004]])
  box(x, 1.01, mid, w + 0.02, 0.04, rear - front + 0.05, dark)
  for (const [j, y] of [0.422, 0.732].entries()) classics.row({
    keys: stock.sweets[j].split(' '), x, y, d: rear - 0.03, nx: 0, nd: -1, length: w - 0.1, front: j ? 0.36 : 0.51, room: 0.24, deep: j ? 1 : 2,
  })
  // The end of the counter returns to the wall as a little gate.
  box(end - 0.03, 0.5, (rear + back) / 2, 0.05, 1, back - rear, oak)
  box(end - 0.03, 1.01, (rear + back) / 2, 0.11, 0.04, back - rear, dark)
  box(end + 0.004, 0.5, (rear + back) / 2, 0.02, 0.8, back - rear - 0.14, honey)

  const top = 1.03
  // Glass jars of loose sweets with wide lids.
  for (const [i, colors] of [[0xd9402f, 0xf0b52e], [0xf6efe0, 0xe58fa5], [0x7a4a2a, 0xc9954f]].entries()) {
    const u = 6.42 + i * 0.27
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4, r = 0.021 * Math.sqrt(k % 9 + 0.4)
      produce(u + r * Math.cos(a), top + 0.03 + Math.floor(k / 9) * 0.045, 3.28 + r * Math.sin(a), 0.02, 0.016, 0.02, colors[k % 2])
    }
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5, b = a + Math.PI / 5, p = (t, y) => [u + 0.09 * Math.cos(t), y, 3.28 + 0.09 * Math.sin(t)]
      panel(glass, [p(a, top), p(b, top), p(b, top + 0.23), p(a, top + 0.23)])
    }
    cylinder(u, top + 0.245, 3.28, 0.082, 0.03, red)
    produce(u, top + 0.267, 3.28, 0.018, 0.015, 0.018, red)
  }
  // Three glass cones on a chrome stand, filled from the big jars of juice.
  const u = 8.24, d = 3.3
  cylinder(u, top + 0.012, d, 0.2, 0.024, steel)
  cylinder(u, top + 0.33, d, 0.013, 0.64, steel)
  box(u, top + 0.55, d, 0.6, 0.014, 0.03, steel)
  for (const [k, id, color] of [[-1, 'tomato', 0xc2391f], [0, 'apple', 0xe0a02f], [1, 'birch', 0xe9e7c8]]) {
    const cx = u + k * 0.235, cd = d - (k ? 0 : 0.13)
    const ring = (r, y) => Array.from({ length: 15 }, (_, i) => {
      const a = i * 2 * Math.PI / 14
      return [cx + r * Math.sin(a), top + y, cd - r * Math.cos(a)]
    })
    print.sheet([ring(0.001, 0.545), ring(0.088, 0.545), ring(0.012, 0.21), ring(0.009, 0.17)], color, i => i ? 1 : 1.08)
    cylinder(cx, top + 0.553, cd, 0.108, 0.012, 0xdfe6e4)
    cylinder(cx, top + 0.63, cd, 0.1, 0.012, 0xe6ecea)
    cylinder(cx, top + 0.155, cd, 0.014, 0.05, steel)
    box(cx + 0.02, top + 0.165, cd, 0.05, 0.012, 0.012, ink)
    print(id, cx, top + 0.45, cd - 0.098, 0.13, 0.065)
  }
  for (let i = 0; i < 6; i++) {
    const a = 8.72 + (i % 3) * 0.085, b = 3.2 + (i >> 2) * 0.09 + (i % 3) * 0.004
    cylinder(a, top + 0.055, b, 0.034, 0.11, 0xd4e4e4)
    cylinder(a, top + 0.112, b, 0.031, 0.004, 0xa9c3c6)
  }
}

export function dairy({ box, label, print, classics, glass }) {
  const { left, right: end, front, back: rear } = cooler, d = (front + rear) / 2, l = rear - front
  box(left + 0.02, 1.02, d, 0.04, 2.04, l, white)
  for (const z of [front + 0.02, rear - 0.02]) box((left + end) / 2, 1.02, z, end - left, 2.04, 0.04, enamel)
  box((left + end) / 2, 0.14, d, end - left, 0.28, l, enamel)
  for (let i = 0; i < 6; i++) box(end + 0.003, 0.08 + i * 0.026, d, 0.01, 0.011, l - 0.2, 0x7c8a8d)
  box((left + end) / 2, 1.91, d, end - left, 0.26, l, enamel)
  print('dairy', end + 0.006, 1.91, d, l - 0.05, 0.22, 1, 0)
  for (const y of levels.dairy) {
    box(left + 0.32, y - 0.012, d, 0.6, 0.016, l - 0.08, 0xdce5e6)
  }
  for (const [j, y] of levels.dairy.entries()) classics.row({
    keys: stock.dairy[j].split(' '), x: left + 0.05, y, d, nx: 1, nd: 0, length: l - 0.12, front: 0.56, room: 0.34, gain: 1,
  })
  print.glow([[end - 0.06, 1.775, front + 0.08], [end - 0.06, 1.775, rear - 0.08], [end - 0.02, 1.775, rear - 0.08], [end - 0.02, 1.775, front + 0.08]])
  for (const k of [-1, 1]) {
    const mid = d + k * l / 4
    label(glass, end, 1.03, mid, l / 2 - 0.06, 1.46, 1, 0)
    for (const z of [mid - l / 4 + 0.025, mid + l / 4 - 0.025]) box(end, 1.03, z, 0.03, 1.5, 0.04, steel)
    for (const y of [0.3, 1.76]) box(end, y, mid, 0.03, 0.04, l / 2 - 0.04, steel)
    box(end + 0.035, 1.05, d + k * 0.05, 0.025, 0.42, 0.02, ink)
  }
}

export function chestOfIce({ box, panel, print, classics, glass }) {
  const { left, right: end, front, back: rear } = chest, x = (left + end) / 2, d = (front + rear) / 2, w = end - left, l = rear - front
  box(x, 0.06, d, w - 0.1, 0.12, l - 0.12, ink)
  box(x, 0.465, d, w, 0.7, l, white)
  print('ice', x, 0.48, rear + 0.006, w - 0.12, 0.45, 0, 1)
  for (const z of [front + 0.025, rear - 0.025]) box(x, 0.885, z, w, 0.15, 0.05, 0x3c86b2)
  for (const u of [left + 0.03, end - 0.03]) box(u, 0.885, d, 0.06, 0.15, l, 0x3c86b2)
  iceBaskets({ box }, classics, { x, d, w })
  panel(glass, [[left, 0.955, rear], [end, 0.955, rear], [end, 0.955, front], [left, 0.955, front]])
  box(x, 0.965, d, 0.05, 0.022, l - 0.04, steel)
  for (const k of [-1, 1]) box(x + k * 0.09, 0.972, d, 0.03, 0.03, 0.2, ink)
  print('icePoster', x, 1.78, wall + 0.02, 0.65, 0.91, 0, 1)
}

// Open shelves by the street wall, opposite the counter.
export function streetSide({ box, print, classics }) {
  const { left, right: end, front, back: rear } = rack, x = (left + end) / 2, w = end - left
  box(x, 0.95, front + 0.03, w, 1.9, 0.03, 0xcfae7f)
  for (const u of [left + 0.018, x, end - 0.018]) box(u, 0.95, (front + rear) / 2 - 0.02, 0.036, 1.9, rear - front - 0.04, oak)
  for (const y of [...levels.rack, 1.9]) box(x, y - 0.013, (front + rear) / 2 - 0.02, w, 0.026, rear - front - 0.04, honey)
  box(x, 0.06, front + 0.2, w, 0.11, 0.36, dark)
  for (const [j, y] of levels.rack.entries()) for (const k of [-1, 1]) {
    const keys = stock.rack[j].split(' '), half = Math.ceil(keys.length / 2)
    classics.row({
      keys: k < 0 ? keys.slice(half) : keys.slice(0, half), x: x + k * w / 4, y, d: front + 0.05, nx: 0, nd: 1,
      length: w / 2 - 0.08, front: 0.355, room: (levels.rack[j + 1] ?? 1.9) - y - 0.03,
    })
  }
  print('corner', 1.42, 1.62, wall + 0.02, 0.62, 0.87, 0, 1)
  print('juicePoster', 10.35, 1.66, wall + 0.02, 0.68, 0.95, 0, 1)
  print('clock', entry.x, 2.5, wall + 0.022, 0.36, 0.36, 0, 1)
}

export const loose = [['potato', 0xb48a55], ['onion', 0xc98a3c], ['cucumber', 0x4f7f35], ['semerenko', 0x9dbb4a], ['mandarin', 0xee8a22], ['lemon', 0xf2ce39]]
// The far end: vegetables, sacks and the red door, which stays barred.
export function farEnd({ box, cylinder, produce, print, classics }) {
  const pitch = (greens.right - greens.left) / 3
  for (const [i, [kind, color]] of loose.entries()) {
    const x = greens.left + (i % 3 + 0.5) * pitch, upper = i > 2
    const y = upper ? 0.8 : 0.36, d = greens.front + (upper ? 0.56 : 0.24)
    box(x, y - 0.1, d, pitch - 0.03, 0.02, 0.42, honey, 0, -0.22)
    for (const k of [-1, 1]) {
      box(x + k * (pitch / 2 - 0.022), y - 0.02, d, 0.02, 0.17, 0.44, oak, 0, -0.22)
      box(x, y - 0.02 + k * 0.047, d + k * 0.215, pitch - 0.03, 0.17, 0.02, oak, 0, -0.22)
    }
    for (let n = 0; n < 34; n++) {
      const row = n % 5, col = Math.floor(n / 5) % 5, layer = n > 24 ? 1 : 0
      const u = x + (col - 2 + layer * 0.5) * 0.112 + 0.013 * Math.sin(n * 7), v = (row - 2 + layer * 0.5) * 0.08
      const tone = kind === 'cucumber' ? [0.036, 0.034, 0.075] : kind === 'potato' ? [0.056, 0.042, 0.046] : [0.047, 0.045, 0.047]
      produce(u, y - 0.055 + v * 0.22 + layer * 0.055, d + v, ...tone, n % 4 === 1 ? color - 0x0c0a06 : color, 0.3 * Math.sin(n * 3), kind === 'cucumber' ? 0.3 * Math.sin(n) : 0)
    }
    classics.ticket(kind, x, y - 0.055, d - 0.238, 0.25, 0.085, 0, -1)
  }
  for (const u of [greens.left + 0.03, greens.left + pitch, greens.left + 2 * pitch, greens.right - 0.03]) {
    box(u, 0.13, greens.front + 0.12, 0.05, 0.26, 0.05, dark)
    box(u, 0.35, greens.front + 0.62, 0.05, 0.7, 0.05, dark)
  }
  // The inside of the red door on the end wall, with a bar across it.
  const door = 1.4
  box(right - 0.02, 1.1, door, 0.05, 2.2, 1.14, 0x652c30)
  box(right - 0.05, 1.08, door, 0.03, 2.1, 1.0, 0xa85554)
  for (const y of [0.62, 1.38]) box(right - 0.072, y, door, 0.02, 0.1, 0.94, 0x8a4342)
  box(right - 0.1, 1.05, door, 0.03, 0.075, 1.3, 0x4b4f52)
  for (const k of [-1, 1]) box(right - 0.09, 1.05, door + k * 0.56, 0.08, 0.13, 0.05, 0x383b3d)
  box(right - 0.125, 0.99, door + 0.42, 0.03, 0.09, 0.075, 0xc7a24c)
  print('shut', right - 0.071, 1.62, door, 0.5, 0.326, -1, 0)
  for (const [z, high] of [[crates.front + 0.31, 2], [crates.back - 0.31, 1]]) for (let j = 0; j < high; j++) {
    const x = crates.left + 0.25, y = j * 0.29
    box(x, y + 0.015, z, 0.44, 0.02, 0.56, 0x8a6239)
    for (const k of [-1, 1]) for (const h of [0.07, 0.17, 0.25]) {
      box(x + k * 0.215, y + h, z, 0.015, 0.06, 0.58, 0xa97b4a)
      box(x, y + h, z + k * 0.285, 0.44, 0.06, 0.015, 0xa97b4a)
    }
    print('lemonade', x - 0.226, y + 0.17, z, 0.36, 0.108, -1, 0)
    if (j === high - 1) for (let n = 0; n < 20; n++) if (n % 9 !== 5)
      classics.place(['buratino', 'kremsoda', 'sayany'][(n + j + high) % 3], x + (n % 4 - 1.5) * 0.098, y + 0.028, z + (Math.floor(n / 4) - 2) * 0.106, -Math.PI / 2 + n * 0.7, { back: true })
  }
  // Two sacks leaning on the wall.
  for (const [k, id] of [[-1, 'sugar'], [1, 'flour']]) {
    const z = (sacks.front + sacks.back) / 2 + k * 0.235, x = sacks.left + 0.3
    produce(x, 0.34, z, 0.2, 0.36, 0.225, k < 0 ? 0xe5ddc8 : 0xefe9d9)
    produce(x, 0.1, z, 0.215, 0.13, 0.235, k < 0 ? 0xdcd3bc : 0xe7e0cd)
    produce(x + 0.02, 0.71, z, 0.07, 0.07, 0.12, 0xe9e2cf)
    cylinder(x + 0.01, 0.66, z, 0.085, 0.02, 0x8a6a45)
    print(id, x - 0.203, 0.36, z, 0.27, 0.27, -1, 0)
  }
  print('calendar', right - 0.02, 1.72, (sacks.front + sacks.back) / 2, 0.52, 0.73, -1, 0)
}
