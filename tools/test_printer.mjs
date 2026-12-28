import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { drawTiming } from '../src/drawTiming.js'
import { deskPaper } from '../src/deskCarbon.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { bedside, restingPlaces } from '../src/flatSeats.js'
import { printerButton } from '../src/flatStudy.js'
import { forageLevel, forageSound } from '../src/forageSound.js'
import { play } from '../src/gameMode.js'
import { canPrint, faxOrigin, mineToken, printerApproach, printerOrigin, printerTarget, printerTray, tokenTarget, tokenView } from '../src/mineToken.js'
import { paperModel } from '../src/paperHand.js'
import { printerRate } from '../src/printerSignal.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const floor = stairBay.sill + flatStep * rise
const face = p => ({ ...p, yaw: Math.atan2(p.x - printerTray.x, p.z - printerTray.z),
  mode: 'walk', pitch: .27, stairStep: flatStep, claimStage: '', watch: { day: 1 } })
const place = (x, d) => {
  const [X, Z] = stairPoint(halfWidth + x, -flatDepth - d)
  return face({ x: X, z: Z })
}

test('the first frame in hand matches every sheet at the last visible roller position', () => {
  const point = (mesh, i) => new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, i).applyMatrix4(mesh.matrixWorld)
  const later = { neural: true, hasToken: true }
  for (const [id, change] of Object.entries({
    printout: { queuedPrint: {}, printStarted: 1 }, fax: { needsFax: true }, reply: { claimStage: 'return', claimMark: 'pine' }, waybill: { ...later, weighbill: 2 },
    earnings: { ...later, hasEarnings: true }, mail: { ...later, hasMail: true }, benchTicket: { ...later, benchFare: 'tray' },
  })) {
    const s = { ...place(5.25, -2.8), ...change }, scene = new T.Scene(), show = tokenView(scene)
    const held = paperModel(id, s), full = printerOrigin(s, id)
    held.userData.bend?.(0)
    assert.equal(printerApproach(s, 1000), id !== 'printout')
    for (const time of [1, 1.22, 1.45, 2.6]) {
      show(s, time)
      const [sheet] = scene.children, pose = printerOrigin(s, id)
      assert.equal(sheet.userData.paper, id)
      held.position.copy(pose)
      held.quaternion.copy(pose.rotation)
      held.updateMatrixWorld()
      sheet.updateMatrixWorld()
      const n = sheet.geometry.attributes.position.count
      assert.equal(held.geometry.attributes.position.count, n)
      for (let i = 0; i < n; i++)
        assert.ok(point(held, i).distanceTo(point(sheet, i)) < 1e-6, id)
      if (time < 2) {
        assert.notDeepEqual(pose, full)
        assert.deepEqual(printerOrigin({ ...s, watch: { day: 2 } }, id), full)
        if (id !== 'fax') assert.deepEqual(printerOrigin(s, 'fax'), faxOrigin)
      } else assert.deepEqual(pose, full)
    }
  }
})

test('morning, shared progress and a tuned channel never address the printer', () => {
  const [bed] = restingPlaces(bedside).beds
  for (const exit of bed.exits) {
    const s = face(exit)
    for (const change of [{ seat: { woken: true } }, { seatMotion: {} }, { yaw: bed.lookYaw }, { mains: 0 },
      { mode: 'map' }, { stairStep: 0 }, { pc: true }, { target: {} }, { claimStage: 'slip' },
      { claimStage: 'posted' }, { hasToken: true }, { neural: true }])
      assert.equal(printerApproach({ ...s, ...change }), false)
    for (const claimStage of ['', 'copy', 'tuned']) for (const day of [1, 3, 12]) {
      const pose = { ...s, claimStage, claimMark: 'pine', watch: { day }, overnight: { gear: true } }
      assert.equal(printerApproach(pose, 1000), false)
      assert.equal(printerTarget(pose, () => floor + 1.62, () => 0), undefined)
      const scene = new T.Scene()
      tokenView(scene)(pose)
      assert.equal(scene.children.length, 0)
    }
    s.claimStage = 'pending'
    s.needsFax = true
    assert.ok(printerApproach(s, 1000))
    assert.equal(s.claimStage, 'pending')
    assert.equal(printerApproach(s, 1010), false)
    assert.equal(printerApproach({ ...s, hasFax: true, watch: { day: 2 } }, 3000), false)
    assert.ok(printerApproach({ ...s, hasToken: true, neural: true, weighbill: 2 }, 6000))
  }
  assert.equal(printerApproach(place(4.6, -1.45)), false)
  const s = place(5.2, -2.9)
  s.yaw += Math.PI
  s.needsFax = true
  assert.ok(printerApproach(s))
  play('explore')
  assert.equal(printerApproach(place(5.2, -2.9)), false)
})

