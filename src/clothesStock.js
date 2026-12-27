import * as T from 'three'
import {
  bags, blouses, boots, boxes, caps, chairs, cubicle, desk, dresses, entry, gowns, jackets, jeans, leather,
  linen, officeChair, opening, partition, pouffe, room, seller, slippers, socks, stand, sweaters, trainers,
} from './clothesPlan.js'
import { shopkeeper } from './sunStock.js'
import { bright, cycle, side, spread } from './shopKit.js'
import { garmentTickets, shoeTickets } from './clothesPrint.js'
import { garmentRack, upperRail } from './garmentRack.js'
import { garments } from './garments.js'
import { fittingRack, layerNames, shoeNames } from './shoes.js'
import { hatColor, hatNames } from './hats.js'
import { story } from './gameMode.js'

const chrome = 0xb9bdbf, wire = 0xe9eae8, black = 0x23242a, white = 0xf6f5f0, wood = 0xe0bd88, wine = 0x5e2a25
const light = bright(1.2), shade = bright(0.5)
// Fixtures lose a quarter of their brightness on upright faces, so the pale
// yellow walls and the white trim start lighter than they should look.
const cream = bright(1.13, 1.02, 0.6), trim = bright(1.18, 1.17, 1.12)

export function walls(kit, floor, high) {
  const { box, panel, print } = kit, { left, right, front, back } = room, mid = (left + right) / 2, long = back - front
  panel(floor, [[left, 0.002, back], [right, 0.002, back], [right, 0.002, 0], [left, 0.002, 0]])
  print.glow([[left, high, front], [right, high, front], [right, high, back], [left, high, back]], 0xe9e8e2)
  for (const [x, out] of [[left, -1], [right, 1]]) box(x + out * 0.05, high / 2, (front + back) / 2, 0.1, high, long + 0.2, cream)
  box(mid, high / 2, back + 0.05, right - left, high, 0.1, cream)
  // The street wall, with the doorway through it.
  for (const [l, r] of [[left, opening.left], [opening.right, right]]) box((l + r) / 2, high / 2, front - 0.02, r - l, high, 0.04, cream)
  box(entry.x, (opening.top + high) / 2, front - 0.02, opening.right - opening.left, high - opening.top, 0.04, cream)
  for (const s of [-1, 1]) box(entry.x + s * 0.61, opening.top / 2, front + 0.008, 0.08, opening.top, 0.016, trim)
  box(entry.x, opening.top + 0.04, front + 0.008, 1.3, 0.08, 0.016, trim)
  const p = partition, wide = p.right - p.left
  box((p.left + p.right) / 2, high / 2, (p.front + p.back) / 2, wide, high, p.back - p.front, cream)
  box(p.left - 0.012, 1.05, (p.front + p.back) / 2, 0.026, 2.1, 0.16, 0x9a5b32)
  // Ceiling moulding, skirting tiles and a rubber mat inside the door.
  for (const [y, h, t, color] of [[high - 0.035, 0.07, 0.05, trim], [0.045, 0.09, 0.012, 0xc9bd9d]]) {
    for (const [x, s] of [[left, 1], [right, -1]]) box(x + s * t / 2, y, (front + back) / 2, t, h, long, color)
    for (const [a, b, d, s] of [[left, right, back, -1], [p.left, p.right, p.front, -1], [p.left, p.right, p.back, 1],
      ...(y > 1 ? [[left, right, front, 1]] : [[left, opening.left, front, 1], [opening.right, right, front, 1]])])
      box((a + b) / 2, y, d + s * t / 2, b - a, h, t, color)
  }
  box(entry.x, 0.012, front + 0.42, 0.95, 0.02, 0.6, 0x34383d)
  for (let i = 0; i < 9; i++) box(entry.x, 0.024, front + 0.17 + i * 0.062, 0.89, 0.005, 0.02, 0x23262a)
  for (const [x, d] of [[1.7, 1.9], [4.5, 1.9], [2.2, 6.3], [4.8, 6.3]]) {
    box(x, high - 0.03, d, 1.28, 0.06, 0.17, 0xdedfda)
    for (const k of [-0.04, 0.04]) print.glow([[x - 0.6, high - 0.063, d + k - 0.018], [x + 0.6, high - 0.063, d + k - 0.018], [x + 0.6, high - 0.063, d + k + 0.018], [x - 0.6, high - 0.063, d + k + 0.018]])
  }
}

export const range = {
  upper: upperRail.map(item => item.id),
  lower: ['whiteKnit', 'navyZip', 'quilt', 'navyHoodie', 'greyTee', 'vest', 'plaidHoodie', 'burgundy', 'ombre', 'navySweat'],
  blouses: ['lace', 'dotBlouse', 'greyBlouse', 'coral', 'redPrint'], tops: ['redPrint', 'greenDots', 'skirt', 'trousers', 'coral'],
  dresses: ['plaidDress', 'knitDress', 'dotDress', 'taupe', 'mint', 'plaidDress', 'dotDress'],
  under: ['gownStripe', 'nightRose', 'skirt', 'nightLilac', 'trousers', 'gownBlue', 'nightRose'],
  gowns: ['gownBlue', 'nightRose', 'gownRose'], nights: ['nightLilac', 'gownStripe', 'gownBlue'],
  linen: ['navyShorts', 'greyShorts', 'checkShorts', 'redShorts'], shirts: ['sailor', 'redShorts', 'checkShorts', 'sailor'],
  jackets: ['navyHoodie', 'quilt', 'hoodieOrange', 'puffer', 'vest', 'navyZip'], trousers: ['jeans', 'trousers', 'jeans', 'jeans', 'trousers'],
}

function folded(w, t, y, v, wide, deep, layers, colors, thick = 0.034) {
  for (let k = 0; k < layers; k++) {
    const color = cycle(colors, k + Math.round(t * 7)), shift = 0.008 * Math.sin(k * 5 + t * 11)
    w.box(t + shift, y + (k + 0.5) * thick, v + shift, wide, thick * 0.9, deep, color)
    // The rounded fold faces the customer.
    w.ball(t + shift, y + (k + 0.5) * thick, v + shift + deep / 2, wide / 2, thick * 0.48, 0.022, color)
  }
}
function packets(w, l, r, y, v, colors) {
  spread(l, r, Math.round((r - l) / 0.17), (t, i) => {
    w.box(t, y + 0.055, v, 0.15, 0.085, 0.27, cycle(colors, i), 0.1, 0.06 * Math.sin(i * 3))
    w.ball(t + 0.02, y + 0.1, v + 0.03, 0.055, 0.012, 0.09, 0xe9edf0, 0.2)
  })
}

