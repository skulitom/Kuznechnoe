import * as T from 'three'
import { abacus, board, register, saucer, scales, showcase } from './everestStock.js'
import {
  baskets, bread, butcher, cashier, counter, crates, dairy, drinks, ficus, greens, height, opening, pyramid, racks, radiator, room, service, soda, staffDoor, table, till, windows,
} from './gastronomPlan.js'
import { crops, niche } from './gastronomPrint.js'
import { geranium, offered } from './grocerStock.js'
import { loaf, loafSize } from './loaves.js'
import { blade, bright, facing, pierced, side as against, spread } from './shopKit.js'
import { pastry, shopkeeper } from './sunStock.js'

const { PI, sin, cos, floor } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const plaster = lit(0xf6efe0), enamel = lit(0xf4f4ee, 1.24), green = 0x2f7a45, pale = lit(0x4f9a63, 1.12), chrome = 0xb9bdbf, steel = 0xaeb4b4
const oak = 0xb5804c, honey = 0xd3a065, ink = 0x2b2f35, marble = lit(0xe4ddd0, 1.1)
const long = room.back - room.front, wide = room.right - room.left, tiled = 1.66

// Each bay of the shelves, lowest shelf first, read from left to right.
export const stock = {
  flour: ['muka manka gerkules', 'grechka ris grechka', 'muka gerkules manka', 'ris grechka ris'],
  milk: ['prosto domik petmol piskar prosto domik finkefir', 'steklo kefirchik steklo kefirchik', 'smetana tvorog ryazhenka snezhok smetana massa', 'yantar druzhba syrok aleksandrov volna viola chudo rastishka'],
  tins: ['ogurtsy lecho kabachok', 'tushonka turist vetchina', 'goroshek kukuruza varenka', 'sgush kakao varenka'],
  fish: ['kabachok ogurtsy lecho', 'shproty saira kilka', 'kapusta tresk shproty', 'kilka saira kapusta'],
  tea: ['rafinad tsikory jockey', 'slon indian yarlyk', 'krasnodar nuri beseda', 'pele maisky nescafe ivan'],
  cereal: ['sol muka soda', 'kisel sol rafinad', 'soda kisel spichki', 'sol gorchitsa hren'],
  sweets: ['mishka karakum belochka', 'korovka shapochka klyuchik', 'barbaris mishka korovka', 'alenka babaev vdohnov'],
  biscuits: ['sushki palochki sushki', 'pryanik zefir ptichka', 'halva limon halva', 'gematogen kirieshki semechki'],
  pasta: ['makfa shebek perya', 'perya makfa shebek', 'doshirak kurochka', 'rollton bigbon'],
  sauce: ['zlato oleina', 'mayonez ketchup', 'sloboda zlato', 'provansal gorchitsa hren'],
  lemonade: ['nikola ochakovo nikola', 'buratino kremsoda sayany buratino', 'pepsi buratino pepsi sayany', 'kremsoda sayany buratino pepsi'],
  water: ['polustrovo istochnik polustrovo', 'borjomi narzan ess17 ess4', 'ochakovo istochnik nikola', 'narzan borjomi ess4 ess17'],
  home: ['lotos nyan lotos', 'hozmylo pemolux belizna', 'zemlyanika detmylo chelny salfetki', 'troynoy zhemchug spichki tetrad'],
}
export const cases = { meat: ['doktor servelat lyubit molochnaya', 'sosiski salo vologda krestyan', 'rossiysky gollandsky kosichka'], fish: ['seld skumbria', 'krab ikorka ikra'] }
export const loaves = [['kirpich', 'darnitsky'], ['borodinsky', 'kirpich'], ['nareznoy', 'darnitsky'], ['bublik', 'nareznoy']]
const pies = ['vatrushka', 'bulochka', 'pirozhok', 'sloyka']
// Bins under the window: the front row, then the one behind it.
export const bins = [
  ['potato', 0xb48a55], ['carrot', 0xe0762a], ['beet', 0x7a2440], ['cabbage', 0xb9cf8a], ['onion', 0xc98a3c], ['cucumber', 0x4f7f35],
  ['semerenko', 0x9dbb4a], ['aport', 0xb8322a], ['lemon', 0xf2ce39], ['tomato', 0xd8402c], ['mandarin', 0xee8a22], ['pepper', 0xc42a1c],
]
// What is printed for this shop. The rest have a card in the shared range.
const local = new Set(['carrot', 'beet', 'cabbage'])

