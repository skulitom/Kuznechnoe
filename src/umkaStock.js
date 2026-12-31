import { springWater } from './shelfVessels.js'
import { packs } from './classicRange.js'
import { sugarPop, waferCup } from './sweetModel.js'
import * as T from 'three'
import { pair } from './shelfShoes.js'
import { offered } from './wares.js'
import { bakedDisplay } from './loaves.js'
import { blocks, boxes, presents } from './presents.js'
import { bubbleBottle, rubberBall, shelfToy, turnedToy } from './toyShelf.js'
import { snowSlider } from './shopGear.js'
import { discId } from './sledPlan.js'
import { blade, bright, cycle, faces, plainWalls, side as against, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'
import { cloth, coats, entry, height, horse, ice, opening, outfits, room, seller, shoes, side, threads, till, toys, umka, yarn } from './umkaPlan.js'
import { cloths, priceCards } from './umkaPrint.js'

const birch = bright(1.15, 0.93, 0.66), birchTop = 0xd9b483, white = bright(1.12, 1.12, 1.08), chrome = 0xb9bdbf
const wall = bright(1.12, 1.02, 0.82), trim = bright(1.06, 1.05, 1)
const wools = [0xd8443c, 0xe58b3a, 0xf0c23a, 0x9cc25a, 0x4f9a63, 0x3f8f97, 0x5c9fd0, 0x2f5f9e, 0x5b4a94, 0x9a5fae, 0xe07fae, 0xf4b6c4, 0xf4efe2, 0xc9a77c, 0x7d5234, 0x8b8f96, 0x3a3f4a, 0xa52a34]
export const rails = {
  front: ['daisyDress', 'polka', 'berryDress', 'party', 'pinafore', 'plaidSkirt', 'daisyDress'], frontLow: ['romperMint', 'romperDots', 'dungarees', 'corduroy', 'romperMint', 'jeans', 'leggings'],
  coats: ['snowsuit', 'puffRed', 'zipBlue', 'puffPink', 'furry', 'raincoat', 'zipBlue', 'puffRed'], knits: ['deer', 'bearKnit', 'foxKnit', 'stripes', 'deer', 'bearKnit', 'stripes', 'foxKnit'],
  tees: ['rocketTee', 'catTee', 'boatTee', 'hedgehogTee'],
}

// Toys. Each stands on y with its middle at t, facing into the room.
function rolyPoly(w, t, y, v, scale) {
  const k = 1.34 * scale, red = 0xce3026, collar = 0xffeed2
  const ball = (x, h, z, r, color) => w.ball(t + x * k, y + h * k, v + z * k, r * k, r * k, r * k, color)
  ball(0, .055, 0, .055, red)
  ball(0, .139, 0, .037, red)
  // The printed cheeks bulge a little out of the opening in the hood.
  const grid = Array.from({ length: 9 }, (_, i) => i / 4 - 1)
  w.cloth(w.crop('face'), grid.map(b => grid.map(a => {
    const z = .0256 + .016 * Math.sqrt(Math.max(0, 1 - a * a - b * b))
    return [t + .0265 * a * k, y + (.1385 - .0265 * b) * k, v + z * k]
  })), bright(1.12))
  for (let i = 0; i < 16; i++) {
    const angle = Math.PI * i / 8
    ball(.0305 * Math.cos(angle), .104, .0305 * Math.sin(angle), .006, collar)
  }
  for (const s of [-1, 1]) {
    ball(s * .054, .076, .004, .0155, red)
    w.ball(t + s * .005 * k, y + .093 * k, v + .042 * k, .006 * k, .0038 * k, .002 * k, 0xf2ac34, -.66, -s * .3)
  }
  for (const h of [.022, -.009]) {
    const z = Math.sqrt(.055 ** 2 - h * h), tilt = -Math.asin(h / .055)
    w.ball(t, y + (.055 + h) * k, v + (z - .0005) * k, .0066 * k, .0066 * k, .003 * k, collar, tilt)
    for (const s of [-1, 1]) ball(s * .0017, .055 + h, z + .0023, .0007, 0x8f4c38)
  }
}
function humTop(w, t, y, v, scale) {
  const k = scale * 1.38, steel = 0xb1bdc1
  const ring = (h, r, depth, paint) => w.rod(t, y + h * k, v, r * k, depth * k, paint)
  turnedToy(w, t, y, v, k, [[.014, .009], [.017, .02], [.024, .038], [.034, .0555],
    [.0415, .0665], [.046, .0685], [.049, .0685], [.054, .0655], [.064, .052],
    [.076, .03], [.082, .014], [.083, .009]], bright(1.06), { print: w.crop('yula') })
  ring(.007, .004, .014, steel)
  ring(.014, .01, .005, steel)
  ring(.047, .069, .003, steel)
  ring(.083, .012, .007, steel)
  ring(.108, .0035, .044, 0x586973)
  w.ball(t, y + .134 * k, v, .014 * k, .01 * k, .014 * k, 0xb62824)
  ring(.144, .0035, .001, steel)
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * i / 3
    w.ball(t + .0315 * k * Math.cos(a), y + .0755 * k, v + .0315 * k * Math.sin(a),
      .003 * k, .0014 * k, .003 * k, 0x243136)
  }
}
function lid(w, image, t, y, v, width, depth) {
  const row = z => [[t - width / 2, y, z], [t + width / 2, y, z]]
  w.cloth(image, [row(v - depth / 2), row(v + depth / 2)], bright(1.02))
}