export function* frontRoom(kit, surface) {
  const { box, produce, cylinder, print } = kit
  // Sweaters and jackets in two tiers across the partition.
  {
    const w = side(kit, sweaters.left, partition.front, 0, -1), long = sweaters.right - sweaters.left
    w.slats(0, long, 0.2, 2.4)
    spread(0.12, long - 0.08, 16, (t, i) => w.art('picture' + i % 10, t, 2.25 - (i % 3) * 0.055, 0.03, 0.13, 0.17))
    w.rail(.24, long, 2.01, .3)
    for (const { id, x, d } of upperRail) {
      const t = x - sweaters.left, v = partition.front - d
      w.hang(id, t, 1.98, v, .6, .78, { behind: 4 })
      // A wire hook back to the rail, with two sloping wooden shoulders.
      w.box(t, 2.01, (v + .29) / 2, .01, .012, v - .3, chrome)
      for (const sign of [-1, 1]) w.box(t + sign * .076, 1.915, v - .008, .169, .016, .02, wood, 0, sign * .39)
    }
    w.rail(.24, long, 1.16, .3)
    spread(.24, long, 10, (t, i) => w.hang(range.lower[i], t, 1.13, .4 - (i % 2) * .045, .6, .75, { behind: 4 }))
    for (let i = 0; i < 5; i++) {
      const l = 0.26 + i * 0.75
      w.basket(l, l + 0.72, 0.05, 0.42, 0.16)
      packets(w, l + 0.03, l + 0.69, 0.06, 0.22, [0x3c4148, 0x2f4f8d, 0x8a8f96, 0x24272d])
    }
    for (let k = 0; k < 7; k++) w.art('tights' + k % 6, 0.11, 2.05 - k * 0.27, 0.3 + 0.012 * (k % 2), 0.17, 0.25)
    w.box(0.11, 1.2, 0.27, 0.19, 2, 0.02, chrome)
  }
  yield
  // Jeans and trousers folded on white shelves by the back corner.
  {
    const w = side(kit, room.right, jeans.back, -1, 0), long = jeans.back - jeans.front
    w.slats(0, long, 0.2, 2.4)
    for (const [j, y] of [0.42, 0.78, 1.14, 1.5, 1.88].entries()) {
      w.box(long / 2, y - 0.012, 0.2, long, 0.024, 0.4, white)
      for (const t of [0.2, long - 0.2]) w.box(t, y - 0.05, 0.13, 0.02, 0.06, 0.24, 0xa9acab)
      spread(0.03, long - 0.03, 4, (t, i) => folded(w, t, y, 0.2, 0.235, 0.29, 4 + (i * 3 + j) % 4,
        j === 3 && i > 1 ? [0xc23440, 0x2f8f9c, 0xd9dcdf] : [0x222736, 0x2b3246, 0x33363d, 0x1d2029]))
      if (j < 4) print('price', room.right - 0.402, y - 0.012, jeans.back - long / 2, 0.09, 0.044, -1, 0)
    }
    w.basket(0.02, long - 0.02, 0.05, 0.4, 0.18)
    packets(w, 0.06, long - 0.06, 0.07, 0.2, [0x3b4047, 0x2a4f9b, 0x6d5a49])
  }
  leatherwork(kit)
  yield
  {
    const w = side(kit, room.right, gowns.back, -1, 0), long = gowns.back - gowns.front
    w.slats(0, long, 0.1, 2.4)
    for (const [ids, y, tall] of [[range.gowns, 2.18, 1.04], [range.nights, 1.1, 0.98]]) {
      w.rail(0, long, y + 0.03, 0.26)
      spread(0, long, 3, (t, i) => w.hang(ids[i], t, y, 0.36 - (i % 2) * 0.04, 0.46, tall, { behind: 4 }))
    }
  }
  {
    // Towels, then shorts and vests, beside the socks and tights.
    const w = side(kit, linen.right, room.front, 0, 1), long = linen.right - linen.left
    w.slats(0, long, 0.1, 2.4)
    for (const y of [1.72, 2.03]) {
      w.basket(0.01, long - 0.01, y, 0.33, 0.07)
      spread(0.03, long - 0.03, 4, (t, i) => folded(w, t, y + 0.02, 0.17, 0.215, 0.24, 4,
        [[0x3b87a8, 0x4c9cb9], [0xe4c98f, 0xe9e2cf], [0xd98ba0, 0xb35a7f], [0x8f9aa6, 0xc7d2a6]][(i + (y > 2 ? 0 : 2)) % 4], 0.055))
    }
    spread(0, long, 4, (t, i) => {
      w.hang(range.linen[i], t, 1.62, 0.27, 0.235, 0.32, { behind: 5, step: 0.03 })
      w.hang(cycle(range.linen, i + 2), t, 1.27, 0.29, 0.24, 0.34, { behind: 5, step: 0.03 })
      w.hang(range.shirts[i], t, 0.9, 0.31, i % 3 ? 0.27 : 0.34, 0.52, { behind: 5, step: 0.03 })
    })
    w.basket(0.01, long - 0.01, 0.05, 0.36, 0.17)
    packets(w, 0.05, long - 0.05, 0.07, 0.18, [0xd8dde2, 0x91a0ad, 0xc9b7a2])
  }
  yield
  {
    const w = side(kit, socks.right, room.front, 0, 1), long = socks.right - socks.left
    w.slats(0, long, 0.1, 2.4)
    spread(0, long, 7, (t, i) => {
      w.art('tights' + i % 6, t, 2.22, 0.09, 0.172, 0.25)
      w.art('tights' + (i + 3) % 6, t, 1.93, 0.12, 0.165, 0.24)
    })
    for (let j = 0; j < 5; j++) spread(0.02, long - 0.02, 11, (t, i) => {
      const y = 1.66 - j * 0.24, out = 0.11 + j * 0.028, kind = 'sock' + (i * 3 + j * 5 + (i >> 2)) % 8
      for (const k of [0, 1, 2]) w.art(kind, t + 0.004 * k, y, out - k * 0.032, 0.115, 0.215, k ? shade : light)
      w.box(t, y + 0.105, out / 2, 0.007, 0.007, out, chrome)
    })
    for (const [l, r] of [[0.01, long / 2 - 0.01], [long / 2 + 0.01, long - 0.01]]) {
      w.basket(l, r, 0.05, 0.32, 0.17)
      packets(w, l + 0.03, r - 0.03, 0.07, 0.16, [0x2b2e36, 0x39507e, 0x9a6d3f, 0x8e2c33])
    }
  }
  {
    const w = side(kit, blouses.right, room.front, 0, 1), long = blouses.right - blouses.left
    w.slats(0, long, 0.1, 2.4)
    for (const [ids, y, tall] of [[range.blouses, 2.22, 0.62], [range.tops, 1.52, 0.6], [[...range.tops].reverse(), 0.84, 0.6]]) {
      w.rail(0, long, y + 0.03, 0.34)
      spread(0, long, 5, (t, i) => w.hang(ids[i], t, y, 0.44 - (i % 2) * 0.04, 0.47, tall, { behind: 5 }))
    }
  }
  {
    const w = side(kit, room.left, dresses.front, 1, 0), long = dresses.back - dresses.front
    w.slats(0, long, 0.1, 2.4)
    for (const [ids, y, tall] of [[range.dresses, 2.24, 1.06], [range.under, 1.12, 0.98]]) {
      w.rail(0, long, y + 0.03, 0.34)
      spread(0, long, 7, (t, i) => w.hang(ids[i], t, y, 0.45 - (i % 2) * 0.05, 0.5, tall, { behind: 5 }))
    }
    // A tall mirror on the plain wall before the shoe room.
    const mid = long + 0.42
    w.box(mid, 1.15, 0.018, 0.56, 1.72, 0.03, 0x7d4a2c)
    w.art(print.plain, mid, 1.15, 0.036, 0.48, 1.64, bright(0.72, 0.8, 0.82))
    w.cloth(print.plain, [[[mid - 0.2, 1.9, 0.038], [mid - 0.02, 1.9, 0.038]], [[mid - 0.23, 0.5, 0.038], [mid - 0.17, 0.5, 0.038]]], bright(0.93, 0.97, 0.98))
  }
  yield
  trouserRail(kit)
  const tickets = garmentTickets(surface, garmentRack, garments, story())
  for (const { id, x, y, d } of garmentRack) {
    const w = side(kit, x, d, 0, -1)
    // Two clip hangers face the door on the freestanding rack.
    if (garments[id].slot === 'bottom') {
      w.hang(id, 0, 1.5, -.06, .55, 1.12, { behind: 1 })
      w.box(0, 1.51, -.16, .016, .016, .21, chrome)
      w.box(0, 1.465, -.045, .275, .012, .012, chrome)
      for (const s of [-1, 1]) w.box(s * .093, 1.445, -.026, .035, .05, .018, black)
    }
    // A short brass pin and cord on a two-ply label.
    w.rod(0, y + .092, -.003, .002, .09, wood)
    w.box(0, y + .135, -.013, .023, .009, .034, 0xb39752)
    w.box(0, y, -.004, .226, .11, .006, wine)
    w.art(tickets[id], 0, y, 0, .222, .106)
  }
  woodwork(kit)
  shopkeeper(kit, print, { position: seller, hair: 0x8a5a37, apron: 0x3f6f86, shirt: 0xf1e7d8, skin: 0xf7c5a2 })
  // A knitted fox in a blue pinafore watches the passage.
  const [x, y, d] = [partition.left - 0.06, 1.62, partition.front - 0.07]
  for (const [u, v, r, color] of [[0, 0, 0.075, 0xd98a3f], [0, 0.115, 0.058, 0xe0964a], [0, 0.1, 0.03, 0xfaf0dc]]) produce(x + u, y + v, d - (color === 0xfaf0dc ? 0.045 : 0), r, r, r, color)
  for (const s of [-1, 1]) {
    produce(x + s * 0.038, y + 0.175, d, 0.016, 0.032, 0.012, 0xb9682c)
    produce(x + s * 0.02, y + 0.13, d - 0.053, 0.006, 0.007, 0.005, black)
    cylinder(x + s * 0.03, y - 0.13, d, 0.018, 0.13, 0xd98a3f)
  }
  produce(x, y - 0.045, d, 0.092, 0.052, 0.092, 0x3b6ea5)
  box(x, y + 0.235, d, 0.006, 0.1, 0.006, black)
  if (story()) {
    // The striped scarf on the fox in the door print.
    const wool = 0xbe322e
    produce(x, y + .061, d, .077, .021, .067, wool)
    box(x + .035, y + .006, d - .078, .036, .126, .017, wool)
    for (const h of [-.043, -.026]) box(x + .035, y + h, d - .087, .036, .008, .002, white)
    for (const u of [.023, .035, .047]) cylinder(x + u, y - .063, d - .078, .004, .015, wool)
  }
}

