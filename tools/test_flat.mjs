import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { wingId, upperOutline } from '../src/novostroyekPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { standing, walkView } from '../src/walkView.js'
import { natureMap } from '../src/ambience.js'
import { neighbourhoodCats } from '../src/cats.js'
import { pocket } from '../src/pocket.js'
import { elevations } from '../src/frontage.js'
import {
  stairBay, stairBlocked, stairDoor, stairEntry, stairLocal, stairPoint, inStairs, rise as stairRise,
  apartmentDoor, flatRoom, halfWidth, stairCeiling, yardOpening, gableOpening,
} from '../src/stairPlan.js'
import { flatStep, flatDepth, flatBlocked, furniture, rooms, yardWindows, cactusWindow, casements, screen, wallScreen } from '../src/flatPlan.js'
import { foodPlay } from '../src/foodPlay.js'
import { nearbyThing } from '../src/fireworks.js'
import { cells } from '../src/flatFabrics.js'
import { textileCells } from '../src/flatTextiles.js'
import { tileCells } from '../src/flatTiles.js'
import { batch } from '../src/shopBatch.js'
import { blockedByVisitor, facing, loopOffset, nearTV, picture, sets, tvProjection } from '../src/television.js'
import { apartment } from '../src/apartment.js'
import { stairwell } from '../src/stairwell.js'
import {
  advanceWindows, airing, sashAngle, sashBlocked, windowAction,
} from '../src/casements.js'
import { sampler } from '../src/paving.js'
import { readTown, readHeights } from './townData.mjs'

const town = readTown()
const H = sampler(readHeights())

function stairVisit() {
  const [x, z] = stairPoint(stairEntry.x, 3)
  const s = { x, z, yaw: -stairBay.angle, mode: 'walk', season: 1 }
  const p = walker(town, s, true, H, H)
  function move(right, back, dt, run = false) {
    p.step(dt, right, back, run)
    p.stop()
    return stairLocal(s.x, s.z)
  }
  return { s, p, move }
}

test('Novostroyek 4 has one moving leaf, a safe threshold and solid adjacent panels', () => {
  const { p, s, move } = stairVisit()
  assert.equal(stairDoor.action(s), 'open')
  assert.ok(move(0, -1, 1, true)[1] > 0.36)
  assert.ok(stairDoor.use(s))
  stairDoor.advance(s, 0.05, false)
  assert.ok(move(0, -1, 0.25)[1] > 0)
  stairDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 0.75)[1] < -1.45)
  s.yaw += Math.PI
  assert.equal(stairDoor.action(s), 'close')
  stairDoor.use(s)
  stairDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 1)[1] < 0)
  assert.ok(stairDoor.use(s))
  assert.ok(s.stairOut)
  stairDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 1.2)[1] > 3)
  for (const u of [-2.3, -0.95, -0.12, 1.39, 3.56]) assert.ok(p.start(...stairPoint(u, -0.15), 0).error)
  for (const w of [-3, -5, -7, -9]) assert.ok(p.start(...stairPoint(1.9, w), 0).error)
})

test('nine flights reach floor five and return over the same treads without jumping or crossing rails', () => {
  const { p, s, move } = stairVisit()
  stairDoor.use(s)
  stairDoor.advance(s, 1, true)
  const walkTo = (axis, goal) => {
    for (let n = 0; n < 280; n++) {
      const delta = goal - stairLocal(s.x, s.z)[axis]
      if (Math.abs(delta) < 0.04) return p.stop()
      const sign = Math.sign(delta)
      p.step(0.016, axis ? 0 : sign, axis ? sign : 0, false)
      assert.ok(!s.jump)
    }
    assert.fail(JSON.stringify({ axis, goal, step: s.stairStep, at: stairLocal(s.x, s.z) }))
  }
  for (const dir of [1, -1]) {
    for (let j = 0; j < 9; j++) {
      const i = dir === 1 ? j : 8 - j
      walkTo(0, i % 2 ? -0.72 : 0.72)
      walkTo(1, -3.3)
      const side = Math.sign(stairLocal(s.x, s.z)[0])
      assert.ok(side * move(-side, 0, 0.56, true)[0] >= 0.34)
      walkTo(0, side * 0.72)
      const level = dir === 1 ? i + 1 : i
      walkTo(1, level % 2 ? -5.54 : -1.1)
      assert.equal(s.stairStep, level * 8)
      assert.ok(Math.abs(p.surface(s.x, s.z) - stairBay.sill - s.stairStep * stairRise) < 0.001)
      if (level > 0) assert.equal(stairDoor.action(s), undefined)
      const friend = p.beside({ ...s, y: p.surface(s.x, s.z) })
      assert.ok(inStairs(friend.x, friend.z))
      assert.ok(Math.abs(friend.stairStep - s.stairStep) <= 6)
      if (level === 9) {
        walkTo(0, -0.71)
        assert.ok(move(0, 1, 1)[1] < -4.8)
        walkTo(1, -5.54)
      }
    }
  }
  assert.ok(move(0, 1, 1.6)[1] > 2)
  assert.equal(s.stairStep, 0)
})

test('only the right door on landing two opens, and its threshold is safe from either side', () => {
  const { p, s, move } = stairVisit()
  const [x, z] = stairPoint(0, -flatDepth)
  Object.assign(s, { x, z, yaw: -stairBay.angle - Math.PI / 2 })
  for (const n of [8, 40, 56, 72]) {
    s.stairStep = n
    assert.equal(apartmentDoor.action(s), undefined)
    assert.ok(p.start(...stairPoint(halfWidth + 1.3, -flatDepth), 0, false, false, n).error)
  }
  s.stairStep = flatStep
  assert.ok(move(0, -1, 0.85)[0] < halfWidth - 0.29)
  const heading = s.yaw
  assert.ok(apartmentDoor.use(s))
  assert.equal(s.yaw, heading)
  apartmentDoor.advance(s, 1, true)
  assert.ok(move(0, -1, 0.31)[0] > halfWidth)
  s.yaw += Math.PI
  assert.equal(apartmentDoor.action(s), undefined)
  assert.ok(move(0, 1, 0.8)[0] > halfWidth + 1.4)
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 1.05)[0] > halfWidth + 0.29)
  assert.ok(apartmentDoor.use(s))
  assert.ok(s.apartmentOut)
  apartmentDoor.advance(s, 1, false)
  assert.ok(move(0, -1, 0.54)[0] < halfWidth - 0.35)
})

test('a dropped snack is within reach from the landing only through an open apartment door', () => {
  const { p, s } = stairVisit()
  const [x, z] = stairPoint(halfWidth - .75, -flatDepth)
  Object.assign(s, { x, z, yaw: -stairBay.angle - Math.PI / 2, stairStep: flatStep, jump: 0 })
  const [u, v] = stairPoint(halfWidth + .8, -flatDepth)
  const drops = new Map([[1, { x: u, z: v, y: p.surface(u, v), k: 'alenka', r: 4, age: 1, time: .1 }]])
  assert.equal(nearbyThing(drops, s, p), undefined)
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 1, false)
  assert.equal(nearbyThing(drops, s, p), 1)
})

