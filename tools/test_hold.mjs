import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryHand, carryView, crackerHand, findsHand, foodHand, rocketHand, sprayHand } from '../src/carryHand.js'
import { crackerIds } from '../src/crackerPlan.js'
import { findOrder } from '../src/foragePlan.js'
import { cans } from '../src/sprayPlan.js'
import { nozzle } from '../src/sprayTin.js'
import { food, foodIds, isRest, openTime } from '../src/foodPlan.js'
import { limits } from '../src/handGrip.js'
import { presents } from '../src/presents.js'
import { trailWalker } from '../src/trailWalker.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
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

test('a friend lifts from the previous wrist position and eases the empty hand back down', t => {
  canvas(t)
  const figure = trailWalker(), fore = figure.limbs[1].fore
  const at = (pose, pickup = 0) => {
    figure.update({ ...still, ...pose }, 1 / 60, 1, null, false, null, pickup)
    return figure.chest.worldToLocal(hand(fore))
  }
  const empty = at({})
  for (const item of [{ food: 'buratino', left: 3 }, { finds: 'berries' }, { rocket: true }, { lens: true }]) {
    let wrist = at({})
    for (let i = 1; i <= 18; i++) {
      const next = at(item, (18 - i) / 60)
      assert.ok(next.distanceTo(wrist) < (i === 1 ? .025 : .07), JSON.stringify(item))
      wrist = next
    }
    assert.ok(wrist.y > empty.y + .25)
    assert.ok(at({}).distanceTo(wrist) < .025)
    for (let i = 0; i < 16; i++) wrist = at({})
    assert.ok(wrist.distanceTo(empty) < .006)
  }
})

test('a short spray reaches partway and reverses, with no interpolation under reduced motion', t => {
  canvas(t)
  const can = { ...still, can: cans[0].id }
  for (const reduced of [false, true]) {
    const figure = trailWalker(reduced)
    function reach(on) {
      figure.update({ ...can, reaching: on, spray: on ? 2 : undefined }, 1 / 60)
      return figure.limbs[1].arm.rotation.x
    }
    const rest = reach(false), start = reach(true), middle = reach(true), back = reach(false)
    if (reduced) {
      assert.equal(start, middle)
      assert.equal(rest, back)
    } else assert.ok(rest < start && start < middle && middle > back && back > rest)
  }
})

test('berries lie on a level palm whose fingers carry on from the forearm', t => {
  canvas(t)
  const avatar = trailWalker(true)
  for (const finds of ['berries', 'blueberries', 'raspberries', 'lingonberries', 'burs']) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ finds, ...pose }, avatar)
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
  const avatar = trailWalker(true)
  for (const finds of ['berries', 'blueberries', 'raspberries', 'lingonberries']) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ finds, eating: true, ...pose }, avatar)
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
  const avatar = trailWalker(true)
  for (const looking of [false, true]) for (const [name, pose] of Object.entries(poses)) {
    const f = friend({ lens: true, ...(looking && { looking }), ...pose }, avatar), label = `${name}${looking ? ', raised' : ''}`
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
    assert.ok(a.children.some(o => o.visible && o.position.y === -.321), 'the fist is back')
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

// The least space between each finger and what is held, in metres. Less than
// nothing means that the finger is inside it. The thumb comes last.
const near = new T.Vector3()
function spaces(held, item = held.userData.item) {
  held.updateWorldMatrix(true, true)
  const mitten = held.children.find(o => o.geometry?.userData.fingers), faces = []
  item.traverseVisible(o => {
    if (!o.isMesh || o.userData.soft) return
    const { attributes: { position }, index } = o.geometry, n = index ? index.count : position.count
    // Neighbouring triangles share corners, and all 25 finger samples use the same faces.
    const points = [], at = i => points[i] ??= new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld)
    const corner = i => at(index ? index.getX(i) : i)
    for (let i = 0; i < n; i += 3) {
      const a = corner(i), b = corner(i + 1), c = corner(i + 2)
      faces.push({ low: Math.min(a.y, b.y, c.y), high: Math.max(a.y, b.y, c.y), face: new T.Triangle(a, b, c) })
    }
  })
  return mitten.geometry.userData.fingers.map(({ radius, curve }) => Math.min(...[5, 7, 9, 11, 12].map(i => {
    const p = curve.getPoint(i / 12).applyMatrix4(mitten.matrixWorld)
    let least = Infinity
    for (const { low, high, face } of faces) if (low < p.y + .03 && high > p.y - .03) least = Math.min(least, face.closestPointToPoint(p, near).distanceToSquared(p))
    return Math.sqrt(least) - radius
  })))
}

