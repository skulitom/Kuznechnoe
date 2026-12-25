import * as T from 'three'
import { abacus, board, register, saucer, scales, showcase } from './everestStock.js'
import { geranium, offered } from './grocerStock.js'
import { loaf, loafSize } from './loaves.js'
import { bright, facing, pierced, side as against, spread } from './shopKit.js'
import { iceBaskets, pastry, shopkeeper } from './sunStock.js'
import { household } from './volcanoGoods.js'
import { arch, bench, blocks, chest, counter, covered, crates, forest, fridges, greens, height, opening, room, sellers, wall } from './volcanoPlan.js'

const { PI, sin, floor } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const plaster = lit(0xf7f1e2), ochre = lit(0xe8cd92, 1.2), mint = lit(0xaed2cb, 1.2), lava = 0xc4491f, teal = 0x2f7f86, enamel = lit(0xf4f3ec, 1.22)
const wood = 0xc58d54, dark = 0x7a4a2c, honey = 0xdab07a, chrome = 0xb9bdbf, steel = 0xaeb4b4, ink = 0x2b2f35, brick = lit(0xbf6a40, 1.1), marble = lit(0xe8dfcd, 1.1)
const painted = 1.5

// Each bay behind the counter, lowest shelf first, read from left to right.
const five = [0.56, 0.9, 1.24, 1.58, 1.92]
export const stock = {
  drinks: ['polustrovo istochnik polustrovo', 'nikola ochakovo nikola', 'buratino kremsoda sayany', 'pepsi buratino sayany pepsi', 'borjomi ess17 narzan ess4'],
  jars: ['ogurtsy kabachok lecho', 'lecho ogurtsy kabachok', 'kabachok lecho ogurtsy', 'kapusta kilka tresk', 'uksus hren gorchitsa'],
  tins: ['tushonka turist vetchina', 'turist tushonka vetchina', 'goroshek kukuruza goroshek', 'sgush varenka kakao', 'shproty saira kilka'],
  tea: ['rafinad tsikory yachmen', 'slon indian yarlyk', 'krasnodar nuri beseda', 'pele jockey nescafe', 'maisky tea36 ivan'],
  sweets: ['sushki pryanik sushki', 'mishka karakum belochka', 'korovka shapochka klyuchik', 'alenka babaev vdohnov', 'halva limon ptichka'],
  grain: ['muka manka gerkules', 'grechka ris grechka', 'makfa shebek perya', 'sol soda kisel', 'doshirak kurochka rollton'],
  sauce: ['zlato oleina zlato', 'sloboda oleina sloboda', 'mayonez ketchup mayonez', 'provansal gorchitsa hren', 'bigbon rollton kurochka'],
}
const order = ['drinks', 'jars', 'tins', 'tea', 'sweets', 'grain', 'sauce']
export const cold = {
  milk: ['prosto domik petmol piskar', 'steklo kefirchik finkefir', 'smetana tvorog ryazhenka snezhok', 'chudo rastishka massa syrok', 'yantar druzhba volna viola'],
  drinks: ['ochakovo nikola ochakovo', 'istochnik polustrovo istochnik', 'buratino sayany buratino', 'pepsi kremsoda pepsi', 'narzan ess4 borjomi'],
}
export const cases = { meat: ['doktor servelat lyubit molochnaya', 'sosiski salo vologda krestyan', 'rossiysky gollandsky kosichka'], fish: ['seld skumbria seld', 'zefir pryanik semechki', 'krab ikorka ikra'] }
export const loaves = [['kirpich', 'darnitsky'], ['borodinsky', 'kirpich'], ['nareznoy', 'darnitsky'], ['bublik', 'nareznoy']]
// Bins by the right wall: the front row, then the one behind it.
export const bins = [['potato', 0xb48a55], ['carrot', 0xe0762a], ['onion', 0xc98a3c], ['cabbage', 0xb9cf8a], ['semerenko', 0x9dbb4a], ['tomato', 0xd8402c], ['cucumber', 0x4f7f35], ['beet', 0x7a2440]]
const local = new Set(['carrot', 'beet', 'cabbage'])

const walls = {
  back: kit => against(kit, room.left, room.back, 0, -1), front: kit => against(kit, room.right, room.front, 0, 1),
  left: kit => against(kit, room.left, room.front, 1, 0), right: kit => against(kit, room.right, room.back, -1, 0),
  hall: kit => against(kit, wall.right, room.front, 1, 0), goods: kit => against(kit, wall.left, room.back, -1, 0),
}

