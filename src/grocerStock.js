import * as T from 'three'
import { bags, bonnet, chest, cooler, counter, counterTop, crates, deli as glassCase, entry, greens, rack, radiators, roadWindow, sacks, scales, shell, store, till } from './grocerPlan.js'
import { loaf as shape, loafSize } from './loaves.js'
import { iceBaskets, shopkeeper } from './sunStock.js'

const cream = 0xf4ecd6, white = 0xfaf8f0, oak = 0xb5804c, dark = 0x5a3a26, honey = 0xd3a065, steel = 0xb4b8b6, ink = 0x2b2f35
// Upright faces lose a quarter of their brightness, so the whitewash and the
// cream paint start lighter than they should look.
const bright = (r, g, b) => new T.Color(r, g, b)
const plaster = bright(1.18, 0.98, 0.74), ledge = bright(1.15, 1.14, 1.08), skirting = 0x94514a, red = 0xa8372c, mint = 0xc4e6d6, laminate = 0xdfe3e2, navy = 0x233a5e
const { width, depth, wall, height } = shell
const back = depth - wall, right = width - wall
const tau = 2 * Math.PI

// Whatever `lay` builds becomes one thing to buy.
export function offered({ mark, since, hide, shop }, id, at, size, lay, more) {
  const before = mark()
  lay()
  const pieces = since(before)
  shop.offer(id, ...at, size, { ...more, take: gone => hide(pieces, gone) })
}

// A telescopic rod with its reel, folded and standing on the end of its grip.
export function foldedRod(w, t, y, v) {
  w.rod(t, y + 0.17, v, 0.015, 0.34, 0xc89c68)
  w.rod(t, y + 0.01, v, 0.0155, 0.02, 0x2b2f33)
  w.rod(t, y + 0.38, v, 0.012, 0.08, 0x9aa2a6)
  w.rod(t, y + 0.72, v, 0.0095, 0.62, 0x8c5a30)
  w.rod(t, y + 1.035, v, 0.011, 0.04, 0x2a1a12)
  w.ball(t, y + 0.375, v + 0.058, 0.012, 0.045, 0.045, 0x23272b)
  w.ball(t + 0.011, y + 0.375, v + 0.058, 0.006, 0.03, 0.03, 0xc9d6c4)
}

// Every shelf, lowest first, read from left to right. A bar parts the
// fridges from one another.
export const stock = {
  tins: ['kabachok ogurtsy lecho kabachok', 'sgush varenka kakao goroshek kukuruza', 'tushonka shproty saira kilka turist', 'vetchina tresk kapusta tushonka sgush'],
  bread: ['pryanik sushki zefir ptichka', 'shapochka sushki klyuchik barbaris'],
  tea: ['mishka korovka belochka karakum', 'slon tea36 krasnodar beseda nuri', 'indian yarlyk tsikory pele jockey', 'shampan buratino shampan sayany'],
  cereal: ['grechka ris makfa shebek', 'gerkules manka muka gerkules', 'sol soda kisel rafinad gorchitsa hren', 'zlato oleina sloboda provansal'],
  cooler: [
    'nikola ochakovo | istochnik polustrovo | nikola ochakovo | polustrovo istochnik',
    'steklo | borjomi narzan ess17 | buratino pepsi kremsoda | sayany buratino ess4',
    'prosto domik piskar | sayany kremsoda buratino | pepsi sayany buratino | kremsoda pepsi borjomi',
    'ryazhenka kefirchik snezhok | buratino pepsi sayany | kremsoda borjomi sayany | ess17 narzan pepsi',
  ],
  deli: ['doktor rossiysky lyubit vologda servelat sosiski molochnaya salo seld', 'petmol prosto domik smetana yantar druzhba viola tvorog ikra syrok skumbria'],
  sweets: ['ptichka zefir pryanik', 'halva limon gematogen', 'babaev alenka vdohnov', 'limon ptichka alenka', 'vdohnov babaev gematogen'],
  rack: ['lotos pemolux belizna nyan', 'doshirak rollton kurochka bigbon perya', 'kartofel semechki palochki kirieshki', 'hozmylo spichki zemlyanika detmylo chelny', 'tetrad salfetki lotos tetrad'],
}
export const levels = {
  back: [0.9, 1.27, 1.64, 2.01], cooler: [0.2, 0.58, 0.96, 1.34], rack: [0.14, 0.53, 0.89, 1.26, 1.57],
  deli: [0.79, 1.02], sweets: [1.075, 1.265, 1.455, 1.645, 1.835],
}
// Four bays of shelves behind the seller.
export const bay = { left: store.right + 0.08, wide: (counter.right - 0.06 - store.right - 0.08) / 4 }

