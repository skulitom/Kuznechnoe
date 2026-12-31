import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { installCanvas, paint } from './pageParts.mjs'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { roofField } from '../src/roofWalk.js'
import { indoors } from '../src/ambience.js'
import { footing } from '../src/footing.js'
import { humMap } from '../src/townHums.js'
import { doorWatch } from '../src/doorAudio.js'
import { classicPrint } from '../src/classicPrint.js'
import { cards } from '../src/classicRange.js'
import { food } from '../src/foodPlan.js'
import { allStalls } from '../src/wares.js'
import { shopPrint } from '../src/sunPrint.js'
import { charcoal, grainSack } from '../src/grocerSacks.js'
import { grocerPrint } from '../src/grocerPrint.js'
import { bay, levels, loose, stock } from '../src/grocerStock.js'
import { grocer } from '../src/grocer.js'
import {
  bags, bonnet, chest, cooler, counter, crates, deli, doorstep, entry, greens, grocerAngle, grocerCeiling, grocerCoords, grocerDoor,
  grocerFloor, grocerId, grocerLevel, grocerPoint, inGrocer, lot, openAllDay, rack, radiators, sacks, shell, sill, store,
} from '../src/grocerPlan.js'

const town = readTown()
const H = sampler(readHeights())
const place = (x, d) => {
  const [a, b] = grocerPoint(x, d)
  return { x: a, z: b }
}
// Facing the back wall from the road.
const inward = -grocerAngle
function customer(x, d, more = {}, roof) {
  const s = { ...place(x, d), mode: 'walk', yaw: inward, pitch: 0, season: 1, ...more }
  const p = walker(town, s, true, H, H, [], roof)
  p.reset()
  const walk = (seconds, sideways = 0) => {
    p.step(seconds, sideways, -1, false)
    p.stop()
    return grocerCoords(s.x, s.z)
  }
  return { s, p, walk }
}

test('the plan sits inside the mapped outline and turns points into coordinates and back', () => {
  const [, ring] = town.buildings.find(([id]) => id === grocerId)
  for (const [x, z] of ring) {
    const [u, d] = grocerCoords(x, z)
    assert.ok(u > -0.35 && u < shell.width + 0.35 && d > -0.35 && d < shell.depth + 0.35, `${u} ${d}`)
  }
  const [u, d] = grocerCoords(...grocerPoint(3.2, 1.7))
  assert.ok(Math.abs(u - 3.2) < 1e-9 && Math.abs(d - 1.7) < 1e-9)
  // The step and the floor stay clear of the ground, within one stride.
  for (let x = 0.3; x < shell.width; x += 0.4) for (let d = -0.7; d < shell.depth; d += 0.35)
    assert.ok(H(...grocerPoint(x, d)) + 0.1 < grocerLevel, `${x} ${d}`)
  assert.ok(grocerFloor(...grocerPoint(entry.x, -0.6)) - H(...grocerPoint(entry.x, -0.9)) < 0.3)
  assert.equal(grocerFloor(...grocerPoint(entry.x, -doorstep.out - 0.1)), undefined)
})

test('from the grocer doorstep a player can reach around the open jamb to the deli, but not through the wall', () => {
  const { p } = customer(2.83, .198, openAllDay)
  const reach = (x, d) => p.shelfReach(place(x, d), grocerLevel + 1.77, grocerLevel + .83)
  assert.ok(reach(2.425, .3))
  assert.ok(!reach(2.425, .09))
})

test('the green door stands open in the daytime, so anyone can walk straight in and out', () => {
  const { s, p, walk } = customer(entry.x, -3, openAllDay)
  assert.ok(!inGrocer(s.x, s.z))
  assert.ok(walk(2.6)[1] > 1.5)
  assert.ok(inGrocer(s.x, s.z) && indoors(s.x, s.z))
  assert.equal(p.surface(s.x, s.z), grocerLevel)
  s.yaw += Math.PI
  assert.ok(walk(2.6)[1] < -1.5)
  assert.ok(!inGrocer(s.x, s.z))
  // The leaf itself is solid where it rests along the wall.
  for (const along of [0.3, 0.8, 1.2]) {
    const { x, z } = place(entry.x + entry.width / 2 + along * Math.cos(0.227), -entry.w - along * Math.sin(0.227) - 0.1)
    assert.ok(p.start(x, z, 0).error)
  }
})

