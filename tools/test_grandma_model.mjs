import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Group, MeshLambertMaterial, Vector3 } from 'three'
import { strandModel } from '../src/strandModel.js'
import { wool } from '../src/returnKnot.js'
import { catModel } from '../src/catModel.js'
import { albumCats } from '../src/cats.js'
import { grandmaStops } from '../src/grandmaPaths.js'
import { grandmaModel } from '../src/grandmaModel.js'

const acts = ['idle', 'wave', 'knit', 'stir', 'watch', 'listen', 'offer', 'point', 'mend', 'shush', 'stroke']

// Hidden work and kitchen utensils must not contribute to her reach.
function meshes(model, pose) {
  model.pose(pose)
  model.root.updateMatrixWorld(true)
  const list = []
  model.root.traverseVisible(m => { if (m.isMesh) list.push(m) })
  return list
}

function bounds(list) {
  const box = new Box3()
  for (const m of list) box.union(new Box3().setFromObject(m, true))
  return box
}

function snapshot(list) {
  return list.map(m => [m.geometry.id, ...m.matrixWorld.elements])
}

test('Grandma waves to her right, points ahead and puts each prop away', () => {
  const model = grandmaModel(), rest = meshes(model), before = snapshot(rest)
  const poses = {}
  for (const act of acts) {
    const list = meshes(model, { act })
    const box = poses[act] = bounds(list)
    assert.ok(Math.abs(box.min.y) < .001)
    assert.ok(box.max.y > (act === 'stroke' ? 1.35 : 1.55) && box.max.y < 1.7)
    assert.ok(list.length <= 16)
    assert.ok(list.reduce((count, m) => count + m.geometry.index.count / 3, 0) < 20000)
    assert.deepEqual(snapshot(meshes(model)), before)
  }
  assert.ok(poses.wave.min.x < poses.idle.min.x - .12)
  assert.ok(poses.point.max.z > poses.idle.max.z + .3)
  assert.ok(poses.listen.min.x < poses.idle.min.x - .06)
  assert.ok(poses.knit.max.z > poses.idle.max.z + .1)
  assert.ok(poses.mend.max.z > poses.idle.max.z + .1)
})

test('the toast raises a level glass, assistance offers a bandage, and the spoon circles the pan', () => {
  const model = grandmaModel(), rest = new Set(meshes(model))
  function prop(act, options) {
    const extra = meshes(model, { act, ...options }).filter(m => !rest.has(m))
    assert.equal(extra.length, 1)
    return extra[0]
  }
  const tea = prop('offer', { progress: 0 }), before = tea.matrixWorld.clone()
  assert.equal(prop('offer', { progress: .5 }), tea)
  assert.ok(tea.position.y > before.elements[13] + .1)
  assert.ok(tea.position.z > before.elements[14] + .08)
  assert.ok(new Vector3(0, 1, 0).applyQuaternion(tea.quaternion).y > .99)
  assert.notEqual(prop('offer', { cup: false }).geometry, tea.geometry)
  for (let i = 0; i < 8; i++) {
    const spoon = prop('stir', { time: i * Math.PI / 16 })
    const tip = new Vector3(0, -.166, .067).applyMatrix4(spoon.matrixWorld)
    const radius = Math.hypot(tip.x + .094, tip.z - .533)
    assert.ok(Math.abs(radius - .04) < .001 && Math.abs(tip.y - .976) < .001)
  }
})

test('Grandma bends at the waist to stroke Nyusha on her bed and stands back up', () => {
  const g = grandmaStops.cat, cat = albumCats.find(c => c.name === 'Nyusha')
  const model = grandmaModel(), body = new Group(), point = new Vector3()
  model.root.position.set(g.x, g.y, g.z)
  model.root.rotation.y = g.yaw
  body.position.set(cat.x, cat.y, cat.z)
  body.rotation.y = cat.heading
  const animate = catModel(body, cat.coat, new MeshLambertMaterial(), cat.name)
  const rest = new Map(meshes(model).map(m => [m, m.geometry]))
  const hand = meshes(model, { act: 'point' }).find(m => m.geometry !== rest.get(m))
  const heights = [], reach = []
  for (let i = 0; i <= 24; i++) {
    const progress = i / 24, time = 6 * progress
    const list = meshes(model, { act: 'stroke', progress, time, tilt: .42 })
    heights.push(bounds(list).max.y)
    if (i < 4 || i > 20) continue
    animate(time, 0, .19, 1, progress * 12 * Math.PI, 0, 0, 0)
    const head = body.getObjectByName('face').getWorldPosition(new Vector3())
    const { position } = hand.geometry.attributes
    let distance = Infinity
    for (let j = 0; j < position.count; j++) {
      point.fromBufferAttribute(position, j).applyMatrix4(hand.matrixWorld)
      distance = Math.min(distance, point.distanceTo(head))
    }
    // Her fingers should graze the cat's 88 mm crown, even as the head lifts.
    assert.ok(Math.abs(distance - .088) < .007)
    reach.push(hand.position.z)
  }
  assert.ok(Math.max(...reach) - Math.min(...reach) > .04)
  assert.ok(heights[0] - heights[12] > .1 && heights[24] - heights[12] > .1)
  assert.equal(hand.geometry, rest.get(hand))
})

