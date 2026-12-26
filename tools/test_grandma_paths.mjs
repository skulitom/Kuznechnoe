import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { beds, casements, flatDepth, flatStep, furniture } from '../src/flatPlan.js'
import { bedside } from '../src/flatSeats.js'
import { fits, flatAt, fresh } from '../src/fortPlan.js'
import { grandmaStops as stops, grandmaBlocked, grandmaPath, grandmaPrevious, grandmaSees, isGrandmaPosition } from '../src/grandmaPaths.js'
import { sampler } from '../src/landscape.js'
import { walkLens } from '../src/mouseLook.js'
import { flatRoom, halfWidth, stairBlocked, stairCeiling, stairFloor, stairPoint } from '../src/stairPlan.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights())
const s = { ...bedside, mode: 'walk', pitch: 0, season: 1 }
const player = walker(readTown(), s, true, H, H)
Object.assign(s, bedside)
const points = Object.values(stops)
function spot(u, d) {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
  return { x, z }
}

test('all stops connect by reversible paths without skipping a bend', () => {
  for (const a of points) {
    assert.equal(a.room, flatRoom(a.x, a.z))
    assert.ok(!player.start(a.x, a.z, 0, false, false, flatStep).error, a.name)
    for (const b of points) {
      const path = grandmaPath(a.name, b.name)
      assert.equal(new Set([a, ...path]).size, path.length + 1)
      let prev = a
      for (const next of path) {
        assert.deepEqual(grandmaPath(next.name, prev.name), [prev])
        prev = next
      }
      assert.equal(prev, b)
    }
  }
  assert.deepEqual(grandmaPath('hall', 'outside'), [])
  assert.deepEqual(grandmaPath('__proto__', 'hall'), [])
})

test('every aisle keeps feet on the floor, clear of furniture, doors and casements at any stage of opening', () => {
  const frames = []
  for (let i = 0; i <= 10; i++) {
    const swing = i / 10, windows = Object.fromEntries(Object.keys(casements).map(name => [name, { swing }]))
    for (const apartmentOut of [true, false]) frames.push({ stairStep: flatStep, apartmentSwing: swing, apartmentOut, windows })
  }
  const mm = x => Math.round(x * 1000) / 1000
  for (const a of points) for (const b of points) {
    if (a.name >= b.name || grandmaPath(a.name, b.name).length !== 1) continue
    assert.ok(grandmaSees(a, b))
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .025)
    for (let i = 0; i <= steps; ++i) {
      const x = a.x + (b.x - a.x) * i / steps, z = a.z + (b.z - a.z) * i / steps
      const where = `${a.name} to ${b.name} at ${i}/${steps}`
      assert.ok(flatRoom(x, z), where)
      assert.equal(stairFloor(x, z, flatStep), a.y, where)
      assert.ok(stairCeiling(x, z, flatStep) - a.y >= 2.09, where)
      assert.ok(!player.blockedAt(x, z, a.y + .02), where)
      assert.ok(!frames.some(frame => stairBlocked(x, z, frame)), where)
      const here = { x: mm(x), z: mm(z) }
      for (const stop of [a.name, b.name]) assert.ok(isGrandmaPosition({ ...here, stop }), where)
      assert.equal(grandmaPrevious({ ...here, stop: a.name }), i === 0 ? undefined : b.name, where)
      assert.equal(grandmaPrevious({ ...here, stop: b.name }), i === steps ? undefined : a.name, where)
      // The player can squeeze into a smaller gap than her skirt allows.
      const p = flatAt(x, z)
      for (const [l, f, r, k] of Object.values(furniture))
        assert.ok(Math.hypot(Math.max(0, l - p.x, p.x - r), Math.max(0, f - p.d, p.d - k)) >= .22, where)
    }
  }
})

test('a friend cannot place Grandma across a wall or on a different leg of her walk', () => {
  const { x, z } = stops.bedroom
  for (const stop of ['kitchen', 'landing', 'constructor']) assert.ok(!isGrandmaPosition({ x, z, stop }))
  for (const dx of [.01, Infinity, NaN]) assert.ok(!isGrandmaPosition({ x: x + dx, z, stop: 'bedroom' }))
  assert.equal(grandmaPrevious({ x, z, stop: 'kitchen' }), undefined)
  assert.equal(grandmaPrevious({ x: x + .004, z, stop: 'bedroom' }), undefined)
})

test('a folded door hides a visitor, an open doorway lets her see them', () => {
  assert.ok(grandmaSees(stops.bedroom, stops.landing))
  assert.ok(!grandmaSees(stops.bedroom, stops.hall))
  assert.ok(grandmaSees(stops.hall, stops.lounge))
  assert.ok(!grandmaSees(stops.kitchen, stops.hall))
  assert.ok(grandmaSees(stops.sofa, stops.cat))
  assert.ok(!grandmaSees(stops.lounge, stops.cat))
  assert.ok(!grandmaSees(spot(3.68, -1.03), spot(4.72, -1.03)))
  assert.ok(grandmaSees(spot(3.68, -1.7), spot(4.72, -1.7)))
  assert.ok(!grandmaSees(stops.hall, spot(-.4, 0)))
})

test('she can go round a fort, wait for a clear path and cross cushions laid flat', () => {
  const fort = fresh()
  const route = () => grandmaPath('bedroom', 'window', fort)
  const add = (i, x, d) => {
    const piece = { at: 'up', x, d, turn: 0 }
    assert.ok(fits(fort, piece))
    fort[i] = piece
  }
  assert.ok(route().includes(stops.desk))
  add(0, 1.6, 4)
  assert.ok(grandmaBlocked(stops.desk.x, stops.desk.z, fort))
  assert.ok(route().includes(stops.shelves))
  add(1, .45, 4.23)
  assert.deepEqual(route(), [])
  fort[0].at = 'flat'
  assert.ok(!grandmaBlocked(stops.desk.x, stops.desk.z, fort))
  assert.ok(route().includes(stops.desk))
})

test('from the pillow her face is in view on a phone, with room to stand up', () => {
  const bed = player.seatAction([]), a = stops.bedroom
  assert.ok(bed.lying)
  const camera = new PerspectiveCamera(walkLens(390, 844), 390 / 844, .01, 200)
  camera.position.set(bed.x, bed.y + bed.eye, bed.z)
  camera.rotation.set(-bed.pitch, bed.lookYaw, 0, 'YXZ')
  camera.updateMatrixWorld()
  const face = new Vector3(a.x, a.y + 1.4, a.z).project(camera)
  assert.ok(Math.abs(face.x) < .75 && Math.abs(face.y) < .85 && face.z < 1)
  for (const exit of beds[0].exits) {
    const p = spot(...exit)
    assert.ok(Math.hypot(a.x - p.x, a.z - p.z) > .55)
  }
})
