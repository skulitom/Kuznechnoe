import * as T from 'three'
import { abacus, board, iceChests, register, saucer, scales, showcase } from './everestStock.js'
import { balloons, presents } from './presents.js'
import { geranium, offered } from './grocerStock.js'
import { loaf, loafSize } from './loaves.js'
import { blade, bright, coatedWalls, facing, side as against, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'
import { boards, breadRack, drinkWall, flowers, freezers, glass as panesAt, height, meatCase, opening, packing, panes, plant, room, sellers, staffDoor, stand, stone, sweetCounter, sweetWall, windowShelf } from './sweetShopPlan.js'
import { glassFridges } from './volcanoStock.js'

const { PI, sin, cos, floor, sqrt } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const pale = lit(0xf4f1e8), milk = lit(0xeef0ea, 1.2), wood = lit(0x9a6238, 1.12), honey = lit(0xc98f52, 1.12), oak = 0xd5a56a, dark = lit(0x5f3b28, 1.1)
const mahogany = 0x8a4128, red = lit(0xb5281f, 1.15), sea = lit(0x3f9a9a, 1.12), leafy = lit(0x4f8a4a, 1.12), chrome = 0xb9bdbf, ink = 0x2b2522, enamel = 0xf3f4ee

// Lowest shelf first, read from left to right.
export const stock = {
  zefir: ['zefir pastila', 'limon ptichka', 'pastila zefir', 'ptichka limon'],
  biscuits: ['sushki ovsyanoe kurabye', 'kurabye pryanik ovsyanoe', 'ovsyanoe sushki', 'pryanik kurabye'],
  wafers: ['tort artek solomka', 'solomka artek shcherbet', 'artek tort', 'tort solomka'],
  sweets: ['mishka sever belochka', 'lastochka burevestnik shkolnye', 'karakum shapochka', 'trufel grilyazh sever'],
  chocolate: ['halva kozinaki shcherbet', 'vdohnov alenka babaev', 'babaev alenka', 'alenka vdohnov kozinaki'],
  caramel: ['korovka klyuchik barbaris', 'gusi rakovye kiskis', 'monpanse limon', 'rakovye gusi kiskis'],
  grocery: ['muka manka gerkules', 'grechka ris makfa', 'sol soda kisel', 'shebek perya grechka'],
  tea: ['slon tea36 ivan', 'nuri krasnodar beseda', 'indian pele jockey', 'maisky slon nuri'],
  juice: ['ogurtsy lecho kabachok', 'sgush varenka kakao', 'goroshek kukuruza tushonka', 'shproty saira kilka'],
}
// Under the glass of the long counter.
export const packs = [['shcherbet halva kozinaki gematogen artek kozinaki', 'askorbinka monpanse gematogen halva'], ['solomka kozinaki limon shcherbet', 'gematogen syrok aleksandrov']]
export const trays = [['trufel', 'grilyazh', 'sever', 'karakum', 'kurabye', 'zefir', 'pastila', 'lastochka'], ['rakovye', 'gusi', 'kiskis', 'sushki', 'pryanik', 'ovsyanoe', 'barbaris']]
// Loose sweets on the stand: the lower and the upper row on each side.
export const bins = {
  door: [['mishka', 'sever', 'belochka', 'karakum', 'lastochka', 'shapochka', 'burevestnik'], ['gusi', 'rakovye', 'kiskis', 'korovka', 'klyuchik', 'barbaris', 'shkolnye']],
  counter: [['trufel', 'grilyazh', 'mishka', 'korovka', 'kiskis', 'sever', 'belochka'], ['sushki', 'ovsyanoe', 'pryanik', 'kurabye', 'zefir', 'sushki', 'pastila']],
}
export const meat = [['doktor servelat lyubit', 'sosiski salo', 'molochnaya vetchina servelat'], ['vologda krestyan smetana', 'rossiysky gollandsky tvorog', 'druzhba kosichka viola volna']]
export const cold = {
  milk: ['prosto domik petmol', 'steklo kefirchik', 'finkefir snezhok', 'treugolnik piskar', 'smetana yantar chudo'],
  yogurt: ['ryazhenka finkefir', 'prosto treugolnik', 'massa tvorog rastishka', 'kefirchik steklo', 'syrok aleksandrov massa'],
  lemonade: [['buratino kremsoda', 'sayany buratino', 'kremsoda pepsi', 'polustrovo nikola', 'buratino sayany'], ['nikola ochakovo', 'borjomi narzan', 'pepsi buratino', 'ess4 ess17', 'kremsoda sayany']],
}
export const frozen = [[['lasunka', 'vafli', 'kopeek', 'fruktovoe'], ['sovcup', 'leningrad', 'lakomka', 'stakan']], [['lakomka', 'kopeek', 'vafli', 'lasunka'], ['russkie', 'sibirskie', 'vareniki', 'russkie']]]
export const window = ['semechki arahis fistashki kirieshki kartofel palochki', 'buratino kremsoda sayany pepsi borjomi narzan nikola', 'polustrovo ess17 istochnik ochakovo ess4 nikola']
const loaves = [['kirpich', 'darnitsky'], ['borodinsky', 'kirpich'], ['nareznoy', 'darnitsky'], ['bublik', 'borodinsky']]

const mid = (opening.left + opening.right) / 2
const glazed = [panes.filter(p => p.left < mid), panes.filter(p => p.left > mid)].map(list => ({ left: Math.max(room.left, list[0].left), right: Math.min(room.right, list.at(-1).right), low: panesAt.low, high: panesAt.high }))

function shell(kit, ground) {
  const { box, panel, floorPanel, print } = kit, { left, right, front, back } = room
  floorPanel(ground, room, bright(1.6, 1.58, 1.53))
  coatedWalls(kit, { room, height }, [{ ...opening, low: 0, high: opening.top }, ...glazed], [[0.1, 0x5a4a40, 0.014], [2.66, pale], [2.69, 0x8c1f1c, 0.006], [3.03, pale], [3.06, 0x8c1f1c, 0.006], [height, pale]])
  // The frieze of food goes round three walls.
  const tall = 0.34, eight = tall * 8
  for (const [w, long] of [[against(kit, left, front, 1, 0), back - front], [against(kit, left, back, 0, -1), right - left], [against(kit, right, back, -1, 0), back - front]]) {
    const { map, uv: [u, v, a, b] } = w.crop('frieze')
    for (let t = 0; t < long - 0.01; t += eight) {
      const part = Math.min(1, (long - t) / eight)
      w.art({ map, uv: [u, v, a * part, b] }, t + part * eight / 2, 2.86, 0.008, part * eight, tall, bright(1.12))
    }
  }
  print.glow([[left, height, front], [right, height, front], [right, height, back], [left, height, back]], 0xeeebe0)
  // Long tubes in trays: two rows over the hall and one over the sellers.
  for (const x of [2.3, 5.3, 8.3, 11.3]) for (const d of [1.9, 4.75, 7.1]) {
    for (const s of [-1, 1]) kit.lamp(x, height - 0.062, d + s * 0.075, 1.44, 0.06, bright(1.25))
    box(x, height - 0.03, d, 1.5, 0.05, 0.3, milk)
  }
  for (const x of [opening.left - 0.04, opening.right + 0.04]) box(x, opening.top / 2, front + 0.012, 0.08, opening.top, 0.028, wood)
  box(mid, opening.top + 0.04, front + 0.012, opening.right - opening.left + 0.16, 0.08, 0.028, wood)
  // The deep sills are painted white.
  for (const { left: l, right: r, low, high } of glazed) {
    box((l + r) / 2, low - 0.015, front + 0.03, r - l, 0.035, 0.1, milk)
    box((l + r) / 2, high + 0.03, front + 0.01, r - l, 0.06, 0.024, milk)
    for (const x of [l, r]) if (x > left && x < right) box(x, (low + high) / 2, front + 0.01, 0.06, high - low, 0.024, milk)
  }
  // Red lines on the floor show where to stand.
  const line = 0xb23a30
  box((sweetCounter.left + stone.left) / 2, 0.004, sweetCounter.front - 0.42, stone.left - sweetCounter.left - 0.4, 0.003, 0.05, line)
  box(meatCase.right + 0.4, 0.004, 3.4, 0.05, 0.003, 3.2, line)
  box(mid, 0.013, front + 0.5, 1.7, 0.02, 0.8, 0x3f3834)
  for (let i = 0; i < 11; i++) box(mid, 0.025, front + 0.16 + i * 0.068, 1.62, 0.005, 0.024, 0x2a2522)
}

// The colours of each sweet in its paper, as in foodModel.js.
const papers = {
  sever: [0x1f4f9a, 0xeaf4fb], lastochka: [0x17315f, 0xf7d24a], burevestnik: [0x1b6a8c, 0xf3ead0], shkolnye: [0x8a2a1c, 0xf0c95a], trufel: [0x5a2f78, 0xe9c65c], grilyazh: [0x9a3a1c, 0xe9c65c],
  gusi: [0xfaf1da, 0xef8a1f], rakovye: [0xe8503a, 0xfdf4ee], kiskis: [0xf2c62c, 0xc8281f], mishka: [0x3f78a8, 0xd9e9f4], shapochka: [0xb8322c, 0xf6e3c8], belochka: [0x3f7d4a, 0xe3efc8],
  karakum: [0xd8a03a, 0x7a3a22], korovka: [0xf0cf5a, 0xfdf6e2], klyuchik: [0xe0ad38, 0xa8382c], barbaris: [0xc22f3c, 0xf3c9c4],
}
const baked = { sushki: 0xe0ab58, ovsyanoe: 0xbd8748, pryanik: 0x9a5c30, kurabye: 0xe6b768, zefir: 0xfdf3ee, pastila: 0xf4b9c6 }
// Loose goods heaped in a box in four handfuls. Each one is a bag to buy. The
// heap slopes down to the customer. t and v are the middle of the box.
function heap(kit, w, key, t, y, v, wide, long, slope = 0, rows = 3) {
  const { box, cylinder, produce } = kit, [color, paper] = papers[key] ?? [baked[key]], small = !!paper
  const tilt = w.nd ? -w.nd * slope : 0, height = (u, z) => y - (z - v) * slope
  w.box(t, y - 0.012, v, wide, 0.03, long, lit(color, 0.55), slope)
  const across = small ? 4 : 3, step = [wide / 2 / across, long / 2 / rows]
  for (let h = 0; h < 4; h++) {
    const a = t + (h % 2 - 0.5) * wide / 2, b = v + (floor(h / 2) - 0.5) * long / 2, [x, base, d] = w.at(a, height(a, b), b), size = w.nx ? [long / 2, 0.06, wide / 2] : [wide / 2, 0.06, long / 2]
    offered(kit, key, [x, base, d], size, () => {
      const count = across * rows
      for (let n = 0; n < count + floor(count / 2); n++) {
        const top = n >= count, m = top ? (n - count) * 2 + 1 : n, wobble = sin(n * 12.9 + t * 41 + h * 7.7), other = cos(n * 7.3 + v * 19 + h * 3.1)
        const p = a + (m % across - (across - 1) / 2) * step[0] + 0.007 * wobble, q = b + (floor(m / across) - (rows - 1) / 2) * step[1] + 0.006 * other
        const [i, o, k] = w.at(p, height(p, q) + (small ? 0.014 : 0.012) + (top ? small ? 0.017 : 0.02 : 0), q), yaw = 2.6 * wobble
        if (small) {
          box(i, o, k, 0.034, 0.019, 0.023, color, yaw, tilt + 0.25 * other, 0.16 * wobble)
          box(i, o, k, 0.068, 0.005, 0.021, paper, yaw, tilt + 0.25 * other, 0.16 * wobble)
        } else if (key === 'sushki') {
          cylinder(i, o, k, 0.027, 0.014, n % 3 ? color : 0xd09a48, tilt + 0.3 * other, 0.3 * wobble)
          cylinder(i, o + 0.001, k, 0.011, 0.0145, 0x8a5a28, tilt + 0.3 * other, 0.3 * wobble)
        } else if (key === 'zefir') {
          for (const s of [-1, 1]) produce(i, o + 0.008 + s * 0.007, k, 0.024, 0.011, 0.024, n % 3 ? color : 0xf8c9d2, tilt)
        } else if (key === 'pastila') box(i, o + 0.004, k, 0.05, 0.02, 0.024, [color, 0xfdf6f0, 0xf7e2a0][n % 3], yaw, tilt)
        else {
          const r = key === 'pryanik' ? 0.03 : 0.026
          produce(i, o, k, r, key === 'pryanik' ? 0.016 : 0.011, r, n % 4 === 1 ? lit(color, 0.92) : color, tilt + 0.2 * other)
          if (key === 'pryanik') produce(i, o + 0.0045, k, r * 0.9, 0.0135, r * 0.9, 0xf0dcc2, tilt + 0.2 * other)
          else if (key === 'kurabye') produce(i, o + 0.007, k, 0.008, 0.008, 0.008, 0xb8241c)
        }
      }
    }, { open: true })
  }
}

// One long counter: sweets under glass, then the till and the scales, then
// more sweets as far as the corner.
function sweetsCounter(kit) {
  const { box, cylinder, produce, print, classics } = kit, { left, front, back } = sweetCounter, deep = back - front, w = against(kit, left, back, 0, -1)
  const how = { deep, coat: wood, inset: honey, base: 0.42, top: 1.12, shelves: [0.46, 0.78] }, end = stone.right - left, [a, b, c] = [3.25, 5, 7.8], top = 0.98
  for (const [k, [l, r]] of [[0, a], [b, c]].entries()) {
    showcase(kit, w, l, r, [], how)
    const [x, , d] = w.at((l + r) / 2, 0, 0.03)
    classics.row({ keys: packs[k][0].split(' '), x, y: 0.46, d, nx: 0, nd: -1, length: r - l - 0.08, front: deep - 0.08, room: 0.22, deep: 2 })
    const pitch = (r - l - 0.06) / trays[k].length
    trays[k].forEach((key, i) => {
      const t = l + 0.03 + (i + 0.5) * pitch
      w.box(t, 0.8, 0.33, pitch - 0.03, 0.016, 0.5, enamel, 0.16)
      for (const s of [-1, 1]) {
        w.box(t + s * (pitch / 2 - 0.02), 0.825, 0.33, 0.01, 0.05, 0.5, enamel, 0.16)
        w.box(t, 0.825 - s * 0.04, 0.33 + s * 0.245, pitch - 0.03, 0.05, 0.01, enamel, 0.16)
      }
      heap(kit, w, key, t, 0.838, 0.33, pitch - 0.05, 0.46, 0.16, 4)
      const [u, , z] = w.at(t, 0, 0.592)
      classics.ticket(key, u, 0.79, z, 0.2, 0.0676, 0, -1)
    })
    // A second row of small things on the glass by the seller.
    const [e, , g] = w.at((l + r) / 2, 0, 0.02)
    w.box((l + r) / 2, 1.128, 0.13, r - l - 0.1, 0.012, 0.2, honey)
    classics.row({ keys: packs[k][1].split(' '), x: e, y: 1.136, d: g, nx: 0, nd: -1, length: r - l - 0.12, front: 0.2, room: 0.16, deep: 1 })
  }
  board(kit, w, a, b, { ...how, top: mahogany })
  board(kit, w, c, end, { ...how, top: mahogany })
  const [x, d] = sellers.sweets
  shopkeeper(kit, print, { position: [x, d], skin: 0xf4c4a0, hair: 0xa8623a, apron: 0xf7f3ea, shirt: 0xc2436a })
  scales(kit, x - 0.52, top, front + 0.33)
  register(kit, x + 0.52, top, front + 0.32)
  saucer(kit, x + 0.18, top, front + 0.13)
  abacus(kit, x, top, front + 0.42)
  // Roosters of burnt sugar on a wooden block with holes.
  const u0 = x - 0.86, v0 = front + 0.17
  box(u0 + 0.02, top + 0.02, v0, 0.3, 0.04, 0.16, oak)
  for (let i = 0; i < 10; i++) {
    const u = u0 - 0.1 + (i % 5) * 0.06, v = v0 + (floor(i / 5) - 0.5) * 0.08, y = top + 0.1, tone = i % 4 === 2 ? 0xe8962a : 0xd8361c
    offered(kit, 'petushok', [u, top + 0.04, v], [0.055, 0.11, 0.05], () => {
      cylinder(u, top + 0.065, v, 0.0025, 0.075, 0xe9d3a4)
      produce(u, y + 0.012, v, 0.02, 0.015, 0.005, tone)
      produce(u - 0.011, y + 0.031, v, 0.0085, 0.012, 0.005, tone)
      for (const [p, q, r] of [[0.017, 0.028, 0.55], [0.022, 0.02, 1.0]]) produce(u + p, y + q, v, 0.006, 0.014, 0.0045, tone, 0, -r)
      produce(u - 0.012, y + 0.043, v, 0.006, 0.0035, 0.004, tone)
    }, { open: true })
  }
  print('petushok', u0 + 0.02, top + 0.022, v0 - 0.0815, 0.15, 0.05)
  // Boxes tied up as presents on the corner.
  for (const [i, [k, v, h, tone, bow]] of [[0.0, 0.3, 0.16, 0xb5281f, 0xf6da6a], [0.28, 0.36, 0.11, 0x2f6f9a, 0xffffff], [0.27, 0.36, 0.08, 0x4f8a4a, 0xf3b3bf]].entries()) {
    const u = left + c + 0.22 + k, y = top + (i === 2 ? 0.11 : 0) + h / 2, z = front + v, s = i === 2 ? 0.17 : 0.24
    box(u, y, z, s, h, s, tone, 0.2 * sin(i * 3))
    for (const [p, q] of [[s + 0.004, 0.024], [0.024, s + 0.004]]) box(u, y, z, p, h + 0.004, q, bow, 0.2 * sin(i * 3))
    for (const e of [-1, 1]) produce(u + e * 0.03, y + h / 2 + 0.014, z, 0.032, 0.012, 0.017, bow, 0, e * 0.4)
  }
}

// Shelves right along the back wall, with cupboards below.
function sweetShelves(kit) {
  const { classics } = kit, w = against(kit, sweetWall.left, room.back, 0, -1), all = sweetWall.right - sweetWall.left, deep = sweetWall.back - sweetWall.front, order = ['zefir', 'biscuits', 'wafers', 'sweets', 'chocolate', 'caramel']
  const pitch = all / order.length, levels = [0.88, 1.2, 1.52, 1.84], top = 2.16
  w.box(all / 2, 0.05, deep / 2 - 0.02, all, 0.1, deep - 0.05, ink)
  w.box(all / 2, 0.47, deep / 2, all, 0.76, deep, wood)
  spread(0, all, 12, t => { w.box(t, 0.47, deep + 0.004, pitch / 2 - 0.03, 0.66, 0.014, honey); w.rod(t + 0.2, 0.66, deep + 0.018, 0.013, 0.02, 0xd9b25a, PI / 2) })
  w.box(all / 2, (0.85 + top) / 2, 0.012, all, top - 0.85, 0.024, lit(0xf6e6c6, 1.2))
  for (let i = 0; i <= order.length; i++) w.box(Math.min(all - 0.014, Math.max(0.014, i * pitch)), (0.85 + top) / 2, deep / 2, 0.028, top - 0.85, deep - 0.02, wood)
  for (const y of [...levels, top]) w.box(all / 2, y - 0.013, deep / 2, all, 0.026, deep - 0.01, wood)
  w.box(all / 2, top + 0.11, deep - 0.05, all, 0.22, 0.06, wood)
  order.forEach((id, i) => {
    const t = (i + 0.5) * pitch
    w.art('head_' + id, t, top + 0.11, deep - 0.017, 1.12, 0.177, bright(1.12))
    levels.forEach((y, j) => {
      const [x, , d] = w.at(t, y, 0.026)
      classics.row({ keys: stock[id][j].split(' '), x, y, d, nx: 0, nd: -1, length: pitch - 0.05, front: deep - 0.06, room: 0.28 })
    })
  })
  // The painted board over the middle of the shelves.
  w.box(all / 2, 2.6, deep - 0.06, 2.66, 0.47, 0.03, mahogany)
  w.art('sign', all / 2, 2.6, deep - 0.043, 2.6, 0.442, bright(1.16))
}

// The stand in the middle of the floor. Every box is priced, and anyone may
// fill a bag from it.
function pickAndMix(kit) {
  const { classics, box, print } = kit, d = (stand.front + stand.back) / 2, half = (stand.back - stand.front) / 2, long = stand.right - stand.left, pitch = long / 7, x = (stand.left + stand.right) / 2
  box(x, 0.05, d, long - 0.1, 0.1, 2 * half - 0.14, ink)
  box(x, 0.28, d, long - 0.02, 0.38, 2 * half - 0.04, milk)
  kit.shop.wall(x, 0.24, d, long, 0.48, 2 * half - 0.04)
  box(x, 0.66, d, long - 0.02, 0.44, 0.5, milk)
  for (const [w, [low, high]] of [[against(kit, stand.left, d, 0, -1), bins.door], [against(kit, stand.right, d, 0, 1), bins.counter]]) {
    // Red and white stripes run round below the boxes.
    spread(0.02, long - 0.02, 28, (t, i) => i % 2 || w.box(t, 0.28, half - 0.018, (long - 0.04) / 28, 0.36, 0.006, red))
    for (const [keys, y, v, deep] of [[low, 0.6, half - 0.17, 0.34], [high, 0.95, 0.15, 0.3]]) {
      const slope = 0.42
      keys.forEach((key, i) => {
        const t = (i + 0.5) * pitch
        w.box(t, y - 0.075, v, pitch - 0.012, 0.02, deep, honey, slope)
        for (const s of [-1, 1]) w.box(t, y - 0.03 - s * slope * deep / 2, v + s * deep / 2, pitch - 0.01, 0.13, 0.016, wood, slope)
        heap(kit, w, key, t, y - 0.02, v, pitch - 0.05, deep - 0.03, slope)
        const [a, , b] = w.at(t, 0, v + deep / 2 + 0.032)
        classics.ticket(key, a, y - 0.03 - slope * deep / 2, b, 0.24, 0.081, 0, w.nd)
        // A tin scoop lies in every third box.
        if ((i + (y > 0.8 ? 1 : 0)) % 3 === 0) { w.box(t + 0.05, y + 0.045, v - 0.04, 0.055, 0.02, 0.075, 0xd3d8da, slope); w.rod(t + 0.05, y + 0.075, v - 0.12, 0.008, 0.1, 0xb9bdbf, slope + PI / 2) }
      })
      for (let i = 0; i <= 7; i++) w.box(Math.min(long - 0.008, Math.max(0.008, i * pitch)), y - 0.03, v, 0.016, 0.13, deep, wood, slope)
    }
  }
  for (const u of [stand.left + 0.02, stand.right - 0.02]) box(u, 0.5, d, 0.03, 0.86, 0.5, wood)
  // Paper bags on a hook at each end, and the board above.
  for (const s of [-1, 1]) {
    box(x + s * (long / 2 + 0.004), 0.72, d, 0.02, 0.24, 0.2, 0xd9b98a)
    print('stall', x, 2.44, d + s * 0.017, 2.3, 0.332, 0, s, bright(1.14))
    kit.cylinder(x + s * 0.95, (2.62 + height) / 2, d, 0.005, height - 2.62, chrome)
  }
  box(x, 2.44, d, 2.36, 0.37, 0.028, mahogany)
}

// Meat, sausage and cheese along the left wall, with a butcher behind.
function butchery(kit) {
  const { box, print } = kit, w = against(kit, meatCase.left, meatCase.front, 1, 0), all = meatCase.back - meatCase.front, deep = meatCase.right - meatCase.left, [a, b] = [1.5, 2.4], top = 0.98
  const how = { deep, coat: milk, inset: red, base: 0.42, top: 1.14, shelves: [0.46, 0.7, 0.92] }
  showcase(kit, w, 0, a, meat[0], how)
  board(kit, w, a, b, { ...how, top: 0xe9e5da })
  showcase(kit, w, b, all, meat[1], how)
  const [x, d] = sellers.meat, desk = facing(kit, x, d, 1, 0), front = x - meatCase.right
  shopkeeper(desk, desk.print, { position: [0, 0], skin: 0xe9b48e, hair: 0x2f2622, apron: 0xf4f1e8, shirt: 0x9a3a34 })
  scales(desk, meatCase.front + a + 0.29 - d, top, front + 0.3)
  // A plank with a knife and a round of sausage on the counter.
  w.box(a + 0.7, 0.993, 0.32, 0.24, 0.022, 0.36, oak)
  w.rod(a + 0.72, 1.034, 0.3, 0.031, 0.2, 0xb5564a, PI / 2)
  w.rod(a + 0.72, 1.034, 0.402, 0.03, 0.006, 0xf0b0a0, PI / 2)
  w.box(a + 0.62, 1.008, 0.32, 0.026, 0.004, 0.2, 0xd6dadc)
  w.box(a + 0.62, 1.012, 0.17, 0.024, 0.016, 0.1, ink)
  // Two fridges of milk, then tiles, a chart and a rail of sausages.
  const f = against(kit, room.left, meatCase.front, 1, 0)
  glassFridges(kit, f, 0.76, 0.5, [{ coat: lit(0x2c78b5, 1.1), rows: cold.milk }, { coat: sea, rows: cold.yogurt }])
  for (const t of [0.38, 1.14]) f.art('head_milk', t, 2.07, 0.505, 0.64, 0.101, bright(1.12))
  const l = 1.56, r = all
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) f.art('tiles', l + (i + 0.5) * (r - l) / 4, 0.85 + (j + 0.5) * 0.62, 0.012, (r - l) / 4, 0.62, bright(1.18))
  f.box((l + r) / 2, 2.1, 0.012, r - l, 0.03, 0.024, 0x7fb0ac)
  f.box((l + r) / 2, 0.41, 0.24, r - l, 0.82, 0.48, milk)
  f.box((l + r) / 2, 0.84, 0.25, r - l + 0.02, 0.04, 0.52, 0xe3dfd2)
  spread(l, r, 4, t => { f.box(t, 0.42, 0.485, (r - l) / 4 - 0.04, 0.68, 0.014, red); f.box(t + 0.16, 0.62, 0.5, 0.02, 0.14, 0.016, chrome) })
  f.art('cuts', l + 0.52, 1.62, 0.03, 0.78, 0.585, bright(1.12))
  f.box((l + r) / 2 + 0.55, 1.86, 0.12, 1.24, 0.022, 0.022, chrome)
  for (const t of [-0.6, 0.6]) f.box((l + r) / 2 + 0.55 + t, 1.86, 0.06, 0.018, 0.018, 0.12, chrome)
  for (let i = 0; i < 9; i++) {
    const t = (l + r) / 2 + i * 0.135, long = 0.26 + 0.07 * (i % 3), tone = [0x8e3a30, 0xa8503c, 0x6f2a24][i % 3]
    f.rod(t, 1.83, 0.12, 0.002, 0.06, 0xe9dcc0)
    f.rod(t, 1.8 - long / 2, 0.12, 0.024, long, tone)
    for (const s of [0, 1]) f.ball(t, 1.8 - s * long, 0.12, 0.024, 0.02, 0.024, tone)
  }
  // A block for chopping, on the bench.
  f.rod(l + 0.4, 0.95, 0.25, 0.17, 0.18, 0xc99a62)
  f.rod(l + 0.4, 1.042, 0.25, 0.155, 0.004, 0xdab27c)
  f.box(l + 0.46, 1.07, 0.26, 0.09, 0.14, 0.008, 0xc3c8ca, 0.5, 0.3)
  f.rod(l + 0.34, 1.16, 0.19, 0.012, 0.16, dark, 0.5, 0.9)
  for (const s of [-1, 1]) print('meat', 1.69 + s * 0.017, 2.42, 3.4, 2.2, 0.354, s, 0, bright(1.12))
  box(1.69, 2.42, 3.4, 0.028, 0.38, 2.25, 0x7f1f2a)
  for (const s of [-1, 1]) kit.cylinder(1.69, (2.61 + height) / 2, 3.4 + s * 0.9, 0.005, height - 2.61, chrome)
}

