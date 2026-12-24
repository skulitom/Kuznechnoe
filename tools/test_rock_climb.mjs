import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { cragBlocks, cragFace } from '../src/cragBlocks.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { outcropSurface } from '../src/outcrop.js'
import { climbOn, lean, rockHold, wallAt } from '../src/rockClimb.js'
import { rockHands } from '../src/rockHands.js'
import { cragFaces, highSites } from '../src/rockWork.js'
import { walker } from '../src/walk.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const crags = cragPlan(cragFaces(town.crags, H), H), blocks = cragBlocks(crags), cliff = cragFace(crags, blocks)
const top = (x, z) => crags.level(x, z, H(x, z))
const levels = highSites(H).map(site => outcropSurface(site, top).level)
const floor = (x, z) => levels.reduce((y, level) => level(x, z, y), top(x, z))
const face = (x, z) => cliff.level(x, z, -Infinity)
const beneath = (x, z) => floor(x, z) > H(x, z) + .05 ? 'stone' : undefined
const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647

// Somebody at the foot of a column, looking at it.
function at(c, look = {}) {
  const far = c.reach + 1.1
  const s = { x: c.x + c.nx * far, z: c.z + c.nz * far, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk', sunUpper: false, stairStep: 0, ...look }
  const w = walker(town, s, true, floor, H, [], undefined, { beneath, face, chance: numbers(11) })
  return { s, w, y: () => w.surface(s.x, s.z) + s.jump }
}
// The quarry that is still at work is closed. These are open to everyone.
const open = crags.columns.filter((c, i) => i % 97 === 0 && c.rise > 3.5 && Math.hypot(c.x - 1200, c.z) < 2600).filter(c => {
  const { s, w, y } = at(c), from = [s.x, s.z]
  w.step(.3, 0, 1, false)
  return c.top - y() > 3 && Math.hypot(s.x - from[0], s.z - from[1]) > .4
})
const press = (p, seconds, right, back, watch = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    p.w.step(1 / 60, right, back, false)
    if (watch(t) === false) return t
  }
  return seconds
}
function climb(p, seconds = 60, watch) {
  press(p, .5, 0, -1)
  p.w.jump()
  return press(p, seconds, 0, -1, watch)
}
const inside = ({ s, y }, up) => face(s.x, s.z) > y() + up

test('the cliffs around the town can be climbed to the top, never inside the rock', () => {
  assert.ok(open.length > 25, String(open.length))
  for (const weather of ['clear', 'rain']) {
    let deep = 0
    for (const c of open.slice(0, 26)) {
      const p = at(c, { weather })
      let next = 0, held = false
      const took = press(p, 80, 0, -1, t => {
        if (!p.w.climbing && !p.s.jump && t > next) {
          p.w.jump()
          next = t + .9
        }
        held ||= !!p.w.rock
        deep += p.w.rock && inside(p, .6)
        return p.s.jump || p.y() < c.top - .75
      })
      assert.ok(held && took < 80, `${c.x | 0}, ${c.z | 0} in ${weather}: ${p.y() - c.top}`)
      // Standing on the top, not floating over it.
      assert.ok(Math.abs(p.y() - floor(p.s.x, p.s.z)) < .01)
    }
    assert.ok(deep < 12, `${deep} frames inside the rock`)
  }
})

test('nobody floats up past the edge', () => {
  for (const c of open.slice(0, 14)) {
    const p = at(c)
    let high = -Infinity
    climb(p, 24, () => { high = Math.max(high, p.w.rock ? p.y() - Math.max(c.top, floor(p.s.x, p.s.z), face(p.s.x - c.nx, p.s.z - c.nz)) : -9) })
    assert.ok(high < 1.2, `${high} over the top at ${c.x | 0}, ${c.z | 0}`)
  }
})

test('the climber can rest, climb down and move sideways', () => {
  const c = open.find(c => c.rise > 8 && c.before && c.after), p = at(c)
  climb(p, 3)
  assert.ok(p.w.rock && p.w.climbing)
  const y = p.y()
  press(p, 2, 0, 0)
  assert.ok(p.w.rock && Math.abs(p.y() - y) < .02, 'resting keeps the hold')
  const from = [p.s.x, p.s.z]
  press(p, 1, 1, 0)
  assert.ok(Math.hypot(p.s.x - from[0], p.s.z - from[1]) > .4, 'along the face')
  assert.ok(p.w.rock && Math.abs(p.y() - y) < .1, `${p.y() - y} up or down on the way`)
  press(p, 9, 0, 1, () => !!p.w.rock)
  assert.ok(!p.w.rock && !p.s.jump, 'down at the foot')
  assert.ok(p.y() < y - 1.2)
})

test('letting go slides down the face to its foot, and a push forward catches hold', () => {
  const c = open.find(c => c.rise > 9), p = at(c)
  climb(p, 5)
  const y = p.y()
  let deep = 0
  p.w.step(1 / 60, 0, 0, false, undefined, true)
  const t = press(p, 8, 0, 0, () => {
    deep += inside(p, .6)
    return !!p.s.jump || !!p.w.rock
  })
  assert.ok(t < 8 && p.y() < y - 2, `${p.y() - y} in ${t} s`)
  assert.ok(deep < 6, `${deep} frames inside the rock`)
  assert.ok(face(p.s.x, p.s.z) < p.y() + .7, 'outside of the drawn blocks')
  // The same after a fall from any height, with ledges on the way that the blocks stick out over.
  for (const c of open.slice(0, 26)) for (const seconds of [1.5, 3, 4.4, 5]) {
    const f = at(c)
    climb(f, seconds)
    f.w.step(1 / 60, 0, 0, false, undefined, true)
    press(f, 8, 0, 0, () => !!f.s.jump || !!f.w.rock)
    assert.ok(!inside(f, .62), `${seconds} s up at ${c.x | 0}, ${c.z | 0}`)
  }
  const q = at(c)
  climb(q, 6)
  const high = q.y()
  q.w.step(1 / 60, 0, 0, false, undefined, true)
  press(q, .6, 0, 0)
  press(q, 1.5, 0, -1)
  assert.ok(q.w.rock && q.y() < high - .3 && q.y() > high - 5, String(q.y() - high))
})

