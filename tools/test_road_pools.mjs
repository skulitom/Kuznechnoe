import test from 'node:test'
import assert from 'node:assert/strict'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { standingWater } from '../src/hike.js'
import { molodyozhnayaRoad } from '../src/molodyozhnayaStreet.js'
import { molodyozhnaya, route, roadWidth, puddles as ruts, spot } from '../src/molodyozhnayaPlan.js'
import { yubileynayaRoad } from '../src/yubileynayaStreet.js'
import { yubileynaya, puddles as gutter, spot as market } from '../src/yubileynayaPlan.js'
import { sampler } from '../src/paving.js'
import { readHeights } from './townData.mjs'

const H = sampler(readHeights())
const batch = () => ({ vertices: [], index: [], colours: [], uv: [] })
const kit = { H, strip() {}, gravel: batch(), asphalt: batch(), roads: batch(), pools: [] }
molodyozhnayaRoad(route, molodyozhnaya, roadWidth, kit)
yubileynayaRoad(yubileynaya, kit)

test('the six muddy hollows and five market pools share the positions of their damp rims', () => {
  const positions = [...ruts.map(([s, off]) => spot(s, off)), ...gutter.map(([s, off]) => market(s, off))]
  assert.equal(kit.pools.length, positions.length)
  for (const [i, pool] of kit.pools.entries()) {
    assert.deepEqual(pool.spot(0, 0), positions[i])
    assert.ok(Math.abs(pool.lift - (i < ruts.length ? .069 : .11)) < 1e-6)
  }
})

test('the water follows terrain folds between vertices and the weather reaches its shader', () => {
  const climate = atmosphere()
  for (const pool of kit.pools) {
    const { geometry, material } = standingWater(H, { season: {}, overcast: {} }, [pool])
    const { position, uv } = geometry.attributes
    assert.ok(position.count > 3 && position.count === uv.count)
    const index = geometry.index.array
    for (let i = 0; i < index.length; i += 3) {
      const mean = key => (position[key](index[i]) + position[key](index[i + 1]) + position[key](index[i + 2])) / 3
      const x = mean('getX'), y = mean('getY'), z = mean('getZ')
      assert.ok(Math.abs(y - H(x, z) - pool.lift) < .0001, [x, y, z])
    }
    outdoorMaterials(climate).prepare(material)
    const shader = { uniforms: {}, vertexShader: material.vertexShader, fragmentShader: material.fragmentShader }
    material.onBeforeCompile(shader)
    assert.equal(shader.uniforms.air, climate.air)
    assert.ok(shader.fragmentShader.includes('uniform vec4 air'))
  }
})