test('the duplicate goes into the slot, its backing crosses the keys, then a signed fax comes out', () => {
  const s = { ...place(5.2, -2.9), claimStage: 'tuned', claimMark: 'pine', hasDuplicate: true,
    watch: { day: 2 }, routine: { slide: 0 }, pencil: [50, 4001, 9501] }
  const scene = new T.Scene(), show = tokenView(scene)
  const target = () => printerTarget(s, () => floor + 1.62, () => 0)?.what
  show(s)
  assert.equal(scene.children.length, 0)
  assert.equal(target(), 'duplicate')
  s.mains = 0
  assert.equal(target(), undefined)
  s.mains = 1
  for (const progress of [0, .2, .38, .55, .77, .98, 1]) {
    s.feedingCopy = progress
    show(s, progress * 1.56)
    const input = scene.getObjectByName('return address')
    const output = scene.getObjectByName('desk carbon')
    assert.equal(input.visible, progress < .43)
    assert.equal(!!output?.visible, progress >= .37)
    if (!progress) assert.ok(input.position.distanceTo(printerTray) > .1)
    if (progress === .38) {
      assert.ok(input.position.distanceTo(printerTray) < .01)
      assert.ok(output.position.distanceTo(printerTray) < .08)
    }
    if (progress === .77) {
      assert.ok(output.position.y > floor + .88)
      assert.ok(output.position.distanceTo(deskPaper) > .5)
    }
    if (progress === 1) assert.ok(output.position.distanceTo(deskPaper) < 1e-6)
    assert.equal(printerApproach(s, 1000), false)
    assert.equal(target(), undefined)
  }
  Object.assign(s, { feedingCopy: undefined, needsFax: true, claimStage: 'pending', mains: 0 })
  show(s, 2)
  assert.equal(target(), undefined)
  assert.equal(s.printerFeed, undefined)
  s.mains = 1
  assert.ok(printerApproach(s, 2100))
  show(s, 2.1)
  assert.equal(s.printerFeed.id, 'fax')
  assert.equal(target(), 'fax')
  assert.equal(scene.children.find(c => c.userData.paper === 'fax').userData.mark, 'pine')
})