export function room({ box, panel, print, glass, cylinder, produce }, floor) {
  panel(floor, [[wall, 0, back], [right, 0, back], [right, 0, wall], [wall, 0, wall]], undefined, bright(1.62, 1.56, 1.46))
  box(entry.x, -0.015, 0.1, entry.width, 0.036, 0.4, 0x6a4a35)
  // Whitewashed boards on the ceiling, with battens over the joints.
  print.glow([[wall, height, wall], [right, height, wall], [right, height, back], [wall, height, back]], 0xe2dccb)
  for (let x = 1.42; x < right; x += 1.22) box(x, height - 0.007, depth / 2, 0.045, 0.016, back - wall, cream)
  for (const d of [1.42, 2.64, 3.86]) box(width / 2, height - 0.01, d, right - wall, 0.02, 0.045, cream)
  // Cream walls with a red skirting board.
  const [l, r] = [entry.x - entry.width / 2, entry.x + entry.width / 2]
  const inner = (a, b, low = 0) => {
    box((a + b) / 2, (low + height) / 2, wall + 0.007, b - a, height - low, 0.014, plaster)
    if (!low) box((a + b) / 2, 0.05, wall + 0.018, b - a, 0.1, 0.036, skirting)
  }
  inner(wall, l)
  inner(r, right)
  inner(l, r, entry.height)
  box((wall + right) / 2, height / 2, back - 0.007, right - wall, height, 0.014, plaster)
  for (const [x, s] of [[wall, 1], [right, -1]]) box(x + s * 0.007, height / 2, depth / 2, 0.014, height, back - wall, plaster)
  box(right - 0.018, 0.05, depth / 2, 0.036, 0.1, back - wall, skirting)
  // The storeroom in the corner behind the fridges, with a door for the staff.
  const { left, right: end, front } = store, side = (front + back) / 2 - 0.12
  box((left + end) / 2, height / 2, (front + back) / 2, end - left, height, back - front, plaster)
  box(end + 0.012, 1.02, side - 0.1, 0.03, 2.08, 0.84, 0xd8d6cc)
  box(end + 0.024, 1.0, side - 0.1, 0.03, 2, 0.74, white)
  cylinder(end + 0.06, 1.02, side - 0.4, 0.016, 0.05, steel, 0, Math.PI / 2)

  // Bare fluorescent tubes: two along the aisle and one over the deli case.
  for (const [x, d, along] of [[4.9, 1.92, true], [7.4, 1.92, true], [10.4, 2.3, true], [2.62, 1.5, false], [6.2, 3.8, true]]) {
    const [w, l] = along ? [1.26, 0.13] : [0.13, 1.26], y = height - 0.115
    box(x, height - 0.06, d, w, 0.08, l, 0xd9dad2)
    const [a, b] = along ? [0.61, 0.05] : [0.05, 0.61]
    print.glow([[x - a, y, d - b], [x + a, y, d - b], [x + a, y, d + b], [x - a, y, d + b]])
    for (const k of [-1, 1]) print.glow(along
      ? [[x - a, y, d + k * b], [x + a, y, d + k * b], [x + a, y + 0.055, d + k * b], [x - a, y + 0.055, d + k * b]]
      : [[x + k * a, y, d - b], [x + k * a, y, d + b], [x + k * a, y + 0.055, d + b], [x + k * a, y + 0.055, d - b]])
  }
  // A small frosted window high in the road wall, long since boarded outside.
  const { x: u, width: w, overhang, depth: projection } = roadWindow, y = 1.88, h = 0.6
  print.glow([[u - w / 2, y - h / 2, wall + 0.02], [u + w / 2, y - h / 2, wall + 0.02], [u + w / 2, y + h / 2, wall + 0.02], [u - w / 2, y + h / 2, wall + 0.02]], 0xbfc3d2)
  for (const s of [-1, 1]) {
    box(u + s * (w / 2 + 0.03), y, wall + 0.04, 0.08, h + 0.16, 0.08, ledge)
    box(u, y + s * (h / 2 + 0.03), wall + 0.04, w + 0.14, 0.08, 0.08, ledge)
  }
  box(u, y, wall + 0.032, 0.04, h, 0.03, ledge)
  box(u, y - h / 2 - 0.085, wall + projection / 2, w + 2 * overhang, 0.035, projection, ledge)
  geranium({ produce, cylinder }, u + 0.31, y - h / 2 - 0.066, wall + 0.12, 0.72)
  heating({ box, cylinder, produce })
  television({ box, cylinder, print })
  // An air conditioner over the posters, with its pipe in white lagging.
  box(7.02, 2.43, wall + 0.1, 0.8, 0.22, 0.2, ledge)
  box(7.02, 2.33, wall + 0.085, 0.78, 0.07, 0.17, bright(1.1, 1.1, 1.05), 0, 0.32)
  box(7.02, 2.325, wall + 0.165, 0.68, 0.028, 0.02, 0x34373a, 0, 0.5)
  box(7.02, 2.5, wall + 0.203, 0.7, 0.005, 0.004, 0xb9bab4)
  box(6.55, 2.36, wall + 0.03, 0.17, 0.035, 0.035, white)
  box(6.47, 2.5, wall + 0.03, 0.035, 0.34, 0.035, white)
}

// A white column radiator inside the door and a pale green one further on.
function heating({ box, cylinder, produce }) {
  for (const [i, { left, right: end, front, back: rear }] of radiators.entries()) {
    const d = (front + rear) / 2 + 0.015, color = i ? mint : 0xf1f0e6, n = i ? 11 : 4, pitch = (end - left) / n
    for (let k = 0; k < n; k++) {
      const x = left + (k + 0.5) * pitch
      box(x, 0.46, d, pitch * 0.62, 0.56, 0.12, color)
      cylinder(x, 0.46, d + 0.06, pitch * 0.33, 0.58, color)
      produce(x, 0.75, d + 0.02, pitch * 0.44, 0.055, 0.085, color)
      produce(x, 0.17, d + 0.02, pitch * 0.44, 0.055, 0.085, color)
    }
    for (const y of [0.17, 0.75]) box((left + end) / 2, y, d, end - left, 0.05, 0.05, color)
    // The pipe runs on along the skirting.
    cylinder((left + end) / 2 + 0.55, 0.17, wall + 0.05, 0.013, end - left + 0.9, color, 0, Math.PI / 2)
    cylinder(end + 0.5, 1.42, wall + 0.03, 0.011, 2.5, color)
  }
}