// The same cover art reads along the edge of a lying box. Only the
// uppermost lid of a pile is visible until the customer takes it away.
function boxedGift(w, { kind, title, color }, t, y, v, width, height, depth, flat) {
  const image = w.crop(title), book = kind === 'book'
  const thick = flat ? height : depth, long = flat ? depth : height
  function board(start, end, paint, inset = 0) {
    const center = (start + end) * thick / 2, h = (end - start) * thick
    if (flat) w.box(t, y + center, v, width - inset, h, long - inset, paint)
    else w.box(t, y + height / 2, v - depth / 2 + center, width - inset, long - inset, h, paint)
  }
  if (book) {
    board(0, .16, color)
    board(.16, .84, 0xfceac6, .005)
    for (const a of [.25, .45, .65]) board(a, a + .025, 0xc7a982, .004)
    board(.84, 1, color)
    w.box(t - width / 2 + .002, y + height / 2, v, .008, height - .001, depth - .001, color)
  } else {
    board(0, .09, color, .003)
    board(.09, .46, 0xe4c99c, .004)
    board(.46, 1, color)
  }
  if (flat) {
    lid(w, image, t, y + height + .0004, v, width - .006, depth - .006)
    const [u, b, a, h] = image.uv
    const edge = { map: image.map, uv: [u, b + h * 10 / 120, a, h * 31 / 120] }
    w.art(edge, t, y + height * (book ? .5 : .73), v + depth / 2 + .0005, width * .86, height * (book ? .55 : .42), bright(1.04))
  } else {
    w.art(image, t, y + height / 2, v + depth / 2 + .0005, width - .006, height - .006, bright(1.02))
  }
}
// Everything laid by `lay` can be taken off its shelf, from the side it faces.
// The size is given along the shelf, up, and out into the room.
const sell = (kit, w, id, t, y, v, size, lay, options) => offered(kit, id, w.at(t, y, v), size, lay, { angle: faces(w), ...options })