test('the yard hook and basket both carry the two loops with the pale end cut short', () => {
  const model = grandmaModel(), rest = meshes(model)
  const willow = meshes(model, { basket: true }).find(m => !rest.includes(m))
  const hook = strandModel('hook').children[0], point = new Vector3(), tint = new Color()
  function extent(mesh, thread) {
    const { color, position } = mesh.geometry.attributes, bounds = new Box3()
    for (let i = 0; i < color.count; i++) {
      if (tint.fromBufferAttribute(color, i).getHex() === thread) bounds.expandByPoint(point.fromBufferAttribute(position, i))
    }
    return bounds
  }
  for (const handle of [hook, willow]) {
    const [red, pale] = wool.map(thread => extent(handle, thread))
    assert.ok(red.max.x - red.min.x > .026 && pale.max.x - pale.min.x > .026)
    assert.ok(red.intersectsBox(pale) && red.min.y < pale.min.y - .009)
    assert.ok(handle === hook ? red.min.z < -.035 : red.max.z > .132)
  }
})

test('the russula leaves the ground in her hand and rides home in the swinging basket', () => {
  const model = grandmaModel(), rest = meshes(model), before = snapshot(rest)
  const palm = rest.find(m => Math.abs(m.position.x - .114) < .001)
  const basket = meshes(model, { basket: true }).find(m => !rest.includes(m))
  const cap = meshes(model, { basket: true, picked: true }).find(m => !rest.includes(m) && m !== basket)
  const gather = progress => meshes(model, { act: 'gather', basket: true, progress })
  const still = { act: 'gather', basket: true, reduced: true }
  assert.ok(!meshes(model, still).includes(cap))
  assert.ok(meshes(model, { ...still, picked: true }).includes(cap))
  assert.ok(!gather(.49).includes(cap))
  const low = gather(.5)
  assert.ok(low.includes(cap))
  assert.ok(cap.position.distanceTo(new Vector3(0, .01356, .46908)) < .002)
  assert.ok(bounds(low).max.y < .9)
  assert.ok(low.length <= 16)
  assert.ok(low.reduce((count, m) => count + m.geometry.index.count / 3, 0) < 20000)
  gather(.78)
  assert.ok(cap.position.y > basket.position.y)
  gather(.91)
  const inside = basket.worldToLocal(cap.position.clone())
  assert.ok(inside.y < -.15 && inside.y > -.25 && Math.hypot(inside.x, inside.z) < .08)
  for (let i = 0; i < 8; i++) {
    const list = meshes(model, { basket: true, picked: true, walk: 1, stride: i * Math.PI / 4 })
    assert.ok(list.includes(basket) && list.includes(cap))
    assert.ok(basket.position.distanceTo(new Vector3(0, .058, -.031).applyMatrix4(palm.matrixWorld)) < .001)
    assert.ok(basket.worldToLocal(cap.position.clone()).distanceTo(inside) < .001)
  }
  assert.deepEqual(snapshot(meshes(model)), before)
})

test('one slipper stays grounded and her waist clears the kitchen between the table and cooker', () => {
  const model = grandmaModel(), p = new Vector3()
  let reach = 0, waist = 0, hem = 0
  for (let i = 0; i < 24; i++) {
    const list = meshes(model, { walk: 1, stride: i * Math.PI / 12, time: i / 8 })
    const box = bounds(list)
    assert.ok(Math.abs(box.min.y) < .001)
    for (const m of list) {
      const { position } = m.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        p.fromBufferAttribute(position, j).applyMatrix4(m.matrixWorld)
        if (p.y < .12) reach = Math.max(reach, p.z)
        if (p.y < .47) hem = Math.max(hem, Math.abs(p.x))
        if (p.y > .71 && p.y < .92) waist = Math.max(waist, Math.hypot(p.x, p.z))
      }
    }
  }
  assert.ok(reach > .31 && reach < .34)
  assert.ok(hem < .25 && waist < .218)
})

