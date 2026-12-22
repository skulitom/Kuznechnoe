import * as T from 'three'
import {
  along, clothesDoor, entry, height, opening, outer, pad, porch, rails, room, sill, treads,
} from './clothesPlan.js'
import { batch } from './shopBatch.js'
import { clothesFloorPrint, clothesPrint, porchPrint } from './clothesPrint.js'
import { backRoom, frontRoom, walls } from './clothesStock.js'

const steel = 0x3a2722, iron = 0x2c2826, brass = 0x8c7a4b, white = 0xf4f4f0
const pick = (from, to, t) => from + (to - from) * t

// A flat print on the porch atlas, repeated over its own size in metres.
function tiled(faces, uv) {
  return (id, at, wide, deep, color = 0xffffff) => {
    const { box: [x, y, w, h], size: [sw, sh] } = uv(id)
    for (let i = 0; i < wide - 1e-6; i += sw) for (let j = 0; j < deep - 1e-6; j += sh) {
      const a = Math.min(sw, wide - i), b = Math.min(sh, deep - j)
      const u = x + w * a / sw, v = y + h * b / sh
      faces.face([at(i, j), at(i + a, j), at(i + a, j + b), at(i, j + b)], color, [x, y, u, y, u, v, x, v])
    }
  }
}

// The steps, landing and paving, each a block with a print on every face seen.
function stonework({ Batch, scene, surface, local, base, angle, steps }) {
  const { map, uv } = porchPrint(surface)
  const faces = new Batch(), put = tiled(faces, uv)
  const at = (x, y, w) => local(along + x, y, w)
  function block({ left, right, near, far, top }, low, upper, sides) {
    const wide = right - left, deep = far - near
    put(upper, (i, j) => at(left + i, top, far - j), wide, deep)
    put(sides, (i, j) => at(left + i, low + j, far), wide, top - low)
    put(sides, (i, j) => at(left, low + j, near + i), deep, top - low, 0xe4e2de)
    put(sides, (i, j) => at(right, low + j, far - i), deep, top - low, 0xe4e2de)
  }
  const [strip, platform] = porch
  block(pad, -0.25, 'paving', 'kerb')
  block(strip, pad.top, 'tile', 'tile')
  block(platform, pad.top, 'tile', 'stone')
  for (const [i, tread] of treads.entries()) {
    block(tread, pad.top, 'tile', 'tile')
    // Rubber mats on the upper steps and on the kerb below.
    if (i < 4) put('mat', (a, b) => at(tread.left + 0.13 + a, tread.top + 0.008, tread.far - 0.015 - b), 1, 0.23)
  }
  put('mat', (a, b) => at(entry.x - 0.55 + a, sill + 0.008, 0.62 - b), 1.1, 0.5)
  put('mat', (a, b) => at(entry.x - 0.45 + a, pad.top + 0.01, pad.far - 0.06 - b), 1.2, 0.36)
  put('mat', (a, b) => at(entry.x - 0.3 + a, 0.05, pad.far + 0.92 - b), 1.2, 0.8)
  faces.finish(scene, map, {}, true).material.userData.streetObjects = true
  for (const { left, right, near, far, top } of porch) {
    const w = (near + far) / 2
    steps.add(at((left + right) / 2, 0, w), angle, right - left, far - near, base + top)
  }
}

// Curled iron between two rails, mirrored about the middle of each panel.
function ironwork({ rod, local }) {
  for (const { from, to, foot } of rails) {
    const long = Math.hypot(to[0] - from[0], to[1] - from[1])
    const at = (t, y) => local(along + pick(from[0], to[0], t), pick(foot[0], foot[1], t) + y, pick(from[1], to[1], t))
    const bar = (a, b, r, color = iron) => rod(at(...a), at(...b), r, color)
    for (const y of [0.12, 0.93]) bar([0, y], [1, y], y > 0.5 ? 0.021 : 0.013)
    for (const t of [0, 1]) bar([t, 0], [t, 0.96], 0.022)
    const panels = Math.round(long / 0.75)
    for (let k = 0; k < panels; k++) {
      const mid = (k + 0.5) / panels, half = 0.5 / panels
      if (k) bar([k / panels, 0.12], [k / panels, 0.93], 0.011)
      for (const side of [-1, 1]) for (const up of [-1, 1]) {
        // Each scroll unwinds from its eye and meets its twin in the middle.
        const eye = [mid + side * half * 0.52, 0.525 + up * 0.22]
        let last
        for (let i = 0; i <= 15; i++) {
          const turn = i * 0.62, r = 0.03 + 0.0105 * i
          const p = [eye[0] - side * r * Math.cos(turn) / long, eye[1] + up * r * Math.sin(turn) * 0.9]
          if (last) bar(last, p, 0.0085)
          last = p
        }
        bar(last, [mid, 0.525 + up * 0.05], 0.0085)
      }
      bar([mid - 0.02 / long, 0.525], [mid + 0.02 / long, 0.525], 0.02, brass)
    }
  }
}

