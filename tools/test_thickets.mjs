// Bushes that hold a walker back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hold, spread, thickets } from '../src/thickets.js'
import { walker } from '../src/walk.js'

const { hypot } = Math
// Bushes from wall to wall between z -4 and -10.
const hedge = height => {
  const rows = []
  for (let x = -4; x <= 4; x += .8) for (let z = -10; z <= -4; z += .8) rows.push(x, z, height)
  return rows
}
function cross(rows, { run = false, crouch = false, seconds = 3, z = -7, jump = false } = {}) {
  const s = { mode: 'walk', x: 0, z, yaw: 0, pitch: 0, season: 1 }
  const w = walker({ buildings: [], lakes: [] }, s, true, () => 0, () => 0, [], undefined, { brush: thickets(rows), frozen: () => -Infinity })
  w.step(.4, 0, -1, run, null, crouch)
  if (jump) w.jump()
  const from = s.z
  w.step(seconds, 0, -1, run, null, crouch)
  return { pace: (from - s.z) / seconds, s, w }
}

test('thick bushes slow every way of walking, and nobody gets stuck', () => {
  for (const [how, open] of [[{}, 3.8], [{ run: true }, 8], [{ crouch: true }, 1.85]]) {
    const free = cross([], { ...how, seconds: 1 }).pace, held = cross(hedge(2), { ...how, seconds: 1 }).pace
    assert.ok(Math.abs(free - open) < .1)
    assert.ok(held < .45 * open && held > .4, `${JSON.stringify(how)} ${held}`)
  }
  assert.ok(cross(hedge(2), { run: true, seconds: 1 }).pace > cross(hedge(2), { seconds: 1 }).pace, 'hurrying still helps')
  const out = cross(hedge(2), { z: 0, seconds: 14 })
  assert.ok(out.s.z < -11 && hypot(out.w.velocity().x, out.w.velocity().z) > 3.7, 'free again behind them')
})

test('the footfall hears only the bushes tall enough to touch the walker', () => {
  for (const height of [.45, 2]) {
    const { w } = cross(hedge(height), { z: 0, seconds: .1 })
    const contacts = []
    w.step(14, 0, -1, false, (pace, landing, brush) => contacts.push(brush))
    assert.equal(contacts[0], 0)
    assert.equal(contacts.at(-1), 0)
    assert.equal(contacts.some(value => value > .7), height === 2)
  }
})

test('low growth is stepped over, and the taller the bush the harder', () => {
  assert.equal(hold(.45), 0)
  assert.ok(hold(.8) < hold(1.1) && hold(1.1) < hold(1.5) && hold(3) < 1)
  assert.ok(Math.abs(cross(hedge(.45), { seconds: 1 }).pace - 3.8) < .05)
  const paces = [.7, 1, 1.5].map(h => cross(hedge(h), { seconds: 1 }).pace)
  assert.ok(paces[0] > paces[1] && paces[1] > paces[2])
})

test('the leaves at the edge brush past, and a jump clears a low bush only', () => {
  const brush = thickets([10, 10, 2, -30, 5, .4])
  assert.ok(brush(10, 10) > .8)
  assert.equal(brush(10 + spread(2), 10), 0)
  assert.ok(brush(10 + .85 * spread(2), 10) < .2)
  assert.equal(brush(-30, 5), 0)
  assert.equal(thickets([10, 10, 1])(10, 10, .9), 0, 'above it')
  assert.ok(brush(10, 10, .8) > .8, 'and into it')
  // Neighbours in the next cell count too, and none of it depends on the order.
  const rows = [3.9, 3.9, 2, 4.2, 4.1, 2.4], turned = [4.2, 4.1, 2.4, 3.9, 3.9, 2]
  assert.ok(thickets(rows)(4.05, 4) > thickets(rows.slice(0, 3))(4.05, 4))
  assert.ok(Math.abs(thickets(rows)(4.05, 4) - thickets(turned)(4.05, 4)) < 1e-9)
  const running = cross(hedge(2), { run: true, jump: true, seconds: .8 })
  assert.ok(running.pace < 3, 'jumping does not skip a thicket')
})