test('the joint meshes share shapes but keep independent poses and room light', () => {
  const a = grandmaModel(), b = grandmaModel()
  const one = meshes(a), two = meshes(b), before = snapshot(two)
  assert.ok(one.every((m, i) => m.geometry === two[i].geometry))
  assert.notEqual(one[0].material, two[0].material)
  assert.notDeepEqual(snapshot(meshes(a, { turn: -.5, tilt: .2 })), before)
  assert.deepEqual(snapshot(two), before)
})

test('speech opens the smile and lowers the chin without moving the upper face', () => {
  const face = speaking => meshes(grandmaModel(), { act: 'wave', speaking }).find(m => m.morphTargetInfluences)
  const silent = face(0), quiet = face(.5), head = face(1)
  const rest = new Vector3(), half = new Vector3(), open = new Vector3()
  let lift = 0, drop = 0, chin = 0
  for (let i = 0; i < head.geometry.attributes.position.count; i++) {
    silent.getVertexPosition(i, rest)
    head.getVertexPosition(i, open)
    if (rest.y > -.065) assert.ok(rest.equals(open))
    if (rest.y < -.155) chin = Math.max(chin, rest.y - open.y)
    if (Math.abs(rest.x) > .001 || rest.z < .149 || Math.abs(rest.y + .086) > .01) continue
    lift = Math.max(lift, open.y - rest.y)
    drop = Math.max(drop, rest.y - open.y)
    quiet.getVertexPosition(i, half)
    assert.ok(half.distanceTo(rest.lerp(open, .5)) < 1e-6)
  }
  assert.ok(lift > .001 && lift < .005)
  assert.ok(drop > .01 && drop < .02)
  assert.ok(chin > .005 && chin < drop)
})

test('speech is bounded and the smile resets during silence, sleep and reduced motion', () => {
  const model = grandmaModel(), head = meshes(model).find(m => m.morphTargetInfluences)
  for (const pose of [{}, { speaking: -1 }, { speaking: 1, reduced: true }, { act: 'sleep', progress: 1, speaking: 1 }]) {
    model.pose({ speaking: 1.2 })
    assert.equal(head.morphTargetInfluences[0], 1)
    model.pose(pose)
    assert.equal(head.morphTargetInfluences[0], 0)
  }
})

test('reduced motion keeps the gestures readable without idle or repetitive movement', () => {
  const model = grandmaModel(), gestures = new Set()
  for (const act of [...acts, 'gather']) {
    const pose = { act, reduced: true, walk: act === 'idle' ? 1 : 0 }
    const still = snapshot(meshes(model, pose))
    assert.deepEqual(snapshot(meshes(model, { ...pose, stride: 1.2, time: 3.84, progress: .04 })), still)
    gestures.add(JSON.stringify(still))
  }
  assert.equal(gestures.size, acts.length + 1)
})

