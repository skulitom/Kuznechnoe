import test from 'node:test'
import assert from 'node:assert/strict'
import { readHeights, readTown } from './townData.mjs'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'
import { position, readPosition } from '../src/walkParty.js'
import { frameBars, barHeight, spacing, openRung, rungReach } from '../src/monkeyBars.js'
import { eastBars, hallBars, eastRails } from '../src/rungPlan.js'
import { exerciseRails, field, sportLift } from '../src/stadiumPlan.js'
import { bars, gymAngle, gymPoint } from '../src/centralPlan.js'
import { pullBars } from '../src/molodyozhnayaPlan.js'
import { handsOnBar, barPoint } from '../src/pullUpBar.js'

const town = readTown(), H = walkingTerrain(readHeights(), town).H, dt = 1 / 60
const [cx, cz, a] = frameBars, y = H(cx, cz) + barHeight
const u = p => ((p.x - cx) * Math.cos(a) + (p.z - cz) * Math.sin(a)) / spacing
function visitor([x, z], yaw, season = 1) {
  const s = { mode: 'walk', season, pitch: 0, yaw }
  const p = walker(town, s, true, H, H)
  Object.assign(s, { x, z })
  assert.ok(!p.start(x, z, 0).error)
  return { p, s, seen: () => readPosition(JSON.stringify(position(s, p))),
    step: (back = 0, other, slot) => p.step(dt, 0, back, false, undefined, false, other, slot) }
}

const under = (i, dir = 1, season) => visitor([cx + spacing * i * Math.cos(a), cz + spacing * i * Math.sin(a)], -a - dir * Math.PI / 2, season)

test('on Molodyozhnaya, two friends fit on either rail beside the swing', () => {
  for (const rail of pullBars.rails) {
    const mid = (rail.from + rail.to) / 2
    const [x, z] = barPoint(mid, 0, pullBars)
    const positions = []
    for (const side of [1, -1, 1]) {
      const [X, Z] = barPoint(mid, side * .71, pullBars)
      const { s, p, seen, step } = visitor([X, Z], Math.atan2(X - x, Z - z))
      if (positions.length === 2) {
        assert.ok(!p.useBar(positions))
        continue
      }
      assert.ok(p.useBar(positions))
      assert.ok(!s.hang.rung)
      assert.ok(Math.abs(s.hang.y - (H(...pullBars.at) + rail.height)) < .001)
      assert.ok(p.useBar())
      for (let j = 0; j < 110; j++) step()
      assert.equal(s.hang.count, 1)
      const friend = seen()
      assert.ok(friend.hang)
      positions.push(friend)
      p.jump()
      for (let j = 0; j < 50; j++) step()
      assert.ok(!s.hang && !p.start(s.x, s.z, 0).error)
    }
  }
})

test('one glove stays on a real rung throughout every forward and reverse step, including in the relay', () => {
  for (const dir of [-1, 1]) {
    const { s, p, seen, step } = under(dir > 0 ? -3 : 4, dir, dir > 0 ? 1 : 3)
    assert.ok(p.useBar())
    assert.ok(s.hang.rung && !s.hang.rung.end)
    const moved = new Set()
    for (let j = 0; j < 270; j++) {
      step(-1)
      const hands = handsOnBar(s.hang)
      const planted = hands.filter(hand => Math.abs(hand.y - y) < 1e-6)
      assert.ok(planted.length)
      for (const hand of planted) assert.ok(Math.abs(u(hand) - Math.round(u(hand))) < 1e-6 && Math.abs(u(hand)) <= 5.001)
      for (const hand of hands) if (hand.y < y - .09) moved.add(hand.side)
      assert.ok(!p.start(s.x, s.z, 0).error, 'would drop inside the ladder')
      if (j % 4) continue
      const other = seen()
      assert.ok(other?.hang)
      for (const hand of hands) {
        const { drop } = rungReach(other, other.hang[1], hand.side)
        assert.ok(Math.abs(y - drop - hand.y) < .004)
      }
    }
    assert.equal(moved.size, 2)
    assert.ok(s.hang.rung.end)
    for (let j = 0; j < 35; j++) step(j < 8 ? 1 : 0)
    assert.ok(!s.hang.rung.end)
    assert.ok(p.useBar())
    for (let j = 0; j < 35; j++) step()
    assert.ok(s.hang.rung.end)
    assert.ok(p.useBar())
    for (let j = 0; j < 45; j++) step()
    assert.ok(!s.hang && !s.jump && !p.climbing && !p.start(s.x, s.z, 0).error)
  }
})

test('friends share the overhead bars, leave room and can carry on once the way clears', () => {
  const first = under(2), behind = under(-3)
  assert.ok(first.p.useBar())
  const friend = first.seen()
  assert.ok(!under(1).p.useBar(friend))
  assert.ok(behind.p.useBar(friend))
  for (let i = 0; i < 200; i++) behind.step(-1, [friend])
  assert.equal(behind.s.hang.rung.i, -1)
  const { rung } = behind.s.hang
  assert.ok(!openRung(rung, [friend]))
  assert.ok(!behind.p.useBar([friend]))
  assert.ok(openRung(rung, [friend], -1))
  assert.ok(openRung(rung, []))
  assert.equal(rung.stride, 0)
  for (let i = 0; i < 200; i++) behind.step(-1)
  assert.ok(behind.s.hang.rung.end)
})

