import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { climber, wallView } from '../src/climb.js'
import { blockCorners, cragBlocks, frontLines, lipDrop } from '../src/cragBlocks.js'
import { bark, cragField, iron, natural, quarried } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { outcropFaces, outcropLevel, outcropShape } from '../src/outcropShape.js'
import { cragFaces } from '../src/rockWork.js'
import { hillRock } from '../src/lookout.js'
import { sampler } from '../src/landscape.js'
import { walker } from '../src/walk.js'

const town = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))))
const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const plan = cragPlan(cragFaces(town.crags, H), H), field = cragField(plan)
const tall = (cut, rise, count) => {
  const all = plan.columns.filter(c => c.cut === cut && c.rise > rise && Math.abs(c.x) < 1900 && Math.abs(c.z) < 2050)
  return all.filter((_, i) => i % Math.floor(all.length / count) === 0).slice(0, count)
}
const still = () => .999

// A wall that faces +z from y = 0 up. Each strip is [left, right, foot, top, how far out], and `kind` is
// what it is made of. Hands go up iron and bark, and on rock they only look for an edge to get up on.
function strips(list, kind = iron) {
  return (x0, y0, z0, x1, y1, z1, add) => {
    for (const [left, right, foot, top, out] of list) {
      add(left, foot, out, right, foot, out, right, top, out, kind)
      add(left, foot, out, right, top, out, left, top, out, kind)
      // The ledge on top.
      add(left, top, out, right, top, out, right, top, -3, kind)
      add(left, top, out, right, top, -3, left, top, -3, kind)
    }
  }
}
const steps = Array.from({ length: 12 }, (_, i) => [-4, 4, i * .5, (i + 1) * .5, -.06 * i])
const highest = list => (x, z, y) => {
  let top = 0
  for (const [left, right, , up, out] of list) if (up <= y && x > left && x < right && z <= out && z > -3) top = Math.max(top, up)
  return top
}
function go(hands, c, seconds, side, lift, arms = 1) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    const event = hands.advance(c, 1 / 60, side, lift, false, arms)
    if (event && !event.slip) return event
  }
}

test('hands reach from ledge to ledge up a wall and the body goes over the top', () => {
  const hands = climber({ faces: strips(steps), floorAt: highest(steps), chance: still })
  const c = hands.begin(0, 0, .6, 0, -1)
  assert.equal(typeof c, 'object', c)
  assert.ok(Math.abs(c.nx) < .05 && c.nz > .99)
  // All four hold a real place on the wall, the left ones on the left.
  for (const { side, hand, x, y, z } of c.limbs) {
    assert.ok(x * side > -.06, [side, x])
    assert.ok(hand ? y > 1.1 && y < 2.3 : y < .7, [hand, y])
    assert.ok(z < .02 && z > -.5)
  }
  let highestHand = 0
  let event
  for (let t = 0; t < 20 && !event; t += 1 / 60) {
    const before = c.y
    event = hands.advance(c, 1 / 60, 0, 1, false, 1)
    assert.ok(c.y >= before - .001 && c.y - before < .05)
    for (const limb of c.limbs) if (limb.hand) {
      highestHand = Math.max(highestHand, limb.y)
      // Nobody hangs further from a hold than an arm is long.
      if (limb.t === 1) assert.ok(Math.hypot(limb.x - c.x, limb.y - c.y - 1.44, limb.z - c.z) < 1.25)
    }
    // The body stays outside the wall.
    assert.ok(c.z > -.06 * Math.floor((c.y + .3) / .5) + .2)
  }
  assert.ok(event?.over, 'the climber never got over the edge')
  assert.equal(event.over.top, 6)
  assert.ok(highestHand > 5.5)
})

test('hands go up bark and iron, never rock or bricks, and grab nothing out of reach', () => {
  const plain = [[-4, 4, 0, 9, 0]], at = (faces, z = .6, dx = 0, dz = -1) => climber({ faces, floorAt: () => 0 }).begin(0, 0, z, dx, dz)
  assert.equal(typeof at(strips(plain, bark)), 'object')
  assert.equal(typeof at(strips(steps, iron)), 'object')
  // Granite is as coarse as bark and has an edge for the fingers every half metre here. It stays a wall.
  for (const kind of [0, natural, quarried]) for (const list of [plain, steps]) assert.equal(at(strips(list, kind)), 'smooth', `kind ${kind}`)
  assert.equal(at(strips(steps), 2.2), 'far')
  assert.equal(at(strips(steps), .6, 0, 1), 'far')
  // Leaning back by more than 45 degrees, it is walked up.
  assert.equal(typeof at((...box) => {
    box.at(-1)(-4, 0, 0, 4, 0, 0, 4, 9, -10, bark)
    box.at(-1)(-4, 0, 0, 4, 9, -10, -4, 9, -10, bark)
  }, .1), 'string')
})