// Display scale and the space allotted to each toy on this set of shelves.
const toysOnWall = {
  bear: [1.21, .214, .287, .207], doll: [1.12, .14, .276, .11],
  truck: [1.075, .3, .135, .125], rings: [1, .126, .26, .126],
  nest: [.81, .094, .16, .094], pail: [1.04, .139, .31, .14],
}
function toyWall(kit) {
  const w = against(kit, toys.left, toys.front, 1, 0), long = toys.back - toys.front, deep = toys.right - toys.left
  const levels = [0.09, 0.52, 0.92, 1.29, 1.64]
  const first = kit.shop.goods.length
  w.box(long / 2, 0.98, 0.01, long, 1.96, 0.02, white)
  for (const t of [0.012, long / 3, 2 * long / 3, long - 0.012]) w.box(t, 0.98, deep / 2, 0.024, 1.96, deep - 0.02, birch)
  for (const y of [...levels, 1.97]) w.box(long / 2, y - 0.012, deep / 2, long, 0.024, deep, birchTop)
  const third = i => [i * long / 3 + 0.05, (i + 1) * long / 3 - 0.05]
  function toy(id, t, y, v, k = 1) {
    const gift = presents[id]
    const [scale, width, height, depth] = toysOnWall[gift.kind]
    sell(kit, w, id, t, y, v, [width * k, height * k, depth * k],
      () => shelfToy(w, gift, t, y, v, scale * k), { loose: true })
  }
  // Bottom shelf: buckets, balls and lorries.
  spread(...third(0), 4, (t, i) => toy(['pail-red', 'pail-blue', 'pail-green', 'pail-orange'][i], t, .09, .22))
  // The shelf above hides the middle of the bottom row from a standing shopper.
  spread(...third(1), 4, t => sell(kit, w, 'myach', t, 0.09, 0.29, [0.16, 0.16, 0.16],
    () => rubberBall(w, t, 0.09, 0.29), { loose: true }))
  spread(...third(2), 2, (t, i) => toy(i ? 'truck-blue' : 'truck-green', t, .09, .2, 1.4))
  // Roly-polies and nesting dolls, then pyramids, blocks and humming tops.
  spread(...third(0), 5, (t, i) => {
    const v = .2 + .05 * (i % 2)
    sell(kit, w, 'nevalyashka', t, .52, v, [.15, .2, .15],
      () => rolyPoly(w, t, .52, v, [.86, .8, .88, .8, .84][i]), { loose: true })
  })
  spread(...third(1), 6, (t, i) => toy('matryoshka', t, .52, .24, 1.75 - i * .22))
  const top = (t, y, k) => sell(kit, w, 'yula', t, y, 0.22, [0.19 * k, 0.22 * k, 0.19 * k],
    () => humTop(w, t, y, 0.22, k), { loose: true })
  spread(...third(2), 3, (t, i) => i === 1 ? top(t, 0.52, 0.92) : toy('pyramid', t, .52, .22, 1.12))
  // One row, so taking a letter out never leaves another hovering.
  const letters = Object.keys(blocks)
  spread(...third(0), letters.length, (t, i) => {
    const id = letters[i]
    sell(kit, w, id, t, .92, .24, [.072, .072, .072], () => {
      w.box(t, .956, .24, .072, .072, .072, blocks[id].color)
      const image = w.crop('letter' + i)
      w.art(image, t, .956, .277, .071, .071, bright(1.05))
      lid(w, image, t, .993, .24, .071, .071)
      for (const s of [-1, 1]) {
        const x = t + s * .037
        const edge = y => [[x, y, .24 + .035 * s], [x, y, .24 - .035 * s]]
        w.cloth(image, [edge(.991), edge(.921)], bright(1.05))
      }
    }, { loose: true })
  })
  spread(...third(1), 3, (t, i) => i === 1 ? toy('truck-green', t, .92, .22, .95) : top(t, 0.92, 0.88))
  spread(...third(2), 4, (t, i) => toy(['doll-pink', 'doll-blue', 'doll-yellow', 'doll-red'][i], t, .92, .2, 1.15))
  // Bears in a row, and board games in piles.
  spread(...third(0), 4, (t, i) => toy(['teddy', 'teddy-cream', 'teddy-dark', 'teddy'][i], t, 1.29, .17, [1.05, .85, 1.12, .8][i]))
  const names = Object.keys(boxes)
  for (const [j, y, n] of [[1, 1.29, 0], [2, 1.29, 4], [0, 1.64, 8], [1, 1.64, 3], [2, 1.64, 6]]) {
    const [l, r] = third(j)
    spread(l, r, 4, (t, i) => {
      const id = names[(n + i) % names.length], flat = (i + j) % 2
      const [a, h, depth] = flat ? [.21, .066, .2] : [.2, .14, .055]
      // Aim at the visible faces of the whole pile, including its recessed
      // edges. Offer the top copy first and remove only its own pieces.
      const pile = kit.mark(), copies = []
      for (let k = flat ? 2 : 0; k >= 0; k--) {
        const start = kit.mark()
        boxedGift(w, boxes[id], t, y + h * k, .21, a, h, depth, flat)
        copies.push(kit.since(start))
      }
      const target = kit.pickShape(kit.since(pile), true)
      for (const [i, pieces] of copies.entries()) {
        kit.shop.offer(id, ...w.at(t, y, .21), [a, h * (copies.length - i), depth], {
          angle: faces(w), ...target, take: gone => kit.hide(pieces, gone),
        })
      }
    })
  }
  // The big ones live on top, with plastic snow sliders leaning behind them.
  toy('teddy', .5, 1.985, .2, 1.55)
  toy('teddy-cream', 2.5, 1.985, .2, 1.45)
  for (const t of [1.05, 1.95]) {
    for (let k = 0; k < 3; k++) {
      const u = t + (k - 1) * .11, v = .085 + .022 * k, base = 1.985 + .01 * k
      sell(kit, w, discId, u, base, v, [.366, .55, .018], () => snowSlider(kit, w, u, base, v))
    }
  }
  // Keep the cards on the shelf when a toy is lifted. Neighbouring colours
  // with one price share a ticket, as do the copies in a stack of games.
  const labels = []
  for (const { id, z, y, h } of kit.shop.goods.slice(first)) {
    const card = priceCards.get(id), t = -z - toys.front, base = Math.min(y - h, 1.97)
    if (!card) continue
    const prev = labels.at(-1)
    if (prev?.card === card && Math.abs(base - prev.base) < .001 && Math.abs(t - prev.end) < .5) prev.end = t
    else labels.push({ card, base, start: t, end: t })
  }
  for (const { card, base, start, end } of labels)
    w.art(card, (start + end) / 2, base - .03, deep + .002, .157, .056)
}

// Two rails, one over the other, with a shelf of hats above.
function rail(w, long, top, low, { wide, tall, y, lowY }) {
  w.slats(0, long, 0.14, 2.06)
  for (const [ids, h] of [[top, y], [low, lowY]]) {
    w.rail(0.02, long - 0.02, h + 0.03, 0.27)
    spread(0.03, long - 0.03, ids.length, (t, i) => w.hang(ids[i], t, h, 0.36 - (i % 2) * 0.04, wide, tall, { behind: 3 }))
  }
}
function hats(w, long, y) {
  w.box(long / 2, y - 0.012, 0.16, long, 0.024, 0.32, birchTop)
  spread(0.06, long - 0.06, Math.floor(long / 0.24), (t, i) => {
    const c = cycle(wools, i * 5 + 1), d = cycle(wools, i * 7 + 4)
    w.ball(t, y + 0.075, 0.17, 0.085, 0.095, 0.085, c)
    w.rod(t, y + 0.03, 0.17, 0.09, 0.055, d)
    w.ball(t, y + 0.18, 0.17, 0.034, 0.034, 0.034, i % 3 ? d : 0xf6f2e6)
    if (i % 3 === 0) w.rod(t, y + 0.07, 0.17, 0.0885, 0.014, 0xf6f2e6)
  })
}
function clothing(kit) {
  {
    const w = against(kit, outfits.right, outfits.front, 0, 1), long = outfits.right - outfits.left
    rail(w, long, rails.front, rails.frontLow, { wide: 0.46, tall: 0.62, y: 1.92, lowY: 1.12 })
    hats(w, long, 2.1)
    w.art('kids', long / 2, 2.43, 0.02, 0.95, 0.184)
  }
  {
    const w = against(kit, coats.right, coats.back, -1, 0), long = coats.back - coats.front
    rail(w, long, rails.coats, rails.knits, { wide: 0.5, tall: 0.66, y: 1.92, lowY: 1.12 })
    hats(w, long, 2.1)
    // Mittens on their strings, so that nobody loses one.
    spread(0.2, long - 0.2, 5, (t, i) => {
      const c = cycle(wools, i * 4 + 1)
      for (const s of [-1, 1]) {
        w.rod(t + s * 0.045, 0.37, 0.4, 0.0015, 0.14, 0xe9e2d0, 0, s * 0.6)
        w.ball(t + s * 0.09, 0.25, 0.4, 0.034, 0.055, 0.018, c)
        w.ball(t + s * 0.055, 0.265, 0.4, 0.012, 0.024, 0.012, c, 0, -s * 0.5)
        w.box(t + s * 0.09, 0.305, 0.4, 0.056, 0.024, 0.032, 0xf6f2e6)
      }
    })
  }
}

