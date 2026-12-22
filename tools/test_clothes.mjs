import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as THREE from 'three'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { walker } from '../src/walk.js'
import { indoors } from '../src/ambience.js'
import { footing } from '../src/footing.js'
import { doorWatch } from '../src/doorAudio.js'
import { clothesShop } from '../src/clothes.js'
import { crops } from '../src/clothesPrint.js'
import { range } from '../src/clothesStock.js'
import {
  along, byClothes, clothesBlocked, clothesCeiling, clothesCoords, clothesDoor, clothesFloor, clothesId, clothesLevel,
  clothesPoint, entry, fittings, frontAngle, height, inClothes, landing, officeChair, opening, pad, partition, porch,
  room, seller, sill, treads,
} from '../src/clothesPlan.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const raw = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const ground = clothesLevel - sill
// Steps outside are the walker's own business, as in the game.
const steps = (x, z) => Math.max(H(x, z), clothesFloor(x, z) ?? -Infinity)
const place = (x, d) => {
  const [a, b] = clothesPoint(x, d)
  return { x: a, z: b }
}
const inward = -frontAngle
function customer(x, d, more = {}) {
  const s = { ...place(x, d), mode: 'walk', yaw: inward, pitch: 0, season: 1, ...more }
  const p = walker(town, s, true, steps, H, [])
  p.reset()
  const walk = (seconds, sideways = 0) => {
    for (let t = 0; t < seconds - 1e-6; t += 0.05) p.step(0.05, sideways, -1, false)
    p.stop()
    return clothesCoords(s.x, s.z)
  }
  return { s, p, walk }
}
const open = { clothesOpen: true, clothesSwing: 1, clothesOut: false }

test('both rooms fit inside the mapped block, behind the door recorded on the map', () => {
  const [, ring] = town.buildings.find(([id]) => id === clothesId)
  const inside = (x, z) => ring.reduce((hit, [a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length]
    return (b > z) !== (d > z) && x < (c - a) * (z - b) / (d - b) + a ? !hit : hit
  }, false)
  for (const x of [0.02, 3, room.right - 0.02]) for (const d of [room.front, 4, room.back]) assert.ok(inside(...clothesPoint(x, d)), `${x} ${d}`)
  assert.ok(!inside(...clothesPoint(entry.x, -0.4)))
  // Entrances are listed by the corner of the outline they stand on.
  const door = town.architecture[clothesId].entrances.find(([i, type]) => {
    const [x, d] = clothesCoords(...ring[i]) ?? [Infinity]
    return type === 'shop' && Math.abs(x - entry.x) < 0.2 && Math.abs(d) < 0.2
  })
  assert.ok(door, 'no mapped entrance at the clothes shop')
  const [x, d] = clothesCoords(...clothesPoint(2.7, 5.1))
  assert.ok(Math.abs(x - 2.7) < 1e-9 && Math.abs(d - 5.1) < 1e-9)
  // The ground outside meets the foot of the steps.
  for (let u = pad.left; u < pad.right; u += 0.4) for (let w = 0.2; w < pad.far; w += 0.4)
    assert.ok(Math.abs(H(...clothesPoint(u, -w)) - ground) < 0.09, `${u} ${w}`)
})

test('the steps rise evenly to the landing, in strides a walker can take', () => {
  const heights = [pad.top, ...treads.map(t => t.top).reverse(), landing.top]
  for (let i = 1; i < heights.length; i++) assert.ok(heights[i] - heights[i - 1] > 0.05 && heights[i] - heights[i - 1] < 0.18, heights.join())
  for (const { left, right, near, far } of porch) assert.ok(right - left > 0.9 && far - near > 0.25)
  assert.equal(clothesFloor(...clothesPoint(entry.x, -0.3)), clothesLevel)
  assert.equal(clothesFloor(...clothesPoint(entry.x + 1.7, -1.4)), clothesLevel)
  assert.equal(clothesFloor(...clothesPoint(entry.x, -pad.far - 0.1)), undefined)
})

test('a walker climbs the steps, opens the door and goes all the way to the shoe room', () => {
  const { s, p, walk } = customer(entry.x, -4)
  assert.ok(!inClothes(s.x, s.z))
  // The shut door stops them on the landing.
  const [, d] = walk(4)
  assert.ok(d > -1 && d < -0.1, d)
  assert.equal(p.surface(s.x, s.z), clothesLevel)
  assert.equal(clothesDoor.action(s), 'open')
  assert.ok(clothesDoor.use(s))
  assert.ok(!s.clothesOut, 'the door should swing in, away from the customer')
  clothesDoor.advance(s, 1, false)
  assert.ok(walk(1.6)[1] > 1)
  assert.ok(inClothes(s.x, s.z) && indoors(s.x, s.z))
  // Round the free-standing rail, along the dresses and through the passage.
  const path = [[3, 3.1], [0.95, 3.1], [0.95, 5], [1.05, 7.2], [3, 7.38], [5.2, 7.3], [5.2, 6]]
  for (const [x, z] of path) {
    let left = 200
    for (; left; left--) {
      const [u, v] = clothesCoords(s.x, s.z)
      if (Math.hypot(x - u, z - v) < 0.12) break
      s.yaw = inward - Math.atan2(x - u, z - v)
      p.step(0.05, 0, -1, false)
    }
    assert.ok(left, `stuck at ${clothesCoords(s.x, s.z).map(v => v.toFixed(2))} on the way to ${x} ${z}`)
  }
  assert.ok(inClothes(s.x, s.z))
})