// The old television on its bracket, showing the view from the camera.
function television({ box, cylinder, print }) {
  const x = 4.18, y = 2.1, d = 0.56, a = 0.3, [c, s] = [Math.cos(a), Math.sin(a)]
  const put = (u, v, o, l, h, w, color) => box(x + u * c - o * s, y + v, d + u * s + o * c, l, h, w, color, a)
  put(-0.05, 0, 0, 0.2, 0.36, 0.44, 0x2f3236)
  put(-0.2, -0.01, 0, 0.16, 0.26, 0.31, 0x25282b)
  put(0.075, 0, 0, 0.07, 0.41, 0.49, 0xaeb3b6)
  put(0.112, -0.17, 0, 0.012, 0.03, 0.3, 0x868c90)
  print('screen', x + 0.115 * c, y + 0.025, d + 0.115 * s, 0.38, 0.297, c, s)
  put(-0.02, -0.225, 0, 0.34, 0.03, 0.36, ink)
  box(x - 0.04, y - 0.25, (d + wall) / 2, 0.05, 0.035, d - wall, ink)
  box(x - 0.04, y - 0.25, wall + 0.03, 0.09, 0.28, 0.04, ink)
  cylinder(x + 0.03, 1.36, wall + 0.03, 0.007, 1.1, 0x26282b)
}

export function geranium({ produce, cylinder }, x, y, d, k = 1) {
  cylinder(x, y + 0.075 * k, d, 0.083 * k, 0.15 * k, 0xb5653f)
  cylinder(x, y + 0.146 * k, d, 0.092 * k, 0.026 * k, 0xc4754b)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4, r = (0.03 + 0.028 * Math.sqrt(i)) * k
    produce(x + r * Math.cos(a), y + (0.21 + 0.13 * Math.sin(i * 1.7) ** 2) * k, d + 0.7 * r * Math.sin(a), 0.047 * k, 0.012, 0.043 * k, i % 3 ? 0x4a7a3a : 0x5f9247, 0.4 * Math.sin(a), -0.4 * Math.cos(a))
  }
  for (const [u, v, h] of [[-0.05, 0.02, 0.41], [0.07, -0.01, 0.46]]) {
    cylinder(x + u * k, y + (h - 0.1) * k, d + v * k, 0.004, 0.2 * k, 0x5f8a45)
    for (let i = 0; i < 7; i++) produce(x + (u + 0.024 * Math.cos(i * 1.05)) * k, y + (h + (i === 6 ? 0.02 : 0)) * k, d + (v + 0.024 * Math.sin(i * 1.05)) * k, 0.018 * k, 0.017 * k, 0.018 * k, i % 2 ? 0xd3403a : 0xe2574a)
  }
}

// Closed cupboards below, four open shelves and a painted board on top.
export function backShelves({ box, print, classics }) {
  const front = back - 0.42, w = bay.wide
  for (const [i, name] of ['tins', 'bread', 'tea', 'cereal'].entries()) {
    const x = bay.left + w * (i + 0.5)
    box(x, 0.43, back - 0.23, w - 0.01, 0.86, 0.46, oak)
    for (const k of [-1, 1]) {
      box(x + k * w / 4, 0.45, front - 0.05, w / 2 - 0.06, 0.7, 0.02, honey)
      box(x + k * 0.07, 0.6, front - 0.07, 0.022, 0.12, 0.024, ink)
    }
    box(x, 1.62, back - 0.022, w, 1.54, 0.024, 0xcfae7f)
    for (const k of [-1, 1]) box(x + k * (w / 2 - 0.018), 1.62, back - 0.21, 0.036, 1.54, 0.42, oak)
    for (const y of [...levels.back, 2.38]) box(x, y - 0.013, back - 0.21, w - 0.03, 0.026, 0.42, honey)
    box(x, 2.495, front + 0.03, w, 0.23, 0.05, dark)
    print(name, x, 2.495, front, w - 0.03, 0.216)
    const open = name === 'bread' ? levels.back.slice(2) : levels.back
    for (const [j, y] of open.entries()) classics.row({
      keys: stock[name][j].split(' '), x, y, d: back - 0.035, nx: 0, nd: -1, length: w - 0.1, front: 0.37, room: 0.33,
    })
  }
}

export function bread(kit) {
  const { box, classics } = kit
  const loaf = (kind, u, y, d, baked) =>
    offered(kit, kind, [u, y, d], loafSize[kind], () => shape(kit, kind, u, y, d, baked))
  const x = bay.left + bay.wide * 1.5, front = back - 0.42, pitch = (bay.wide - 0.1) / 6
  for (const [j, kinds] of [['borodinsky', 'kirpich'], ['darnitsky', 'nareznoy']].entries()) {
    const y = levels.back[j]
    box(x, y + 0.035, front + 0.012, bay.wide - 0.1, 0.07, 0.02, oak)
    for (let i = 0; i < 6; i++) {
      const kind = kinds[i < 3 ? 0 : 1], u = x + (i - 2.5) * pitch
      for (let k = 0; k < 2; k++) {
        if ((i * 3 + j * 5 + k) % 11 === 4) continue
        loaf(kind, u, y + 0.012, front + 0.12 + k * 0.17, 0.9 + ((i * 7 + k * 3 + j) % 5) * 0.045)
        if (kind !== 'nareznoy' && k && (i + j) % 3) loaf(kind, u + 0.01, y + 0.15, front + 0.29, 0.96)
      }
    }
    for (const [i, kind] of kinds.entries()) classics.ticket(kind, x + (i - 0.5) * bay.wide * 0.49, y + 0.036, front - 0.002, 0.19, 0.063, 0, -1)
  }
}