test('a marked return gets a fresh paper feed once on approach after waking', () => {
  const scene = new T.Scene(), show = tokenView(scene)
  const s = { ...place(5.2, -2.9), needsFax: true }
  assert.ok(printerApproach(s, 1000))
  show(s, 1)
  const [sheet] = scene.children, [lamp] = sheet.children
  Object.assign(s, { needsFax: false, checkedDate: 1, claimStage: 'pending', claimMark: 'fish' })
  show(s, 3)
  assert.equal(sheet.getObjectByName('fish'), undefined)
  assert.equal(printerApproach(s, 3000), false)
  s.watch.day++
  show({ ...s, seat: {} }, 4)
  assert.ok(!sheet.visible && !lamp.visible)
  for (const change of [{ checkedDate: 0 }, { checkedDate: 2 }, { claimMark: undefined }, { claimMark: 'toString' },
    { claimStage: 'posted' }, { claimStage: 'sent' }, { neural: true }, { hasToken: true }, { seat: {} }, { mains: 0 }])
    assert.equal(printerApproach({ ...s, ...change }, 5000), false)
  show({ ...s, mains: 0 }, 5)
  assert.ok(!sheet.visible && !lamp.visible)
  assert.ok(printerApproach(s, 6000))
  assert.equal(printerApproach(s, 6100), false)
  assert.equal(s.claimStage, 'pending')
  s.claimStage = 'return'
  assert.equal(printerApproach(s, 6200), false)
  show(s, 6.45)
  assert.ok(sheet.visible && lamp.visible && sheet.getObjectByName('fish').visible)
  assert.ok(Math.abs(sheet.position.distanceTo(printerTray) - .06) < .001)
  show(s, 7.6)
  assert.ok(!lamp.visible && sheet.position.distanceTo(printerTray) > .179)
  assert.equal(printerApproach(s, 8000), false)
  const resume = { ...s, printerDay: undefined }
  assert.ok(printerApproach(resume, 9000))
  play('explore')
  assert.equal(printerApproach({ ...resume, printerDay: undefined }, 9000), false)
})

test('the reply can follow the first fax on the same day and only lifting it exposes the token', () => {
  const s = { ...place(5.25, -2.8), needsFax: true, watch: { day: 2 }, checkedDate: 1 }
  const scene = new T.Scene(), show = tokenView(scene), eye = () => floor + 1.62
  const atTray = () => printerTarget(s, eye, () => 0)?.kind
  const atLamp = () => tokenTarget({ ...s, ...place(4.5, -2.7), claimStage: s.claimStage }, eye, () => 0)
  assert.ok(printerApproach(s, 1000))
  show(s, 3)
  const [page] = scene.children, fax = page.geometry
  Object.assign(s, { needsFax: false, claimStage: 'return', claimMark: 'pine', mains: 0 })
  show(s, 4)
  assert.equal(atTray(), undefined)
  assert.ok(!page.visible && !printerApproach(s, 4100))
  s.mains = 1
  assert.equal(atTray(), 'slip')
  assert.ok(printerApproach(s, 5000))
  show(s, 5)
  assert.equal(page.position.distanceTo(printerTray), 0)
  assert.ok(page.getObjectByName('pine').visible)
  const reply = page.geometry
  assert.notEqual(reply, fax)
  assert.equal(scene.children.length, 1)
  s.mains = 0
  show(s, 7)
  assert.ok(page.visible && page.position.distanceTo(printerTray) > .179)
  assert.equal(atTray(), 'slip')
  assert.equal(atLamp(), undefined)
  s.claimStage = 'sent'
  show(s, 8)
  assert.ok(!page.visible && scene.getObjectByName('pine').parent.visible)
  assert.equal(atTray(), undefined)
  assert.equal(atLamp().what, mineToken)
  Object.assign(s, { neural: true, hasToken: true, hasEarnings: true, mains: 1 })
  show(s, 9)
  const report = page.geometry, ink = page.material.map
  const size = geometry => {
    const box = new T.Box3().setFromBufferAttribute(geometry.attributes.position).getSize(new T.Vector3())
    return [box.x, box.z].map(m => Math.round(1000 * m))
  }
  assert.notEqual(report, reply)
  assert.notEqual(report, fax, 'the earnings sheet must not show the bin or the paired stamps')
  assert.deepEqual(size(report), [100, 168])
  const version = ink.version
  show(s, 9.25)
  assert.equal(ink.version, version)
  Object.assign(s, { hasEarnings: false, hasMail: true })
  show(s, 10)
  assert.notEqual(page.geometry, report)
  assert.deepEqual(size(page.geometry), [156, 96])
  assert.equal(page.material.map, ink)
  assert.ok(ink.version > version)
})

