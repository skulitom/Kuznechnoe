import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { washing, parked, racks } from '../src/neighbourhood.js'
import { washingLines } from '../src/stationGardens.js'
import { readHeights } from './townData.mjs'
import { sampler } from '../src/landscape.js'

const H = sampler(readHeights())
const dry = { x: 977, z: 1093.8, weather: 'clear', timeOfDay: 'daytime', season: 1 }

test('washing hangs from the sloping cables and the wind moves only the free cloth', () => {
  for (const still of [false, true]) {
    const scene = new T.Scene(), draw = washing(scene, H, still)
    assert.equal(draw(dry, 0), !still)
    const p = scene.children[0].geometry.attributes.position, first = p.array.slice()
    draw(dry, 2)
    const [a, b] = washingLines[0], span = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let i = 0; i < p.count; i += 13) {
      const t = p.getX(i) / span
      assert.ok(Math.abs(p.getY(i) - (2.08 + (H(...b) - H(...a)) * t - .24 * Math.min(t, 1 - t))) < .001)
      assert.ok(p.getZ(i) === 0)
    }
    if (still) assert.deepEqual(p.array, first)
    else assert.notDeepEqual(p.array, first)
    for (const more of [{ x: -30 }, { season: 3 }, { timeOfDay: 'night' }, { weather: 'rain' }, { weather: 'snow' }]) {
      draw({ ...dry, ...more }, 3)
      assert.ok(scene.children.every(m => !m.visible))
    }
  }
})

test('bicycles change between visits to the shop but stay parked when watched', () => {
  const scene = new T.Scene(), draw = parked(scene, H), visible = () => scene.children.map(m => m.visible)
  const shop = { ...dry, x: racks[0][0], z: racks[0][1] }
  draw(shop, 0)
  const first = visible()
  assert.ok(first.some(Boolean))
  draw(shop, 150)
  assert.deepEqual(visible(), first)
  draw(dry, 150)
  assert.ok(!visible().some(Boolean))
  draw(shop, 150)
  assert.notDeepEqual(visible(), first)
  draw(dry, 150)
  draw({ ...shop, season: 3 }, 150)
  assert.ok(!visible().some(Boolean))
  for (const mesh of scene.children) {
    mesh.geometry.computeBoundingBox()
    const size = mesh.geometry.boundingBox.getSize(new T.Vector3())
    assert.ok(size.x > 1.65 && size.y > 1 && size.z > .5)
  }
})
