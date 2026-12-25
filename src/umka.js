import * as T from 'three'
import { batch } from './shopBatch.js'
import { doorBlocks, leafGroup, scrollRail, shopGlass, shopInside } from './shopKit.js'
import { along, bench, entry, fixed, landing, opening, rails, room, sill, treads, umka, windows } from './umkaPlan.js'
import { outCrops as crops, outSize as size, umkaFloor, umkaPrint, umkaSigns } from './umkaPrint.js'
import { fitOut } from './umkaStock.js'
import { stall } from './wares.js'

const white = 0xf2f3f0, iron = 0x26231f, stone = 0xcdc9bd, rough = 0x8d867a
const { PI, sin, cos } = Math

function porch({ put, at, steps, angle, base }) {
  const slab = ({ left, right, near, far, top }, low) => {
    const x = (left + right) / 2, w = (near + far) / 2, wide = right - left, deep = far - near
    put(x, (low + top - 0.045) / 2, w, wide - 0.05, top - 0.045 - low, deep, rough)
    put(x, top - 0.0225, w + 0.012, wide, 0.045, deep + 0.03, stone)
    steps.add(at(x, 0, w), angle, wide, deep, base + top)
  }
  slab(landing, -0.45)
  for (const tread of treads) slab(tread, -0.45)
}

// Clear sheets bent over three iron hoops, with scrolls between and below.
function canopy({ scene, at, bar }) {
  const mid = (opening.left + opening.right) / 2, half = 1.14, spring = sill + 2.42, rise = 0.68, out = 1.02
  const hoop = (a, w, k = 1) => [mid - half * k * cos(a), spring + rise * k * sin(a), w]
  const sheets = [], n = 16
  for (let i = 0; i < n; i++) {
    const a = PI * i / n, b = PI * (i + 1) / n
    const [c, d, e, f] = [hoop(a, 0), hoop(b, 0), hoop(b, out + 0.06), hoop(a, out + 0.06)].map(([x, y, w]) => at(x, y + 0.02, w))
    sheets.push(c, d, e, c, e, f)
  }
  const geometry = new T.BufferGeometry().setFromPoints(sheets)
  geometry.computeVertexNormals()
  const clear = new T.Mesh(geometry, new T.MeshLambertMaterial({ color: 0xe9eef0, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false }))
  scene.add(clear)
  for (const w of [0.04, out]) for (const k of [1, 0.78]) for (let i = 0; i < n; i++) bar(hoop(PI * i / n, w, k), hoop(PI * (i + 1) / n, w, k), k === 1 ? 0.016 : 0.01)
  for (let i = 0; i <= 6; i++) bar(hoop(PI * i / 6, 0.02), hoop(PI * i / 6, out), 0.009)
  // Curls in the band between the two hoops.
  for (const w of [out]) for (let i = 0; i < 9; i++) {
    const a = PI * (i + 0.5) / 9, turn = i < 4.5 ? 1 : -1
    let last
    for (let k = 0; k <= 12; k++) {
      const r = 0.018 + 0.0062 * k, t = k * 0.62 * turn, [x, y] = hoop(a, w, 0.89)
      const p = [x + r * cos(t), y + r * sin(t), w]
      if (last) bar(last, p, 0.006)
      last = p
    }
  }
  // Brackets on the wall under each end.
  for (const s of [-1, 1]) {
    const x = mid + s * half
    bar([x, spring, 0.04], [x, spring - 1, 0.04], 0.013)
    bar([x, spring, 0], [x, spring, out], 0.014)
    for (let i = 0; i < 12; i++) {
      const p = k => [x, spring - 0.95 + 0.95 * sin(PI / 2 * k / 12), 0.05 + (out - 0.1) * (1 - cos(PI / 2 * k / 12))]
      bar(p(i), p(i + 1), 0.012)
    }
    for (const [y, w, r, turn] of [[spring - 0.2, 0.24, 0.13, 1], [spring - 0.52, 0.15, 0.08, -1]]) {
      let last
      for (let k = 0; k <= 14; k++) {
        const t = k * 0.6 * turn, q = 0.02 + (r - 0.02) * k / 14, p = [x, y + q * sin(t), w + q * cos(t)]
        if (last) bar(last, p, 0.007)
        last = p
      }
    }
  }
}
function lantern({ put, bar }, x, y) {
  put(x, y, 0.03, 0.08, 0.16, 0.03, iron)
  bar([x, y - 0.03, 0.04], [x, y - 0.02, 0.17], 0.012)
  put(x, y + 0.06, 0.17, 0.09, 0.15, 0.09, 0xf0dcae)
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put(x + i * 0.048, y + 0.06, 0.17 + j * 0.048, 0.012, 0.17, 0.012, iron)
  put(x, y + 0.155, 0.17, 0.13, 0.03, 0.13, iron)
  put(x, y + 0.185, 0.17, 0.06, 0.04, 0.06, iron)
  put(x, y - 0.03, 0.17, 0.11, 0.018, 0.11, iron)
}
function shutters({ put }) {
  // Rolled up in its box over the door, and let down over the window.
  const mid = (opening.left + opening.right) / 2, top = sill + opening.top
  put(mid, top + 0.17, 0.1, 1.62, 0.25, 0.22, 0xb9bcba)
  put(mid, top + 0.3, 0.1, 1.64, 0.02, 0.24, 0xd0d2cf)
  for (const x of windows) {
    const low = 1.42, high = 2.98, wide = 1.36
    put(x, (low + high) / 2, 0.05, wide + 0.08, high - low, 0.07, 0x8d9190)
    for (let j = 0; j < 20; j++) put(x, low + 0.04 + j * (high - low - 0.2) / 20 + 0.03, 0.095, wide, 0.066, 0.02, j % 2 ? 0xb4b8b5 : 0xa9adaa)
    put(x, high - 0.06, 0.13, wide + 0.12, 0.2, 0.2, 0xb9bcba)
    put(x, low - 0.03, 0.12, wide + 0.14, 0.045, 0.24, 0xdedfda)
  }
}
function greenBench({ put, ground }) {
  const x = (bench.left + bench.right) / 2, long = bench.right - bench.left, y = ground + 0.47
  for (let k = 0; k < 4; k++) put(x, y, bench.near + 0.045 + k * 0.083, long, 0.03, 0.07, k % 2 ? 0x3f7355 : 0x376a4d)
  for (const s of [-1, 1]) {
    put(x + s * (long / 2 - 0.2), y - 0.03, (bench.near + bench.far) / 2, 0.04, 0.03, 0.32, 0x2d5641)
    for (const w of [bench.near + 0.04, bench.far - 0.04]) put(x + s * (long / 2 - 0.2), y - 0.27, w, 0.035, 0.5, 0.035, 0x2d5641)
  }
}