test('the door shuts from inside and never closes on anyone', () => {
  const { s, p } = customer(entry.x - 0.3, 2.1, { ...open, yaw: inward + Math.PI })
  assert.equal(clothesDoor.action(s), 'close')
  assert.ok(clothesDoor.use(s))
  clothesDoor.advance(s, 1, true)
  assert.equal(s.clothesSwing, 0)
  assert.ok(p.start(...clothesPoint(entry.x, 0.05), 0).error)
  assert.ok(clothesDoor.use(s) && s.clothesOut)
  clothesDoor.advance(s, 1, true)
  assert.ok(Math.abs(clothesDoor.rotation(s) - entry.outwardAngle) < 1e-9)
  Object.assign(s, place(entry.x, -0.5))
  s.clothesOpen = false
  clothesDoor.advance(s, 0.2, false)
  assert.equal(s.clothesSwing, 1)
  const watch = doorWatch(), t = { clothesOpen: false, clothesSwing: 0 }
  assert.deepEqual([...watch(t), ...watch(t)], [])
  t.clothesOpen = true
  assert.deepEqual(watch(t), [{ kind: 'shop', move: 'open' }])
})

test('there is room to stand before every display, and nothing can be walked through', () => {
  const { p, s } = customer(3, 1.5, open)
  const free = (x, d) => !p.start(...clothesPoint(x, d), 0).error
  for (const r of fittings) {
    assert.ok(!free((r.left + r.right) / 2, (r.front + r.back) / 2), JSON.stringify(r))
    const near = []
    for (let x = r.left - 0.6; x <= r.right + 0.6; x += 0.1) for (let d = r.front - 0.6; d <= r.back + 0.6; d += 0.1)
      if (free(x, d)) near.push([x, d])
    assert.ok(near.length > 4, `no way to ${JSON.stringify(r)}`)
  }
  for (const at of [officeChair, seller]) assert.ok(!free(...at))
  for (const at of [[3, 4.45], [0.1, 4.5], [6.2, 5.6], [entry.x + 1.6, 0.25], [room.right + 0.1, 3], [3, room.back + 0.1]]) assert.ok(!free(...at), at.join())
  // Every fitting stays inside the walls and clear of the swing of the door.
  for (const r of fittings) {
    assert.ok(r.left >= room.left && r.right <= room.right && r.front >= room.front && r.back <= room.back)
    const x = Math.max(r.left, Math.min(r.right, opening.right)), d = Math.max(r.front, 0.14)
    assert.ok(Math.hypot(x - (entry.x + entry.width / 2), d - 0.14) > (r.left > opening.right ? 0.1 : entry.width) || r.right < opening.left || r.left > opening.right || d > 1.3)
  }
  // Walk hard at the walls of both rooms.
  for (let i = 0; i < 24; i++) {
    Object.assign(s, i % 2 ? place(3.2, 1.6) : place(1.1, 7.2), { yaw: i * Math.PI / 12, clothesOpen: false, clothesSwing: 0 })
    for (let k = 0; k < 60; k++) p.step(0.05, 0, -1, true)
    p.stop()
    assert.ok(inClothes(s.x, s.z), `left through the wall at ${i}`)
  }
})

test('the rest of the block stays solid, and the flats above are out of the way', () => {
  const { p } = customer(3, -5)
  for (const x of [-2, -0.7, 7.2, 9]) for (const d of [0.4, 2, 5]) assert.ok(p.start(...clothesPoint(x, d), 0).error, `${x} ${d}`)
  assert.ok(byClothes(...clothesPoint(3, 3)) && !byClothes(...clothesPoint(-1, 3)) && !byClothes(...clothesPoint(3, -2)))
  assert.ok(clothesBlocked(...clothesPoint(entry.x + 1.4, -1.67), {}), 'the rail should be solid')
  assert.equal(clothesCeiling(...clothesPoint(3, 3)), clothesLevel + height)
  assert.equal(clothesCeiling(...clothesPoint(entry.x, 0.1)), clothesLevel + entry.height)
  assert.equal(clothesCeiling(...clothesPoint(3, 3), clothesLevel + 3), Infinity)
})