test('leaving the apartment door open from inside keeps the stairs clear in both directions', () => {
  const { s, move } = stairVisit()
  function place(u, w, step) {
    const [x, z] = stairPoint(u, w)
    Object.assign(s, { x, z, stairStep: step })
  }
  place(halfWidth + 1.46, -flatDepth, flatStep)
  s.yaw = -stairBay.angle + Math.PI / 2
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 1, false)
  assert.ok(s.apartmentOut)
  assert.ok(move(0, -1, 1.25)[0] < 1)
  s.yaw = -stairBay.angle
  for (const u of [0.38, 0.76, 0.93]) {
    place(u, -2.87, 19)
    assert.ok(move(0, -1, 1.34)[1] < -5.6)
    assert.equal(s.stairStep, flatStep)
    assert.ok(move(0, 1, 1.34)[1] > -3.6)
    assert.ok(s.stairStep < flatStep)
  }
  // Returning to the stairs mid-close must not sweep the player into a rail.
  place(0, -flatDepth, flatStep)
  s.yaw -= Math.PI / 2
  assert.ok(apartmentDoor.use(s))
  apartmentDoor.advance(s, 0.08, false)
  place(0.8, -4.1, flatStep - 1)
  apartmentDoor.advance(s, 0.1, false)
  assert.ok(s.apartmentOpen)
})

test('the two courtyard panes line up with the stair bay and recessed end panel on landing 2', () => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  const base = stairBay.sill
  const sides = elevations(upper.ring, upper.entrances).filter(side => yardOpening(side, base))
  assert.equal(sides.length, 2)
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  for (const side of sides) {
    const win = side.doors.length ? yardWindows.kitchen : yardWindows.computer
    const { left, right, sill, head } = yardOpening(side, base)
    const u = (left + right) / 2
    const [x, z] = stairPoint(halfWidth + win.x, -flatDepth - win.outside)
    assert.ok(left > 0 && right < side.length)
    assert.ok(Math.hypot(x - side.x - u * Math.cos(side.angle), z - side.z - u * Math.sin(side.angle)) < 0.002)
    const eye = flatStep * stairRise + 1.62
    assert.ok(sill < eye && eye < head)
    // Only glass may stand between the player and the courtyard at eye height.
    const ray = new THREE.Raycaster(new THREE.Vector3(win.x, 1.62, -win.outside - 1.25),
      new THREE.Vector3(0, 0, 1), 0, 1.3)
    const hits = ray.intersectObject(group)
    assert.ok(hits.length && hits.every(hit => hit.object.material.transparent))
    assert.ok(flatBlocked(win.x, win.outside + 0.2))
    ray.ray.origin.y = 0.4
    assert.ok(ray.intersectObject(group).some(hit => !hit.object.material.transparent))
  }
})

test('the cactus bedroom looks through all three panes and the end wall above the bed', () => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  const base = stairBay.sill - 0.23
  const sides = elevations(upper.ring, upper.entrances).filter(s => gableOpening(s, base))
  assert.equal(sides.length, 1)
  const [side] = sides
  const flatWindow = gableOpening(side, base)
  const { left, right, sill, head } = flatWindow
  const { d, width, outside } = cactusWindow
  for (const [u, sign] of [[left, -1], [right, 1]]) {
    const [x, z] = stairLocal(side.x + u * Math.cos(side.angle), side.z + u * Math.sin(side.angle))
    assert.ok(Math.abs(x - halfWidth - outside) < 0.015)
    assert.ok(Math.abs(-z - flatDepth - d - sign * width / 2) < 0.001)
  }
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  for (const depth of [d - 0.68, 2.261, d + 0.68]) {
    const eye = stairBay.sill + flatStep * stairRise + 1.62 - base
    assert.ok(sill < eye && eye < head)
    const ray = new THREE.Raycaster(new THREE.Vector3(4.75, 1.62, -depth), new THREE.Vector3(1, 0, 0), 0, 2)
    const hits = ray.intersectObject(group)
    assert.ok(hits.length && hits.every(hit => hit.object.material.transparent))
    ray.ray.origin.y = 0.78
    assert.ok(ray.intersectObject(group).some(hit => !hit.object.material.transparent))
    assert.ok(flatBlocked(rooms.cactus[2], depth))
  }
})

test('a walk past the flat never forces the remaining furniture or reveals it before upload', () => {
  const update = stairwell(new THREE.Group(), () => new THREE.Texture())
  const eye = new THREE.Vector3(stairBay.x - 7, stairBay.sill + 1.6, stairBay.z)
  const state = { season: 3, timeOfDay: 'daytime' }
  const steps = update.furnish.ahead(), flat = update.furnish.at
  steps.next()
  update(eye, state)
  assert.equal(flat.visible, false)
  assert.equal(steps.next().done, false)
  update.furnish()
  update(eye, state)
  assert.equal(flat.visible, false)
  update.furnish.sent()
  update(eye, state)
  assert.equal(flat.visible, true)
  update(eye, { ...state, pitch: 0 }, 0, undefined, true)
  assert.equal(flat.visible, false, 'street-level software view uses the lit panes')
  update(eye, { ...state, pitch: -.5 }, 0, undefined, true)
  assert.equal(flat.visible, true, 'looking up')
  update(eye, { ...state, pitch: 0, windows: { kitchen: { swing: 1 } } }, 0, undefined, true)
  assert.equal(flat.visible, true, 'open windows')
  eye.x -= 50
  update(eye, state)
  assert.equal(flat.visible, false)
})

test('the stairwell plaster hides the edges of the flat floor, ceiling and partitions', () => {
  const root = new THREE.Group()
  const update = stairwell(root, () => new THREE.Texture())
  const level = stairBay.sill + flatStep * stairRise
  update(new THREE.Vector3(stairBay.x, level, stairBay.z), { season: 1, timeOfDay: 'daytime' })
  root.updateMatrixWorld()
  const direction = new THREE.Vector3(Math.cos(stairBay.angle), 0, Math.sin(stairBay.angle))
  for (const [d, height] of [
    [-4.03, -0.06], [-4.1, 2.72],
    [rooms.hall[1], 1.68], [rooms.toilet[1], 1.27], [rooms.bath[1], 1.39],
    [rooms.kitchen[1] + 0.04, 1.21], // Just past the landing window frame.
  ]) {
    const [x, z] = stairPoint(halfWidth - 0.2, -flatDepth - d)
    const ray = new THREE.Raycaster(new THREE.Vector3(x, level + height, z), direction, 0, 0.4)
    const [paint, behind] = ray.intersectObject(root)
    assert.ok(paint?.object.material.map && Math.abs(paint.distance - 0.2) < 0.0001, [d, height].join(','))
    assert.ok(behind && behind.distance - paint.distance > 0.003, [d, height].join(','))
  }
})