// Bread in the corner, next to the door for the staff.
function breadCorner(kit) {
  const w = against(kit, breadRack.left, breadRack.front, 1, 0), all = breadRack.back - breadRack.front, deep = breadRack.right - breadRack.left, levels = [0.42, 0.8, 1.18, 1.56], top = 1.96
  w.box(all / 2, 0.19, deep / 2, all, 0.38, deep - 0.03, wood)
  w.box(all / 2, (0.38 + top) / 2, 0.012, all, top - 0.38, 0.024, lit(0xf0dcb4, 1.15))
  for (const t of [0.015, all / 2, all - 0.015]) w.box(t, (0.38 + top) / 2, deep / 2, 0.03, top - 0.38, deep - 0.02, wood)
  for (const y of [...levels, top]) w.box(all / 2, y - 0.013, deep / 2, all, 0.026, deep - 0.01, wood)
  w.box(all / 2, top + 0.12, deep - 0.05, all, 0.24, 0.05, wood)
  w.art('head_bread', all / 2, top + 0.12, deep - 0.022, 1.2, 0.19, bright(1.12))
  loaves.forEach((kinds, j) => kinds.forEach((kind, i) => {
    const y = levels[j], [long, tall, wide] = loafSize[kind], run = all / 2 - 0.05, n = floor(run / (wide + 0.02)), from = 0.025 + i * all / 2
    w.box(from + run / 2, y + 0.025, deep - 0.025, run, 0.05, 0.014, honey)
    for (let k = 0; k < n; k++) {
      if ((k * 3 + j * 5 + i) % 8 === 5) continue
      const [x, , d] = w.at(from + (k + 0.5) * run / n, y, 0.25)
      offered(kit, kind, [x, y + 0.002, d], [long, tall, wide], () => loaf(kit, kind, x, y, d))
    }
    const [x, , d] = w.at(from + run / 2, y, deep - 0.012)
    kit.classics.ticket(kind, x, y + 0.026, d, 0.17, 0.0575, 1, 0)
  }))
  // The turquoise door to the store room, a clock and two posters.
  const b = against(kit, room.left, room.back, 0, -1), t = (staffDoor.left + staffDoor.right) / 2 - room.left, half = (staffDoor.right - staffDoor.left) / 2
  b.box(t, staffDoor.top / 2, 0.02, 2 * half, staffDoor.top, 0.05, sea)
  for (const s of [-1, 1]) b.box(t + s * (half + 0.035), staffDoor.top / 2, 0.025, 0.07, staffDoor.top, 0.06, milk)
  b.box(t, staffDoor.top + 0.035, 0.025, 2 * half + 0.14, 0.07, 0.06, milk)
  for (const y of [0.55, 1.46]) b.box(t, y, 0.049, 2 * half - 0.2, y > 1 ? 0.86 : 0.66, 0.012, lit(0x55adab, 1.12))
  b.box(t + half - 0.09, 1.02, 0.075, 0.11, 0.022, 0.03, chrome)
  b.art('staff', t, 1.62, 0.058, 0.42, 0.126, bright(1.1))
  b.art('clock', t, 2.4, 0.016, 0.32, 0.32, bright(1.14))
  b.art('tea', 0.62, 1.66, 0.012, 0.54, 0.72, bright(1.1))
  b.art('birch', 2.4, 1.66, 0.012, 0.54, 0.72, bright(1.1))
}