function shellOfRoom(kit, { floor: ground, tiles }) {
  const { box, panel, print, produce, cylinder } = kit
  const { left, right, front, back } = room, mid = (left + right) / 2, deep = (front + back) / 2
  panel(ground, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], [0, 0, 1, 1], bright(1.8, 1.77, 1.7))
  box((opening.left + opening.right) / 2, -0.012, 0.15, opening.right - opening.left, 0.034, 0.32, 0x8f8b82)
  // A coffered ceiling with opal globes.
  print.glow([[left, height, front], [right, height, front], [right, height, back], [left, height, back]], 0xe6e2d6)
  for (let x = left + 1.45; x < right - 0.5; x += 1.45) box(x, height - 0.03, deep, 0.09, 0.06, long, 0xefece2)
  for (const d of [2.53, 4.77]) box(mid, height - 0.03, d, wide, 0.06, 0.09, 0xefece2)
  for (const x of [1.75, 4.65, 7.55, 10.45]) for (const d of [1.42, 3.65, 5.9]) {
    cylinder(x, height - 0.02, d, 0.075, 0.04, chrome)
    cylinder(x, height - 0.09, d, 0.012, 0.14, chrome)
    produce(x, height - 0.29, d, 0.15, 0.145, 0.15, bright(1.95, 1.86, 1.62))
  }
  // White tiles to above head height on every wall, a green line and
  // whitewash over it.
  const gaps = [{ ...opening, sill: 0 }, ...windows]
  const faces = [against(kit, left, front, 1, 0), against(kit, right, back, -1, 0), against(kit, left, back, 0, -1)]
  for (const [w, l] of [[faces[0], long], [faces[1], long], [faces[2], wide]]) {
    w.box(l / 2, height / 2, -0.05, l + 0.1, height, 0.1, plaster)
    w.cloth({ map: tiles, uv: [0, 0, l / 1.2, tiled / 1.2] }, [[[0, tiled, 0.004], [l, tiled, 0.004]], [[0, 0, 0.004], [l, 0, 0.004]]], bright(1.13))
    w.box(l / 2, tiled + 0.02, 0.008, l, 0.045, 0.02, green)
    w.box(l / 2, 0.05, 0.01, l, 0.1, 0.02, 0x7d6a60)
  }
  const street = against(kit, right, front, 0, 1), cut = (lo, hi, put) => pierced(left, right, lo, hi, gaps.filter(g => g.sill < hi && g.top > lo).map(g => ({ ...g, sill: Math.max(lo, g.sill), top: Math.min(hi, g.top) })), put)
  cut(0, height, (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, front - 0.02, r - l, hi - lo, 0.04, plaster))
  cut(0, tiled, (l, r, lo, hi) => {
    const a = right - r, b = right - l
    street.cloth({ map: tiles, uv: [a / 1.2, (tiled - hi) / 1.2, (b - a) / 1.2, (hi - lo) / 1.2] }, [[[a, hi, 0.004], [b, hi, 0.004]], [[a, lo, 0.004], [b, lo, 0.004]]], bright(1.13))
  })
  cut(tiled, tiled + 0.045, (l, r, lo, hi) => box((l + r) / 2, (lo + hi) / 2, front + 0.004, r - l, hi - lo, 0.02, green))
  for (const { left: l, right: r, top, sill = 0 } of gaps) {
    for (const x of [l - 0.035, r + 0.035]) box(x, (sill + top) / 2, front + 0.012, 0.07, top - sill, 0.026, enamel)
    box((l + r) / 2, top + 0.035, front + 0.012, r - l + 0.14, 0.07, 0.026, enamel)
    if (sill) box((l + r) / 2, sill - 0.02, front + 0.06, r - l + 0.2, 0.04, 0.22, marble)
  }
  const { left: l, right: r, sill } = windows[1]
  geranium({ produce, cylinder }, l + 0.4, sill, front + 0.06, 0.8)
  geranium({ produce, cylinder }, r - 0.3, sill, front + 0.06, 0.7)
}

// White steel shelving: a back, uprights and a painted name over every bay.
function shelving(kit, w, pitch, list, { deep, levels, top }) {
  const { classics } = kit, sign = 0.17
  for (const [i, id] of list.entries()) {
    const t = (i + 0.5) * pitch
    w.box(t, 0.05, deep / 2 - 0.03, pitch, 0.1, deep - 0.08, ink)
    w.box(t, top / 2 + 0.05, 0.01, pitch, top - 0.1, 0.02, enamel)
    for (const s of [-1, 1]) w.box(t + s * (pitch / 2 - 0.012), top / 2 + 0.05, deep / 2, 0.024, top - 0.1, deep, enamel)
    for (const y of [...levels, top]) w.box(t, y - 0.01, deep / 2, pitch - 0.05, 0.02, deep - 0.01, enamel)
    w.box(t, top + sign / 2, deep - 0.03, pitch - 0.01, sign, 0.05, green)
    w.art('head_' + id, t, top + sign / 2, deep - 0.002, pitch - 0.04, sign - 0.02)
    for (const [j, y] of levels.entries()) {
      const keys = stock[id]?.[j]
      if (!keys) continue
      const [x, , d] = w.at(t, y, 0.02)
      classics.row({ keys: keys.split(' '), x, y, d, nx: w.nx, nd: w.nd, length: pitch - 0.07, front: deep - 0.045, room: (levels[j + 1] ?? top) - y - 0.03, deep: 3 })
    }
  }
}