// How far the end of the thumb is from the nearest other finger.
function overFingers(held) {
  const lines = held.children.find(o => o.geometry?.userData.fingers).geometry.userData.fingers, thumb = lines.at(-1), tip = thumb.curve.getPoint(1)
  return Math.min(...lines.slice(0, -1).map(({ radius, curve }) => Math.min(...curve.getPoints(12).map(p => p.distanceTo(tip))) - radius - thumb.radius))
}

test('a glove fits the rim of a plate or bowl while the portions stay independent', t => {
  canvas(t)
  const pancakes = foodHand('home-pancakes'), pasta = foodHand('home-pasta')
  const pelmeni = foodHand('home-pelmeni'), vareniki = foodHand('home-vareniki')
  const glove = hand => hand.children[0].geometry
  assert.equal(glove(pancakes), glove(pasta))
  assert.equal(glove(pelmeni), glove(vareniki))
  assert.notEqual(glove(pancakes), glove(pelmeni))
  const visible = hand => {
    let meshes = 0
    hand.userData.item.traverseVisible(node => { if (node.isMesh) meshes++ })
    return meshes
  }
  assert.equal(visible(pancakes), 2)
  pancakes.userData.show(0)
  assert.equal(visible(pancakes), 1)
  assert.equal(visible(pasta), 2)
})

test('the fingers close on whatever is held', t => {
  canvas(t)
  const loose = []
  for (const id of foodIds.filter(id => !isRest(id))) {
    const held = foodHand(id), { kind, portions } = held.userData
    if (['skewer', 'rod', 'ball', 'cord', 'handle', 'coil'].includes(kind) || id === 'samolyotik') continue
    held.userData.show(portions)
    // The fist closes all the way round the thin handle of the cassette player.
    if (kind === 'bar') {
      if (spaces(held).some(gap => gap > 0)) loose.push(id)
      continue
    }
    const gaps = spaces(held), thumb = gaps.pop(), touching = gaps.filter(gap => gap < .005).length
    // Under something small the last fingers curl up.
    // The thumb is on the thing, or over the fingers of a fist. The first finger
    // lies on it too, or goes past the round end of a long loaf.
    if (gaps[0] > (kind === 'under' ? .016 : .0065) || touching < 1 || Math.min(thumb, overFingers(held)) > .0085 || Math.min(thumb, ...gaps) < -.0125) loose.push(`${id}: ${[...gaps, thumb].map(gap => Math.round(gap * 1000))}`)
  }
  assert.deepEqual(loose, [])
})

test('the glove supports the toy truck underneath with the thumb clear of the truck bed', t => {
  canvas(t)
  for (const [id, gift] of Object.entries(presents)) if (gift.kind === 'truck') {
    const gaps = spaces(foodHand(id))
    assert.ok(gaps.every(gap => Math.abs(gap) < .006), `${id} finger clearances ${gaps}`)
  }
})

test('a fist opens as the armful of sticks grows, and closes on the big cracker', t => {
  canvas(t)
  const bundle = findsHand('sticks'), wide = count => {
    bundle.userData.show(count)
    const { x, z } = bundle.children[0].geometry.userData.fingers[1].curve.getPoint(.75)
    return Math.hypot(x, z)
  }
  assert.ok(wide(1) < wide(5) - .008, `${wide(1)} ${wide(5)}`)
  assert.ok(wide(9) > wide(5) + .004, `${wide(5)} ${wide(9)}`)
  const sticks = bundle.userData.item
  sticks.userData.bare = () => assert.fail('a known grip should not rebuild branches')
  for (const count of [9, 8, 5, 4, 1]) {
    bundle.userData.show(count)
    assert.equal(sticks.children.filter(stick => stick.visible).length, count)
  }
  const [index, middle] = spaces(crackerHand('owls'))
  assert.ok(Math.abs(index) < .006 && Math.abs(middle) < .006, `${index} ${middle}`)
})

