// Slippery ice on the lakes, the streams and the hockey rink.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { centralFloor, iceLevel, onRink, rinkPoint } from '../src/centralPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { roadIndex } from '../src/roads.js'
import { snowPlay } from '../src/snowPlay.js'
import { channels } from '../src/streams.js'
import { trailWalker } from '../src/trailWalker.js'
import { position, readPosition } from '../src/walkParty.js'
import { oldWest, westward } from '../src/hikePlan.js'
import { bounds, walker } from '../src/walk.js'

const { hypot } = Math
const lake = [5, [[-200, -200], [200, -200], [200, 200], [-200, 200]], []]
function skater({ season = 3, x = 0, reduced = true, nature } = {}) {
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, season }
  const w = walker({ buildings: [], lakes: nature ? [] : [lake] }, s, reduced, () => 5, () => 5, [], undefined, nature)
  const pace = () => hypot(w.velocity().x, w.velocity().z)
  // How far and how long the walker goes on without a step.
  const coast = () => {
    const from = [s.x, s.z]
    let time = 0
    while (pace() && time < 20) { w.step(1 / 60, 0, 0, false); time += 1 / 60 }
    return { time, far: hypot(s.x - from[0], s.z - from[1]) }
  }
  return { s, w, pace, coast }
}
const ashore = { frozen: () => -Infinity, brush: () => 0 }

test('ice takes a while to get going on and slides on after the last step', () => {
  for (const [run, top, slide] of [[false, 3.8, [1.5, 3]], [true, 8, [6, 10]]]) {
    const ice = skater(), ground = skater({ nature: ashore })
    for (const { w } of [ice, ground]) w.step(.25, 0, -1, run)
    assert.ok(ground.pace() > .98 * top && ice.pace() < .4 * top)
    for (const { w } of [ice, ground]) w.step(5, 0, -1, run)
    assert.ok(Math.abs(ice.pace() - top) < .02, 'the same pace in the end')
    const slid = ice.coast(), stopped = ground.coast()
    assert.ok(stopped.far < .5 && slid.far > slide[0] && slid.far < slide[1], `${slid.far}`)
    assert.ok(slid.time > .8 && slid.time < 3, 'and then it does stop')
    assert.equal(ice.w.step(1 / 60, 0, 0, false), false, 'nothing left to draw')
  }
})

test('turning on ice swings wide', () => {
  const ice = skater(), ground = skater({ nature: ashore })
  for (const { w } of [ice, ground]) {
    w.step(4, 0, -1, true)
    w.step(.5, 1, 0, true)
  }
  assert.ok(Math.abs(ground.w.velocity().z) < .01 && ice.w.velocity().z < -4, 'still going the old way')
  ice.w.step(3, 1, 0, true)
  assert.ok(Math.abs(ice.w.velocity().z) < .02 && ice.w.velocity().x > 7.9)
})

test('a jump is no way to brake, and the shore is', () => {
  const { s, w, pace } = skater()
  w.step(4, 0, -1, true)
  w.jump()
  w.step(.3, 0, 1, true)
  assert.ok(s.jump > 0 && w.velocity().z < -5, 'nothing to push against in the air')
  // Off the edge of the lake the boots hold at once.
  Object.assign(s, { x: 0, z: -199.5 })
  w.step(1, 0, -1, true)
  assert.ok(s.z < -201 && !s.onIce)
  w.step(.3, 0, 0, false)
  assert.ok(pace() < .1)
})

test('only winter ice slides, on the water and not on a bridge over it', () => {
  const wet = skater({ season: 1 })
  wet.w.step(2, 0, -1, false)
  wet.w.step(1, 0, 0, false)
  assert.ok(wet.pace() < .02 && !wet.w.sliding, 'water holds a swimmer')
  const stream = { frozen: x => Math.abs(x) < 1 ? 5.3 : -Infinity, brush: () => 0 }
  const { s, w } = skater({ nature: stream })
  assert.equal(w.surface(0, 0), 5.3, 'on top of the ice, not on the bed under it')
  assert.equal(w.snowGround(0, 0), 5.3)
  assert.equal(w.surface(3, 0), 5)
  w.step(2, 0, -1, false)
  w.step(.1, 0, 0, false)
  assert.ok(w.sliding && !s.onIce)
  s.season = 1
  assert.equal(w.surface(0, 0), 5)
  const bridge = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 3 }
  const over = walker({ buildings: [], lakes: [] }, bridge, true, () => 6, () => 6, [], undefined, stream)
  over.step(2, 0, -1, false)
  over.step(.4, 0, 0, false)
  assert.ok(!over.sliding && hypot(over.velocity().x, over.velocity().z) < .01)
})

