import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'

// A pen that remembers what it wrote.
let written = [], drawn = 0
const paint = new Proxy({}, {
  get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? text => ({ width: 8 * text.length }) : k === 'fillText' ? text => written.push(String(text)) : k === 'clearRect' ? () => { drawn++ } : () => {},
  set: () => true,
})
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
globalThis.Path2D = class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
globalThis.innerHeight = 800
globalThis.innerWidth = 1280
const { clearness, friendTag } = await import('../src/tags.js')
const { trailWalker } = await import('../src/trailWalker.js')
const { blockedByVisitor } = await import('../src/television.js')
const { skipStill } = await import('../src/stillScene.js')

const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }
function friend(pose = {}, slot = 1) {
  const avatar = trailWalker(true), tag = friendTag(slot, avatar, true), scene = new T.Scene()
  scene.add(avatar.root)
  const step = (more = {}, how) => {
    avatar.update({ ...still, ...pose, ...more }, .05, slot, null, false, null, 0, null, Infinity, null, 0, null, 40)
    return tag.step(.05, how)
  }
  for (let i = 0; i < 40; i++) step()
  return { avatar, tag, step, scene, sprites: avatar.root.children.filter(o => o.isSprite) }
}
// What the picture asks of a sprite right before it is drawn.
function photograph(sprite, eye, { fov = 73, target = null } = {}) {
  const camera = new T.PerspectiveCamera(fov, innerWidth / innerHeight, .05, 900)
  camera.position.copy(eye)
  camera.updateMatrixWorld()
  sprite.onBeforeRender({ getRenderTarget: () => target }, null, camera)
  const at = new T.Vector3().setFromMatrixPosition(sprite.matrixWorld)
  // The shader multiplies the size with the distance along the view, so it stays the same on the screen.
  const pixels = i => new T.Vector3().setFromMatrixColumn(sprite.matrixWorld, i).length() * camera.projectionMatrix.elements[5] * innerHeight / 2
  return { at, metres: at.distanceTo(eye), width: pixels(0), height: pixels(1), clear: sprite.material.opacity }
}

test('a tag has the number and the name, and is drawn anew only when the name changes', () => {
  written = []
  const { tag, step } = friend({}, 2)
  assert.deepEqual(written, ['3'], 'just the number while there is no name')
  written = []
  tag.rename('Маша')
  assert.deepEqual(written, ['Маша', '3'])
  written = []
  tag.rename('Маша')
  for (let i = 0; i < 60; i++) step({ x: i * .1 })
  assert.deepEqual(written, [])
  tag.rename('')
  assert.deepEqual(written, ['3'])
})

test('a tag is readable from six metres to a hundred and twenty, and further through binoculars', () => {
  assert.equal(clearness(2.5), 0)
  assert.ok(clearness(4.5) > .1 && clearness(4.5) < .9)
  for (const metres of [6, 20, 60, 120]) assert.equal(clearness(metres), 1, `${metres} m`)
  assert.equal(clearness(200), 0)
  assert.equal(clearness(500, 7), 1)
  const { sprites: [plate], avatar } = friend({ x: 0, z: -40 })
  for (const far of [10, 40, 110]) {
    const { clear, height, width } = photograph(plate, new T.Vector3(0, 1.77, far - 40))
    assert.equal(clear, 1)
    assert.ok(Math.abs(height - 24) < .01 && Math.abs(width - 206) < .01, `${height} at ${far} m`)
  }
  assert.ok(photograph(plate, new T.Vector3(0, 1.77, -37.6)).clear < .05, 'one sees who it is')
  assert.ok(avatar.root.visible)
})

test('a tag hangs clear of the head, also for somebody straight below', () => {
  const { sprites: [plate], avatar } = friend({ y: 12, z: -6 })
  const head = avatar.head.getWorldPosition(new T.Vector3()), eye = new T.Vector3(0, 1.77, 0), { at } = photograph(plate, eye)
  // Everything solid of the friend is farther away than the plate, along the same line of sight.
  const ray = new T.Raycaster(eye, at.clone().sub(eye).normalize()), figure = ray.intersectObject(avatar.root).filter(hit => hit.object.visible)
  for (const hit of figure) assert.ok(hit.distance > at.distanceTo(eye), `${hit.distance} ${at.distanceTo(eye)}`)
  assert.ok(at.distanceTo(eye) < head.distanceTo(eye))
  const level = friend({ z: -9 }), seen = photograph(level.sprites[0], eye)
  const top = new T.Box3().setFromObject(level.avatar.head).max.y
  const angle = (y, z) => Math.atan2(y - eye.y, -z)
  assert.ok(angle(seen.at.y, seen.at.z) > angle(top, -9), 'above the hat')
})