// Water, lemonade and nuts under the high part of the windows, with drawers of
// cereal below.
function windowWall(kit) {
  const { classics } = kit, w = against(kit, windowShelf.right, room.front, 0, 1), all = windowShelf.right - windowShelf.left, deep = windowShelf.back - windowShelf.front
  const from = windowShelf.right - boards.right, to = windowShelf.right - boards.left
  w.box((from + to) / 2, (0.8 + boards.top) / 2, 0.014, to - from, boards.top - 0.8, 0.028, milk)
  for (const s of [0, 0.25, 0.5, 0.75, 1]) w.box(from + 0.015 + s * (to - from - 0.03), (0.8 + boards.top) / 2, 0.03, 0.03, boards.top - 0.8, 0.012, dark)
  w.box(all / 2, 0.05, deep / 2 - 0.02, all, 0.1, deep - 0.06, ink)
  w.box(all / 2, 0.44, deep / 2 - 0.01, all, 0.68, deep - 0.02, wood)
  // Glazed drawer fronts show what is inside.
  const grain = [0x8a5a34, 0xf4efe0, 0xe9c25a, 0xd9b98a, 0xc9803a, 0xf0dca8, 0x7a8a4a, 0xe3c890]
  for (let j = 0; j < 2; j++) spread(0.02, all - 0.02, 8, (t, i) => {
    const y = 0.27 + j * 0.33, wide = (all - 0.04) / 8
    w.box(t, y, deep - 0.008, wide - 0.02, 0.3, 0.02, honey)
    w.box(t, y - 0.03, deep + 0.004, wide - 0.13, 0.15, 0.006, lit(grain[(i * 3 + j * 5) % 8], 1.15))
    w.box(t, y + 0.06, deep + 0.005, wide - 0.13, 0.04, 0.006, 0xcfe0e2)
    w.ball(t, y + 0.118, deep + 0.012, 0.016, 0.016, 0.016, 0xd9b25a)
  })
  w.box(all / 2, 0.795, deep / 2, all + 0.02, 0.03, deep + 0.02, 0xe9e5da)
  // Yellow trays along the front of the top.
  spread(0.02, all - 0.02, 6, t => {
    const wide = (all - 0.04) / 6
    w.box(t, 0.822, deep / 2 + 0.02, wide - 0.03, 0.02, deep - 0.08, 0xf2c21c)
    for (const s of [-1, 1]) w.box(t + s * (wide / 2 - 0.02), 0.85, deep / 2 + 0.02, 0.012, 0.07, deep - 0.08, 0xf2c21c)
  })
  for (const [i, [y, front]] of [[0.834, 0.42], [1.22, 0.3], [1.6, 0.28]].entries()) {
    if (i) {
      w.box(all / 2, y - 0.012, front / 2, all, 0.024, front, milk)
      for (const t of [0.012, all / 3, 2 * all / 3, all - 0.012]) w.box(t, y - 0.2, front / 2, 0.02, 0.36, front - 0.02, milk)
    }
    const [x, , d] = w.at(all / 2, y, 0.026)
    classics.row({ keys: window[i].split(' '), x, y, d, nx: 0, nd: 1, length: all - 0.06, front: front - 0.03, room: 0.33 })
  }
}