test('the turned corner, brass rim and blue copy are visible from the front of the real desk', () => {
  const scene = new T.Scene(), show = tokenView(scene, true), flat = new T.Group()
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, floor, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  const s = { ...place(5.25, -2.8), claimStage: 'return', claimMark: 'moon' }
  show(s)
  const [page] = scene.children
  scene.updateMatrixWorld()
  const origin = new T.Vector3(s.x, floor + 1.62, s.z)
  const look = (x, y, z) => {
    const at = page.localToWorld(new T.Vector3(x, y, z))
    const ray = new T.Raycaster(origin, at.sub(origin).normalize())
    const [hit] = ray.intersectObjects([page, flat])
    assert.equal(hit.object.id, page.id)
    return new T.Color().fromBufferAttribute(page.geometry.attributes.color, hit.face.a).getHex()
  }
  assert.equal(look(-.043, .0235, .043), 0xbf9861)
  assert.equal(look(-.062, .0003, .021), 0xffe29a)
  assert.equal(look(-.084, -.0012, -.006), 0xa0c9cb)
})

test('a paid shift feeds one ordinary sheet alongside any other desk delivery', () => {
  const s = { ...place(5.25, -2.8), claimStage: 'sent', hasToken: true, neural: true, printerDay: 1 }
  const eye = () => floor + 1.62
  const page = () => printerTarget(s, eye, () => 0)?.what
  const scene = new T.Scene(), show = tokenView(scene)
  assert.equal(page(), undefined)
  s.watch.day++
  s.hasEarnings = true
  s.mains = 0
  assert.equal(page(), undefined)
  assert.equal(printerApproach(s), false)
  s.mains = 1
  assert.equal(page(), 'earnings')
  assert.ok(printerApproach(s, 1000))
  assert.equal(printerApproach(s, 1100), false)
  show(s, 1.45)
  const [sheet] = scene.children
  assert.ok(sheet.visible && Math.abs(sheet.position.distanceTo(printerTray) - .06) < .001)
  assert.equal(sheet.children.length, 0)
  show(s, 3)
  assert.ok(sheet.position.distanceTo(printerTray) > .179)
  s.watch.day++
  s.weighbill = 2
  assert.equal(page(), 'printer')
  assert.ok(printerApproach(s, 4000))
  s.weighbill = 3
  assert.equal(page(), 'earnings')
  assert.equal(printerApproach(s, 4100), false)
  s.watch.day++
  assert.ok(printerApproach(s, 6000))
  s.neural = s.hasToken = false
  assert.equal(page(), 'earnings')
  assert.equal(tokenTarget({ ...s, ...place(4.5, -2.7), claimStage: 'sent' }, eye, () => 0).what, mineToken)
  play('explore')
  assert.equal(page(), undefined)
  assert.equal(printerApproach(s, 8000), false)
  play('tuesday')
  s.hasEarnings = false
  show(s, 10)
  assert.ok(!sheet.visible)
  assert.equal(page(), undefined)
  s.neural = true
  assert.equal(page(), 'printer')
})

