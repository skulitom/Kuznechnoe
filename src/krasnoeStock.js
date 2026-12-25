import * as T from 'three'
import { board, iceChests, register, saucer, showcase } from './everestStock.js'
import { chest, crates, fridges, height, island, lockers, opening, pane, rack, room, seller, staffDoor, till, wines } from './krasnoePlan.js'
import { bright, coatedWalls, facing, side as against, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'
import { glassFridges } from './volcanoStock.js'

const { PI, sin, floor } = Math
// Upright faces lose a quarter of their light, so paint starts brighter than
// it should look.
const lit = (color, k = 1.28) => new T.Color(color).multiplyScalar(k)
const cream = lit(0xf5ead6), pale = lit(0xf8f3e8), walnut = lit(0x8a5c3c, 1.12), panel = lit(0xa9774e, 1.1), oak = 0xd0a067, red = lit(0xb41c26, 1.15), wine = 0x7d1420
const chrome = 0xb9bdbf, ink = 0x2b2422, white = lit(0xf4f3ec, 1.22)

// Lowest shelf first, read from left to right. The wine and the beer are for
// show and cannot be bought.
export const stock = {
  red: ['saperavi kindz kagor', 'kindz saperavi', 'kagor kindz saperavi', 'saperavi kagor', 'kindz saperavi kagor'],
  white: ['muskat rkats shampan', 'rkats muskat', 'shampan muskat rkats', 'muskat shampan', 'rkats shampan muskat'],
  tins: ['ogurtsy kabachok lecho', 'tushonka turist vetchina', 'goroshek kukuruza tresk', 'sgush varenka kakao', 'shproty saira kilka'],
  grocery: ['muka manka gerkules', 'grechka ris grechka', 'makfa shebek perya', 'sol soda kisel', 'doshirak kurochka rollton'],
  tea: ['rafinad tsikory yachmen', 'slon tea36 ivan', 'nescafe indian pele', 'krasnodar nuri beseda', 'jockey yarlyk maisky'],
  sweets: ['sushki pryanik sushki', 'korovka klyuchik barbaris', 'mishka belochka shapochka', 'zefir ptichka limon', 'karakum halva zefir'],
}
export const snacks = {
  left: ['kartofel palochki kartofel', 'polosatik fistashki kalmar', 'kirieshki semechki arahis'],
  right: ['palochki kartofel palochki', 'fistashki semechki fistashki', 'polosatik kalmar arahis kirieshki'],
}
// Fridges from the back of the shop to the door.
export const cold = {
  meat: ['doktor servelat', 'lyubit molochnaya', 'sosiski salo', 'rossiysky gollandsky kosichka', 'druzhba volna yantar viola'],
  milk: ['prosto domik petmol', 'steklo kefirchik snezhok', 'smetana tvorog ryazhenka', 'chudo rastishka massa', 'syrok aleksandrov krestyan'],
  drinks: ['ochakovo nikola', 'istochnik polustrovo', 'buratino sayany', 'pepsi kremsoda', 'borjomi narzan ess17'],
  beer: ['zhiguli', 'zhiguli', 'zhiguli', 'zhiguli', 'zhiguli'],
}
export const frozen = [['lasunka', 'vafli', 'kopeek', 'fruktovoe'], ['russkie', 'leningrad', 'lakomka', 'vareniki']]

function shell(kit, ground) {
  const { box, panel, print } = kit, { left, right, front, back } = room
  panel(ground, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], [0, 0, 1, 1], bright(1.7, 1.66, 1.6))
  coatedWalls(kit, { room, height }, [{ ...opening, low: 0, high: opening.top }, pane], [[0.1, 0x4a3024, 0.014], [2.5, cream], [2.58, red, 0.006], [height, pale]])
  print.glow([[left, height, front], [right, height, front], [right, height, back], [left, height, back]], 0xefe9dd)
  // Three pairs of long tubes in trays, over the till and over the way round.
  for (const x of [1.7, 4.3]) for (const d of [1.7, 4.1, 6.5]) {
    box(x, height - 0.03, d, 0.3, 0.05, 1.5, white)
    for (const s of [-1, 1]) print.glow([[x + s * 0.075 - 0.03, height - 0.062, d - 0.72], [x + s * 0.075 + 0.03, height - 0.062, d - 0.72], [x + s * 0.075 + 0.03, height - 0.062, d + 0.72], [x + s * 0.075 - 0.03, height - 0.062, d + 0.72]], bright(1.25))
  }
  for (const x of [opening.left - 0.035, opening.right + 0.035]) box(x, opening.top / 2, front + 0.01, 0.07, opening.top, 0.024, walnut)
  box((opening.left + opening.right) / 2, opening.top + 0.035, front + 0.01, opening.right - opening.left + 0.14, 0.07, 0.024, walnut)
  // The window over the seller's corner, with a sill and a radiator below.
  const x = (pane.left + pane.right) / 2, y = (pane.low + pane.high) / 2, w = pane.right - pane.left, h = pane.high - pane.low
  for (const s of [-1, 1]) box(x + s * (w / 2 + 0.03), y, front + 0.008, 0.06, h + 0.12, 0.02, white)
  box(x, pane.high + 0.03, front + 0.008, w, 0.06, 0.02, white)
  box(x, pane.low - 0.015, 0.34, w + 0.12, 0.035, 0.4, white)
  for (let k = 0; k < 12; k++) box(x - 0.44 + k * 0.08, 0.5, front + 0.09, 0.06, 0.56, 0.11, white)
  for (const v of [0.27, 0.73]) box(x, v, front + 0.09, 0.98, 0.04, 0.05, white)
  // A mat to wipe the snow off.
  const m = (opening.left + opening.right) / 2 + 0.1
  box(m, 0.012, front + 0.44, 1.1, 0.02, 0.7, 0x3d3532)
  for (let i = 0; i < 10; i++) box(m, 0.024, front + 0.15 + i * 0.065, 1.04, 0.005, 0.022, 0x2a2422)
}