// Rucksacks, purses, belts and scarves on hoops.
function leatherwork(kit) {
  const { print } = kit, w = side(kit, room.right, leather.back, -1, 0), long = leather.back - leather.front
  w.slats(0, long, 0.1, 2.4)
  spread(0.02, long - 0.02, 3, (t, i) => {
    const color = [0x25262b, 0x1f2126, 0x2c2a2c][i]
    w.ball(t, 2.06, 0.18, 0.17, 0.24, 0.11, color)
    w.box(t, 2.02, 0.18, 0.29, 0.34, 0.17, color)
    w.ball(t, 1.95, 0.275, 0.125, 0.11, 0.045, 0x33353b)
    w.box(t, 2.03, 0.305, 0.2, 0.008, 0.012, i === 1 ? 0xe07b2c : 0x71757c)
    for (const s of [-1, 1]) w.box(t + s * 0.1, 2.05, 0.282, 0.022, 0.3, 0.012, 0x15161a)
    w.rod(t, 2.31, 0.12, 0.012, 0.06, 0x15161a)
  })
  for (const [j, y] of [1.56, 1.36].entries()) {
    w.basket(0.01, long - 0.01, y, 0.3, 0.05)
    spread(0.03, long - 0.03, 7, (t, i) => {
      const color = cycle([0x5b2a22, 0x24262c, 0x8c2630, 0x3b6d86, 0xd7a79a, 0x744526, 0x1c2440, 0x7b1f2b], i * 3 + j)
      w.box(t, y + 0.075, 0.2, 0.135, 0.095, 0.026, color, -0.5)
      w.box(t, y + 0.085, 0.217, 0.03, 0.03, 0.01, 0xcaa65a, -0.5)
      w.box(t, y + 0.055, 0.08, 0.13, 0.09, 0.024, cycle([0x2a2b31, 0x6b3324, 0x9c3a42], i + j), -0.5)
    })
  }
  // Hoops with a scarf drawn through each, then a row of belts.
  spread(0.02, long * 0.5, 4, (t, i) => {
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI / 5
      w.rod(t + 0.055 * Math.sin(a), 1.25 + 0.055 * Math.cos(a), 0.24, 0.005, 0.038, white, 0, a + Math.PI / 2)
    }
    const color = [bright(0.82, 0.62, 0.74), bright(1.15, 1.13, 1.1), bright(0.78, 0.32, 0.36), bright(0.42, 0.55, 0.78)][i]
    const id = i % 2 ? print.crop('greyBlouse') : print.plain
    const uv = i % 2 ? [id.uv[0] + 0.035, id.uv[1] + 0.05, 0.05, 0.08] : id.uv
    w.cloth({ map: id.map, uv }, [0, 0.12, 0.5, 1].map(f => Array.from({ length: 11 }, (_, s) =>
      [t + (s / 10 - 0.5) * (0.07 + 0.09 * f), 1.21 - f * (0.86 + 0.05 * i), 0.24 + 0.03 * Math.sin(s * 2.1 + i) * (0.4 + f)])), color)
  })
  w.rail(long * 0.52, long - 0.02, 1.27, 0.26)
  spread(long * 0.54, long - 0.03, 9, (t, i) => {
    const color = cycle([0x2a211d, 0x1c1d22, 0x5a331f, 0x23304f, 0x17181b, 0x4a5236], i)
    w.box(t, 0.76, 0.25, 0.034, 0.98, 0.006, color)
    w.box(t, 1.23, 0.256, 0.046, 0.055, 0.012, i % 3 ? 0xb8bbbd : 0xc7a452)
    w.box(t + 0.012, 0.74, 0.22, 0.034, 0.96, 0.006, black)
  })
}