function shellOfRoom(kit, ground) {
  const { box, panel, print, produce, cylinder } = kit, { left, right, front, back } = room, long = back - front, wide = right - left, deep = (front + back) / 2
  panel(ground, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], [0, 0, 1, 1], bright(1.75, 1.72, 1.66))
  print.glow([[left, height, front], [right, height, front], [right, height, back], [left, height, back]], 0xe9e4d6)
  // Oil paint below, whitewash above, with a line between them.
  const coat = (w, l, r, color, line) => {
    w.box((l + r) / 2, painted / 2, 0.004, r - l, painted, 0.012, color)
    w.box((l + r) / 2, painted + 0.02, 0.006, r - l, 0.04, 0.018, line)
    w.box((l + r) / 2, 0.05, 0.012, r - l, 0.1, 0.02, dark)
  }
  // Boxes darken towards the floor, so whitewash is kept apart from the wall
  // below it, or a long wall and the piece above a door would not match.
  const parted = (lo, hi, put) => { for (const [a, c] of lo < painted && hi > painted ? [[lo, painted], [painted, hi]] : [[lo, hi]]) put(a, c) }
  const [b, l, r, hall, goods] = ['back', 'left', 'right', 'hall', 'goods'].map(id => walls[id](kit))
  for (const [w, run] of [[b, wide], [l, long], [r, long]]) parted(0, height, (a, c) => w.box(run / 2, (a + c) / 2, -0.05, run + 0.1, c - a, 0.1, plaster))
  coat(b, 0, wall.left - left, mint, teal)
  coat(b, wall.right - left, wide, ochre, lava)
  coat(l, 0, long, mint, teal)
  coat(r, 0, long, ochre, lava)
  const x = (wall.left + wall.right) / 2, thick = wall.right - wall.left
  pierced(front, back, 0, height, [{ left: arch.front, right: arch.back, top: arch.top }], (a, c, low, high) => parted(low, high, (lo, hi) => box(x, (lo + hi) / 2, (a + c) / 2, thick, hi - lo, c - a, plaster)))
  for (const [a, c] of [[front, arch.front], [arch.back, back]]) { coat(hall, a - front, c - front, ochre, lava); coat(goods, back - c, back - a, mint, teal) }
  for (const d of [arch.front, arch.back]) for (const s of [wall.left, wall.right]) box(s, arch.top / 2, d, 0.05, arch.top, 0.05, honey)
  for (const s of [wall.left, wall.right]) box(s, arch.top, (arch.front + arch.back) / 2, 0.05, 0.06, arch.back - arch.front + 0.05, honey)

  // The street wall, with the door and the two covered windows.
  const door = { ...opening, sill: 0 }, frames = covered.map(({ low, high, ...c }) => ({ ...c, sill: low, top: high }))
  pierced(left, right, 0, height, [door], (a, c, low, high) => parted(low, high, (lo, hi) => box((a + c) / 2, (lo + hi) / 2, front - 0.02, c - a, hi - lo, 0.04, plaster)))
  const street = walls.front(kit)
  for (const [a, c, color, line] of [[left, wall.left, mint, teal], [wall.right, opening.left - 0.07, ochre, lava], [opening.right + 0.07, right, ochre, lava]]) coat(street, right - c, right - a, color, line)
  for (const u of [opening.left - 0.035, opening.right + 0.035]) box(u, opening.top / 2, front + 0.012, 0.07, opening.top, 0.03, honey)
  box((opening.left + opening.right) / 2, opening.top + 0.035, front + 0.012, opening.right - opening.left + 0.14, 0.07, 0.03, honey)
  for (const { left: a, right: c, sill: lo, top: hi } of frames) {
    const t = right - (a + c) / 2, w = c - a, y = (lo + hi) / 2
    street.art('window', t, y, 0.022, w, hi - lo, bright(1.1))
    for (const s of [-1, 0, 1]) street.box(t + s * w / 2, y, 0.03, s ? 0.08 : 0.05, hi - lo, 0.03, enamel)
    for (const h of [lo, hi, lo + (hi - lo) * 0.7]) street.box(t, h, 0.03, w + 0.08, h === lo || h === hi ? 0.08 : 0.045, 0.03, enamel)
    street.box(t, lo - 0.045, 0.09, w + 0.2, 0.04, 0.2, enamel)
  }
  for (const u of [covered[1].left + 0.34, covered[1].right - 0.4]) geranium({ produce, cylinder }, u, covered[1].low - 0.02, front + 0.1, 0.8)
  // Glass blocks have a plain surround.
  for (const { front: a, back: c, low, high } of blocks) {
    const t = back - (a + c) / 2, w = c - a
    for (const s of [-1, 1]) r.box(t + s * (w / 2 + 0.02), (low + high) / 2, 0.012, 0.04, high - low + 0.08, 0.03, enamel)
    for (const h of [low - 0.02, high + 0.02]) r.box(t, h, 0.012, w, 0.04, 0.03, enamel)
  }
  // Pairs of tubes on rods.
  for (const [u, d] of [[1.6, 2.2], [1.6, 4.9], [3.2, 3.55], [6, 1.9], [6, 4], [8.5, 1.9], [8.5, 4], [10.9, 1.9], [10.9, 4], [7.2, 5.9], [10, 5.9]]) {
    const y = 3.02
    box(u, y + 0.05, d, 1.28, 0.05, 0.22, 0xdcddd6)
    for (const s of [-1, 1]) {
      cylinder(u + s * 0.45, (y + height) / 2 + 0.03, d, 0.006, height - y - 0.06, chrome)
      const v = d + s * 0.055, a = 0.02
      print.glow([[u - 0.6, y, v - a], [u + 0.6, y, v - a], [u + 0.6, y, v + a], [u - 0.6, y, v + a]])
      for (const k of [-a, a]) print.glow([[u - 0.6, y, v + k], [u + 0.6, y, v + k], [u + 0.6, y + 0.03, v + k], [u - 0.6, y + 0.03, v + k]])
    }
  }
}