test('turning to the study wall leaves the far fittings out of the draw', () => {
  const flat = new THREE.Group()
  apartment(flat, () => new THREE.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, stairBay.sill + stairRise * flatStep, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  const camera = new THREE.PerspectiveCamera(64, 16 / 9, .12, 6300)
  camera.position.set(5.1, 1.62, 1.33).applyMatrix4(flat.matrixWorld)
  const fixtures = flat.wallBoxes.parent.children
  const triangles = meshes => meshes.reduce((n, mesh) => n + mesh.geometry.index.count / 3 * (mesh.count ?? 1), 0)
  function facing(heading) {
    camera.rotation.set(.1, -heading * Math.PI / 180, 0, 'YXZ')
    camera.updateMatrixWorld()
    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    return fixtures.filter(mesh => mesh.intersectsFrustum(frustum))
  }
  const wall = facing(210), hall = facing(90)
  assert.ok(wall.includes(flat.wallBoxes))
  assert.ok(flat.wallBoxes.material.depthWrite && !flat.wallBoxes.material.transparent)
  assert.ok(flat.wallBoxes.renderOrder < 0)
  assert.ok(triangles(wall) < triangles(fixtures) / 2)
  assert.ok(triangles(hall) > triangles(wall) + 100000)
  assert.deepEqual(facing(210).map(m => m.id), wall.map(m => m.id))
})

test('flat joinery, fabrics and furniture have distinct front surfaces', () => {
  const group = new THREE.Group()
  apartment(group, () => new THREE.Texture())
  group.updateMatrixWorld()
  // Sight lines through the spots where overlapping fronts used to alternate.
  for (const [name, from, direction] of [
    ['bath trim', [1.12, 0.524, 2.65], [0, 0, -1]],
    ['chair rail', [2.476, 0.746, 3.83], [0, 0, 1]],
    ['coats', [5.46, 1.076, -0.376], [1, 0, 0]],
    ['kitchen door casing', [2.085, 2.104, 2.88], [0, 0, 1]],
    ['lounge armrest', [0.6, 0.378, -2.512], [-1, 0, 0]],
    ['balcony drape', [3.3685, 1.5, -6.13], [0, 0, -1]],
    ['bathroom tiles', [0.7, 2.3, 2.2], [-1, 0, 0]],
    ['brown tiles by the bath', [0.9, 1, 2.2], [0, 0, -1]],
    ['toilet cupboard', [0.9, 1.2, 1.2], [-1, 0, 0]],
    ['passage cupboards', [2.6, 1.4, 1.4], [1, 0, 0]],
    ['cupboard over the passage', [2.4, 2.4, 1.7], [0, 0, 1]],
  ]) {
    const ray = new THREE.Raycaster(new THREE.Vector3(...from), new THREE.Vector3(...direction))
    const [front, behind] = ray.intersectObject(group)
    assert.ok(front && front.distance < 0.8, name)
    assert.ok(!behind || behind.distance - front.distance > 0.001, name)
  }
})

// Stand in the flat at metres from the entrance, looking away from it at
// heading 0 and across the hall at a quarter turn.
function flatVisit() {
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, mode: 'walk', season: 1 }
  const p = walker(town, s, true, H, H)
  const stand = (u, d, heading = 0) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    Object.assign(s, { x, z, yaw: -stairBay.angle - heading, pitch: 0, stairStep: flatStep })
    assert.ok(!p.start(x, z, 0, false, false, flatStep).error, [u, d].join())
  }
  const at = () => {
    const [u, w] = stairLocal(s.x, s.z)
    return [u - halfWidth, -w - flatDepth]
  }
  const floor = stairBay.sill + flatStep * stairRise
  return { s, p, stand, at, floor }
}

test('the bedroom jamb, open door and oval table leave room around their corners', () => {
  const { p, stand, at } = flatVisit()
  stand(3.48, 5.66)
  assert.ok(flatBlocked(3.44, 5.67), 'bedroom jamb')
  stand(4.48, 5.02)
  assert.ok(flatBlocked(4.39, 4.96), 'tip of the leaf')
  stand(1.24, 5.68)
  for (let i = 0; i < 60; i++) {
    p.step(.01, -1, 0, false)
    assert.ok(!flatBlocked(...at()), 'clear of the tabletop')
  }
  const [x, d] = at()
  assert.ok(x < .59 && d < 5.58, 'slid around the curved edge towards the sofa at ' + [x, d])
  assert.ok(flatBlocked(1.33, 6.155), 'widest point of the oval')
})

test('the couches seat a walker and all three beds let one lie down, within the room only', () => {
  const { s, p, stand, at, floor } = flatVisit()
  for (const [name, u, d, heading, lying] of [
    ['armchair', 0.7, 2.8, -Math.PI / 2],
    ['sofa', 1.4, 6.1, -Math.PI / 2],
    ['sofa', 0.8, 5.3, -Math.PI / 2],
    ['returnSeat', 1.4, 6.9, -1.3],
    // Made up for the night, it is a bed for whoever looks at the pillow, and a sofa otherwise.
    ['sofaBed', 4.6, -1.8, -Math.PI / 2],
    ['sofaBed', 4.6, -2.7, -Math.PI / 2, true],
    ['sofaBed', 4.6, -1.9, -2.37, true],
    ['studyChair', 5.1, -1.9, Math.PI / 2],
    ['wc', 1.42, -1.1, -Math.PI / 2],
    // Four places around one table, picked by looking at them.
    ['kitchenStool', 2.55, -3.6, Math.PI],
    ['bench', 2.6, -3.58, 2.7],
    ['trestle', 1.86, -4.5, Math.PI / 2],
    ['windowBench', 1.86, -4.5, 2.2],
    ['catBed', 4.8, 5, Math.PI / 2, true],
    ['cactusBed', 5.2, 2.6, 0, true],
  ]) {
    stand(u, d, heading)
    const room = flatRoom(s.x, s.z)
    assert.ok(p.toggleSeat(), name)
    assert.equal(!!s.seat.lying, !!lying, name)
    assert.equal(s.stairStep, flatStep)
    const [x, y] = at(), [a, b, c, e] = furniture[name]
    assert.ok(x > a && x < c && y > b && y < e, name)
    const eye = p.surface(s.x, s.z) + eyeHeight(s) - floor
    assert.ok(lying ? eye > 0.7 && eye < 1 : eye > 1.2 && eye < 1.4, name + eye)
    // Nothing can be opened or used from under the blanket.
    assert.equal(windowAction(s), undefined)
    // A bite can be had anywhere.
    const bag = pocket(() => {}, () => null), meal = foodPlay({ s, player: p, bag, inside: () => false, hold: id => { s.food = id; meal.held() } })
    bag.buyFood('buratino')
    s.food = 'buratino'
    meal.held()
    const full = s.foodLeft
    assert.ok(meal.press(), name)
    meal.release()
    for (let i = 0; i < 160; i++) {
      p.step(.02, 0, 0, false)
      meal.step(.02)
    }
    assert.ok(s.seat && s.food === 'buratino' && s.foodLeft === full - 1, name)
    s.food = null
    const position = standing(s, p)
    assert.ok(p.toggleSeat())
    assert.equal(s.seat, null)
    assert.equal(s.stairStep, flatStep)
    assert.equal(flatRoom(s.x, s.z), room, name)
    assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error, name)
    // A reload while sitting should also leave us in this room.
    const view = walkView(s, p, { position, lens: 68 })
    assert.equal(flatRoom(view.x, view.z), room, name)
    assert.equal(view.stairStep, flatStep, name)
    assert.ok(!p.start(view.x, view.z, 0, false, false, flatStep).error, name)
  }
  // The study sofa is right behind the passage wall.
  stand(2.8, -1.8, Math.PI / 2)
  assert.equal(p.seatAction(), undefined)
  stand(4.8, 5, -Math.PI / 2)
  assert.equal(p.seatAction(), undefined)
  // The same spot one floor up is another flat.
  stand(4.8, 5, Math.PI / 2)
  assert.ok(p.seatAction().lying)
  s.stairStep = flatStep + 16
  assert.equal(p.seatAction(), undefined)
})

