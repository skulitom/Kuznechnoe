import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { trailWalker } from '../src/trailWalker.js'

const paint = new Proxy({}, { get: (_, k) => k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
function canvas(t) {
  const before = globalThis.document
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  t.after(() => { globalThis.document = before })
}

const foreArm = .3
const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }
const spot = (node, x = 0, y = 0, z = 0) => node.localToWorld(new T.Vector3(x, y, z))
const along = (node, x, y, z) => new T.Vector3(x, y, z).transformDirection(node.matrixWorld)

// A friend in a pose, with the joints and what is in their hands.
function friend(pose, avatar = trailWalker(true)) {
  const p = { ...still, ...pose }
  for (let i = 0; i < 3; i++) avatar.update(p, .1, 1, null, true)
  avatar.root.updateWorldMatrix(true, true)
  const fores = [], held = [], heads = []
  avatar.root.traverse(o => {
    if (o.position.y === -.299) fores.push(o)
    if (o.userData.wrist && o.visible) held.push(o)
    if (o.isGroup && o.position.y === .64) heads.push(o)
  })
  assert.equal(fores.length, 2)
  assert.equal(heads.length, 1)
  const [left, right] = fores.sort((a, b) => a.parent.position.x - b.parent.position.x)
  return { avatar, left, right, held: held[0], count: held.length, head: heads[0] }
}
const hand = fore => spot(fore, 0, -foreArm, 0)
const down = fore => along(fore, 0, -1, 0)
// A forearm folds forwards at the elbow, never backwards or past the shoulder.
function bends(fore) {
  assert.ok(fore.rotation.x > 0 && fore.rotation.x < 2.75, `${fore.rotation.x}`)
  assert.ok(Math.abs(fore.rotation.y) + Math.abs(fore.rotation.z) < 1e-9)
}

const poses = { standing: {}, crouching: { crouch: .67 }, sitting: { seatYaw: 0 }, 'looking down': { pitch: -.9 }, 'looking up': { pitch: .8 } }

test('berries lie on a level palm whose fingers carry on from the forearm', t => {
  canvas(t)
  for (const finds of ['berries', 'blueberries', 'raspberries', 'lingonberries', 'burs']) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ finds, ...pose })
    assert.equal(f.count, 1)
    bends(f.right)
    assert.ok(along(f.held, 0, 1, 0).y > .95, `${finds} ${name}: the palm faces up`)
    assert.ok(along(f.held, 0, 0, -1).dot(down(f.right)) > .6, `${finds} ${name}: a straight wrist`)
    assert.ok(spot(f.held, ...f.held.userData.wrist.toArray()).distanceTo(hand(f.right)) < 1e-6)
    // In front of the body, on the right.
    const { x, z } = spot(f.held)
    assert.ok(x > .05 && z < -.2, `${finds} ${name}: ${x} ${z}`)
  }
})

test('eating brings the palm to the lips', t => {
  canvas(t)
  for (const finds of ['berries', 'blueberries', 'raspberries', 'lingonberries']) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ finds, eating: true, ...pose })
    bends(f.right)
    const lips = spot(f.head, 0, .05, -.145), palm = spot(f.held, 0, -.04, 0)
    assert.ok(palm.distanceTo(lips) < .13, `${finds} ${name}: ${palm.distanceTo(lips)}`)
    assert.ok(along(f.held, 0, 0, -1).dot(down(f.right)) > .2, `${finds} ${name}: the wrist does not fold back`)
    // The open side of the hand is towards the face.
    assert.ok(along(f.held, 0, 1, 0).dot(lips.sub(palm)) > 0, `${finds} ${name}`)
  }
  const rest = friend({ finds: 'berries', eating: true })
  friend({ finds: 'berries' }, rest.avatar)
  assert.ok(spot(rest.held).y < 1.3, 'and goes back down')
})