test('feet rest while sliding: no steps, no footprints, no walking friend', t => {
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  globalThis.Path2D ??= class { constructor() { return pen } }
  t.after(() => { delete globalThis.document })
  const { s, w } = skater({ reduced: false }), steps = []
  w.step(3, 0, -1, false, () => steps.push(1))
  assert.ok(steps.length > 3 && !w.sliding)
  const taken = steps.length, bob = s.bob
  w.step(.5, 0, 0, false, () => steps.push(1))
  assert.ok(w.sliding && steps.length === taken && Math.abs(s.bob) <= Math.abs(bob))
  const pose = position({ ...s, crouch: 0, immersion: 0 }, w)
  assert.equal(pose.sliding, true)
  assert.deepEqual(readPosition(JSON.stringify(pose)), pose)
  assert.equal(readPosition(JSON.stringify({ ...pose, sliding: 'yes' })).sliding, undefined)

  const prints = sliding => {
    const play = snowPlay(s, { surface: () => 5, snowGround: () => 5, sliding })
    for (let i = 0; i < 30; i++) {
      s.z -= .1
      play.step(1 / 60, [])
    }
    return play.prints.length
  }
  assert.equal(prints(true), 0)
  assert.ok(prints(false) > 1)

  const legs = sliding => {
    const avatar = trailWalker(false), seen = []
    for (let i = 0; i < 40; i++) {
      avatar.update({ ...pose, z: -.06 * i, sliding }, 1 / 60)
      const parts = []
      avatar.root.traverse(o => parts.push(o.rotation.x))
      seen.push(parts)
    }
    return Math.max(...seen[39].map((_, k) => Math.max(...seen.slice(20).map(p => p[k])) - Math.min(...seen.slice(20).map(p => p[k]))))
  }
  assert.ok(legs(undefined) > .3 && legs(true) < .05, `${legs(undefined)} ${legs(true)}`)
})

test('the hockey rink and the streams of the town freeze over', () => {
  const town = eastMap(JSON.parse(readFileSync('public/geo/town.json')))
  const bytes = readFileSync('public/geo/height.bin')
  const H = sampler(new Int16Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)))
  const roads = roadIndex(town.roads), streams = channels(town, H, roads)
  const floor = (x, z) => streams.floor(x, z, centralFloor(x, z, H(x, z)))
  const s = { mode: 'walk', yaw: 0, pitch: 0, season: 3 }
  const w = walker(town, s, true, floor, H, [], undefined, { frozen: streams.frozen, brush: () => 0 })
  const glides = ([x, z], heading = 0) => {
    Object.assign(s, { x, z, yaw: heading })
    w.reset()
    w.step(.4, 0, -1, false)
    w.step(.25, 0, 0, false)
    return w.sliding
  }
  assert.ok(onRink(...rinkPoint(0, 0)) && !onRink(...rinkPoint(0, 16)) && !onRink(...rinkPoint(23, 14)))
  assert.equal(w.surface(...rinkPoint(5, 3)), iceLevel)
  assert.ok(glides(rinkPoint(0, 0)))
  s.season = 1
  assert.ok(!glides(rinkPoint(0, 0)), 'asphalt in summer')
  s.season = 3
  let seen = 0, slid = 0
  for (const { pts } of streams.lines) for (let i = 6; i < pts.length - 6; i += 40) {
    const { x, z, y, w: half, dir } = pts[i]
    if (half < 1 || x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south || (x < oldWest && !westward(x, z)) || w.waterAt(x, z) || roads.blocked(x, z, null, 3)) continue
    seen++
    s.season = 1
    const bed = w.surface(x, z)
    s.season = 3
    const top = w.surface(x, z)
    assert.ok(top >= y - .001 && top >= bed, `${x} ${z}`)
    if (top < y + .01 && glides([x, z], -dir - Math.PI / 2)) slid++
  }
  assert.ok(seen > 60 && slid > .95 * seen, `${slid} of ${seen}`)
})