// Black glass-fronted fridges with lit white headers, side by side.
export function fridges({ box, label, print, classics, glass }) {
  const { left, right: end, front, back: rear } = cooler, black = 0x1f2226, top = 2.1, mid = (left + end) / 2
  const doors = [[front, front + 0.66], [front + 0.69, front + 1.35], [front + 1.39, front + 2.145], [front + 2.145, rear]]
  const groups = stock.cooler.map(row => row.split(' | ').map(keys => keys.split(' ')))
  for (const [a, b] of [doors[0], doors[1], [doors[2][0], rear]]) {
    const d = (a + b) / 2, l = b - a
    box(left + 0.02, top / 2, d, 0.04, top, l, 0xe6e9e7)
    for (const z of [a + 0.02, b - 0.02]) box(mid, top / 2, z, end - left, top, 0.04, black)
    box(mid, 0.09, d, end - left, 0.18, l, black)
    box(mid - 0.01, 1.92, d, end - left - 0.02, 0.36, l, black)
    print.glow([[end + 0.004, 1.79, a + 0.03], [end + 0.004, 1.79, b - 0.03], [end + 0.004, 2.06, b - 0.03], [end + 0.004, 2.06, a + 0.03]], 0xf3f3ec)
    print.glow([[end - 0.05, 1.725, a + 0.06], [end - 0.05, 1.725, b - 0.06], [end - 0.01, 1.725, b - 0.06], [end - 0.01, 1.725, a + 0.06]])
  }
  // A lime corner on the first header, and a few papers left on top.
  print.glow([[end + 0.006, 1.79, front + 0.42], [end + 0.006, 1.79, front + 0.63], [end + 0.006, 2.06, front + 0.63], [end + 0.006, 2.06, front + 0.5]], 0xd3d83c)
  box(mid + 0.1, top + 0.03, front + 1, 0.3, 0.05, 0.46, 0x4a463f, 0.12)
  for (const [i, [a, b]] of doors.entries()) {
    const d = (a + b) / 2, l = b - a
    for (const [j, y] of levels.cooler.entries()) {
      box(left + 0.32, y - 0.012, d, 0.58, 0.016, l - 0.06, 0xd6dcda)
      classics.row({ keys: groups[j][i], x: left + 0.05, y, d, nx: 1, nd: 0, length: l - 0.1, front: 0.55, room: 0.34, gain: 1 })
    }
    label(glass, end, 0.95, d, l - 0.08, 1.5, 1, 0)
    for (const z of [a + 0.035, b - 0.035]) box(end, 0.95, z, 0.035, 1.56, 0.07, black)
    for (const y of [0.18, 1.72]) box(end, y, d, 0.035, 0.06, l - 0.06, black)
    box(end + 0.035, 1, i % 2 ? a + 0.05 : b - 0.05, 0.025, 0.4, 0.022, 0x0f1113)
  }
}

// The deli case on its red base: sausage, cheese and milk, and pies in front.
export function deli(kit) {
  const { box, panel, print, classics, glass, produce, cylinder } = kit
  const { left, right: end, front, back: rear } = glassCase, d = (front + rear) / 2, l = rear - front, mid = (left + end) / 2
  box(mid - 0.03, 0.05, d, end - left - 0.14, 0.1, l - 0.08, ink)
  box(mid - 0.02, 0.27, d, end - left - 0.08, 0.36, l, red)
  kit.shop.wall(mid, 0.38, d, end - left, 0.74, l)
  // The cooler behind it shows through the glass and over the lid.
  kit.shop.wall(left + 0.24, levels.deli[1] - 0.008, d, 0.4, 0.014, l - 0.08)
  kit.shop.wall(left + 0.3, 1.285, d, 0.52, 0.022, l)
  box(mid, 0.6, d, end - left, 0.32, l, 0xe4e7e5)
  box(end + 0.006, 0.6, d, 0.03, 0.09, l, red)
  for (const y of [0.5, 0.7]) box(end + 0.004, y, d, 0.02, 0.05, l, steel)
  box(mid, 0.77, d, end - left - 0.02, 0.03, l - 0.02, 0xf2f4f2)
  box(left + 0.24, levels.deli[1] - 0.008, d, 0.4, 0.014, l - 0.08, 0xd4e2e2)
  for (const [j, y] of levels.deli.entries()) classics.row({
    keys: stock.deli[j].split(' '), x: left + 0.05, y, d, nx: 1, nd: 0, length: l - 0.12, front: j ? 0.33 : 0.52, room: j ? 0.23 : 0.2, deep: j ? 1 : 2,
  })
  baking(kit, end - 0.2, 0.795)
  // Curved glass, leaning back to the lid.
  const curve = [[end - 0.01, 0.78], [end - 0.02, 0.98], [end - 0.09, 1.14], [end - 0.24, 1.25], [end - 0.36, 1.275]]
  for (let i = 1; i < curve.length; i++) {
    const [[a, y], [b, v]] = [curve[i - 1], curve[i]]
    panel(glass, [[a, y, front + 0.02], [a, y, rear - 0.02], [b, v, rear - 0.02], [b, v, front + 0.02]])
    for (const z of [front + 0.012, rear - 0.012]) box((a + b) / 2, (y + v) / 2, z, 0.022, Math.hypot(a - b, v - y) + 0.02, 0.024, steel, 0, 0, Math.atan2(a - b, v - y))
  }
  for (const z of [front + 0.02, rear - 0.02]) panel(glass, [[left + 0.04, 0.78, z], [end - 0.03, 0.78, z], [end - 0.12, 1.16, z], [left + 0.04, 1.27, z]])
  for (const z of [front + 0.02, d, rear - 0.02]) box(left + 0.05, 1.02, z, 0.03, 0.5, 0.03, steel)
  box(left + 0.3, 1.285, d, 0.52, 0.022, l, 0xeff1ec)
  print.glow([[left + 0.44, 1.27, front + 0.1], [left + 0.44, 1.27, rear - 0.1], [left + 0.49, 1.27, rear - 0.1], [left + 0.49, 1.27, front + 0.1]])

  // On the lid: jars of loose sweets, a price list and a bag of charcoal.
  const top = 1.297
  jars({ cylinder, produce, panel, glass }, left + 0.32, top, [front + 0.24, front + 0.5, front + 0.76])
  box(left + 0.44, top + 0.075, 1.42, 0.012, 0.17, 0.27, 0xdedacb, 0, 0, 0.22)
  print('prices', left + 0.452, top + 0.077, 1.42, 0.25, 0.165, 1, 0)
  classics.place('oleina', left + 0.36, top, 1.72, Math.PI / 2)
  box(left + 0.32, top + 0.215, 2.06, 0.13, 0.41, 0.31, 0xa98a61, 0.06)
  box(left + 0.32, top + 0.44, 2.06, 0.05, 0.05, 0.3, 0x8e7049, 0.06)
  print('coal', left + 0.392, top + 0.215, 2.055, 0.3, 0.4, 0.998, -0.06)
  print('board', store.right - 0.55, 1.98, store.front - 0.03, 0.72, 0.49)
  box(store.right - 0.55, 1.98, store.front - 0.012, 0.72, 0.49, 0.03, dark)
}

