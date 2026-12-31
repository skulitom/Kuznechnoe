import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pickupTime } from '../src/carryMotion.js'
import { gestureView, roomForBite } from '../src/gestureView.js'

function fixture(hasSnack) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 1.6, .12, 6000)
  const ambient = new T.HemisphereLight(), sun = new T.DirectionalLight()
  scene.add(camera, ambient, sun)
  scene.fog = new T.FogExp2()
  const arm = new T.Group()
  camera.add(arm)
  const state = { weather: 'clear', season: 0, timeOfDay: 'daytime', flashlight: false }
  const renderer = {
    info: { autoReset: true, render: { triangles: 0 } },
    domElement: Object.assign(new T.EventDispatcher(), { width: 704, height: 396 }),
    cost: 2100000,
    render(view, eye) {
      assert.equal(eye, camera)
      if (this.info.autoReset) this.info.render.triangles = 0
      if (view === scene) {
        scene.updateMatrixWorld()
        this.info.render.triangles += this.cost
        passes.push(arm.visible && camera.visible ? 'together' : 'street')
      } else {
        assert.ok(camera.visible)
        assert.equal(camera.parent, scene)
        assert.equal(view.fog, scene.fog)
        assert.deepEqual(view.children, [ambient, sun, camera])
        assert.equal(view.background, this.saved)
        this.info.render.triangles += 100
        passes.push(arm.visible ? 'arm' : 'lower')
      }
    },
    copyFramebufferToTexture(texture) {
      assert.ok(texture.isFramebufferTexture)
      assert.equal(texture.image.width, this.domElement.width)
      this.saved = texture
      passes.push('save')
    },
  }
  const { draw } = gestureView(renderer, scene, camera, ambient, sun), passes = []
  const render = (time, active = true, allowed = true, overloaded = false, bite = 0, lift) => {
    arm.visible = active || !!bite
    draw(state, time, active, allowed, overloaded, bite, hasSnack, lift)
    assert.ok(renderer.info.autoReset)
    return passes.splice(0)
  }
  return { render, state, camera, renderer }
}

test('a stationary arm can use a recent dense view, then the world catches up', () => {
  const { render, renderer } = fixture()
  assert.deepEqual(render(0, false), ['street', 'save'])
  assert.deepEqual(render(.2), ['arm'])
  assert.equal(renderer.info.render.triangles, 100)
  assert.deepEqual(render(.7), ['street', 'save', 'arm'])
  assert.equal(renderer.info.render.triangles, renderer.cost + 100, 'profile includes both passes')
  assert.deepEqual(render(.72), ['arm'])
  assert.deepEqual(render(.75, false), ['street', 'save'])
})

test('steps, turns, lens, sky, flashlight and resizing cannot reuse an old gesture background', () => {
  const { render, camera, state, renderer } = fixture()
  render(0, false)
  for (const change of [
    () => camera.position.x++,
    () => camera.rotation.y += .02,
    () => { camera.fov = 60; camera.updateProjectionMatrix() },
    () => state.weather = 'overcast',
    () => state.timeOfDay = 'night',
    () => state.flashlight = true,
    () => state.season++,
    () => renderer.domElement.width++,
  ]) {
    const old = renderer.saved
    let released = false
    old.addEventListener('dispose', () => { released = true })
    change()
    assert.deepEqual(render(.15), ['street', 'save', 'arm'])
    assert.equal(released, old !== renderer.saved)
    assert.deepEqual(render(.2), ['arm'])
  }
})

test('light scenes, other players and carried objects stay out of saved pictures', () => {
  const { render, camera, renderer } = fixture()
  assert.deepEqual(render(0, false, false), ['street'])
  assert.deepEqual(render(.1, true, false), ['together'])
  const prop = new T.Group()
  camera.add(prop)
  assert.deepEqual(render(.2, false), ['street'])
  assert.deepEqual(render(.25), ['together'])
  prop.visible = false
  assert.deepEqual(render(.3, false), ['street', 'save'])
  assert.deepEqual(render(.35), ['arm'])
  assert.deepEqual(render(.4, true, false), ['together'])
  renderer.cost = 1000
  assert.deepEqual(render(.5), ['together'])
  assert.deepEqual(render(.6), ['together'])
})