// Loaves on slanted slats, with a fork on a string to test how fresh they are.
function bakery(kit) {
  const { classics, shop } = kit, pitch = (bread.back - bread.front) / 3, deep = bread.right - bread.left, top = 2.05
  const w = against(kit, room.left, bread.front, 1, 0), turned = facing(kit, room.left, bread.front, 1, 0), levels = [0.5, 0.86, 1.22, 1.58]
  for (const i of [0, 1]) {
    const t = (i + 0.5) * pitch
    w.box(t, 0.21, deep / 2, pitch - 0.02, 0.42, deep - 0.03, honey)
    for (const s of [-1, 1]) { w.box(t + s * (pitch / 2 - 0.016), top / 2, deep / 2, 0.032, top, deep, oak); w.box(t + s * pitch / 4, 0.23, deep - 0.01, pitch / 2 - 0.06, 0.32, 0.02, oak) }
    for (let y = 0.52; y < top; y += 0.14) w.box(t, y, 0.02, pitch - 0.05, 0.08, 0.018, honey)
    w.box(t, top - 0.012, deep / 2, pitch, 0.024, deep, oak)
    w.box(t, top + 0.095, deep - 0.03, pitch - 0.01, 0.19, 0.05, green)
    w.art(i ? 'head_loaves' : 'head_bread', t, top + 0.095, deep - 0.002, pitch - 0.04, 0.17)
    for (const [j, y] of levels.entries()) {
      for (const v of [0.08, 0.2, 0.32, 0.44]) w.box(t, y - 0.012 - (v - 0.26) * 0.22, v, pitch - 0.07, 0.016, 0.07, honey, 0.21)
      w.box(t, y - 0.005 - 0.045, deep - 0.012, pitch - 0.07, 0.07, 0.016, oak)
      const buns = i && j === 3
      if (buns) {
        for (let n = 0; n < 12; n++) {
          if (n === 5) continue
          const u = t + (n % 6 - 2.5) * 0.215, v = 0.18 + floor(n / 6) * 0.17, at = w.at(u, y - (v - 0.26) * 0.22, v)
          offered(kit, pies[floor(n % 6 / 1.5)], at, [0.15, 0.095, 0.165], () => pastry(turned, u, at[1] + 0.05, -v, floor(n % 6 / 1.5)), { open: true })
        }
        continue
      }
      const kinds = loaves[(j + i * 2) % 4]
      for (let n = 0; n < 5; n++) for (let k = 0; k < 2; k++) {
        if ((n * 3 + j * 5 + k + i) % 9 === 4) continue
        const kind = kinds[n < 3 ? 0 : 1], u = t + (n - 2) * (pitch - 0.1) / 5, v = deep - 0.13 - k * 0.17, at = w.at(u, y - (v - 0.26) * 0.22, v), [p, q, r] = loafSize[kind]
        offered(kit, kind, at, [r, q, p], () => loaf(turned, kind, u, at[1], -v, 0.9 + ((n * 7 + k * 3 + j) % 5) * 0.045), { open: true })
      }
      for (const [n, kind] of kinds.entries()) {
        const [x, , d] = w.at(t + (n ? 0.3 : -0.2) * pitch, y, deep + 0.002)
        classics.ticket(kind, x, y - 0.05, d, 0.18, 0.06, 1, 0)
      }
    }
  }
  shop.wall((bread.left + bread.right) / 2, 0.21, (bread.front + bread.back) / 2, deep - 0.04, 0.42, bread.back - bread.front)
  // The fork, on a string from the upright between the two bays.
  w.rod(pitch, 1.28, deep + 0.02, 0.003, 0.5, 0xf4f1e6)
  w.box(pitch, 0.98, deep + 0.022, 0.022, 0.13, 0.012, oak)
  for (const u of [-0.012, 0, 0.012]) w.box(pitch + u, 0.87, deep + 0.022, 0.004, 0.1, 0.004, steel)
  w.box(pitch, 0.92, deep + 0.022, 0.03, 0.008, 0.005, steel)
  // Flour and grains stand on steel shelves next to it.
  const next = against(kit, room.left, bread.front + 2 * pitch, 1, 0)
  shelving(kit, next, pitch, ['flour'], { deep, levels: [0.42, 0.82, 1.22, 1.62], top: 2.05 })
  next.box(pitch / 2, 0.26, deep / 2, pitch - 0.05, 0.3, deep - 0.03, enamel)
}

// An open cabinet of milk, lit from the top.
function milk(kit) {
  const { classics, glass } = kit, w = against(kit, dairy.left, dairy.back, 0, -1), l = dairy.right - dairy.left, deep = dairy.back - dairy.front
  w.box(l / 2, 0.16, deep / 2, l, 0.32, deep, enamel)
  w.box(l / 2, 0.05, deep / 2 - 0.03, l - 0.04, 0.1, deep, ink)
  for (let i = 0; i < 22; i++) w.box(l / 2 - 1 + i * 0.095, 0.17, deep + 0.002, 0.05, 0.1, 0.006, 0x8d9396)
  w.box(l / 2, 1.12, 0.04, l, 1.66, 0.08, lit(0xe3f0f2, 1.3))
  for (const t of [0.03, l - 0.03]) {
    w.box(t, 1.12, deep / 2 - 0.05, 0.06, 1.64, deep - 0.1, enamel)
    w.pane(glass, [[t, 0.33, deep - 0.1], [t, 0.33, deep], [t, 0.8, deep], [t, 0.95, deep - 0.1]])
  }
  w.box(l / 2, 2.04, deep / 2 - 0.02, l, 0.24, deep - 0.04, green)
  w.art('head_milk', l / 2, 2.04, deep - 0.034, 1.7, 0.229)
  w.glow([[0.1, 1.915, deep - 0.12], [l - 0.1, 1.915, deep - 0.12], [l - 0.1, 1.915, deep - 0.2], [0.1, 1.915, deep - 0.2]])
  const levels = [0.36, 0.78, 1.18, 1.54]
  for (const [j, y] of levels.entries()) {
    const reach = deep - 0.06 - j * 0.07
    w.box(l / 2, y - 0.012, reach / 2 + 0.03, l - 0.12, 0.018, reach - 0.06, 0xd8e2e3)
    const [x, , d] = w.at(l / 2, y, 0.09)
    classics.row({ keys: stock.milk[j].split(' '), x, y, d, nx: 0, nd: -1, length: l - 0.16, front: reach - 0.14, room: (levels[j + 1] ?? 1.9) - y - 0.03, deep: 3 })
  }
  // Paper pyramids of milk come in wire crates.
  const x = (crates.left + crates.right) / 2, d = crates.front + 0.32, half = 0.31
  for (const [n, y] of [0.02, 0.32, 0.62].entries()) {
    for (const s of [-1, 1]) for (const h of [0.02, 0.12, 0.24]) {
      kit.box(x + s * half, y + h, d, 0.012, 0.014, 2 * half, steel)
      kit.box(x, y + h, d + s * half, 2 * half, 0.014, 0.012, steel)
    }
    for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
      kit.box(x - half + i * half / 3, y + 0.13, d + s * half, 0.008, 0.24, 0.008, steel)
      kit.box(x + s * half, y + 0.13, d - half + i * half / 3, 0.008, 0.24, 0.008, steel)
    }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      if (n === 2 && (i * 5 + j * 3) % 8 === 1) continue
      const under = n < 2
      if (under && j) continue
      classics.place('treugolnik', x + (i - 1.5) * 0.146, y + 0.03, d + (j - 1.5) * 0.146, (i + j) % 2 ? PI : 0, { under })
    }
  }
}