// A stepped stand with small shoes, rubber boots and felt valenki.
function* footwear(kit) {
  const { left, right, front, back } = shoes, long = right - left, mid = (front + back) / 2
  for (const [x, d, nd] of [[left, mid, -1], [right, mid, 1]]) {
    const w = against(kit, x, d, 0, nd)
    for (const [y, v] of [[0.28, 0.32], [0.6, 0.18]]) {
      w.box(long / 2, y - 0.015, v / 1.02 - 0.05, long, 0.03, 0.22, birchTop)
      w.box(long / 2, y / 2, v - 0.06, long - 0.06, y - 0.03, 0.02, white)
    }
    spread(0.06, long - 0.06, 9, (t, i) => {
      if (nd < 0) pair(w, t, 0.28, 0.26, [0xd8443c, 0x2f66a8, 0xf0c23a, 0xe07fae, 0xf6f2e6, 0x4f9a63, 0x7d5234, 0xd8443c, 0x5c9fd0][i], i % 3 ? 0xf1f1ec : 0x6a4a2c, { out: true, k: 0.6, open: i % 3 === 0 })
      else pair(w, t, 0.28, 0.26, [0x8f8d88, 0xf0ece0, 0x6b6a68][i % 3], 0x3a3a3c, { out: true, k: 0.72, boot: .185 })
      if (nd < 0) pair(w, t, 0.6, 0.1, [0x7d5234, 0x24262c, 0xa52a34, 0x7a4f86][i % 4], 0x3a2a1c, { out: true, k: 0.62 })
      else pair(w, t, 0.6, 0.1, [0xf0c23a, 0xd8443c, 0x4f9a63, 0x2f75b8, 0xe07fae][i % 5], 0xf6f2e6, { out: true, k: 0.62, boot: .16 })
    })
    const step = (long - .12) / 9
    for (const i of [0, 3, 6]) {
      const t = .06 + (i + 1.5) * step
      w.art(nd < 0 ? 'shoes' : 'rubber', t, .585, .238, .088, .028)
      if (nd < 0) {
        w.art('slippers', t - step, .265, .375, .088, .028)
        w.art('trainers', t + step / 2, .265, .375, .088, .028)
      } else w.art('felt', t, .265, .375, .088, .028)
    }
    yield
  }
  // Booties for the very smallest, in a glass dish of their own.
  const w = against(kit, left, mid, 0, -1)
  w.box(long / 2, 0.8, 0, long - 0.3, 0.022, 0.19, birchTop)
  w.art('bootees', long / 2, .8, .096, .064, .02)
  for (const t of [0.3, long - 0.3]) w.box(t, 0.7, 0, 0.04, 0.18, 0.12, white)
  spread(0.22, long - 0.22, 8, (t, i) => pair(w, t, 0.81, 0, [0xf4b6c4, 0xf6f2e6, 0xbfe0ee, 0xf6e2a0][i % 4], 0xf6f2e6, { out: true, k: 0.36, boot: .048 }))
}
function rockingHorse({ box, cylinder, produce }) {
  const x = (horse.left + horse.right) / 2, d = (horse.front + horse.back) / 2, coat = 0xe7c79a, red = 0xc23a34
  for (const s of [-1, 1]) {
    // Two bent runners, then the legs that stand on them.
    for (let k = 0; k < 9; k++) {
      const a = (k - 4) * 0.13
      box(x + s * 0.14, 0.03 + 0.9 * (1 - Math.cos(a)), d + 0.9 * Math.sin(a), 0.035, 0.04, 0.125, red, 0, a)
    }
    for (const [z, lean] of [[-0.2, 0.22], [0.2, -0.22]]) cylinder(x + s * 0.1, 0.24, d + z, 0.026, 0.38, coat, lean, s * 0.16)
  }
  for (const z of [-0.26, 0.26]) box(x, 0.075, d + z, 0.3, 0.025, 0.05, 0xf0c23a)
  produce(x, 0.5, d, 0.115, 0.125, 0.27, coat)
  produce(x, 0.68, d - 0.24, 0.062, 0.18, 0.082, coat, 0.5)
  produce(x, 0.82, d - 0.36, 0.057, 0.064, 0.125, coat, -0.4)
  for (const s of [-1, 1]) {
    produce(x + s * 0.035, 0.9, d - 0.27, 0.014, 0.045, 0.018, coat)
    produce(x + s * 0.05, 0.845, d - 0.36, 0.009, 0.012, 0.012, 0x17120e)
  }
  for (let k = 0; k < 9; k++) produce(x, 0.9 - k * 0.042, d - 0.23 + k * 0.016, 0.02, 0.03, 0.045, 0x6b3f22)
  for (let k = 0; k < 5; k++) produce(x, 0.55 - k * 0.055, d + 0.27 + 0.02 * k, 0.03, 0.05, 0.03, 0x6b3f22)
  produce(x, 0.62, d + 0.02, 0.092, 0.03, 0.13, red)
  cylinder(x, 0.78, d - 0.27, 0.011, 0.26, 0xf0c23a, 0, Math.PI / 2)
}