// Brown shelving of several bays: a plinth, sides, a back, and a heading over
// each bay or pair of bays.
function shelving(kit, w, l, r, deep, levels, top, bays, heads) {
  const t = (l + r) / 2, long = r - l, pitch = long / bays.length
  w.box(t, 0.06, deep / 2 - 0.02, long, 0.12, deep - 0.06, ink)
  w.box(t, (0.1 + top) / 2, 0.012, long, top - 0.1, 0.024, panel)
  for (let i = 0; i <= bays.length; i++) w.box(Math.min(r - 0.014, Math.max(l + 0.014, l + i * pitch)), (0.1 + top) / 2, deep / 2, 0.028, top - 0.1, deep, walnut)
  for (const y of [...levels, top]) w.box(t, y - 0.013, deep / 2, long, 0.026, deep - 0.01, walnut)
  w.box(t, top + 0.09, deep - 0.05, long, 0.18, 0.08, walnut)
  const each = long / heads.length
  heads.forEach(([id, wide, high], i) => w.art(id, l + (i + 0.5) * each, top + 0.09, deep - 0.007, wide, high, bright(1.12)))
  bays.forEach((rows, i) => levels.forEach((y, j) => {
    const [x, , d] = w.at(l + (i + 0.5) * pitch, y, 0.026)
    kit.classics.row({ keys: rows[j].split(' '), x, y, d, nx: w.nx, nd: w.nd, length: pitch - 0.05, front: deep - 0.06, room: (levels[j + 1] ?? top) - y - 0.03 })
  }))
}

// The long till with the seller, sweets under glass at both ends and bars of
// chocolate on a stand.
function serving(kit) {
  const { box, print, classics } = kit, w = against(kit, till.left, till.front, 1, 0), all = till.back - till.front, thick = till.right - till.left
  const how = { deep: thick, coat: walnut, inset: panel }, [l, r] = [0.95, 2.15], top = 0.98
  showcase(kit, w, 0, l, ['korovka klyuchik korovka', 'askorbinka gematogen syrok'], how)
  board(kit, w, l, r, { ...how, top: oak })
  showcase(kit, w, r, all, ['halva zefir', 'alenka vdohnov'], how)
  w.box(all / 2, 0.15, thick + 0.002, all, 0.05, 0.012, red)
  // Three steps of chocolate, turned to the queue.
  for (const [k, keys] of ['alenka babaev vdohnov', 'gematogen askorbinka gematogen', 'babaev alenka vdohnov'].entries()) {
    const v = thick - 0.1 - k * 0.14, y = top + 0.02 + k * 0.09
    w.box(l / 2, (top + y) / 2, v - 0.02, l - 0.08, y - top + 0.012, 0.13, walnut)
    const [x, , d] = w.at(l / 2, y + 0.008, v - 0.075)
    classics.row({ keys: keys.split(' '), x, y: y + 0.008, d, nx: 1, nd: 0, length: l - 0.1, front: 0.115, room: 0.085, deep: 1 })
  }
  const desk = facing(kit, seller[0], seller[1], 1, 0), front = seller[0] - till.right
  shopkeeper(desk, desk.print, { position: [0, 0], skin: 0xf1c29a, hair: 0x3a2a24, apron: 0x9c1c28, shirt: 0xf3ead9 })
  register(desk, 0.36, top, front + 0.34)
  saucer(desk, 0.02, top, front + 0.13)
  // The card for regulars and a sheaf of receipts by the other case.
  const c = w.at(r + 0.32, 0, 0.3)
  box(c[0], top + 0.09, c[2], 0.016, 0.17, 0.26, walnut, 0, 0, 0.14)
  print('card', c[0] + 0.012, top + 0.091, c[2], 0.24, 0.157, 1, 0, bright(1.1))
  for (const s of [-1, 1]) print('queue', (till.left + till.right) / 2 + s * 0.013, 2.42, seller[1], 0.74, 0.239, s, 0, bright(1.1))
  box((till.left + till.right) / 2, 2.42, seller[1], 0.022, 0.25, 0.76, wine)
  for (const s of [-1, 1]) kit.cylinder((till.left + till.right) / 2, (2.545 + height) / 2, seller[1] + s * 0.3, 0.004, height - 2.545, chrome)
}