// What is pasted and screwed to the brick: the sign on the end wall, the
// address, hours on the door glass and years of paper notices.
function signs({ Batch, print, root }) {
  const faces = new Batch(), backs = doorBlocks(Batch), end = -along
  const uv = id => {
    const [a, b, c, d] = crops[id], [l, r, lo, hi] = [(a + 1) / size, (a + c - 1) / size, 1 - (b + d - 1) / size, 1 - (b + 1) / size]
    return [l, lo, r, lo, r, hi, l, hi]
  }
  // On the end wall, seen from outside: further in is further to the left.
  const gable = (id, d, y, w, h, out = 0.05, tilt = 0) => {
    const p = (u, v) => [end - out, y + v * cos(tilt) + u * sin(tilt), -(d - u * cos(tilt) + v * sin(tilt))]
    faces.face([p(-w / 2, -h / 2), p(w / 2, -h / 2), p(w / 2, h / 2), p(-w / 2, h / 2)], 0xffffff, uv(id))
  }
  gable('sign', 3.05, 1.72, 1.96, 1.68)
  backs.block(end - 0.02, 1.72, -3.05, 0.05, 1.7, 1.98, 0x8d8a80)
  gable('address', 0.98, 2.16, 0.92, 0.33, 0.06)
  backs.block(end - 0.025, 2.16, -0.98, 0.06, 0.35, 0.94, 0x2b2c30)
  for (let i = 0; i < 17; i++) gable('scrap', 0.42 + (i * 0.618) % 1 * 1.55, 0.88 + (i * 0.414) % 1 * 0.72, 0.13 + 0.03 * (i % 4), 0.17 + 0.03 * (i % 3), 0.031 + 0.0012 * i, 0.16 * sin(i * 5))
  faces.finish(root, print, {}, true).material.userData.streetObjects = true
  backs.parts.finish(root, null, {}, true).material.userData.streetObjects = true
}

