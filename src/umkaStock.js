import * as T from 'three'
import { pair } from './clothesStock.js'
import { offered } from './wares.js'
import { blocks, boxes, presents } from './presents.js'
import { discId } from './sledPlan.js'
import { blade, bright, cycle, faces, plainWalls, side as against, spread } from './shopKit.js'
import { shopkeeper } from './sunStock.js'
import { cloth, coats, entry, height, horse, ice, opening, outfits, room, seller, shoes, side, threads, till, toys, umka, yarn } from './umkaPlan.js'
import { cloths } from './umkaPrint.js'

const birch = bright(1.15, 0.93, 0.66), birchTop = 0xd9b483, white = bright(1.12, 1.12, 1.08), chrome = 0xb9bdbf
const wall = bright(1.12, 1.02, 0.82), trim = bright(1.06, 1.05, 1)
const wools = [0xd8443c, 0xe58b3a, 0xf0c23a, 0x9cc25a, 0x4f9a63, 0x3f8f97, 0x5c9fd0, 0x2f5f9e, 0x5b4a94, 0x9a5fae, 0xe07fae, 0xf4b6c4, 0xf4efe2, 0xc9a77c, 0x7d5234, 0x8b8f96, 0x3a3f4a, 0xa52a34]
export const rails = {
  front: ['daisyDress', 'polka', 'berryDress', 'party', 'pinafore', 'plaidSkirt', 'daisyDress'], frontLow: ['romperMint', 'romperDots', 'dungarees', 'corduroy', 'romperMint', 'jeans', 'leggings'],
  coats: ['snowsuit', 'puffRed', 'zipBlue', 'puffPink', 'furry', 'raincoat', 'zipBlue', 'puffRed'], knits: ['deer', 'bearKnit', 'foxKnit', 'stripes', 'deer', 'bearKnit', 'stripes', 'foxKnit'],
  tees: ['rocketTee', 'catTee', 'boatTee', 'hedgehogTee'],
}