test('context restoration and changes to player vision discard the old scene', () => {
  const { render, renderer, state } = fixture()
  render(0, false)
  assert.deepEqual(render(.1), ['arm'])
  renderer.domElement.dispatchEvent({ type: 'webglcontextrestored' })
  assert.deepEqual(render(.2), ['together'])
  assert.deepEqual(render(.3), ['street', 'save', 'arm'])
  state.nightVision = 1
  assert.deepEqual(render(.35), ['together'])
  state.nightVision = 0
  assert.deepEqual(render(.4), ['together'])
  state.shocked = true
  assert.deepEqual(render(.5), ['together'])
})

test('warming a hand samples one pixel and restores its visibility and viewport', () => {
  const camera = new T.PerspectiveCamera(), scene = new T.Scene()
  const lights = [new T.HemisphereLight(), new T.DirectionalLight()]
  const hand = new T.Mesh(new T.BoxGeometry(), new T.MeshLambertMaterial())
  hand.visible = false
  camera.add(hand)
  scene.add(camera, ...lights)
  const viewport = new T.Vector4(10, 10, 320, 180), original = viewport.clone()
  let sample, disposed = false, draws = 0
  const renderer = {
    domElement: {}, shadowMap: {}, getPixelRatio: () => 1,
    getViewport: v => v.copy(viewport), getScissor() {}, getScissorTest() { return false },
    setViewport(x, ...rest) { if (x.isVector4) viewport.copy(x); else viewport.set(x, ...rest) },
    setScissor() {}, setScissorTest() {}, getRenderTarget: () => null, setRenderTarget() {},
    copyFramebufferToTexture(texture) {
      sample = texture
      assert.equal(sample.image.width, 1)
      sample.addEventListener('dispose', () => { disposed = true })
    },
    render(view) {
      assert.equal(view.background, sample)
      assert.deepEqual(view.children, [...lights, hand])
      assert.ok(hand.visible)
      assert.equal(viewport.z, 1.01)
      draws++
    },
  }
  Array.from(gestureView(renderer, scene, camera, ...lights).warm([hand]))
  assert.equal(draws, 1)
  assert.ok(disposed)
  assert.equal(hand.visible, false)
  assert.equal(hand.parent, camera)
  assert.ok(viewport.equals(original))
})

test('an overloaded stationary view can finish a gesture without hiding movement or delaying the next update', () => {
  const { camera, render } = fixture()
  const gesture = (time, active = true) => render(time, active, true, true)
  gesture(0, false)
  assert.deepEqual(gesture(.8), ['arm'])
  assert.deepEqual(gesture(.9, false), ['lower'])
  assert.deepEqual(gesture(1, false), ['street', 'save'])
  assert.deepEqual(gesture(1.3), ['arm'])
  camera.position.z++
  assert.deepEqual(gesture(1.4, false), ['street', 'save'])
  assert.deepEqual(gesture(1.8), ['arm'])
  assert.deepEqual(gesture(3), ['street', 'save', 'arm'])
})

test('a settled street can supply the first lift without copying each passing view', () => {
  let checks = 0
  const { render, state, camera, renderer } = fixture(() => ++checks)
  renderer.cost = 550000
  state.mealAge = Infinity
  const lift = time => render(time, false, true, false, 1)
  for (let i = 0; i < 4; i++) {
    camera.rotation.y += .12
    assert.deepEqual(render(i / 10, false), ['street'])
  }
  assert.equal(checks, 0)
  assert.deepEqual(render(.4, false), ['street', 'save'])
  assert.equal(checks, 1)
  assert.deepEqual(lift(.46), ['arm'])
  assert.deepEqual(lift(.54), ['street', 'save', 'arm'], 'holding keeps the street up to date')
  assert.deepEqual(render(.6, false), ['street'])
  assert.deepEqual(render(.7, false), ['street', 'save'])
  camera.position.x++
  assert.deepEqual(lift(.71), ['street', 'save', 'arm'])
  render(.8, false)
  render(.9, false)
  assert.deepEqual(lift(1.2), ['street', 'save', 'arm'], 'do not reuse a stale street')
  render(1.3, false)
  render(1.4, false)
  render(1.45, false, false)
  assert.deepEqual(lift(1.5), ['street', 'save', 'arm'], 'a change of scene cancels the clean view')
})

