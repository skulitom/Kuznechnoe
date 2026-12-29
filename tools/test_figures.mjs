import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { lamps } from '../src/beacons.js'
import { ankleHeight, bodyShape, hatModel, hipHeight } from '../src/bodyShape.js'
import { hatColor, hatIds } from '../src/hats.js'
import { doingNow, doings, handsFull, readUse, writeUse } from '../src/busyPlan.js'
import { crackerIds } from '../src/crackerPlan.js'
import { food, foodIds } from '../src/foodPlan.js'
import { findIds } from '../src/foragePlan.js'
import { feelings } from '../src/faceMood.js'
import { calm } from '../src/bodyView.js'
import { footwork } from '../src/gait.js'
import { canIds } from '../src/sprayPlan.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { long, thick } from '../src/fortPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { passOn, poseActions, position, readPosition } from '../src/walkParty.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
function canvas(t) {
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
}
const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }
const ground = { x: 1200, y: 27, z: 80, yaw: -2.123, pitch: -.123, crouch: .123, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
const walkerAt = { surface: () => 27, climbing: false, onRoof: false }
const wire = pose => JSON.stringify({ ...ground, ...pose })
function friend(pose, { slot = 1, frames = 40, around, avatar = trailWalker(true), matrices = true } = {}) {
  for (let i = 0; i < frames; i++) avatar.update({ ...still, ...pose }, .05, slot, null, i === 0, null, 0, null, Infinity, null, 0, null, 40, around)
  if (matrices) avatar.root.updateWorldMatrix(true, true)
  return avatar
}
const drawn = root => {
  const list = []
  root.traverseVisible(o => { if (o.isMesh) list.push(o) })
  return list
}
const triangles = g => (g.index ?? g.attributes.position).count / 3
const wrists = f => f.limbs.map(l => l.fore.localToWorld(new T.Vector3(0, -.299, 0)))

test('every screen of a player has a pose of its own for the others', () => {
  assert.equal(doingNow({ mode: 'walk', fov: 60 }), undefined)
  assert.equal(doingNow(), undefined)
  assert.equal(doingNow({ mode: 'map' }), 'map')
  assert.equal(doingNow({ mode: 'aerial' }), 'map')
  assert.equal(doingNow({ dialog: 'phone', page: 'home' }), 'phone')
  assert.equal(doingNow({ dialog: 'phone', page: 'inventory' }), 'bag')
  assert.equal(doingNow({ dialog: 'railMap' }), 'rail')
  assert.equal(doingNow({ dialog: 'computer' }), 'pc')
  assert.equal(doingNow({ belt: true }), 'bag')
  assert.equal(doingNow({ menu: true }), 'phone')
  assert.equal(doingNow({ fov: 20 }), 'shade')
  // Not while they walk or look through binoculars.
  assert.equal(doingNow({ fov: 20, moving: true }), undefined)
  assert.equal(doingNow({ fov: 20, lens: true }), undefined)
  assert.equal(doingNow({ hidden: true, mode: 'map', dialog: 'phone' }), 'away')
  assert.deepEqual(doings.filter(handsFull), ['map', 'phone', 'bag', 'rail', 'pc'])
})

test('what somebody does travels with their pose, and nonsense does not', () => {
  const s = { ...still, x: 1200, z: 80, jump: 0, immersion: 0 }
  for (const busy of doings) assert.equal(readPosition(JSON.stringify(position({ ...s, busy }, walkerAt))).busy, busy)
  assert.ok(!('busy' in position(s, walkerAt)) && !('use' in position(s, walkerAt)))
  for (const busy of ['dancing', 3, null, {}, 'toString']) assert.ok(!('busy' in readPosition(wire({ busy }))))
  const use = { x: 1201.004, y: 28.1, z: 80.5, left: .5 }
  assert.deepEqual(readPosition(JSON.stringify(position({ ...s, use }, walkerAt))).use, { x: 1201, y: 28.1, z: 80.5 })
  for (const bad of [[1204, 28, 80], [1200, 33, 80], [1200, 25, 80], [1200, 28], [1200, null, 80], 'door', { x: 1, y: 2, z: 3 }]) assert.ok(!('use' in readPosition(wire({ use: bad }))))
  assert.deepEqual(readUse(writeUse(use), { x: 1200, y: 27, z: 80 }), { x: 1201, y: 28.1, z: 80.5 })
  // Opening the map is told at once and not at the next tick.
  const changed = poseActions()
  changed(s, walkerAt)
  assert.ok(!changed(s, walkerAt))
})

test('an older page still reads the pose of somebody who looks at a map', () => {
  // It knows neither of the new words and leaves them out.
  const { busy, use, ...known } = readPosition(wire({ busy: 'map', use: [1201, 28, 80] }))
  assert.ok(busy && use)
  assert.deepEqual(known, readPosition(wire()))
})

test('a third player sees what the host only passes on', () => {
  const things = [{}, { lens: true, looking: true }, { snowball: true }, { rocket: true }, { sparkTime: 12, stroke: 1 }, { torch: true, pack: true }, { busy: 'map' }, { use: [1201, 28, 80] },
    ...canIds.map((_, can) => ({ can, spray: 1.2 })), ...crackerIds.map((_, cracker) => ({ cracker, lit: true })), ...findIds.map((_, finds) => ({ finds, eating: true })),
    ...foodIds.map((id, i) => ({ food: i, left: Math.min(1, food(id).portions) })), { food: foodIds.indexOf('udochka'), left: 1, line: [3, 0, 4, 1203, 81] }]
  for (const thing of things) {
    const sent = wire(thing), seen = readPosition(sent)
    assert.ok(seen, sent)
    assert.deepEqual(readPosition(passOn(sent)), seen, sent)
    // And one more hop changes nothing.
    assert.equal(passOn(passOn(sent)), passOn(sent))
  }
  assert.equal(readPosition(passOn(wire({ food: 0, left: 1 }))).food, foodIds[0])
  // Nothing that was not checked goes along.
  assert.ok(!passOn(wire({ extra: 'x', busy: 'dancing', use: 'door' })).match(/extra|dancing|door/))
  assert.equal(passOn('{"x":1}'), undefined)
})

test('the longest pose still fits', () => {
  const s = { ...still, x: -1234.567, z: -1234.567, yaw: -2.123, pitch: -1.123, crouch: .123, jump: 0, immersion: .123, seat: { yaw: -2.123, lying: true, snow: true }, sweep: 1.234, busy: 'phone', use: { x: -1235.67, y: -28.12, z: -1235.67 },
    food: 'udochka', foodLeft: 1, line: { stage: 'playing', out: true, id: 'pike', bend: .55, x: -1240.5, z: -1240.5 }, flashlight: true, pack: true, offer: 'clink', hid: true, hideRound: 9999 }
  const text = JSON.stringify(position(s, { surface: () => -27.123, climbing: false, onRoof: false }))
  // With the time of the step, and room for the words "from 3 " in front.
  const { length } = text + ',"t":9999999'
  assert.ok(length < 420, `${length}`)
  assert.ok(length + 7 < 440)
})

test('a figure is one skin that is cheap to draw, and everybody wears another hat', t => {
  canvas(t)
  const shapes = new Set(), hats = new Set()
  for (let slot = 0; slot < 4; slot++) {
    const f = friend({}, { slot, frames: 2 }), meshes = drawn(f.root)
    // Besides the soft shadow under the feet.
    assert.equal(meshes.length, 2, `slot ${slot}: ${meshes.length} meshes`)
    assert.equal(triangles(meshes.shift().geometry), 2)
    assert.ok(meshes[0].isSkinnedMesh)
    assert.ok(triangles(meshes[0].geometry) < 7000, `${triangles(meshes[0].geometry)}`)
    shapes.add(meshes[0].geometry)
    // Told apart by the outline alone.
    const { position } = meshes[0].geometry.attributes, box = new T.Box3()
    for (let i = 0; i < position.count; i++) if (position.getY(i) > hipHeight + .64 + .27) box.expandByPoint(new T.Vector3().fromBufferAttribute(position, i))
    hats.add([box.min.x, box.max.x, box.max.y, box.min.z].map(v => v.toFixed(2)).join())
  }
  assert.equal(shapes.size, 4)
  assert.equal(hats.size, 4)
  // The same one is used again, not built once more.
  assert.equal(bodyShape(2).geometry, bodyShape(2).geometry)
})

test('a friend can switch, remove and cover a hat without changing face or dye', t => {
  canvas(t)
  const avatar = friend({}), initial = avatar.view.body.geometry
  const change = pose => friend(pose, { avatar, frames: 1 }).view.body.geometry
  const bare = change({ hat: null })
  assert.ok(triangles(bare) < triangles(initial))
  for (const hat of hatIds) {
    const worn = change({ hat }), loose = hatModel(hat).geometry
    assert.equal(triangles(worn), triangles(bare) + triangles(loose))
    assert.ok(Math.abs(loose.boundingBox.min.y) < 1e-6)
    const dye = loose.attributes.color, paint = new T.Color()
    assert.ok(Array.from({ length: dye.count }, (_, i) => paint.fromBufferAttribute(dye, i).getHex()).includes(hatColor(hat)))
    assert.deepEqual(worn.attributes.color.array.slice(0, bare.attributes.color.array.length), bare.attributes.color.array)
    assert.deepEqual(worn.attributes.color.array.slice(bare.attributes.color.array.length), dye.array)
    assert.equal(change({ hat, helmet: 1 }), bare)
    assert.equal(change({ hat }), worn)
  }
  assert.equal(change({}), initial)
})

test('looking at a map, a phone or into a bag takes both hands and the eyes', t => {
  canvas(t)
  const plain = friend({}), before = wrists(plain)
  const hold = Object.fromEntries(doings.map(busy => [busy, friend({ busy })]))
  for (const busy of ['map', 'phone', 'bag']) {
    const f = hold[busy], hands = wrists(f)
    // Both are in front of the body, near each other.
    for (const [i, hand] of hands.entries()) {
      assert.ok(hand.z < -.18, `${busy}: hand ${i} at ${hand.z}`)
      assert.ok(hand.distanceTo(before[i]) > .2, busy)
    }
    assert.ok(f.head.rotation.x + f.chest.rotation.x < -.2, `${busy}: the head is bowed`)
    assert.ok(drawn(f.root).length > 1, `${busy}: there is something in the hands`)
  }
  assert.ok(wrists(hold.map)[0].distanceTo(wrists(hold.map)[1]) > .3, 'the map is spread out')
  assert.ok(wrists(hold.phone)[0].distanceTo(wrists(hold.phone)[1]) < .33, 'the thumbs are at the phone')
  assert.ok(wrists(hold.shade).some(hand => hand.y > 1.45), 'a hand shades the eyes')
  assert.ok(hold.away.face.closed > .9, 'nobody is looking')
  assert.ok(hold.away.head.rotation.x < -.2)
  // Food in the hand is put away for the time, and back again.
  const eats = friend({ food: 'alenka', left: 4 }), items = f => drawn(f.root).length, held = items(eats)
  friend({ food: 'alenka', left: 4, busy: 'phone' }, { avatar: eats })
  friend({ food: 'alenka', left: 4 }, { avatar: eats })
  assert.equal(items(eats), held)
})

test('the ends of an open map are in the fingers', t => {
  canvas(t)
  const f = friend({ busy: 'map' }), paper = drawn(f.root).filter(m => m.geometry.type === 'PlaneGeometry' && triangles(m.geometry) > 2)
  assert.ok(paper.length)
  const box = new T.Box3().setFromObject(paper[0])
  for (const hand of wrists(f)) assert.ok(box.distanceToPoint(hand) < .16, `${box.distanceToPoint(hand)}`)
})

test('a hand goes out to the door that is opened', t => {
  canvas(t)
  const use = { x: .1, y: 1.1, z: -.75 }, f = friend({ use }), at = new T.Vector3(use.x, use.y, use.z)
  assert.ok(Math.min(...wrists(f).map(w => w.distanceTo(at))) < .3)
  friend({}, { avatar: f })
  assert.ok(Math.min(...wrists(f).map(w => w.distanceTo(at))) > .5)
})

test('a torch in the hand shines from its lens', t => {
  canvas(t)
  const f = friend({ torch: true }), at = f.lamp()
  assert.ok(at.z < -.35 && at.y > .9 && at.y < 1.5, at.toArray().join())
  assert.ok(Math.min(...wrists(f).map(w => w.distanceTo(at))) < .2)
  assert.equal(friend({}).lamp(), null)
  const p = { ...still, torch: true, lamp: at }
  const [near] = lamps([p], { x: 0, z: -4 }), [far] = lamps([p], { x: 0, z: -90 })
  assert.deepEqual([near.x, near.y, near.z], at.toArray())
  assert.notEqual(far.z, near.z)
})

test('faces show what somebody feels', () => {
  const feel = (now, times = 90, moods = feelings(1)) => {
    const face = calm()
    for (let i = 0; i < times; i++) moods.feel(face, 1 / 30, { eyes: null, watch: null, reading: 0, joy: 0, glad: 0, chew: 0, bite: 0, sip: 0, blow: 0, strain: 0, peer: 0, thrill: 0, under: 0, asleep: 0, ...now })
    return face
  }
  const rest = feel({})
  assert.ok(rest.smile > .1 && rest.smile < .4)
  assert.ok(feel({ joy: 1 }).smile > rest.smile + .4)
  assert.ok(feel({ strain: 1 }).smile < 0)
  assert.ok(feel({ asleep: 1 }).closed > .9)
  assert.ok(feel({ sip: 1 }).pucker > .5)
  const reads = feel({ watch: { x: 0, y: -.3 }, reading: .5 })
  assert.ok(reads.gazeY < -.1 && reads.frown < .1, 'interested and not cross')
  const moods = feelings(1)
  feel({}, 30, moods)
  moods.startle()
  const shocked = feel({}, 8, moods)
  assert.ok(shocked.wide > .5 && shocked.open > .2)
  assert.ok(feel({}, 90, moods).wide < .1)
})

test('feet stay where they are put down, and never under the floor', () => {
  const dt = 1 / 60
  for (const [name, vx, vz, floor] of [['walk', 0, -1.4], ['jog', 0, -3.8], ['run', 0, -8], ['sideways', 3.8, 0], ['backwards', 0, 3.8], ['uphill', 0, -1.4, (x, z) => -.25 * z], ['stairs', 0, -1.4, (x, z) => .16 * Math.floor(-z / .3)]]) {
    const steps = footwork()
    let x = 0, z = 0, slide = 0, below = 0, lift = 0, before
    for (let k = 0; k < 360; k++) {
      x += vx * dt
      z += vz * dt
      const here = floor?.(x, z) ?? 0
      const { feet } = steps.walk({ x, z, dx: vx * dt, dz: vz * dt, dt, facing: 0, ground: floor && ((a, b) => floor(a, b) - here) })
      const now = feet.map(f => ({ x: x + f.x, z: z + f.z, y: f.y, down: f.down, tip: f.tip }))
      if (k > 60) now.forEach((f, i) => {
        const b = before[i]
        if (f.down && b.down && Math.abs(f.tip) < .02 && Math.abs(b.tip) < .02) slide = Math.max(slide, Math.hypot(f.x - b.x, f.z - b.z) / dt)
        if (!floor) below = Math.max(below, ankleHeight - .012 - f.y)
        lift = Math.max(lift, f.y - ankleHeight)
      })
      before = now
    }
    assert.ok(slide < Math.max(.12, .05 * Math.hypot(vx, vz)), `${name}: slides ${slide.toFixed(3)} m/s`)
    assert.ok(below <= 0, `${name}: ${below.toFixed(3)} below`)
    assert.ok(lift > .02, `${name}: the feet are lifted`)
  }
})

test('somebody who turns on the spot takes steps, and stands still afterwards', () => {
  const steps = footwork(), dt = 1 / 60
  let stepped = false
  for (let k = 0; k < 240; k++) {
    const { feet } = steps.walk({ x: 0, z: 0, dx: 0, dz: 0, dt, facing: Math.min(1.5, k * dt * 1.5) })
    if (feet.some(f => f.y > ankleHeight + .01)) stepped = true
    if (k > 180) for (const f of feet) assert.ok(Math.abs(f.y - ankleHeight) < .01)
  }
  assert.ok(stepped)
})

test('a friend stands on the ground that is there', t => {
  canvas(t)
  const height = (x, z) => .3 * x, f = friend({}, { around: { ground: height } })
  const soles = f.limbs.map(l => l.shin.localToWorld(new T.Vector3(0, -.395, 0)))
  for (const s of soles) assert.ok(Math.abs(s.y - ankleHeight - height(s.x)) < .03, `${s.y} over ${height(s.x)}`)
})

test('a place that is no number does not stay in the figure', t => {
  canvas(t)
  const at = [], around = { ground: (x, z) => (at.push(x, z), 0), eye: { x: 0, y: 1.6, z: -3 } }, avatar = friend({ crouch: .3 }, { around })
  for (const bad of [{ y: NaN }, { x: NaN }, { z: undefined }]) avatar.update({ ...still, ...bad }, 1 / 60, 1, null, false, null, 0, null, Infinity, null, 0, null, 40, around)
  friend({}, { around, avatar, frames: 60 })
  assert.ok(at.length && at.every(Number.isFinite))
  avatar.root.updateWorldMatrix(true, true)
  avatar.root.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name))
})