test('every joint bends the way a real one does, and no further', t => {
  canvas(t)
  const hands = [...foodIds.filter(id => !isRest(id)).map(foodHand), ...findOrder.map(findsHand), ...crackerIds.map(crackerHand), sprayHand(cans[0].id), rocketHand(), carryHand('ball')]
  for (const hand of hands) {
    const { pose: { fingers, thumb }, wrist, elbow } = hand.children.find(o => o.geometry?.userData.pose).geometry.userData, label = hand.userData.id
    for (const [angles, { low, high }] of [...fingers.map(f => [f, limits.finger]), [thumb, limits.thumb]]) angles.forEach((a, i) => assert.ok(a > low[i] - 1e-6 && a < high[i] + 1e-6, `${label}: joint ${i} at ${a}`))
    // Neighbours bend alike: no finger sticks out alone or folds under another.
    fingers.slice(2).forEach((f, i) => assert.ok(Math.abs(f[0] + f[1] - fingers[i + 1][0] - fingers[i + 1][1]) < 1.9, `${label}: ${fingers.map(f => f.map(a => a.toFixed(1)))}`))
    assert.ok([wrist, elbow, ...hand.children[0].geometry.userData.fingers.map(f => f.curve.getPoint(1))].every(p => Number.isFinite(p.x + p.y + p.z)), label)
  }
})

test('the first finger lies on the button of a spray can', t => {
  canvas(t)
  for (const { id } of cans) {
    const hand = sprayHand(id), { radius, curve } = hand.children.find(o => o.geometry?.userData.fingers).geometry.userData.fingers[0], can = hand.children.find(o => !o.geometry?.userData.fingers)
    const [x, y, z] = nozzle, tip = curve.getPoint(1), top = y + can.position.y
    assert.ok(Math.hypot(tip.x - x, tip.z - z) < .008, `${id}: ${tip.toArray()}`)
    assert.ok(Math.abs(tip.y - radius - top) < .008, `${id}: ${tip.y - radius - top}`)
  }
})

test('both of your sleeves are there when both hands are busy', t => {
  canvas(t)
  const camera = new T.PerspectiveCamera(60, 16 / 9, .02, 50), view = carryView(camera, new T.Mesh(new T.BufferGeometry())), idle = { eating: 1, blowing: 9, burThrow: 9, canAge: 1, fling: Infinity }
  for (const item of [{ food: 'hlopushka', foodLeft: 1, mealAge: .3 }, { food: 'mishka', foodLeft: 5, mealAge: .3 }, { food: 'alenka', foodLeft: 4, mealAge: -.3 }, { cracker: 'owls', crackerLit: 5 }]) {
    view({ ...idle, ...item }, { lift: 1, release: 9 }, true, 1, false)
    camera.updateMatrixWorld(true)
    const [mine, other] = camera.children
    assert.ok(mine.visible && other.visible, JSON.stringify(item))
    for (const side of [mine, other]) {
      const [arm] = side.children, elbow = spot(arm, 0, -.5, 0).project(camera), wrist = spot(arm).project(camera)
      assert.equal(arm.children.length >= 5, true, 'a sleeve and its cuff')
      assert.ok(elbow.y < wrist.y, `${JSON.stringify(item)}: the arm comes from below`)
    }
  }
})

test('finger and thumb close on the stalk of a plantain leaf', t => {
  canvas(t)
  const [index, thumb] = spaces(findsHand('leaves'))
  assert.ok(Math.abs(index) < .007 && Math.abs(thumb) < .007, `${index} ${thumb}`)
})

// A friend some time after starting to eat, drink or open something.
function using(id, time, avatar = trailWalker(false)) {
  const p = { ...still, food: id, left: food(id).portions }
  for (let i = 0; i < 2; i++) avatar.update(p, .1, 1, null, true)
  for (let at = 0; at < time; at += 1 / 60) avatar.update({ ...p, eating: true }, 1 / 60, 1, null, false)
  avatar.root.updateWorldMatrix(true, true)
  let pinch, meal, head
  avatar.root.traverse(o => {
    if (o.userData.torn) pinch = o
    if (o.userData.lips && o.visible) meal = o
    if (o.isGroup && o.position.y === .64) head = o
  })
  const fores = []
  avatar.root.traverse(o => { if (o.position.y === -.299) fores.push(o) })
  return { avatar, pinch, meal, head, left: fores.sort((a, b) => a.parent.position.x - b.parent.position.x)[0] }
}