function doorBlocks(Batch) {
  const parts = new Batch()
  function block(x, y, z, w, h, l, color) {
    const p = (i, j, k) => [x + i * w / 2, y + j * h / 2, z + k * l / 2]
    const back = [0, 2, 1, 0, 3, 2]
    for (const s of [-1, 1]) {
      parts.face([p(-1, -1, s), p(1, -1, s), p(1, 1, s), p(-1, 1, s)], color, null, s > 0 ? undefined : back)
      parts.face([p(s, -1, 1), p(s, -1, -1), p(s, 1, -1), p(s, 1, 1)], color, null, s > 0 ? undefined : back)
      parts.face([p(-1, s, 1), p(1, s, 1), p(1, s, -1), p(-1, s, -1)], color, null, s > 0 ? undefined : back)
    }
  }
  return { parts, block }
}
const leafGroup = (root, { x, w }) => {
  const hinge = new T.Group()
  hinge.position.set(x, 0, w)
  root.add(hinge)
  return hinge
}

// The white glazed door, and the brown steel one that stands open beside it.
function leaves(root, Batch, surface, glass) {
  const door = leafGroup(root, { x: entry.x + entry.width / 2, w: entry.w })
  const { parts, block } = doorBlocks(Batch), wide = entry.width - 0.02, tall = entry.height - 0.02
  for (const x of [0.07, wide - 0.07]) block(-x, 0.012 + tall / 2, 0, 0.14, tall, 0.062, white)
  for (const [y, h] of [[0.09, 0.15], [0.84, 0.12], [tall - 0.06, 0.14]]) block(-wide / 2, y, 0, wide - 0.28, h, 0.062, white)
  block(-wide / 2, 0.47, 0, wide - 0.26, 0.64, 0.03, 0xe9e9e4)
  for (const s of [-1, 1]) {
    block(-wide + 0.07, 1.05, s * 0.044, 0.034, 0.2, 0.02, 0xc6c8c6)
    block(-wide + 0.12, 1.09, s * 0.07, 0.13, 0.024, 0.022, 0xd9dbd8)
  }
  parts.finish(door, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(wide - 0.26, 1.04), glass)
  pane.position.set(-wide / 2, 1.41, 0)
  door.add(pane)

  const heavy = leafGroup(root, { x: outer.x, w: outer.w })
  heavy.rotation.y = outer.angle
  const { parts: plate, block: slab } = doorBlocks(Batch)
  slab(-outer.width / 2, outer.height / 2, 0, outer.width, outer.height, 0.055, steel)
  for (const y of [0.35, 1.05, 1.75]) slab(-0.012, y, 0.04, 0.03, 0.13, 0.03, 0x241815)
  slab(-outer.width + 0.09, 1.02, -0.042, 0.05, 0.22, 0.03, 0xa79f8f)
  slab(-outer.width + 0.05, 1.3, -0.036, 0.11, 0.05, 0.02, 0xc7b98f)
  plate.finish(heavy, null, {}, true).material.userData.streetObjects = true
  const { map, uv } = porchPrint(surface), notice = new Batch()
  const { box: [u, v, w, h] } = uv('hours')
  const x = -outer.width * 0.48, y = 1.52
  // The inner side shows while the door is folded back.
  notice.face([[x + 0.18, y - 0.29, -0.031], [x - 0.18, y - 0.29, -0.031], [x - 0.18, y + 0.29, -0.031], [x + 0.18, y + 0.29, -0.031]],
    0xffffff, [u, v, u + w, v, u + w, v + h, u, v + h])
  notice.finish(heavy, map).material.userData.streetObjects = true
  return door
}

