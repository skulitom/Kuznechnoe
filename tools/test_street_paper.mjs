import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { roadIndex } from '../src/roads.js'
import { streetPaper } from '../src/streetPaper.js'

const ground = (x, z) => 10 + .08 * x + .14 * z
const walker = { x: 0, z: 10, yaw: 0, mode: 'walk', weather: 'clear' }
function paper(rows, roofed = () => false) {
  const scene = new T.Scene()
  const step = streetPaper(scene, { roads: roadIndex(rows), floor: ground, terrain: ground, roofed })
  const mesh = scene.getObjectByName('windblown paper')
  function location() {
    const matrix = new T.Matrix4()
    mesh.getMatrixAt(0, matrix)
    return new T.Vector3().setFromMatrixPosition(matrix)
  }
  return { step, mesh, location }
}
const street = [[[0, -20], [0, 20]], 6, false]

test('handbills rise, tumble across the actual road grade and settle beyond the opposite kerb', () => {
  const { step, location, mesh } = paper([street])
  const flight = []
  for (let i = 0; i < 240; i++) {
    step(.05, walker)
    if (mesh.visible) flight.push(location())
  }
  assert.ok(flight[0].x < -3 && flight.at(-1).x > 3)
  assert.ok(flight.every(p => p.y > ground(p.x, p.z) + .12))
  assert.ok(flight.some(p => p.y > ground(p.x, p.z) + .6))
  assert.ok(!mesh.visible && !step(.1, walker))
})

test('the scraps stay clear of houses, paths and snow, and stop drawing on a warp or map change', () => {
  for (const event of [paper([street], () => true), paper([[street[0], 2, false]]), paper([[street[0], 6, true]])]) {
    assert.ok(!event.step(3, walker))
  }
  for (const stop of [{ mode: 'map' }, { weather: 'snow' }, { x: 100 }]) {
    const { step, mesh } = paper([street])
    for (let i = 0; i < 70; i++) step(.05, { ...walker, weather: 'thunderstorm' })
    assert.ok(mesh.visible && mesh.count > 1)
    step(.1, { ...walker, ...stop })
    assert.ok(!mesh.visible)
  }
})

test('wind catches loose scraps along Molodyozhnaya', () => {
  const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url), 'utf8'))
  const { step, mesh } = paper(town.roads)
  for (let i = 0; i < 70; i++) step(.05, { ...walker, x: 966.55, z: -183.92, yaw: -.37 })
  assert.ok(mesh.visible)
})