// An enamel sign on two rods, the same on both sides.
function hanging({ box, cylinder, print }, id, x, y, d, w, h) {
  box(x, y, d, w, h, 0.02, dark)
  for (const s of [-1, 1]) {
    print(id, x, y, d + s * 0.013, w - 0.01, h - 0.01, 0, s)
    cylinder(x + s * w * 0.4, (y + h / 2 + height) / 2, d, 0.004, height - y - h / 2, chrome)
  }
}

// Shelves behind the sellers, with cupboards below and a mural above.
function backShelves(kit) {
  const { classics } = kit, w = against(kit, counter.left, room.back, 0, -1), all = counter.right - counter.left, pitch = all / 8, deep = 0.4, top = 2.26
  w.box(all / 2, 0.27, deep / 2 - 0.02, all, 0.54, deep - 0.05, dark)
  for (let i = 0; i < 16; i++) w.box((i + 0.5) * pitch / 2, 0.29, deep - 0.04, pitch / 2 - 0.04, 0.42, 0.02, wood)
  for (let i = 0; i <= 8; i++) w.box(Math.min(all - 0.014, Math.max(0.014, i * pitch)), (0.54 + top) / 2, deep / 2, 0.028, top - 0.54, deep - 0.02, wood)
  w.box(all / 2, (0.54 + top) / 2, 0.012, all, top - 0.54, 0.024, lit(0xefdcb6, 1.15))
  for (const y of [...five, top]) w.box(all / 2, y - 0.012, deep / 2, all, 0.024, deep - 0.02, wood)
  w.box(all / 2, top + 0.09, deep - 0.05, all, 0.18, 0.06, dark)
  for (let i = 0; i < 8; i++) w.art('head_' + (order[i] ?? 'bread'), (i + 0.5) * pitch, top + 0.09, deep - 0.017, pitch - 0.05, 0.15)
  for (const [i, id] of order.entries()) for (const [j, y] of five.entries()) {
    const [x, , d] = w.at((i + 0.5) * pitch, y, 0.03)
    classics.row({ keys: stock[id][j].split(' '), x, y, d, nx: 0, nd: -1, length: pitch - 0.06, front: deep - 0.06, room: (five[j + 1] ?? top) - y - 0.03 })
  }
  // Bread lies on the last bay, ends to the room.
  const t = 7.5 * pitch
  for (const [j, kinds] of loaves.entries()) {
    const y = five[j + 1], n = 5
    w.box(t, y + 0.035, deep - 0.02, pitch - 0.06, 0.07, 0.016, dark)
    for (let k = 0; k < n; k++) for (let m = 0; m < 2; m++) {
      if ((k * 3 + j * 5 + m) % 9 === 4) continue
      const kind = kinds[k < 3 ? 0 : 1], [p, q, r] = loafSize[kind], [x, , d] = w.at(t + (k - 2) * (pitch - 0.08) / n, y, deep - 0.1 - m * 0.16)
      offered(kit, kind, [x, y + 0.012, d], [r, q, p], () => loaf({ ...kit, box: (u, h, z, a, b, c, ...more) => kit.box(x + z - d, h, d + u - x, c, b, a, ...more), produce: (u, h, z, a, b, c, ...more) => kit.produce(x + z - d, h, d + u - x, c, b, a, ...more) }, kind, x, y + 0.012, d, 0.9 + ((k * 7 + m * 3 + j) % 5) * 0.045), { open: true })
    }
    for (const [k, kind] of kinds.entries()) { const [x, , d] = w.at(t + (k ? 0.3 : -0.22) * pitch, y, deep - 0.01); classics.ticket(kind, x, y + 0.035, d, 0.17, 0.056, 0, -1) }
  }
  const tall = all * 218 / 1980
  w.box(all / 2, 2.58 + tall / 2, 0.01, all - 0.06, tall + 0.04, 0.02, dark)
  w.art('mural', all / 2, 2.58 + tall / 2, 0.024, all - 0.14, tall - 0.03, bright(1.12))
}