test('a climber on bare bark tires, rests where the boots stand well, and rain makes it harder', () => {
  const plain = [[-4, 4, 0, 30, 0]], hands = climber({ faces: strips(plain, bark), floorAt: () => 0, chance: still })
  const c = hands.begin(0, 0, .6, 0, -1)
  go(hands, c, 6, 0, 1)
  assert.ok(c.y > 2, c.y)
  const dry = hands.strain(c, true, false), hurry = hands.strain(c, true, true), still_ = hands.strain(c, false, false)
  assert.ok(dry > .03 && hurry > 1.5 * dry && still_ < dry && still_ > 0, [dry, hurry, still_])
  const wet = climber({ faces: strips(plain, bark), floorAt: () => 0, wet: () => 1, chance: still })
  const w = wet.begin(0, 0, .6, 0, -1)
  go(wet, w, 6, 0, 1)
  assert.ok(w.y < c.y - .2, [w.y, c.y])
  assert.ok(wet.strain(w, true, false) > dry)
  // Feet on an edge take the weight.
  const ledges = climber({ faces: strips(steps.map(([...row], i) => [...row.slice(0, 4), -.12 * i])), floorAt: () => 0, chance: still }), l = ledges.begin(0, 0, .6, 0, -1)
  go(ledges, l, 3, 0, 1)
  go(ledges, l, 1.5, 0, 0)
  assert.ok(l.foot > .6 && ledges.strain(l, false, false) < 0, l.foot)
})

test('climbing along a wall follows it round an outer corner and stops where it ends', () => {
  const faces = (x0, y0, z0, x1, y1, z1, add) => {
    for (let y = 0; y < 6; y += .5) {
      const out = y % 1 ? -.05 : 0
      const quad = (ax, az, bx, bz) => {
        add(ax, y, az, bx, y, bz, bx, y + .5, bz, iron)
        add(ax, y, az, bx, y + .5, bz, ax, y + .5, az, iron)
      }
      quad(-4, out, 1, out)
      quad(1 + out, 0, 1 + out, -5)
      for (const [a, b] of [[-4, 1]]) {
        add(a, y + .5, 0, b, y + .5, 0, b, y + .5, -.3, iron)
        add(a, y + .5, 0, b, y + .5, -.3, a, y + .5, -.3, iron)
      }
    }
  }
  const hands = climber({ faces, floorAt: () => 0, chance: still }), c = hands.begin(-1, .0, .6, 0, -1)
  go(hands, c, 2, 0, 1)
  let turned = 0
  for (let t = 0; t < 12 && c.z > -2; t += 1 / 60) {
    hands.advance(c, 1 / 60, 1, 0, false, 1)
    turned += c.turning
  }
  // The wall now faces +x, and so the climber has turned left by a quarter.
  assert.ok(c.nx > .9 && c.x > 1.2 && c.z < -.5, [c.nx, c.x, c.z])
  assert.ok(Math.abs(turned - Math.PI / 2) < .35, turned)
})