test('holding forward leads past the cooker into the kitchen and back out of it', () => {
  const { p, stand, at } = flatVisit()
  const go = (u, d, degrees, there) => {
    stand(u, d, (degrees * Math.PI) / 180)
    for (let i = 0; i < 420; i++) {
      p.step(.012, 0, -1, false)
      if (there(...at())) return true
    }
    p.stop()
    return false
  }
  // From the doorway towards the window, aiming a little to the right.
  const into = [], out = []
  for (let turn = 190; turn <= 250; turn += 5) if (go(2.62, -3.2, turn, (u, d) => d < -4.3)) into.push(turn)
  for (let turn = 5; turn <= 65; turn += 5) if (go(1.8, -4.5, turn, (u, d) => d > -3.2)) out.push(turn)
  assert.ok(into.length >= 6, `in: ${into}`)
  assert.ok(out.length >= 6, `out: ${out}`)
})

test('all three visitors have a clear place on the landing or in the flat, even at a cramped seat', () => {
  const { s, p, stand, floor } = flatVisit()
  function visit(host, inside) {
    const guests = []
    for (const slot of [1, 2, 3]) {
      const at = p.beside(host, [], slot)
      assert.ok(inside(at))
      assert.ok(!p.start(at.x, at.z, 0, false, false, at.stairStep).error)
      for (const other of [host, ...guests]) assert.ok(Math.hypot(at.x - other.x, at.z - other.z) > .5)
      guests.push(at)
    }
    return guests
  }
  const [x, z] = stairPoint(-.72, -1.1)
  visit({ x, z, y: stairBay.sill, yaw: -stairBay.angle }, at => inStairs(at.x, at.z) && at.stairStep <= 6)
  // A spot selected from the first tread still has to clear the boxes
  // when the guest starts walking at ground level.
  const [a, b] = stairPoint(1.13, -2.18)
  visit({ x: a, z: b, y: stairBay.sill + stairRise, yaw: -stairBay.angle }, at => inStairs(at.x, at.z) && at.stairStep <= 7)
  for (const [u, d, heading] of [[1.42, -1.1, -Math.PI / 2], [4.8, 5, Math.PI / 2]]) {
    stand(u, d, heading)
    assert.ok(p.toggleSeat())
    const guests = visit({ x: s.x, z: s.z, y: floor, yaw: s.yaw, seatYaw: s.seat.yaw, lying: s.seat.lying },
      at => at.stairStep === flatStep && flatRoom(at.x, at.z))
    assert.ok(p.toggleSeat(guests))
    assert.ok(flatRoom(s.x, s.z))
    for (const at of guests) assert.ok(Math.hypot(at.x - s.x, at.z - s.z) > .5)
  }
})

test('only one walker fits on a bed and a friend arrives on the floor beside it', () => {
  const { s, p, stand, floor } = flatVisit()
  for (const [u, d, heading] of [[4.8, 5, Math.PI / 2], [5.2, 2.6, 0], [1.4, 6.1, -Math.PI / 2]]) {
    stand(u, d, heading)
    const room = flatRoom(s.x, s.z)
    p.toggleSeat()
    const friend = { x: s.x, z: s.z, y: floor, yaw: s.yaw, seatYaw: s.seat.yaw, ...(s.seat.lying && { lying: true }) }
    const spot = p.beside(friend)
    assert.equal(flatRoom(spot.x, spot.z), room)
    assert.equal(spot.stairStep, flatStep)
    const { lying } = s.seat
    p.toggleSeat()
    assert.ok(!p.start(spot.x, spot.z, 0, false, false, flatStep).error)
    stand(u, d, heading)
    if (lying) assert.equal(p.seatAction(friend), undefined)
    else assert.ok(Math.hypot(p.seatAction(friend).x - friend.x, p.seatAction(friend).z - friend.z) > 0.5)
  }
})

test('every window in the flat opens and closes from inside, moving the walker out of its way', () => {
  const { s, p, stand, at } = flatVisit()
  const run = () => { for (let i = 0; i < 80; i++) advanceWindows(s, 0.02, false) }
  let moved = 0
  for (const [name, u, d, heading] of [
    ['kitchen', 1.42, -4.9, Math.PI],
    ['kitchen', 1.7, -4.6, Math.PI],
    ['computer', 5.3, -3.2, Math.PI + 0.4],
    ['cactus', 5.4, 2.5, Math.PI / 2],
    ['living', 1.5, 7.4, -0.3],
    ['balcony', 4.7, 7.6, 0],
    ['balcony', 4.4, 7.3, 0.3],
  ]) {
    delete s.windows
    stand(u, d, heading)
    assert.equal(windowAction(s), 'openWindow', name)
    assert.ok(p.openWindow())
    run()
    assert.deepEqual(s.windows, { [name]: { open: true, swing: 1 } })
    assert.ok(Math.abs(sashAngle(s, name) - casements[name].angle) < 1e-9)
    assert.equal(flatRoom(s.x, s.z), name)
    if (Math.hypot(at()[0] - u, at()[1] - d) > 0.01) moved++
    assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error, name)
    // The sash is solid where it now stands.
    const { hinge, along, into, width, angle } = casements[name]
    const tip = i => hinge[i] + (along[i] * Math.cos(angle) + into[i] * Math.sin(angle)) * width
    assert.ok(sashBlocked(tip(0), tip(1), s), name)
    assert.ok(airing(s) > 0.5)
    assert.equal(windowAction(s), 'closeWindow', name)
    assert.ok(p.openWindow())
    run()
    assert.equal(sashAngle(s, name), 0)
    assert.ok(!sashBlocked(tip(0), tip(1), s))
    assert.equal(airing(s), 0)
  }
  assert.ok(moved > 0)
  // Look away, stand too far back or be on another floor and it stays shut.
  for (const [u, d, heading] of [[1.7, -4.6, 0], [2.3, -3.6, Math.PI]]) {
    stand(u, d, heading)
    assert.equal(windowAction(s), undefined)
  }
  stand(1.7, -4.6, Math.PI)
  s.stairStep = flatStep + 16
  assert.equal(windowAction(s), undefined)
})