const skein = (w, t, y, v, color, k = 1) => {
  w.ball(t, y + 0.034 * k, v, 0.036 * k, 0.034 * k, 0.07 * k, color)
  w.rod(t, y + 0.034 * k, v, 0.0372 * k, 0.03 * k, 0xf6f2e6, Math.PI / 2)
}
function needlework(kit) {
  {
    // Yarn by colour in birch cubbies.
    const w = against(kit, yarn.left, yarn.back, 0, -1), long = yarn.right - yarn.left, deep = yarn.back - yarn.front, n = 8
    w.box(long / 2, 1.06, 0.01, long, 1.96, 0.02, white)
    for (let i = 0; i <= n; i++) w.box(i * long / n, 1.06, deep / 2, 0.018, 1.96, deep, birch)
    for (let j = 0; j <= 6; j++) w.box(long / 2, 0.08 + j * 0.327, deep / 2, long, 0.018, deep, birchTop)
    for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) {
      const color = cycle(wools, i + j * 3 + (j > 2 ? 5 : 0)), l = i * long / n
      for (let row = 0; row < 3; row++) for (let k = 0; k < 4 - row % 2; k++) {
        if (row === 2 && (i * 5 + j * 3 + k) % 4 === 0) continue
        skein(w, l + 0.054 + k * 0.068 + (row % 2) * 0.034, 0.09 + j * 0.327 + row * 0.062, deep - 0.09, color)
      }
    }
    w.art('sew', long / 2, 2.24, 0.02, 1.3, 0.25)
    for (const [k, t] of [0.22, 2.28].entries()) w.art('hoop' + k, t, 2.27, 0.03, 0.34, 0.34)
  }
  {
    // Cotton on a pegboard, then ribbons, buttons and zips.
    const w = against(kit, threads.left, threads.front, 1, 0), long = threads.back - threads.front
    w.box(long / 2, 0.42, 0.17, long, 0.8, 0.33, birch)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      w.box((i + 0.5) * long / 4, 0.17 + j * 0.25, 0.338, long / 4 - 0.024, 0.225, 0.014, white)
      w.box((i + 0.5) * long / 4, 0.17 + j * 0.25, 0.35, 0.09, 0.014, 0.014, chrome)
      w.art('buttons' + (i + j) % 3, (i + 0.5) * long / 4 - 0.13, 0.18 + j * 0.25, 0.347, 0.07, 0.09)
    }
    w.box(long / 2, 0.83, 0.18, long, 0.022, 0.36, birchTop)
    w.box(long * 0.32, 1.38, 0.02, long * 0.6, 0.98, 0.02, birch)
    for (let j = 0; j < 9; j++) for (let i = 0; i < 17; i++) {
      const color = new T.Color().setHSL((i / 17 + 0.98) % 1, 0.62 + 0.1 * (j % 2), 0.17 + j * 0.05)
      w.rod(0.07 + i * 0.056, 0.95 + j * 0.105, 0.06, 0.017, 0.04, color)
      w.rod(0.07 + i * 0.056, 0.95 + j * 0.105, 0.06, 0.01, 0.054, 0xf1ead8)
    }
    for (let j = 0; j < 4; j++) {
      w.rod(long * 0.82, 1.02 + j * 0.24, 0.12, 0.008, long * 0.33, 0xb98f62, 0, Math.PI / 2)
      for (let i = 0; i < 8; i++) w.rod(long * 0.67 + i * 0.075, 1.02 + j * 0.24, 0.12, 0.062 - 0.006 * ((i + j) % 3), 0.03 + 0.012 * (i % 3), cycle(wools, i * 3 + j * 5), 0, Math.PI / 2)
    }
    for (let i = 0; i < 6; i++) {
      // Jars of odd buttons on the counter top.
      const t = 0.14 + i * 0.29
      w.rod(t, 0.915, 0.24, 0.05, 0.14, [0xd8443c, 0xf0c23a, 0x5c9fd0, 0xf6f2e6, 0x4f9a63, 0x7d5234][i])
      for (let k = 0; k < 16; k++) w.ball(t + 0.047 * Math.sin(k * 2.4), 0.86 + (k % 5) * 0.028, 0.24 + 0.047 * Math.cos(k * 2.4), 0.011, 0.011, 0.007, cycle(wools, k * 5 + i))
      w.rod(t, 0.994, 0.24, 0.053, 0.022, 0x8a5a34)
    }
    for (const [k, t] of [0.4, 0.98, 1.5].entries()) w.art(k === 1 ? 'hoop2' : 'pattern' + (k >> 1), t, 2.16, 0.02, 0.26, k === 1 ? 0.26 : 0.36)
  }
  {
    // Bolts of cotton on the wall behind the counter.
    const w = against(kit, cloth.left, cloth.back, 0, -1), long = cloth.right - cloth.left, deep = cloth.back - cloth.front
    w.box(long / 2, 1.1, 0.01, long, 2.1, 0.02, white)
    for (const t of [0.012, long / 2, long - 0.012]) w.box(t, 1.1, deep / 2, 0.024, 2.1, deep, birch)
    for (let j = 0; j < 7; j++) {
      const y = 0.1 + j * 0.3
      w.box(long / 2, y - 0.01, deep / 2, long, 0.02, deep, birchTop)
      for (const half of [0, 1]) for (let k = 0; k < 2; k++) {
        const id = (j * 5 + half * 3 + k * 7) % cloths.length, l = half * long / 2 + 0.05, wide = long / 2 - 0.1, v = 0.12 + k * 0.2, r = 0.085, mid = y + r + (k ? 0 : 0.06)
        w.cloth(w.crop('cloth' + id), Array.from({ length: 7 }, (_, i) => { const a = 1.9 - i * 0.55; return [0, 1, 2, 3].map(q => [l + q * wide / 3, mid + r * Math.sin(a), v + r * Math.cos(a)]) }), bright(1.05))
        for (const t of [l + 0.004, l + wide - 0.004]) w.rod(t, mid, v, r * 0.98, 0.008, cloths[id], 0, Math.PI / 2)
        for (const t of [l - 0.012, l + wide + 0.012]) w.rod(t, mid, v, 0.022, 0.03, 0xb98f62, 0, Math.PI / 2)
      }
    }
  }
}
function counterTop(kit) {
  const { box, cylinder, produce, print } = kit
  const long = till.right - till.left, w = against(kit, till.left, till.back, 0, -1), deep = till.back - till.front
  w.box(long / 2, 0.45, deep / 2, long, 0.88, deep - 0.05, birch)
  w.box(long / 2, 0.905, deep / 2, long, 0.035, deep, birchTop)
  for (let i = 0; i < 7; i++) w.box((i + 0.5) * long / 7, 0.46, deep - 0.018, long / 7 - 0.05, 0.68, 0.01, cycle([0xf4b6c4, 0xbfe0ee, 0xf6e2a0, 0xcfe3cd], i))
  w.box(0.25, 0.45, -0.77, 0.48, 0.88, side.back - side.front, birch)
  w.box(0.25, 0.905, -0.77, 0.5, 0.035, side.back - side.front, birchTop)
  // A length of cloth being measured against the wooden metre.
  const lay = [0.62, 1.5]
  w.cloth(w.crop('cloth3'), [0.08, 0.24, 0.42, deep - 0.01, deep + 0.012].map((v, j) => [0, 1, 2, 3, 4].map(q => [lay[0] + q * (lay[1] - lay[0]) / 4, j === 4 ? 0.7 : 0.927 + 0.004 * Math.sin(q * 3 + j), v])), bright(1.02))
  w.box(1.05, 0.938, 0.3, 1, 0.01, 0.035, 0xe3b04a)
  for (let k = 0; k <= 10; k++) w.box(0.56 + k * 0.098, 0.9435, 0.31, 0.004, 0.002, 0.02, 0x3a2a18)
  for (const s of [-1, 1]) {
    w.box(1.28 + s * 0.01, 0.945, 0.44, 0.012, 0.004, 0.12, 0xc9ced2, 0, 0)
    w.rod(1.28 + s * 0.026, 0.945, 0.35, 0.021, 0.01, 0xd8443c)
  }
  // Grandmother's hand-cranked sewing machine.
  const [mx, , md] = w.at(0.26, 0, 0.27), y = 0.923, black = 0x17181c, gold = 0xc79a3a
  box(mx, y + 0.025, md, 0.42, 0.05, 0.2, 0x7a4a28)
  box(mx, y + 0.058, md, 0.38, 0.018, 0.16, black)
  box(mx + 0.13, y + 0.16, md, 0.06, 0.2, 0.07, black)
  box(mx - 0.01, y + 0.25, md, 0.3, 0.05, 0.06, black)
  produce(mx + 0.13, y + 0.25, md, 0.048, 0.04, 0.042, black)
  box(mx - 0.15, y + 0.2, md, 0.042, 0.13, 0.05, black)
  for (const [a, h] of [[-0.15, 0.1], [-0.15, 0.078]]) cylinder(mx + a, y + h, md, 0.004, 0.06, chrome)
  box(mx - 0.01, y + 0.252, md - 0.031, 0.24, 0.006, 0.003, gold)
  box(mx + 0.13, y + 0.16, md - 0.036, 0.034, 0.1, 0.003, gold)
  cylinder(mx + 0.19, y + 0.2, md, 0.065, 0.016, black, 0, Math.PI / 2)
  cylinder(mx + 0.2, y + 0.2, md, 0.058, 0.008, chrome, 0, Math.PI / 2)
  cylinder(mx + 0.23, y + 0.24, md, 0.009, 0.06, 0x8a5a34, 0, Math.PI / 2)
  cylinder(mx + 0.05, y + 0.3, md, 0.015, 0.045, 0xd8443c)
  // The till, a jar of lollipops and patterns by the metre.
  w.box(2.35, 1.06, 0.22, 0.3, 0.22, 0.035, 0x2c3034, 0.12)
  w.rod(2.35, 0.945, 0.2, 0.05, 0.045, 0x2c3034)
  w.box(1.92, 0.94, 0.2, 0.2, 0.035, 0.24, 0x3a3f46)
  turnedToy(w, 2.78, .923, .4, 1, [[0, .047], [.005, .053], [.098, .061],
    [.102, .058], [.115, .057], [.12, .063], [.129, .062], [.129, .054], [.1, .052]], 0xd9ecec)
  w.rod(2.78, 1.021, .4, .054, .004, 0x82a3a4)
  for (const h of [.94, .948, 1.012]) w.rod(2.78, h, .4, h > 1 ? .061 : .056, .003, 0xcc3651)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.034
    const x = 2.78 + 1.7 * r * Math.sin(a), y = 1.13 + 0.014 * (i % 3), v = 0.4 + 1.7 * r * Math.cos(a)
    sell(kit, w, 'ledenets', x, y - 0.045, v, [0.045, 0.07, 0.045], () => {
      // Every stick passes through the jar opening and reaches its own sweet.
      const tilt = .2 * Math.cos(a), roll = -.2 * Math.sin(a)
      w.rod(2.78 + r * Math.sin(a), 1.06, .4 + r * Math.cos(a), .0025, (y - 1.06) * 2 / Math.cos(.2), 0xf6f2e6, tilt, roll)
      kit.shape(sugarPop(), ...w.at(x, y, v), 1, 1, 1, 0xffffff, a, tilt, roll)
    }, { loose: true })
  }
  // Soap bubbles, for the walk home.
  w.box(3.0, 0.932, 0.38, 0.17, 0.018, 0.14, 0xb98f62)
  for (let i = 0; i < 6; i++) {
    const x = 2.947 + 0.053 * (i % 3), v = 0.415 - 0.062 * (i / 3 | 0)
    sell(kit, w, 'puzyri', x, .941, v, [.05, .13, .05], () => bubbleBottle(w, x, .941, v, .8), { loose: true })
  }
  for (let k = 0; k < 3; k++) w.art('pattern' + k % 2, 0.12 + 0.12 * k, 0.6, deep - 0.01 + 0.001 * k, 0.17, 0.24)
  w.art(priceCards.get('ledenets'), 2.78, .89, deep + .002, .157, .056)
  w.art(priceCards.get('puzyri'), 3, .89, deep + .002, .157, .056)
  shopkeeper(kit, print, { position: seller, skin: 0xffcfab, hair: 0xb98548, apron: 0x5c8fbe, shirt: 0xf6e3e6 })
}
// One chilled counter, whether the player points to the price sign or to
// a particular cup through the glass. Both share the original refill time.
function iceCounter(kit, w, long, deep) {
  const mid = long / 2, blue = 0x4a9ad0, steel = 0xc3dbe2, rail = .414
  w.box(mid, .36, deep / 2, long, .68, deep, bright(1.18))
  w.box(mid, .78, rail / 2, long, .16, rail, 0xabcfdc)
  w.box(mid, .84, rail / 2, long + .02, .05, rail + .02, blue)
  w.art(priceCards.get('istochnik'), .235, .84, rail + .012, .132, .047)
  w.art(priceCards.get('bulochka'), .75, .84, rail + .012, .132, .047)
  w.box(mid, .868, .223, long - .1, .008, .364, 0xcfe6ee)
  w.box(mid, .705, .514, long, .01, .21, steel)
  for (const t of [.014, long - .014]) w.box(t, .782, .51, .031, .164, .214, blue)
  w.box(mid, .706, deep, long + .02, .018, .022, blue)
  w.box(mid, .861, deep, long + .02, .009, .016, blue)
  w.box(mid, .855, deep, long + .02, .003, .013, steel)
  // Louvered compressor vent and a recessed temperature dial below the sign.
  w.box(.296, .174, deep + .004, .39, .144, .01, 0xe5e8e1)
  for (let i = -3; i <= 3; i++) w.box(.296, .174 + i * .017, deep + .01, .35, .0065, .005, 0x75878b, -.17)
  w.box(.89, .178, deep + .003, .154, .085, .009, 0xd6dfdf)
  w.rod(.863, .178, deep + .01, .027, .016, 0x396477, Math.PI / 2)
  w.box(.863, .194, deep + .019, .004, .018, .003, white)
  w.rod(.938, .178, deep + .008, .008, .004, 0x79ba79, Math.PI / 2)
  // The door glass already faces the street. Only these two panes get the
  // room's lighting when the interior is furnished on approach.
  const glass = kit.glass.clone()
  w.pane(glass, [[0, .71, deep], [long, .71, deep], [long, .85, deep], [0, .85, deep]])
  w.pane(glass, [[0, .86, rail], [long, .86, rail], [long, .86, deep], [0, .86, deep]])
  w.box(mid, .862, .522, .012, .009, .202, steel)
  w.box(mid - .025, .869, .517, .018, .014, .09, blue)

  const label = kit.mark()
  w.art('ice', mid, .52, deep + .004, .86, .315)
  const sign = kit.pickShape(kit.since(label), true)
  const cups = [], bounds = sign.bounds.clone(), ray = new T.Ray()
  const height = packs.cup.size[1]
  for (let i = -4; i <= 4; i++) {
    const t = mid + .109 * i
    w.rod(t, .712, .522, .037, .004, 0x6896aa)
    const mark = kit.mark()
    kit.shape(waferCup(), ...w.at(t, .714 + height / 2, .522), 1, 1, 1, bright(1.16), .71 * i)
    const pieces = kit.since(mark)
    const target = kit.pickShape(pieces)
    bounds.union(target.bounds)
    cups.push({ ...target, pieces })
  }
  let selected = cups[4], served = selected
  function pick(eye, look) {
    ray.set(eye, look)
    let distance = sign.pick(eye, look)
    selected = cups[4]
    for (const cup of cups) {
      if (!ray.intersectsBox(cup.bounds)) continue
      const hit = cup.pick(eye, look)
      if (hit < distance) {
        distance = hit
        selected = cup
      }
    }
    return distance
  }
  function take(gone, cup = cups[4]) {
    if (gone) served = cup
    kit.hide(served.pieces, gone)
  }
  kit.shop.offer('stakan', ...w.at(mid, .37, deep), [.84, .3, .06], {
    refill: 1.5, angle: faces(w), bounds, pick, selection: direct => direct ? selected : cups[4], take,
  })
}

