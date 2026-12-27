import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { gestureView } from '../src/gestureView.js'

function fixture() {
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
  const render = (time, active = true, allowed = true, overloaded = false) => {
    arm.visible = active
    draw(state, time, active, allowed, overloaded)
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