// Groceries on the right wall, over a counter faced with broken stone.
function stoneCounter(kit) {
  const { box, cylinder, produce, print, classics, shop } = kit, w = against(kit, stone.right, stone.back, -1, 0), all = stone.back - stone.front, deep = stone.right - stone.left, top = 0.98
  w.box(all / 2, 0.05, deep / 2 - 0.02, all, 0.1, deep - 0.08, ink)
  w.box(all / 2, 0.52, deep / 2 - 0.01, all, 0.84, deep - 0.04, dark)
  shop.wall((stone.left + stone.right) / 2, 0.48, (stone.front + stone.back) / 2, deep, 0.96, all)
  w.art('stone', all / 2, 0.52, deep - 0.026, all - 0.1, 0.78, bright(1.2))
  for (const y of [0.115, 0.925]) w.box(all / 2, y, deep - 0.02, all, 0.05, 0.03, mahogany)
  for (const t of [0.025, all / 2, all - 0.025]) w.box(t, 0.52, deep - 0.02, 0.05, 0.84, 0.03, mahogany)
  box((stone.left + stone.right) / 2, 0.52, stone.front - 0.006, deep - 0.04, 0.84, 0.02, dark)
  print('stone', (stone.left + stone.right) / 2, 0.52, stone.front - 0.019, deep - 0.1, 0.78, 0, -1, bright(1.05))
  const surface = 0.965 + 0.035 / 2
  w.box(all / 2, 0.965, deep / 2, all + 0.06, 0.035, deep + 0.07, mahogany)
  // Fruit in plastic baskets, green, yellow, red and white.
  const fruit = [['semerenko', 0x9dbb4a, 0x3f9a4a], ['mandarin', 0xee8a22, 0xf2c21c], ['aport', 0xc23a30, 0xf4f3ec], ['lemon', 0xf2ce39, 0xc8322a]]
  const basket = i => all - 0.24 - i * 0.37
  fruit.forEach(([kind, color, tub], i) => {
    const t = basket(i), v = 0.42, y = top + 0.004
    w.box(t, y + 0.01, v, 0.31, 0.02, 0.31, tub)
    for (const s of [-1, 1]) { w.box(t + s * 0.155, y + 0.05, v, 0.012, 0.1, 0.32, tub); w.box(t, y + 0.05, v + s * 0.155, 0.32, 0.1, 0.012, tub) }
    for (let n = 0; n < 13; n++) {
      const up = n > 8, m = up ? n - 9 : n, a = up ? m % 2 - 0.5 : m % 3 - 1, b = up ? floor(m / 2) - 0.5 : floor(m / 3) - 1, r = kind === 'lemon' || kind === 'mandarin' ? 0.04 : 0.046
      const [x, h, d] = w.at(t + a * 0.094, y + 0.022 + r + (up ? 0.062 : 0), v + b * 0.094)
      offered(kit, kind, [x, h - r, d], [2 * r, 2 * r, 2 * r], () => { produce(x, h, d, r, r * 0.92, kind === 'lemon' ? r * 1.2 : r, n % 4 === 1 ? lit(color, 0.92) : color); if (kind !== 'lemon') cylinder(x, h + r * 0.9, d, 0.003, 0.014, 0x5a4a2a) }, { open: true })
    }
    const [x, , d] = w.at(t, 0, v + 0.166)
    classics.ticket(kind, x, y + 0.05, d, 0.2, 0.0676, -1, 0)
  })
  const [x, d] = sellers.grocer, desk = facing(kit, x, d, -1, 0), front = stone.left - x
  shopkeeper(desk, desk.print, { position: [0, 0], skin: 0xf0bf98, hair: 0xb9b3a8, apron: 0x3f7a8a, shirt: 0xf6ead0 })
  // The till stands just past the last fruit basket, facing into the aisle.
  const clear = stone.back - basket(fruit.length - 1) + 0.16
  register(desk, d - clear - 0.41, surface, front + 0.32)
  saucer(desk, d - clear - 0.11, surface, front + 0.12)

  // Three bays behind, lit from the top.
  const s = against(kit, room.right, drinkWall.back, -1, 0), long = drinkWall.back - drinkWall.front, far = drinkWall.right - drinkWall.left, levels = [0.9, 1.24, 1.56, 1.88], roof = 2.2
  s.box(long / 2, 0.45, far / 2, long, 0.84, far, wood)
  spread(0, long, 6, t => { s.box(t, 0.47, far + 0.004, long / 6 - 0.03, 0.72, 0.014, honey); s.rod(t + 0.18, 0.68, far + 0.018, 0.013, 0.02, 0xd9b25a, PI / 2) })
  s.box(long / 2, (0.87 + roof) / 2, 0.012, long, roof - 0.87, 0.024, lit(0xdce9ea, 1.24))
  for (let i = 0; i < 4; i++) s.box(Math.min(long - 0.014, Math.max(0.014, i * long / 3)), (0.87 + roof) / 2, far / 2, 0.028, roof - 0.87, far - 0.02, wood)
  for (const y of [...levels, roof]) s.box(long / 2, y - 0.013, far / 2, long, 0.026, far - 0.01, wood)
  s.box(long / 2, roof + 0.11, far - 0.05, long, 0.22, 0.05, wood)
  for (const [i, id] of ['juice', 'tea', 'grocery'].entries()) {
    s.art('head_' + (id === 'juice' ? 'tins' : id), (i + 0.5) * long / 3, roof + 0.11, far - 0.022, 0.98, 0.155, bright(1.12))
    levels.forEach((y, j) => {
      const [a, , b] = s.at((i + 0.5) * long / 3, y, 0.026)
      classics.row({ keys: stock[id][j].split(' '), x: a, y, d: b, nx: -1, nd: 0, length: long / 3 - 0.05, front: far - 0.06, room: 0.28 })
    })
  }
  // The black fridges in the corner.
  const f = against(kit, 11.2, room.back, 0, -1)
  glassFridges(kit, f, 0.92, 0.52, cold.lemonade.map(rows => ({ coat: 0x2b2d30, rows })))
  for (const t of [0.46, 1.38]) f.art('cheap', t, 2.07, 0.525, 0.72, 0.16, bright(1.14))
}