function corner(kit) {
  const { box, print, sheet, cylinder } = kit
  {
    // Ice cream by the door, with water and buns on the lid.
    const w = against(kit, ice.left, ice.front, 1, 0), long = ice.back - ice.front, deep = ice.right
    for (let i = 0; i < 8; i++) {
      const t = 0.1 + (i % 4) * 0.09, v = 0.12 + (i >> 2) * 0.1
      sell(kit, w, 'istochnik', t, .872, v, packs.pet.size, () =>
        springWater(kit, ...w.at(t, .872, v), faces(w) + .18 * Math.sin(i * 4)), { loose: true })
    }
    w.box(0.76, 0.882, 0.24, 0.42, 0.018, 0.32, 0xb98f62)
    for (let i = 0; i < 9; i++) {
      const t = 0.62 + (i % 3) * 0.13, v = 0.14 + (i / 3 | 0) * 0.095
      sell(kit, w, 'bulochka', t, 0.89, v, [0.11, 0.06, 0.085], () => bakedDisplay(kit, 'bulochka', ...w.at(t, .89, v), { angle: faces(w), scale: .8, baked: .9 + .1 * (i % 3) }))
    }
    iceCounter(kit, w, long, deep)
  }
  // Notices and the giraffe everybody is measured against.
  print('growth', 0.96, 1.05, room.front + 0.008, 0.21, 1.34, 0, 1, bright(1.05))
  print('hours', opening.right + 0.2, 1.5, room.front + 0.008, 0.21, 0.29, 0, 1)
  // A round rug under the horse.
  const { map, uv } = print.crop('rug'), x = 1.24, d = 3.72, r = 0.72
  sheet(map, [r, -r].map(b => [-r, r].map(a => [x + a, 0.006, d + b])), { uv, color: bright(0.86) })
  box(entry.x, 0.012, room.front + 0.45, 1.05, 0.02, 0.62, 0x4a4f55)
  // Ferns do well over the yarn.
  for (const t of [0.75, 1.78]) {
    cylinder(t, 2.095, room.back - 0.24, 0.075, 0.1, 0xb5653f)
    for (let i = 0; i < 20; i++) blade(kit, [t, 2.13, room.back - 0.24], i * 2.4, 0.24 + 0.05 * (i % 4), 0.03, { rise: 0.8, droop: 1.3, color: [0x6b9c38, 0x7fae3f, 0x5b8a3a][i % 3], teeth: 0.6, rows: 12 })
  }
}