test('every block of a cliff is drawn, walked on and climbed from the same corners', () => {
  const blocks = field.blocks
  assert.equal(blocks.first.length, plan.columns.length + 1)
  assert.ok(blocks.count > 40000 && blocks.first.at(-1) === blocks.count)
  for (const i of [0, 777, 20000, blocks.count - 1]) {
    const at = blockCorners(blocks, i), m = new T.Matrix4().fromArray(blocks.matrix, 16 * i), back = m.clone().invert()
    const size = new T.Vector3().setFromMatrixScale(m), p = new T.Vector3()
    for (let k = 0; k < 40; k++) {
      p.fromArray(at, 3 * k).applyMatrix4(back)
      // Never wider or taller than the block itself. The front bulges out by less than 60 cm.
      assert.ok(Math.abs(p.x) < 1.001 && Math.abs(p.y) < 1.001, [i, k, p.x, p.y])
      if (k >= 36) assert.ok(Math.abs(p.z + 1) < 1e-4)
      else assert.ok((p.z - 1) * size.z < .66 && (p.z - 1) * size.z > -.2, [i, k, (p.z - 1) * size.z])
    }
  }
  assert.equal(frontLines.length ** 2, 36)
  // A hand finds each block by the corner that sticks out farthest on each side.
  for (let i = 0; i < blocks.count; i += 211) {
    const at = blockCorners(blocks, i), corners = Array.from({ length: 40 }, (_, k) => at.slice(3 * k, 3 * k + 3))
    for (const k of [0, 2]) for (const side of [-1, 1]) {
      const [x, y, z] = corners.reduce((a, b) => side * (b[k] - a[k]) > 0 ? b : a)
      let found = false
      field.faces(x - .01, y - .01, z - .01, x + .01, y + .01, z + .01, (...face) => {
        for (let j = 0; j < 9; j += 3) found ||= face[j] === x && face[j + 1] === y && face[j + 2] === z
      })
      assert.ok(found, `block ${i} at ${[x, y, z]}`)
    }
  }
  // Boots stand on the highest face under them, which the hands get as well.
  for (const c of [...tall(0, 8, 6), ...tall(1, 10, 6)]) for (const d of [-.6, .1, .5]) {
    const x = c.x + c.nx * (c.out + d), z = c.z + c.nz * (c.out + d), top = field.top(x, z)
    if (top === -Infinity) continue
    let y = -Infinity
    field.faces(x, -99, z, x, 199, z, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (det > -1e-6) return
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
      if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, ay + u * (by - ay) + v * (cy - ay))
    })
    assert.ok(Math.abs(Math.max(y, plan.crest(x, z)) - Math.max(top, plan.crest(x, z))) < .06, [x, z, y, top])
  }
})