test('two friends grabbing the same rung together settle the claim and can try again', () => {
  const first = under(-2), second = under(-2, -1), third = under(1, -1)
  assert.ok(first.p.useBar() && second.p.useBar() && third.p.useBar())
  const poses = [first, second, third].map((p, i) => ({ ...p.seen(), slot: i + 1 }))
  first.step(0, poses.slice(1), 1)
  second.step(0, [poses[2], { ...poses[0], x: cx + 1, told: poses[0] }], 2)
  third.step(0, poses.slice(0, 2), 3)
  assert.ok(first.s.hang && third.s.hang)
  assert.ok(!second.s.hang && !second.p.climbing && !second.s.jump)
  assert.ok(!second.p.useBar(poses[0]))
  first.p.jump()
  assert.ok(second.p.useBar(third.seen()))
  for (let i = 0; i < 40; i++) second.step(-1, poses[2], 2)
  assert.equal(second.s.hang.rung.i, -3)
})

test('a late claim after crossing drops the walker at the current rung', () => {
  const a = under(-3), b = under(0)
  assert.ok(a.p.useBar() && b.p.useBar())
  for (let i = 0; i < 93; i++) a.step(-1)
  assert.equal(a.s.hang.rung.i, 0)
  const friend = { ...b.seen(), slot: 1 }
  for (let i = 0; i < 45; i++) a.step(0, friend, 3)
  assert.ok(!a.s.hang && !a.s.jump && !a.p.climbing)
  assert.ok(Math.abs(u(a.s)) < .01)
  assert.ok(!a.p.start(a.s.x, a.s.z, 0).error)
})

test('backing toward another moving walker keeps three rung spaces between them', () => {
  for (const left of [-1, 1]) for (const right of [-1, 1]) {
    const a = under(-2, left), b = under(2, right)
    assert.ok(a.p.useBar() && b.p.useBar())
    for (let i = 0; i < 75; i++) {
      const one = a.seen(), two = b.seen()
      a.step(-left, two)
      b.step(right, one)
      assert.ok(Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) > .8, [left, right, i].join(' '))
    }
    for (let i = 0; i < 105; i++) {
      const one = a.seen(), two = b.seen()
      a.step(left, two)
      b.step(-right, one)
    }
    assert.equal(a.s.hang.rung.i, -3)
    assert.equal(b.s.hang.rung.i, 4)
  }
})

test('a simultaneous reach from opposite ends leaves room to back away', () => {
  const a = under(-3), b = under(3, -1)
  assert.ok(a.p.useBar() && b.p.useBar())
  for (let j = 0; j < 120; j++) {
    const one = a.seen(), two = b.seen()
    a.step(-1, two)
    b.step(-1, one)
    assert.ok(Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) > .8)
  }
  const near = b.s.x - a.s.x
  for (let j = 0; j < 35; j++) b.step(1, a.seen())
  assert.ok(b.s.x - a.s.x > near + .2)
})

test('starting to back up during a friend’s reach leaves room even with late positions', () => {
  for (const [left, right, start, interval, delay] of [[-3, 4, 22, 11, 0], [-2, 3, 16, 8, 13]]) {
    const a = under(left, -1), b = under(right, -1)
    assert.ok(a.p.useBar() && b.p.useBar())
    const positions = []
    for (let i = 0; i < 150; i++) {
      if (i % interval === 0) positions.push([a.seen(), b.seen()])
      const [one, two] = positions[Math.max(0, Math.floor((i - delay) / interval))]
      a.step(i < start ? 0 : 1, two)
      b.step(-1, one)
      assert.ok(Math.hypot(b.s.x - a.s.x, b.s.z - a.s.z) > .8, [delay, i].join(' '))
    }
  }
})

test('both shorter ladders keep real hands on real rungs in both directions, including on a shared walk', () => {
  for (const row of [hallBars, eastBars]) for (const dir of [1, -1]) {
    const high = H(row.x, row.z) + row.y
    const { x, z } = row.point(dir > 0 ? row.first : row.last)
    const { p, s, step, seen } = visitor([x, z], -row.angle - dir * Math.PI / 2, dir > 0 ? 1 : 3)
    assert.ok(p.useBar(), row.id)
    assert.equal(s.hang.rung?.dir, dir)
    assert.equal(s.hang.rung.end, false)
    for (let i = 0; i < 160; i++) {
      step(-1)
      const remote = seen()
      assert.ok(remote?.hang)
      const hands = handsOnBar(s.hang)
      assert.ok(hands.some(hand => Math.abs(hand.y - high) < .0001))
      for (const hand of hands) {
        const grip = rungReach(remote, remote.hang[1], hand.side)
        assert.ok(grip && Math.abs(high - grip.drop - hand.y) < .005)
        if (hand.y < high - .0001) continue
        const at = row.along(hand) / row.step
        assert.ok(Math.abs(at - Math.round(at)) < .0001, at)
        assert.ok(at >= row.first - 1.01 && at <= row.last + 1.01)
      }
      assert.ok(!p.start(s.x, s.z, 0).error)
    }
    assert.ok(s.hang.rung.end)
    p.useBar()
    for (let i = 0; i < 45; i++) step()
    assert.ok(!s.hang && !s.jump && !p.start(s.x, s.z, 0).error)
  }
})

