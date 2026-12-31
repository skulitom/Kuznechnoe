import * as T from 'three'
import { atOnce } from './frameBudget.js'
import { bottleGlass, packages, packet, turned, wrappedBox } from './packShapes.js'
import { classicDisplays } from './classicRange.js'
import { classicStock, jar, lid } from './classicShelves.js'
import { dipFinish, displays, juiceLid } from './marketRange.js'
import { groceryPrint } from './marketPrint.js'
import { stall } from './wares.js'

// Metres. y=0 at the shelf, local +z looks out into the aisle.
// The narrow shelf stands these same cartons on one end.
const biscuits = [.216, .139, .092]
export const sizes = {
  carton: [0.091, 0.254, 0.089], box: biscuits, upright: [biscuits[1], biscuits[0], biscuits[2]],
  bag: [0.177, 0.275, 0.097], jar: [0.097, 0.107, 0.097], hook: [0.119, 0.157, 0.049],
  can: [0.069, 0.169, 0.069], glass: [0.073, 0.297, 0.073],
}

function shelfShapes() {
  const carton = () => wrappedBox({ flap: true })
  return {
    box: carton(), bag: packet(),
    upright: carton().translate(0, -.5, 0).rotateZ(Math.PI / 2).translate(0, .5, 0),
    jar: turned([[.75, .506, .4], [.13, .506, 1]]),
    preserve: turned(jar), cap: lid(12, true),
    can: turned([[1, 0.44], [0.952, 0.44], [0.9, 0.5], [0.09, 0.5], [0.02, 0.43], [0, 0.43]], 12),
    glass: turned([[0.594, 0.504, 0], [0.153, 0.504, 1]]),
    collar: turned([[0.915, 0.193, 0], [0.789, 0.253, 1]]),
    bottle: turned(bottleGlass, 12),
  }
}

const shine = { bottle: 0.68, collar: 0.29, can: 0.42, jar: 0.28, bag: 0.33, hook: 0.29 }
// The nutrition table printed on the sides of the cartons and biscuit boxes.
const nutrition = new T.Vector4(1802, 110, 196, 256).divideScalar(2048)

