import test from 'node:test'
import assert from 'node:assert/strict'
import { shopErrands } from '../src/shopErrands.js'
import { shopPoint, shopLocal, yardTree } from '../src/shopPlan.js'
import { doorX, swingSunDoors, inSunShop } from '../src/sunPlan.js'
import { doorWatch } from '../src/doorAudio.js'
import { homeHeard } from '../src/homeSounds.js'
import { visitor } from './land.mjs'

function outside(timeOfDay = 'daytime', rate = 20) {
  const { s, player } = visitor(...shopPoint(10, 12))
  s.timeOfDay = timeOfDay
  const ctx = { surface: player.surface, others: [], clear: () => true, bag: { greeted: id => met.has(id), greet: id => met.add(id) },
    ambience: { chat: (_, take) => chat.push(take), forage() {}, nearby: cue => sounds.add(cue.surface) } }
  const chat = [], sounds = new Set(), met = new Set(), doors = doorWatch(), opening = [], dt = 1 / rate
  const scene = shopErrands()
  const run = (seconds, watch) => {
    for (let i = 0; i < seconds * rate; i++) {
      swingSunDoors(s, dt, false)
      scene.step(s, dt, ctx)
      opening.push(...doors(s))
      watch?.(scene.people, i * dt)
    }
  }
  return { scene, ctx, s, run, player, chat, sounds, met, opening }
}

test('the whole round, including both sides of the swinging doors, is walkable', () => {
  for (const when of ['morning', 'daytime']) {
    const { scene, s, run, player, chat, sounds, opening } = outside(when)
    const previous = {}, shopped = new Set()
    run(121, people => {
      for (const { id, x, y, z, loaded } of people) {
        const [u, w] = shopLocal(x, z)
        const pos = [id, u, w].join(' ')
        assert.ok(!player.start(x, z, 0).error, pos)
        assert.ok(!yardTree.some(([a, b]) => Math.hypot(a - u, b - w) < .52), pos)
        if (Math.abs(w) < .94 && Math.abs(u - doorX) < .5) assert.ok(s.sunSwing > .95)
        if (previous[id]) {
          const [a, h, b] = previous[id]
          assert.ok(Math.hypot(x - a, z - b) < .08 && Math.abs(y - h) < .1, pos)
        }
        previous[id] = [x, y, z]
        if (loaded && inSunShop(x, z)) shopped.add(id)
        if (loaded) assert.ok(shopped.has(id))
      }
      if (people.length === 2) assert.ok(Math.hypot(people[0].x - people[1].x, people[0].z - people[1].z) > .95)
    })
    assert.deepEqual([...shopped], [when === 'morning' ? 'vera' : 'tamara'])
    assert.ok(scene.people.every(p => p.action === 'home'))
    assert.deepEqual(chat, when === 'morning' ? [] : [0, 1, 2])
    assert.ok(sounds.has('tile') && sounds.has('gravel'))
    assert.equal(opening.length, when === 'morning' ? 6 : 3)
    for (const event of opening) assert.equal(event.from.x, shopPoint(doorX, 0)[0])
    assert.ok(!s.sunOpen && !s.sunSwing)
  }
})

test('the walker has priority on the step and can leave the shop open', () => {
  const { s, run, scene } = outside('evening')
  ;[s.x, s.z] = shopPoint(doorX, 1.5)
  run(20)
  assert.equal(scene.people[0].action, 'door')
  assert.ok(!s.sunSwing)
  s.sunOpen = true
  ;[s.x, s.z] = shopPoint(10, 10)
  run(10)
  assert.ok(s.sunOpen && s.sunSwing === 1 && !s.sunPassing)
  assert.equal(scene.people[0].action, 'chat')
  s.mode = 'aerial'
  run(1)
  assert.equal(scene.people.length, 0)
})

test('V introduces a facing walker and a familiar face gets the first wave next time', () => {
  const { s, met, scene, run, ctx } = outside()
  run(20)
  const [p] = scene.people
  const look = () => {
    s.x = p.x - 4 * Math.sin(p.yaw)
    s.z = p.z - 4 * Math.cos(p.yaw)
    s.yaw = p.yaw + Math.PI
  }
  look()
  ctx.clear = () => false
  s.wave = {}
  run(1)
  assert.equal(met.size, 0)
  s.wave = null
  ctx.clear = () => true
  run(1)
  assert.equal(p.wave, 0)
  s.wave = {}
  run(1)
  assert.equal(p.wave, 1)
  assert.ok(met.has('tamara'))
  const again = outside()
  again.ctx.bag = ctx.bag
  Object.assign(again.s, { x: s.x, z: s.z, yaw: s.yaw })
  let greeted = false
  again.run(27, ([t]) => { greeted ||= t.wave > .95 })
  assert.ok(greeted)
})

test('weather, hour and weekday change who is out and how long people talk', () => {
  for (const [time, weather] of [['night', 'clear'], ['morning', 'thunderstorm']]) {
    const t = outside(time)
    t.s.weather = weather
    t.run(1)
    assert.ok(!t.scene.people.length)
  }
  for (const day of [0, 2]) {
    const t = outside()
    t.ctx.day = day
    t.run(36)
    assert.equal(t.scene.people[0].action === 'chat', !day)
  }
  const t = outside('morning')
  t.s.weather = 'rain'
  t.run(25)
  assert.ok(!t.scene.dish)
  const event = { kind: 'murmur', yard: true, rate: 1, site: [5, 0] }
  const a = homeHeard(event, { x: 1, z: 0, yaw: 0 })
  assert.ok(a.level > 0 && a.pan > 0)
  assert.equal(homeHeard(event, { x: 22, z: 0, yaw: 0 }), undefined)
})

test('a guest sees Vera stop at the birch without offering a second meal to the host’s cat', () => {
  const { ctx, run, scene } = outside('morning')
  ctx.led = true
  let stopped = false
  run(20, ([vera]) => {
    if (vera.action === 'feed') stopped = true
    assert.equal(vera.feed, 0)
    assert.ok(!scene.dish)
  })
  assert.ok(stopped && scene.people[0].path > 0)
})

test('boots rest on the drawn gravel and ignore obstacles well above the ground', () => {
  for (const lift of [.083, .38]) {
    const { ctx, run, scene } = outside('daytime')
    let casts = 0
    ctx.drawn = (x, y) => { casts++; return y + lift }
    run(24)
    for (const p of scene.people) {
      assert.ok(Math.abs(p.y - ctx.surface(p.x, p.z) - (lift < .16 ? lift : 0)) < .001)
    }
    assert.ok(casts < 24 * 12)
  }
})