// The shop at Yubileynaya 3: its porch, both doors and the rooms behind them.
export function clothesShop(ctx) {
  const { scene, surface, Batch, local, box, rod, roof, angle, porchLight } = ctx
  stonework(ctx)
  ironwork(ctx)
  const part = (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color)
  // Boarded canopy under the balcony, with a flaking painted fascia.
  const left = entry.x - 1.02, right = entry.x + 2.2, mid = (left + right) / 2, wide = right - left
  part(mid, 3.26, 0.68, wide, 0.05, 1.34, 0x7d5638)
  for (let i = 0; i < 8; i++) part(mid, 3.232, 0.1 + i * 0.168, wide - 0.03, 0.012, 0.012, 0x4c3323)
  part(mid, 3.31, 1.36, wide + 0.05, 0.23, 0.05, 0xb3a6a0)
  for (const x of [left - 0.01, right + 0.01]) part(x, 3.31, 0.68, 0.04, 0.23, 1.36, 0xa99c96)
  part(mid, 3.405, 0.68, wide + 0.06, 0.03, 1.42, 0x6a625c)
  roof.awning(local, along + mid, 3.42, 0.68, wide + 0.06, 1.42)
  porchLight(along + entry.x - 0.42, 3.2)
  // Steel frame in the brick, white reveals and a tiled threshold.
  const top = sill + opening.top, deep = room.front
  for (const s of [-1, 1]) {
    part(entry.x + s * 0.61, (sill + top) / 2, 0.03, 0.08, opening.top, 0.1, steel)
    part(entry.x + s * 0.59, (sill + top) / 2, -deep / 2 - 0.01, 0.04, opening.top, deep, white)
    part(entry.x + s * 0.543, (sill + top) / 2, entry.w, 0.054, opening.top, 0.08, white)
  }
  part(entry.x, top + 0.04, 0.03, 1.3, 0.08, 0.1, steel)
  part(entry.x, top + 0.02, -deep / 2 - 0.01, 1.2, 0.04, deep, white)
  part(entry.x, top - 0.035, entry.w, 1.14, 0.07, 0.08, white)
  part(entry.x, sill - 0.05, -deep / 2 + 0.01, 1.14, 0.1, deep + 0.02, 0xcfc8b6)
  // Wall cable in a white conduit, from the meter to the flats above.
  const wire = [[opening.right + 0.42, 3.06], [opening.right + 0.7, 2.95], [6.25, 2.86]]
  for (let i = 1; i < wire.length; i++) rod(local(along + wire[i - 1][0], wire[i - 1][1], 0.04), local(along + wire[i][0], wire[i][1], 0.04), 0.018, 0xe4e4df)

  const root = new T.Group()
  root.position.copy(local(along, sill, 0))
  root.rotation.y = -angle
  scene.add(root)
  const glass = new T.MeshBasicMaterial({ color: 0xc4dfe2, transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false })
  const door = leaves(root, Batch, surface, glass)
  // From far off only the dim lit doorway shows.
  const dusk = new T.Mesh(new T.PlaneGeometry(1.14, opening.top), new T.MeshBasicMaterial({ color: 0x5b5648 }))
  dusk.position.set(entry.x, opening.top / 2, -room.front + 0.01)
  root.add(dusk)
  let interior
  function fitOut() {
    if (interior) return interior
    interior = new T.Group()
    root.add(interior)
    furnish(interior, surface, glass)
    return interior
  }
  function update(eye, state) {
    const distance = eye.distanceToSquared(root.position)
    door.rotation.y = clothesDoor.rotation(state)
    if (distance < 42 ** 2) fitOut()
    if (interior) interior.visible = distance < 54 ** 2
    dusk.visible = !interior?.visible
  }
  return Object.assign(update, { furnish: fitOut })
}

function furnish(group, surface, glass) {
  const parts = batch(group, { sides: 14, ball: [12, 9] })
  const kit = { ...parts, glass, print: clothesPrint(surface, parts) }
  walls(kit, clothesFloorPrint(surface, room), height)
  frontRoom(kit)
  backRoom(kit)
  parts.finish()
}
