import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { nearComputer } from '../src/computer.js'
import { toggleLamp } from '../src/flatLamps.js'
import { beds, flatBlocked, flatDepth, flatStep, monitor } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { mineToken, printerTarget, printerTray, tokenTarget, tokenView } from '../src/mineToken.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const base = stairBay.sill + flatStep * rise, eye = () => base + 1.62
function study(u, d, aim = mineToken) {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
  const yaw = Math.atan2(x - aim.x, z - aim.z)
  const pitch = Math.atan2(eye() - aim.y, Math.hypot(x - aim.x, z - aim.z))
  return { x, z, claimStage: 'sent', mode: 'walk', stairStep: flatStep, yaw, pitch }
}
const ray = s => new T.Raycaster(new T.Vector3(s.x, eye(), s.z),
  new T.Vector3(0, 0, -1).applyEuler(new T.Euler(-s.pitch, s.yaw, 0, 'YXZ')))
const target = (s, provider = tokenTarget) => provider(s, eye, p => {
  const { origin, direction } = ray(s).ray
  return direction.angleTo(new T.Vector3().copy(p).sub(origin))
})

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a delivered token is visible from beside the bed without turning on the computer', () => {
  const flat = new T.Group(), scene = new T.Scene(), show = tokenView(scene)
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  for (const [u, d] of [beds[0].exits[0], [4.5, -2.7]]) {
    assert.equal(flatBlocked(u, d), false)
    const s = study(u, d)
    show(s)
    scene.updateMatrixWorld()
    const offer = target(s)
    assert.equal(offer.kind, 'token')
    assert.equal(offer.what, mineToken)
    assert.equal(offer.at, mineToken)
    assert.equal(nearComputer(s), false)
    const [metal] = ray(s).intersectObject(scene), [desk] = ray(s).intersectObject(flat)
    assert.ok(metal.distance < desk.distance && desk.distance - metal.distance < .025)
    const [x, z] = stairPoint(halfWidth + monitor.x, -flatDepth - monitor.d)
    const pc = study(u, d, { x, y: base + monitor.y, z })
    assert.ok(nearComputer(pc))
    assert.equal(target(pc), undefined)
  }
  const blocked = study(5.3, -2.5)
  assert.ok(ray(blocked).intersectObject(flat)[0].distance < ray(blocked).intersectObject(scene)[0].distance)
  assert.equal(target(blocked), undefined)
})

test('the delivered token waits only until collected', () => {
  const scene = new T.Scene(), show = tokenView(scene), s = study(4.5, -2.7)
  for (const change of [{ mode: 'map' }, { stairStep: 0 }, { hasToken: true }]) {
    show({ ...s, ...change })
    assert.equal(scene.children.length, 0)
    assert.equal(target({ ...s, ...change }), undefined)
  }
  show(s)
  assert.ok(scene.children[0].visible)
  show({ ...s, hasToken: true })
  assert.equal(scene.children[0].visible, false)
  show({ ...s, hasToken: false })
  assert.equal(scene.children.length, 1)
  assert.ok(scene.children[0].visible)
  play('explore')
  show(s)
  assert.equal(scene.children[0].visible, false)
  assert.equal(target(s), undefined)
})

test('the same carbon stroke is visible on the return slip and beside the metal check', () => {
  const flat = new T.Group(), scene = new T.Scene(), show = tokenView(scene, true)
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  function visibleInk(stamp, u, d) {
    scene.updateMatrixWorld()
    const first = new T.Box3().setFromArray(stamp.geometry.attributes.position.array.subarray(0, 36 * 3)).getCenter(new T.Vector3())
    const view = ray(study(u, d, stamp.localToWorld(first)))
    const [hit] = view.intersectObject(stamp.parent)
    assert.equal(hit.object.id, stamp.id)
    assert.ok(hit.distance < view.intersectObject(flat)[0].distance)
  }
  const read = { ...study(5.25, -2.8, printerTray), checkedDate: 1, watch: { day: 2 }, claimStage: 'pending' }
  const desk = study(4.5, -2.7)
  for (const claimMark of ['moon', 'fish', 'pine']) {
    const pending = { ...read, claimMark }
    show(pending)
    assert.equal(target(pending, printerTarget).kind, 'slip')
    assert.equal(target(pending), undefined)
    const stamp = scene.getObjectByName(claimMark), sheet = stamp.parent
    assert.ok(sheet.visible && stamp.visible)
    visibleInk(stamp, 5.25, -2.8)
    const delivered = { ...desk, claimMark }
    show(delivered)
    assert.ok(!sheet.visible && stamp.visible && stamp.parent.visible)
    assert.equal(target(delivered).kind, 'token')
    assert.equal(target(delivered, printerTarget), undefined)
    visibleInk(stamp, 4.5, -2.7)
    show({ ...delivered, hasToken: true })
    assert.ok(!stamp.visible && !stamp.parent.visible)
    show(desk)
    assert.ok(!stamp.visible)
  }
  const fresh = new T.Scene(), afterPhone = tokenView(fresh)
  afterPhone({ ...desk, claimMark: 'fish' })
  assert.ok(fresh.getObjectByName('fish').visible)
  assert.equal(fresh.children.length, 1)
  play('explore')
  afterPhone({ ...desk, claimMark: 'fish' })
  assert.ok(!fresh.getObjectByName('fish').visible)
})