test('the green key stays put relative to the desk and its coloured edge sweeps once during transmission', () => {
  const scene = new T.Scene(), show = tokenView(scene), s = { ...place(5.2, -2.9), needsFax: true }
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
    const s = { ...place(5.2, -2.9), needsFax: true }, scene = new T.Scene(), show = tokenView(scene, reduced)
    const timing = drawTiming(s, { tv: {}, software: true, movingWindows: false }, reduced)
    assert.ok(printerApproach(s, 3000))
    show(s, 3)
    const [sheet] = scene.children, [lamp] = sheet.children
    assert.equal(sheet.position.distanceTo(printerTray) > .179, reduced)
    if (reduced) assert.deepEqual(printerOrigin(s, 'fax'), faxOrigin)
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

test('a quarry ticket feeds once, leaves the earnings sheet readable and respects a cut in power', () => {
  const s = { ...place(4.2, -2.86), neural: true, hasToken: true, claimStage: 'sent',
    benchFare: 'tray', hasEarnings: true, claimMark: 'fish', watch: { day: 3 } }
  const aim = () => printerTarget(s, () => floor + 1.65, () => 0)?.what
  s.mains = 0
  assert.ok(!printerApproach(s))
  assert.equal(aim(), undefined)
  delete s.mains
  assert.equal(aim(), 'ticket')
  assert.ok(printerApproach(s, 2000))
  assert.ok(!printerApproach(s, 2100))
  s.benchFare = 'held'
  assert.equal(aim(), 'earnings')
  assert.ok(!printerApproach(s, 2500))
  s.hasEarnings = false
  assert.equal(aim(), undefined)
})

test('overnight post wakes the printer and its stamp fits the narrower earnings sheet', () => {
  const s = { ...place(5.25, -2.8), claimStage: 'sent', claimMark: 'pine', hasToken: true, neural: true,
    hasMail: true, printerDay: 1, watch: { day: 2 }, mains: 0 }
  const page = () => printerTarget(s, () => floor + 1.62, () => 0)?.what
  assert.equal(page(), undefined)
  assert.ok(!printerApproach(s))
  s.mains = 1
  assert.equal(page(), 'mail')
  assert.ok(printerApproach(s, 1000))
  assert.ok(!printerApproach(s, 1200))
  const scene = new T.Scene(), show = tokenView(scene)
  show(s, 2.8)
  assert.ok(scene.getObjectByName('pine')?.visible)
  s.mains = 0
  assert.equal(page(), 'mail')
  s.hasEarnings = true
  assert.equal(page(), 'earnings')
  show(s, 2.9)
  const stamp = scene.getObjectByName('pine')
  assert.ok(stamp.visible)
  stamp.updateMatrix()
  const ink = new T.Box3().setFromBufferAttribute(stamp.geometry.attributes.position).applyMatrix4(stamp.matrix)
  const stock = new T.Box3().setFromBufferAttribute(stamp.parent.geometry.attributes.position)
  assert.ok(ink.min.x > stock.min.x && ink.max.x < stock.max.x && ink.min.z > stock.min.z && ink.max.z < stock.max.z)
  s.hasMail = false
  show(s, 3)
  assert.ok(!scene.getObjectByName('pine')?.visible)
  s.hasEarnings = false
  assert.equal(page(), undefined)
})

test('a print from the computer never flashes the signal, cancels a fax or starts a delivery', () => {
  const s = { ...place(5.25, -2.8), pc: true }
  const scene = new T.Scene(), show = tokenView(scene)
  assert.ok(canPrint(s))
  assert.ok(!canPrint({ ...s, mains: 0 }))
  assert.ok(!canPrint({ ...s, feedingCopy: 0 }))
  assert.ok(!canPrint({ ...s, needsFax: true }))
  assert.ok(!canPrint({ ...s, neural: true, hasEarnings: true }))
  assert.ok(canPrint({ ...s, neural: true, weighbill: 3 }))
  s.queuedPrint = {}
  s.printStarted = 1
  assert.ok(!canPrint(s))
  show(s, 1.2)
  assert.equal(scene.children[0].userData.paper, 'printout')
  assert.equal(s.printerFeed.id, 'printout')
  assert.ok(!scene.children[0].children.length && !s.printerUntil)
  s.pc = false
  show(s, 3)
  assert.equal(s.printerFeed, undefined)
  assert.ok(!printerApproach(s, 3000) && !s.printerDay)
  const pick = () => printerTarget(s, () => floor + 1.62, () => 0)?.what
  assert.equal(pick(), 'printout')
  s.mains = 0
  assert.equal(pick(), 'printout')
  s.queuedPrint = undefined
  show(s, 4)
  assert.ok(!scene.children[0].visible && !pick())
  s.mains = 1
  s.needsFax = true
  assert.ok(printerApproach(s, 5000))
  show(s, 5.1)
  assert.equal(s.printerFeed.id, 'fax')
  assert.ok(scene.children[0].children.some(child => child.visible))
  play('explore')
  assert.ok(!canPrint({ ...s, needsFax: false }))
})