// Toys. Each stands on y with its middle at t, facing into the room.
function rolyPoly(w, t, y, v, k, color = 0xd6322c) {
  w.ball(t, y + 0.075 * k, v, 0.078 * k, 0.076 * k, 0.078 * k, color)
  w.ball(t, y + 0.185 * k, v, 0.054 * k, 0.054 * k, 0.054 * k, color)
  // Round cheeks in the opening of the hood, and a fringe.
  w.ball(t, y + 0.184 * k, v + 0.019 * k, 0.041 * k, 0.041 * k, 0.04 * k, 0xffd9b8)
  w.ball(t, y + 0.212 * k, v + 0.042 * k, 0.022 * k, 0.01 * k, 0.013 * k, 0x6b3a1c, 0.5)
  for (const s of [-1, 1]) {
    w.ball(t + s * 0.014 * k, y + 0.19 * k, v + 0.056 * k, 0.006 * k, 0.0075 * k, 0.003 * k, 0x1a1512)
    w.ball(t + s * 0.024 * k, y + 0.175 * k, v + 0.05 * k, 0.0075 * k, 0.005 * k, 0.003 * k, 0xf08a80)
    w.ball(t + s * 0.075 * k, y + 0.115 * k, v + 0.01, 0.021 * k, 0.021 * k, 0.021 * k, color)
  }
  w.ball(t, y + 0.169 * k, v + 0.056 * k, 0.009 * k, 0.0022 * k, 0.003 * k, 0xb3261f)
  for (const h of [0.055, 0.09]) w.ball(t, y + h * k, v + 0.074 * k, 0.008 * k, 0.008 * k, 0.006 * k, 0xf6f1e2)
}
function pyramid(w, t, y, v, k) {
  w.rod(t, y + 0.01 * k, v, 0.062 * k, 0.02 * k, 0x8a5a34)
  for (const [i, c] of [0xd8443c, 0xe58b3a, 0xf0c23a, 0x4f9a63, 0x5c9fd0, 0x7a4f86].entries()) w.ball(t, y + (0.037 + i * 0.031) * k, v, (0.06 - i * 0.0065) * k, 0.018 * k, (0.06 - i * 0.0065) * k, c)
  w.ball(t, y + 0.236 * k, v, 0.019 * k, 0.022 * k, 0.019 * k, 0xd8443c)
}
function humTop(w, t, y, v, k) {
  for (const [h, r, c] of [[0.03, 0.045, 0x2f75b8], [0.052, 0.08, 0xf0c23a], [0.07, 0.095, 0xd8443c], [0.088, 0.08, 0xf7f1e0], [0.106, 0.052, 0x4f9a63]]) w.rod(t, y + h * k, v, r * k, 0.02 * k, c)
  w.rod(t, y + 0.012 * k, v, 0.008 * k, 0.03 * k, chrome)
  w.rod(t, y + 0.15 * k, v, 0.007 * k, 0.09 * k, chrome)
  w.ball(t, y + 0.2 * k, v, 0.016 * k, 0.014 * k, 0.016 * k, 0xd8443c)
}
function bear(w, t, y, v, k, fur = 0x9a6238, pale = 0xe3c092) {
  w.ball(t, y + 0.085 * k, v, 0.075 * k, 0.09 * k, 0.065 * k, fur)
  w.ball(t, y + 0.085 * k, v + 0.02 * k, 0.05 * k, 0.065 * k, 0.052 * k, pale)
  w.ball(t, y + 0.215 * k, v + 0.005, 0.062 * k, 0.057 * k, 0.055 * k, fur)
  w.ball(t, y + 0.2 * k, v + 0.05 * k, 0.027 * k, 0.021 * k, 0.022 * k, pale)
  w.ball(t, y + 0.21 * k, v + 0.072 * k, 0.009 * k, 0.007 * k, 0.006 * k, 0x1b120d)
  for (const s of [-1, 1]) {
    w.ball(t + s * 0.045 * k, y + 0.262 * k, v, 0.022 * k, 0.022 * k, 0.013 * k, fur)
    w.ball(t + s * 0.023 * k, y + 0.228 * k, v + 0.055 * k, 0.007 * k, 0.007 * k, 0.005 * k, 0x1b120d)
    w.ball(t + s * 0.082 * k, y + 0.115 * k, v + 0.02 * k, 0.024 * k, 0.052 * k, 0.026 * k, fur, -0.5, -s * 0.5)
    w.ball(t + s * 0.052 * k, y + 0.028 * k, v + 0.062 * k, 0.029 * k, 0.028 * k, 0.056 * k, fur)
    w.ball(t + s * 0.052 * k, y + 0.03 * k, v + 0.115 * k, 0.018 * k, 0.018 * k, 0.005 * k, pale)
  }
}
function matryoshka(w, t, y, v, k) {
  const ring = [[0, 0.028], [0.02, 0.042], [0.06, 0.047], [0.092, 0.036], [0.105, 0.029], [0.13, 0.033], [0.152, 0.022], [0.16, 0.002]].reverse()
  w.cloth(w.crop('matryoshka'), ring.map(([h, r]) => Array.from({ length: 9 }, (_, i) => {
    const a = -1.75 + i * 3.5 / 8
    return [t + r * k * Math.sin(a), y + h * k, v + r * k * Math.cos(a)]
  })), bright(1.08))
}
// A red rubber ball with a cream band round it.
export function rubberBall(w, t, y, v, r = 0.079) {
  w.ball(t, y + r, v, r, r, r, 0xc8403a)
  w.rod(t, y + r, v, r * 1.008, r * 0.25, 0xf4e3a2, 0, 0.35)
}
// Everything laid by `lay` can be taken off its shelf, from the side it faces.
// The size is given along the shelf, up, and out into the room.
const sell = (kit, w, id, t, y, v, size, lay) => offered(kit, id, w.at(t, y, v), size, lay, { angle: faces(w) })
function truck(w, t, y, v, k, cab = 0x3f7f5c, body = 0xd9a93a) {
  w.box(t, y + 0.045 * k, v, 0.27 * k, 0.018 * k, 0.09 * k, 0x2b2e34)
  w.box(t + 0.045 * k, y + 0.088 * k, v, 0.165 * k, 0.066 * k, 0.105 * k, body)
  w.box(t + 0.045 * k, y + 0.123 * k, v, 0.14 * k, 0.006 * k, 0.082 * k, 0x8a6a2a)
  w.box(t - 0.09 * k, y + 0.092 * k, v, 0.072 * k, 0.082 * k, 0.096 * k, cab)
  w.box(t - 0.093 * k, y + 0.108 * k, v, 0.07 * k, 0.034 * k, 0.1 * k, 0xbcdce8)
  w.box(t - 0.142 * k, y + 0.07 * k, v, 0.036 * k, 0.038 * k, 0.088 * k, cab)
  for (const a of [-0.105, 0.03, 0.095]) for (const s of [-1, 1]) {
    w.rod(t + a * k, y + 0.029 * k, v + s * 0.048 * k, 0.029 * k, 0.018 * k, 0x1d1f23, Math.PI / 2)
    w.rod(t + a * k, y + 0.029 * k, v + s * 0.053 * k, 0.012 * k, 0.018 * k, 0xd9dcdc, Math.PI / 2)
  }
}
function doll(w, t, y, v, k, dress = 0xe07fae, hair = 0xd9a63f) {
  for (const [h, r] of [[0.02, 0.07], [0.05, 0.06], [0.08, 0.048], [0.11, 0.034]]) w.rod(t, y + (h + 0.05) * k, v, r * k, 0.032 * k, dress)
  for (const s of [-1, 1]) {
    w.rod(t + s * 0.022 * k, y + 0.03 * k, v, 0.012 * k, 0.06 * k, 0xffdcc0)
    w.ball(t + s * 0.05 * k, y + 0.14 * k, v + 0.01, 0.012 * k, 0.04 * k, 0.012 * k, 0xffdcc0, 0, s * 0.6)
    w.ball(t + s * 0.052 * k, y + 0.235 * k, v, 0.021 * k, 0.035 * k, 0.02 * k, hair)
  }
  w.ball(t, y + 0.225 * k, v - 0.006, 0.05 * k, 0.05 * k, 0.046 * k, hair)
  w.ball(t, y + 0.217 * k, v + 0.006, 0.043 * k, 0.046 * k, 0.045 * k, 0xffdcc0)
  w.art('face', t, y + 0.215 * k, v + 0.053 * k, 0.062 * k, 0.062 * k, bright(1.02))
}
function bucket(w, t, y, v, _, color) {
  w.rod(t, y + 0.07, v, 0.062, 0.14, color)
  w.rod(t, y + 0.142, v, 0.068, 0.012, color)
  w.rod(t, y + 0.146, v, 0.056, 0.008, 0xd9b36a)
  w.box(t + 0.03, y + 0.2, v, 0.012, 0.14, 0.008, 0xf0c23a, 0, 0.2)
  w.ball(t + 0.045, y + 0.28, v, 0.024, 0.036, 0.008, 0xf0c23a, 0, 0.2)
}