test('pickup requires a deliberate look from beside the desk', () => {
  const s = study(4.5, -2.7)
  for (const change of [{ yaw: s.yaw + .45 }, { seat: {} }, { target: {} }, { binoculars: true }, { jump: .1 }])
    assert.equal(target({ ...s, ...change }), undefined)
  assert.equal(target(study(4.5, -1.5)), undefined)
  assert.equal(target(study(3.1, -3.3)), undefined)
})

test('the lamp changes the carbon time only after tuning, without posting or collecting a thing', () => {
  const scene = new T.Scene(), show = tokenView(scene)
  let copies = 0
  const s = { ...study(4.32, -2.91), routine: { slide: 0, mains: 1 }, claimMark: 'moon',
    get pencil() { copies++; return [0, 127, -1, 16383] } }
  const carbon = () => scene.getObjectByName('desk carbon')
  for (const stage of ['', 'slip', 'posted', 'copy']) {
    s.claimStage = stage
    show(s)
    assert.equal(carbon(), undefined)
  }
  assert.equal(copies, 0)
  s.claimStage = 'pending'
  show(s)
  const [sheet] = carbon().children, [ink, stamp] = sheet.children
  const first = sheet.position.clone(), blue = stamp.material.color.clone()
  const received = stamp.geometry, signature = ink.geometry
  assert.ok(blue.b > blue.r && ink.material === stamp.material)
  assert.ok(toggleLamp(s, 'desk'))
  show(s)
  const red = stamp.material.color.clone(), posted = stamp.geometry
  assert.ok(red.r > red.b && posted !== received)
  assert.equal(ink.geometry, signature)
  assert.equal(s.claimStage, 'pending')
  s.routine.slide = 1
  s.routine.mains = s.mains = .59
  show(s)
  assert.ok(sheet.position.distanceTo(first) > 10)
  assert.equal(stamp.geometry, posted)
  assert.ok(stamp.material.color.r < red.r)
  s.mains = 0
  show(s)
  assert.equal(stamp.geometry, received)
  assert.equal(copies, 1)
  for (const claimStage of ['return', 'sent']) {
    show({ ...s, claimStage, hasToken: claimStage === 'sent' })
    assert.ok(carbon().visible)
  }
  for (const patch of [{ mode: 'map' }, { stairStep: 0 }, { claimMark: 'constructor' }, { claimStage: 'copy' }]) {
    show({ ...s, ...patch })
    assert.ok(!carbon().visible)
  }
  play('explore')
  show(s)
  assert.ok(!carbon().visible)
})

test('the lamp foot leaves the transfer, pencil lifts and both timestamps legible from the real desk', () => {
  const flat = new T.Group(), scene = new T.Scene(), show = tokenView(scene, true)
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  assert.ok(!flatBlocked(4.32, -2.91))
  const s = { ...study(4.32, -2.91), claimMark: 'pine', routine: { slide: 0 },
    pencil: [0, 63, -1, 191, 255, -1, 16383] }
  for (const slide of [0, 1]) for (const desk of [false, true]) {
    show({ ...s, lamps: { desk }, routine: { slide } })
    scene.updateMatrixWorld()
    const [sheet] = scene.getObjectByName('desk carbon').children, [ink, stamp] = sheet.children
    function visible(x, y) {
      const at = sheet.localToWorld(new T.Vector3(x, y, 1.2))
      const [hit] = ray(study(4.32, -2.91, at)).intersectObjects([scene, flat])
      return hit.object.id
    }
    assert.equal(visible(-51, 22), ink.id)
    assert.equal(visible(-47, -18), ink.id)
    assert.equal(visible(0, -18), sheet.id)
    assert.equal(visible(47, -18), ink.id)
    assert.equal(visible(56.1, -45.7), ink.id)
    assert.equal(visible(-20, 21), stamp.id)
    assert.equal(visible(65, 13), stamp.id)
    // The lower-left bar is inked on the 6 and the 0, absent on both 5s.
    for (const x of [-4, 28]) assert.equal(visible(x, -1.5), desk ? stamp.id : sheet.id)
    assert.equal(visible(58, 6), desk ? sheet.id : stamp.id)
    assert.equal(target(s).kind, 'token')
  }
  show({ ...s, claimMark: 'fish', pencil: undefined })
  const [sheet] = scene.getObjectByName('desk carbon').children
  const impression = new T.Box3().setFromBufferAttribute(sheet.children[0].geometry.attributes.position)
  assert.ok(impression.min.y > -15, 'the signature line stays blank without a drawing')
})