test('a snack can come into view after the first lift frame without drawing the town again', () => {
  const { render, renderer, state, camera } = fixture(() => true)
  renderer.cost = 550000
  state.mealAge = Infinity
  render(0, false)
  render(.1, false)
  const raise = (time, lift) => render(time, false, true, true, 1, lift)
  assert.deepEqual(raise(.16, .03), ['arm'])
  assert.deepEqual(raise(.24, .11), ['arm'])
  assert.deepEqual(raise(.39, .26), ['arm'], 'the hand can enter after 280 ms')
  assert.deepEqual(raise(.45, .32), ['arm'])
  assert.deepEqual(raise(.49, pickupTime), ['street', 'save', 'arm'], 'when settled the street stays live')
  camera.rotation.y += .01
  assert.deepEqual(raise(.53, .04), ['street', 'save', 'arm'], 'every turn updates the view')
  state.flashlight = true
  assert.deepEqual(raise(.55, .06), ['street', 'save', 'arm'])
  assert.deepEqual(raise(1.12, .15), ['street', 'save', 'arm'], 'use no picture older than the gesture limit')
  state.mealAge = -.2
  assert.deepEqual(raise(1.41, .32), ['street', 'save', 'arm'], 'the wrapper restores the 280 ms limit')
})

test('a light street needs no copy for a snack that is no longer in the bag', () => {
  let packed = true
  const { render, renderer } = fixture(() => packed)
  renderer.cost = 550000
  render(0, false)
  assert.deepEqual(render(.1, false), ['street', 'save'])
  packed = false
  assert.deepEqual(render(.2, false), ['street'])
  assert.deepEqual(render(.22, false, true, false, 1), ['street', 'save', 'arm'])
})

test('holding a snack refreshes the street and opening it can use that picture immediately', () => {
  const { render, state, camera, renderer } = fixture()
  renderer.cost = 550000
  assert.deepEqual(render(0, false), ['street'])
  const show = (time, hands = 1, allowed = true) => render(time, false, allowed, false, hands)
  state.mealAge = Infinity
  assert.deepEqual(show(.1), ['street', 'save', 'arm'])
  assert.deepEqual(show(.12), ['street', 'save', 'arm'])
  const other = new T.Group()
  camera.add(other)
  state.mealAge = -.3
  assert.deepEqual(show(.14, 2), ['arm'])
  other.visible = false
  state.mealAge = .4
  assert.deepEqual(show(.16), ['arm'])
  camera.rotation.x -= .006
  assert.deepEqual(show(.18), ['street', 'save', 'arm'])
  assert.deepEqual(show(.23), ['arm'])
  assert.deepEqual(show(.45), ['arm'])
  assert.deepEqual(render(.47, false, true, true, 1), ['street', 'save', 'arm'], 'refresh after 280 ms even on an overloaded street')
  assert.deepEqual(show(.53), ['arm'])
  assert.deepEqual(show(.55, 1, false), ['together'])
  assert.deepEqual(show(.6), ['street', 'save', 'arm'])
  other.visible = true
  assert.deepEqual(show(.63), ['together'], 'an unexpected extra object keeps scene depth')
  other.visible = false
  assert.deepEqual(show(.65), ['street', 'save', 'arm'])
  assert.deepEqual(render(.67, true, true, false, 1), ['together'], 'a competing gesture keeps the full view')
  assert.deepEqual(render(.68, false), ['street'])
})

test('a wall in front of either hand keeps the hands and town in the same depth buffer', () => {
  const s = { x: 2, z: 3, yaw: 0 }
  const points = []
  const player = { blockedAt: (...p) => { points.push(p); return false } }
  assert.ok(!roomForBite(s, undefined, 8))
  assert.ok(roomForBite(s, player, 8))
  assert.deepEqual(points, [[2, 2.45, 7.65], [2.33, 2.45, 7.65], [1.67, 2.45, 7.65]])
  s.yaw = Math.PI / 2
  for (const z of [3, 2.67, 3.33]) {
    player.blockedAt = (a, b) => Math.abs(a - 1.45) < .01 && Math.abs(b - z) < .01
    assert.ok(!roomForBite(s, player, 8))
  }
  player.blockedAt = () => false
  assert.ok(roomForBite(s, player, 8))
  for (const change of [{ seat: {} }, { climb: {} }, { bob: -.01 }, { jump: .1 }, { skyShift: true }])
    assert.ok(!roomForBite({ ...s, ...change }, player, 8))
})