// A free-standing rail: jeans along it and warm tops at the end.
function trouserRail(kit) {
  const { box } = kit, { left, right, front, back } = stand, d = (front + back) / 2, mid = (left + right) / 2
  box(mid, 0.05, d, right - left - 0.1, 0.04, 0.05, black)
  for (const x of [left + 0.09, right - 0.09]) {
    box(x, 0.05, d, 0.05, 0.05, back - front, black)
    box(x, 0.78, d, 0.032, 1.46, 0.032, chrome)
  }
  for (const k of [-0.1, 0.1]) box(mid, 1.5, d + k, right - left, 0.022, 0.022, chrome)
  for (const x of [left + 0.09, right - 0.09]) box(x, 1.5, d, 0.03, 0.03, 0.24, chrome)
  for (const [x, s, ids] of [[left + 0.03, -1, ['jeans', 'trousers', 'jeans']], [right - 0.02, 1, ['navyHoodie', 'purpleHoodie', 'plaidHoodie']]]) {
    const w = side(kit, x, d, s, 0)
    for (const [k, id] of ids.entries()) {
      const pants = s < 0
      w.hang(id, (k % 2 ? 0.05 : -0.03) * (k + 1) * 0.5, 1.5, -k * 0.12, pants ? 0.42 : 0.58, pants ? 1.05 : 0.8, { behind: 3 })
    }
  }
  const w = side(kit, left + 0.4, d, -1, 0)
  for (let k = 0; k < 9; k++) w.art(cycle(range.trousers, k), 0.02 * (k % 3 - 1), 0.96, -k * 0.04, 0.42, 1.05, k % 2 ? bright(0.8) : shade)
}

// Pine chairs and stools made by a local joiner, for sale and for sitting on.
function woodwork({ box, print }) {
  const { left, front } = chairs
  const stool = (x, d, high) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(x + a * 0.135, high / 2, d + b * 0.135, 0.036, high, 0.036, wood)
    for (const a of [-1, 1]) {
      box(x + a * 0.135, high * 0.4, d, 0.02, 0.03, 0.25, 0xd0a870)
      box(x, high * 0.55, d + a * 0.135, 0.25, 0.03, 0.02, 0xd0a870)
    }
    box(x, high + 0.012, d, 0.35, 0.024, 0.35, 0xebcfa0)
  }
  stool(left + 0.2, front + 0.34, 0.44)
  const x = left + 0.72, d = front + 0.32
  stool(x, d, 0.45)
  for (const s of [-1, 1]) box(x + s * 0.17, 0.68, d + 0.19, 0.034, 0.96, 0.03, wood, 0, 0.12)
  for (let i = 0; i < 6; i++) box(x, 0.6 + i * 0.1, d + 0.16 + i * 0.0125, 0.36, 0.07, 0.018, i % 2 ? 0xe6c795 : 0xd9b37c, 0, 0.12)
  print('note', x, 1.05, d + 0.17, 0.19, 0.125)
}

const leatherTones = [0x1c1d22, 0x24262c, 0x3a2a24, 0x1f2230, 0x54331f, 0x2b2b2e]
// The upper of a shoe as arches along its length: how far along, half the
// width and the height, all as fractions of the length.
const last = [[-0.5, 0.05, 0.2], [-0.47, 0.13, 0.3], [-0.34, 0.165, 0.35], [-0.16, 0.155, 0.35], [-0.02, 0.16, 0.33], [0.13, 0.185, 0.24], [0.28, 0.19, 0.18], [0.41, 0.15, 0.145], [0.5, 0.03, 0.07]]
// It lies along the shelf with its toe to the left, or points into the room.
function shoe(w, t, y, v, color, sole, { out = false, boot = 0, open = false, k: scale = 1 } = {}) {
  const l = 0.27 * scale, wide = 0.047 * scale
  const at = (a, b, h) => out ? [t + b, y + h, v + a] : [t - a, y + h, v + b]
  if (out) w.box(t, y + 0.013, v, wide * 1.95, 0.026, l, sole)
  else w.box(t, y + 0.013, v, l, 0.026, wide * 1.95, sole)
  // Mules and clogs cover only the front of the foot, in one low arch.
  const from = open ? 4 : 0, trainer = sole === 0xf1f1ec
  w.cloth(w.plain, last.slice(from).map(([a, b, h], i) => [a, b, open && !i ? 0.22 : h]).map(([a, b, h]) => Array.from({ length: 7 }, (_, j) => {
    const turn = Math.PI * j / 6
    return at(a * l, -b * l * Math.cos(turn), 0.024 + (h * l - 0.02) * Math.sin(turn) ** 0.7)
  })), new T.Color(color).multiplyScalar(1.12), (i, j) => {
    const top = j > 1 && j < 5, k = i + from
    if (top && (open ? i === 0 : k === 2 || k === 3)) return 0.16
    return trainer && top && (k === 5 || k === 4) ? 1.7 : 1
  })
  if (boot) {
    const [a, , b] = at(-l * 0.24, 0, 0)
    w.rod(a, y + 0.05 + boot / 2, b, wide * 0.98, boot, color)
    w.rod(a, y + 0.05 + boot, b, wide * 1.03, 0.016, sole)
    w.rod(a, y + 0.0585 + boot, b, wide * 0.9, 0.002, 0x17171a)
  }
}
export const pair = (w, t, y, v, color, sole, more = {}) => {
  const { out, k = 1 } = more
  for (const s of [-1, 1]) shoe(w, t + s * k * (out ? 0.05 : 0.014), y, v + s * k * (out ? 0 : 0.055), color, sole, more)
}