test('stepping aside at the kitchen window leaves space for a moving friend', () => {
  const { s, p, stand, floor } = flatVisit()
  const [x, z] = stairPoint(halfWidth + 1.883, -flatDepth + 4.633)
  const near = { x, z, y: floor }, away = { x: x + 3, z, y: floor }
  for (const guest of [near, { ...near, told: away }, { ...away, told: near }]) {
    delete s.windows
    stand(1.361, -4.981, 2.4)
    assert.ok(Math.hypot(x - s.x, z - s.z) > .6)
    assert.ok(p.openWindow([guest]))
    advanceWindows(s, 1, true)
    assert.equal(s.windows.kitchen.swing, 1)
    assert.ok(Math.hypot(x - s.x, z - s.z) >= .6)
    assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error)
  }
})

test('a crowded balcony keeps the sash still until there is room to step aside', () => {
  const { s, p, stand, floor } = flatVisit()
  stand(4.639, 7.83, .35)
  const [x, z] = stairPoint(halfWidth + 4.291, -flatDepth - 7.3085)
  const before = [s.x, s.z]
  assert.equal(windowAction(s), 'openWindow')
  assert.ok(!p.openWindow([{ x, z, y: floor }]))
  advanceWindows(s, 1, true)
  assert.equal(windowAction(s), 'openWindow')
  assert.deepEqual([s.x, s.z], before)
  assert.ok(p.openWindow([{ x, z, y: floor + 3 }]))
  advanceWindows(s, 1, true)
  assert.equal(s.windows.balcony.swing, 1)
  assert.ok(!p.start(s.x, s.z, 0, false, false, flatStep).error)
})

test('the balcony sash can swing away from a walker beside the plant', () => {
  const { s, p } = flatVisit()
  for (const [u, d, swing] of [[5.15, 7.112, 1], [4.992, 7.13, .85]]) {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    Object.assign(s, { x, z, stairStep: flatStep, yaw: -stairBay.angle, windows: { balcony: { open: true, swing } } })
    assert.ok(!sashBlocked(u, d, s))
    assert.equal(windowAction(s), 'closeWindow')
    assert.ok(p.openWindow())
    assert.deepEqual([s.x, s.z], [x, z])
    for (let i = 0; i < 60; i++) advanceWindows(s, .02, false)
    assert.equal(s.windows.balcony.swing, 0)
  }
})

test('a remote turn cannot swing the sash across a walker between two clear angles', () => {
  for (const [name, u, d, reduced] of [['kitchen', 1.36, -4.99, true], ['balcony', 4.323333, 7.52, false]]) {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    for (const open of [false, true]) {
      const sash = { open, swing: +!open }
      const s = { x, z, stairStep: flatStep, windows: { [name]: sash } }
      assert.ok(!stairBlocked(x, z, s))
      for (let i = 0; i < 40; i++) advanceWindows(s, .05, reduced)
      assert.notEqual(sash.swing, +open, name)
      assert.ok(!sashBlocked(u, d, s))
      s.x = 0
      advanceWindows(s, 2, reduced)
      assert.equal(sash.swing, +open, name)
    }
  }
})

test('a swinging sash waits for a walker in its way and jumps to the end with reduced motion', () => {
  const { s, p, stand } = flatVisit()
  stand(4.4, 7.3, 0.3)
  p.openWindow()
  advanceWindows(s, 0.4, false)
  const { swing } = s.windows.balcony
  assert.ok(swing > 0.3 && swing < 0.5)
  const [x, z] = stairPoint(halfWidth + 4.75, -flatDepth - 7.78)
  Object.assign(s, { x, z })
  for (let i = 0; i < 80; i++) advanceWindows(s, 0.02, false)
  const held = s.windows.balcony.swing
  assert.ok(held < 1)
  assert.ok(!sashBlocked(4.75, 7.78, s))
  stand(4.2, 7.1, 0)
  advanceWindows(s, 0.02, true)
  assert.equal(s.windows.balcony.swing, 1)
})

test('opening windows clear the frames, curtains, plants and furniture around them', () => {
  for (const season of [0, 3]) {
    const group = new THREE.Group()
    const update = apartment(group, () => new THREE.Texture())
    const s = { season, windows: {} }
    const pose = swing => {
      for (const name in casements) s.windows[name] = { open: true, swing }
      update(s)
      group.updateMatrixWorld()
    }
    pose(0) // The first update also furnishes the corner for this season.
    // Whatever a window moves, apart from the net curtains, belongs to a sash.
    const meshes = []
    group.traverse(o => { if (o.isMesh) meshes.push(o) })
    const before = new Map(meshes.map(o => [o, o.matrixWorld.clone()]))
    pose(1)
    const cloth = o => o.matrixWorld.determinant() < 0.9
    const others = meshes.filter(o => before.get(o).equals(o.matrixWorld) || cloth(o))
    assert.equal(others.filter(cloth).length, 2)
    assert.ok(meshes.length - others.length >= 5 * 3)
    // The flat batches faces from many rooms in one mesh. Split the batches
    // so a short segment at one window can skip distant furniture.
    const alignInstances = []
    const batchSize = 64 * 3 // vertices in 64 triangles
    const obstacles = others.flatMap(mesh => {
      const { geometry, material } = mesh
      material.side = THREE.DoubleSide
      if (mesh.isInstancedMesh) {
        const pieces = Array.from({ length: mesh.count }, () => new THREE.Mesh(geometry, material))
        alignInstances.push(() => pieces.forEach((piece, i) => {
          mesh.getMatrixAt(i, piece.matrixWorld)
          piece.matrixWorld.premultiply(mesh.matrixWorld)
        }))
        return pieces
      }
      if (!geometry.index || geometry.index.count <= batchSize) return mesh
      const { position } = geometry.toNonIndexed().attributes
      const pieces = []
      for (let i = 0; i < position.count; i += batchSize) {
        const part = new THREE.BufferGeometry()
        part.setAttribute('position', new THREE.BufferAttribute(position.array.subarray(i * 3, (i + batchSize) * 3), 3))
        const piece = new THREE.Mesh(part, material)
        piece.matrixWorld = mesh.matrixWorld
        pieces.push(piece)
      }
      return pieces
    })
    const boxes = obstacles.map(({ geometry }) => {
      if (!geometry.boundingBox) geometry.computeBoundingBox()
      return new THREE.Box3()
    })
    const ray = new THREE.Raycaster()
    const from = new THREE.Vector3(), to = new THREE.Vector3()
    const clear = (a, b, label) => {
      ray.set(a, to.copy(b).sub(a).normalize())
      ray.far = a.distanceTo(b)
      const path = new THREE.Box3().setFromPoints([a, b]).expandByScalar(1e-6)
      const near = obstacles.filter((_, i) => boxes[i].intersectsBox(path))
      assert.deepEqual(ray.intersectObjects(near, false).map(h => h.point.toArray().map(v => +v.toFixed(3))), [], label)
    }
    for (let i = 1; i <= 14; i++) {
      const swing = 0.3 + i / 20
      pose(swing)
      for (const align of alignInstances) align()
      obstacles.forEach((mesh, j) => boxes[j].copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld))
      for (const name in casements) {
        const { hinge, along, into, width, low, high } = casements[name]
        const angle = sashAngle(s, name), c = Math.cos(angle), n = Math.sin(angle)
        const point = (v, u, y, off) => v.set(hinge[0] + (along[0] * c + into[0] * n) * u + (into[0] * c - along[0] * n) * off, y,
          -hinge[1] - (along[1] * c + into[1] * n) * u - (into[1] * c - along[1] * n) * off)
        const label = [season, name, swing.toFixed(2)].join(' ')
        for (let j = 0; j <= 6; j++) {
          const y = low + 0.01 + ((high - low - 0.02) * j) / 6
          for (const off of [-0.044, 0.002]) clear(point(from, 0.06, y, off).clone(), point(to, width - 0.004, y, off).clone(), label)
        }
        // The lever stands proud of the frame.
        const y = (low + high) / 2
        clear(point(from, width - 0.026, y, 0.002).clone(), point(to, width - 0.026, y, 0.046).clone(), label + ' lever')
      }
    }
  }
})

