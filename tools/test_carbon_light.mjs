import assert from 'node:assert/strict'
import test from 'node:test'
import { carbonDoors } from '../src/carbonDoor.js'
import { carbonAction, carbonObstacle, deskBeam, litCarbon } from '../src/carbonLight.js'
import { deskPaper } from '../src/deskCarbon.js'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { lampOn } from '../src/flatLamps.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { stairBay, stairPoint } from '../src/stairPlan.js'
import { spot } from '../src/teaPlan.js'
import { eyeHeight } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const [hall, porch] = carbonDoors
function visit(door, crouch = 0) {
  const [x, z] = stairPoint(-.78, 1.31)
  const s = {
    mode: 'walk', doorSketch: true, claimMark: 'moon', claimStage: 'pending', flashlight: true, crouch, bob: 0,
    ...(door === hall ? { ...spot([4.64, .14]), stairStep: flatStep } : { x, z, y: stairBay.sill, stairStep: 0 }),
  }
  const dx = s.x - door.at.x, dz = s.z - door.at.z
  s.yaw = Math.atan2(dx, dz)
  s.pitch = Math.atan2(s.y + eyeHeight(s) - door.at.y, Math.hypot(dx, dz))
  return s
}
const shine = (s, others = [], calm = false) => litCarbon(s, () => s.y + eyeHeight(s), others, calm)

test('a flashlight also works at the desk, even on the TV, independently of the lamp', () => {
  const s = { ...visit(hall), ...spot([4.52, -2.78]) }
  const eye = () => s.y + eyeHeight(s)
  const dx = s.x - deskPaper.x, dz = s.z - deskPaper.z
  s.yaw = Math.atan2(dx, dz)
  s.pitch = Math.atan2(eye() - deskPaper.y, Math.hypot(dx, dz))
  const lamp = lampOn(s, 'desk')
  assert.ok(deskBeam(s, eye, []))
  assert.equal(lampOn(s, 'desk'), lamp)
  assert.equal(shine(s), undefined)
  const peer = { ...s, torch: true }
  const tv = { ...visit(porch), flashlight: false }
  assert.ok(deskBeam(tv, null, [peer], false, true))
  assert.ok(!deskBeam(tv, null, [peer], false, false))
  assert.ok(!deskBeam(tv, null, [{ ...peer, pitch: 0 }], false, true))
  assert.ok(!deskBeam({ ...tv, claimStage: 'copy' }, null, [peer], false, true))
})

test('the torch gains a single personal field note when the crossing succeeds', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => '{"neural":true}', setItem() {} }), null)
  bag.learn('light')
  const notes = () => fieldNotes({}, bag, 'light').filter(n => n.id === 'carbon-door')
  assert.deepEqual(notes(), [])
  assert.ok(bag.learn('carbon-door'))
  assert.ok(!bag.learn('carbon-door'))
  assert.deepEqual(notes(), savedDiscoveries(['carbon-door'])[0].notes)
  assert.match(notes()[0].detail, /05:59.*06:01/)
})

test('the paper catches the centre of an ordinary beam before the token is available', () => {
  for (const door of carbonDoors) {
    const s = visit(door)
    assert.equal(shine(s), door.id)
    assert.equal(shine({ ...s, yaw: s.yaw + .13 }), door.id)
    for (const patch of [{ flashlight: false }, { yaw: s.yaw + .47 }, { pitch: s.pitch - .68 },
      { claimStage: 'copy' }, { mode: 'map' }, { shocked: 8 }]) assert.equal(shine({ ...s, ...patch }), undefined)
    assert.equal(shine({ ...s, shocked: 8 }, [], true), door.id)
  }
  play('explore')
  assert.equal(shine(visit(hall)), undefined)
})

test('a crouching friend can aim for you from this floor, using only their live pose', () => {
  for (const door of carbonDoors) {
    const s = { ...visit(door), flashlight: false }
    const { x, y, z, yaw, pitch, crouch } = visit(door, .67)
    const peer = { x, y, z, yaw, pitch, crouch, torch: true }
    assert.equal(shine(s, [{ ...peer, yaw: yaw + 1, told: peer }]), door.id)
    for (const patch of [{ torch: false }, { yaw: yaw + 1 }, { pitch: pitch - .61 }, { y: y + 2.9 },
      { seatYaw: 0 }, { busy: 'away' }, { hid: true }, { climbing: true }])
      assert.equal(shine(s, [{ ...peer, told: { ...peer, ...patch } }]), undefined)
  }
})

test('a tap stays on the chosen handle and cannot turn into a crossing when a torch moves', () => {
  const what = hall, s = visit(hall), target = () => ({ kind: 'carbonDoor', what, at: what.at, act: carbonAction(s, what) })
  const knock = target()
  const ring = { getBoundingClientRect: () => ({ left: 4, top: 4, width: 16, height: 16 }) }
  assert.equal(tappedOffer(knock, ring, { clientX: 10, clientY: 10 }), knock)
  assert.equal(knock.act, 'knock')
  s.carbonDoor = shine(s)
  const pull = target()
  assert.equal(pull.act, 'pull')
  s.neural = true
  assert.equal(target().act, 'cross')
  assert.ok(sameOffer(target(), target()))
  for (const old of [knock, pull, { ...target(), what: porch }]) assert.ok(!sameOffer(old, target()))
})

test('the shortcut cannot break a tether, drop held items or escape a slide', () => {
  const player = { velocity: () => ({ up: 0 }) }
  assert.equal(carbonObstacle({}, player), undefined)
  for (const patch of [{ tied: true }, { splintered: true }, { finds: 'bay' }, { offer: {} }, { fling: .2 }])
    assert.ok(carbonObstacle(patch, player))
  assert.ok(carbonObstacle({}, { ...player, sliding: true }))
  assert.ok(carbonObstacle({}, { ...player, velocity: () => ({ up: -1 }) }))
})