test('a friend with a tag walks along with it', () => {
  // The scene of the town passes over whatever looks as if it had been put in place already.
  const { avatar, scene, step, sprites: [plate] } = friend({ z: -8 })
  scene.matrixAutoUpdate = false
  skipStill(scene)
  const at = new T.Vector3()
  for (let i = 0; i < 120; i++) {
    step({ x: i * .07 })
    scene.updateMatrixWorld()
    for (const part of [avatar.view.body, avatar.limbs[0].foot]) {
      const off = at.setFromMatrixPosition(part.matrixWorld).x - avatar.root.position.x
      assert.ok(Math.abs(off) < .9, `${off.toFixed(2)} m behind in frame ${i}`)
    }
  }
  assert.ok(avatar.root.position.x > 7)
  const seen = photograph(plate, new T.Vector3(avatar.root.position.x, 1.77, 4))
  assert.ok(Math.abs(seen.at.x - avatar.root.position.x) < .3)
})

test('a tag is left out of lakes and out of the way of a pointing finger', () => {
  const { sprites: [plate] } = friend({ z: -20 })
  assert.ok(photograph(plate, new T.Vector3(0, 1.77, 0), { target: {} }).height === 0)
})

test('somebody who hides has no tag and no words over the head', () => {
  const { tag, step, avatar } = friend({ z: -12 })
  // The picture is drawn anew for that, also where nothing else moves.
  assert.deepEqual([step(), step({}, { gone: true }), step({}, { gone: true }), step(), step()], [false, true, false, true, false])
  tag.say(['Не ищите меня'])
  const sprites = () => avatar.root.children.filter(o => o.isSprite)
  step()
  assert.deepEqual(sprites().map(o => o.visible), [true, true])
  for (let i = 0; i < 20; i++) step({}, { gone: true })
  assert.deepEqual(sprites().map(o => o.visible), [false, false])
  step()
  assert.deepEqual(sprites().map(o => o.visible), [true, true])
})

test('words come and go over the head, and the picture rests in between', () => {
  const { tag, step, avatar } = friend({ z: -12 })
  assert.equal(step(), false)
  written = []
  tag.say(['Скинь верёвку!'])
  assert.deepEqual(written, ['Скинь верёвку!'])
  let frames = 0
  while (step()) frames++
  assert.ok(frames >= 2 && frames < 8)
  assert.equal(step(), false, 'nothing to draw while they just hang there')
  // A second sentence goes below the first.
  written = []
  tag.say(['Скинь верёвку!', 'Скорее, '.repeat(9).trim()])
  assert.equal(written[0], 'Скинь верёвку!')
  assert.ok(written.length > 2, 'long words wrap')
  const words = avatar.root.children.filter(o => o.isSprite)[1], eye = new T.Vector3(0, 1.77, 0)
  assert.equal(photograph(words, eye).clear, 1)
  tag.say([])
  assert.equal(step(), true)
  while (step()) {}
  assert.equal(words.visible, false)
  // Up close there is no plate for the words to stand on.
  const lifted = words.center.y
  words.visible = true
  photograph(words, new T.Vector3(0, 1.77, -10))
  assert.ok(words.center.y > lifted)
})

test('a tag does not stand between somebody and the television', () => {
  const { avatar, scene, tag, step } = friend({ x: 0, y: 0, z: 0 })
  tag.say(['Что смотрим?'])
  step()
  scene.updateMatrixWorld(true)
  const camera = new T.PerspectiveCamera(73, 1.6, .05, 900)
  camera.position.set(0, 1.5, 4)
  // Through the friend's chest, and well over their head, where the tag hangs.
  assert.equal(blockedByVisitor(camera, [avatar.root], { spots: [new T.Vector3(0, .9, -2)] }), true)
  assert.equal(blockedByVisitor(camera, [avatar.root], { spots: [new T.Vector3(0, 2.7, -2)] }), false)
})