test('the registered printer feeds a single slip when the player turns from bed to desk', () => {
  const scene = new T.Scene(), show = tokenView(scene)
  const s = { ...study(...beds[0].exits[0], printerTray), claimStage: 'pending', needsFax: true, watch: { day: 1 } }
  show({ ...s, seat: { woken: true, lying: true } }, 1)
  show({ ...s, seatMotion: {} }, 2)
  show({ ...s, yaw: s.yaw + Math.PI }, 10)
  assert.equal(scene.children.length, 0)
  assert.equal(target(s, printerTarget).kind, 'slip')
  assert.equal(target(s), undefined)
  show(s, 11)
  const paper = scene.children[0]
  assert.ok(paper.visible)
  const distance = () => paper.position.distanceTo(printerTray)
  assert.equal(distance(), 0)
  show(s, 11.45)
  assert.ok(Math.abs(distance() - .06) < .001)
  show(s, 12.5)
  assert.ok(Math.abs(distance() - .18) < .001)
  assert.ok(paper.position.y < printerTray.y)
  const flat = new T.Group()
  apartment(flat, () => new T.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  scene.updateMatrixWorld()
  const aim = ray(study(...beds[0].exits[0], paper.localToWorld(new T.Vector3(0, 0, .07))))
  assert.ok(aim.intersectObject(paper)[0].distance < aim.intersectObject(flat)[0].distance)
  show({ ...s, stairStep: 0 }, 13)
  assert.ok(!paper.visible)
  show(s, 15)
  assert.ok(paper.visible)
  assert.ok(Math.abs(distance() - .18) < .001)
  show({ ...s, hasToken: true }, 16)
  assert.ok(!paper.visible)
})

test('taking the fax empties the tray without hiding a reply due that morning', () => {
  const scene = new T.Scene(), show = tokenView(scene, true)
  const s = { ...study(...beds[0].exits[0], printerTray), claimStage: 'pending', needsFax: true, watch: { day: 2 } }
  show(s, 1)
  const paper = scene.children[0]
  assert.ok(paper.visible)
  assert.equal(target(s, printerTarget).what, 'fax')
  s.hasFax = true
  show(s, 2)
  assert.ok(!paper.visible)
  assert.equal(target(s, printerTarget), undefined)
  s.needsFax = false
  s.claimMark = 'pine'
  s.checkedDate = 1
  for (const stage of ['pending', 'return']) {
    s.claimStage = stage
    show(s, 3)
    assert.ok(paper.visible)
    assert.equal(target(s, printerTarget).what, 'reply')
    s.hasReply = true
    s.mains = 0
    show(s, 4)
    assert.ok(!paper.visible)
    assert.equal(target(s, printerTarget).what, 'reply')
    s.hasReply = false
    delete s.mains
  }
})

test('the cue works on resumed and later days, respects reduced motion and skips Explore', () => {
  const s = { ...study(...beds[0].exits[0], printerTray), claimStage: 'pending', needsFax: true, watch: { day: 1 } }
  for (const change of [{ watch: { day: 2 } }, { neural: true }, { hasToken: true }, null]) {
    const scene = new T.Scene(), show = tokenView(scene)
    if (change) show({ ...s, ...change, seat: { woken: true } }, 1)
    show({ ...s, ...change }, 2)
    assert.equal(scene.children.length, change?.hasToken || change?.neural ? 0 : 1)
  }
  const scene = new T.Scene(), show = tokenView(scene, true)
  show({ ...s, seat: { woken: true } }, 1)
  show(s, 2)
  const paper = scene.children[0]
  assert.ok(Math.abs(paper.position.distanceTo(printerTray) - .18) < .001)
  play('explore')
  show(s, 3)
  assert.ok(!paper.visible)
})

test('a second sheet feeds on a walk home and stays available after reading it', () => {
  const scene = new T.Scene(), show = tokenView(scene)
  const start = { ...study(...beds[0].exits[0], printerTray), claimStage: 'pending', needsFax: true, watch: { day: 1 } }
  show({ ...start, seat: { woken: true } }, 0)
  show(start, 1)
  show(start, 3)
  show({ ...start, claimStage: 'sent' }, 4)
  const [slip, token] = scene.children
  const s = { ...study(5.25, -2.8, printerTray), watch: { day: 4 }, neural: true, hasToken: true, weighbill: 2 }
  assert.ok(!flatBlocked(5.25, -2.8))
  show({ ...s, stairStep: 0 }, 10)
  show({ ...s, yaw: s.yaw + Math.PI }, 14)
  assert.ok(!token.visible && !slip.visible)
  assert.equal(scene.children.length, 2)
  show(s, 15)
  const copy = scene.children[2]
  const feed = () => copy.position.distanceTo(printerTray)
  assert.ok(copy.visible)
  assert.equal(feed(), 0)
  show(s, 15.45)
  assert.ok(Math.abs(feed() - .06) < .001)
  show(s, 16.5)
  assert.ok(Math.abs(feed() - .18) < .001)
  assert.equal(nearComputer(s), false)
  const offered = target(s, printerTarget)
  assert.equal(offered.kind, 'quarry')
  assert.equal(offered.what, 'printer')
  assert.equal(offered.at, printerTray)
  assert.ok(offered.off < .001)
  assert.equal(target(s), undefined)
  scene.updateMatrixWorld()
  const printed = copy.localToWorld(new T.Vector3(0, 0, .07))
  const view = { ...s, ...study(5.25, -2.8, printed) }
  assert.equal(target(view, printerTarget).what, 'printer')
  const flat = new T.Group(), [x, z] = stairPoint(halfWidth, -flatDepth)
  apartment(flat, () => new T.Texture())
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  assert.ok(ray(view).intersectObject(copy)[0].distance < ray(view).intersectObject(flat)[0].distance)
  s.weighbill = 3
  show({ ...s, mode: 'map' }, 17)
  assert.equal(copy.visible, false)
  show(s, 20)
  assert.equal(scene.children.length, 3)
  assert.ok(!copy.visible)
  assert.equal(target(s, printerTarget).what, 'printer')
})

test('the tray stays quiet before comparison, out of reach and in Explore', () => {
  const s = { ...study(...beds[0].exits[0], printerTray), neural: true, hasToken: true, weighbill: 2 }
  assert.ok(target(s, printerTarget))
  const scene = new T.Scene(), show = tokenView(scene)
  for (const change of [{ weighbill: 0 }, { weighbill: 1 }, { weighbill: 4 }, { weighbill: '2' },
    { neural: false }, { mode: 'map' }, { stairStep: 0 }]) {
    show({ ...s, ...change }, 1)
    assert.equal(target({ ...s, ...change }, printerTarget), undefined)
  }
  assert.equal(scene.children.length, 0)
  for (const change of [{ seat: {} }, { jump: .1 }, { binoculars: true }, { yaw: s.yaw - .5 },
    study(4.5, -1.8, printerTray), study(4.5, -2.7)])
    assert.equal(target({ ...s, ...change }, printerTarget), undefined)
  play('explore')
  show(s, 2)
  assert.equal(scene.children.length, 0)
  assert.equal(target(s, printerTarget), undefined)
})

test('reduced motion shows the full page and the press remains usable after inspection', () => {
  for (const weighbill of [2, 3]) {
    const scene = new T.Scene(), show = tokenView(scene, weighbill === 2)
    const s = { ...study(5.3, -2.5, printerTray), neural: true, hasToken: true, weighbill }
    show(s, 1)
    assert.equal(scene.children.length, weighbill === 2 ? 1 : 0)
    if (weighbill === 2) assert.ok(Math.abs(scene.children[0].position.distanceTo(printerTray) - .18) < .001)
    assert.equal(target(s, printerTarget).what, 'printer')
  }
})

test('the printer repeats its three strokes on a later morning, only when looked at again', () => {
  play('tuesday')
  const scene = new T.Scene(), show = tokenView(scene)
  const s = { ...study(...beds[0].exits[0], printerTray), claimStage: 'pending', needsFax: true, watch: { day: 1 } }
  show(s, 0)
  show(s, 2)
  const paper = scene.children[0]
  assert.ok(paper.visible && paper.position.distanceTo(printerTray) > .17)
  s.watch.day++
  show({ ...s, yaw: s.yaw + Math.PI }, 4)
  assert.ok(!paper.visible)
  show(s, 6)
  assert.ok(paper.visible && paper.position.distanceTo(printerTray) === 0)
  show(s, 6.45)
  assert.ok(Math.abs(paper.position.distanceTo(printerTray) - .06) < .001)
  assert.equal(scene.children.length, 1)
})