function ticket(w, t, card, edge = .389) {
  w.box(t, card.y - .053, edge, .244, .109, .013, wine)
  w.art(card, t, card.y - .053, edge + .009, .24, .105)
  w.box(t, card.y - .005, edge, .045, .021, .022, chrome)
}

// Finger stands and rolled cuffs on the boot shelves.
function workwear(w, t, y, gloves) {
  for (const s of [-1, 1]) {
    const a = t + s * .063
    if (gloves) {
      const leather = 0xdb8840, trim = 0x85482f
      w.rod(a, y + .035, .26, .046, .07, leather)
      w.rod(a, y + .025, .26, .047, .018, trim)
      w.ball(a, y + .107, .26, .048, .062, .029, leather)
      w.ball(a + s * .043, y + .123, .27, .014, .042, .016, leather, 0, s * .49)
      for (const [i, length] of [.067, .082, .09, .08].entries())
        w.ball(a + s * (i - 1.5) * .021, y + .138 + length / 2, .26, .011, length / 2 + .01, .012, leather)
      w.box(a, y + .081, .285, .069, .015, .01, 0xe6bc72)
      w.ball(a + s * .022, y + .081, .291, .005, .005, .003, trim)
    } else {
      w.rod(a, y + .125, .25, .054, .247, 0x738665)
      w.rod(a, y + .249, .25, .048, .002, 0x283830)
      w.box(a - .009, y + .125, .304, .018, .206, .006, 0x3b5147)
      for (const h of [.029, .223]) {
        w.rod(a, y + h, .25, .056, .026, 0xd1b071)
        w.box(a + .016, y + h, .306, .027, .024, .008, chrome)
        w.box(a + .016, y + h, .311, .016, .014, .004, 0x685631)
      }
    }
  }
}

// Reinforced elbows and a pair of buttoned pockets on the aisle side.
function canvasJacket(w, t, y, card) {
  w.hang('whiteKnit', t, y, .43, .58, .84, { color: 0xb5975a, behind: 4 })
  const brown = 0x924e30
  for (const s of [-1, 1]) {
    w.box(t + s * .205, y - .445, .465, .063, .106, .016, brown, 0, s * .12)
    w.box(t + s * .076, y - .394, .479, .103, .134, .016, 0xa6864a)
    w.box(t + s * .076, y - .347, .49, .11, .044, .01, 0xc7a568)
    w.ball(t + s * .076, y - .352, .497, .008, .008, .003, brown)
    w.box(t + s * .043, y - .119, .467, .048, .104, .01, 0x87603a, 0, s * .65)
  }
  w.box(t, y - .44, .479, .022, .619, .009, 0x836640)
  for (let i = 0; i < 6; i++) w.ball(t, y - .178 - .073 * i, .486, .007, .007, .004, 0xdcc286)
  ticket(w, t, card, .492)
}

// Replace the pair directly over the card. Nothing sticks out into the aisle.
function fittingPair(w, t, y, card) {
  if (!card || Math.abs(card.y - y) > .04) return false
  const [x, , d] = w.at(t, y, .4)
  if (Math.hypot(x - card.x, d - card.d) > .06) return false
  ticket(w, t, card)
  if (card.layer) {
    workwear(w, t, y, card.id === 'hands')
    return true
  }
  if (card.id === 'studs') {
    pair(w, t, y + .011, .2, 0x35536b, 0xf1f1ec)
    for (const s of [-1, 1]) {
      const a = t + s * .014, d = .2 + s * .055
      w.box(a, y + .021, d, .269, .023, .096, wine)
      for (let i = -2; i <= 2; i++) {
        w.rod(a + i * .055, y + .006, d, .009, .013, chrome)
        w.ball(a + i * .055, y + .022, d + .048, .009, .009, .004, chrome)
      }
      for (const q of [-1, 1]) {
        w.box(a + q * .079, y + .042, d, .022, .049, .104, wine)
        w.box(a + q * .079, y + .064, d, .022, .01, .093, wine)
      }
      for (let i = 0; i < 3; i++) w.box(a - .024 * i, y + .096 - i * .009, d, .007, .008, .063, white)
    }
  } else if (card.id === 'rubber') {
    pair(w, t, y, .2, 0xcf8424, 0x3a3025, { boot: .27, out: true })
    for (const s of [-1, 1]) {
      w.rod(t + s * .05, y + .285, .135, .048, .022, wine)
      w.rod(t + s * .05, y + .12, .135, .0475, .012, 0x98501f)
      w.box(t + s * .05, y + .315, .183, .029, .055, .007, 0xffbc4c)
    }
  } else {
    for (const s of [-1, 1]) {
      const a = t + s * .051
      w.box(a, y + .013, .2, .098, .026, .268, 0xb59062)
      w.ball(a, y + .053, .257, .05, .039, .086, wine)
      w.ball(a, y + .077, .205, .05, .03, .024, 0xf3dfba)
      for (let j = 0; j < 4; j++) w.ball(a, y + .068, .33, .003, .018, .005, 0xf3dfba, 0, j * Math.PI / 4)
    }
  }
  return true
}

function* shoeWall(w, long, rack, ...cards) {
  w.slats(0, long, 0.1, 2.4)
  for (const [j, [y, kind]] of rack.entries()) {
    yield
    w.box(long / 2, y - 0.008, 0.19, long, 0.012, 0.36, wire)
    w.basket(0, long, y - 0.02, 0.38, 0.05)
    const n = Math.floor(long / (kind === 'boots' ? 0.23 : 0.29))
    spread(0.02, long - 0.02, n, (t, i) => {
      if (cards.some(card => fittingPair(w, t, y, card))) return
      if ((i * 5 + j * 3) % 13 === 7) return
      const k = i * 3 + j
      if (kind === 'boots') pair(w, t, y, 0.2, cycle([0x1b1c20, 0x24262c, 0x25427c, 0x6d1f33, 0x1f2126, 0xc99b3e], k), 0x17181b, { boot: 0.24 })
      else if (kind === 'rubber') pair(w, t, y, 0.2, cycle([0x33402f, 0x1f211f, 0x3c4a36, 0x23262c], k), 0x4e4636, { boot: 0.27 })
      else if (kind === 'summer') pair(w, t, y, 0.2, cycle([0xf0ede2, 0xf2c53b, 0xc7702c, 0xf5f5f1, 0xc23a34, 0x4aa0c0], k), 0xd8c8a4, { open: i % 3 === 0 })
      else if (kind === 'office') pair(w, t, y, 0.2, cycle(leatherTones, k), 0x15161a)
      else if (kind === 'sport') pair(w, t, y, 0.2, cycle([0x24262c, 0xf0efe9, 0x7b2334, 0x5c636e, 0x2a3f77, 0xd99aae, 0x31343b], k), i % 4 ? 0xf1f1ec : 0x2a2b30)
      else for (const s of [0, 1]) pair(w, t, y + s * 0.075, 0.2, cycle([0xf4f4f0, 0x9ad05c, 0x8fd9cf, 0x6b3fa0, 0xe0559b, 0x2d8fc4], k + s), 0xf1f1ec, { open: true })
    })
  }
}