// Two chests of ice cream in the middle of the hall.
function iceCream(kit) {
  const all = freezers.right - freezers.left, x = (freezers.left + freezers.right) / 2, d = (freezers.front + freezers.back) / 2
  iceChests(kit, against(kit, freezers.left, freezers.back, 0, -1), all, freezers.back - freezers.front, frozen, 0x2f7fbe)
  kit.box(x, 2.44, d, 1.76, 0.3, 0.028, 0x1b5a97)
  for (const s of [-1, 1]) {
    kit.print('ice', x, 2.44, d + s * 0.017, 1.7, 0.276, 0, s, bright(1.14))
    kit.cylinder(x + s * 0.7, (2.59 + height) / 2, d, 0.005, height - 2.59, chrome)
  }
}

const bouquets = ['flowers-red', 'flowers-pink', 'flowers-white', 'flowers-yellow']
function bouquet(kit, x, y, d, seed) {
  const { produce, cylinder } = kit
  cylinder(x, y + 0.13, d, 0.105, 0.26, [0xdfe5e6, 0x4f8fb0, 0xe0c05a, 0x5fa08a][seed % 4])
  cylinder(x, y + 0.262, d, 0.098, 0.006, 0x2f4a3a)
  const id = bouquets[seed], tone = presents[id].color, heart = lit(tone, 0.72)
  offered(kit, id, [x, y + .264, d], [.344, .32, .312], () => {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, r = 0.043 * sqrt(i), u = x + r * cos(a), v = d + 0.85 * r * sin(a), h = y + 0.54 - 0.5 * r + 0.03 * sin(i * 5)
      cylinder((u + x) / 2, (h + y + 0.24) / 2, (v + d) / 2, 0.0045, h - y - 0.22, 0x4f8a3f, 0.5 * (d - v) / 0.3, 0.5 * (x - u) / 0.3)
      produce(u, h, v, 0.035, 0.03, 0.035, tone)
      produce(u, h + 0.013, v, 0.02, 0.019, 0.02, heart)
      if (i % 2) produce(u * 0.6 + x * 0.4, h - 0.12, v * 0.6 + d * 0.4, 0.045, 0.008, 0.022, 0x5a8f46, 0.5 * sin(a), 0.5 * cos(a))
    }
  }, { open: true })
}