test('an open window lets rain and birds into the flat but keeps snowy footsteps outside', () => {
  const mix = natureMap(town)
  const [x, z] = stairPoint(halfWidth + 1.6, -flatDepth - 7.2)
  const hear = (air, more) => mix({ x, z, yaw: 0, season: 1, overcast: false, weather: 'clear', timeOfDay: 'daytime', air, ...more })
  const shut = hear(0), open = hear(0.6)
  assert.ok(shut.sheltered && !open.sheltered)
  assert.equal(shut.birds, 0)
  assert.ok(open.birds > 0.02)
  const wet = { weather: 'rain', overcast: true }
  assert.ok(hear(0.6, wet).rain > hear(0, wet).rain * 1.4)
  for (const air of [0, 0.6]) assert.equal(hear(air, { season: 3 }).snow, 0)
  const s = { x, z, stairStep: flatStep, windows: { living: { open: true, swing: 1 } } }
  const near = airing(s)
  const [X, Z] = stairPoint(halfWidth + 1.6, -flatDepth + 4.3)
  assert.ok(near > airing({ ...s, x: X, z: Z }) && airing({ ...s, x: X, z: Z }) > 0)
  assert.equal(airing({ ...s, stairStep: flatStep + 16 }), 0)
})

test('the computer room TV is reachable past the open door and only from the front', () => {
  const look = (u, d, heading = 0) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    return { x, z, stairStep: flatStep, mode: 'walk', yaw: -stairBay.angle - heading }
  }
  const here = look(5.2, -2)
  assert.ok(nearTV(here))
  assert.ok(flatBlocked(screen.x, screen.d))
  assert.ok(!flatBlocked(5.2, -2))
  assert.ok(!nearTV({ ...here, mode: 'map' }))
  assert.ok(!nearTV({ ...here, stairStep: flatStep + 16 }))
  assert.ok(!nearTV(look(5.2, -2, Math.PI)))
  assert.ok(!nearTV(look(screen.x, 0.1, Math.PI)))
  assert.ok(!nearTV(look(4.54, -1.05, 0.97)))
  assert.ok(nearTV(look(4.54, -1.92, 0.97)))
  assert.ok(!nearTV(look(4.11, -3.34, 0.61)))
})

test('the living room TV answers from the sofa, the armchair and the desk, when looked at', () => {
  const look = (u, d, heading, more) => {
    const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
    return { x, z, stairStep: flatStep, mode: 'walk', pitch: 0, yaw: -stairBay.angle - heading, ...more }
  }
  // The heading from a place in the room to the middle of the glass.
  const at = (u, d) => Math.atan2(wallScreen.x - u, wallScreen.d - d)
  for (const [u, d] of [[1.6, 6.6], [0.45, 4.4], [1.9, 5.1]]) assert.equal(nearTV(look(u, d, at(u, d))), 'lounge')
  assert.equal(nearTV(look(-0.25, 6.25, at(-0.25, 6.25), { seat: {} })), 'lounge')
  assert.equal(nearTV(look(5.2, -2, 0)), 'study')
  for (const s of [
    look(1.6, 6.6, at(1.6, 6.6) + Math.PI), look(1.6, 6.6, at(1.6, 6.6) - 0.6), look(1.6, 6.6, at(1.6, 6.6), { pitch: 0.7 }),
    look(1.3, 1.8, at(1.3, 1.8)), look(4.2, 6.4, -Math.PI / 2), look(1.6, 6.6, at(1.6, 6.6), { stairStep: flatStep + 16 }),
    look(1.6, 6.6, at(1.6, 6.6), { mode: 'map' }),
  ]) assert.ok(!nearTV(s))
})

test('the in-world TV follows the actual walking lens from either side of the cabinet', () => {
  // Check the rendered glass as well as the projection. A bookcase or a
  // cabinet upright in front of it would otherwise show through the player.
  const flat = new THREE.Group()
  apartment(flat, () => new THREE.Texture())
  flat.updateMatrixWorld()
  for (const sign of [-1, 0, 1]) {
    const start = new THREE.Vector3(screen.x, screen.y, -screen.d + 0.45)
    const target = new THREE.Vector3(screen.x + sign * screen.width * 0.48, screen.y, -screen.d)
    const ray = new THREE.Raycaster(start, target.clone().sub(start).normalize())
    const [hit] = ray.intersectObject(flat)
    assert.ok(hit && hit.point.distanceTo(target) < 0.001)
  }
  // Nothing hangs or stands before the wide glass, seen from the sofa.
  for (const u of [-0.48, 0, 0.48]) for (const v of [-0.48, 0.48]) {
    const start = new THREE.Vector3(0.3, 1.31, -6.25)
    const target = new THREE.Vector3(wallScreen.x, wallScreen.y + v * wallScreen.height, -wallScreen.d + u * wallScreen.width)
    const [hit] = new THREE.Raycaster(start, target.clone().sub(start).normalize()).intersectObject(flat)
    assert.ok(hit && hit.point.distanceTo(target) < 0.006)
  }
  for (const [w, h, fov, offset] of [[1440, 900, 73, -0.85], [375, 820, 64, 0.3], [640, 320, 28, 0]]) {
    const camera = new THREE.PerspectiveCamera(fov, w / h, 0.12, 1000)
    const point = (u, v, d) => {
      const [x, z] = stairPoint(halfWidth + screen.x + u, -flatDepth - screen.d + d)
      return new THREE.Vector3(x, stairBay.sill + flatStep * stairRise + screen.y + v, z)
    }
    camera.position.copy(point(offset, 0.64, 1.45))
    camera.lookAt(point(0.12, 0.05, 0))
    camera.updateMatrixWorld()
    const projection = tvProjection(camera, w, h)
    for (const u of [0, 0.5, 1]) for (const v of [0, 0.5, 1]) {
      const pixel = new THREE.Vector3(640 * u, 480 * v, 0).applyMatrix4(projection)
      const corner = point((u - 0.5) * screen.width, (0.5 - v) * screen.height, 0).project(camera)
      assert.ok(Math.abs(pixel.x - (corner.x + 1) * w / 2) < 0.01)
      assert.ok(Math.abs(pixel.y - (1 - corner.y) * h / 2) < 0.01)
    }
    assert.ok(facing(projection, w, h))
    camera.rotateY(Math.PI)
    camera.updateMatrixWorld()
    assert.equal(tvProjection(camera, w, h), undefined)
  }
  // The set in the living room is turned to the sofa. Its left edge, for
  // somebody sitting there, is the one by the window.
  const [w, h] = [1280, 720], camera = new THREE.PerspectiveCamera(60, w / h, 0.12, 1000)
  const point = (x, y, d) => {
    const [X, z] = stairPoint(halfWidth + x, -flatDepth - d)
    return new THREE.Vector3(X, stairBay.sill + flatStep * stairRise + y, z)
  }
  camera.position.copy(point(0.2, 1.31, 6.1))
  camera.lookAt(point(wallScreen.x, 1.4, 6.5))
  camera.updateMatrixWorld()
  const projection = tvProjection(camera, w, h, sets.lounge)
  for (const u of [0, 1]) for (const v of [0, 1]) {
    const pixel = new THREE.Vector3(960 * u, 540 * v, 0).applyMatrix4(projection)
    const corner = point(wallScreen.x, wallScreen.y + (0.5 - v) * wallScreen.height, wallScreen.d + (0.5 - u) * wallScreen.width).project(camera)
    assert.ok(Math.abs(pixel.x - (corner.x + 1) * w / 2) < 0.01 && Math.abs(pixel.y - (1 - corner.y) * h / 2) < 0.01)
  }
  assert.ok(facing(projection, w, h, sets.lounge))
})