// Pies, chebureki and buns in enamel trays along the glass.
function baking(kit, x, y) {
  const { box, produce, print } = kit
  const { front, back: rear } = glassCase, long = (rear - front - 0.1) / 3
  const trays = [
    ['pies', 'pirozhok', [0.13, 0.07, 0.075]],
    ['chebureki', 'cheburek', [0.13, 0.05, 0.125]],
    ['buns', 'bulochka', [0.095, 0.075, 0.09]],
  ]
  for (const [i, [id, sold, size]] of trays.entries()) {
    const d = front + 0.05 + (i + 0.5) * long
    box(x, y + 0.006, d, 0.3, 0.012, long - 0.03, 0xdfe4e1)
    for (const k of [-1, 1]) box(x, y + 0.02, d + k * (long / 2 - 0.018), 0.3, 0.03, 0.008, 0xc7cecb)
    const n = id === 'chebureki' ? 5 : 7
    for (let j = 0; j < n; j++) for (const k of [0, 1]) {
      if ((j * 3 + k * 5 + i) % 13 === 6) continue
      const z = d + (j - (n - 1) / 2) * (long - 0.09) / n, u = x + (k - 0.5) * 0.14, tan = [0xc98238, 0xd69a4c, 0xbf7330][(j + k * 2 + i) % 3]
      offered(kit, sold, [u, y + 0.01, z], size, () => {
        if (id === 'pies') {
          produce(u, y + 0.04, z, 0.066, 0.03, 0.036, tan)
          for (const s of [-1, 0, 1]) box(u + s * 0.027, y + 0.069 - 0.004 * s * s, z, 0.006, 0.006, 0.02, 0xe6b877)
        } else if (id === 'chebureki') {
          produce(u, y + 0.03, z, 0.065, 0.017, 0.062, 0xd49a3d, 0.1 * k)
          for (const [a, b] of [[0.02, 0.02], [-0.02, -0.015], [0.005, -0.03]]) produce(u + a, y + 0.044, z + b, 0.013, 0.006, 0.012, 0xb0701f)
        } else {
          produce(u, y + 0.036, z, 0.046, 0.032, 0.042, tan)
          produce(u, y + 0.054, z, 0.03, 0.018, 0.028, j % 2 ? 0x3a3532 : 0xf7ead0)
        }
      }, { open: true })
    }
    print(id, x + 0.162, y + 0.045, d, 0.15, 0.075, 1, 0)
  }
}

function jars({ cylinder, produce, panel, glass }, x, y, places) {
  for (const [i, colors] of [[0xd9402f, 0xf0b52e], [0xf6efe0, 0xe58fa5], [0x7a4a2a, 0xc9954f]].entries()) {
    const d = places[i]
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4, r = 0.021 * Math.sqrt(k % 9 + 0.4)
      produce(x + r * Math.cos(a), y + 0.03 + Math.floor(k / 9) * 0.045, d + r * Math.sin(a), 0.02, 0.016, 0.02, colors[k % 2])
    }
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5, b = a + Math.PI / 5, p = (t, h) => [x + 0.09 * Math.cos(t), h, d + 0.09 * Math.sin(t)]
      panel(glass, [p(a, y), p(b, y), p(b, y + 0.23), p(a, y + 0.23)])
    }
    cylinder(x, y + 0.245, d, 0.082, 0.03, red)
    produce(x, y + 0.267, d, 0.018, 0.015, 0.018, red)
  }
}