// Pots, cut flowers, seeds and balloons in the light by the door.
function flowerCorner(kit) {
  const { box, cylinder, produce, print } = kit, l = flowers.left, r = flowers.right, x = (l + r) / 2, long = r - l
  for (const [y, near, far] of [[0.3, 0.8, 1.1], [0.66, room.front, 0.8]]) {
    box(x, y - 0.015, (near + far) / 2, long, 0.03, far - near, leafy)
    for (let i = 0; i < 5; i++) box(l + 0.03 + i * (long - 0.06) / 4, (y - 0.03) / 2, far - 0.03, 0.05, y - 0.03, 0.05, leafy)
    box(x, y - 0.06, far - 0.012, long, 0.06, 0.02, lit(0x6aa35a, 1.12))
  }
  for (let i = 0; i < 4; i++) bouquet(kit, l + 0.24 + i * 0.44, 0.3, 0.95, i)
  geranium(kit, l + 0.22, 0.66, 0.62, 0.95)
  geranium(kit, l + 1.72, 0.66, 0.62, 0.85)
  // A fern and a spider plant between them.
  for (const [u, n, how] of [[l + 0.72, 17, { rise: 0.75, droop: 0.95, color: 0x4a8a3c, teeth: 0.4 }], [l + 1.22, 14, { rise: 0.9, droop: 1.05, color: 0x86b45a }]]) {
    cylinder(u, 0.735, 0.62, 0.085, 0.15, 0xf0ece0)
    cylinder(u, 0.81, 0.62, 0.075, 0.006, 0x4a3426)
    for (let i = 0; i < n; i++) blade(kit, [u, 0.81, 0.62], i * 2.4, 0.2 + 0.07 * (i % 3), how.teeth ? 0.034 : 0.013, how)
  }
  // More pots on the deep sill, where the street can see them.
  for (const [i, u] of [0.2, 0.66, 1.12, 1.62, 2.1, 2.6].entries()) geranium(kit, l + u, panesAt.low, 0.33 - 0.05 * (i % 2), 0.62 + 0.1 * (i % 3) / 2)
  geranium(kit, 1.72, panesAt.low, 0.3, 0.66)
  geranium(kit, 2.5, panesAt.low, 0.28, 0.6)
  // The seed rack, with six kinds on it.
  const rack = r - 0.36
  box(rack, 1.11, 0.52, 0.62, 0.9, 0.024, honey)
  for (let j = 0; j < 3; j++) {
    box(rack, 0.725 + j * 0.28, 0.555, 0.62, 0.014, 0.06, honey)
    box(rack, 0.76 + j * 0.28, 0.582, 0.62, 0.05, 0.008, oak)
    for (let i = 0; i < 4; i++) for (const back of [0, 1]) print('seed' + (j * 2 + floor(i / 2)), rack - 0.225 + i * 0.15, 0.835 + j * 0.28 + back * 0.012, 0.57 - back * 0.016, 0.13, 0.183, 0, 1, bright(back ? 0.9 : 1.1))
  }
  // Balloons tied to a stone.
  const knot = [r - 0.42, 0.34, 0.95]
  produce(...knot, 0.06, 0.045, 0.06, 0x8a8782)
  const bunch = [[-0.2, 2.02, 0.05], [0.09, 2.2, -0.1], [0.26, 1.94, 0.08], [-0.07, 1.8, 0.14], [0.02, 2.42, 0.08]]
  for (const [i, id] of Object.keys(balloons).entries()) {
    const [u, y, v] = bunch[i], { color } = balloons[id]
    const a = knot[0] + u, b = knot[2] + v, rise = y - 0.17 - knot[1]
    // The string belongs to its balloon but doesn't obscure the seed packets.
    offered(kit, id, [a, y - .17, b], [.25, .34, .25], () => {
      produce(a, y, b, .125, .15, .125, color)
      produce(a, y - .155, b, .016, .014, .016, color)
      cylinder(knot[0] + u / 2, knot[1] + rise / 2, knot[2] + v / 2, .0022, Math.hypot(rise, u, v), 0xf2efe6, -v / rise, -u / rise)
    }, { open: true, pick: kit.hitFruit })
  }
  box(x - 0.2, 2.74, 0.98, 1.66, 0.38, 0.024, 0x2f5a2c)
  for (const s of [-1, 1]) { print('flowers', x - 0.2, 2.74, 0.98 + s * 0.015, 1.6, 0.343, 0, s, bright(1.12)); cylinder(x - 0.2 + s * 0.7, (2.93 + height) / 2, 0.98, 0.005, height - 2.93, chrome) }
  print('bouquets', l + 0.9, 0.24, 1.112, 0.44, 0.18, 0, 1, bright(1.1))
}