test('sit by the pillow, swing both legs clear of Nyusha and get up with glasses and slippers back on', () => {
  const g = grandmaStops.quilt, cat = albumCats.find(c => c.name === 'Nyusha')
  const body = new Group(), point = new Vector3(), occupied = []
  body.position.set(cat.x - g.x, cat.y - g.y, cat.z - g.z).applyAxisAngle(new Vector3(0, 1, 0), -g.yaw)
  body.rotation.y = cat.heading - g.yaw
  const animate = catModel(body, cat.coat, new MeshLambertMaterial(), cat.name)
  // Keep both the sitting and sleeping cat clear of Grandma's feet and the quilt.
  for (const lie of [0, 1]) {
    animate(0, 0, 0, 0, 0, 0, 0, 0, 1, 0, { lie, sleep: lie, wash: 0, stretch: 0, tail: 0, mouth: 0, run: 0 })
    body.updateMatrixWorld(true)
    body.traverseVisible(m => {
      if (m.isMesh && !m.material.transparent) occupied.push(new Box3().setFromObject(m, true))
    })
  }
  const model = grandmaModel(), rest = snapshot(meshes(model))
  for (let i = 0; i <= 40; i++) {
    const list = meshes(model, { act: 'sleep', progress: i / 40 })
    const box = bounds(list)
    assert.ok(Math.abs(box.min.y) < .001 && box.max.y < 1.65)
    assert.ok(list.length <= 16)
    assert.ok(list.reduce((count, m) => count + m.geometry.index.count / 3, 0) < 20000)
    for (const m of list) {
      const here = new Box3().setFromObject(m, true)
      const nearby = occupied.filter(part => part.intersectsBox(here))
      if (!nearby.length) continue
      const { position } = m.geometry.attributes
      for (let j = 0; j < position.count; j++) {
        point.fromBufferAttribute(position, j).applyMatrix4(m.matrixWorld)
        assert.ok(!nearby.some(part => part.containsPoint(point)), 'overlap at step ' + i)
      }
    }
    // The quilt reaches the foot of the bed and stays inside its frame.
    if (i === 40) {
      assert.ok(box.max.y < 1.1 && box.max.x > 1.4 && box.max.x < 1.62 && box.min.z > -1.5)
      const head = list.find(m => m.children.length)
      const p = head.getWorldPosition(new Vector3())
      assert.ok(p.x < 0 && p.x > -.21 && p.y > .81 && p.y < .93 && p.z < -1)
    }
  }
  const nap = time => snapshot(meshes(model, { act: 'sleep', progress: 1, time }))
  assert.notDeepEqual(nap(1), nap(4))
  assert.deepEqual(nap(0), snapshot(meshes(model, { act: 'sleep', progress: .4, reduced: true, time: 5 })))
  assert.deepEqual(snapshot(meshes(model)), rest)
})

test('her palm supports the slice, each bitten edge reaches her smile, and she puts her hand down empty', () => {
  const model = grandmaModel(), idle = meshes(model), before = snapshot(idle)
  const face = idle.find(m => m.morphTargetInfluences), body = new Set(idle)
  const at = (progress, extra) => meshes(model, { act: 'taste', progress, time: progress * 5.6, ...extra })
  const slice = pose => pose.filter(m => !body.has(m))
  assert.equal(slice(at(0)).length, 0)
  const receive = at(.1), piece = bounds(slice(receive))
  const hand = receive.find(m => body.has(m) && m.position.z > .4)
  assert.ok(hand)
  const top = bounds([hand])
  assert.ok(top.intersectsBox(piece) && piece.max.y > top.min.y)
  let last = Infinity
  for (const t of [.28, .51, .74]) {
    const pose = at(t - .018, { turn: -.45, tilt: -.07 })
    const bite = bounds(slice(pose))
    const mouth = new Vector3(0, -.089, .15).applyMatrix4(face.matrixWorld)
    assert.ok(bite.distanceToPoint(mouth) < .014)
    assert.ok(face.morphTargetInfluences[0] > .85)
    assert.ok(bite.max.z - bite.min.z < last)
    last = bite.max.z - bite.min.z
  }
  assert.equal(slice(at(.82)).length, 0)
  assert.deepEqual(snapshot(at(.1, { reduced: true })), snapshot(at(.75, { reduced: true })))
  assert.deepEqual(snapshot(meshes(model)), before)
})

test('the teaspoon circles inside her own glass, touches the rim and goes away before a toast', () => {
  const model = grandmaModel(), idle = new Set(meshes(model))
  const props = pose => meshes(model, pose).filter(m => !idle.has(m))
  const [glass] = props({ act: 'offer' })
  const spoon = props({ act: 'spoon' }).find(m => m !== glass)
  const radius = () => Math.hypot(glass.position.x - spoon.position.x, glass.position.z - spoon.position.z)
  const hand = new Vector3()
  for (const tap of [0, .5, 1]) for (let i = 0; i < 21; i++) {
    const pose = meshes(model, { act: 'spoon', time: i / 10, tap })
    assert.ok(pose.includes(glass) && pose.includes(spoon))
    assert.ok(radius() <= .03 && (tap !== 1 || radius() > .028))
    hand.copy(spoon.position)
    assert.ok(pose.some(m => idle.has(m) && bounds([m]).containsPoint(hand)))
  }
  assert.deepEqual(props({ act: 'offer' }), [glass])
  assert.equal(glass.rotation.y, 0)
  assert.equal(props({ act: 'wave' }).length, 0)
  assert.deepEqual(snapshot(props({ act: 'spoon', time: 5, tap: 1, reduced: true })),
    snapshot(props({ act: 'spoon', time: 6, tap: 0, reduced: true })))
})