// A red chest of ice cream with a bowed glass lid, cake boxes stacked behind.
export function redChest({ box, cylinder, panel, print, classics, glass }) {
  const { left, right: end, front, back: rear } = bonnet, x = (left + end) / 2, d = (front + rear) / 2, w = end - left, l = rear - front
  for (const u of [left + 0.1, end - 0.1]) for (const z of [front + 0.08, rear - 0.08]) cylinder(u, 0.045, z, 0.043, 0.04, ink, Math.PI / 2)
  box(x, 0.42, d, w, 0.66, l, 0xb3302a)
  for (const z of [front + 0.02, rear - 0.02]) box(x, 0.79, z, w, 0.1, 0.04, 0xb3302a)
  for (const u of [left + 0.02, end - 0.02]) box(u, 0.79, d, 0.04, 0.1, l, 0xb3302a)
  print('ice', x, 0.46, front - 0.006, w - 0.02, 0.62)
  for (const [z, y] of [[front + 0.02, 0.85], [rear - 0.02, 0.9]]) box(x, y - 0.01, z, w + 0.02, 0.07, 0.05, 0xc7cbca)
  for (const u of [left + 0.015, end - 0.015]) box(u, 0.86, d, 0.04, 0.08, l, 0xc7cbca)
  box(x, 0.76, d, w - 0.08, 0.02, l - 0.08, 0xeef2f1)
  iceBaskets({ box }, classics, { x, d, w: w + 0.03, deep: 0.29, floor: 0.771, turn: 0 })
  const bow = [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => [front + 0.03 + t * (l - 0.06), 0.885 + 0.05 * t + 0.05 * Math.sin(Math.PI * t)])
  for (let i = 1; i < bow.length; i++) {
    const [[a, y], [b, v]] = [bow[i - 1], bow[i]]
    panel(glass, [[left + 0.03, y, a], [end - 0.03, y, a], [end - 0.03, v, b], [left + 0.03, v, b]])
    box(x, (y + v) / 2, (a + b) / 2, 0.03, 0.014, Math.hypot(b - a, v - y) + 0.01, ink, 0, Math.atan2(v - y, b - a))
  }
  // Open cartons of pastries wait on the seller's side.
  for (const [i, [key, high]] of [['ptichka', 4], ['zefir', 5], ['pryanik', 3], ['ptichka', 5], ['zefir', 3]].entries()) {
    const u = left + 0.34 + i * 0.25
    for (let n = 0; n < high; n++) classics.place(key, u + 0.008 * Math.sin(n * 4 + i), 0.945 + n * 0.0425, rear - 0.17, 0.05 * Math.sin(n * 3 + i), { flat: true })
  }
  box(end - 0.24, 1.04, rear - 0.09, 0.34, 0.19, 0.22, 0xd9a7a0, 0.04)
  box(end - 0.24, 1.15, rear - 0.09, 0.355, 0.03, 0.235, 0xe6bfb7, 0.04)
}

// The long white freezer with a dark blue rim, full of pelmeni and vareniki.
export function freezer({ box, panel, print, classics, glass }) {
  const { left, right: end, front, back: rear } = chest, x = (left + end) / 2, d = (front + rear) / 2, w = end - left, l = rear - front
  box(x, 0.05, d, w - 0.1, 0.1, l - 0.1, ink)
  box(x, 0.455, d, w, 0.73, l, white)
  box(end - 0.09, 0.2, front - 0.004, 0.09, 0.07, 0.01, 0xcfd2cf)
  for (const z of [front + 0.02, rear - 0.02]) box(x, 0.875, z, w + 0.03, 0.12, 0.07, navy)
  for (const u of [left + 0.02, end - 0.02]) box(u, 0.875, d, 0.07, 0.12, l + 0.03, navy)
  const kinds = ['russkie', 'sibirskie', 'vareniki', 'russkie'], floor = 0.824
  for (let i = 0; i < 10; i++) for (const k of [0, 1]) {
    const key = kinds[Math.floor(i / 2.6)], film = key !== 'russkie', pitch = (w - 0.16) / 10
    // Films lie two deep, boxes three deep, with a gap or two from the day.
    for (let n = 0; n < (film ? 1 : 2) + (i + k) % 2; n++)
      classics.place(key, left + 0.08 + (i + 0.5) * pitch, floor + n * (film ? 0.03 : 0.0425), front + 0.2 + k * 0.33,
        0.04 * Math.sin(i * 5 + k * 2 + n), { flat: true })
  }
  for (const i of [2.6, 5.2, 7.8]) box(left + 0.08 + Math.ceil(i) * (w - 0.16) / 10, floor + 0.045, d, 0.012, 0.09, l - 0.12, white)
  panel(glass, [[left, 0.938, rear], [end, 0.938, rear], [end, 0.938, front], [left, 0.938, front]])
  for (const k of [-1, 0, 1]) box(x + k * (w / 2 - 0.05), 0.945, d, 0.03, 0.02, l - 0.06, ink)
  for (const k of [-1, 1]) box(x + k * 0.16, 0.955, d, 0.03, 0.026, 0.2, ink)
  print('icePoster', 6.3, 1.72, wall + 0.02, 0.56, 0.784, 0, 1)
}