// One long counter: drinks on tap, scales, cold meat, the till and fish.
function serving(kit) {
  const { box, cylinder, produce, print } = kit, deep = counter.back - counter.front, how = { deep, coat: enamel, inset: brick }
  const w = against(kit, counter.left, counter.back, 0, -1), all = counter.right - counter.left, top = 0.98
  board(kit, w, 0, 2.15, { ...how, top: marble })
  showcase(kit, w, 2.15, 4.15, cases.meat, { ...how, top: 1.24, shelves: [0.5, 0.76, 1.01] })
  board(kit, w, 4.15, 5.4, { ...how, top: marble })
  showcase(kit, w, 5.4, all, cases.fish, { ...how, top: 1.24, shelves: [0.5, 0.76, 1.01] })
  scales(kit, sellers[0][0] + 0.12, top, counter.front + 0.3)
  register(kit, sellers[1][0] - 0.12, top, counter.front + 0.32)
  saucer(kit, sellers[1][0] + 0.2, top, counter.front + 0.12)
  abacus(kit, sellers[1][0] + 0.3, top, counter.front + 0.4)
  // Pies under a net, next to the till.
  const x0 = counter.left + 4.42, d0 = counter.front + 0.24
  box(x0, top + 0.012, d0, 0.42, 0.018, 0.4, honey)
  for (let i = 0; i < 4; i++) {
    const u = x0 + (i % 2 - 0.5) * 0.2, d = d0 + (floor(i / 2) - 0.5) * 0.19
    offered(kit, ['pirozhok', 'vatrushka', 'bulochka', 'sloyka'][i], [u, top + 0.022, d], [0.165, 0.095, 0.15], () => pastry(kit, u, top + 0.065, d, [2, 0, 1, 3][i]), { open: true })
  }
  tapsOf(kit, top)
  shopkeeper(kit, print, { position: sellers[0], hair: 0xc99a52, apron: 0xf4efe2, shirt: 0xc4633a, skin: 0xf6c8a4 })
  shopkeeper(kit, print, { position: sellers[1], hair: 0x3f2a20, apron: 0x2f7f86, shirt: 0xf5ead0, skin: 0xefbd97 })
  // Paper and string at the back, and a barrel on its trestle.
  const [bx, bd] = [counter.left + 0.52, 5.94]
  for (const s of [-1, 1]) for (const k of [-1, 1]) box(bx + s * 0.22, 0.3, bd + k * 0.2, 0.05, 0.6, 0.05, dark)
  for (const k of [-1, 1]) box(bx, 0.6, bd + k * 0.2, 0.56, 0.06, 0.06, dark)
  for (const [v, r] of [[-0.25, 0.25], [-0.13, 0.285], [0, 0.3], [0.13, 0.285], [0.25, 0.25]]) cylinder(bx, 0.93, bd + v, r, 0.126, v ? wood : honey, PI / 2)
  for (const [v, r] of [[-0.31, 0.253], [-0.19, 0.278], [0.19, 0.278], [0.31, 0.253]]) cylinder(bx, 0.93, bd + v, r, 0.022, ink, PI / 2)
  produce(bx, 1.235, bd, 0.03, 0.03, 0.03, dark)
}