test('a stung hand is held up and looked at, and the leaf lies on its back', t => {
  canvas(t)
  const fine = friend({}), stung = friend({ sore: 2 }), eased = friend({ sore: 3, finds: 'leaves' })
  assert.ok(stung.face.sad > .5 && eased.face.sad < .1 && fine.face.sad < .1, 'it hurts until the leaf is on it')
  for (const avatar of [stung, eased]) {
    avatar.root.updateMatrixWorld(true)
    const [hand] = wrists(avatar)
    assert.ok(hand.z < -.2 && hand.y > .9 && avatar.head.rotation.x < fine.head.rotation.x - .15)
  }
  const { fist } = eased.limbs[0], leaf = fist.children.find(o => o.isMesh && o.visible)
  const middle = fist.worldToLocal(leaf.localToWorld(new T.Vector3(0, .0775, 0)))
  assert.ok(Math.abs(middle.x + .036) < .012 && Math.hypot(middle.y + .029, middle.z) < .02, middle.toArray().join())
  // Upwards, where the other hand reaches it.
  assert.ok(new T.Vector3(-1, 0, 0).transformDirection(fist.matrixWorld).y > .8)
  const well = friend({}, { avatar: eased })
  assert.ok(!leaf.visible && Math.abs(well.limbs[0].fist.rotation.y) < .05)
})