test('the programme starts when the middle of the glass comes into view', () => {
  const shift = x => new THREE.Matrix4().makeTranslation(x, 0, 0)
  assert.ok(!facing(undefined, 1000, 800))
  assert.ok(facing(shift(300), 1000, 800) && facing(shift(-310), 1000, 800))
  assert.ok(!facing(shift(-330), 1000, 800) && !facing(shift(690), 1000, 800))
})

test('a friend crossing the view hides the embedded player until the line of sight clears', () => {
  const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - screen.d)
  const centre = new THREE.Vector3(x, stairBay.sill + flatStep * stairRise + screen.y, z)
  const camera = new THREE.PerspectiveCamera()
  camera.position.copy(centre).add(new THREE.Vector3(-2, 0.8, 0))
  const visitor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.3))
  visitor.position.lerpVectors(camera.position, centre, 0.5)
  visitor.updateMatrixWorld()
  assert.ok(blockedByVisitor(camera, [visitor]))
  visitor.visible = false
  assert.ok(!blockedByVisitor(camera, [visitor]))
  visitor.visible = true
  visitor.position.z += 0.6
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor]))
  visitor.position.lerpVectors(camera.position, centre, 1.4)
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor]))
  // Somebody by the edge of the wide set hides its picture as well.
  const { glass, spots } = sets.lounge
  camera.position.set(0, -0.2, 2.6).applyMatrix4(glass)
  visitor.position.lerpVectors(camera.position, spots[1], 0.5)
  visitor.rotation.setFromRotationMatrix(glass)
  visitor.updateMatrixWorld()
  assert.ok(blockedByVisitor(camera, [visitor], sets.lounge))
  visitor.position.set(1.2, -0.4, 1.2).applyMatrix4(glass)
  visitor.updateMatrixWorld()
  assert.ok(!blockedByVisitor(camera, [visitor], sets.lounge))
})

test('a local tape fits the TV glass at its original aspect with normal depth testing', () => {
  for (const [videoWidth, videoHeight] of [[1050, 720], [640, 480], [480, 720]]) {
    const mesh = picture({ videoWidth, videoHeight })
    mesh.geometry.computeBoundingBox()
    const size = mesh.geometry.boundingBox.getSize(new THREE.Vector3())
    assert.ok(Math.abs(size.x / size.y - videoWidth / videoHeight) < 1e-6)
    assert.ok(size.x <= screen.width + 1e-6 && size.y <= screen.height + 1e-6)
    assert.ok(mesh.material.map.isVideoTexture && mesh.material.depthTest)
    const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - screen.d)
    assert.ok(Math.abs(Math.hypot(mesh.position.x - x, mesh.position.z - z) - 0.002) < 1e-6)
    assert.ok(Math.abs(mesh.position.y - (stairBay.sill + flatStep * stairRise + screen.y)) < 1e-6)
  }
})

test('TV clock corrects drift and late joins without seeking across a normal loop seam', () => {
  assert.equal(loopOffset(17000, 0, 0), undefined)
  assert.equal(loopOffset(17000, NaN, 0), undefined)
  assert.equal(loopOffset(17000, 42.5, 16.8), undefined)
  assert.equal(loopOffset(85100, 42.5, 42.4), undefined)
  assert.equal(loopOffset(95500, 42.5, 0), 10.5)
  assert.equal(loopOffset(4000, 42.5, 5.8), 4)
})

test('bathroom layout leaves a clear approach to the sink with a full tub on the right', () => {
  const [left, , right] = rooms.bath
  const [l, a, r, b] = furniture.bath
  const [x, d, end, far] = furniture.basin
  assert.ok(r - l >= 1.7 && b - a >= 0.65 && l > left && r < right)
  assert.ok(far < a && end < 0.7)
  const centre = (d + far) / 2
  for (let u = right + 0.4; u > end + 0.23; u -= 0.025) assert.ok(!flatBlocked(u, centre))
  assert.ok(flatBlocked((x + end) / 2, centre))
  assert.ok(flatBlocked((l + r) / 2, (a + b) / 2))
})

test('the kitchen door folds back along the passage, under a cupboard at the height of the doors', () => {
  const level = stairBay.sill + flatStep * stairRise
  const ceiling = d => stairCeiling(...stairPoint(halfWidth + 2.62, -flatDepth - d), flatStep) - level
  assert.ok(Math.abs(ceiling(-1.4) - 2.68) < 1e-6)
  for (const d of [-2.2, -2.6, -3]) assert.ok(Math.abs(ceiling(d) - 2.1) < 1e-6)
  assert.ok(Math.abs(ceiling(-4) - 2.68) < 1e-6)
  // The leaf stands against the cupboards and leaves the kitchen wall free.
  for (let d = 0; d > -3.65; d -= 0.025) assert.ok(!flatBlocked(2.62, d), String(d))
  assert.ok(flatBlocked(3, -2.6) && !flatBlocked(2.66, -3.6))
})

test('the living room wraps behind the stairwell without changing floors or the indoor viewpoint', () => {
  const { s, p, move } = stairVisit()
  const level = stairBay.sill + flatStep * stairRise
  const [x, z] = stairPoint(halfWidth + 1.25, -flatDepth - 2.083)
  Object.assign(s, { x, z, stairStep: flatStep, bob: 0 })
  const eye = eyeHeight(s)
  assert.ok(eye > 1.6 && eye < 1.65)
  assert.ok(move(-1, 0, 0.5)[0] > halfWidth + 0.38)
  assert.ok(move(-1, 0, 0.5)[0] < halfWidth)
  assert.equal(flatRoom(s.x, s.z), 'living')
  assert.equal(s.stairStep, flatStep)
  assert.equal(eyeHeight(s), eye)
  assert.equal(p.surface(s.x, s.z), level)
  assert.equal(stairCeiling(s.x, s.z, flatStep), level + 2.68)
  assert.ok(move(0, 1, 1)[1] < -flatDepth - rooms.living[1])
})