// Loose vegetables in wooden bins. The sill of the window is just above.
function vegetables(kit) {
  const { box, produce, print, classics } = kit, pitch = (greens.right - greens.left) / 6, wide = greens.right - greens.left, mid = (greens.left + greens.right) / 2
  const shape = { potato: [0.056, 0.042, 0.046], carrot: [0.026, 0.025, 0.09], beet: [0.052, 0.048, 0.052], cabbage: [0.098, 0.086, 0.098], cucumber: [0.036, 0.034, 0.075], pepper: [0.04, 0.038, 0.05] }
  for (const [i, [kind, color]] of bins.entries()) {
    const back = i > 5, x = greens.left + (i % 6 + 0.5) * pitch, y = back ? 0.68 : 0.46, d = greens.back - (back ? 0.67 : 0.23)
    box(x, y - 0.1, d, pitch - 0.03, 0.02, 0.42, honey, 0, 0.22)
    for (const k of [-1, 1]) {
      box(x + k * (pitch / 2 - 0.02), y - 0.02, d, 0.02, 0.17, 0.44, oak, 0, 0.22)
      box(x, y - 0.02 + k * 0.047, d - k * 0.215, pitch - 0.03, 0.17, 0.02, oak, 0, 0.22)
    }
    const tone = shape[kind] ?? [0.047, 0.045, 0.047], head = kind === 'cabbage', [columns, rows] = head ? [3, 2] : kind === 'carrot' ? [8, 2] : [5, 5]
    const count = columns * rows, over = head ? 2 : kind === 'carrot' ? 7 : 9
    for (let n = 0; n < count + over; n++) {
      const layer = n < count ? 0 : 1, col = n % columns, row = floor(n / columns) % rows, m = layer ? n - count : n
      const u = x + ((layer ? m % (columns - 1) + 0.5 : col) - (columns - 1) / 2) * (pitch - 0.1) / columns + 0.009 * sin(n * 7)
      const v = ((layer ? floor(m / (columns - 1)) % rows * 0.8 + 0.4 : row) - (rows - 1) / 2) * 0.4 / rows
      const h = y - 0.09 + tone[1] - v * 0.22 + layer * tone[1] * 1.25
      const lay = () => {
        produce(u, h, d + v, ...tone, n % 4 === 1 ? color - 0x0c0a06 : color, 0.2 * sin(n * 3), kind === 'cucumber' ? 0.3 * sin(n) : 0)
        // A cabbage keeps an outer leaf, a carrot a stub of green.
        if (head) produce(u + 0.02, h + 0.02, d + v - 0.012, tone[0] * 0.98, tone[1] * 0.98, tone[2] * 0.96, 0xd3e0a6)
        if (kind === 'carrot') produce(u, h + 0.012, d + v + 0.088, 0.01, 0.01, 0.016, 0x5f8a3a)
        if (kind === 'pepper') produce(u, h + 0.02, d + v + 0.045, 0.009, 0.012, 0.014, 0x5f8a3a)
      }
      offered(kit, kind, [u, h - tone[1], d + v], tone.map(r => 2 * r), lay, { open: true })
    }
    // The cards stand along the front edge of each bin.
    if (local.has(kind)) print('tag_' + kind, x, y - 0.07, d + 0.236, 0.24, 0.088, 0, 1)
    else classics.ticket(kind, x, y - 0.07, d + 0.236, 0.25, 0.085, 0, 1)
  }
  box(mid, 0.16, greens.back - 0.1, wide, 0.32, 0.03, oak)
  for (const x of [greens.left + 0.02, greens.right - 0.02]) box(x, 0.28, (greens.front + greens.back) / 2, 0.04, 0.56, greens.back - greens.front - 0.1, oak)
  // The name hangs from the ceiling in front of the window.
  hanging(kit, 'head_greens', 2.65, 2.44, greens.back - 0.12, 1.5, 0.2, 0, 1)
}

// An enamel sign on two rods, the same on both sides.
function hanging({ box, cylinder, print }, id, x, y, d, w, h, nx, nd) {
  box(x, y, d, nx ? 0.02 : w, h, nx ? w : 0.02, green)
  for (const s of [-1, 1]) {
    print(id, x + s * nx * 0.013, y, d + s * nd * 0.013, w - 0.01, h - 0.01, s * nx, s * nd)
    cylinder(x + (nx ? 0 : s * w * 0.4), (y + h / 2 + height) / 2, d + (nx ? s * w * 0.4 : 0), 0.004, height - y - h / 2, chrome)
  }
}