export function* fitOut(kit, floor) {
  const { box, print } = kit
  plainWalls(kit, umka, height, { floor, ceiling: { map: null, size: 1, color: bright(0.82, 0.82, 0.79) }, wall, trim, skirt: 0xb98f62, shade: bright(1.75) })
  yield
  // The painted frieze runs right round under the ceiling.
  const frieze = print.crop('frieze'), y = height - 0.13, tint = bright(1)
  const run = (x, d, nx, nd, long) => {
    const w = against(kit, x, d, nx, nd), n = Math.round(long / 1.28)
    for (let i = 0; i < n; i++) w.cloth(frieze, [[[i * long / n, y + 0.11, 0.006], [(i + 1) * long / n, y + 0.11, 0.006]], [[i * long / n, y - 0.11, 0.006], [(i + 1) * long / n, y - 0.11, 0.006]]], tint)
  }
  const long = room.back - room.front, wide = room.right - room.left
  run(room.left, room.back, 0, -1, wide)
  run(room.right, room.front, 0, 1, wide)
  run(room.left, room.front, 1, 0, long)
  run(room.right, room.back, -1, 0, long)
  for (const [x, d] of [[1.7, 1.7], [4.6, 1.7], [1.7, 5], [4.6, 5]]) {
    box(x, height - 0.03, d, 1.24, 0.06, 0.17, 0xdedfda)
    for (const k of [-0.04, 0.04]) print.glow([[x - 0.58, height - 0.063, d + k - 0.018], [x + 0.58, height - 0.063, d + k - 0.018], [x + 0.58, height - 0.063, d + k + 0.018], [x - 0.58, height - 0.063, d + k + 0.018]], bright(1.2))
  }
  for (const part of [toyWall, clothing, footwear, rockingHorse, needlework, counterTop, corner]) {
    yield
    yield* part(kit) ?? []
  }
}