test('a jump stays under the ceiling, friends arrive in the same shop, and the tiles sound like tiles', () => {
  const { s, p } = customer(3, 1.6, open)
  p.jump()
  let high = 0
  for (let i = 0; i < 40; i++) {
    p.step(0.03, 0, 0, false)
    high = Math.max(high, s.jump)
  }
  assert.ok(high > 0.3 && high <= height - 1.85, high)
  assert.ok(!p.onRoof && inClothes(s.x, s.z))
  for (let slot = 0; slot < 6; slot++) for (const at of [[3, 1.6], [3, 7.38]]) {
    const guest = p.beside({ ...place(...at), yaw: slot }, [], slot)
    assert.ok(inClothes(guest.x, guest.z) && !p.start(guest.x, guest.z, 0).error)
  }
  const [x, z] = clothesPoint(3, 1.6)
  assert.equal(footing(town)({ x, z, season: 1 }), 'tile')
})

class Batch {
  p = []
  face(points, colour, uv, order = [0, 1, 2, 0, 2, 3]) {
    for (const i of order) {
      const q = points[i]
      this.p.push(...(q.isVector3 ? q.toArray() : q))
    }
  }
  finish(parent) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial())
    parent.add(mesh)
    return mesh
  }
}
function openShop() {
  const scene = new THREE.Scene(), surface = () => new THREE.Texture()
  const c = Math.cos(frontAngle), s = Math.sin(frontAngle), [ox, oz] = clothesPoint(-along, 0)
  const local = (u, y, w) => new THREE.Vector3(ox + c * u - s * w, ground + y, oz + s * u + c * w)
  const tops = []
  const update = clothesShop({
    scene, surface, Batch, local, box() {}, rod() {}, porchLight() {}, roof: { awning() {} }, angle: frontAngle, base: ground,
    steps: { add: (p, angle, width, depth, top) => tops.push([p, width, depth, top]) },
  })
  return { scene, update, tops, root: scene.children.find(o => o.isGroup) }
}

test('the shop is fitted on the approach, hidden from afar, and light enough for a phone', () => {
  const { root, update, tops } = openShop(), far = root.position.clone().add(new THREE.Vector3(70, 0, 0))
  const [x, z] = clothesPoint(0, 0), state = { mode: 'walk', ...open }
  assert.ok(Math.hypot(root.position.x - x, root.position.z - z) < 1e-6 && Math.abs(root.position.y - clothesLevel) < 1e-6)
  assert.equal(tops.length, porch.length)
  assert.ok(tops.every(([, , , top]) => top > ground && top <= clothesLevel + 1e-9))
  update(far, state)
  const before = root.children.length
  update(root.position, state)
  assert.equal(root.children.length, before + 1)
  const interior = root.children.at(-1)
  assert.ok(interior.visible)
  update(far, state)
  assert.ok(!interior.visible)
  let meshes = 0, triangles = 0
  const matrix = new THREE.Matrix4()
  const fits = (what, low, high) => {
    assert.ok(low.x > room.left - 0.12 && high.x < room.right + 0.12, `${what} ${low.x} ${high.x}`)
    assert.ok(-high.z > -0.02 && -low.z < room.back + 0.12, `${what} ${-high.z} ${-low.z}`)
    assert.ok(low.y > -0.12 && high.y < height + 0.13, `${what} ${low.y} ${high.y}`)
  }
  interior.traverse(mesh => {
    if (!mesh.isMesh) return
    meshes++
    const { index, attributes: { position } } = mesh.geometry
    triangles += (index ?? position).count / 3 * (mesh.isInstancedMesh ? mesh.count : 1)
    const box = new THREE.Box3().setFromBufferAttribute(position)
    if (!mesh.isInstancedMesh) return fits('print', box.min, box.max)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { min, max } = box.clone().applyMatrix4(matrix)
      fits(`piece ${i}`, min, max)
    }
  })
  assert.ok(meshes < 16, meshes)
  assert.ok(triangles < 7e5, triangles)
})

test('every garment on the rails has been drawn, and the shop stays modest', () => {
  const all = Object.values(range).flat()
  for (const id of all) assert.ok(crops[id], id)
  assert.ok(new Set(all).size >= 28, new Set(all).size)
  // Prints never run off their sheet or over one another.
  const boxes = Object.entries(crops)
  for (const [id, [x, y, w, h]] of boxes) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= 2048, id)
    for (const [other, [a, b, c, d]] of boxes) if (other !== id)
      assert.ok(x >= a + c || a >= x + w || y >= b + d || b >= y + h, `${id} over ${other}`)
  }
  assert.ok(partition.left > 1.2, 'the passage to the shoes is too narrow')
})