test('the door can be shut and opened from either side, and never closes on anyone', () => {
  const { s, p, walk } = customer(entry.x, -1.9, openAllDay)
  assert.equal(grocerDoor.action(s), 'close')
  assert.ok(grocerDoor.use(s))
  grocerDoor.advance(s, 1, false)
  assert.equal(s.grocerSwing, 0)
  assert.ok(walk(1.5)[1] < -0.3)
  assert.equal(grocerDoor.action(s), 'open')
  assert.ok(grocerDoor.use(s))
  assert.ok(!s.grocerOut)
  grocerDoor.advance(s, 1, false)
  assert.ok(walk(1.5)[1] > 1)
  Object.assign(s, place(entry.x, 0.1))
  s.grocerOpen = false
  grocerDoor.advance(s, 0.2, false)
  assert.equal(s.grocerSwing, 1)
  Object.assign(s, place(entry.x - 0.2, 2.2))
  s.yaw = inward + Math.PI
  assert.ok(grocerDoor.use(s))
  grocerDoor.advance(s, 1, true)
  assert.equal(s.grocerSwing, 0)
  assert.ok(p.start(...grocerPoint(entry.x, 0.1), 0).error)
  assert.ok(grocerDoor.use(s) && s.grocerOut)
  grocerDoor.advance(s, 1, true)
  assert.ok(Math.abs(grocerDoor.rotation(s) - entry.outwardAngle) < 1e-9)
  // Nobody hears the door that was open before the walk began.
  const watch = doorWatch(), t = { ...openAllDay }
  assert.deepEqual([...watch(t), ...watch(t)], [])
  t.grocerOpen = false
  assert.deepEqual(watch(t), [{ kind: 'timber', move: 'close' }])
})

test('customers can reach every shelf, and the walls, counter and red door stay solid', () => {
  const { s, p } = customer(entry.x, 1.9, openAllDay)
  const free = (x, d) => !p.start(...grocerPoint(x, d), 0).error
  for (let x = 2.75; x < 10.6; x += 0.1) assert.ok(free(x, 1.3), `aisle at ${x}`)
  // Up to the deli case, along the freezers and round the end of the counter.
  for (const [x, d] of [[2.75, 0.6], [2.75, 1.75], [5.3, 1.8], [8, 1.75], [10, 1.6], [10.2, 3.7], [10.3, 2.4]]) assert.ok(free(x, d), `${x} ${d}`)
  const middle = r => [(r.left + r.right) / 2, (r.front + r.back) / 2]
  for (const spot of [counter, cooler, chest, bonnet, deli, store, rack, crates, sacks, greens, ...radiators].map(middle)) assert.ok(!free(...spot), spot.join())
  for (const [x, d] of [[4.9, 3.6], [1.2, 1.4], [0.1, 2], [6, 0.1], [6, 5.1], [shell.width - 0.1, 1.4], [shell.width - 0.1, 3], [entry.x + 1.1, 0]]) assert.ok(!free(x, d), `${x} ${d}`)
  // Walk hard at each wall. A diagonal run can slide along the window ledge
  // and leave by the open door even when starting well away from it.
  for (const open of [true, false]) {
    s.grocerOpen = open
    s.grocerSwing = +open
    for (let i = 0; i < 24; i++) {
      Object.assign(s, place(3.2 + (i % 3) * 3.4, 1.3), { yaw: i * Math.PI / 12 })
      for (let k = 0; k < 60; k++) {
        p.step(0.05, 0, -1, true)
        if (inGrocer(s.x, s.z)) continue
        const [x, d] = grocerCoords(s.x, s.z)
        assert.ok(open && d <= 0 && Math.abs(x - entry.x) < entry.width / 2, `left through the wall at ${i}`)
        break
      }
      p.stop()
    }
  }
  // From the end of the building the red door leads nowhere.
  const out = customer(shell.width + 1.2, 1.4, { ...openAllDay, yaw: inward + Math.PI / 2 })
  assert.ok(out.walk(1.5)[0] > shell.width)
})

