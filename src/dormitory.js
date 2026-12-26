import * as T from 'three'
import { windowAspect } from './windowShadows.js'
import { away } from './sheet.js'
import { painter } from './hospital.js'
import { paving } from './paving.js'
import {
  balconies, benches, byFront, canopy, columnAt, columns, dormitoryId, front, kiosk, levels, lobby, porches, side as depth, stairs, turnOfFront,
} from './ladozhskayaPlan.js'

// The dormitory at 5 Ladozhskaya: five storeys of pale silicate brick. The west wall and the gable
// follow DomoPhoto 186309 of July 2020, the side at the lane the street views of 2019.
const { PI, sin, cos, min } = Math
const { sill, storey, window: [wide, tall], eaves } = levels
const floorAt = k => .52 + storey * k
const recess = .13, plinth = .3
const concrete = 0x9a968b, dark = 0x2d2b29, pale = 0xb7b3a4

// A metre and a half of pale brick, six stretchers by twenty courses. The joints are dark, and some
// bricks came out of the kiln pink or grey.
const brickTile = 1.5
export function dormitoryBricks(surface) {
  return away(surface, 'dormitoryBricks')(512, 512, (c, w, h) => {
    const { random, rect, blot } = painter(c, 186309)
    rect(0, 0, w, h, '#7b7266')
    const rows = 20, cols = 6, bw = w / cols, bh = h / rows
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const kiln = random(), tone = random() * 16, x = (i + j % 2 / 2) * bw
      const [r, g, b] = kiln < .1 ? [224, 201, 182] : kiln < .22 ? [214, 206, 192] : [240, 228, 211]
      for (const u of x + bw > w ? [x, x - w] : [x]) {
        rect(u + 1.6, j * bh + 1.7, bw - 3.2, bh - 3.6, `rgb(${r - tone | 0},${g - tone | 0},${b - tone | 0})`)
        rect(u + 1.6, (j + 1) * bh - 3.4, bw - 3.2, 1.5, '#54493a70')
        if (random() < .2) rect(u + 3 + random() * bw * .6, j * bh + 3 + random() * 9, 4 + random() * 18, 2 + random() * 5, '#8b7a6248')
      }
    }
    for (let i = 0; i < 16; i++) blot(random() * w, random() * h, 20 + random() * 60, 8 + random() * 20, '#5c503809')
    for (let i = 0; i < 4200; i++) rect(random() * w, random() * h, 1 + random() * 2, 1, random() < .55 ? '#3f34282a' : '#fffbe824')
  })
}

const size = 1024
const row = (y, h, sizes) => { let x = 0; return Object.fromEntries(sizes.map(([name, w]) => { const tile = [x, y, w, h]; x += w + 2; return [name, tile] })) }
const tiles = {
  ...row(574, 220, [['narrow', 126], ['narrower', 126], ['boarded', 126], ['stair', 130], ['high', 176], ['higher', 176], ['balcony', 84]]),
  ...row(798, 222, [['shop', 240], ['green', 238], ['door', 100], ['lemonade', 130], ['kvass', 130]]),
  plate: [852, 798, 168, 58], notices: [852, 860, 168, 100], fascia: [852, 964, 168, 56],
}
const glazing = i => [i % 5 * 204, (i / 5 | 0) * 191, 202, 189]
const corners = ([l, r, lo, hi]) => [l, lo, r, lo, r, hi, l, hi]
const part = ([x, y, w, h]) => corners([(x + 1) / size, (x + w - 1) / size, 1 - (y + h - 1) / size, 1 - (y + 1) / size])