export function* backRoom(kit, surface) {
  const { box, cylinder, produce, print } = kit
  const cards = story() ? shoeTickets(surface, fittingRack, { ...shoeNames, ...layerNames, ...hatNames }) : {}
  headwear(kit, cards)
  yield
  handbags(kit)
  {
    const w = side(kit, room.left, trainers.front, 1, 0), long = trainers.back - trainers.front
    yield* shoeWall(w, long, [[0.34, 'garden'], [0.68, 'sport'], [0.98, 'sport'], [1.27, 'office'], [1.55, 'summer'], [1.86, 'boots']], cards.studs)
    yield
    w.basket(0, long, 0.04, 0.4, 0.2)
    spread(0.05, long - 0.1, 5, (t, i) => pair(w, t, 0.07, 0.22, cycle([0x7a3f9d, 0x2f74b8, 0xd44f93], i), 0xe8e4ee, { open: true }))
  }
  {
    const w = side(kit, boots.left, room.back, 0, -1), long = boots.right - boots.left
    yield* shoeWall(w, long, [[0.34, 'office'], [0.66, 'sport'], [0.96, 'office'], [1.25, 'sport'], [1.54, 'summer'], [1.84, 'rubber']], cards.rubber, cards.hands, cards.legs)
    yield
    w.basket(0, long / 2, 0.04, 0.4, 0.2)
    w.basket(long / 2, long, 0.04, 0.4, 0.2)
    spread(0.05, long - 0.05, 8, (t, i) => pair(w, t, 0.07, 0.22, cycle(leatherTones, i), 0x3a3b40, { open: true }))
  }
  yield
  {
    // House slippers stacked toe out, under the shop's own ginger cat.
    const w = side(kit, slippers.left, room.back, 0, -1), long = slippers.right - slippers.left
    w.slats(0, long, 0.1, 2.44)
    w.art('cat', 0.72, 2.26, 0.03, 0.42, 0.33)
    w.box(0.72, 2.26, 0.018, 0.44, 0.35, 0.02, 0x7a171c)
    w.art('picture4', 1.28, 2.22, 0.03, 0.17, 0.22)
    const felt = [0x6b7079, 0x7a2632, 0x2f5ba6, 0xe3a9ae, 0x8b6b4f, 0xc23a4d, 0xd98d3c, 0x4b4e57, 0xe9d8c6, 0x51407c, 0x2c2e35]
    for (const [j, y] of [0.36, 0.72, 1.06, 1.4, 1.74].entries()) {
      w.box(long / 2, y - 0.01, 0.19, long, 0.02, 0.38, white)
      const layers = [3, 4, 4, 4, 1][j], plush = j === 4
      spread(0.02, long - 0.02, 8, (t, i) => {
        if (fittingPair(w, t, y, cards.felt)) return
        for (let k = 0; k < layers - (i * 3 + j) % 2 * (layers > 1 ? 1 : 0); k++) {
          const color = cycle(felt, i * 2 + j * 3 + (k % 2) * 5)
          for (const s of [-1, 1]) {
            w.box(t + s * 0.045, y + 0.008 + k * 0.066, 0.2, 0.078, 0.014, 0.25, k % 2 ? 0xe9e2d2 : 0x35363c)
            w.ball(t + s * 0.045, y + 0.038 + k * 0.066, 0.26, 0.04, plush ? 0.045 : 0.029, 0.075, color)
          }
        }
        if (plush) for (const s of [-1, 1]) w.ball(t + s * 0.045, y + 0.075, 0.21, 0.042, 0.026, 0.045, cycle([0xf3e7e1, 0x35363c, 0xe9cfd3], i))
      })
    }
    for (const [l, r] of [[0, long / 2 - 0.01], [long / 2 + 0.01, long]]) {
      w.basket(l, r, 0.04, 0.4, 0.2)
      spread(l + 0.03, r - 0.03, 4, (t, i) => pair(w, t, 0.1, 0.22, cycle(felt, i * 4 + 1), 0x3d3e44, { out: true }))
    }
  }
  {
    const w = side(kit, room.right, jackets.back, -1, 0), long = jackets.back - jackets.front
    w.slats(0, long, 0.1, 2.4)
    for (const [y, tall, shift] of [[2.18, 0.84, 0], [1.24, 0.84, 3]]) {
      w.rail(0, long, y + 0.03, 0.34)
      spread(0, long, 6, (t, i) => {
        if (cards.coat && !shift && Math.abs(jackets.back - t - cards.coat.d) < .06) canvasJacket(w, t, y, cards.coat)
        else w.hang(cycle(range.jackets, i + shift), t, y, 0.43 - (i % 2) * 0.05, 0.58, tall, { behind: 5 })
      })
    }
    for (let i = 0; i < 3; i++) {
      const l = i * long / 3 + 0.01
      w.basket(l, l + long / 3 - 0.02, 0.05, 0.42, 0.17)
      packets(w, l + 0.03, l + long / 3 - 0.05, 0.07, 0.2, [0x23262c, 0x35507c, 0x4a4d53])
    }
  }
  till(kit)
  // Buttoned bench for trying shoes on.
  const { left, right, front, back } = pouffe, wide = right - left, deep = back - front
  box((left + right) / 2, 0.2, (front + back) / 2, wide - 0.05, 0.36, deep - 0.05, 0x2f1a15)
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++)
    produce(left + (i + 0.5) * wide / 6, 0.4, front + (j + 0.5) * deep / 3, wide / 11, 0.062, deep / 5.4, (i + j) % 2 ? 0x4a2a22 : 0x43251e)
  for (let i = 1; i < 6; i++) for (const j of [1, 2]) produce(left + i * wide / 6, 0.437, front + j * deep / 3, 0.013, 0.008, 0.013, 0x20100c)
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) produce(left + (i + 0.5) * wide / 6, 0.23, (front + back) / 2 + s * (deep / 2 - 0.035), wide / 11.5, 0.15, 0.04, 0x3f231c)
  // Paintings high on the plain walls.
  const west = side(kit, room.left, partition.back, 1, 0)
  west.art('sunflowers', 0.38, 2.02, 0.03, 0.5, 0.26)
  west.box(0.38, 2.02, 0.016, 0.52, 0.28, 0.022, 0x7a171c)
  cylinder(3.02, 1.2, partition.back + 0.03, 0.016, 2.4, white)
  box(2.86, 0.98, partition.back + 0.012, 0.09, 0.09, 0.024, white)
}