// Cupboards behind the seller. Whatever smokers buy stays behind plain doors.
function behindTill(kit) {
  const { classics } = kit, w = against(kit, room.left, room.front, 1, 0), l = 0.12, r = 3.42, deep = 0.32, low = 0.86, top = 2.1, a = 1.2, b = 2.36, levels = [0.88, 1.2, 1.5, 1.8]
  w.box((l + r) / 2, 0.05, deep / 2 - 0.02, r - l, 0.1, deep - 0.05, ink)
  w.box((l + r) / 2, (0.1 + low) / 2, deep / 2, r - l, low - 0.1, deep, walnut)
  spread(l, r, 6, u => { w.box(u, 0.47, deep + 0.004, (r - l) / 6 - 0.03, 0.66, 0.014, panel); w.box(u, 0.74, deep + 0.018, 0.12, 0.014, 0.014, chrome) })
  w.box((l + r) / 2, (low + top) / 2, 0.012, r - l, top - low, 0.024, panel)
  for (const u of [l + 0.014, a, b, r - 0.014]) w.box(u, (low + top) / 2, deep / 2, 0.028, top - low, deep, walnut)
  for (const [from, to, rows] of [[l, a, ['ptichka zefir', 'babaev alenka vdohnov', 'ptichka pryanik', 'limon ptichka']], [b, r, ['zefir pryanik', 'nescafe indian pele', 'nuri slon beseda', 'pryanik zefir']]]) levels.forEach((y, j) => {
    w.box((from + to) / 2, y - 0.012, deep / 2, to - from, 0.024, deep - 0.01, walnut)
    const [x, , d] = w.at((from + to) / 2, y, 0.024)
    classics.row({ keys: rows[j].split(' '), x, y, d, nx: 1, nd: 0, length: to - from - 0.05, front: deep - 0.05, room: (levels[j + 1] ?? top) - y - 0.03 })
  })
  spread(a, b, 3, u => { w.box(u, (low + top) / 2, deep - 0.02, (b - a) / 3 - 0.012, top - low - 0.02, 0.022, lit(0xd9c8ae, 1.15)); w.box(u + 0.13, 1.4, deep, 0.018, 0.2, 0.02, chrome) })
  w.art('closed', (a + b) / 2, 1.74, deep - 0.006, 0.42, 0.12, bright(1.1))
  w.box((l + r) / 2, top + 0.012, deep / 2, r - l, 0.026, deep + 0.02, walnut)
  w.box((l + r) / 2, top + 0.21, deep - 0.06, 2.4, 0.37, 0.05, wine)
  w.art('logo', (l + r) / 2, top + 0.21, deep - 0.032, 2.3, 0.358, bright(1.14))
}