test('the line from the fridges to the counter is as the photograph shows it, with no way behind', () => {
  // Fridges, deli case, red chest, white chest and counter, end to end.
  for (const [a, b] of [[cooler, deli], [deli, bonnet], [bonnet, chest], [chest, counter]]) assert.ok(a.right <= b.left && b.left - a.right < 0.62)
  for (const r of [bonnet, chest, counter]) assert.ok(Math.abs(r.front - 2.1) < 0.03)
  // The customers' side is a narrow aisle, with the green door opposite the red chest.
  const aisle = counter.front - shell.wall
  assert.ok(aisle > 1.7 && aisle < 2)
  assert.ok(entry.x > bonnet.left && entry.x < bonnet.right && radiators[0].left > entry.x + entry.width / 2)
  assert.ok(deli.right < entry.x - entry.width / 2)
  assert.ok(bay.left > store.right && bay.left + 4 * bay.wide < counter.right)
  // The door swings in without touching a freezer, and can still be passed.
  const { p, s } = customer(entry.x, 1.62, { grocerOpen: true, grocerSwing: 1, grocerOut: false })
  assert.ok(entry.width - entry.w < bonnet.front - 0.8)
  assert.ok(!p.start(...grocerPoint(entry.x + entry.width / 2, 1.64), 0).error)
  assert.ok(s)
})

test('there is headroom for a jump, friends arrive in the same room, and the roof can still be climbed', () => {
  const roof = roofField(H)
  const eave = (x, d) => {
    const [a, b] = grocerPoint(x, d)
    return new THREE.Vector3(a, lot.level + 3.261 + (d - shell.depth / 2) * 0.091, b)
  }
  roof.face([eave(-0.25, -0.58), eave(12.1, -0.58), eave(12.1, 5.41), eave(-0.25, 5.41)])
  const { s, p } = customer(5, 1.3, openAllDay, roof)
  p.jump()
  let high = 0
  for (let i = 0; i < 40; i++) {
    p.step(0.03, 0, 0, false)
    high = Math.max(high, s.jump)
  }
  assert.ok(high > 0.4 && high <= shell.height - 1.87)
  assert.ok(!p.onRoof && inGrocer(s.x, s.z))
  for (let slot = 0; slot < 6; slot++) {
    const guest = p.beside({ ...place(4 + slot, 1.3), yaw: slot }, [], slot)
    assert.ok(inGrocer(guest.x, guest.z) && !p.start(guest.x, guest.z, 0).error)
  }
  assert.equal(grocerCeiling(...grocerPoint(5, 2)), grocerLevel + shell.height)
  assert.equal(grocerCeiling(...grocerPoint(entry.x, 0)), grocerLevel + entry.height)
  assert.equal(grocerCeiling(...grocerPoint(5, 2), grocerLevel + 2.9), Infinity)
  const climber = customer(8, -1.6, openAllDay, roof)
  climber.p.jump()
  for (let i = 0; i < 34; i++) climber.p.step(0.03, 0, -1, true)
  assert.ok(climber.p.onRoof, 'could not climb the eave')
  // Up there the walls below do not get in the way.
  const before = grocerCoords(climber.s.x, climber.s.z)[1]
  for (let i = 0; i < 20; i++) climber.p.step(0.03, 0, -1, false)
  assert.ok(climber.p.onRoof && grocerCoords(climber.s.x, climber.s.z)[1] > before + 0.5)
})

test('tiles underfoot, a humming fridge and rain on the roof', () => {
  const [x, z] = grocerPoint(4.6, 1.6), [a, b] = grocerPoint(10.3, 3.4)
  assert.equal(footing(town)({ x, z, season: 1 }), 'tile')
  const at = humMap(town), day = { yaw: 0, season: 1, weather: 'clear', timeOfDay: 'daytime' }
  assert.ok(at({ ...day, x, z }, false, 0).fridge > 1.5 * at({ ...day, x: a, z: b }, false, 0).fridge)
  assert.equal(at({ ...day, x, z }, false, 0).sill, 0)
  assert.ok(at({ ...day, x, z, weather: 'rain' }, false, 0).sill > 0.1)
})

class Batch {
  p = []
  face(points, colour, uv, order = [0, 1, 2, 0, 2, 3]) { for (const i of order) this.p.push(...points[i]) }
  finish(parent) {
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial())
    parent.add(mesh)
    return mesh
  }
}
function openShop(box = () => {}) {
  const scene = new THREE.Scene(), surface = () => new THREE.Texture()
  const middle = grocerPoint(shell.width / 2, shell.depth / 2), a = grocerAngle - Math.PI
  const local = (u, y, w) => new THREE.Vector3(middle[0] + Math.cos(a) * u - Math.sin(a) * w, lot.level + y, middle[1] + Math.sin(a) * u + Math.cos(a) * w)
  const update = grocer({ shop: { local, box }, scene, surface, Batch })
  return { scene, surface, update, root: scene.children[0] }
}

