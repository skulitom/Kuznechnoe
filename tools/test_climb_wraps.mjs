import test from 'node:test'
import assert from 'node:assert/strict'
import { climbable } from '../src/climbable.js'
import { climbTrees } from '../src/climbTrees.js'
import { plantTree } from '../src/treePlacement.js'
import { drawnKinds } from '../src/treeKinds.js'
import { walker } from '../src/walk.js'

// A 20 m pine with a bare lower trunk. Use the real branches and supports
// so that another grip still needs a reachable hold to make progress.
function pine(grade, { rope = false, wet = false, reduced = true } = {}) {
  const base = [], events = []
  plantTree(base, 100, 10, 40, 20, false)
  const trees = climbTrees(new Float32Array(base), new Float32Array([drawnKinds.pine, .1, .9, .13]))
  const s = { x: 100, z: 41.6, yaw: 0, pitch: 0, season: 1, weather: wet ? 'rain' : 'clear', mode: 'walk', wrapGrade: grade }
  const ground = () => 10
  let frame = 0
  const player = walker({ roads: [], lakes: [], buildings: [] }, s, reduced, ground, ground, [], null, {
    round(x, z, visit) { if (Math.hypot(x - 100, z - 40) < 2) visit(100, 40, .43) },
    chance: () => .999,
    rock: {
      ...climbable([trees]), wet: () => +wet,
      ropes(x, y, z, add) {
        if (rope) for (let h = 10.2; h < 30; h += .35) if (h > y - 1 && h < y + 3.2) add(100, h, 40.35)
      },
      belay: { draws() {}, stop() {} },
      tell(kind) { events.push({ kind, frame, height: s.jump, arms: s.arms, left: player.gripsLeft }) },
    },
  })
  function step(back = -1, run = false, crouch = false) {
    frame++
    return player.step(1 / 60, 0, back, run, undefined, crouch)
  }
  for (let i = 0; i < 9; i++) step()
  player.jump()
  for (let i = 0; i < 120 && (!s.climb || s.jump < 1.6); i++) step()
  assert.ok(s.climb && s.jump >= 1.6)
  return { s, player, step, events }
}

test('each wrap catches one exhaustion on wet bark and buys time for more real holds', () => {
  const falls = []
  for (const grade of [0, 1, 2]) {
    const { s, player, step, events } = pine(grade, { wet: true })
    assert.equal(player.gripsLeft, grade)
    for (let i = 0; i < 1200 && s.climb; i++) step(-1, true)
    const grips = events.filter(e => e.kind === 'grip'), fall = events.at(-1)
    assert.equal(fall.kind, 'fall')
    assert.equal(player.gripsLeft, 0)
    assert.equal(grips.length, grade)
    for (const [i, grip] of grips.entries()) {
      assert.equal(grip.left, grade - i - 1)
      assert.equal(grip.arms, .24)
      assert.equal(grip.frame, falls[i].frame)
      assert.equal(grip.height, falls[i].height)
      const next = grips[i + 1] ?? fall
      assert.ok(next.frame - grip.frame > 60 && next.height > grip.height + 1)
    }
    falls.push(fall)
  }
})

test('using and refilling a grip both redraw, and resting in a tree does not replenish it', () => {
  const { s, player, step, events } = pine(1)
  s.arms = .00001
  assert.equal(step(), true)
  assert.equal(events.at(-1).kind, 'grip')
  assert.equal(player.gripsLeft, 0)
  // Even a complete recovery up the tree cannot refill a wrap.
  for (let i = 0; i < 390 && s.arms < 1; i++) step(0)
  assert.ok(s.climb && s.arms === 1)
  assert.equal(player.gripsLeft, 0)
  step(0, false, true)
  assert.ok(!s.climb && s.jump > 0)
  step(0)
  assert.equal(player.gripsLeft, 0)
  for (let i = 0; i < 120 && s.jump; i++) step(0)
  assert.equal(s.jump, 0)
  assert.equal(step(0), true)
  assert.equal(player.gripsLeft, 1)
})

test('after a short drop, partial strength on the ground is not a refill', () => {
  const { s, player, step } = pine(2)
  s.arms = .00001
  step()
  step(0, false, true)
  for (let i = 0; i < 120 && s.jump; i++) step(0)
  assert.equal(s.jump, 0)
  for (let i = 0; i < 90; i++) step(0)
  assert.ok(s.arms > .5 && s.arms < 1)
  assert.equal(player.gripsLeft, 1)
  for (let i = 0; i < 120 && s.arms < 1; i++) assert.equal(step(0), true)
  assert.equal(s.arms, 1)
  assert.equal(player.gripsLeft, 2)
})

test('normal rope rest and a belay both keep all the wraps', () => {
  const line = pine(2, { rope: true })
  line.s.arms = .00001
  line.step()
  assert.ok(line.s.climb.rope && line.s.climb.rest)
  assert.equal(line.events.at(-1).kind, 'hang')
  assert.equal(line.player.gripsLeft, 2)
  const tied = pine(2)
  tied.s.tied = { alone: 0 }
  tied.s.arms = .00001
  tied.step()
  assert.equal(tied.events.at(-1).kind, 'fall')
  assert.equal(tied.player.gripsLeft, 2)
})

test('wrapping up mid-walk works without changing leap requirements or a deliberate release', () => {
  const { s, player, step, events } = pine(0, { reduced: false })
  s.wrapGrade = 1
  assert.equal(player.gripsLeft, 1)
  s.arms = .11
  player.jump()
  assert.equal(events.at(-1).kind, 'weak')
  assert.ok(s.climb)
  s.arms = .00001
  step()
  s.wrapGrade = 2
  assert.equal(player.gripsLeft, 1)
  s.arms = .00001
  step(0, false, true)
  assert.ok(!s.climb && s.jump > 0)
  assert.equal(player.gripsLeft, 1)
})

test('missing and malformed grades give no rescue', () => {
  for (const grade of [undefined, -1, 1.5, 3, '2']) {
    const { s, player, step, events } = pine(grade)
    s.arms = .00001
    step()
    assert.equal(events.at(-1).kind, 'fall')
    assert.equal(player.gripsLeft, 0)
  }
})