export function dormitoryArt(surface) {
  return away(surface, 'dormitoryArt')(size, size, c => {
    const { random, rect, blot } = painter(c, 1974)
    const pane = (x, y, w, h, curtain) => {
      const g = c.createLinearGradient(0, y, 0, y + h), sky = random()
      for (const [t, colour] of sky < .3 ? [[0, '#6d8296'], [.6, '#4c5a5c'], [1, '#2c3632']] : sky < .7 ? [[0, '#333d42'], [.5, '#2b3433'], [1, '#242b26']] : [[0, '#4a5a62'], [1, '#262e2b']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      for (let i = 0; i < 9; i++) blot(x + w * (.2 + .6 * random()), y + h * (.45 + .5 * random()), w * .14 * random() + 2, 4 + 8 * random(), i % 2 ? '#51624b40' : '#141a1760')
      if (curtain) {
        const [shade, reach] = curtain
        for (let u = 0; u < w * reach; u += 3 + 4 * random()) rect(x + u, y, min(3 + 2 * random(), x + w - x - u), h, shade)
      }
      rect(x, y, w, 5, '#0f131480')
      rect(x, y, 3, h, '#0f131450')
    }
    // Sashes as shares of the width, and a bar across at a share of the height.
    const sashes = ([x, y, w, h], frame, shade, thick, split, bar, curtain) => {
      rect(x, y, w, h, shade)
      rect(x + 3, y + 3, w - 6, h - 6, frame)
      let from = 0
      split.forEach((share, i) => {
        const l = x + 6 + from * (w - 12), r = l + share * (w - 12), hang = curtain && (curtain[2] === undefined || curtain[2] === i) ? curtain : null
        from += share
        rect(l + 1, y + 6, r - l - 2, h - 12, shade)
        rect(l + 2, y + 7, r - l - 4, h - 14, frame)
        if (bar && bar[1] !== i) {
          const cut = y + h * bar[0]
          pane(l + thick, y + 6 + thick, r - l - 2 * thick, cut - y - 6 - 1.5 * thick, hang)
          pane(l + thick, cut + thick / 2, r - l - 2 * thick, y + h - 6 - cut - 1.5 * thick, hang)
        } else pane(l + thick, y + 6 + thick, r - l - 2 * thick, h - 12 - 2 * thick, hang)
      })
      rect(x, y, w, 7, '#0000004a')
    }
    const wood = [['#5b4638', '#33261e'], ['#8b7f70', '#4a4137'], ['#d8d2c2', '#7f786a'], ['#6f5a44', '#3b2f25']], plastic = ['#eef0ee', '#a4a9a8']
    const veil = '#dcd9cfb0', print = '#b98f78a0', ochre = '#b79a62a8', blue = '#7d93a6a0'
    // Old timber with a narrow leaf and a small pane for airing, then plastic frames.
    for (const [i, [paint, split, bar, curtain, thick]] of [
      [wood[0], [.33, .34, .33], null, [veil, .5]], [wood[0], [.33, .34, .33], [.3, 1], null], [wood[1], [.33, .34, .33], null, [ochre, .8, 0]], [wood[2], [.33, .34, .33], [.3, 2], [veil, .6]], [wood[3], [.5, .5], [.28], null],
      [wood[2], [.36, .64], [.3, 1], [print, .7, 1]], [wood[1], [.33, .34, .33], [.32, 0], [blue, .7, 2]],
      [plastic, [.38, .62], null, [veil, .9, 1], 13], [plastic, [.62, .38], null, [ochre, .4, 0], 13], [plastic, [.33, .34, .33], null, [veil, .5], 12], [plastic, [.5, .5], null, null, 13], [plastic, [.38, .62], null, [print, .5, 0], 13],
      [wood[0], [.36, .64], [.3, 0], [veil, .9, 1]], [wood[2], [.33, .34, .33], null, null], [wood[3], [.33, .34, .33], [.3, 1], [veil, .4]],
    ].entries()) sashes(glazing(i), ...paint, thick ?? 9, split, bar, curtain)
    sashes(tiles.narrow, ...wood[0], 10, [1], [.36], null)
    sashes(tiles.narrower, ...wood[3], 10, [1], [.34], [veil, .7])
    sashes(tiles.stair, ...wood[1], 9, [.5, .5], [.32], null)
    sashes(tiles.high, ...wood[1], 9, [.33, .34, .33], [.3], [veil, .5])
    sashes(tiles.higher, ...plastic, 11, [.4, .6], [.3], [veil, .7])
    sashes(tiles.shop, ...plastic, 12, [.34, .33, .33], [.28], [ochre, .3, 0])
    {
      const [x, y, w, h] = tiles.boarded
      rect(x, y, w, h, '#4a463f')
      rect(x + 6, y + 6, w - 12, h - 12, '#8d897f')
      for (let i = 0; i < 26; i++) blot(x + 16 + random() * (w - 32), y + 16 + random() * (h - 32), 6 + random() * 18, 4 + random() * 26, i % 2 ? '#6f6b6230' : '#a9a49830')
    }
    {
      // The balcony door: glass above a wooden panel.
      const [x, y, w, h] = tiles.balcony
      rect(x, y, w, h, '#6c6459')
      rect(x + 3, y + 3, w - 6, h - 6, '#cfc9ba')
      pane(x + 15, y + 15, w - 30, h * .6, [veil, .8])
      rect(x + 14, y + h * .7, w - 28, h * .24, '#a7a090')
      rect(x + 17, y + h * .7 + 3, w - 34, h * .24 - 6, '#c3bcab')
    }
    {
      const [x, y, w, h] = tiles.green
      rect(x, y, w, h, '#6f9a7d')
      for (let i = 0; i < 17; i++) {
        rect(x + i * w / 17, y, w / 17 - 1, h, ['#7eab8c', '#76a184', '#86b293', '#719b7e'][random() * 4 | 0])
        rect(x + (i + 1) * w / 17 - 1.5, y, 1.5, h, '#48655380')
      }
      for (let i = 0; i < 90; i++) rect(x + random() * w, y + random() * h, 1 + 2 * random(), 4 + 18 * random(), random() < .4 ? '#8d8f7e3c' : '#22302640')
      rect(x, y + h - 26, w, 26, '#3b3a3240')
    }
    {
      const [x, y, w, h] = tiles.door
      rect(x, y, w, h, '#2f211a')
      rect(x + 4, y + 4, w - 8, h - 4, '#6b4532')
      for (const [t, q] of [[.08, .36], [.52, .38]]) { rect(x + 16, y + h * t, w - 32, h * q, '#4a2e20'); rect(x + 19, y + h * t + 3, w - 38, h * q - 6, '#744c38') }
      for (let i = 0; i < 40; i++) rect(x + random() * w, y + random() * h, 1, 6 + 20 * random(), '#2f1e1640')
      rect(x + 10, y + h * .47, 6, 18, '#b0a894')
    }
    const words = (text, x, y, height, colour, width) => {
      c.font = 'bold ' + height + 'px Arial'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = colour
      c.fillText(text, x, y, width)
    }
    {
      // Two faded posters without any maker's name.
      const [x, y, w, h] = tiles.lemonade
      rect(x, y, w, h, '#e9e4c6')
      rect(x, y, w, 46, '#c9a63f')
      words('ЛИМОНАД', x + w / 2, y + 24, 24, '#f6f1dc', w - 14)
      for (const [u, tint] of [[.27, '#d8c04c'], [.52, '#c97a3a'], [.76, '#83a14c']]) {
        rect(x + w * u - 13, y + 104, 26, 98, tint)
        rect(x + w * u - 5, y + 70, 10, 38, tint)
        rect(x + w * u - 6, y + 64, 12, 8, '#8d8b80')
        rect(x + w * u - 13, y + 132, 26, 30, '#f1ecd6')
        rect(x + w * u - 10, y + 106, 4, 92, '#ffffff50')
      }
      rect(x, y + h - 14, w, 14, '#a5b77c')
    }
    {
      const [x, y, w, h] = tiles.kvass
      rect(x, y, w, h, '#8f6148')
      rect(x + 7, y + 7, w - 14, h - 14, '#a87c5a')
      words('КВАС', x + w / 2, y + 40, 36, '#f3e3b8', w - 20)
      rect(x + 36, y + 80, 58, 104, '#e2b45a')
      rect(x + 36, y + 80, 58, 22, '#f7eed8')
      rect(x + 94, y + 104, 16, 8, '#e8c27a')
      rect(x + 104, y + 104, 8, 50, '#e8c27a')
      rect(x + 94, y + 146, 16, 8, '#e8c27a')
      rect(x + 42, y + 104, 7, 74, '#fff2c050')
    }
    {
      const [x, y, w, h] = tiles.plate
      rect(x, y, w, h, '#f2f3ef')
      rect(x + 2, y + 2, w - 4, h - 4, '#3b5b9c')
      rect(x + 4, y + 4, w - 8, h - 8, '#f2f3ef')
      words('улица', x + 60, y + 18, 13, '#33508c')
      words('Ладожская', x + 60, y + 37, 18, '#33508c', 104)
      words('5', x + 142, y + 31, 40, '#33508c')
    }
    {
      const [x, y, w, h] = tiles.notices
      rect(x, y, w, h, '#6a5a45')
      rect(x + 5, y + 5, w - 10, h - 10, '#8f7f63')
      for (let i = 0; i < 9; i++) {
        const u = x + 10 + i % 5 * 31, v = y + 9 + (i / 5 | 0) * 42
        rect(u, v, 25, 34, ['#efece0', '#e4e0c8', '#f4f2ea', '#dfd3a8'][i * 7 % 4])
        for (let j = 0; j < 6; j++) rect(u + 3, v + 5 + j * 4.5, 12 + random() * 7, 1.4, '#55565680')
      }
    }
    {
      const [x, y, w, h] = tiles.fascia
      rect(x, y, w, h, '#a19b8b')
      for (let i = 0; i < 120; i++) rect(x + random() * w, y, 1 + 3 * random(), h * (.2 + .8 * random()), random() < .5 ? '#4e463a30' : '#cfc9b830')
      for (let i = 0; i < 12; i++) blot(x + random() * w, y + h * random(), 5 + 12 * random(), 3 + 6 * random(), '#6d4e3630')
      rect(x, y + h - 5, w, 5, '#4a443a90')
    }
  })
}

export function dormitory({ data, H, frame, rod, solid, tops, apron, plants, surface, Batch, scene }) {
  if (!data.buildings.some(([id]) => id === dormitoryId)) return
  const base = H(1217.2, -432.3), L = front, D = depth
  const main = frame(...at(0, 0), turnOfFront)
  function at(u, w) { const [x, z] = byFront(u, w); return [x, base, z] }
  const west = frame(...at(L, -D), turnOfFront + PI)
  const gable = frame(...at(0, -D), turnOfFront + PI / 2), north = frame(...at(L, 0), turnOfFront - PI / 2)
  const brick = new Batch(), art = new Batch(), panes = new Batch(), rooms = [], aspects = []
  let seed = 5 * 39472086
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const quad = ({ local }, l, r, lo, hi, w = 0) => [local(l, lo, w), local(r, lo, w), local(r, hi, w), local(l, hi, w)]
  const masonry = (side, l, r, lo, hi, w = 0, tint = 0xffffff) => brick.face(quad(side, l, r, lo, hi, w), tint, corners([l, r, lo, hi].map(v => v / brickTile)))
  const red = [0x9c5a46, 0x8a4c3c, 0xa8684f]
  // Single red bricks where the pale ones have fallen out.
  const wear = (side, u, y, n, m, share = .6) => {
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) if (random() < share) {
      const l = u + (i + j % 2 / 2) * .25, lo = y + j * .075
      solid.face(quad(side, l + .01, l + .24, lo + .008, lo + .068, .004), red[random() * 3 | 0])
    }
  }

  // A strip of wall with holes, and the brick reveals of every hole.
  function wall(side, l, r, lo, hi, holes = [], tint) {
    const face = (a, b, c, d) => b - a > 1e-3 && d - c > 1e-3 && masonry(side, a, b, c, d, 0, tint)
    let from = l
    for (const [left, right, bottom, top] of [...holes].sort((a, b) => a[0] - b[0])) {
      face(from, left, lo, hi)
      face(left, right, lo, bottom)
      face(left, right, top, hi)
      from = right
    }
    face(from, r, lo, hi)
  }
  // Only the regular rooms and those behind the open balconies are
  // inhabited. The landings, shop and narrow end windows share the sheet.
  const windows = Array.from({ length: 15 }, (_, i) => glazing(i))
  const pick = () => windows[random() * windows.length | 0]
  function light(tile, width, height) {
    const lit = random(), glow = tile === tiles.boarded ? 0 : lit > .56 ? lit : lit * .6
    rooms.push(-.5, .5, glow, .5, .5, glow, .5, -.5, glow, -.5, -.5, glow)
    const aspect = windows.includes(tile) ? windowAspect(width, height) : 0
    aspects.push(aspect, aspect, aspect, aspect)
  }
  function glass(side, [l, r, lo, hi], tile, ledge = true) {
    const { local } = side
    for (const [[u, v, U, V], tint] of [[[l, lo, l, hi], 0xaaa28e], [[r, lo, r, hi], 0xaaa28e], [[l, hi, r, hi], 0x77715f]])
      solid.face([local(u, v, 0), local(U, V, 0), local(U, V, -recess), local(u, v, -recess)], tint)
    panes.face(quad(side, l, r, lo, hi, -recess), 0xffffff, part(tile))
    light(tile, r - l, hi - lo)
    if (!ledge) return
    // Bricks on edge under the window, or a strip of tin.
    const tin = random() < .4, out = tin ? .1 : .07, thick = tin ? .025 : .1, tint = tin ? [0x8e9292, 0xb9bbb6][random() * 2 | 0] : 0xb5a98f
    const a = l - .05, b = r + .05
    solid.face([local(a, lo - thick, out), local(b, lo - thick, out), local(b, lo + .004, out), local(a, lo + .004, out)], tint)
    solid.face([local(a, lo + .004, out), local(b, lo + .004, out), local(b, lo + .02, -recess), local(a, lo + .02, -recess)], tin ? tint : 0xc6bba2)
    solid.face([local(a, lo - thick, 0), local(b, lo - thick, 0), local(b, lo - thick, out), local(a, lo - thick, out)], 0x5e584c)
    solid.face(quad(side, l, r, lo - thick - .16, lo - thick, .003), 0xb9ae97)
  }
  const room = (u, k) => [u - wide / 2, u + wide / 2, sill + storey * k, sill + storey * k + tall]
  const bandTop = k => k < 4 ? 3.5 + storey * k : eaves
  // Whole storeys between two edges, with the usual window in every column.
  function storeys(side, l, r, centres, ground) {
    for (let k = 0; k < 5; k++) {
      const holes = k || !ground ? centres.map(u => [room(u, k), pick()]) : ground
      for (const [hole, tile] of holes) glass(side, hole, tile)
      wall(side, l, r, k ? bandTop(k - 1) : plinth, bandTop(k), holes.map(([hole]) => hole))
    }
  }
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
  const vents = (side, along) => { for (let i = 0; i < columns; i++) solid.face(quad(side, along(i) - .13, along(i) + .13, 15.42, 15.8, .004), 0x24211f) }

  // ----- The side at the lane -----
  const bays = balconies.map(([a, b]) => { const mid = (columnAt(a) + columnAt(b)) / 2; return [mid - 2.55, mid + 2.55] })
  const big = u => [[u - 1.18, u + 1.18, .92, 2.9], tiles.shop], small = u => [[u - .45, u + .45, 1.5, 2.6], tiles.narrow]
  storeys(main, 0, bays[0][0], range(0, 3).map(columnAt))
  storeys(main, bays[0][1], bays[1][0], range(6, 13).map(columnAt), [[room(columnAt(6), 0), pick()], big(columnAt(7)), big(columnAt(8)), big(columnAt(13))])
  storeys(main, bays[1][1], L, range(16, 19).map(columnAt))
  vents(main, columnAt)
  const linen = [0xe6e4dc, 0x8fa3b8, 0xc78f86, 0xd9cfa8, 0x6f7f9a, 0xe9e6e0, 0xa9b49a]
  // Keep the positions and colours of the washing. Peg the cloth to the same
  // short straight segments that carry the weight of each line between hooks.
  function washing(l, r, y) {
    const { local, box } = main
    const height = t => y + 2.02 - .34 * t * (1 - t)
    const line = (u, w) => {
      const t = (u - l) / (r - l), start = Math.floor(8 * t) / 8
      return local(u, height(start) + 8 * (t - start) * (height(start + .125) - height(start)), w)
    }
    for (const w of [-.38, -.72]) {
      for (const x of [l, r]) box(x, y + 2.02, w, .056, .085, .064, 0x544f49)
      for (let i = 0; i < 8; i++) rod(line(l + (r - l) * i / 8, w), line(l + (r - l) * (i + 1) / 8, w), .006, 0x9b9a92)
    }
    for (let u = l + .3 + random(); u < r - .8;) {
      const span = min(r - .075 - u, .35 + .75 * random()), drop = .4 + .7 * random(), w = random() < .5 ? -.38 : -.72
      const skew = .2 * random() - .1, colour = new T.Color(linen[random() * 7 | 0])
      const edge = i => {
        const t = i / 6, x = u + span * t, top = line(x, w)
        const fold = i % 2 ? .038 : -.029
        return [local(x, y + 2.02 - drop * (1 + skew * t), w + fold), top]
      }
      let [a, b] = edge(0)
      for (let i = 1; i <= 6; i++) {
        const [c, d] = edge(i)
        solid.face([a, c, d, b], colour.clone().multiplyScalar(i % 2 ? .89 : 1))
        a = c
        b = d
      }
      for (const x of [u + .04, u + span - .04]) box(x, line(x, w).y - base, w, .026, .087, .04, 0xa98561)
      u += span + .1 + .9 * random()
    }
  }
  const deep = 1.3, inner = frame(...at(0, -deep), turnOfFront)
  for (const [n, [l, r]] of bays.entries()) {
    const low = floorAt(1), high = floorAt(5) - .3, lights = balconies[n].map(i => small(columnAt(i)))
    for (const [hole, tile] of lights) glass(main, hole, tile)
    wall(main, l, r, plinth, low, lights.map(([hole]) => hole))
    masonry(main, l, r, high, eaves)
    const { local, box } = main
    for (const u of [l, r]) brick.face([local(u, low, 0), local(u, low, -deep), local(u, high, -deep), local(u, high, 0)], 0xd9d4c8, corners([0, deep, low, high].map(v => v / brickTile)))
    for (let k = 1; k < 5; k++) {
      const y = floorAt(k), top = y + storey - .2
      // The inner brickwork returns to the glass behind each opening.
      const window = [l + .75, l + 2.35, y + .9, y + 2.35], door = [r - 1.75, r - .95, y + .04, y + 2.2]
      wall(inner, l, r, y, k === 4 ? high : top, [window, door], 0xcfc9bc)
      glass(inner, window, pick(), false)
      glass(inner, door, tiles.balcony, false)
      inner.box(l + 1.55, y + .87, -.02, 1.71, .06, .23, pale)
      inner.box(r - 1.35, y + .02, -.02, .84, .04, .23, 0x8e877d)
      inner.box(r - 1.68, y + .97, -.092, .027, .16, .08, 0x615c51)
      // The slab, then a low wall of brick with a rail on top.
      solid.face(quad(main, l, r, y - .2, y, .04), 0xa8a397)
      solid.face([local(l, y - .2, -deep), local(r, y - .2, -deep), local(r, y - .2, .04), local(l, y - .2, .04)], 0x8c877b)
      solid.face([local(l, y, .04), local(r, y, .04), local(r, y, -deep), local(l, y, -deep)], 0x8f8a7f)
      masonry(main, l, r, y, y + .6)
      solid.face([local(l, y + .6, 0), local(r, y + .6, 0), local(r, y + .6, -.12), local(l, y + .6, -.12)], 0xb2aa97)
      brick.face(quad(main, l, r, y, y + .6, -.12), 0xb9b3a6, corners([l, r, 0, .6].map(v => v / brickTile)))
      const iron = [0x59615c, 0x4e6a78, 0x6b6257, 0x5a5f61][(k + n) % 4]
      for (const h of [.86, 1.1]) rod(local(l, y + h, -.06), local(r, y + h, -.06), .017, iron)
      for (let u = l + .5; u < r; u += 1.02) rod(local(u, y + .58, -.06), local(u, y + 1.1, -.06), .014, iron)
      // Washing on two lines in most of them, or a cupboard and a ladder.
      if ((k * 3 + n * 2) % 4) washing(l, r, y)
      else {
        box(r - .45, y + .85, -deep + .3, .8, 1.7, .5, 0x8a7a63)
        for (const sign of [-1, 1]) {
          box(r - .45 + sign * .193, y + .86, -deep + .56, .374, 1.62, .026, 0x948069)
          box(r - .45 + sign * .05, y + .93, -deep + .59, .025, .12, .04, dark)
        }
        const stile = (x, t) => local(l + x + .08 * t, y + 2.1 * t, -.3 - (deep - .32) * t)
        for (const x of [.25, .6]) rod(stile(x, 0), stile(x, 1), .023, 0xa08c68)
        for (let i = 1; i <= 7; i++) rod(stile(.25, i / 8), stile(.6, i / 8), .018, 0xb09974)
      }
      // Boxes of flowers on the rail of the lower flats.
      if (k < 4 && (k + n) % 2) for (let i = 0; i < 3; i++) {
        const u = l + 1 + i * 1.3
        box(u, y + .7, .07, .7, .16, .17, 0x7c5d46)
        for (let j = 0; j < 5; j++) { const q = local(u - .28 + j * .14, y + .76, .07); plants.meadow.push(q.x, q.y, q.z, .16 + .1 * random()) }
      }
    }
    solid.face([local(l, high, -deep), local(r, high, -deep), local(r, high, 0), local(l, high, 0)], 0x8c877b)
  }

  // ----- The entrance: a deep canopy on two green posts, the green box of the door and a lean-to -----
  {
    const { local, box, lamp } = main, { from, to, deep, low, posts } = canopy, mid = (from + to) / 2, top = low + .44
    const eave = deep + .32
    tops.face([local(from - .32, top, eave), local(to + .32, top, eave), local(to + .32, top + .16, 0), local(from - .32, top + .16, 0)], 0x6a6c60)
    solid.face([local(from, low, deep), local(to, low, deep), local(to, low, 0), local(from, low, 0)], 0x8f8a7d)
    const slant = (a, b, c, d, n) => { for (let i = 0; i < n; i++) { const m = (p, q, t) => p.clone().lerp(q, t); art.face([m(a, b, i / n), m(a, b, (i + 1) / n), m(d, c, (i + 1) / n), m(d, c, i / n)], 0xffffff, part(tiles.fascia)) } }
    slant(local(from, low, deep), local(to, low, deep), local(to + .32, top, eave), local(from - .32, top, eave), 4)
    slant(local(from, low, 0), local(from, low, deep), local(from - .32, top, eave), local(from - .32, top + .16, 0), 2)
    slant(local(to, low, deep), local(to, low, 0), local(to + .32, top + .16, 0), local(to + .32, top, eave), 2)
    // The folded edge returns up both sloping ends to the brick. The
    // thickness of the flashing and post caps is estimated.
    box(mid, top, eave, to - from + .68, .071, .044, 0x686960)
    for (const x of [from - .32, to + .32]) rod(local(x, top, eave), local(x, top + .16, 0), .033, 0x686960)
    for (const [i, u] of posts.entries()) {
      const p = local(u, 0, deep - .1), foot = H(p.x, p.z) - base
      box(u, (foot + low) / 2 - .1, deep - .1, .13, low - foot + .2, .13, 0x7ba786)
      box(u, low - .047, deep - .1, .29, .094, .27, 0x61826c)
      box(u, foot + (i ? .135 : .464), deep - .1, .263, .058, .263, 0x586a5e)
      if (!i) box(u, foot + .16, deep - .1, .46, .56, .46, 0xa39f93)
    }
    // The green porch with its brown door standing open.
    const { from: l, to: r, deep: w, high } = lobby, [a, b] = [l + .75, l + 1.72]
    const board = (pts, u, v) => art.face(pts, 0xffffff, part([tiles.green[0], tiles.green[1], tiles.green[2] * min(1, u / 2.6), tiles.green[3] * v]))
    board(quad(main, l, a, -.3, high, w), a - l, 1)
    board(quad(main, b, r, -.3, high, w), r - b, 1)
    board(quad(main, a, b, 2.06, high, w), b - a, .12)
    board([local(l, -.3, 0), local(l, -.3, w), local(l, high, w), local(l, high, 0)], w, 1)
    board([local(r, -.3, w), local(r, -.3, 0), local(r, high, 0), local(r, high, w)], w, 1)
    solid.face(quad(main, a, b, -.1, 2.06, w - .16), 0x171513)
    for (const x of [a, b]) box(x, 1.096, w - .058, .049, 1.93, .224, 0x57463a)
    box((a + b) / 2, 2.093, w - .058, b - a + .05, .07, .224, 0x6b5443)
    solid.face([local(l, high, 0), local(l, high, w), local(r, high, w), local(r, high, 0)], 0x5c7a66)
    // Keep the open door against the green siding, inside the footprint
    // of the old tread and clear of the walk from the yard.
    const leaf = frame(...at(b - .034, w + .054), turnOfFront + .31)
    leaf.box(.46, 1.105, 0, .92, 1.86, .046, 0x4b3329)
    const uv = part(tiles.door)
    art.face(quad(leaf, 0, .92, .175, 2.035, .025), 0xffffff, [...uv.slice(2, 4), ...uv.slice(0, 2), ...uv.slice(6), ...uv.slice(4, 6)])
    for (const y of [.37, 1.84]) rod(leaf.local(0, y, 0), leaf.local(0, y + .14, 0), .024, dark)
    for (const y of [1, 1.14]) leaf.box(.804, y, .052, .026, .026, .062, pale)
    leaf.box(.804, 1.07, .083, .025, .17, .025, pale)
    box((a + b) / 2, .026, w + .21, 1.3, .208, .82, 0x9c978b)
    box((a + b) / 2, .146, w - .042, b - a, .032, .245, 0x715945)
    art.face(quad(main, l - 1.6, l - .72, 1.15, 1.72, .02), 0xffffff, part(tiles.notices))
    lamp([l - .5, 2.72, .05], [l - .5, 2.86, .5], .7)
    lamp([mid + 1.2, 4.6, .04], [mid + 1.2, 4.95, .9], .8)
    // Concrete under the canopy.
    const slab = [[from, -.02], [from, deep + .2], [to + .2, deep + .2], [to + .2, -.02]].map(([u, v]) => [...byFront(u, v), u / 3, v / 3])
    paving(apron, slab, .098, new T.Color(0xbab4a7), H)

    const { from: s, to: e, deep: out, high: rise } = kiosk
    tops.face([local(s, rise - .12, out), local(e, rise - .12, out), local(e, rise + .26, 0), local(s, rise + .26, 0)], 0x7b8587)
    solid.face(quad(main, s, e, rise - .27, rise - .12, out), 0x5d7684)
    for (const u of [s + .1, e - .1]) rod(local(u, rise - .8, .04), local(u, rise - .16, out - .06), .024, 0x4c5355)
    art.face(quad(main, s + 1.75, s + 2.6, .16, 2.18, .03), 0x9fb0b8, part(tiles.door))
    box(s + 2.17, .04, .5, 1.3, .2, .95, 0x9c978b)
    art.face(quad(main, s + .5, s + 1.45, .75, 2.2, .03), 0xffffff, part(tiles.kvass))
    art.face(quad(main, s + 3.1, s + 4.05, .75, 2.2, .03), 0xffffff, part(tiles.lemonade))
    art.face(quad(main, s + 4.35, s + 5.3, 1.05, 1.75, .03), 0xf2efe2, part(tiles.notices))
    art.face(quad(main, columnAt(13) - .72, columnAt(13) + .12, .98, 2.36, -recess + .015), 0xffffff, part(tiles.lemonade))
  }
  for (const [u, w, turn] of benches) {
    const [x, z] = byFront(u, w), { local, box } = frame(x, H(x, z), z, turnOfFront + turn)
    for (const v of [-.6, .6]) { rod(local(v, -.1, -.14), local(v, .42, -.14), .025, dark); rod(local(v, -.1, .14), local(v, .42, .14), .025, dark) }
    for (const v of [-.13, 0, .13]) box(0, .45, v, 1.55, .04, .115, 0x8a6f52)
  }

  // ----- The west wall, seen from the meadow: u runs from the far end to the lane -----
  {
    const { local, box } = west, along = i => L - columnAt(i)
    const [near, far] = stairs.map(along), half = .66
    const high = u => [[u - wide / 2, u + wide / 2, .95, 2.95], random() < .3 ? tiles.higher : tiles.high]
    storeys(west, 0, far - half, range(15, 19).reverse().map(along))
    storeys(west, far + half, near - half, range(6, 13).reverse().map(along), range(8, 13).reverse().map(i => high(along(i))))
    storeys(west, near + half, L, range(0, 4).reverse().map(along), range(0, 4).reverse().map(along).map((u, i) => i === 4 ? [room(u, 0), tiles.boarded] : [room(u, 0), pick()]))
    vents(west, along)
    for (const [n, u] of [near, far].entries()) {
      let from = plinth
      for (let k = 1; k < 5; k++) {
        const hole = [u - half, u + half, storey * k - .08, storey * k + 2.12]
        glass(west, hole, tiles.stair)
        wall(west, u - half, u + half, from, hole[3], [hole])
        from = hole[3]
      }
      masonry(west, u - half, u + half, from, eaves)
      // The concrete porch: a slab with weeds on it and one side wall. The door is long gone.
      const { from: a, to: b, deep, high: head } = porches[n], l = L - b, r = L - a
      box((l + r) / 2, head + .11, deep / 2, r - l, .22, deep + .24, 0x99958a)
      tops.roof.awning(local, (l + r) / 2, head + .221, deep / 2, r - l, deep + .24)
      box(r - .12, head / 2 - .2, deep / 2, .24, head + .4, deep, concrete)
      box(l + .12, head / 2 - .2, deep / 2, .24, head + .4, deep, 0x8d897e)
      solid.face(quad(west, l + .24, r - .24, -.3, head, .02), 0x1b1917)
      solid.face(quad(west, l + .24, r - 1.9, -.3, head, deep - .05), 0x8f8a7e)
      box((l + r) / 2, -.12, deep + .2, r - l, .3, .5, 0x8a867b)
      for (let i = 0; i < 26; i++) {
        const q = local(l + (r - l) * random(), head + .2, deep * random() + .1)
        plants.meadow.push(q.x, q.y, q.z, .22 + .4 * random())
      }
      // The gas pipe climbs round every stair window.
    }
    const gas = 2.86
    const pipe = (...points) => { for (let i = 1; i < points.length; i++) rod(local(...points[i - 1], .11), local(...points[i], .11), .034, pale) }
    pipe([0, gas], [far - 1.1, gas], [far - 1.1, gas - .22], [far + 1.1, gas - .22], [far + 1.1, gas], [near - 1.1, gas], [near - 1.1, gas - .22], [near + 1.1, gas - .22], [near + 1.1, gas], [L, gas])
    for (let u = 1.2; u < L; u += 3.35) box(u, gas, .05, .04, .1, .14, 0x5d584e)
    for (const u of [L - .5, along(2) + 1.68, along(7) + 1.7, along(11) + 1.66, along(17) + 1.7]) rod(local(u, 1.6 + random(), .015), local(u, eaves, .015), .009, 0xd7d5cc)
    wear(west, L - .9, .5, 3, 9, .4)
  }

  // ----- The gable at the lane, and the one behind -----
  {
    const { local, box, lamp } = gable, middle = .54 * D
    for (const [side, u] of [[gable, middle], [north, D - middle]]) {
      let from = plinth
      for (let k = 0; k < 5; k++) {
        const hole = [u - .475, u + .475, .72 + storey * k, .72 + storey * k + 1.62], to = k < 4 ? hole[3] + .6 : eaves
        glass(side, hole, k ? k % 2 ? tiles.narrow : tiles.narrower : tiles.boarded)
        wall(side, 0, D, from, to, [hole])
        from = to
      }
    }
    // Slack black cables at the second floor and the gas pipe below them.
    let last
    for (let i = 0; i <= 24; i++) {
      const p = local(.1 + (D - .2) * i / 24, 6.02 - .02 * i / 2 - .07 * Math.abs(sin(i * 1.13)) + .05 * cos(i * .5), .05)
      if (last) { rod(last, p, .024, 0x1f1f20); if (i % 3) rod(last.clone().setY(last.y - .05), p.clone().setY(p.y - .07), .012, 0x26262a) }
      last = p
    }
    rod(local(0, 2.8, .1), local(D, 2.74, .1), .04, 0xa39f92)
    for (let u = .8; u < D; u += 2.9) box(u, 2.77, .05, .045, .12, .14, 0x5d584e)
    lamp([D * .82, 4.75, .04], [D * .82, 5.25, .82], .86)
    art.face(quad(gable, D - 1.75, D - .62, 1.72, 2.12, .02), 0xffffff, part(tiles.plate))
    wear(gable, .06, 2.05, 2, 9, .7)
    wear(gable, middle + 1, .5, 1, 14, .6)
    for (let i = 0; i < 9; i++) wear(gable, 1 + 12 * random(), eaves - .24 - .5 * random(), 2, 1, .7)
    // Places where fixings were torn out.
    for (const [u, y, w, h] of [[1.2, 7.3, .3, .34], [7.9, 15.3, .34, .3], [.7, 12.5, .22, .24], [1, 3.9, .18, .3], [6.1, 8.4, .1, .16]])
      for (let i = 0; i < 4; i++) { const a = u + w * random(), b = y + h * random(); solid.face(quad(gable, a, a + .14 * random() + .05, b, b + .07, .005), 0x57504a) }
  }

  // Foundation, coping and roof.
  for (const [side, long] of [[main, L], [west, L], [gable, D], [north, D]]) {
    solid.face(quad(side, 0, long, -1.1, plinth, .012), 0x86827a)
    side.box(long / 2, eaves + .09, -.12, long + .16, .24, .42, 0x65625c)
    for (let i = 0; i < 12; i++) wear(side, long * random(), eaves - .1, 3, 1, .5)
  }
  tops.face([[0, 0], [L, 0], [L, -D], [0, -D]].map(([u, w]) => main.local(u, eaves + .05, w)), 0x4f504e)
  for (const u of [L * .17, L * .41, L * .66, L * .88]) {
    main.box(u, eaves + .5, -4.6, 1.5, .95, .9, 0xa89f8c)
    main.box(u, eaves + 1.02, -4.6, 1.75, .1, 1.1, 0x63625f)
  }
  // Aerials on the roof, dishes by the windows.
  for (const [u, w, h] of [[1, -13.6, 1.7], [20, -7, 2.6], [37, -5.5, 2.2], [55, -8, 2.9]]) {
    rod(main.local(u, eaves, w), main.local(u, eaves + h, w), .02, 0x8b8d8c)
    for (let i = 0; i < 5; i++) rod(main.local(u - .4 + i * .2, eaves + h - .1, w - .3 + .05 * i), main.local(u - .4 + i * .2, eaves + h - .1, w + .3 - .05 * i), .008, 0x9a9c9a)
    rod(main.local(u - .45, eaves + h - .1, w), main.local(u + .45, eaves + h - .1, w), .01, 0x9a9c9a)
  }
  const dish = (side, u, y) => {
    const hub = side.local(u, y, .42), n = 10, rim = Array.from({ length: n }, (_, i) => side.local(u + .32 * cos(i * 2 * PI / n) - .1, y + .34 * sin(i * 2 * PI / n), .34 - .12 * sin(i * 2 * PI / n) + .1 * cos(i * 2 * PI / n)))
    for (let i = 0; i < n; i++) solid.face([hub.clone().lerp(side.local(u, y, .1), .5), rim[i], rim[(i + 1) % n]], 0xc4c5c1, null, [0, 1, 2])
    rod(side.local(u, y - .1, 0), side.local(u, y - .02, .24), .02, dark)
    rod(side.local(u - .05, y - .3, .28), side.local(u - .06, y - .06, .68), .012, 0x7c7e7d)
  }
  for (const [i, k] of [[2, 3], [7, 2], [11, 4], [18, 1]]) dish(main, columnAt(i) + 1.15, sill + storey * k + .5)
  for (const [i, k] of [[1, 2], [9, 3], [12, 1], [17, 4]]) dish(west, L - columnAt(i) + 1.15, sill + storey * k + .4)

  brick.finish(scene, dormitoryBricks(surface), {}, true).name = 'dormitory brick'
  const sheet = dormitoryArt(surface)
  art.finish(scene, sheet).name = 'dormitory details'
  const glassware = panes.finish(scene, sheet)
  glassware.name = 'dormitory windows'
  glassware.geometry.setAttribute('room', new T.Float32BufferAttribute(rooms, 3))
  glassware.geometry.setAttribute('roomAspect', new T.Float32BufferAttribute(aspects, 1))
  glassware.material.userData.homeWindows = 'house'
}