export function groceryShelves(parent, surface, parts) {
  const { box, cylinder, label, panel } = parts
  const { map, slots, lids } = groceryPrint(surface)
  const packs = packages(parent, 'Пятёрочка', map, nutrition)
  const classics = classicStock(parent, surface, parts, 'Классика', { deepChiller: true }), shop = stall(parent)
  let seed = 474
  const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647
  function add(shape, key, x, y, d, angle, scale, gain, tint = 0xffffff) {
    // Bags share their seams and juice and biscuits share their folds.
    // Size, gloss and print belong to each instance. A spout has its own batch.
    const batch = shape === 'hook' ? 'bag' : shape === 'carton' ? 'box' : shape
    return packs.add(batch, { x, y, d, angle, scale, tint, gain, gloss: shine[shape] ?? 0.078, uv: slots.get(key).wrap })
  }

  // Shop coordinates use depth into the shop. u runs along the shelf from
  // left to right for someone facing it, and v points out into the aisle.
  // A long two-sided aisle has thousands of packs. Let a pause end after
  // any shelf, keeping the same order and random stream as a direct visit.
  function* fillShelves(type, x, d, nx, nd, length, front) {
    const short = length < 1
    const put = (u, y, v, w, h, l, color) =>
      box(x - nd * u + nx * v, y, d + nx * u + nd * v, nx ? l : w, h, nx ? w : l, color)
    const decal = (u, y, v, w, h, uv) =>
      label(map, x - nd * u + nx * v, y, d + nx * u + nd * v, w, h, nx, nd, uv)
    const rotation = Math.atan2(nx, -nd)
    const drink = type === 'beer'
    const levels = displays[type] ?? classicDisplays[type]
    const rail = type === 'juice' || type === 'snack' ? 0x94959e : 0xe2e1de
    const bays = Math.max(1, Math.round(length / 1.22))
    // The shallow end shelves have room for just one row in front of the posts.
    const post = short ? 0.025 : 0.065
    for (let k = 0; k <= bays; k++) {
      const u = length * (k / bays - 0.5)
      put(u, 1.291, post, 0.042, 1.77, 0.048, 0xc3bfb5)
      for (let j = 0; j < 24; j++) put(u, 0.56 + 0.067 * j, post + 0.026, 0.012, 0.031, 0.004, 0x4b4a45)
    }
    function board(y) {
      put(0, y, front / 2, length, 0.033, front, 0xcccac1)
      const point = (u, v) => [x - nd * u + nx * v, y + 0.017, d + nx * u + nd * v]
      const half = length / 2
      panel(map, [point(-half, front), point(half, front), point(half, 0), point(-half, 0)], [0.01, 2018 / 2048, 0.98, 28 / 2048])
      put(0, y - 0.008, front + 0.01, length, 0.056, 0.026, rail)
      put(0, y + 0.017, front + 0.023, length, 0.006, 0.007, 0xeeeae2)
      put(0, y - 0.038, front + 0.014, length, 0.009, 0.012, 0x625f59)
    }
    if (!displays[type]) {
      for (const [level, [base, order]] of levels.entries()) {
        board(base)
        classics.row({
          keys: order.split(' '), x, y: base + 0.018, d, nx, nd, length, front,
          room: (levels[level + 1]?.[0] ?? 2.15) - base - 0.05, gain: 0.76 + 0.058 * level,
          // Lower shelves are seen from above, as far as the third row.
          deep: base < 1 ? 3 : 2,
        })
        if (!short) yield
      }
      return
    }
    for (const [level, [base, shape, order]] of levels.entries()) {
      const hanging = shape === 'hook'
      const y = hanging ? base + 0.19 : base
      const [w, h, depth] = sizes[shape]
      const row = order.split(' ')
      const n = Math.floor(length / (hanging ? 0.24 : w + 0.007))
      const pitch = length / n
      board(y)
      if (shape === 'bag') {
        put(0, y + 0.047, front - 0.01, length, 0.005, 0.005, 0xaaa9a3)
        for (let j = 0; j < n; j++) put(j * pitch - length / 2, y + 0.032, front - 0.01, 0.004, 0.033, 0.004, 0x838280)
      }
      // A flavour usually occupies two to four facings. End displays have
      // just enough room to show a sample of the range.
      const tagEvery = Math.max(1, Math.round(0.264 / pitch))
      const groupSize = short || hanging ? 1 : shape === 'box' || shape === 'bag' ? 2 : tagEvery
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * pitch - length / 2
        const key = short ? row[Math.floor(i / tagEvery) % row.length] : row[Math.floor(i / groupSize) % row.length]
        const { ticket } = slots.get(key)
        if (i % tagEvery === 0 && (i === 0 || n - i > tagEvery * 0.5)) {
          const at = Math.min(length / 2 - 0.075, u + (tagEvery - 1) * pitch / 2)
          decal(at, y - 0.008, front + 0.026, 0.146, 0.049, ticket)
        }
        if (hanging) {
          put(u, base + 0.151, front * 0.5, 0.006, 0.008, front, 0x989693)
          put(u, base + 0.161, front, 0.006, 0.023, 0.007, 0x89877d)
        }
        // Gaps, partly depleted stacks and darker back rows break up the facing.
        const copies = short ? 1 : hanging ? 2 : drink || shape === 'carton' ? 3 : 2
        const first = !short && !hanging && noise() < 0.067 ? 1 : 0
        const stack = shape === 'can' && noise() > 0.13 ? 2 : 1
        const setback = 0.017 + depth / 2 + noise() * 0.027
        for (let j = first; j < copies; j++) {
          const v = front - setback - j * (depth + 0.009)
          const X = x - nd * u + nx * v, D = d + nx * u + nd * v
          const sideways = shape === 'carton' && (i + level * 17) % 29 === 9
          const turn = rotation + (sideways ? Math.PI / 2 : 0) + (noise() - 0.5) * (drink ? 0.4 : 0.108)
          const gain = (0.76 + 0.058 * level) * [1, 0.53, 0.27][j]
          for (let k = 0; k < stack; k++) {
            const bottom = hanging ? base : base + 0.018 + k * (h + 0.004)
            const pieces = [add(shape, key, X, bottom, D, turn, sizes[shape], gain)], before = parts.mark()
            const cover = (print, tint, start, width, height, offset = 0) => {
              pieces.push(packs.add('cap', {
                x: X + Math.sin(turn) * offset, y: bottom + start, d: D - Math.cos(turn) * offset,
                angle: turn, scale: [width, height, width], uv: lids[print], tint, gain, gloss: .35,
              }))
            }
            if (shape === 'glass') {
              const glass = key === 'cider' ? 0x955619 : ['heineken', 'tuborg', 'gus'].includes(key) ? 0x092612 : 0x241607
              pieces.push(add('bottle', key, X, bottom, D, turn, sizes[shape], gain, glass))
              cover('glass', key === 'heineken' ? 0x277038 : 0xd9b774, h - .0085, .0318, .009)
              if (!j) pieces.push(add('collar', key, X, bottom, D, turn, sizes[shape], gain))
            } else if (shape === 'carton') {
              // Keep the spout on the printed front even for sideways cartons.
              cylinder(X + Math.sin(turn) * .008, bottom + h + .00175, D - Math.cos(turn) * .008, .018, .0035, 0xeee8db)
              cover('pet', juiceLid(key), h + .0035, .0288, .014, .008)
            } else if (shape === 'jar') {
              const { filling, lid: color } = dipFinish[key]
              pieces.push(add('preserve', key, X, bottom, D, turn, sizes[shape], gain, filling))
              cover('jar', color, h * .885, w * .9, h * .13)
            } else if (shape === 'can') {
              cover('can', 0xffffff, h - .002, w * .95, .004)
              if (!j) cylinder(X, bottom + .003, D, w * .451, .005, 0xc4c1af)
            }
            const bases = parts.since(before)
            // The shelf faces the aisle even when a carton is turned sideways.
            const target = packs.target(pieces, parts.pickShape?.(bases, true))
            shop.offer(slots.get(key).family + '-' + key, X, bottom, D, sizes[shape], {
              ...target,
              angle: rotation, behind: j > 0, take: gone => { packs.hide(pieces, gone); parts.hide(bases, gone) },
            })
          }
        }
      }
      if (!short) yield
    }
  }

  function* steps() {
    yield* packs.steps(shelfShapes(), new Set(['bottle', 'preserve']))
    yield* classics.steps({ fromLeft: true })
  }
  function finish() {
    for (const _ of steps());
  }
  return { fill: (...args) => atOnce(fillShelves(...args)), fillShelves, steps, finish, classics }
}

