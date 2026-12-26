import { test } from 'node:test'
import assert from 'node:assert/strict'
import { flocks } from '../src/birds.js'
import { dice, handful } from '../src/feedPlan.js'

const ground = (x, z) => 3 + .025 * x - .013 * z
const same = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} vs ${expected}`)
function field({ at = 12, ...options } = {}) {
  const s = { mode: 'walk', season: 3, weather: 'clear', timeOfDay: 'daytime', x: 0, z: 0, yaw: 0, pitch: .5, freshSnow: .58 }
  const snowDepth = () => s.freshSnow
  const top = snowDepth.surface = (x, z) => ground(x, z) + snowDepth()
  const life = flocks({
    spots: [{ kind: 'pigeon', id: 'square', x: 0, z: -at, count: 5, seed: .37 }],
    where: (x, z, kind) => (kind || Math.hypot(x, z) < 6) && 'square',
    water: () => null, ground, snowDepth, random: dice(42), ...options,
  })
  const step = () => life.step(s, 1 / 60)
  step()
  return { s, life, step, top }
}

test('pigeons walk and small birds hop on fresh snow, including when it settles under resting feet', () => {
  const kinds = ['crow', 'tit', 'bullfinch', 'sparrow', 'magpie']
  const beside = kinds.map((kind, i) => ({ id: kind, kinds: [kind], x: 4 * i - 8, z: -14, sides: [[4 * i - 8, -14]], count: 1, seed: .4 }))
  const { s, life, step, top } = field({ beside })
  const seen = new Set()
  let hopped = false, walked = false, rested = false
  for (let i = 0; i < 300; i++) {
    s.freshSnow -= .001
    step()
    for (const b of life.list) {
      seen.add(b.kind)
      same(b.floor, top(b.x, b.z))
      assert.ok(b.y >= b.floor && b.y - b.floor < .1)
      hopped ||= b.y > b.floor + .01
      walked ||= b.kind === 'pigeon' && b.speed > 0
      rested ||= !b.speed && b.y === b.floor
    }
  }
  assert.deepEqual(seen, new Set([...kinds, 'pigeon']))
  assert.ok(hopped && walked && rested)
  s.freshSnow = 0
  step()
  for (const b of life.list) same(b.floor, ground(b.x, b.z))
})

test('stationary feet follow the distant taper in reduced motion while the roof stays fixed', () => {
  const ledges = [{ id: 'roof', kind: 'pigeon', x: 0, z: -10, out: 0, ledge: [{ x: 0, y: 13, z: -10 }] }]
  const { s, life, step } = field({ reduced: true, ledges })
  const b = life.list.find(b => b.mode === 'stand'), roof = life.list.find(b => b.mode === 'perch')
  b.wait = 30
  for (let d = 26; d < 44; d += .2) {
    const y = b.y
    s.x = b.x
    s.z = b.z + d
    step()
    assert.ok(b.y <= y && y - b.y < .04, `at ${d}m, fell ${y - b.y}m`)
    assert.equal(roof.y, 13)
  }
  same(b.y, ground(b.x, b.z))
})

test('arriving pigeons land beside the seeds and peck on the same changing snow surface', () => {
  const { s, life, step, top } = field({ reduced: true })
  s.food = 'semechki'
  life.strew(handful(s, undefined, dice(23)), 4.25)
  assert.ok(life.grain.every(c => c.y === 4.25 && c.offer))
  const flying = new Set()
  let landed = false, pecked = false, seeds = false
  for (let i = 0; i < 720; i++) {
    s.freshSnow = .42 + .1 * Math.cos(i * .015)
    step()
    for (const c of life.grain) if (c.fall <= 0) {
      seeds = true
      same(c.y, top(c.x, c.z) + .006)
    }
    for (const b of life.list) {
      if (b.mode === 'fly') {
        flying.add(b)
        if (b.age > .9 * b.time) {
          same(b.floor, top(b.x, b.z))
          assert.ok(b.y > b.floor)
        }
      } else {
        landed ||= flying.has(b)
        pecked ||= !!b.bite
        same(b.floor, top(b.x, b.z))
        same(b.y, b.floor)
      }
    }
  }
  assert.ok(seeds && landed && pecked)
})

test('bread crumbs follow the crust, seeds in water keep the lake level', () => {
  const { s, life, step, top } = field({ at: 4, water: x => x > 0 ? { level: 2 } : null })
  s.food = 'borodinsky'
  life.strew(handful(s, undefined, dice(19)))
  let crumbs = false, wet = false
  for (let i = 0; i < 360; i++) {
    s.freshSnow -= .0005
    step()
    for (const c of life.grain) if (c.wet && c.fall <= 0) {
      wet = true
      same(c.y, 2.006)
    }
    for (const c of life.scraps) if (!c.wet && c.fall <= 0) {
      crumbs = true
      same(c.y, top(c.x, c.z) + .012)
    }
  }
  assert.ok(crumbs && wet)
})