test('every cloth, rug and picture in the flat has its own space on the pattern sheet', () => {
  for (const [sheet, height] of [[cells, 1536], [textileCells, 2048], [tileCells, 1152]]) {
    const patterns = Object.entries(sheet)
    for (const [i, [key, [x, y, w, h]]] of patterns.entries()) {
      assert.ok(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= height, key)
      for (const [other, [a, b, c, e]] of patterns.slice(i + 1))
        assert.ok(x + w <= a || a + c <= x || y + h <= b || b + e <= y, key + ' over ' + other)
    }
  }
})

test('printed cloth keeps its scale around bends and repeats without a seam', () => {
  const group = new THREE.Group(), cloth = new THREE.MeshBasicMaterial()
  const { sheet, finish } = batch(group)
  // Two metres of cloth hang over an edge, with uneven spacing between rows.
  const rows = [[0, 1], [0.1, 1], [0.8, 1], [1, 1], [1, 0.7], [1, 0]].map(([d, y]) => [[0, y, d], [0.4, y, d]])
  sheet(cloth, rows, { size: 0.8 })
  finish()
  const uv = group.children[0].geometry.getAttribute('uv')
  const down = [0, 0.1, 0.8, 1, 1.3, 2]
  for (const [i, length] of down.entries()) {
    const turns = (length / 0.8) % 2
    assert.ok(Math.abs(1 - uv.getY(i * 2) - (turns > 1 ? 2 - turns : turns)) < 1e-6)
    assert.ok(Math.abs(uv.getX(i * 2 + 1) - 0.5) < 1e-6)
  }
})

test('flat furniture leaves a path past the coat rack, lounge and bedroom chairs', () => {
  for (const key of ['coatRack', 'stool', 'writing', 'sofa', 'coffee', 'console', 'chest', 'bedroomTV', 'bagChair',
    'corner', 'heater', 'catTree', 'worktable', 'studyChair', 'bench', 'table']) {
    const [l, a, r, b] = furniture[key]
    assert.ok(flatBlocked((l + r) / 2, (a + b) / 2), key)
  }
  function aisle(x, d, toX, toD) {
    const steps = Math.ceil(Math.hypot(toX - x, toD - d) / 0.025)
    for (let i = 0; i <= steps; i++) {
      const u = x + (toX - x) * i / steps, v = d + (toD - d) * i / steps
      assert.ok(!flatBlocked(u, v), `passage at ${u}, ${v}`)
    }
  }
  aisle(0, 0, 5.69, 0)
  aisle(1.34, 0, 1.34, 4.65)
  aisle(1.34, 4.65, 1.84, 4.65)
  aisle(1.84, 4.65, 1.84, 7.08)
  aisle(1.84, 5.35, 4.37, 5.35)
  aisle(4.37, 5.35, 4.37, 7.4)
  aisle(4.27, 0, 4.27, 2.76)
  aisle(4.57, 0, 4.57, -2.31)
})

test('walk the furnished second-floor flat, visit Nyusha and return to the stairs in both seasons', () => {
  for (const season of [1, 3]) {
    const { p, s } = stairVisit()
    const [x, z] = stairPoint(0, -flatDepth)
    Object.assign(s, { x, z, season, stairStep: flatStep, yaw: -stairBay.angle - Math.PI / 2 })
    assert.equal(apartmentDoor.action(s), 'open')
    apartmentDoor.use(s)
    apartmentDoor.advance(s, 1, false)
    s.yaw = -stairBay.angle
    const height = stairBay.sill + flatStep * stairRise
    function walkTo(u, d, room) {
      for (let i = 0; i < 320; i++) {
        const [a, b] = stairLocal(s.x, s.z)
        const du = u + halfWidth - a, dw = -flatDepth - d - b
        if (Math.abs(du) < 0.035 && Math.abs(dw) < 0.035) {
          p.stop()
          assert.equal(flatRoom(s.x, s.z), room)
          assert.equal(s.stairStep, flatStep)
          assert.ok(Math.abs(p.surface(s.x, s.z) - height) < 0.001)
          return
        }
        const horizontal = Math.abs(du) >= 0.035
        p.step(0.012, horizontal ? Math.sign(du) : 0, horizontal ? 0 : Math.sign(dw), false)
      }
      assert.fail(JSON.stringify({ goal: [u, d, room], at: stairLocal(s.x, s.z) }))
    }
    walkTo(1.34, 0, 'hall')
    walkTo(1.34, rooms.living[1] + 0.1, 'living')
    assert.ok(Math.abs(stairCeiling(s.x, s.z, s.stairStep) - height - 2.1) < 0.001)
    walkTo(1.34, 4.65, 'living')
    walkTo(1.84, 7.06, 'living')
    walkTo(1.84, 5.35, 'living')
    walkTo(4.37, 5.35, 'nyusha')
    const pets = neighbourhoodCats(new THREE.Scene(), H)
    s.yaw -= Math.PI / 2
    assert.equal(pets.action(s, p.surface)?.name, 'Nyusha')
    assert.ok(pets.pet(s, p.surface))
    s.yaw = -stairBay.angle
    walkTo(4.37, 7.41, 'balcony')
    assert.ok(p.start(...stairPoint(halfWidth + 4.37, -flatDepth - 8.05), 0, false, false, flatStep).error)
    walkTo(4.37, 5.35, 'nyusha')
    walkTo(1.84, 4.65, 'living')
    walkTo(1.34, 0, 'hall')
    walkTo(4.27, 2.76, 'cactus')
    walkTo(4.27, 0, 'hall')
    walkTo(4.54, -2.31, 'computer')
    const friend = p.beside({ ...s, y: height })
    assert.equal(friend.stairStep, flatStep)
    walkTo(5.2, -3.25, 'computer')
    walkTo(5.2, -2.31, 'computer')
    walkTo(4.54, 0, 'hall')
    walkTo(2.665, -1.105, 'passage')
    walkTo(1.23, -1.105, 'toilet')
    walkTo(2.665, -2.71, 'passage')
    walkTo(0.98, -2.71, 'bath')
    // Past the stool and the cooker, along the table to the window and back.
    walkTo(2.6, -3.57, 'kitchen')
    walkTo(2.17, -3.57, 'kitchen')
    walkTo(2.17, -3.98, 'kitchen')
    walkTo(2.02, -4.06, 'kitchen')
    walkTo(1.87, -4.3, 'kitchen')
    walkTo(1.6, -4.85, 'kitchen')
    walkTo(1.6, -4.3, 'kitchen')
    walkTo(1, -4.3, 'kitchen')
    walkTo(1.08, -3.75, 'kitchen')
    walkTo(1.08, -4.06, 'kitchen')
    walkTo(2.02, -4.06, 'kitchen')
    walkTo(2.17, -3.98, 'kitchen')
    walkTo(2.17, -3.57, 'kitchen')
    walkTo(2.6, -3.57, 'kitchen')
    walkTo(2.665, -2.71, 'passage')
    walkTo(2.665, 0, 'hall')
    walkTo(-1.26, 0, undefined)
  }
})