test('the other hand of a friend opens the pack and feeds them', t => {
  canvas(t)
  for (const id of ['alenka', 'mishka', 'buratino', 'smetana']) {
    const { pinch, meal, left } = using(id, .3), end = spot(meal, ...meal.userData.lips.toArray())
    assert.ok(pinch.visible, id)
    assert.ok(spot(pinch).distanceTo(end) < .035, `${id}: ${spot(pinch).distanceTo(end)}`)
    assert.ok(spot(pinch, ...pinch.userData.joint.toArray()).distanceTo(hand(left)) < 1e-6)
    bends(left)
  }
  // Paper leaves a strip between the fingers. A bottle has a cap.
  assert.equal(using('alenka', .5).pinch.userData.torn.visible, true)
  assert.equal(using('buratino', .5).pinch.userData.torn.visible, false)
  const fed = using('mishka', openTime + .7)
  assert.ok(spot(fed.pinch).distanceTo(spot(fed.head, 0, .05, -.145)) < .05)
  // The bare fist is back afterwards, with the elbow close to the body.
  const { left, pinch } = using('mishka', openTime + 1.25)
  assert.ok(spot(left).x > -.42, `${spot(left).x}`)
  assert.ok(pinch)
  friend({}, fed.avatar)
  assert.equal(fed.pinch.visible, false)
})

test('food on a fork goes to the mouth ahead of the hand', t => {
  canvas(t)
  for (const [id, wait] of [['home-pelmeni', 0], ['home-borsch', 0], ['tushonka', openTime]]) {
    const { pinch, head } = using(id, wait + .7), mouth = spot(head, 0, .05, -.145), from = spot(pinch)
    let fork
    head.parent.traverse(o => { if (o.userData.tip) fork = o })
    assert.ok(fork.visible, id)
    const bit = fork.children[0], bite = spot(bit, 0, -fork.userData.tip, 0)
    assert.ok(bite.distanceTo(mouth) < .035, `${id}: ${bite.distanceTo(mouth)}`)
    assert.ok(from.z < bite.z - .03, `${id}: the hand is further from the face`)
  }
})

test('a friend keeps the empty spoon between their fingers on the way to and from a bite', t => {
  canvas(t)
  const figure = trailWalker(), p = { ...still, food: 'home-borsch', left: 3 }
  figure.update(p, .1)
  let spoon, pinch, bare
  for (let frame = 0; frame <= 60; frame++) {
    figure.update({ ...p, eating: true }, 1 / 60)
    if (![9, 31, 60].includes(frame)) continue
    figure.root.traverseVisible(o => {
      if (o.userData.loaded) spoon = o
      if (o.userData.torn) pinch = o
    })
    assert.ok(spoon?.visible && pinch?.visible)
    assert.ok(spot(spoon).distanceTo(spot(pinch)) < 1e-6)
    if (!bare) bare = spoon.children[0].geometry
    assert.equal(spoon.children[0].geometry === bare, frame !== 31)
  }
})

test('a friend winds the reel by its handle and shows the fish at the chest', t => {
  canvas(t)
  const rod = { food: 'udochka', left: 1, floatX: 0, floatZ: -9, bend: .4 }
  const { avatar, held, left } = friend({ ...rod, line: 'playing', fish: 'shchuka' })
  let pinch
  avatar.root.traverse(o => { if (o.userData.torn) pinch = o })
  const reel = spot(held, -.02, .138, -.064)
  assert.ok(pinch.visible && Math.abs(spot(pinch).distanceTo(reel) - .031) < .015, `${spot(pinch).distanceTo(reel)}`)
  bends(left)
  friend({ ...rod, line: 'caught', fish: 'okun' }, avatar)
  assert.equal(pinch.visible, false)
  const { palm } = avatar.root.userData.tackle
  assert.ok(spot(palm).y > 1.05, `${spot(palm).y}`)
})

test('the phone screen and torch lamp face outwards and stay clear of the casing', async t => {
  canvas(t)
  const { phoneHand, torchHand } = await import('../src/busyModel.js')
  for (const [make, axis] of [[phoneHand, 'z'], [torchHand, 'y']]) {
    const hand = make(), model = hand.userData.item, other = make().userData.item
    model.updateWorldMatrix(true, true)
    const start = new T.Vector3()
    start[axis] = .3
    const sight = new T.Raycaster(start, start.clone().normalize().negate())
    const [hit] = sight.intersectObject(model)
    assert.ok(hit?.object.material.isMeshBasicMaterial, axis)
    if (make === torchHand) {
      assert.equal(hit.object, hand.userData.lens)
      assert.ok(Math.abs(hit.point.y - .0905) < .0001)
    }
    assert.notEqual(other.children[0], model.children[0])
    assert.equal(other.children[0].geometry, model.children[0].geometry)
    assert.equal(other.children[1].material, model.children[1].material)
  }
})
