import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { drawTiming } from '../src/drawTiming.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { bedside, restingPlaces } from '../src/flatSeats.js'
import { printerButton } from '../src/flatStudy.js'
import { forageLevel, forageSound } from '../src/forageSound.js'
import { play } from '../src/gameMode.js'
import { printerApproach, printerTray, tokenView } from '../src/mineToken.js'
import { printerRate } from '../src/printerSignal.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const floor = stairBay.sill + flatStep * rise
const face = p => ({ ...p, yaw: Math.atan2(p.x - printerTray.x, p.z - printerTray.z),
  mode: 'walk', pitch: .27, stairStep: flatStep, claimStage: '', watch: { day: 1 } })
const place = (x, d) => {
  const [X, Z] = stairPoint(halfWidth + x, -flatDepth - d)
  return face({ x: X, z: Z })
}

test('getting up is silent, the first approach is personal and does not itself read anything', () => {
  const [bed] = restingPlaces(bedside).beds
  for (const exit of bed.exits) {
    const s = face(exit)
    for (const change of [{ seat: { woken: true } }, { seatMotion: {} }, { yaw: bed.lookYaw }, { mains: 0 },
      { mode: 'map' }, { stairStep: 0 }, { pc: true }, { target: {} }, { claimStage: 'slip' },
      { claimStage: 'posted' }, { hasToken: true }, { neural: true }])
      assert.equal(printerApproach({ ...s, ...change }), false)
    assert.ok(printerApproach(s, 1000))
    assert.equal(s.claimStage, '')
    assert.equal(printerApproach(s, 1010), false)
    assert.equal(printerApproach({ ...s, watch: { day: 2 } }, 3000), false)
    assert.ok(printerApproach({ ...s, hasToken: true, neural: true, weighbill: 2 }, 6000))
  }
  assert.equal(printerApproach(place(4.6, -1.45)), false)
  const s = place(5.2, -2.9)
  s.yaw += Math.PI
  assert.ok(printerApproach(s))
  play('explore')
  assert.equal(printerApproach(place(5.2, -2.9)), false)
})

test('the green key stays put relative to the desk and its coloured edge sweeps once during transmission', () => {
  const scene = new T.Scene(), show = tokenView(scene), s = place(5.2, -2.9)
  const flat = new T.Group()
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, floor, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  const [u, v] = stairPoint(halfWidth + printerButton.x, -flatDepth - printerButton.d)
  const button = new T.Vector3(u, floor + printerButton.y + .003, v)
  assert.ok(printerApproach(s, 1000))
  show(s, 1)
  const [sheet] = scene.children, [lamp] = sheet.children
  const angle = lamp.rotation.y
  for (const elapsed of [0, .11, .55, 1, 1.27]) {
    show(s, 1 + elapsed)
    assert.ok(lamp.visible && lamp.getWorldPosition(new T.Vector3()).distanceTo(button) < .0001)
    if (elapsed) assert.notEqual(lamp.rotation.y, angle)
  }
  for (const { x, z } of [bedside, place(5.2, -2.9), place(5.6, -2.6)]) {
    const origin = new T.Vector3(x, floor + 1.62, z)
    const ray = new T.Raycaster(origin, button.clone().sub(origin).normalize())
    const [key] = ray.intersectObject(lamp)
    const [body] = ray.intersectObject(flat)
    assert.ok(key.distance < body.distance && body.distance - key.distance < .01)
  }
  show(s, 2.5)
  assert.ok(!lamp.visible && sheet.position.distanceTo(printerTray) > .179)
  s.watch.day++
  show(s, 9)
  assert.ok(!lamp.visible)
  Object.assign(s, { hasToken: true, neural: true, weighbill: 2 })
  assert.ok(printerApproach(s, 12000))
  show(s, 12)
  assert.ok(lamp.visible && lamp.parent !== sheet)
  assert.equal(printerApproach(s, 12050), false)
  s.weighbill = 3
  show(s, 12.1)
  assert.ok(!lamp.visible)
})

test('software rendering retires the cue and reduced motion uses a stationary light and a fully fed sheet', () => {
  for (const reduced of [false, true]) {
    const s = place(5.2, -2.9), scene = new T.Scene(), show = tokenView(scene, reduced)
    const timing = drawTiming(s, { tv: {}, software: true, movingWindows: false }, reduced)
    assert.ok(printerApproach(s, 3000))
    show(s, 3)
    const [sheet] = scene.children, [lamp] = sheet.children
    assert.equal(sheet.position.distanceTo(printerTray) > .179, reduced)
    timing.drawn(3000, true)
    assert.equal(timing.animationDue(3100), !reduced)
    if (reduced) assert.equal(lamp.rotation.y, 0)
    assert.ok(timing.animationDue(4400))
    show(s, 4.4)
    timing.drawn(4400, false)
    assert.ok(!lamp.visible)
    assert.equal(timing.animationDue(5000), false)
  }
})

test('each paper stroke has its own roller pass and a pause before the next', () => {
  const context = { createBuffer(_, n, sampleRate) {
    const data = new Float32Array(n)
    return { sampleRate, getChannelData: () => data }
  } }
  const buffer = forageSound(context, 'printer'), wave = buffer.getChannelData(0)
  for (let i = 0; i < 3; i++) {
    const at = Math.round(i / printerRate * buffer.sampleRate)
    const peak = (from, to) => wave.subarray(at + Math.round(from * buffer.sampleRate),
      at + Math.round(to * buffer.sampleRate)).reduce((p, x) => Math.max(Math.abs(x), p), 0)
    assert.ok(peak(0, .3) > .2)
    assert.ok(peak(.398, .45) < .001)
  }
  assert.ok(forageLevel('printer', 1.5) > .025 && forageLevel('printer', 0) < .1)
  assert.equal(forageLevel('printer', 6), 0)
})