function headwear(kit, cards) {
  const { print } = kit, w = side(kit, caps.right, partition.back, 0, 1), long = caps.right - caps.left
  w.slats(0, long, 0.1, 2.42)
  const tones = [0x212a45, 0x3b3f47, 0x22252b, 0x3f5575, 0x77797c, 0x5e6a4d, 0xefe9da, 0xc9a45c, 0xa8323a, 0x2f5f8f, 0xd6cdb9, 0x40352d]
  const hook = (t, y) => w.box(t, y, 0.045, 0.008, 0.008, 0.09, chrome)
  // Peaked caps look out into the room with the peak tipped down.
  for (const [j, y] of [2.04, 1.76, 1.48].entries()) spread(0.04, long - 0.04, 6, (t, i) => {
    const color = cycle(tones, i + j * 5)
    hook(t, y + 0.09)
    w.ball(t, y, 0.105, 0.088, 0.082, 0.092, color)
    w.ball(t, y - 0.06, 0.185, 0.078, 0.011, 0.07, (i + j) % 4 ? color : 0xe9e6dc, -0.5)
    w.ball(t, y + 0.082, 0.1, 0.011, 0.007, 0.011, 0xe5e2d8)
    if ((i + j) % 2) w.box(t, y + 0.012, 0.193, 0.045, 0.03, 0.012, cycle([0xe6e2d5, 0xc23a34, 0xd4a83f], i), -0.25)
  })
  // Sun hats above, knitted hats below.
  const labelled = (card, t) => card && Math.abs(caps.right - t - card.x) < .01
  spread(0.04, long - 0.04, 5, (t, i) => {
    const brim = labelled(cards.brim, t)
    const color = brim ? hatColor('brim') : [0xf0ece0, 0xe5ddc7, 0xf4f1e8, 0x2a2d35, 0x55614a][i]
    w.ball(t, 2.29, 0.12, 0.13, 0.017, 0.115, color, -0.35)
    w.ball(t, 2.32, 0.105, 0.08, 0.065, 0.08, color)
    w.box(t, 2.302, 0.165, 0.12, 0.018, 0.05, brim ? white : [0x7b8596, 0xb4544a, 0x3a5a8a, 0x8f9298, 0x2c3325][i], -0.35)
  })
  spread(0.04, long - 0.04, 6, (t, i) => {
    const knit = labelled(cards.pompom, t)
    const color = knit ? hatColor('pompom') : [0x4d5a40, 0x2288c8, 0xf0dd63, 0xf4f3ee, 0x26282e, 0x8a2f49][i]
    hook(t, 1.3)
    w.ball(t, 1.22, 0.1, 0.078, 0.1, 0.075, color)
    w.ball(t, 1.155, 0.1, 0.084, 0.032, 0.08, knit ? white : color)
    if (i % 2) w.ball(t, 1.325, 0.1, 0.028, 0.028, 0.028, 0xf7f3ea)
  })
  for (const card of [cards.brim, cards.pompom]) if (card) {
    const t = caps.right - card.x, edge = card.d - partition.back - .009
    w.box(t, card.y - .008, edge / 2, .012, .009, edge, chrome)
    ticket(w, t, card, edge)
  }
  spread(0.02, long - 0.02, 4, (t, i) => {
    for (let k = 3; k >= 0; k--) w.art('shawl' + (i + k) % 4, t + 0.012 * k, 0.86 - 0.01 * k, 0.2 - k * 0.028, 0.32, 0.32, k ? bright(0.75) : light)
    w.box(t, 1.03, 0.1, 0.01, 0.01, 0.2, chrome)
    w.box(t, 1.03, 0.2, 0.3, 0.012, 0.012, chrome)
  })
  w.basket(0.01, long - 0.01, 0.05, 0.24, 0.17)
  packets(w, 0.05, long - 0.05, 0.07, 0.12, [0xc79a5b, 0x9b3340, 0x4c6f58])
  // The fitting cubicle in the corner, behind a gold curtain.
  const { left, right, front, back } = cubicle, { box, cylinder } = kit
  const folds = (a, b, n) => [2.12, 1.2, 0.08].map((y, j) => Array.from({ length: n + 1 }, (_, i) => {
    const s = i / n, wave = 0.035 * Math.sin(i * 1.15) * (0.7 + 0.3 * j)
    return [a[0] + (b[0] - a[0]) * s + (a[0] === b[0] ? wave : 0), y, a[1] + (b[1] - a[1]) * s + (a[0] === b[0] ? 0 : wave)]
  }))
  const gold = bright(1.02, 0.78, 0.3), { map, uv } = print.plain
  kit.sheet(map, folds([left + 0.05, back - 0.05], [right, back - 0.05], 44), { uv, color: gold })
  kit.sheet(map, folds([left + 0.05, front], [left + 0.05, back - 0.05], 40), { uv, color: gold })
  box((left + right) / 2, 2.15, back - 0.05, right - left, 0.026, 0.026, 0x9c7a35)
  box(left + 0.05, 2.15, (front + back) / 2, 0.026, 0.026, back - front, 0x9c7a35)
  cylinder(left + 0.05, 2.15, back - 0.05, 0.024, 0.07, 0x9c7a35)
  print('fitting', (left + right) / 2, 2.3, back - 0.04, 0.66, 0.176, 0, 1)
  // Shoe boxes stacked beside the passage.
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) {
    const x = boxes.left + 0.18 + i * 0.3, y = 0.065 + k * 0.128, d = (boxes.front + boxes.back) / 2
    box(x, y, d, 0.28, 0.095, 0.32, cycle([0xd9712a, 0x5c3f82, 0xc7a579, 0xd9712a, 0x3c5c7a], i * 2 + k))
    box(x, y + 0.05, d, 0.29, 0.028, 0.33, cycle([0xe8853b, 0x6c4d95, 0xd8b98f, 0xe07a30, 0x4b6f90], i * 2 + k))
    print('price', x + 0.06, y - 0.005, d + 0.162, 0.07, 0.034, 0, 1)
  }
}

