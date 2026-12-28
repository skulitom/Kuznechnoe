import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { advanceKitchen, kitchenPickup, kitchenStores, slide, swing } from '../src/kitchenStore.js'

const near = (value, expected) => assert.ok(Math.abs(value - expected) < .0002, `${value} vs ${expected}`)

test('the cherry fronts follow the moving drawer and hinge, and the contents can be seen and removed', t => {
  // Only the product labels need canvas here. Use the actual pack geometries,
  // cupboard fronts and furniture to test sightlines from inside the flat.
  const saved = { document: globalThis.document, Path2D: globalThis.Path2D }
  const paint = new Proxy({}, { get: () => () => ({ width: 20, addColorStop() {} }) })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  globalThis.Path2D = class {}
  t.after(() => Object.assign(globalThis, saved))
  const flat = new T.Group(), show = apartment(flat, () => new T.Texture())
  const state = { season: 1, windows: {} }, visible = []
  const draw = () => {
    show(state)
    flat.updateMatrixWorld(true)
    visible.length = 0
    flat.traverseVisible(mesh => { if (mesh.isMesh) visible.push(mesh) })
  }
  function aim(from, to, reach = 2) {
    const origin = new T.Vector3(...from), ray = new T.Raycaster(origin, new T.Vector3(...to).sub(origin).normalize(), 0, reach)
    const hit = ray.intersectObjects(visible, false)[0]
    assert.ok(hit, `no surface from ${from} to ${to}`)
    return hit
  }

  // A ray through the carton hits the same top at the same height as before.
  // Taking it reveals the floor while the tied recycling bag stays put.
  const down = x => aim([x, 1.7, 3.39], [x, 0, 3.39]).point.y
  draw()
  near(down(1.23), .2)
  for (const y of [1.62, 1.1]) for (const [x, d] of [[1.48, 4.18], [1.7, 4.55]]) {
    const hit = aim([x, y, d], [1.23, .1, 3.39])
    assert.ok(hit.point.y >= .1 && hit.point.y <= .201)
  }
  assert.ok(aim([1.85, 1.62, 4.05], [1.23, .1, 3.39]).point.y > .5)
  const bag = down(1.1)
  assert.ok(bag > .24)
  state.cartonTaken = true
  draw()
  assert.ok(down(1.23) < .025)
  near(down(1.1), bag)
  state.cartonTaken = false
  draw()
  near(down(1.23), .2)

  for (const store of kitchenStores) {
    const { at, open, taken, d, hinge } = store
    function front(fraction) {
      draw()
      const a = hinge ? swing * fraction : 0, c = Math.cos(a), s = Math.sin(a)
      const x = .6595 + (hinge ? s * (d - hinge) + (c - 1) * .0005 : slide * fraction)
      const z = hinge ? -hinge - c * (d - hinge) + s * .0005 : -d
      const y = store.y - .038
      const hit = aim([x + .23 * c, y, z + .23 * s], [x, y, z])
      near(hit.point.x, x)
      near(hit.point.z, z)
    }
    front(0)
    state[open] = true
    advanceKitchen(state, .1)
    const partial = state[at]
    front(partial)
    state[open] = false
    advanceKitchen(state, .05)
    front(partial / 2)
    state[open] = true
    advanceKitchen(state, .01, true)
    front(1)

    const [x, y] = kitchenPickup(store), target = [x, y, -d]
    const look = () => aim([1.53, 1.77, 4.15], target)
    const item = look()
    const close = aim([1.35, 1.6, -d], target)
    assert.equal(item.object.material.userData.cabin, true)
    assert.ok(hinge ? item.point.x > x : item.point.y > .717, store.item)
    if (hinge) {
      // Shut the top drawer for a clear look into the cupboard. The carton
      // stays on the shelf while its door swings clear.
      assert.ok(item.object.material.map?.isCanvasTexture)
      state[at] = .9
      draw()
      near(look().point.x, item.point.x)
      state[at] = 1
    } else {
      const vertical = offset => aim([x - offset, 1.1, -d], [x - offset, y, -d])
      const lifted = vertical(0)
      assert.ok(lifted.point.y > .717)
      state[at] = .75
      draw()
      near(vertical(slide / 4).point.y, lifted.point.y)
      state[at] = 1
    }
    state[taken] = true
    draw()
    assert.ok(look().distance > item.distance, store.item)
    assert.ok(!visible.includes(item.object))
    assert.ok(!visible.includes(close.object))
    state[open] = false
    advanceKitchen(state, .01, true)
    front(0)
    state[open] = true
    advanceKitchen(state, .01, true)
    front(1)
    assert.ok(look().distance > item.distance)
    state[open] = false
    advanceKitchen(state, .01, true)
  }
  // The neighbouring arched door under the other drawer stays put.
  draw()
  near(aim([1.4, .4, 3.666], [0, .4, 3.666]).point.x, .6595)
})