// Two low racks in the middle of the hall, stocked on both sides.
const names = [[['tins', 'fish'], ['tea', 'cereal']], [['sweets', 'biscuits'], ['pasta', 'sauce']]]
function middle(kit) {
  const { box, classics, shop } = kit
  for (const [i, r] of racks.entries()) {
    const d = (r.front + r.back) / 2, deep = (r.back - r.front) / 2, pitch = (r.right - r.left) / 2, how = { deep, levels: [0.14, 0.46, 0.78, 1.08], top: 1.34 }
    shelving(kit, against(kit, r.left, d, 0, -1), pitch, names[i][0], how)
    shelving(kit, against(kit, r.right, d, 0, 1), pitch, names[i][1], how)
    shop.wall((r.left + r.right) / 2, 0.75, d, r.right - r.left, 1.5, 0.03)
    for (const x of [r.left + 0.006, r.right - 0.006]) box(x, 0.77, d, 0.02, 1.48, r.back - r.front, enamel)
  }
  // A pyramid of condensed milk at the end of the first rack.
  const x = (pyramid.left + pyramid.right) / 2, d = (pyramid.front + pyramid.back) / 2, base = 0.42
  box(x, base / 2, d, pyramid.right - pyramid.left, base, pyramid.back - pyramid.front, green)
  box(x, base - 0.01, d, pyramid.right - pyramid.left + 0.03, 0.03, pyramid.back - pyramid.front + 0.03, enamel)
  for (let k = 0; k < 6; k++) for (let i = 0; i < 6 - k; i++) for (let j = 0; j < 6 - k; j++) {
    const edge = !j || !i || i === 5 - k || j === 5 - k
    if (!edge) continue
    const u = (i - (5 - k) / 2) * 0.081, v = (j - (5 - k) / 2) * 0.081
    classics.place('sgush', x + u, base + 0.006 + k * 0.084, d + v, Math.atan2(u, -v + 1e-4) + 0.1 * sin(i * 7 + j), { gain: 0.92 })
  }
}

// The butcher's counter: a glass case, a board to serve over, live carp and
// a case of fish. The great mosaic is on the wall behind.
function butchery(kit) {
  const { box, print, classics } = kit, deep = counter.back - counter.front, how = { deep, coat: enamel, inset: pale }
  const w = against(kit, counter.left, counter.back, 0, -1), all = counter.right - counter.left
  showcase(kit, w, 0, 2.3, cases.meat, { ...how, top: 1.26, shelves: [0.5, 0.76, 1.02] })
  board(kit, w, 2.3, 3.5, { ...how, top: marble })
  showcase(kit, w, 4.62, all, cases.fish, { ...how, top: 1.16, shelves: [0.5, 0.8] })
  scales(kit, counter.left + 2.68, 0.98, counter.front + 0.32)
  // A round of cheese with a wedge gone, a stick of sausage and the knife.
  const { cylinder, produce } = kit, x = counter.left + 3.16, d = counter.front + 0.32
  box(x, 0.992, d, 0.32, 0.022, 0.24, honey)
  cylinder(x - 0.05, 1.045, d + 0.01, 0.085, 0.08, 0xe9b93c)
  cylinder(x - 0.05, 1.045, d + 0.01, 0.087, 0.05, 0xc2392c)
  produce(x + 0.09, 1.03, d + 0.01, 0.034, 0.032, 0.1, 0x9c3a34)
  box(x + 0.015, 1.008, d - 0.09, 0.2, 0.006, 0.026, steel)
  box(x + 0.14, 1.01, d - 0.09, 0.09, 0.016, 0.024, ink)
  tank(kit, w, 3.5, 4.62)
  // Low cupboards by the wall, with jars and wrapping paper on them.
  const back = against(kit, counter.left, room.back, 0, -1)
  back.box(all / 2, 0.45, 0.15, all, 0.9, 0.3, enamel)
  for (let i = 0; i < 7; i++) back.box((i + 0.5) * all / 7, 0.46, 0.304, all / 7 - 0.05, 0.74, 0.014, pale)
  back.box(all / 2, 0.91, 0.16, all + 0.02, 0.03, 0.34, marble)
  for (const [t, keys] of [[0.7, 'ogurtsy lecho kabachok'], [4.55, 'tresk shproty saira']]) {
    const [a, , b] = back.at(t, 0, 0.03)
    classics.row({ keys: keys.split(' '), x: a, y: 0.93, d: b, nx: 0, nd: -1, length: 1.15, front: 0.27, room: 0.34, deep: 2 })
  }
  back.box(3.55, 1.02, 0.16, 0.36, 0.16, 0.26, lit(0xc9ab7c, 1.1))
  back.box(all / 2, 2.12, 0.012, 4.92, 1.32, 0.024, 0x6b3b30)
  back.art('mosaic', all / 2, 2.12, 0.028, 4.8, 1.216, bright(1.14))
  // The ends are closed with a gate at each side.
  for (const x of [counter.left + 0.02, counter.right - 0.02]) {
    box(x, 0.49, (counter.back + room.back) / 2, 0.04, 0.96, room.back - counter.back, enamel)
    box(x, 0.98, (counter.back + room.back) / 2, 0.07, 0.03, room.back - counter.back, chrome)
  }
  shopkeeper(kit, print, { position: butcher, hair: 0xb9b2a6, apron: 0xf0efe6, shirt: 0x8fb3c4, skin: 0xf3c19c })
}