// A table by the left window to pack a bag on.
function packingTable(kit) {
  const { box, cylinder, print } = kit, x = (packing.left + packing.right) / 2, long = packing.right - packing.left, d = (packing.front + packing.back) / 2, deep = packing.back - packing.front
  box(x, 0.84, d, long, 0.04, deep, oak)
  for (const s of [-1, 1]) for (const k of [-1, 1]) box(x + s * (long / 2 - 0.05), 0.41, d + k * (deep / 2 - 0.05), 0.05, 0.82, 0.05, wood)
  box(x, 0.24, d, long - 0.06, 0.03, deep - 0.06, honey)
  // Wrapping paper on a roll, string, and a pile of boxes below.
  cylinder(x - 0.72, 0.93, d - 0.06, 0.065, 0.6, 0xd9b98a, 0, PI / 2)
  for (const s of [-1, 1]) box(x - 0.72 + s * 0.33, 0.9, d - 0.06, 0.024, 0.12, 0.12, wood)
  cylinder(x - 0.2, 0.9, d, 0.045, 0.09, 0xf3ead2)
  box(x + 0.72, 1.12, d - 0.14, 0.72, 0.52, 0.02, wood)
  print('basket', x + 0.72, 1.12, d - 0.128, 0.68, 0.486, 0, 1, bright(1.1))
  for (const [i, [u, w, h, tone]] of [[-0.86, 0.44, 0.24, 0xc99a62], [-0.36, 0.38, 0.32, 0xb98a55], [0.14, 0.42, 0.2, 0xd2a870], [0.72, 0.5, 0.28, 0xc2925a]].entries()) {
    box(x + u, 0.255 + h / 2, d + 0.02 * sin(i * 4), w, h, 0.32, tone, 0.08 * sin(i * 7))
    box(x + u, 0.257 + h / 2, d + 0.02 * sin(i * 4), 0.05, h + 0.004, 0.324, 0xe3cfa4, 0.08 * sin(i * 7))
  }
}