const world = (faces = field.faces) => ({ near: field.near, faces, wet: () => 0 })
function atFoot(c, rock, away = 2.5) {
  const d = c.reach + away
  const s = { x: c.x + c.nx * d, z: c.z + c.nz * d, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk' }
  const p = walker({ ...town, roads: [], buildings: [] }, s, true, (x, z) => field.level(x, z, H(x, z)), H, [], null, { rock, chance: still })
  return { s, p }
}

const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
function visit(c, look = {}, rock = {}) {
  const d = c.reach + 1.1, news = []
  const s = { x: c.x + c.nx * d, z: c.z + c.nz * d, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk', ...look }
  const p = walker(town, s, false, (x, z) => field.level(x, z, H(x, z)), H, [], undefined, { rock: { ...world(), tell: kind => news.push(kind), ...rock }, chance: numbers(11) })
  return { s, p, news, y: () => p.surface(s.x, s.z) + s.jump }
}
const inside = ({ s, y }, up) => field.top(s.x, s.z) > y() + up

// A wall of rock with a ledge at `high` that is `deep`, and nine metres of bare granite above it.
function shelf(high, deep, at = {}) {
  const list = [[-4, 4, 0, high, deep], [-4, 4, high, 9, 0]], news = [], s = { x: 0, z: deep + 2, yaw: 0, pitch: 0, season: 1, weather: 'clear', mode: 'walk', ...at }
  const level = (x, z) => Math.abs(x) > 4 || z < -3 || z > deep ? 0 : z > 0 ? high : 9
  const p = walker({ buildings: [], lakes: [], roads: [] }, s, true, level, () => 0, [], null, { rock: { near: () => true, faces: strips(list, natural), wet: () => 0, tell: kind => news.push(kind) }, chance: still })
  const feet = () => p.surface(s.x, s.z) + s.jump
  // Up to the wall, and then jump after jump at it.
  let most = 0
  for (let t = 0; t < 8 * 60; t++) {
    if (t > 60 && t % 60 === 0 && !s.jump && !p.climbing) p.jump()
    p.step(1 / 60, 0, t < 7 * 60 ? -1 : 0, false)
    assert.ok(!s.climb, 'nobody hangs on rock')
    most = Math.max(most, feet())
  }
  return { s, p, news, most, feet: feet() }
}

test('a jump at a ledge pulls the body up on it, if there is room to stand and it is within reach', () => {
  for (const high of [1.7, 2.4, 3.1, 3.5]) {
    const { feet, s, news } = shelf(high, 1)
    assert.ok(Math.abs(feet - high) < .02 && s.z > 0 && s.z < 1.1, `${high} m: at ${feet}, ${s.z}`)
    assert.ok(news.includes('over'))
  }
  // Higher than two hands get in a jump, too narrow for the boots, or nothing but the wall.
  for (const [high, deep] of [[3.9, 1], [5, 1], [2.4, .12], [2.4, 0]]) {
    const { feet, most, news } = shelf(high, deep)
    assert.ok(feet < .1 && most < 1.6, `${high} m and ${deep} deep: up to ${most}`)
    assert.ok(!news.includes('over'))
  }
})

// Every wall of the woods and of the quarry that people get to, with somebody who walks at it and jumps
// again and again, now and then a little to the side.
test('no cliff and no quarry wall is climbed by its bare face, only from ledge to ledge', () => {
  let pulls = 0, topped = 0, walls = 0
  for (const c of [...tall(0, 6, 24), ...tall(1, 6, 24)]) {
    const v = visit(c), { s, p, y } = v
    let stood = y(), way = 0, last = 0, still_ = 0
    walls++
    for (let t = 0; t < 25 * 60; t++) {
      if (t % 45 === 30 && !s.jump && !p.climbing) p.jump()
      if (t % 200 === 0) way = [0, .5, -.5][t / 200 % 3]
      p.step(1 / 60, way, -1, false)
      assert.ok(!s.climb, `${c.index}: hands on bare rock after ${(t / 60).toFixed(1)} s`)
      if (v.news.includes('over')) {
        v.news.length = 0
        pulls++
        // From the ground a jump and two arms are all there is.
        assert.ok(p.climbing)
      }
      still_ = s.jump || p.climbing ? 0 : still_ + 1
      if (still_ < 3) continue
      const now = y(), step = now - last
      if (still_ > 3) assert.ok(step < .6, `${c.index}: ${step} m up in one step`)
      else assert.ok(now - stood < 3.75, `${c.index}: ${(now - stood).toFixed(2)} m higher at once`)
      stood = last = now
    }
    if (y() > c.top - .75) topped++
  }
  assert.ok(walls > 40 && pulls > 10, `${pulls} ledges on ${walls} walls`)
  // Where a wall has no ledges its top is reached by another way.
  assert.ok(topped < walls / 5, `${topped} of ${walls}`)
})

test('steep rock is not walked up, however long somebody pushes against it', () => {
  // With hands and without them.
  for (const rock of [world(), { ...world(), faces() {} }]) for (const c of tall(0, 9, 5)) {
    const { s, p } = atFoot(c, rock), foot = p.surface(s.x, s.z)
    for (let t = 0; t < 8; t += 1 / 60) {
      p.step(1 / 60, 0, -1, true)
      assert.ok(!s.climb && !p.climbing)
    }
    assert.ok(p.surface(s.x, s.z) < foot + .55 * c.rise, [c.index, p.surface(s.x, s.z) - foot, c.rise])
  }
})

test('nobody stands in the middle of a steep face', () => {
  for (const c of tall(0, 9, 6)) {
    const { s, p } = atFoot(c, { ...world(), faces() {} })
    const foot = p.surface(s.x, s.z)
    // From above the lip.
    Object.assign(s, { x: c.x - c.nx * 1.5, z: c.z - c.nz * 1.5, yaw: Math.atan2(-c.nx, -c.nz) })
    const top = p.surface(s.x, s.z)
    for (let t = 0; t < 6; t += 1 / 60) p.step(1 / 60, 0, t < 2 ? -1 : 0, false)
    assert.ok(!s.jump)
    const rest = p.surface(s.x, s.z)
    assert.ok(rest < top - 2 || rest < foot + 3, [c.index, top, rest, foot])
    const d = .1, fall = Math.hypot(p.surface(s.x - d, s.z) - p.surface(s.x + d, s.z), p.surface(s.x, s.z - d) - p.surface(s.x, s.z + d)) / (2 * d)
    assert.ok(fall < 14)
  }
})

test('whoever steps over the brow of a cliff falls down its face, outside of the blocks', () => {
  let falls = 0, deep = 0
  for (const c of tall(0, 9, 12)) {
    const v = visit(c), { s, p, y } = v, foot = y()
    Object.assign(s, { x: c.x - c.nx * 1.5, z: c.z - c.nz * 1.5, yaw: Math.atan2(-c.nx, -c.nz) })
    const from = y()
    let air = 0
    for (let t = 0; t < 8 * 60; t++) {
      p.step(1 / 60, 0, t < 120 ? -1 : 0, false)
      assert.ok(!s.climb, 'nobody holds on to bare rock')
      if (s.jump) {
        air++
        deep += inside(v, .6)
      }
    }
    assert.ok(!s.jump)
    if (air > 20 && y() < from - 3) falls++
    assert.ok(y() < from + .5 && y() > foot - 4, `${c.index}: ${y()}`)
  }
  assert.ok(falls > 8, `${falls}`)
  assert.ok(deep < 12, `${deep} frames inside the rock`)
})

test('outcrops and boulders hand over the triangles that boots stand on', () => {
  const shape = outcropShape(hillRock, H), level = outcropLevel(hillRock, shape), faces = outcropFaces(hillRock, shape)
  const [west, north, east, south] = hillRock.box
  let found = 0
  for (let i = 0; i < 400; i++) {
    const x = west + (east - west) * ((i * .618) % 1), z = north + (south - north) * ((i * .7549) % 1), y = level(x, z, -Infinity)
    if (y === -Infinity) continue
    let near = Infinity
    faces(x, y - .5, z, x, y + .5, z, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      assert.ok(det < 0, 'a face of the outcrop looks down')
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) near = Math.min(near, Math.abs(ay + u * (by - ay) + v * (cy - ay) - y))
    })
    assert.ok(near < 1e-4, [x, z, y, near])
    found++
  }
  assert.ok(found > 60, found)
})