// Live carp in a glass tank on a tiled base.
function tank(kit, w, l, r) {
  const { glass, shop } = kit, t = (l + r) / 2, long = r - l, deep = counter.back - counter.front, base = 0.6, top = 1.28
  w.box(t, base / 2, deep / 2, long, base, deep, enamel)
  w.cloth({ map: kit.tiles, uv: [0, 0, long / 0.9, base / 0.9] }, [[[l, base, deep + 0.004], [r, base, deep + 0.004]], [[l, 0, deep + 0.004], [r, 0, deep + 0.004]]], bright(1.02, 1.12, 1.16))
  const [x, , d] = w.at(t, 0, deep / 2)
  shop.wall(x, top / 2, d, long, top, deep)
  w.art('water', t, (base + top) / 2, 0.03, long - 0.04, top - base - 0.02, bright(1.2))
  for (const [u, s] of [[l + 0.02, 1], [r - 0.02, -1]]) {
    const near = s > 0 ? deep - 0.03 : 0.03, far = deep - near
    w.cloth(w.crop('water'), [[[u, top - 0.04, near], [u, top - 0.04, far]], [[u, base + 0.01, near], [u, base + 0.01, far]]], bright(1.02))
  }
  w.box(t, base + 0.02, deep / 2, long - 0.03, 0.04, deep - 0.04, 0xb99a68)
  for (let i = 0; i < 34; i++) w.ball(l + 0.06 + (i * 0.7549 % 1) * (long - 0.12), base + 0.045, 0.07 + (i * 0.5698 % 1) * (deep - 0.14), 0.026, 0.017, 0.022, [0x8d8a84, 0xc7a88a, 0x6f6d6a, 0xe0d3b8][i % 4])
  for (const [i, [u, y, v, s, k]] of [[0.24, 0.92, 0.38, 1, 1], [0.62, 0.78, 0.44, -1, 1.12], [0.86, 1.03, 0.3, -1, 0.92], [0.44, 1.1, 0.2, 1, 0.84], [0.72, 0.94, 0.16, 1, 0.9], [0.3, 0.73, 0.24, -1, 0.95]].entries()) carp(w, l + u * long, y, v, s, k, i)
  for (const u of [l + 0.012, r - 0.012]) for (const v of [0.012, deep - 0.012]) w.box(u, (base + top) / 2, v, 0.024, top - base, 0.024, chrome)
  for (const y of [base, top]) {
    for (const v of [0.012, deep - 0.012]) w.box(t, y, v, long, 0.03, 0.03, chrome)
    for (const u of [l + 0.012, r - 0.012]) w.box(u, y, deep / 2, 0.03, 0.03, deep, chrome)
  }
  w.pane(glass, [[l, base, deep], [r, base, deep], [r, top, deep], [l, top, deep]])
  w.pane(glass, [[l, top - 0.05, 0.02], [r, top - 0.05, 0.02], [r, top - 0.05, deep], [l, top - 0.05, deep]])
  // The air pipe, and a net left on the edge.
  w.rod(r - 0.2, 1.0, 0.08, 0.006, 0.72, 0xe9ebe8)
  w.rod(l + 0.2, top + 0.03, deep / 2, 0.009, 0.62, oak, PI / 2)
  w.box(l + 0.2, top + 0.028, deep - 0.02, 0.17, 0.012, 0.012, steel)
  w.art('alive', t, 0.33, deep + 0.012, 0.75, 0.16)
  w.art('tag_carp', r - 0.13, base + 0.05, deep + 0.012, 0.2, 0.073)
}
function carp(w, t, y, v, s, k, i) {
  const back = [0x8a6a2c, 0x6d6a3a, 0x9a7a34][i % 3], belly = 0xe0bf74, fin = 0xb0552c
  w.ball(t, y, v, 0.135 * k, 0.052 * k, 0.034 * k, back)
  w.ball(t + s * 0.01, y - 0.014 * k, v, 0.12 * k, 0.04 * k, 0.0345 * k, belly)
  w.ball(t + s * 0.095 * k, y - 0.002, v, 0.05 * k, 0.036 * k, 0.03 * k, back)
  for (const up of [-1, 1]) w.ball(t - s * 0.155 * k, y + up * 0.025 * k, v, 0.045 * k, 0.016 * k, 0.006, fin, 0, -s * up * 0.75)
  w.ball(t - s * 0.01, y + 0.052 * k, v, 0.06 * k, 0.022 * k, 0.005, back)
  w.ball(t + s * 0.03, y - 0.05 * k, v + 0.012, 0.025 * k, 0.012 * k, 0.006, fin, 0, s * 0.6)
  for (const e of [-1, 1]) {
    w.ball(t + s * 0.115 * k, y + 0.008 * k, v + e * 0.026 * k, 0.009 * k, 0.009 * k, 0.005, 0xf3d777)
    w.ball(t + s * 0.117 * k, y + 0.008 * k, v + e * 0.03 * k, 0.005 * k, 0.005 * k, 0.003, 0x14181d)
  }
}