// Pale laminate panels under the counter, and everything the seller needs.
export function serving(kit) {
  const { box, cylinder, produce, print } = kit
  const { left, right: end, front, back: rear } = counter, x = (left + end) / 2, w = end - left, mid = (front + rear) / 2, n = 4
  box(x, 0.49, mid + 0.02, w, 0.98, rear - front - 0.04, 0xcfd3d2)
  for (let i = 0; i < n; i++) box(left + (i + 0.5) * w / n, 0.53, front + 0.012, w / n - 0.035, 0.84, 0.02, laminate)
  for (let i = 0; i <= n; i++) box(left + i * w / n, 0.5, front + 0.008, 0.028, 0.96, 0.022, 0xbfae98)
  box(x, 0.13, front + 0.006, w, 0.028, 0.02, 0xbfae98)
  box(x, 1.005, mid, w + 0.02, 0.05, rear - front + 0.04, 0xdde8ee)
  kit.shop.wall(x, 0.5, mid, w, 1, rear - front)
  box(x, 1.005, front - 0.022, w + 0.02, 0.05, 0.012, 0xc9b69d)
  // The end of the counter returns to the shelves as a little gate.
  box(end - 0.03, 0.5, (rear + back) / 2, 0.05, 1, back - rear, 0xcfd3d2)
  box(end - 0.03, 1.01, (rear + back) / 2, 0.11, 0.04, back - rear, 0xdde8ee)
  box(end + 0.004, 0.52, (rear + back) / 2, 0.02, 0.8, back - rear - 0.14, laminate)

  const top = counterTop
  // Counter scales with a dial on both sides and a pan on each arm.
  const { x: s, d } = scales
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
  const t = till.x
  box(t, top + 0.075, 2.44, 0.4, 0.15, 0.4, 0xd8d3c2)
  box(t, top + 0.18, 2.38, 0.36, 0.08, 0.24, 0xc7c1ae, 0, -0.2)
  box(t, top + 0.27, till.d, 0.3, 0.13, 0.07, 0x4c5054)
  print('till', t, top + 0.275, till.d - .037, 0.26, 0.078)
  for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++)
    box(t - 0.14 + i * 0.048, top + 0.226 + k * 0.008, 2.34 + k * 0.04, 0.036, 0.018, 0.03, i > 4 ? red : white)
  // Abacus and a saucer for change.
  const u = 8.14, v = 2.27
  box(u, top + 0.012, v, 0.26, 0.02, 0.22, dark)
  for (const k of [-1, 1]) {
    box(u + k * 0.13, top + 0.022, v, 0.018, 0.034, 0.24, oak)
    box(u, top + 0.022, v + k * 0.115, 0.26, 0.034, 0.016, oak)
  }
  for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) {
    const gap = k > 2 + (i * 3) % 6 ? 0.04 : 0
    produce(u - 0.108 + k * 0.019 + gap, top + 0.037, v - 0.09 + i * 0.036, 0.0088, 0.014, 0.014, k === 4 || k === 5 ? ink : 0xb8743a)
  }
  cylinder(u + 0.02, top + 0.008, 2.52, 0.073, 0.014, 0x8fb7c0)
  for (let i = 0; i < 4; i++) cylinder(u - 0.005 + 0.03 * (i % 2), top + 0.018, 2.505 + 0.03 * (i >> 1), 0.013, 0.004, i % 2 ? 0xd2b15d : steel)
  onTap(kit, 7.44, top)
  juices(kit, 9.24, top, 2.46)

  const at = [8.12, 3.3]
  shopkeeper(kit, print, { position: at, hair: 0x7d5238, apron: 0xf6f4ec, shirt: 0x4b86ad, skin: 0xf8c3a0 })
  // A starched cap pinned over her hair.
  produce(at[0], 1.78, at[1] + 0.02, 0.135, 0.055, 0.125, 0xfdfcf6)
  produce(at[0], 1.8, at[1] - 0.05, 0.12, 0.062, 0.06, 0xffffff)
}

// Kvass on draught, with a glass mug under the tap.
function onTap({ box, cylinder, produce, print, shop }, x, y) {
  const d = 2.42
  // The seller fills a fresh mug for everybody.
  shop.offer('kruzhka', x, y, d, [0.17, 0.54, 0.36], { open: true })
  box(x, y + 0.012, d, 0.16, 0.024, 0.34, 0x9aa09e)
  cylinder(x, y + 0.24, d + 0.05, 0.042, 0.46, 0xc9cdca)
  box(x, y + 0.47, d + 0.05, 0.14, 0.1, 0.13, 0x7b4218)
  print('kvass', x, y + 0.47, d - 0.018, 0.138, 0.09)
  cylinder(x, y + 0.34, d - 0.05, 0.013, 0.12, steel, Math.PI / 2)
  cylinder(x, y + 0.31, d - 0.1, 0.011, 0.06, steel)
  cylinder(x, y + 0.39, d - 0.1, 0.012, 0.09, 0x2a201a)
  produce(x, y + 0.44, d - 0.1, 0.018, 0.018, 0.018, 0x2a201a)
  cylinder(x, y + 0.085, d - 0.1, 0.04, 0.11, 0x8a4a1c)
  cylinder(x, y + 0.148, d - 0.1, 0.041, 0.024, 0xf2e3c4)
}