// Wine along the left wall and groceries across the back.
function walls(kit) {
  const levels = [0.16, 0.53, 0.9, 1.26, 1.62], top = 1.98
  shelving(kit, against(kit, room.left, wines.front, 1, 0), 0.02, wines.back - wines.front, wines.right - wines.left, levels, top, [stock.red, [...stock.red].reverse(), stock.white, [...stock.white].reverse()], [['redRow', 1.13, 0.17], ['whiteRow', 1.13, 0.17]])
  const w = against(kit, rack.left, room.back, 0, -1), long = rack.right - rack.left, deep = rack.back - rack.front, order = ['tins', 'grocery', 'tea', 'sweets']
  shelving(kit, w, 0, long, deep, [0.18, 0.55, 0.92, 1.27, 1.62], top, order.map(id => stock[id]), order.map(id => ['head_' + id, 0.92, 0.152]))
  // Printed gift tins and boxes on top, out of reach.
  for (let i = 0; i < 9; i++) {
    const t = 0.32 + i * 0.42, wide = 0.3, high = i % 3 === 1 ? 0.2 : 0.13, tone = [0x1f5f7a, 0x9c1c28, 0x2f6f4a][i % 3]
    w.box(t, top + 0.2 + high / 2, 0.2, wide, high, 0.22, tone)
    w.box(t, top + 0.2 + high, 0.2, wide + 0.012, 0.02, 0.232, 0xd9b25a)
    if (i % 3 === 0) w.art('plate', t, top + 0.2 + high / 2, 0.313, wide - 0.02, 0.084, bright(1.1))
    else w.box(t, top + 0.2 + high / 2, 0.312, 0.03, high, 0.008, 0xf0d58a)
  }
  // The way to the store room, and a fire extinguisher in the corner.
  const x = (staffDoor.left + staffDoor.right) / 2 - rack.left, half = (staffDoor.right - staffDoor.left) / 2
  w.box(x, staffDoor.top / 2, 0.02, 2 * half, staffDoor.top, 0.05, panel)
  for (const s of [-1, 1]) w.box(x + s * (half + 0.03), staffDoor.top / 2, 0.025, 0.06, staffDoor.top, 0.06, walnut)
  w.box(x, staffDoor.top + 0.03, 0.025, 2 * half + 0.12, 0.06, 0.06, walnut)
  for (const y of [0.55, 1.45]) w.box(x, y, 0.049, 2 * half - 0.22, y > 1 ? 0.88 : 0.66, 0.012, walnut)
  w.box(x - half + 0.09, 1.02, 0.075, 0.11, 0.022, 0.03, chrome)
  w.art('staff', x, 1.6, 0.058, 0.34, 0.102, bright(1.1))
  const e = 5.84 - rack.left
  w.rod(e, 1.02, 0.09, 0.062, 0.4, 0xc22a24)
  w.ball(e, 1.22, 0.09, 0.062, 0.05, 0.062, 0xc22a24)
  w.box(e, 1.29, 0.09, 0.03, 0.05, 0.05, ink)
  w.rod(e - 0.075, 1.12, 0.09, 0.011, 0.28, ink, 0, 0.1)
}

// A low island, so that one can see over it, with snacks on its long sides.
function middle(kit) {
  const x = (island.left + island.right) / 2, half = (island.right - island.left) / 2, long = island.back - island.front, levels = [0.2, 0.55, 0.9]
  for (const [w, rows] of [[against(kit, x, island.back, -1, 0), snacks.left], [against(kit, x, island.front, 1, 0), snacks.right]]) {
    w.box(long / 2, 0.08, half / 2 - 0.02, long, 0.16, half - 0.05, ink)
    w.box(long / 2, 0.68, 0.01, long, 1.04, 0.02, panel)
    for (const [j, y] of levels.entries()) {
      const deep = half - 0.02 - j * 0.07
      w.box(long / 2, y - 0.013, deep / 2, long, 0.026, deep, walnut)
      const [a, , d] = w.at(long / 2, y, 0.02)
      kit.classics.row({ keys: rows[j].split(' '), x: a, y, d, nx: w.nx, nd: 0, length: long - 0.08, front: deep - 0.06, room: 0.3 })
    }
    for (const t of [0.014, long - 0.014]) for (const [lo, hi, deep] of [[0.1, 0.55, half - 0.02], [0.55, 0.9, half - 0.09], [0.9, 1.2, half - 0.16]]) w.box(t, (lo + hi) / 2, deep / 2, 0.028, hi - lo, deep, walnut)
  }
  kit.box(x, 1.21, (island.front + island.back) / 2, 0.08, 0.026, long, oak)
  for (const s of [-1, 1]) {
    const d = s < 0 ? island.front : island.back
    kit.box(x, 0.66, d + s * 0.008, 0.62, 0.86, 0.016, oak)
    kit.print(s < 0 ? 'week' : 'gift', x, 0.66, d + s * 0.018, 0.58, 0.812, 0, s, bright(1.1))
    kit.box(x, 1.34, d - s * 0.02, 0.9, 0.17, 0.02, wine)
    for (const k of [-1, 1]) kit.print('head_snacks', x, 1.34, d - s * 0.02 + k * 0.012, 0.88, 0.145, 0, k, bright(1.1))
  }
}