// The cash desk by the door. The cashier faces whoever is leaving.
function checkout(kit) {
  const { box, shop } = kit, deep = 0.58, top = 0.86
  const x = till.left + deep / 2, d = (till.front + till.back) / 2, run = till.back - till.front
  box(x, 0.06, d, deep - 0.08, 0.12, run, ink)
  box(x, 0.46, d, deep, 0.7, run, enamel)
  for (let i = 0; i < 3; i++) box(till.left - 0.006, 0.46, till.front + (i + 0.5) * run / 3, 0.016, 0.56, run / 3 - 0.08, pale)
  box(x, top - 0.015, d, deep + 0.05, 0.03, run + 0.02, marble)
  shop.wall(x, top / 2, d, deep, top, run)
  // The booth is closed at the back by a low screen of glass.
  const far = till.back - 0.02, l = till.left + deep, r = till.right
  box((l + r) / 2, 0.44, far, r - l, 0.86, 0.04, enamel)
  box(r - 0.02, 0.44, d, 0.04, 0.86, run, enamel)
  for (const [a, b] of [[l, far], [r - 0.02, far], [till.left + 0.03, far]]) box(a, 1.1, b, 0.03, 0.5, 0.03, chrome)
  box((till.left + r) / 2, 1.35, far, r - till.left, 0.03, 0.03, chrome)
  kit.panel(kit.glass, [[till.left, 0.87, far], [r, 0.87, far], [r, 1.34, far], [till.left, 1.34, far]])
  // Local x runs along the desk, with the customer in front.
  const desk = facing(kit, cashier[0], cashier[1], -1, 0), front = -(cashier[0] - till.left)
  register(desk, 0.3, top, front + 0.32)
  saucer(desk, -0.14, top, front + 0.13)
  abacus(desk, -0.14, top, front + 0.4)
  box(x, top + 0.02, till.back - 0.36, 0.34, 0.03, 0.42, 0xb9bdbf)
  shopkeeper(desk, desk.print, { position: [0, 0], hair: 0x5b2f22, apron: 0x2f7a45, shirt: 0xfaf6ea, skin: 0xffcfa8 })
  hanging(kit, 'kassa', till.left + 0.3, 2.3, d + 0.2, 0.74, 0.25, 1, 0)
}

// Two machines that pour soda water into a glass, and a table to stand at.
function sodaWater(kit) {
  const { box, cylinder, shop } = kit, w = against(kit, room.right, soda.back, -1, 0), deep = soda.right - soda.left, pitch = (soda.back - soda.front) / 2
  for (const i of [0, 1]) {
    const t = (i + 0.5) * pitch, wide = pitch - 0.03, tall = 1.7
    w.box(t, tall / 2 + 0.03, deep / 2 - 0.02, wide, tall, deep - 0.04, lit(0xe9ebe6, 1.2))
    w.box(t, tall + 0.05, deep / 2 - 0.02, wide + 0.02, 0.05, deep, lit(0xc8372f, 1.1))
    w.art('soda', t, tall / 2 + 0.03, deep - 0.016, wide - 0.02, tall - 0.02, bright(1.14))
    const [x, , d] = w.at(t, 0, deep / 2 - 0.02)
    shop.wall(x, tall / 2, d, deep - 0.06, tall, wide)
    // The niche: a steel surround, a grid to stand the glass on and the spout.
    const [high, low] = [niche[0], niche[0] + niche[1]].map(v => 0.03 + tall * (1 - v / crops.soda[3])), mid = (low + high) / 2, half = wide * 0.41
    for (const s of [-1, 1]) w.box(t + s * half, mid, deep + 0.02, 0.022, high - low, 0.075, chrome)
    w.box(t, high, deep + 0.02, 2 * half + 0.022, 0.022, 0.075, chrome)
    w.box(t, low, deep + 0.045, 2 * half + 0.022, 0.03, 0.125, chrome)
    w.cloth(w.crop('drain'), [[[t - half, low + 0.017, deep], [t + half, low + 0.017, deep]], [[t - half, low + 0.017, deep + 0.1], [t + half, low + 0.017, deep + 0.1]]], bright(1.1))
    w.rod(t, high - 0.05, deep + 0.03, 0.014, 0.09, steel)
    // Pointing anywhere at the niche or the buttons over it will do, and the
    // machine soon pours the next one.
    const at = w.at(t, low + 0.02, deep + 0.045)
    offered(kit, 'gazirovka', at, [0.1, high - low + 0.1, 2 * half], () => tumbler(kit, at[0], at[1], at[2], 0.085, 0xe58a5e), { open: true, refill: 3 })
    // Clean glasses wait upside down on the top.
    for (let k = 0; k < 3; k++) w.rod(t - 0.16 + k * 0.1, tall + 0.13, deep - 0.16 - (k % 2) * 0.07, 0.033, 0.11, 0xdcebe9)
  }
  w.art('sodaSign', pitch, 2.16, 0.012, 1.4, 0.23)
  const x = (table.left + table.right) / 2, d = (table.front + table.back) / 2
  cylinder(x, 0.02, d, 0.2, 0.04, ink)
  cylinder(x, 0.53, d, 0.026, 1.0, chrome)
  cylinder(x, 1.04, d, 0.29, 0.028, marble)
  cylinder(x, 1.036, d, 0.297, 0.018, chrome)
  tumbler(kit, x - 0.1, 1.055, d + 0.05, 0.03, 0xe58a5e)
  tumbler(kit, x + 0.13, 1.055, d - 0.08, 0, 0)
  box(x + 0.02, 1.1, d - 0.06, 0.1, 0.09, 0.035, green)
  for (let k = 0; k < 3; k++) box(x + 0.02, 1.13 + k * 0.004, d - 0.066 + k * 0.006, 0.09, 0.1, 0.004, 0xfaf8f0)
}
// A faceted glass, filled to some height.
function tumbler({ cylinder }, x, y, d, full, color) {
  cylinder(x, y + 0.005, d, 0.03, 0.01, 0xcfe0e0)
  if (full) {
    cylinder(x, y + 0.01 + full / 2, d, 0.032, full, color)
    cylinder(x, y + 0.011 + full, d, 0.031, 0.003, 0xf6cdb4)
  }
  const rest = 0.115 - 0.01 - full
  cylinder(x, y + 0.01 + full + rest / 2, d, 0.0335, rest, 0xdcebe9)
  cylinder(x, y + 0.116, d, 0.029, 0.002, full ? 0xf2b594 : 0xb7cbcc)
}