// Three taps on one pipe. The first pours kvass for whoever asks.
function tapsOf(kit, top) {
  const { box, cylinder, produce, print } = kit, d = counter.front + 0.3, x = counter.left + 0.62
  for (const s of [-1, 1]) cylinder(x + s * 0.33, top + 0.2, d + 0.05, 0.028, 0.4, chrome)
  cylinder(x, top + 0.4, d + 0.05, 0.034, 0.8, chrome, 0, PI / 2)
  box(x, top + 0.014, d - 0.06, 0.86, 0.026, 0.3, steel)
  for (let i = 0; i < 14; i++) box(x - 0.39 + i * 0.06, top + 0.029, d - 0.06, 0.03, 0.004, 0.24, 0x5b6468)
  const pour = (u, beer) => {
    cylinder(u, top + 0.09, d - 0.1, 0.04, 0.115, beer)
    cylinder(u, top + 0.158, d - 0.1, 0.041, 0.026, 0xf6ead0)
    for (const h of [0.06, 0.13]) box(u + 0.055, top + h, d - 0.1, 0.034, 0.012, 0.014, 0xdce6e4)
    box(u + 0.072, top + 0.095, d - 0.1, 0.012, 0.08, 0.014, 0xdce6e4)
  }
  for (const [k, id] of ['kvass', 'dark', 'pale'].entries()) {
    const u = x + (k - 1) * 0.27
    cylinder(u, top + 0.38, d - 0.02, 0.016, 0.13, chrome, PI / 2)
    cylinder(u, top + 0.33, d - 0.08, 0.012, 0.09, chrome)
    cylinder(u, top + 0.47, d - 0.03, 0.012, 0.13, ink)
    produce(u, top + 0.55, d - 0.03, 0.022, 0.03, 0.022, [0x7b4218, 0x3a1c10, 0xc98a1f][k])
    print(id, u, top + 0.4, d - 0.09, 0.15, 0.15)
  }
  offered(kit, 'kruzhka', [x - 0.27, top + 0.03, d - 0.06], [0.24, 0.5, 0.3], () => pour(x - 0.27, 0x7a3f18), { open: true, refill: 3 })
  // Clean mugs upside down on a tray.
  for (let i = 0; i < 6; i++) { const u = x + 0.56 + (i % 3) * 0.1, v = d - 0.1 + floor(i / 3) * 0.12; cylinder(u, top + 0.06, v, 0.04, 0.115, 0xd9e5e4); cylinder(u, top + 0.118, v, 0.036, 0.004, 0xb5c9ca) }
  hanging(kit, 'taps', x + 0.24, 2.44, counter.front + 0.24, 1.45, 0.202)
}

// Tall fridges with glass doors, side by side along a wall. Each has a coat
// colour and five shelves, lowest first.
export function glassFridges({ classics, glass }, w, wide, deep, list) {
  const top = 1.98, levels = [0.28, 0.66, 1.02, 1.36, 1.66]
  for (const [i, { coat, rows }] of list.entries()) {
    const t = (i + 0.5) * wide, l = t - wide / 2 + 0.01, r = t + wide / 2 - 0.01
    w.box(t, 0.12, deep / 2, wide - 0.02, 0.24, deep, enamel)
    spread(l + 0.02, r - 0.02, 9, u => w.box(u, 0.13, deep + 0.002, 0.05, 0.1, 0.006, 0x8d9396))
    w.box(t, 1.1, 0.03, wide - 0.02, 1.74, 0.06, lit(0xe6f1f2, 1.28))
    for (const u of [l + 0.02, r - 0.02]) w.box(u, 1.1, deep / 2, 0.04, 1.74, deep - 0.02, enamel)
    w.box(t, top + 0.09, deep / 2, wide - 0.02, 0.2, deep, coat)
    w.glow([[l + 0.05, top - 0.02, deep - 0.08], [r - 0.05, top - 0.02, deep - 0.08], [r - 0.05, top - 0.02, deep - 0.14], [l + 0.05, top - 0.02, deep - 0.14]])
    for (const [j, y] of levels.entries()) {
      w.box(t, y - 0.01, deep / 2, wide - 0.1, 0.014, deep - 0.12, 0xd3dee0)
      const [x, , d] = w.at(t, y, 0.09)
      classics.row({ keys: rows[j].split(' '), x, y, d, nx: w.nx, nd: w.nd, length: wide - 0.14, front: deep - 0.2, room: (levels[j + 1] ?? top) - y - 0.03, deep: 3 })
    }
    w.pane(glass, [[l + 0.04, 0.27, deep], [r - 0.04, 0.27, deep], [r - 0.04, top - 0.03, deep], [l + 0.04, top - 0.03, deep]])
    for (const u of [l + 0.03, r - 0.03]) w.box(u, 1.12, deep, 0.05, 1.72, 0.03, 0xe3e6e6)
    for (const y of [0.27, top - 0.02]) w.box(t, y, deep, wide - 0.04, 0.05, 0.03, 0xe3e6e6)
    w.box(l + 0.085, 1.12, deep + 0.03, 0.022, 0.42, 0.028, ink)
  }
}