test('at the House of Culture two friends can share a frame but neither can reach through the other', () => {
  const ends = [1, -1].map(dir => {
    const { x, z } = hallBars.point(dir > 0 ? hallBars.first : hallBars.last)
    return visitor([x, z], -hallBars.angle - dir * Math.PI / 2)
  })
  for (const a of ends) assert.ok(a.p.useBar())
  const [a, b] = ends
  for (let i = 0; i < 90; i++) {
    a.step(-1, [{ ...b.seen(), slot: 1 }], 0)
    b.step(-1, [{ ...a.seen(), slot: 0 }], 1)
    assert.ok(a.s.hang && b.s.hang)
    assert.ok(Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z) > .8)
  }
  assert.ok(a.s.hang.rung.i < b.s.hang.rung.i)
})

test('the short ladder at No. 8 is single-file and opens up as soon as a friend drops', () => {
  const [a, b] = [eastBars.first, eastBars.last].map((i, n) => {
    const { x, z } = eastBars.point(i)
    return visitor([x, z], -eastBars.angle + (n ? 1 : -1) * Math.PI / 2)
  })
  assert.ok(a.p.useBar())
  assert.ok(!b.p.useBar([{ ...a.seen(), slot: 0 }]))
  a.p.jump()
  assert.ok(b.p.useBar([{ ...a.seen(), slot: 0 }]))
  assert.equal(b.s.hang.rung.frame, eastBars)
})

test('friends facing out between the parallel bars at Gagarina 8 can both finish a pull-up', () => {
  const frame = { at: [eastBars.x, eastBars.z], angle: eastBars.angle }
  const [a, b] = eastRails.map(({ from, to, v }) => {
    const mid = (from + to) / 2
    const [x, z] = barPoint(mid, v, frame)
    const at = barPoint(mid, v - Math.sign(v) * .34, frame)
    return visitor(at, Math.atan2(at[0] - x, at[1] - z))
  })
  const pose = (who, slot) => ({ ...who.seen(), slot })
  assert.ok(b.p.useBar() && a.p.useBar(pose(b, 3)))
  // Their backs are less than .8 m apart, but the two handholds are on separate rails.
  assert.ok(Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z) < .8)
  assert.ok(a.p.useBar() && b.p.useBar())
  for (let i = 0; i < 110; i++) {
    a.step(0, pose(b, 3), 1)
    b.step(0, pose(a, 1), 3)
  }
  for (const { s } of [a, b]) assert.equal(s.hang?.count, 1)
})

test('every full-height bar at the rink, stadium and Gagarina 8 fits a pull-up and a safe dismount', () => {
  const rails = []
  for (const [u, v, width, h] of bars) if (h > 1.6)
    rails.push([...gymPoint(u + width / 2, v), gymAngle, H(...gymPoint(u, v)) + h])
  for (const [u, from, to, h] of exerciseRails) if (h > 1.6)
    rails.push([...field.point(u, (from + to) / 2), field.angle + Math.PI / 2, field.height + sportLift + h])
  for (const { from, to, v, height } of eastRails) {
    const at = [eastBars.x, eastBars.z]
    rails.push([...barPoint((from + to) / 2, v, { at, angle: eastBars.angle }), eastBars.angle, H(...at) + height, Math.sign(v)])
  }
  assert.equal(rails.length, 9)
  for (const [x, z, angle, y, side = 1] of rails) {
    const at = barPoint(0, side * .52, { at: [x, z], angle })
    const { p, s, seen, step } = visitor(at, Math.atan2(at[0] - x, at[1] - z))
    assert.ok(p.useBar(), [x, z].join(' '))
    assert.ok(!s.hang.rung)
    assert.ok(Math.abs(s.hang.y - y) < .001, [x, z, s.hang.y, y].join(' '))
    for (const hand of handsOnBar(s.hang))
      assert.ok(Math.abs((hand.x - x) * Math.sin(angle) - (hand.z - z) * Math.cos(angle)) < .001)
    assert.ok(p.useBar())
    for (let i = 0; i < 110; i++) step()
    assert.ok(seen().hang)
    assert.equal(s.hang.count, 1)
    p.jump()
    for (let i = 0; i < 50; i++) step()
    assert.ok(!s.hang && !p.start(s.x, s.z, 0).error)
  }
})