// Notices, the door to the store rooms and the rest of the furniture.
function odds(kit) {
  const { box, cylinder, produce, print } = kit
  const door = (staffDoor.left + staffDoor.right) / 2, d = room.back, across = staffDoor.right - staffDoor.left
  box(door, staffDoor.top / 2 + 0.03, d - 0.02, across + 0.14, staffDoor.top + 0.12, 0.04, enamel)
  box(door, staffDoor.top / 2, d - 0.045, across, staffDoor.top, 0.02, lit(0xd9d6c8, 1.1))
  for (const y of [0.52, 1.42]) box(door, y, d - 0.058, across - 0.18, 0.7, 0.012, lit(0xc9c6b6, 1.1))
  box(staffDoor.left + 0.07, 1.02, d - 0.075, 0.03, 0.12, 0.04, steel)
  print('push', door, 1.88, d - 0.062, 0.24, 0.08)
  print('clock', door, 2.42, d - 0.02, 0.36, 0.36)
  print('fishday', 9.8, 1.98, d - 0.02, 0.44, 0.33)
  const left = against(kit, room.left, room.front, 1, 0), right = against(kit, room.right, room.back, -1, 0), street = against(kit, room.right, room.front, 0, 1)
  left.art('bread_poster', 0.86, 2.24, 0.012, 0.46, 0.624, bright(1.12))
  left.art('milk_poster', 6.24, 2.42, 0.012, 0.32, 0.434, bright(1.12))
  street.art('thanks', room.right - (opening.left + opening.right) / 2, opening.top + 0.22, 0.02, 2.1, 0.267)
  street.art('hours', room.right - 4.76, 1.5, 0.022, 0.34, 0.476, bright(1.1))
  street.art('basket', room.right - 4.77, 1.08, 0.014, 0.44, 0.141)
  street.art('corner', room.right - 7.86, 1.86, 0.022, 0.92, 0.644, bright(1.1))
  right.art('hall', 2.35, 2.45, 0.014, 1.5, 0.219)
  shelving(kit, against(kit, room.right, drinks.back, -1, 0), (drinks.back - drinks.front) / 3, ['home', 'water', 'lemonade'], { deep: drinks.right - drinks.left, levels: [0.14, 0.62, 1.06, 1.5], top: 1.92 })
  // Wire baskets, one in the other.
  const bx = (baskets.left + baskets.right) / 2, bd = (baskets.front + baskets.back) / 2 + 0.02
  for (let k = 0; k < 6; k++) {
    const y = 0.3 + k * 0.06
    for (const s of [-1, 1]) {
      box(bx, y, bd + s * 0.16, 0.44, 0.012, 0.012, chrome)
      box(bx + s * 0.22, y, bd, 0.012, 0.012, 0.33, chrome)
      if (!k) for (let i = 0; i < 8; i++) box(bx - 0.2 + i * 0.057, 0.16, bd + s * 0.15, 0.005, 0.28, 0.005, chrome)
      if (!k) for (let i = 0; i < 5; i++) box(bx + s * 0.21, 0.16, bd - 0.13 + i * 0.065, 0.005, 0.28, 0.005, chrome)
    }
  }
  for (const s of [-1, 1]) box(bx + s * 0.06, 0.665, bd, 0.016, 0.02, 0.34, 0xb23a32, 0, s * 0.12)
  for (const y of [0.03, 0.12, 0.21]) for (const s of [-1, 1]) { box(bx, y, bd + s * 0.15, 0.42, 0.008, 0.008, chrome); box(bx + s * 0.21, y, bd, 0.008, 0.008, 0.31, chrome) }
  // A rubber plant in a tub by the store room door.
  const px = (ficus.left + ficus.right) / 2, pd = (ficus.front + ficus.back) / 2
  cylinder(px, 0.17, pd, 0.17, 0.34, 0x8a4a30)
  cylinder(px, 0.335, pd, 0.155, 0.02, 0x3b2a20)
  cylinder(px, 0.8, pd, 0.014, 1.0, 0x6b4a2f)
  for (let i = 0; i < 17; i++) blade(kit, [px, 0.5 + i * 0.05, pd], i * 2.4, 0.24 - i * 0.004, 0.055, { rise: 0.75, droop: 0.55, color: i % 3 ? 0x2f6b3a : 0x3f7f45 })
  const n = 11, pitch = (radiator.right - radiator.left) / n
  for (let k = 0; k < n; k++) {
    const u = radiator.left + (k + 0.5) * pitch
    box(u, 0.38, 0.39, pitch * 0.62, 0.5, 0.11, 0xf1f0e6)
    cylinder(u, 0.38, 0.445, pitch * 0.32, 0.52, 0xf1f0e6)
    produce(u, 0.635, 0.4, pitch * 0.42, 0.045, 0.07, 0xf1f0e6)
  }
  for (const y of [0.16, 0.6]) box((radiator.left + radiator.right) / 2, y, 0.39, radiator.right - radiator.left, 0.05, 0.05, 0xf1f0e6)
}

export function* fitOut(kit, surfaces) {
  shellOfRoom(kit, surfaces)
  const all = { ...kit, tiles: surfaces.tiles }
  for (const part of [vegetables, bakery, milk, middle, butchery, checkout, sodaWater, odds]) {
    yield
    part(all)
  }
}