// Down the right wall: lockers for bags, four fridges and the chest freezer.
function rightWall(kit) {
  const l = against(kit, room.right, lockers.back, -1, 0), run = lockers.back - lockers.front, deep = lockers.right - lockers.left
  l.box(run / 2, 0.05, deep / 2 - 0.02, run, 0.1, deep - 0.05, ink)
  l.box(run / 2, 0.8, deep / 2, run, 1.4, deep, walnut)
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    const t = (i + 0.5) * run / 2, y = 1.27 - j * 0.46
    l.box(t, y, deep + 0.006, run / 2 - 0.03, 0.43, 0.016, i + j === 2 ? red : panel)
    l.art('n' + (j * 2 + i + 1), t, y + 0.09, deep + 0.016, 0.1, 0.1, bright(1.12))
    l.rod(t - 0.12, y - 0.04, deep + 0.02, 0.014, 0.02, chrome, PI / 2)
    // The key of an empty one is still in its lock.
    if ((i + j) % 2) { l.box(t - 0.12, y - 0.04, deep + 0.034, 0.008, 0.03, 0.02, 0xd9b25a); l.box(t - 0.12, y - 0.1, deep + 0.034, 0.034, 0.05, 0.006, 0xb41c26) }
  }
  l.box(run / 2, 1.72, 0.014, 0.6, 0.25, 0.02, walnut)
  l.art('keep', run / 2, 1.72, 0.027, 0.58, 0.228, bright(1.12))
  const f = against(kit, room.right, fridges.back, -1, 0), order = ['meat', 'milk', 'drinks', 'beer'], each = (fridges.back - fridges.front) / 4, far = fridges.right - fridges.left
  glassFridges(kit, f, each, far, order.map((id, i) => ({ coat: [red, lit(0x2c78b5, 1.1), lit(0x2f7f6a, 1.1), lit(0x8a5c1c, 1.1)][i], rows: cold[id] })))
  order.forEach((id, i) => f.art('head_' + id, (i + 0.5) * each, 2.07, far + 0.005, each - 0.1, 0.105, bright(1.12)))
  const c = against(kit, room.right, chest.back, -1, 0), all = chest.back - chest.front
  iceChests(kit, c, all, chest.right - chest.left, [frozen], 0x2f7fbe)
  c.box(all / 2, 1.72, 0.03, 1.5, 0.3, 0.05, 0x1b5a97)
  c.art('ice', all / 2, 1.72, 0.057, 1.46, 0.237, bright(1.15))
}

// By the door: baskets, a crate of lemonade and the notices.
function entrance(kit) {
  const { box, print, classics } = kit, half = (crates.right - crates.left) / 2, long = crates.back - crates.front, d = (crates.front + crates.back) / 2, a = crates.left + half / 2, b = a + half
  for (let k = 0; k < 7; k++) {
    const y = 0.13 + k * 0.045
    for (const s of [-1, 1]) { box(a + s * (half / 2 - 0.02), y, d, 0.02, 0.032, long - 0.03, red); box(a, y, d + s * (long / 2 - 0.025), half - 0.03, 0.032, 0.02, red) }
  }
  box(a, 0.07, d, half - 0.06, 0.12, long - 0.07, red)
  for (const s of [-1, 1]) box(a + s * 0.02, 0.445, d + s * 0.03, half - 0.06, 0.014, 0.018, ink)
  for (let k = 0; k < 2; k++) {
    const y = 0.012 + k * 0.29
    box(b, y + 0.012, d, half - 0.02, 0.02, long - 0.02, oak)
    for (const h of [0.07, 0.2]) for (const s of [-1, 1]) { box(b, y + h, d + s * (long / 2 - 0.02), half - 0.02, 0.09, 0.016, oak); box(b + s * (half / 2 - 0.018), y + h, d, 0.016, 0.09, long - 0.03, 0xb98a55) }
    print('crate', b, y + 0.2, crates.back - 0.006, half - 0.06, 0.077, 0, 1, bright(1.05))
    for (let n = 0; n < 6; n++) if (k || n > 2) classics.place(['buratino', 'sayany', 'kremsoda'][n % 3], b + (n % 2 - 0.5) * 0.12, y + 0.024, d + (floor(n / 2) - 1) * 0.125, PI + 0.3 * sin(n * 5), {})
  }
  const f = against(kit, room.right, room.front, 0, 1)
  f.art('pass', room.right - 4.78, 1.62, 0.012, 0.36, 0.47, bright(1.12))
  f.art('clock', room.right - (opening.left + opening.right) / 2, 2.38, 0.016, 0.24, 0.24, bright(1.12))
  f.art('gift', room.right - 5.3, 1.66, 0.012, 0.42, 0.588, bright(1.12))
}

export function fitOut(kit, ground) {
  shell(kit, ground)
  behindTill(kit)
  serving(kit)
  walls(kit)
  middle(kit)
  rightWall(kit)
  entrance(kit)
}