// Loose vegetables in wooden bins by the counter.
function vegetables(kit) {
  const { classics } = kit, w = against(kit, room.right, greens.back, -1, 0), run = greens.back - greens.front, pitch = run / 4, deep = greens.right - greens.left
  const shape = { potato: [0.056, 0.042, 0.046], carrot: [0.026, 0.025, 0.09], beet: [0.052, 0.048, 0.052], cabbage: [0.092, 0.082, 0.092], cucumber: [0.036, 0.034, 0.075] }
  for (const [i, [kind, color]] of bins.entries()) {
    const back = i > 3, t = (i % 4 + 0.5) * pitch, y = back ? 0.74 : 0.48, v0 = back ? 0.2 : deep - 0.21, long = 0.36, slope = 0.24, head = kind === 'cabbage'
    w.box(t, y - 0.1, v0, pitch - 0.03, 0.02, long, honey, slope)
    for (const s of [-1, 1]) {
      w.box(t + s * (pitch / 2 - 0.02), y - 0.02, v0, 0.02, 0.17, long + 0.02, wood, slope)
      w.box(t, y - 0.02 - s * 0.044, v0 + s * long / 2, pitch - 0.03, 0.17, 0.02, wood, slope)
    }
    const tone = shape[kind] ?? [0.047, 0.045, 0.047], [columns, rows] = head ? [2, 2] : kind === 'carrot' ? [6, 2] : [4, 4], count = columns * rows, over = head ? 1 : kind === 'carrot' ? 5 : 6
    for (let n = 0; n < count + over; n++) {
      const layer = n < count ? 0 : 1, m = layer ? n - count : n, col = n % columns, row = floor(n / columns) % rows
      const u = t + ((layer ? m % (columns - 1) + 0.5 : col) - (columns - 1) / 2) * (pitch - 0.09) / columns + 0.008 * sin(n * 7)
      const v = v0 + ((layer ? floor(m / (columns - 1)) % rows * 0.8 + 0.4 : row) - (rows - 1) / 2) * (long - 0.04) / rows, h = y - 0.09 + tone[1] - (v - v0) * slope + layer * tone[1] * 1.25
      const [x, , d] = w.at(u, 0, v)
      offered(kit, kind, [x, h - tone[1], d], [2 * tone[2], 2 * tone[1], 2 * tone[0]], () => {
        w.ball(u, h, v, ...tone, n % 4 === 1 ? color - 0x0c0a06 : color, 0.2 * sin(n * 3))
        if (head) w.ball(u + 0.02, h + 0.02, v - 0.012, tone[0] * 0.98, tone[1] * 0.98, tone[2] * 0.96, 0xd3e0a6)
        if (kind === 'carrot') w.ball(u, h + 0.012, v + 0.088, 0.01, 0.01, 0.016, 0x5f8a3a)
      }, { open: true })
    }
    if (local.has(kind)) w.art('tag_' + kind, t, y - 0.08, v0 + long / 2 + 0.03, 0.22, 0.077)
    else { const [x, , d] = w.at(t, 0, v0 + long / 2 + 0.03); classics.ticket(kind, x, y - 0.08, d, 0.22, 0.075, -1, 0) }
  }
  w.box(run / 2, 0.17, deep - 0.08, run, 0.34, 0.03, wood)
  for (const t of [0.02, run - 0.02]) w.box(t, 0.3, deep / 2, 0.04, 0.6, deep - 0.06, wood)
}

// Ice cream by the door, and crates of lemonade.
function byTheDoor(kit) {
  const { box, print, classics, glass, shop } = kit, { left, right, front, back } = chest, x = (left + right) / 2, d = (front + back) / 2, long = right - left, deep = back - front, blue = 0x3f8fc8, street = walls.front(kit)
  box(x, 0.05, d, long - 0.1, 0.1, deep - 0.1, ink)
  box(x, 0.41, d, long, 0.64, deep, blue)
  for (const v of [front + 0.025, back - 0.025]) box(x, 0.79, v, long, 0.14, 0.05, blue)
  for (const u of [left + 0.025, right - 0.025]) box(u, 0.79, d, 0.05, 0.14, deep, blue)
  print('chest', x, 0.43, back + 0.005, long - 0.06, 0.6, 0, 1, bright(1.15))
  for (const v of [front + 0.025, back - 0.025]) box(x, 0.875, v, long + 0.02, 0.03, 0.07, 0xdfe3e3)
  for (const u of [left + 0.02, right - 0.02]) box(u, 0.875, d, 0.06, 0.03, deep, 0xdfe3e3)
  box(x, 0.735, d, long - 0.1, 0.016, deep - 0.1, 0xeef4f5)
  shop.wall(x, 0.36, d, long, 0.72, deep)
  iceBaskets({ box }, classics, { x, d, w: long, deep: 0.27, floor: 0.744 })
  for (const [a, b, y] of [[left + 0.03, x + 0.06, 0.9], [x - 0.04, right - 0.03, 0.916]]) {
    kit.panel(glass, [[a, y, back - 0.03], [b, y, back - 0.03], [b, y, front + 0.03], [a, y, front + 0.03]])
    for (const u of [a, b]) box(u, y, d, 0.022, 0.016, deep - 0.06, 0xc9cfd0)
  }
  street.box(room.right - 9.08, 2.0, 0.016, 1.5, 0.29, 0.03, dark)
  street.art('ice', room.right - 9.08, 2.0, 0.034, 1.46, 0.259, bright(1.1))
  const w = (crates.right - crates.left) / 2, l = crates.back - crates.front, z = (crates.front + crates.back) / 2, tall = 0.27
  for (const i of [0, 1]) for (let k = 0; k < (i ? 2 : 3); k++) {
    const u = crates.left + (i + 0.5) * w, y = 0.02 + k * (tall + 0.012), last = k === (i ? 1 : 2)
    box(u, y + 0.012, z, w - 0.03, 0.02, l - 0.02, honey)
    for (const s of [-1, 1]) for (const h of [0.07, 0.19]) { box(u, y + h, z + s * (l / 2 - 0.02), w - 0.03, 0.09, 0.016, honey); box(u + s * (w / 2 - 0.024), y + h, z, 0.016, 0.09, l - 0.03, wood) }
    print('crate', u, y + 0.19, crates.back - 0.005, w - 0.1, 0.085, 0, 1)
    if (last) for (let n = 0; n < 12; n++) if (n % 7 !== 3) classics.place(['buratino', 'sayany', 'kremsoda'][n % 3], u + (n % 4 - 1.5) * 0.112, y + 0.024, z + (floor(n / 4) - 1) * 0.13, PI + 0.3 * sin(n * 5), {})
  }
}