test('whatever a friend puts on or takes up arrives with the material that is drawn', t => {
  canvas(t)
  // The scene gives a thing its light as it joins. One that changes its material afterwards stays dark.
  const scene = new T.Scene(), known = new Set(), avatar = trailWalker(true)
  sceneOutput({}).attach(scene, ({ material }) => { for (const m of [material].flat()) known.add(m) })
  scene.add(avatar.root)
  const poses = [{ helmet: 1 }, { helmet: 3 }, { snowball: true }, { pack: true }, ...foodIds.map(food => ({ food, left: .7 })), ...findIds.map(finds => ({ finds }))]
  for (const pose of poses) {
    // Materials need no world positions. The avatar keeps every previous item attached.
    friend(pose, { frames: 2, avatar, matrices: false })
    for (const { material } of drawn(avatar.root)) for (const m of [material].flat()) assert.ok(known.has(m), JSON.stringify(pose))
  }
})

test('whoever sits in a house of sofa cushions bends under its roof', t => {
  canvas(t)
  for (const slot of [0, 1, 2, 3]) for (const pitch of [-.4, 0, .5]) {
    const top = low => {
      const { root } = friend({ y: .02, seatYaw: 0, pitch, low }, { slot, around: { ground: () => 0 } }), box = new T.Box3(), at = new T.Vector3()
      // The skin is put on its joints when it is drawn.
      for (const o of drawn(root)) {
        o.updateMatrixWorld(true)
        o.skeleton?.update()
        const inverse = new T.Matrix4().copy(root.matrixWorld)
        for (let i = 0; i < o.geometry.attributes.position.count; i++) box.expandByPoint(o.isSkinnedMesh ? o.getVertexPosition(i, at).applyMatrix4(inverse) : o.getVertexPosition(i, at).applyMatrix4(o.matrixWorld))
      }
      return box
    }
    const box = top(true)
    assert.ok(box.max.y < long + thick - .02, `${slot} ${pitch}: ${box.max.y}`)
    assert.ok(box.min.y > -.03, `${slot} ${pitch}: ${box.min.y}`)
  }
})