function leaf(Batch, wide, hinge) {
  const { parts, block } = doorBlocks(Batch), tall = entry.height, s = hinge
  for (const x of [0.055, wide - 0.055]) block(s * x, 0.01 + tall / 2, 0, 0.11, tall, 0.062, white)
  for (const [y, h] of [[0.08, 0.14], [0.83, 0.1], [tall - 0.05, 0.12]]) block(s * wide / 2, y, 0, wide - 0.2, h, 0.062, white)
  block(s * wide / 2, 0.46, 0, wide - 0.2, 0.66, 0.03, 0xe6e8e5)
  return { parts, block, pane: { x: s * wide / 2, y: 1.42, w: wide - 0.22, h: 1.06 } }
}
function hang(group, parts, { x, y, w, h }, glass) {
  parts.finish(group, null, {}, true).material.userData.streetObjects = true
  const pane = new T.Mesh(new T.PlaneGeometry(w, h), glass)
  pane.position.set(x, y, 0)
  group.add(pane)
}

export function umkaShop(ctx) {
  const { scene, surface, Batch, local, box, rod, porchLight, ground } = ctx
  const at = (x, y, w) => local(along + x, y, w)
  const kit = {
    ...ctx, at, ground, put: (x, y, w, wide, tall, deep, color) => box(along + x, y, w, wide, tall, deep, color),
    bar: (a, b, r, color = iron) => rod(at(...a), at(...b), r, color),
  }
  porch(kit)
  for (const rail of rails) scrollRail({ rod, local: at }, rail)
  canopy(kit)
  shutters(kit)
  greenBench(kit)
  for (const x of [opening.left - 0.33, opening.right + 0.33]) lantern(kit, x, sill + 1.92)
  porchLight(along + (opening.left + opening.right) / 2, sill + 2.9)
  const top = sill + opening.top, deep = room.front, mid = (opening.left + opening.right) / 2, wide = opening.right - opening.left
  for (const x of [opening.left, opening.right]) {
    kit.put(x, (sill + top) / 2, entry.w, 0.06, opening.top, 0.09, white)
    kit.put(x, (sill + top) / 2, -deep / 2, 0.03, opening.top, deep, 0xe6e4dc)
  }
  kit.put(mid, top - 0.02, entry.w, wide, 0.06, 0.09, white)
  kit.put(mid, top + 0.005, -deep / 2, wide, 0.03, deep, 0xe6e4dc)
  kit.put(mid, sill - 0.04, -deep / 2 + 0.01, wide, 0.08, deep + 0.02, stone)

  const glass = shopGlass()
  const { root, update, furnish: rest } = shopInside(ctx, umka, 0x6a6048, group => furnish(group, surface, glass))
  signs({ Batch, root, print: umkaSigns(surface) })
  {
    // The narrow leaf stays shut, with the hours inside its glass.
    const still = leafGroup(root, { x: fixed.right, w: fixed.w }), { parts, pane } = leaf(Batch, fixed.right - fixed.left - 0.006, -1)
    hang(still, parts, pane, glass)
  }
  const door = leafGroup(root, { x: entry.x - entry.width / 2, w: entry.w }), { parts, block, pane } = leaf(Batch, entry.width - 0.012, 1), edge = entry.width - 0.07
  for (const s of [-1, 1]) {
    // A white bow handle on either side.
    for (const y of [0.93, 1.25]) block(edge, y, s * 0.055, 0.026, 0.026, 0.05, white)
    for (let k = 0; k < 6; k++) block(edge - 0.045 * sin(PI * (k + 0.5) / 6), 0.95 + k * 0.056, s * 0.085, 0.024, 0.06, 0.024, 0xfafbf8)
    block(edge, 0.84, s * 0.036, 0.026, 0.1, 0.012, 0xc4c7c6)
  }
  hang(door, parts, pane, glass)
  return Object.assign((eye, state) => {
    door.rotation.y = umka.door.rotation(state)
    update(eye)
  }, { furnish: rest })
}

function* furnish(group, surface, glass) {
  const parts = batch(group, { sides: 12, ball: [10, 7] }), print = umkaPrint(surface, parts)
  yield
  yield* fitOut({ ...parts, glass, print, shop: stall(group, 2.3) }, umkaFloor(surface))
  yield
  parts.finish()
}