test('the concrete tread and the raised lip below the green door follow the walk plan', () => {
  const boxes = []
  openShop((x, y, z, w, h, d) => {
    if (y + h / 2 <= sill + 1e-6)
      boxes.push({ x: shell.width / 2 - x, d: z + shell.depth / 2, width: w, depth: d, top: lot.level + y + h / 2 })
  })
  for (const x of [doorstep.left + 0.01, entry.x, doorstep.right - 0.01]) {
    for (const d of [-doorstep.out + 0.01, -0.4, -0.3, -0.1]) {
      const underfoot = boxes.filter(b => Math.abs(b.x - x) < b.width / 2 && Math.abs(b.d - d) < b.depth / 2)
      assert.ok(Math.abs(Math.max(...underfoot.map(b => b.top)) - grocerFloor(...grocerPoint(x, d))) < 1e-6)
    }
  }
})

test('the room is fitted on the approach, hidden from afar, and light enough for a phone', () => {
  const { root, update } = openShop(), far = root.position.clone().add(new THREE.Vector3(70, 0, 0))
  const state = { mode: 'walk', ...openAllDay }
  // The corner of the plan is where the building stands.
  const [x, z] = grocerPoint(0, 0)
  assert.ok(Math.hypot(root.position.x - x, root.position.z - z) < 1e-6 && Math.abs(root.position.y - lot.level - sill) < 1e-9)
  update(far, state)
  const before = root.children.length
  update(root.position.clone().add(new THREE.Vector3(32, 0, 0)), state)
  assert.equal(root.children.length, before, 'passing on the street leaves the shelves to idle time')
  update(root.position, state)
  assert.equal(root.children.length, before + 1)
  const interior = root.children.at(-1)
  assert.ok(interior.visible)
  update(far, state)
  assert.ok(!interior.visible)
  let meshes = 0, triangles = 0
  interior.traverse(mesh => {
    if (!mesh.isMesh) return
    meshes++
    const { index, attributes } = mesh.geometry
    triangles += (index ?? attributes.position).count / 3 * (mesh.isInstancedMesh ? mesh.count : 1)
  })
  assert.ok(meshes < 50, meshes)
  assert.ok(triangles < 6e5, triangles)
})

test('everything on sale exists, fits its shelf and stays inside the walls', () => {
  const { root, surface, update } = openShop()
  update(root.position, { mode: 'walk' })
  const { slots } = classicPrint(surface)
  const tall = key => slots.get(key).pack.size[1]
  const check = (rows, heights, top) => rows.forEach((row, j) => row.split(' ').forEach(key => {
    assert.ok(slots.has(key), key)
    if (heights) assert.ok(heights[j] + tall(key) < (heights[j + 1] ?? top) - 0.02, `${key} on shelf ${j}`)
  }))
  for (const name of ['tins', 'tea', 'cereal']) check(stock[name], levels.back, 2.38)
  check(stock.bread, levels.back.slice(2), 2.38)
  check(stock.cooler.map(row => row.replaceAll(' | ', ' ')), levels.cooler, 1.74)
  for (const row of stock.cooler) assert.equal(row.split(' | ').length, 4)
  check(stock.rack, levels.rack, 1.9)
  check(stock.deli, levels.deli, 1.29)
  check(stock.sweets, levels.sweets, 2.06)
  const all = Object.values(stock).flat().join(' ').split(' ').filter(key => key !== '|')
  assert.ok(new Set(all).size >= 85)
  for (const key of ['sgush', 'varenka', 'tushonka', 'buratino', 'doktor', 'alenka', 'slon']) assert.ok(all.includes(key), key)
  for (const [kind] of loose) assert.ok(cards[kind], kind)

  const matrix = new THREE.Matrix4()
  let packets = 0
  root.children.at(-1).traverse(mesh => {
    if (!mesh.isInstancedMesh) return
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { min, max } = box.clone().applyMatrix4(matrix)
      const sold = /^У станции/.test(mesh.name)
      if (sold) packets++
      const slack = sold ? -shell.wall + 0.01 : 0.02
      assert.ok(min.x > -slack && max.x < shell.width + slack, `${mesh.name} ${min.x} ${max.x}`)
      assert.ok(-max.z > (sold ? shell.wall - 0.01 : -0.25) && -min.z < shell.depth + slack, `${mesh.name} ${-max.z} ${-min.z}`)
      assert.ok(max.y < shell.height + 0.01, `${mesh.name} ${max.y}`)
    }
  })
  assert.ok(packets > 1200, packets)
  // Nothing in the freezers pokes out through their fronts.
  root.children.at(-1).traverse(mesh => {
    if (!mesh.isInstancedMesh || !/^У станции/.test(mesh.name)) return
    const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const { min, max } = box.clone().applyMatrix4(matrix)
      for (const r of [bonnet, chest]) if (max.y < 0.93 && min.x > r.left - 0.1 && max.x < r.right + 0.1 && -max.z > 1.8 && -min.z < r.back + 0.3)
        assert.ok(-max.z > r.front + 0.02 && -min.z < r.back - 0.02, `${mesh.name} at ${min.x.toFixed(2)} ${(-max.z).toFixed(2)}`)
    }
  })
})