// What people bring in from the woods and gardens. Most of it is for show.
function forestTable(kit) {
  const { box, cylinder, produce, sheet, print } = kit, { left, right, front, back } = forest, x = (left + right) / 2, d = (front + back) / 2, top = 0.76, wide = right - left, deep = back - front
  for (const u of [left + 0.08, right - 0.08]) for (const v of [front + 0.07, back - 0.07]) box(u, top / 2, v, 0.06, top, 0.06, wood)
  box(x, top - 0.02, d, wide, 0.035, deep, honey)
  box(x, 0.2, d, wide - 0.12, 0.025, deep - 0.12, honey)
  const check = print.crop('check')
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    const a = left + i * wide / 5, b = a + wide / 5, v = d + s * (deep / 2 + 0.006)
    sheet(check.map, [[[a, top + 0.003, v], [b, top + 0.003, v]], [[a, top - 0.2, v + s * 0.012], [b, top - 0.2, v + s * 0.012]]].map(row => s < 0 ? row : row.map(([, y, z], k) => [k ? a : b, y, z])), { uv: check.uv, color: bright(1.1) })
    sheet(check.map, [[[a, top, d + deep / 2], [b, top, d + deep / 2]], [[a, top, d - deep / 2], [b, top, d - deep / 2]]], { uv: check.uv, color: bright(1.05) })
  }
  // Honey and lingonberry jam, two jars high.
  const jar = (u, y, v, r, h, inside, lid) => { cylinder(u, y + h / 2, v, r, h, inside); cylinder(u, y + h + 0.008, v, r * 0.9, 0.022, lid) }
  for (const [id, inside, lid, at] of [['honey', 0xe0962a, 0xf4efe2, left + 0.24], ['jam', 0x9c2430, 0xc8a24a, left + 0.66]]) for (let k = 0; k < 9; k++) {
    const high = k > 5, u = at + ((high ? k - 6 : k % 3) - 1) * 0.115, v = d + (high ? 0 : k < 3 ? -0.06 : 0.06), y = top + (high ? 0.142 : 0)
    offered(kit, id, [u, y, v], [0.092, 0.142, 0.092], () => {
      jar(u, y, v, 0.046, 0.12, inside, lid)
      for (const s of [-1, 1]) print(id, u, y + 0.055, v + s * 0.0475, 0.066, 0.05, 0, s)
    })
    if (!k) for (const s of [-1, 1]) print('tag_' + id, at, top - 0.05, d + s * (deep / 2 + 0.03), 0.22, 0.077, 0, s)
  }
  // A basket of ceps and one of apples from the garden.
  for (const [n, u] of [right - 0.5, right - 0.17].entries()) {
    const v = d + (n ? 0.12 : -0.1)
    for (let k = 0; k < 5; k++) cylinder(u, top + 0.014 + k * 0.026, v, 0.118 + k * 0.009, 0.027, k % 2 ? 0xb98a4e : 0xa6763c)
    if (n) for (let k = 0; k < 8; k++) { const a = k * 0.9, r = k > 5 ? 0.03 : 0.095, p = [u + r * sin(a), top + (k > 5 ? 0.17 : 0.125), v + r * Math.cos(a)]; offered(kit, 'aport', p, [0.09, 0.09, 0.09], () => produce(p[0], p[1] + 0.045, p[2], 0.045, 0.043, 0.045, k % 3 ? 0xb8322a : 0xcf6a35), { open: true }) }
    else for (let k = 0; k < 7; k++) { const a = k * 0.95, r = k ? 0.085 : 0, h = top + (k ? 0.16 : 0.19); cylinder(u + r * sin(a), h, v + r * Math.cos(a), 0.017, 0.07, 0xeee2c8); produce(u + r * sin(a), h + 0.045, v + r * Math.cos(a), 0.046, 0.026, 0.046, k % 2 ? 0x7a4a24 : 0x8f5a2c) }
  }
  // Dried ceps on strings between two posts, under the sign.
  for (const u of [left + 0.05, right - 0.05]) box(u, top + 0.55, d, 0.035, 1.1, 0.035, wood)
  box(x, top + 0.86, d, wide - 0.06, 0.03, 0.03, wood)
  box(x, top + 1.02, d, 1.14, 0.2, 0.024, dark)
  for (const s of [-1, 1]) print('woods', x, top + 1.02, d + s * 0.014, 1.12, 0.186, 0, s, bright(1.08))
  spread(left + 0.12, right - 0.12, 8, (u, i) => {
    const n = 7 + i % 3
    cylinder(u, top + 0.85 - n * 0.022, d, 0.0025, n * 0.045, 0xf4f1e6)
    for (let k = 0; k < n; k++) produce(u + 0.006 * sin(k * 3 + i), top + 0.82 - k * 0.043, d + 0.006 * sin(k * 5), 0.028, 0.013, 0.026, k % 2 ? 0xc9a477 : 0x9a6a3e, 0.4 * sin(k * 2 + i), 0.5 * sin(k + i))
  })
  for (const s of [-1, 1]) print('tag_mushroom', right - 0.5, top - 0.05, d + s * (deep / 2 + 0.03), 0.22, 0.077, 0, s)
  // Birch brooms for the bathhouse on the shelf below.
  spread(left + 0.15, right - 0.1, 6, (u, i) => {
    cylinder(u, 0.3, d - 0.16, 0.02, 0.3, 0xcbb089, PI / 2)
    produce(u, 0.31, d + 0.12, 0.085, 0.07, 0.22, i % 2 ? 0x5f7f3a : 0x6f8f42)
    produce(u + 0.03, 0.34, d + 0.16, 0.06, 0.05, 0.18, 0x7c9a4a, 0.1, 0.2)
  })
  for (const s of [-1, 1]) print('tag_broom', x, 0.42, d + s * (deep / 2 - 0.02), 0.24, 0.084, 0, s)
}