test('both hands hold the binoculars, and raise them to the eyes', t => {
  canvas(t)
  for (const looking of [false, true]) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ lens: true, ...(looking && { looking }), ...pose }), label = `${name}${looking ? ', raised' : ''}`
    assert.equal(f.count, 1)
    const [rightWrist, leftWrist] = f.held.userData.wrists.map(w => spot(f.held, ...w.toArray()))
    assert.ok(rightWrist.distanceTo(hand(f.right)) < .012, `${label}: right ${rightWrist.distanceTo(hand(f.right))}`)
    assert.ok(leftWrist.distanceTo(hand(f.left)) < .012, `${label}: left ${leftWrist.distanceTo(hand(f.left))}`)
    bends(f.right)
    bends(f.left)
    if (!looking) continue
    const eyes = spot(f.head, 0, .122, -.145)
    assert.ok(spot(f.held).distanceTo(eyes) < .11, label)
    assert.ok(along(f.held, 0, 0, -1).dot(along(f.head, 0, 0, -1)) > .999, `${label}: they point where the friend looks`)
  }
})

test('the binoculars are no wider than a face', t => {
  canvas(t)
  const { held } = friend({ lens: true, looking: true })
  const glass = new T.Box3().setFromObject(held.children[0], true)
  assert.ok(glass.max.x - glass.min.x < .23, `${glass.max.x - glass.min.x}`)
})

test('empty hands swing as before once a thing is put away', t => {
  canvas(t)
  const plain = friend({}), used = friend({ lens: true, looking: true })
  for (const pose of [{ lens: true }, { finds: 'raspberries', eating: true }, { snowball: true }, {}]) friend(pose, used.avatar)
  const { left, right, count } = friend({}, used.avatar)
  assert.equal(count, 0)
  for (const [a, b] of [[left, plain.left], [right, plain.right]]) {
    assert.ok(hand(a).distanceTo(hand(b)) < 1e-9)
    assert.ok(a.children.some(o => o.visible && o.isMesh && o.position.y === -.321), 'the fist is back')
  }
  // Swimming with the binoculars raised lets go of them, too.
  const swimmer = friend({ lens: true, looking: true })
  friend({ lens: true, looking: true, swimming: true, depth: 1 }, swimmer.avatar)
  const out = friend({ lens: true }, swimmer.avatar)
  assert.ok(spot(out.held).y < 1.4)
})

test('your own forearm leads into the wrist of the hand', t => {
  canvas(t)
  for (const [w, h] of [[1280, 720], [390, 760]]) {
    const camera = new T.PerspectiveCamera(60, w / h, .02, 50), view = carryView(camera, new T.Mesh(new T.BufferGeometry()))
    const idle = { eating: 1, blowing: 9, burThrow: 9, canAge: 1 }
    for (const item of [{ finds: 'berries', berries: 5 }, { finds: 'blueberries', blueberries: 9 }, { finds: 'raspberries', raspberries: 6 }, { finds: 'burs', burs: 4 }, { snowball: true }, { lens: true }]) {
      view({ ...idle, ...item }, { lift: 1, release: 9 }, true, 1, false)
      camera.updateMatrixWorld(true)
      const group = camera.children[0], arm = group.children[0]
      const held = group.children.filter(o => o.userData.wrist && o.visible)
      assert.equal(held.length, 1)
      const wrist = spot(held[0], ...held[0].userData.wrist.toArray())
      assert.ok(wrist.distanceTo(spot(arm)) < 1e-6)
      if (!item.lens) assert.ok(along(held[0], 0, 0, -1).dot(along(arm, 0, 1, 0)) > .6, `${JSON.stringify(item)}: a straight wrist`)
      // Coming in from below on the right, with the hand in view.
      const seen = spot(held[0]).project(camera), elbow = spot(arm, 0, -.5, 0).project(camera)
      assert.ok(Math.abs(seen.x) < .95 && Math.abs(seen.y) < .95, JSON.stringify(item))
      assert.ok(elbow.x > seen.x && elbow.y < seen.y, JSON.stringify(item))
    }
  }
})