test('the sack printing follows the cloth and the charcoal bag keeps a clear front', () => {
  for (const bag of bags) {
    const points = []
    let label
    grainSack({
      sheet(rows) { points.push(...rows.flat()) },
      skin(id, rows) {
        assert.equal(id, bag.id)
        label = rows
      },
    }, bag)
    assert.equal(Math.min(...points.map(p => p[1])), 0)
    for (const [x, y, d] of points) {
      assert.ok(y >= 0 && y <= .78)
      assert.ok(Math.abs(x - bag.x) <= bag.rx && Math.abs(d - bag.d) <= bag.rd)
    }
    // The two ends of each line of ink turn away from the aisle.
    for (const row of label) {
      const centre = row[row.length >> 1]
      assert.ok(centre[0] < row[0][0] && centre[0] < row.at(-1)[0])
    }
  }
  let label
  const print = {
    sheet() {},
    skin(id, rows) {
      assert.equal(id, 'coal')
      label = rows
    },
  }
  charcoal({ print, shop: { wall() {} } }, 0, 0, 0)
  for (const row of label) {
    assert.ok(row[0][2] < -.12 && row.at(-1)[2] > .12)
    for (let i = 1; i < row.length; i++) assert.ok(row[i][2] > row[i - 1][2])
  }
})

test('the station deli list and both pastry counters match their checkout prices', () => {
  const { root, update } = openShop()
  update(root.position, { mode: 'walk' })
  const { goods } = allStalls().find(shop => shop.parent === root.children.at(-1))
  assert.equal(food('bulochka').price, 70)
  installCanvas()
  const labels = []
  const context = new Proxy(paint, { get: (g, key) => key === 'fillText' ? text => labels.push(text) : g[key] })
  const surface = (w, h, draw) => { draw(context); return new THREE.Texture() }
  grocerPrint(surface)
  for (const id of ['doktor', 'sosiski', 'rossiysky', 'petmol', 'smetana', 'druzhba']) {
    const item = food(id), slot = labels.indexOf(item.name[0])
    assert.ok(slot >= 0, id)
    assert.equal(labels[slot + 1], item.price + ' ₽', id)
    assert.ok(goods.some(ware => ware.id === id && ware.price === item.price), id)
  }
  for (const [id, name] of [['bulochka', 'Булочки'], ['cheburek', 'Чебуреки'], ['pirozhok', 'Пирожки']]) {
    const prices = goods.filter(ware => ware.id === id).map(ware => ware.price)
    assert.deepEqual([...new Set(prices)], [food(id).price], id)
    assert.equal(labels[labels.indexOf(name) + 1], food(id).price + ' ₽', id)
  }
  shopPrint(surface)
  for (const [id, name] of [['bulochka', 'Булочка'], ['pirozhok', 'Пирожок'], ['sloyka', 'Слойка'], ['vatrushka', 'Ватрушка']])
    assert.ok(labels.some(label => String(label).replace(/\s+/g, ' ') === name + ' ' + food(id).price + ' ₽'), id)
})