// A rubber plant in a tub, under two pictures of the lake.
function rightCorner(kit) {
  const { cylinder } = kit, x = (plant.left + plant.right) / 2, d = (plant.front + plant.back) / 2, w = against(kit, room.right, stone.front, -1, 0)
  cylinder(x, 0.19, d, 0.21, 0.36, 0x8a5a3a)
  for (const y of [0.09, 0.3]) cylinder(x, y, d, 0.217, 0.03, 0x4a3426)
  cylinder(x, 0.372, d, 0.19, 0.006, 0x3a2a20)
  for (const [k, [u, v, high]] of [[-0.05, 0.03, 1.9], [0.06, -0.04, 1.5], [0.0, 0.08, 1.16]].entries()) {
    cylinder(x + u, 0.37 + (high - 0.37) / 2, d + v, 0.013, high - 0.37, 0x6a5236)
    for (let i = 0; i < 13; i++) blade(kit, [x + u, 0.62 + (high - 0.62) * i / 12, d + v], i * 2.4 + k, 0.19 + 0.06 * (i % 3) / 2, 0.055, { rise: 0.65, droop: 0.75, color: i % 3 ? 0x2f6a36 : 0x437f40 })
  }
  w.art('birch', 1.62, 1.62, 0.012, 0.6, 0.8, bright(1.1))
  w.art('tea', 0.42, 1.62, 0.012, 0.54, 0.72, bright(1.1))
}

export function* fitOut(kit, ground) {
  shell(kit, ground)
  for (const part of [sweetsCounter, sweetShelves, pickAndMix, butchery, breadCorner, windowWall, stoneCounter, iceCream, flowerCorner, packingTable, rightCorner]) {
    yield
    part(kit)
  }
}
