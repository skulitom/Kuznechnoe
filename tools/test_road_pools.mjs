import test from 'node:test'
import assert from 'node:assert/strict'
import { atmosphere, outdoorMaterials } from '../src/atmosphere.js'
import { maxRings, standingPools } from '../src/standingPools.js'
import { itemReactions } from '../src/disturbance.js'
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

test('the splash follows the waterline even without ripples and never reaches a floor above', () => {
  const season = { value: { z: 0 } }, pools = standingPools(season)
  pools.add(() => 0, (x, z) => [x, z], 1, .4, .06)
  const middle = { x: 0, y: 0, z: 0 }
  assert.ok(pools.wet(middle, false))
  assert.ok(!pools.wet({ ...middle, y: 2 }, true))
  assert.ok(!pools.wet({ ...middle, z: .62 }, true))
  assert.ok(Array.from({ length: 101 }, (_, i) => ({ ...middle, x: i / 100 }))
    .some(at => pools.wet(at, true) && !pools.wet(at, false)))
  assert.equal(pools.ringCount.value, 0)
  const splashes = []
  const impacts = itemReactions({ puddles: pools }, undefined, (at, hard) => splashes.push(hard))
  impacts.landing({ k: 'ball' }, middle, .2)
  impacts.landing({ k: 'ball', w: true }, middle, .25)
  season.value.z = 1
  assert.ok(!pools.wet(middle, true))
  impacts.landing({ k: 'ball' }, middle, .3)
  assert.deepEqual(splashes, [.2])
})

test('a wet foot or a thrown object sends travelling rings across the same draped hollow', () => {
  const season = { value: { z: 0 } }, sky = { season, overcast: {} }
  const pools = standingPools(season)
  const { material } = standingWater(H, sky, kit.pools.slice(0, 6))
  const market = standingWater(H, sky, kit.pools.slice(6))
  assert.equal(pools.sites.length, kit.pools.length)
  assert.equal(material.uniforms.rings, market.material.uniforms.rings)
  const { ringCount, rings } = material.uniforms
  for (const [i, p] of pools.sites.entries()) {
    assert.ok(Math.abs(Math.hypot(p.dx, p.dz) - 1) < 1e-6)
    const [x, z] = kit.pools[i].spot(.65 * p.long, 0)
    assert.ok(pools.ripple({ x, z, y: H(x, z) }))
    assert.ok(!pools.ripple({ x: p.x + 2 * p.wide * p.dz, z: p.z - 2 * p.wide * p.dx }))
    assert.ok(!pools.ripple({ x, z, y: H(x, z) + 3 }))
    assert.ok(ringCount.value <= maxRings)
  }
  pools.step(.6, true)
  const { x, y, z } = pools.sites[0]
  // Even a soft landing too quiet to disturb wildlife ripples the water.
  itemReactions({ puddles: pools }).landing({ k: 'ball' }, { x, y, z }, .1)
  assert.equal(ringCount.value, maxRings)
  pools.step(.5, true)
  assert.equal(ringCount.value, 1)
  assert.deepEqual(rings.value[0].toArray().slice(0, 3), [x, z, .5])
  assert.ok(pools.step(.5, true))
  assert.equal(ringCount.value, 0)
  assert.ok(!pools.step(.2, true))
  pools.ripple({ x, y, z })
  pools.step(.1, false)
  assert.equal(ringCount.value, 0)
  season.value.z = 1
  assert.ok(!pools.ripple({ x, y, z }))
})