// A bench under the notice board, and what hangs on the other walls.
function odds(kit) {
  const { box, print } = kit, x = (bench.left + bench.right) / 2, long = bench.right - bench.left, street = walls.front(kit), hall = walls.hall(kit), goods = walls.goods(kit)
  for (let k = 0; k < 4; k++) box(x, 0.45, bench.front + 0.07 + k * 0.095, long, 0.03, 0.082, k % 2 ? 0x3f7355 : 0x376a4d)
  for (const s of [-1, 1]) { box(x + s * (long / 2 - 0.16), 0.22, (bench.front + bench.back) / 2, 0.05, 0.43, 0.32, 0x2d5641) }
  street.box(room.right - x, 1.66, 0.014, 1.42, 0.98, 0.026, dark)
  street.art('notices', room.right - x, 1.66, 0.03, 1.36, 0.921, bright(1.08))
  street.art('clock', room.right - (opening.left + opening.right) / 2, 2.72, 0.02, 0.36, 0.36, bright(1.1))
  hall.art('calendar', 0.62, 1.72, 0.022, 0.5, 0.708, bright(1.1))
  hall.art('order', 3.8, 1.72, 0.022, 0.72, 0.514, bright(1.12))
  const gate = (arch.front + arch.back) / 2
  hall.box(gate - room.front, 2.72, 0.014, 1.86, 0.33, 0.026, dark)
  hall.art('home', gate - room.front, 2.72, 0.03, 1.82, 0.302, bright(1.1))
  goods.box(room.back - gate, 2.72, 0.014, 1.86, 0.33, 0.026, dark)
  goods.art('food', room.back - gate, 2.72, 0.03, 1.82, 0.302, bright(1.1))
  // A string bag somebody left on the bench, with a loaf in it.
  const u = bench.right - 0.28
  box(u, 0.56, bench.front + 0.24, 0.24, 0.17, 0.13, 0xb98f5c)
  loaf(facing(kit, u, bench.front, 0, 1), 'nareznoy', 0, 0.64, -0.24, 0.96)
}

export function* fitOut(kit, ground) {
  shellOfRoom(kit, ground)
  yield
  backShelves(kit)
  yield
  serving(kit)
  yield
  glassFridges(kit, against(kit, room.right, fridges.back, -1, 0), (fridges.back - fridges.front) / 2, fridges.right - fridges.left, [{ coat: lit(0x2c78b5, 1.1), rows: cold.milk }, { coat: lit(0xc4491f, 1.1), rows: cold.drinks }])
  for (const part of [vegetables, byTheDoor, forestTable, odds, household]) {
    yield
    part(kit)
  }
}