test('Space pushes off from the rock', () => {
  const c = open.find(c => c.rise > 6), p = at(c)
  climb(p, 2)
  press(p, .1, 0, 0)
  const from = [p.s.x, p.s.z]
  p.w.jump()
  assert.ok(!p.w.rock)
  press(p, .3, 0, 0)
  assert.ok((p.s.x - from[0]) * c.nx + (p.s.z - from[1]) * c.nz > .4)
  // On the way up it is a quick reach for the next hold.
  const [slow, quick] = [false, true].map(reach => {
    const q = at(c)
    climb(q, 1.2)
    const y = q.y()
    if (reach) q.w.jump()
    press(q, .4, 0, -1)
    assert.ok(q.w.rock)
    return q.y() - y
  })
  assert.ok(quick > slow + .3, `${slow} ${quick}`)
})

test('wet and icy rock is slower, and boots slip a little way', () => {
  const c = open.find(c => c.rise > 9), height = look => {
    const p = at(c, look), slips = []
    let last = -Infinity
    climb(p, 5, () => {
      if (p.w.rock && p.y() < last - .01) slips.push(last - p.y())
      last = p.w.rock ? p.y() : -Infinity
    })
    return [p.y(), slips.length]
  }
  const [dry, none] = height({}), [wet, some] = height({ weather: 'rain' }), [icy, more] = height({ season: 3 })
  assert.equal(none, 0)
  assert.ok(some && more && wet < dry - .5 && icy < dry - .5, `${dry} ${wet} ${icy}`)
})

test('only rock is climbed, and only when somebody jumps at it', () => {
  // A step of earth three metres high, and a wall of a house beside it.
  const level = (x, z) => x > 1 ? 3 : 0
  for (const [stone, wall, holds] of [[true, false, true], [false, false, false], [true, true, false]]) {
    const hold = rockHold({ level, stone: () => stone, open: () => !wall }, .7, 0, 1, 0, .5, 1.2)
    assert.equal(!!hold, holds)
  }
  const c = open[0], p = at(c)
  press(p, 2, 0, -1)
  assert.ok(!p.w.rock && !p.s.jump, 'walking against a cliff does nothing')
  assert.ok(wallAt(level, 0, 0, 1, 0, 1) > .99)
  assert.equal(wallAt(level, 0, 0, -1, 0, 1), undefined)
})

test('the body keeps its distance and steps on to the top', () => {
  const level = x => x > 1 ? 3 : 0, rock = { level, stone: () => true, open: () => true }
  const hold = rockHold(rock, .7, 0, 1, 0, .5, 1.2)
  let x = .7, end
  for (let i = 0; i < 900 && !end; i++) {
    const p = climbOn(hold, rock, x, 0, 1 / 120, 1, 0)
    if (p.y > .8 && p.y < 2.6) assert.ok(Math.abs(p.x - (1 - lean)) < .08, `${p.x} at ${p.y}`)
    ;({ x, end } = p)
  }
  assert.equal(end, 'stand')
  assert.ok(x > 1 && hold.y === 3)
})

test('the view does not tremble on the way up', () => {
  const c = open.find(c => c.rise > 9), p = at(c)
  let before, turns = 0, way = 0, frames = 0
  climb(p, 5, () => {
    const out = (p.s.x - c.x) * c.nx + (p.s.z - c.z) * c.nz, step = before === undefined ? 0 : out - before
    if (p.w.rock && Math.abs(step) > .002) {
      turns += way * step < 0
      way = Math.sign(step)
    }
    frames++
    before = out
  })
  assert.ok(turns < 14, `${turns} times in and out in ${frames} frames`)
})

test('the hands stay on their holds and never let go together', () => {
  const level = x => x > 1 ? 9 : 0, hands = rockHands(level, (x, y) => level(x) > y), rock = { dx: 1, dz: 0 }
  let before, moved = 0, both = 0
  for (let i = 0; i < 400; i++) {
    const now = hands(rock, { x: .6, y: 1.7 + i * .012, z: 0 }, i / 60).map(p => p.clone())
    for (const p of now) {
      assert.ok(p.x > .7 && p.x < 1, `the palm is on the face: ${p.x}`)
      assert.ok(Math.abs(p.y - 1.7 - i * .012) < .75)
    }
    const going = before ? now.filter((p, k) => p.distanceTo(before[k]) > 1e-6).length : 0
    moved += going
    both += going > 1
    before = now
  }
  assert.ok(moved > 60, 'they reach for new holds')
  assert.equal(both, 0)
  assert.equal(hands(null, { x: 0, y: 0, z: 0 }, 9), undefined)
})

test('the climber feels the blocks where they are drawn', () => {
  // The middle of each front, a little to either side of it.
  let checked = 0
  crags.columns.forEach((c, i) => {
    if (i % 41) return
    for (const b of blocks[i]) {
      const u = -b.deep * Math.sin(b.yaw), front = b.d + b.deep * Math.cos(b.yaw)
      const spot = d => [c.x + c.tx * u + c.nx * d, b.y, c.z + c.tz * u + c.nz * d]
      assert.ok(cliff.solid(...spot(front - .04)), `${i}`)
      assert.ok(face(spot(front - .04)[0], spot(front - .04)[2]) > b.y - .3)
      checked++
    }
  })
  assert.ok(checked > 800)
})