// Three glass cones on a chrome stand, filled from the big jars of juice.
function juices({ box, cylinder, print, shop }, u, top, d) {
  cylinder(u, top + 0.012, d, 0.18, 0.024, steel)
  cylinder(u, top + 0.33, d, 0.013, 0.64, steel)
  box(u, top + 0.55, d, 0.56, 0.014, 0.03, steel)
  for (const [k, id, color] of [[-1, 'tomato', 0xc2391f], [0, 'apple', 0xe0a02f], [1, 'birch', 0xe9e7c8]]) {
    const cx = u + k * 0.22, cd = d - (k ? 0 : 0.13)
    shop.offer({ tomato: 'soktomat', apple: 'sokyabloko', birch: 'sokbereza' }[id], cx, top + 0.12, cd, [0.2, 0.52, 0.2], { open: true })
    const ring = (r, y) => Array.from({ length: 15 }, (_, i) => {
      const a = i * tau / 14
      return [cx + r * Math.sin(a), top + y, cd - r * Math.cos(a)]
    })
    print.sheet([ring(0.001, 0.545), ring(0.088, 0.545), ring(0.012, 0.21), ring(0.009, 0.17)], color, i => i ? 1 : 1.08)
    cylinder(cx, top + 0.553, cd, 0.108, 0.012, 0xdfe6e4)
    cylinder(cx, top + 0.63, cd, 0.1, 0.012, 0xe6ecea)
    cylinder(cx, top + 0.155, cd, 0.014, 0.05, steel)
    box(cx + 0.02, top + 0.165, cd, 0.05, 0.012, 0.012, ink)
    print(id, cx, top + 0.45, cd - 0.098, 0.13, 0.065)
  }
  for (let i = 0; i < 4; i++) {
    const a = u - 0.2 + i * 0.075 + (i > 1 ? 0.18 : 0)
    cylinder(a, top + 0.055, d - 0.2, 0.031, 0.11, 0xd4e4e4)
    cylinder(a, top + 0.112, d - 0.2, 0.028, 0.004, 0xa9c3c6)
  }
}

// A tall glass cabinet of chocolate at the near end of the counter. Yellow
// warning tape covers the edges of the glass.
export function sweets({ box, panel, print, classics, glass }) {
  const left = counter.left + 0.06, end = left + 0.72, front = counter.front + 0.05, rear = front + 0.4, x = (left + end) / 2, d = (front + rear) / 2, top = 2.06
  box(x, 1.05, d, end - left + 0.03, 0.045, rear - front + 0.03, dark)
  for (const [j, y] of levels.sweets.entries()) {
    if (j) box(x, y - 0.007, d + 0.02, end - left - 0.03, 0.011, rear - front - 0.06, 0xcfe0e0)
    classics.row({ keys: stock.sweets[j].split(' '), x, y, d: rear - 0.02, nx: 0, nd: -1, length: end - left - 0.05, front: 0.34, room: 0.165 })
  }
  box(x, top, d, end - left + 0.02, 0.014, rear - front + 0.02, 0xcfe0e0)
  panel(glass, [[left, 1.07, front], [end, 1.07, front], [end, top, front], [left, top, front]])
  for (const u of [left, end]) panel(glass, [[u, 1.07, front], [u, 1.07, rear], [u, top, rear], [u, top, front]])
  for (const u of [left, end]) for (const z of [front, rear]) box(u, (top + 1.07) / 2, z, 0.022, top - 1.07, 0.022, steel)
  for (const u of [left, end]) print.tape([[u - 0.022, 1.08, front - 0.013], [u + 0.022, 1.08, front - 0.013], [u + 0.022, top, front - 0.013], [u - 0.022, top, front - 0.013]])
  for (const s of [1, -1]) {
    const u = s > 0 ? end + 0.013 : left - 0.013
    print.tape([[u, 1.08, front - 0.02], [u, 1.08, front + 0.03], [u, top, front + 0.03], [u, top, front - 0.02]])
  }
}

// Open shelves by the street wall, past the counter, and the posters.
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
      length: w / 2 - 0.06, front: 0.355, room: (levels.rack[j + 1] ?? 1.9) - y - 0.03,
    })
  }
  print('juicePoster', 7.36, 1.62, wall + 0.02, 0.62, 0.868, 0, 1)
  print('corner', 8.6, 1.62, wall + 0.02, 0.62, 0.87, 0, 1)
  print('clock', entry.x, 2.5, wall + 0.022, 0.36, 0.36, 0, 1)
}

export const loose = [['potato', 0xb48a55], ['onion', 0xc98a3c], ['cucumber', 0x4f7f35], ['semerenko', 0x9dbb4a], ['mandarin', 0xee8a22], ['lemon', 0xf2ce39]]
// The far end: vegetables, sacks and the red door, which stays barred.
export function farEnd(kit) {
  const { box, cylinder, produce, print, classics } = kit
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
      const top = y - 0.055 + v * 0.22 + layer * 0.055
      offered(kit, kind, [u, top - tone[1], d + v], tone.map(r => 2 * r), () =>
        produce(u, top, d + v, ...tone, n % 4 === 1 ? color - 0x0c0a06 : color, 0.3 * Math.sin(n * 3), kind === 'cucumber' ? 0.3 * Math.sin(n) : 0), { open: true })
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
  for (const [k, { id, x, d: z, rx, rd }] of bags.entries()) {
    produce(x, 0.34, z, 0.2, 0.36, 0.225, k ? 0xefe9d9 : 0xe5ddc8)
    produce(x, 0.1, z, rx, 0.13, rd, k ? 0xe7e0cd : 0xdcd3bc)
    produce(x + 0.02, 0.71, z, 0.07, 0.07, 0.12, 0xe9e2cf)
    cylinder(x + 0.01, 0.66, z, 0.085, 0.02, 0x8a6a45)
    print(id, x - 0.203, 0.36, z, 0.27, 0.27, -1, 0)
  }
  print('calendar', right - 0.02, 1.72, (sacks.front + sacks.back) / 2, 0.52, 0.73, -1, 0)
}
