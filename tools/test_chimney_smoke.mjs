import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { chimneySmoke, stoveWeather } from '../src/chimneySmoke.js'

const winter = { season: 3, weather: 'clear', timeOfDay: 'evening' }
const summer = { ...winter, season: 1, timeOfDay: 'daytime' }

test('on cold mornings warm air leaves an apartment vent and fades above it', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(75, 1, .1, 500)
  const draw = chimneySmoke(scene, [], false, [{ x: 0, y: 15, z: -32, dx: -1, dz: 0 }])
  const { geometry } = scene.children[0], { spot, tint } = geometry.attributes
  const morning = { ...winter, timeOfDay: 'morning' }
  assert.ok(draw(camera, morning, 0))
  const cloud = geometry.instanceCount
  assert.ok(cloud > 10)
  for (let i = 0; i < cloud; i++) {
    assert.ok(spot.getX(i) < 0 && spot.getY(i) > 15 && spot.getY(i) < 18)
    assert.ok(tint.getW(i) <= .3)
  }
  for (const state of [winter, { ...morning, season: 1 }, { ...morning, weather: 'rain' }]) {
    assert.ok(!draw(camera, state, 1))
    assert.equal(geometry.instanceCount, 0)
  }
})

test('more fires burn in the cold and a storm blows the smoke downwind', () => {
  const sky = (weather, time = 0) => stoveWeather({ ...summer, weather }, time)
  assert.ok(stoveWeather(winter, 0).burning > sky('clear').burning + .5)
  assert.equal(sky('snow').cold, 1)
  assert.ok(sky('mist').wind < sky('clear').wind && sky('rain').wind > sky('clear').wind)
  assert.ok(sky('thunderstorm').wind > sky('rain').wind)
  assert.notEqual(sky('clear').wind, sky('clear', 15).wind)
})

test('one batch for nearby flues, steady with reduced motion and gone out of view', () => {
  const flues = Array.from({ length: 24 }, (_, i) => ({ x: i - 12, y: 7, z: -28 }))
  const camera = new T.PerspectiveCamera(75, 1, .1, 800)
  for (const still of [false, true]) {
    camera.position.set(0, 1, 0)
    const scene = new T.Scene(), draw = chimneySmoke(scene, flues, still)
    assert.equal(scene.children.length, 1)
    const mesh = scene.children[0], { geometry } = mesh, { spot, tint } = geometry.attributes
    assert.equal(draw(camera, winter, 0), !still)
    const first = spot.array.slice(), count = geometry.instanceCount
    assert.ok(mesh.visible && count > 200)
    for (let i = 0; i < count; i++) {
      assert.ok(spot.getY(i) >= 7 && spot.getW(i) > 0)
      assert.ok(tint.getW(i) > 0 && tint.getW(i) < .4)
    }
    draw(camera, winter, 2)
    if (still) assert.deepEqual(spot.array, first)
    else assert.notDeepEqual(spot.array, first)
    draw(camera, summer, 2)
    assert.ok(geometry.instanceCount < count / 2)
    for (const z of [-64, 300]) {
      camera.position.z = z
      assert.equal(draw(camera, winter, 2), false)
      assert.ok(!mesh.visible && geometry.instanceCount === 0)
    }
  }
})