const toysOnWall = {
  bear: [bear, .214, .287, .207], doll: [doll, .14, .276, .11],
  truck: [truck, .3, .135, .125], rings: [pyramid, .126, .26, .126],
  nest: [matryoshka, .094, .16, .094], pail: [bucket, .139, .31, .14],
}
function toyWall(kit) {
  const w = against(kit, toys.left, toys.front, 1, 0), long = toys.back - toys.front, deep = toys.right - toys.left
  const levels = [0.09, 0.52, 0.92, 1.29, 1.64]
  w.box(long / 2, 0.98, 0.01, long, 1.96, 0.02, white)
  for (const t of [0.012, long / 3, 2 * long / 3, long - 0.012]) w.box(t, 0.98, deep / 2, 0.024, 1.96, deep - 0.02, birch)
  for (const y of [...levels, 1.97]) w.box(long / 2, y - 0.012, deep / 2, long, 0.024, deep, birchTop)
  const third = i => [i * long / 3 + 0.05, (i + 1) * long / 3 - 0.05]
  function toy(id, t, y, v, k = 1) {
    const { kind, color, accent } = presents[id]
    const [draw, width, height, depth] = toysOnWall[kind]
    sell(kit, w, id, t, y, v, [width * k, height * k, depth * k], () => draw(w, t, y, v, k, color, accent))
  }
  // Bottom shelf: buckets, balls and lorries.
  spread(...third(0), 4, (t, i) => toy(['pail-red', 'pail-blue', 'pail-green', 'pail-orange'][i], t, .09, .22))
  spread(...third(1), 4, t => sell(kit, w, 'myach', t, 0.09, 0.22, [0.16, 0.16, 0.16], () => rubberBall(w, t, 0.09, 0.22)))
  spread(...third(2), 2, (t, i) => toy(i ? 'truck-blue' : 'truck-green', t, .09, .2, 1.4))
  // Roly-polies and nesting dolls, then pyramids, blocks and humming tops.
  spread(...third(0), 5, (t, i) => sell(kit, w, 'nevalyashka', t, 0.52, 0.2 + 0.05 * (i % 2), [0.15, 0.2, 0.15], () => rolyPoly(w, t, 0.52, 0.2 + 0.05 * (i % 2), [0.86, 0.8, 0.88, 0.8, 0.84][i])))
  spread(...third(1), 6, (t, i) => toy('matryoshka', t, .52, .24, 1.75 - i * .22))
  const top = (t, y, k) => sell(kit, w, 'yula', t, y, 0.22, [0.19 * k, 0.22 * k, 0.19 * k], () => humTop(w, t, y, 0.22, k))
  spread(...third(2), 3, (t, i) => i === 1 ? top(t, 0.52, 0.92) : toy('pyramid', t, .52, .22, 1.12))
  // One row, so taking a letter out never leaves another hovering.
  const letters = Object.keys(blocks)
  spread(...third(0), letters.length, (t, i) => {
    const id = letters[i]
    sell(kit, w, id, t, .92, .24, [.072, .072, .072], () => {
      w.box(t, .956, .24, .072, .072, .072, blocks[id].color)
      w.art('letter' + i, t, .956, .277, .071, .071, bright(1.05))
    })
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
      const { title, color } = boxes[id]
      // Pull identical boxes from the top. Each target goes down to the
      // shelf, so aiming at a lower copy still takes the upper one first.
      for (let k = flat ? 2 : 0; k >= 0; k--) {
        const top = y + h * k
        sell(kit, w, id, t, y, .21, [a, h * (k + 1), depth], () => {
          w.box(t, top + h / 2, .21, a, h, depth, color)
          w.art(title, t, top + h / 2, .211 + depth / 2, a, h, bright(1.02))
        })
      }
    })
  }
  // The big ones live on top, with plastic snow sliders leaning behind them.
  toy('teddy', .5, 1.985, .2, 1.55)
  toy('teddy-cream', 2.5, 1.985, .2, 1.45)
  for (const t of [1.05, 1.95]) {
    for (const [k, c] of [0x3c78c8, 0xf0a23a, 0xd42a3c].entries()) {
      const u = t + (k - 1) * 0.11, v = 0.085 + 0.022 * k
      sell(kit, w, discId, u, 1.985 + .01 * k, v, [.366, .55, .018], () => {
        w.ball(u, 2.185 + 0.01 * k, v, 0.183, 0.2, 0.009, c)
        w.box(u, 2.41 + 0.01 * k, v, 0.07, 0.07, 0.006, c)
        for (const s of [-1, 1]) w.box(u + 0.045 * s, 2.485 + 0.01 * k, v, 0.016, 0.1, 0.006, c)
        w.box(u, 2.53 + 0.01 * k, v, 0.106, 0.016, 0.006, c)
      })
    }
  }
  for (const [i, t] of [0.48, 1.48, 2.5].entries()) for (let j = 1; j < 5; j++) w.art('price', t + 0.12 * ((i + j) % 3 - 1), levels[j] - 0.018, deep + 0.002, 0.05, 0.026)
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
      else pair(w, t, 0.28, 0.26, [0x8f8d88, 0xf0ece0, 0x6b6a68][i % 3], 0x3a3a3c, { out: true, k: 0.72, boot: 0.15 })
      if (nd < 0) pair(w, t, 0.6, 0.1, [0x7d5234, 0x24262c, 0xa52a34, 0x7a4f86][i % 4], 0x3a2a1c, { out: true, k: 0.62 })
      else pair(w, t, 0.6, 0.1, [0xf0c23a, 0xd8443c, 0x4f9a63, 0x2f75b8, 0xe07fae][i % 5], 0xf6f2e6, { out: true, k: 0.62, boot: 0.13 })
    })
    for (let i = 0; i < 4; i++) w.art('price', 0.25 + i * 0.46, 0.262, 0.375, 0.05, 0.026)
    yield
  }
  // Booties for the very smallest, in a glass dish of their own.
  const w = against(kit, left, mid, 0, -1)
  w.box(long / 2, 0.8, 0, long - 0.3, 0.022, 0.19, birchTop)
  for (const t of [0.3, long - 0.3]) w.box(t, 0.7, 0, 0.04, 0.18, 0.12, white)
  spread(0.22, long - 0.22, 8, (t, i) => pair(w, t, 0.81, 0, [0xf4b6c4, 0xf6f2e6, 0xbfe0ee, 0xf6e2a0][i % 4], 0xf6f2e6, { out: true, k: 0.36, boot: 0.03 }))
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
  w.rod(2.78, 0.99, 0.4, 0.06, 0.13, 0xd9ecec)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.034
    const x = 2.78 + 1.7 * r * Math.sin(a), y = 1.13 + 0.014 * (i % 3), v = 0.4 + 1.7 * r * Math.cos(a)
    sell(kit, w, 'ledenets', x, y - 0.045, v, [0.045, 0.07, 0.045], () => {
      w.rod(2.78 + r * Math.sin(a), 1.06, 0.4 + r * Math.cos(a), 0.0025, 0.12, 0xf6f2e6, 0.2 * Math.cos(a), -0.2 * Math.sin(a))
      w.ball(x, y, v, 0.0175, 0.0175, 0.0175, cycle([0xe0457f, 0xf0c23a, 0x4f9a63, 0xe58b3a, 0xd8443c], i))
    })
  }
  // Soap bubbles, for the walk home.
  w.box(3.0, 0.932, 0.38, 0.17, 0.018, 0.14, 0xb98f62)
  for (let i = 0; i < 6; i++) {
    const x = 2.947 + 0.053 * (i % 3), v = 0.415 - 0.062 * (i / 3 | 0)
    sell(kit, w, 'puzyri', x, 0.941, v, [0.05, 0.13, 0.05], () => {
      const paint = [0x4fb3e0, 0xe07fae, 0x7fc06a][i % 3]
      w.rod(x, 0.98, v, 0.022, 0.078, paint)
      w.rod(x, 0.978, v, 0.0226, 0.04, 0xf6f3e6)
      w.rod(x, 1.03, v, 0.0165, 0.022, 0xf0c23a)
      w.rod(x, 1.047, v, 0.006, 0.014, 0xe8453a)
    })
  }
  for (let k = 0; k < 3; k++) w.art('pattern' + k % 2, 0.12 + 0.12 * k, 0.6, deep - 0.01 + 0.001 * k, 0.17, 0.24)
  shopkeeper(kit, print, { position: seller, skin: 0xffcfab, hair: 0xb98548, apron: 0x5c8fbe, shirt: 0xf6e3e6 })
}
function corner(kit) {
  const { box, print, sheet, cylinder } = kit
  {
    // Ice cream by the door, with water and buns on the lid.
    const w = against(kit, ice.left, ice.front, 1, 0), long = ice.back - ice.front, deep = ice.right
    w.box(long / 2, 0.42, deep / 2, long, 0.8, deep, bright(1.18))
    w.box(long / 2, 0.84, deep / 2, long + 0.02, 0.05, deep + 0.02, 0x4a9ad0)
    w.box(long / 2, 0.868, deep / 2, long - 0.1, 0.008, deep - 0.12, 0xcfe6ee)
    w.art('ice', long / 2, 0.52, deep + 0.004, 0.86, 0.315)
    for (let i = 0; i < 8; i++) {
      const t = 0.1 + (i % 4) * 0.09, v = 0.12 + (i >> 2) * 0.1
      sell(kit, w, 'istochnik', t, 0.875, v, [0.075, 0.22, 0.075], () => {
        w.rod(t, 0.965, v, 0.033, 0.18, 0xa9d5ea)
        w.rod(t, 0.96, v, 0.034, 0.06, 0x3f86c0)
        w.rod(t, 1.075, v, 0.013, 0.03, 0x2f66a8)
      })
    }
    w.box(0.76, 0.882, 0.24, 0.42, 0.018, 0.32, 0xb98f62)
    for (let i = 0; i < 9; i++) {
      const t = 0.62 + (i % 3) * 0.13, v = 0.14 + (i / 3 | 0) * 0.095
      sell(kit, w, 'bulochka', t, 0.89, v, [0.11, 0.06, 0.085], () => w.ball(t, 0.915, v, 0.052, 0.032, 0.04, [0xc77a30, 0xdc9a4a, 0xb8662a][i % 3]))
    }
    // The picture on the front is what is inside, and there is always another.
    kit.shop.offer('stakan', ...w.at(long / 2, 0.37, deep), [0.84, 0.3, 0.06], { refill: 1.5, angle: faces(w) })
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