function handbags(kit) {
  const { print } = kit, w = side(kit, room.left, bags.front, 1, 0), long = bags.back - bags.front
  w.slats(0, long, 0.1, 2.42)
  w.basket(0, long, 2, 0.32, 0.06)
  spread(0.02, long - 0.02, 5, (t, i) => {
    w.box(t, 2.19, 0.16, 0.24, 0.33, 0.08, 0xcdbb9c, -0.08)
    w.art('beds', t, 2.19, 0.215, 0.235, 0.325, [light, bright(1.05, 1.08, 1.2), bright(1.2, 1.05, 1.1)][i % 3])
  })
  w.basket(0, long, 1.66, 0.34, 0.06)
  for (const [i, t] of [0.17, 0.47].entries()) folded(w, t, 1.69, 0.17, 0.27, 0.27, 3, i ? [0xe5dcc8, 0xb9a58a] : [0xa9b0b8, 0xe0d2bb], 0.07)
  for (const [i, t] of [0.76, 1, 1.24].entries()) purse(w, t, 1.76, 0.18, 0.2, 0.17, [0x24252a, 0x2a2024, 0x9b8a8f][i], 0)
  const tones = [0xd9dcdf, 0x24252a, 0x8fa0b4, 0x1c1d22, 0xc4632c, 0x2a2b31, 0x4a2f28, 0xd8cdd2, 0x202126, 0x5f1f2c]
  for (const [j, [y, drop]] of [[1.12, 0.36], [0.62, 0.28]].entries()) spread(0.02, long - 0.02, 5, (t, i) => {
    w.box(t, y + drop + 0.07, 0.09, 0.01, 0.01, 0.18, chrome)
    purse(w, t - 0.02, y + 0.02, 0.1, 0.27, 0.23, cycle(tones, i * 3 + j * 4 + 3), drop)
    purse(w, t + 0.02, y, 0.22, 0.25 - (i % 2) * 0.05, 0.19 + (i % 3) * 0.02, cycle(tones, i * 3 + j * 5), drop)
  })
  w.basket(0, long, 0.05, 0.38, 0.17)
  spread(0.05, long - 0.05, 4, (t, i) => purse(w, t, 0.16, 0.2, 0.28, 0.19, [0x5f1f2c, 0x24252a, 0x3a2b26, 0x24252a][i], 0))
  // Coral beads on the wall, as in many village shops.
  for (const [k, t] of [[0, -0.13], [1, -0.2]]) print('beads', ...(([x, y, d]) => [x, y, d])(w.at(t, 1.72 - k * 0.12, 0.02)), 0.05, 0.5 - k * 0.1, 1, 0)
}
function purse(w, t, y, v, wide, tall, color, drop) {
  w.box(t, y, v, wide * 0.9, tall * 0.9, 0.07, color)
  w.ball(t, y - tall * 0.14, v, wide * 0.52, tall * 0.42, 0.055, color)
  w.box(t, y + tall * 0.2, v + 0.04, wide * 0.92, tall * 0.42, 0.012, color, 0.06)
  w.box(t, y + tall * 0.03, v + 0.052, 0.035, 0.02, 0.01, 0xcfb06a)
  if (!drop) return w.box(t, y + tall * 0.58, v, wide * 0.5, 0.014, 0.018, color)
  const rise = drop - tall / 2, a = Math.atan2(wide * 0.36, rise), l = Math.hypot(wide * 0.36, rise)
  for (const s of [-1, 1]) w.rod(t + s * wide * 0.18, y + tall / 2 + rise / 2, v, 0.007, l, color, 0, -s * a)
}

// The seller's desk and her chair, drawn up in front of the handbags.
function till({ box, cylinder, produce, print }) {
  const { left, right, front, back } = desk, x = (left + right) / 2, d = (front + back) / 2, wide = right - left, long = back - front
  box(x, 0.745, d, wide, 0.03, long, 0x6b2f27)
  box(right - 0.02, 0.4, d, 0.022, 0.68, long - 0.06, wine)
  for (const z of [front + 0.025, back - 0.025]) box(x, 0.37, z, wide - 0.04, 0.72, 0.03, wine)
  for (let i = 0; i < 3; i++) {
    box(x - 0.02, 0.6 - i * 0.2, back - 0.22, wide - 0.06, 0.18, 0.36, 0x74362c)
    box(left + 0.006, 0.6 - i * 0.2, back - 0.22, 0.012, 0.02, 0.12, 0xc9a45c)
  }
  print.glow([[left + 0.1, 0.764, front + 0.62], [left + 0.1, 0.764, front + 0.35], [left + 0.3, 0.764, front + 0.35], [left + 0.3, 0.764, front + 0.62]], 0xd4d9dd)
  box(left + 0.22, 0.768, front + 0.72, 0.2, 0.012, 0.28, 0x2f5a80, 0.12)
  box(right - 0.17, 0.79, front + 0.25, 0.15, 0.05, 0.22, 0x33363b)
  box(right - 0.17, 0.819, front + 0.25, 0.12, 0.006, 0.1, 0x9fb29a)
  for (let i = 0; i < 9; i++) box(right - 0.21 + (i % 3) * 0.04, 0.818, front + 0.32 - Math.floor(i / 3) * 0.028 + 0.02, 0.026, 0.008, 0.018, 0xe6e4da)
  cylinder(right - 0.14, 0.81, back - 0.2, 0.04, 0.1, 0xe8e2d2)
  for (let i = 0; i < 4; i++) cylinder(right - 0.15 + i * 0.012, 0.87, back - 0.21 + (i % 2) * 0.02, 0.004, 0.14, [0x2b57a0, 0xb52a2c, 0x2f6b43, 0xd9a93a][i], 0.12, 0.1 * (i - 1.5))
  print('papers', left + 0.004, 0.62, front + 0.4, 0.2, 0.09, -1, 0)

  const [cx, cd] = officeChair
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3
    box(cx + 0.13 * Math.cos(a), 0.075, cd + 0.13 * Math.sin(a), 0.26, 0.03, 0.045, black, a)
    produce(cx + 0.25 * Math.cos(a), 0.032, cd + 0.25 * Math.sin(a), 0.028, 0.03, 0.028, 0x16171a)
  }
  cylinder(cx, 0.25, cd, 0.028, 0.36, 0x33353a)
  produce(cx, 0.47, cd, 0.245, 0.062, 0.25, 0x1f2024)
  produce(cx, 0.5, cd, 0.2, 0.05, 0.2, 0x292a30)
  box(cx - 0.235, 0.66, cd, 0.03, 0.36, 0.05, black)
  produce(cx - 0.225, 0.88, cd, 0.045, 0.24, 0.23, 0x24252a)
  for (const s of [-1, 1]) {
    box(cx, 0.68, cd + s * 0.25, 0.25, 0.028, 0.05, 0x1a1b1e)
    box(cx + 0.06, 0.58, cd + s * 0.25, 0.03, 0.2, 0.03, 0x1a1b1e)
  }
}
