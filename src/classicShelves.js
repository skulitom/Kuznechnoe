import * as T from 'three'
import { chilledPack } from './chilledPack.js'
import { isFood } from './foodPlan.js'
import { milkCarton } from './packetModel.js'
import { bottleGlass, meshGrid, packages, packet, turned, wrappedBox } from './packShapes.js'
import { classicPrint } from './classicPrint.js'
import { stall } from './wares.js'

// Flat-sided shapes with their own shading. Each face is a list of corners
// [x, y, z, u, v], with v measured up the print.
function folded(faces) {
  const p = [], uv = [], colors = []
  for (const [light, ...corners] of faces) {
    for (let i = 2; i < corners.length; i++) for (const k of [0, i - 1, i]) {
      const [x, y, z, s, t] = corners[k]
      p.push(x, y, z)
      uv.push(s, t)
      const g = light * (0.72 + 0.28 * y)
      colors.push(g, g, g)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  return geo
}

// Carton or film-wrapped brick. The colours at the edges of the front carry
// round on to the sides and the top.
function block() {
  const geo = wrappedBox()
  const { normal, uv } = geo.attributes
  for (let i = 0; i < uv.count; i++) {
    if (normal.getX(i)) uv.setX(i, normal.getX(i) > 0 ? 0.985 : 0.015)
    if (normal.getY(i)) uv.setY(i, normal.getY(i) > 0 ? 0.985 : 0.015)
  }
  return geo
}

// The same pinched seams and folded-in side triangles as a closed carton
// in hand. Shade the sloping roof and recesses for the aisle light.
function gable() {
  const g = milkCarton([1, 1, 1], false)
  const { normal, color, position } = g.attributes
  for (let i = 0; i < normal.count; i++) {
    const y = position.getY(i), front = position.getZ(i) > 0
    const roof = Math.abs(normal.getY(i)) > .5
    const face = Math.abs(normal.getX(i)) > .5 ? (y < .79 ? .66 : .52)
      : front ? (roof ? 1.12 : .99) : .66
    const light = face * (.72 + .28 * y)
    color.setXYZ(i, light, light, light)
  }
  return g
}

// The half-litre triangle of milk: four equal faces, one of them the front.
function pyramid() {
  const a = [-0.5, 0, 0.32], b = [0.5, 0, 0.32], c = [0, 0, -0.5], top = [0, 1, -0.02]
  const face = (light, l, r) => [light, [...l, 0.01, 0.01], [...r, 0.99, 0.01], [...top, 0.5, 0.985]]
  return folded([face(1.02, a, b), face(0.68, b, c), face(0.6, c, a)])
}

// A round tin standing on its edge to show the lid.
function disc() {
  const n = 24, faces = []
  const at = (i, r) => {
    const t = i * 2 * Math.PI / n
    return [r * Math.sin(t), 0.5 + r * Math.cos(t)]
  }
  for (let i = 0; i < n; i++) {
    const ring = (r, z) => [i, i + 1].map(k => {
      const [x, y] = at(k, r)
      return [x, y, z, 0.5 + x, y]
    })
    const [a, b] = ring(0.455, 0.4), [c, d] = ring(0.49, 0.5), [e, f] = ring(0.5, 0.42), [g, h] = ring(0.5, -0.5)
    const up = Math.cos((i + 0.5) * 2 * Math.PI / n)
    const plain = corners => corners.map(([x, y, z]) => [x, y, z, 0.03, 0.03])
    faces.push(
      [1, [0, 0.5, 0.4, 0.5, 0.5], b, a],
      [1.03 - 0.22 * up, a, b, d, c],
      [1.02 + 0.2 * up, c, d, f, e],
      [0.62 + 0.34 * up, ...plain([e, f, h, g])])
  }
  return folded(faces)
}

// A sausage lying along the shelf, tied at both ends.
function chub() {
  const ends = [[0, 0.17], [0.03, 0.1], [0.055, 0.62], [0.09, 0.93], [0.14, 1]]
  const profile = [...ends, ...[...ends].reverse().map(([u, r]) => [1 - u, r])]
  return meshGrid(11, profile.length - 1, (s, t, j) => {
    const [u, r] = profile[j], a = (s - 0.5) * Math.PI * 2
    const light = Math.max(0, Math.sin(a + 0.5))
    return [u - 0.5, 0.5 + 0.5 * r * Math.sin(a), 0.5 * r * Math.cos(a), u, 0.5 - 0.48 * Math.sin(a),
      0.56 + 0.36 * light + 0.3 * Math.pow(light, 18)]
  })
}

// Seen from above, a round lid or the end of a tin.
export function lid(sides, skirt) {
  const faces = [], at = i => [Math.sin(i * 2 * Math.PI / sides) / 2, Math.cos(i * 2 * Math.PI / sides) / 2]
  for (let i = 0; i < sides; i++) {
    const [a, b] = at(i), [c, d] = at(i + 1), side = 0.68 + 0.26 * b + 0.12 * a
    const end = skirt ? .8 : 1
    const top = (x, z) => [x, 1, z, .5 + x, 1 - (.5 + z) * end]
    faces.push([1.16, top(0, 0), top(a, b), top(c, d)])
    if (skirt) {
      const u = i / sides, v = (i + 1) / sides
      faces.push([side, [a, 0, b, u, 0], [c, 0, d, v, 0], [c, 1, d, v, .2], [a, 1, b, u, .2]])
    }
  }
  return folded(faces)
}

export const jar = [[1, 0.4], [0.9, 0.41], [0.85, 0.49], [0.05, 0.496], [0, 0.43]]
const pet = [[1, 0.15], [0.92, 0.17], [0.915, 0.2], [0.8, 0.36], [0.69, 0.494], [0.36, 0.494], [0.32, 0.45], [0.15, 0.494], [0, 0.42]]
const milk = [[1, 0.28], [0.95, 0.29], [0.93, 0.26], [0.84, 0.265], [0.73, 0.37], [0.6, 0.49], [0, 0.47]]
// The same shapes from the bottom up, closed below, to be seen through.
export const outlines = { glass: [...bottleGlass].reverse().slice(0, -1), pet: [[0, 0], ...[...pet].reverse()], milk: [[0, 0], ...[...milk].reverse()] }
const outline = (profile, keep) => profile.filter((_, i) => keep.includes(i))
export const packForms = (sides = 12, fine = 1) => ({
  block: block(), gable: gable(), pyramid: pyramid(), disc: disc(), chub: chub(), pillow: packet(11 * fine, 7 * fine),
  vacuum: chilledPack(2 * fine), 'vacuum, back': chilledPack(1),
  // One straight paper sleeve serves every tin, jar, bottle and roll.
  sleeve: turned([[1, 0.5, 0.005], [0, 0.5, 0.995]], sides),
  rim: turned([[1, 0.46], [0.985, 0.5], [0.945, 0.48], [0.055, 0.48], [0.01, 0.5]], sides),
  tub: turned([[1, 0.5, 0.005], [0.93, 0.5, 0.04], [0.925, 0.475, 0.05], [0, 0.41, 0.99]], sides),
  cup: turned([[1, 0], [0.985, 0.17], [0.94, 0.31], [0.86, 0.41], [0.76, 0.455], [0.685, 0.46], [0.675, 0.5], [0.61, 0.5], [0.6, 0.45], [0, 0.32]], sides),
  jar: turned(jar, sides), pet: turned(pet, sides), milk: turned(milk, sides), bottle: turned(bottleGlass.slice(1, -2), sides),
  top: lid(sides), cap: lid(sides > 12 ? sides : 9, true),
  // The rows behind only show their shoulders and lids.
  'pillow, back': packet(6, 4), 'sleeve, back': turned([[1, 0.5, 0.005], [0, 0.5, 0.995]], 7),
  'jar, back': turned(outline(jar, [0, 2, 4]), 7), 'pet, back': turned(outline(pet, [0, 2, 4, 8]), 7),
  'milk, back': turned(outline(milk, [0, 3, 5, 6]), 7), 'bottle, back': turned(outline(bottleGlass, [1, 3, 5, 7]), 7),
})
const bare = new Set(['rim', ...['jar', 'pet', 'milk', 'bottle'].flatMap(name => [name, name + ', back'])])
const gloss = { sleeve: 0.24, rim: 0.5, top: 0.3, cap: 0.16, disc: 0.4, pillow: 0.33, vacuum: 0.37, chub: 0.36, tub: 0.24, cup: 0.12, jar: 0.5, pet: 0.52, milk: 0.42, bottle: 0.68, block: 0.1, gable: 0.09, pyramid: 0.12 }
// Where the paper label sits, as a fraction of the height of the package.
export const labelled = { tin: 0.05, jar: 0.17, glass: 0.153, pet: 0.385, milk: 0.19, drum: 0.06, roll: 0 }
export const body = { tin: 'rim', jar: 'jar', glass: 'bottle', pet: 'pet', milk: 'milk', drum: 'rim' }
// A short chiller has only a few rows of milk and deli packs. Keep the full
// profile in one batch at those counters. A long aisle warrants two batches.
const shortRows = new Set(['pillow', 'sleeve', 'jar', 'pet', 'bottle'])
const longRows = new Set([...shortRows, 'milk', 'vacuum'])

// Keep only the parts that belong to this copy when the shelves are finished.
const takePack = (hide, parts) => gone => hide(parts, gone)

export function classicStock(parent, surface, { label }, name, { deepChiller = false } = {}) {
  const distant = deepChiller ? longRows : shortRows
  const { map, slots, lids } = classicPrint(surface)
  const packs = packages(parent, name, map), shop = stall(parent)
  let seed = 1954
  const noise = () => (seed = seed * 16807 % 2147483647) / 2147483647

  // All copies of a product share their parts. The back rows and the lower
  // layers in a stack each leave out different details that nobody can see.
  const patterns = Array.from({ length: 4 }, () => new Map())
  function pattern(key, back, under) {
    const { wrap: uv, pack: { shape, size, face }, tint = 0xb9bcba, lid = 0xb9bcba } = slots.get(key)
    const [w, h, depth] = size, pieces = []
    const add = (part, scale, bottom = 0, { span, tint = 0xffffff, print = uv } = {}) => pieces.push({
      shape: back && distant.has(part) ? part + ', back' : part,
      scale, bottom, gloss: gloss[part], uv: print, span, tint: new T.Color(tint),
    })
    // Lids and stoppers, by the height of the top, the width and the depth.
    const top = (height, wide, tint, print = null) => under || add('top', [wide, .001, wide], height - .001, { tint, print })
    const cap = (height, wide, tall, tint) => add('cap', [wide, tall, wide], height - tall, { tint, print: lids[shape] ?? lids.pet })
    const foot = labelled[shape]
    if (foot === undefined) add(shape, size)
    else {
      const wide = shape === 'tin' || shape === 'drum' ? 0.985 : 1.012
      const tall = shape === 'roll' ? h : face[1]
      add('sleeve', [w * wide, tall, depth * wide], foot * h, { span: [foot, tall / h] })
      const part = body[shape]
      if (part && !(back && part === 'rim')) add(part, size, 0, { tint: part === 'rim' ? 0xc9cbc8 : tint })
    }
    if (shape === 'tin') top(back ? h * .95 : h - .002, w * .94, 0xffffff, w > .09 ? lids.wide : lids.tin)
    else if (shape === 'drum') cap(h + 0.006, w * 0.98, 0.014, 0xf1efe6)
    else if (shape === 'jar') cap(h * 1.005, w * 0.9, h * 0.1, lid)
    else if (shape === 'tub') {
      // The peel-off foil repeats the front print inside its silver rim.
      top(h + .0002, w * 1.025, 0xb6b1a4)
      top(h + .0009, w * .898, 0xffffff,
        [uv[0] + uv[2] * .01, uv[1] + uv[3] * .04, uv[2] * .98, uv[3] * .92])
    } else if (shape === 'milk') cap(h * 1.008, w * 0.6, h * 0.045, lid)
    else if (shape === 'pet') cap(h * 0.996, w * 0.36, h * 0.055, lid)
    else if (shape === 'glass') {
      // Sparkling wine wears gold foil from the cork to the shoulder.
      const foil = key === 'shampan'
      cap(foil ? h * 1.01 : h + 0.001, w * (foil ? 0.45 : 0.43), foil ? h * 0.25 : 0.01, lid)
    } else if (shape === 'roll') {
      top(h, w * 1.01, 0xf3efe4)
      top(h + 0.0015, w * 0.35, 0x6e5a44)
    }
    return { shape, size, pieces }
  }

  // One package, by the middle of its base. `flat` lays it face up with its
  // foot towards the shopper.
  function place(key, x, y, d, angle, { gain = 0.95, flat = false, back = false, under = false } = {}) {
    const variants = patterns[(back ? 1 : 0) + (under ? 2 : 0)]
    let style = variants.get(key)
    if (!style) variants.set(key, style = pattern(key, back, under))
    const { shape, size, pieces } = style
    const [w, h, depth] = size, parts = new Array(pieces.length)
    const at = { x, y, d, angle, tilt: flat ? -Math.PI / 2 : 0, gain }
    if (flat) {
      at.x += Math.sin(angle) * h / 2
      at.d -= Math.cos(angle) * h / 2
      at.y += depth / 2
    }
    for (let i = 0; i < pieces.length; i++) parts[i] = packs.add(pieces[i].shape, at, pieces[i])
    // Only bricks fill their box. A neighbour can show through the corners
    // of a round tin, beside a bottle neck or past the seams of a packet.
    const target = shape === 'block' ? null : packs.target(parts)
    shop.offer(key, x, y, d, flat ? [w, depth, h] : size, {
      ...target, angle, open: flat, behind: back || under, take: takePack(packs.hide, parts),
    })
  }

  function ticket(key, x, y, d, w, h, nx, nd) {
    label(map, x, y, d, w, h, nx, nd, slots.get(key).ticket)
  }

  // Fill one shelf from left to right, with two to four facings of each
  // product, a price card under each group and a few gaps from the day's sales.
  function row({ keys, x, y, d, nx, nd, length, front, room, gain = 0.95, deep = 2 }) {
    const angle = Math.atan2(nx, -nd)
    const short = length < 1
    const groups = []
    let used = 0
    for (let i = 0; i < 400; i++) {
      const key = keys[i % keys.length], w = slots.get(key).pack.size[0] + 0.008
      // Never narrower than its own price card.
      const wanted = Math.max(Math.ceil(0.152 / w), short ? Math.round(0.2 / w) : Math.min(4, Math.round(0.34 / w)))
      const n = Math.min(wanted, Math.floor((length - 0.02 - used) / w))
      if (n * w < 0.152) break
      groups.push([key, n, w])
      used += n * w
    }
    const spare = (length - used) / groups.length
    let u = -length / 2
    for (const [key, n, w] of groups) {
      const { size: [, h, depth], stack = 1 } = slots.get(key).pack
      // Only fixed stacks can omit the ends of the lower layers. Buying
      // the top copy of a tin or tub exposes the seal directly beneath it.
      const fixed = !isFood(key)
      const wide = n * w + spare
      const card = [u + wide / 2, front + 0.027]
      ticket(key, x - nd * card[0] + nx * card[1], y - 0.026, d + nx * card[0] + nd * card[1], 0.146, 0.049, nx, nd)
      const pitch = w + spare / n * 0.7
      for (let i = 0; i < n; i++) {
        const c = u + wide / 2 + (i - (n - 1) / 2) * pitch
        const step = Math.max(depth, 0.03) + 0.009
        const copies = Math.max(1, Math.min(short ? 2 : deep, Math.floor((front - 0.07) / step)))
        const first = !short && copies > 1 && noise() < 0.06 ? 1 : 0
        const high = Math.max(1, Math.min(stack, Math.floor(room / (h + 0.002))))
        const setback = 0.016 + depth / 2 + noise() * 0.02
        for (let j = first; j < copies; j++) {
          const v = front - setback - j * step
          const layers = j ? high : Math.max(1, high - (noise() < 0.24 ? 1 : 0))
          const turn = angle + (noise() - 0.5) * (round(key) ? 0.24 : 0.07)
          for (let k = 0; k < layers; k++)
            place(key, x - nd * c + nx * v, y + k * (h + 0.001), d + nx * c + nd * v, turn,
              { gain: gain * [1, 0.55, 0.3][j], back: j > 0, under: fixed && k < layers - 1 })
        }
      }
      u += wide
    }
  }
  // Round packages end up turned a little further than square ones.
  const round = key => labelled[slots.get(key).pack.shape] !== undefined

  return { place, ticket, row, map, slots, steps: ({ fromLeft } = {}) => packs.steps(packForms(), bare, fromLeft), finish: () => packs.finish(packForms(), bare) }
}