// Cliffs all over the map, natural ones and old workings, as far as people can get to them.
const open = plan.columns.filter((c, i) => i % 97 === 0 && c.rise > 3.5 && Math.hypot(c.x - 1200, c.z) < 2600).filter(c => {
  const { s, p, y } = visit(c), from = [s.x, s.z]
  p.step(.3, 0, 1, false)
  return c.top - y() > 3 && Math.hypot(s.x - from[0], s.z - from[1]) > .4
})

test('a tree on a cliff stands on a ledge that is drawn, with rock or soil all round its foot', () => {
  let asked = 0, loose = 0, sunk = 0, moved = 0
  const level = (x, z) => field.level(x, z, H(x, z))
  for (const c of plan.columns.filter((_, i) => i % 37 === 0)) for (const d of [c.out - 1, c.out, (c.out + c.reach) / 2, c.reach]) {
    const x = c.x + c.nx * d, z = c.z + c.nz * d, [a, b] = field.foothold(x, z, H), y = level(a, b)
    assert.ok(Math.hypot(a - x, b - z) < 1.001)
    asked++
    if (a !== x || b !== z) moved++
    if ([0, 1, 2, 3, 4, 5].some(k => level(a + .3 * Math.cos(k * 1.047), b + .3 * Math.sin(k * 1.047)) < y - .6)) loose++
    if (level(x, z) - plan.level(x, z, H(x, z)) > .5) sunk++
  }
  assert.ok(asked > 300 && moved > asked / 5, `${moved} of ${asked}`)
  assert.ok(loose < asked / 25, `${loose} of ${asked} stand over an edge`)
  // The plain steps of the plan would have left many of them in the middle of a block.
  assert.ok(sunk > asked / 20, `${sunk}`)
  // Away from the face nothing changes, and it costs nothing.
  assert.deepEqual(field.foothold(1000, 1000, H), [1000, 1000])
})

test('the gap under a lip whose top block ends lower is closed, and hands feel it', () => {
  let closed = 0
  for (const c of plan.columns) {
    if (c.index % 7) continue
    const drop = lipDrop(plan, field.blocks, c)
    if (!drop) continue
    const { rings } = plan.strip(c)
    if (rings.length < 2) continue
    const [ax, ay, az] = rings[0][0], [bx, by, bz] = rings[1][0], x = (ax + bx) / 2, y = (ay + by) / 2 - drop / 2, z = (az + bz) / 2
    let found = false
    field.faces(x - .05, y - .05, z - .05, x + .05, y + .05, z + .05, (px, py, pz, qx, qy, qz, rx, ry, rz) => {
      // One of the upright pieces.
      if (Math.hypot(px - qx, pz - qz) < 1e-9 && Math.abs(py - qy - drop) < 1e-9 || Math.hypot(rx - qx, rz - qz) < 1e-9 && Math.abs(Math.abs(ry - qy) - drop) < 1e-9) found = true
    })
    if (found) closed++
  }
  assert.ok(closed > 10, closed)
})

test('a walker who comes to rest beside rock never asks for a place that is no place', () => {
  const c = open[0], v = visit(c), asked = []
  const ground = (x, z) => {
    if (!Number.isFinite(x + z)) asked.push([x, z])
    return field.level(x, z, H(x, z))
  }
  const p = walker(town, v.s, false, ground, H, [], undefined, { rock: { ...world(), tell() {} }, chance: numbers(3) })
  // Frames of every length, as browsers have them.
  for (let i = 0; i < 900; i++) p.step([1 / 60, .025, .1, .0083, .05][i % 5], 0, i % 90 < 40 ? -1 : 0, i % 180 > 90)
  assert.deepEqual(asked, [])
})
