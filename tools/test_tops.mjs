import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { climbable } from '../src/climbable.js'
import { drawnTops } from '../src/drawnTops.js'
import { roofField } from '../src/roofWalk.js'
import { drawnRooms } from '../src/rooms.js'
import { cast, drawnGround, groundSheets, impactGround, surfaces } from '../src/surfaces.js'
import { walker } from '../src/walk.js'
import { firm, tread } from '../src/tread.js'

// A yard on level ground, ten metres up. Everything stands there with its outline alone, as most things
// in the town do, so on the ground it is a wall without an end.
const ground = 10, H = () => ground, material = new T.MeshLambertMaterial()
const box = (x, y, z, w, h, d) => new T.BoxGeometry(w, h, d).translate(x, ground + y + h / 2, z)
const outline = (x, z, w, d) => ({ ring: [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]] })
function yard(parts, rings, { closed = () => false, more = [], towers, movable, tread } = {}) {
  const scene = new T.Scene()
  for (const g of parts) scene.add(new T.Mesh(g, material))
  for (const o of more) scene.add(o)
  const seen = surfaces(scene)
  while (!seen.prepare(50));
  let time = 0
  const tops = drawnTops(seen, H, closed, () => time), said = []
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, season: 0, mode: 'walk', event: 'none' }
  const p = walker({ buildings: [], roads: [], rails: [], areas: [], lakes: [], streams: [], lines: [] }, s, true, H, H, rings, roofField(H),
    { movable, tread, rock: { ...climbable([], seen, closed, towers), tops, wet: () => 0, tell: kind => said.push(kind) }, chance: () => 1 })
  const feet = () => p.surface(s.x, s.z) + s.jump - ground
  const go = (seconds, right, back, until = () => false) => { for (let t = 0; t < seconds && !until(); t += 1 / 60) { p.step(1 / 60, right, back, false); time += 1000 / 60 } }
  const put = (x, z, yaw = 0) => { p.reset(); Object.assign(s, { x, z, yaw, jump: 0, climb: null, seat: null, hang: null, arms: 1 }); go(.1, 0, 0) }
  return { s, p, tops, said, feet, go, put, scene, seen, wait: ms => { time += ms } }
}
const near = (a, b, d, say = '') => assert.ok(Math.abs(a - b) <= d, `${say} ${a} is not ${b} within ${d}`)

test('contact uses the face plane without fetching shading normals from the graphics card', () => {
  const scene = new T.Scene(), slab = new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2)
  const path = new T.Mesh(slab, material)
  path.userData.ground = true
  scene.add(path)
  const seen = surfaces(scene)
  assert.ok(seen.prepare(Infinity))
  // Make the shading visibly different from the face normal.
  const { normal } = slab.attributes, { array } = normal
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, .6, .8, 0)
  let reads = 0
  Object.defineProperty(normal, 'array', { get() { reads++; return array } })
  const area = [-1, -1, -1, 1, 1, 1], ray = [.2, 1, .4, 0, -1, 0, 2]
  const floor = seen.contact(...area)
  const hit = cast(floor, ...ray)
  const tops = drawnTops(seen, () => -1)
  near(tops.under(.2, .4, 0, .18), 0, 1e-7)
  near(tops.height(.2, .4), 0, 1e-7)
  const rooms = drawnRooms(seen)
  assert.deepEqual(rooms.touch({}, ...ray), hit)
  near(rooms.below(.2, 1, .4, 1, 2)(.2, .4), 0, 1e-7)
  near(rooms.columns(-1, 1).down(.2, 1, .4), 0, 1e-7)
  near(drawnGround(seen, .2, 0, .4), 0, 1e-7)
  near(impactGround(seen, .2, 0, .4)(.2, .4), 0, 1e-7)
  let time = 0, height
  const paws = groundSheets(scene, () => time += 16)
  for (let i = 0; i < 10 && height == null; i++) height = paws(.2, -.04, .4)
  near(height, 0, 1e-7)
  let count = 0
  climbable([], seen).faces(...area, () => count++)
  assert.equal(count, floor.count)
  assert.equal(reads, 0)
  const painted = seen.collect(...area)
  assert.ok(reads > 0)
  assert.equal(painted.data[9], Math.fround(.6))
  assert.equal(floor.data[10], 1)
  near(hit.distance, 1, 1e-7)
  assert.deepEqual(hit, cast(painted, ...ray))
})

test('a stack holds whoever gets up on it and stays a wall for everybody on the ground', () => {
  const { s, p, feet, go, put } = yard([box(0, 0, 0, 3, 1.2, 2)], [outline(0, 0, 3, 2)])
  put(0, 3)
  go(3, 0, -1, () => s.z < 1.5)
  go(.3, 0, -1)
  near(s.z, 1.42, .1, 'stopped at the wall')
  assert.equal(feet(), 0)
  p.jump()
  go(2, 0, -1, () => !s.jump && feet() > 1)
  near(feet(), 1.2, .02, 'on top')
  assert.ok(Math.abs(s.z) < 1.1)
  // Along the top, and down on the other side.
  go(.3, 1, 0)
  near(feet(), 1.2, .02, 'still on top')
  go(3, 0, -1, () => s.z < -2)
  go(1, 0, 0)
  assert.deepEqual([feet(), s.climb], [0, null])
})

test('whatever is drawn between the knees and the eyes stops a person on foot', () => {
  const { s, go, put } = yard([box(0, 0, 0, 6, 3, 2), box(20, 0, 0, 6, .3, 2), box(40, 1.8, 0, 6, 1, 2)], [])
  put(0, 3)
  go(2, 0, -1)
  near(s.z, 1.15, .02, 'in front of the wall')
  // Askew it goes on along the wall.
  put(0, 1.5, Math.PI / 4)
  go(.4, 0, -1)
  const from = s.x
  go(.4, 0, -1)
  near(from - s.x, 3.8 * .4 * Math.SQRT1_2, .05, 'along the wall')
  for (const x of [20, 40]) {
    put(x, 3)
    go(2, 0, -1)
    assert.ok(s.z < -3, `stopped at ${s.z} by something low or high`)
  }
})

test('the opening view stands on the measured road without an extra step or camera dip', () => {
  const { s, p, feet, go } = yard([box(20, 0, 0, 6, .078, 4)], [])
  p.reset()
  Object.assign(s, { x: 20, z: 1, jump: 0, arms: 1 })
  p.step(0, 0, 0, false)
  near(feet(), .078, 1e-6)
  assert.deepEqual([s.x, s.z, s.bob], [20, 1, 0])
  assert.equal(p.step(1 / 60, 0, 0, false), false, 'already at rest on the first live frame')
  go(1.5, 0, -1)
  assert.ok(s.z < -2)
  assert.equal(feet(), 0)
})

test('following a walk link on a live frame settles on the ground without replaying a step', () => {
  const { s, p, feet, go } = yard([box(20, 0, 0, 6, .078, 4)], [])
  for (const dt of [1 / 60, .05, 1 / 120, .0004]) {
    p.reset()
    Object.assign(s, { x: 20, z: 1, jump: 0, arms: 1 })
    p.step(dt, 0, 0, false)
    near(feet(), .078, 1e-6)
    assert.equal(s.bob, 0)
    assert.equal(p.step(1 / 60, 0, 0, false), false, 'no camera motion to draw')
  }
  // Walking across the same kerb must still ease the view up.
  p.reset()
  Object.assign(s, { x: 20, z: 2.5 })
  p.step(1 / 60, 0, 0, false)
  go(.6, 0, -1, () => feet() > .05)
  near(feet(), .078, 1e-6)
  assert.ok(s.bob < -.01, 'smoothing on the actual step')
})

test('arriving with a stick tilted or crouch held starts on the paving before the first move', () => {
  const { s, p, feet } = yard([box(20, 0, 0, 6, .31, 4)], [])
  function arrive(prime, dt, z, back, crouch) {
    p.reset()
    Object.assign(s, { x: 20, z })
    if (prime) p.step(0, 0, 0, false)
    p.step(dt, 0, back, false, undefined, crouch)
    return [feet(), s.z, s.bob, s.crouch]
  }
  for (const dt of [0, .0004, .05]) {
    for (const z of [1, 2.02]) {
      for (const [back, crouch] of [[-1, false], [0, true], [-.5, true]]) {
        const fresh = arrive(true, dt, z, back, crouch)
        assert.deepEqual(arrive(false, dt, z, back, crouch), fresh)
      }
    }
  }
})

test('landing on another pavement after a step starts with a fresh footing', () => {
  const { s, p, feet, go } = yard([box(20, 0, 0, 6, .31, 4), box(30, 0, 0, 6, .19, 4)], [])
  p.reset()
  Object.assign(s, { x: 20, z: 2.5 })
  p.step(1 / 60, 0, 0, false)
  go(.6, 0, -1, () => feet() > .05)
  near(feet(), .31, 1e-6)
  assert.ok(s.bob < -.1)
  p.reset()
  Object.assign(s, { x: 30, z: 1 })
  p.step(1 / 120, 0, 0, false)
  near(feet(), .19, 1e-6)
  assert.equal(s.bob, 0)
})

test('the opening view starts with resting boots on the ground, including snow', () => {
  for (const ground of [tread('litter'), tread('sand'), { ...firm, snowDepth: .4, sink: .13 }]) {
    const { p, s } = yard([], [], { tread: () => ground })
    if (ground.snowDepth) s.season = 3
    const steps = []
    assert.ok(p.step(0, 0, 0, false, () => steps.push(s.z)))
    assert.ok(Math.abs(s.sink - ground.sink) < 1e-8)
    assert.equal(s.snowLift, ground.snowDepth ? ground.snowDepth - ground.sink : 0)
    assert.equal(p.step(1 / 60, 0, 0, false), false)
    assert.deepEqual(steps, [])
    assert.ok(p.step(1 / 60, 0, -1, false))
    assert.ok(s.z < 0)
  }
})

test('starting to move, changing conditions and standing in a bog still change the footing', () => {
  const sand = tread('sand')
  const { p, s } = yard([], [], { tread: () => s.weather === 'rain' ? firm : sand })
  p.step(0, 0, -1, false)
  assert.equal(s.sink, 0)
  p.step(1 / 60, 0, -1, false)
  assert.ok(s.sink > 0 && s.sink < sand.sink)
  p.reset()
  p.step(0, 0, 0, false)
  s.weather = 'rain'
  assert.ok(p.step(1 / 60, 0, 0, false))
  assert.ok(s.sink > 0 && s.sink < sand.sink)
  const bog = yard([], [], { tread: () => tread('bog') })
  bog.p.step(0, 0, 0, false)
  const first = bog.s.sink
  assert.ok(bog.p.step(.1, 0, 0, false))
  assert.ok(bog.s.sink > first)
})

test('an unmeasured street settles once without sending or drawing idle steps', () => {
  const { s, p, feet, tops } = yard([box(20, 0, 0, 6, .078, 4)], [])
  const { under } = tops
  let ready = false
  tops.under = (...args) => ready ? under(...args) : undefined
  const step = (back = 0, duck = false) => p.step(1 / 60, 0, back, false, undefined, duck)
  p.reset()
  Object.assign(s, { x: 20, z: 1 })
  assert.ok(step())
  for (let i = 0; i < 6; i++) assert.equal(step(), false)
  assert.equal(feet(), 0)
  ready = true
  assert.ok(step(), 'the new elevation needs a picture')
  near(feet(), .078, 1e-6)
  assert.equal(s.bob, 0)
  assert.equal(step(), false)
  ready = false
  p.reset()
  step()
  assert.equal(step(), false)
  assert.ok(step(-1))
  assert.ok(s.z < 1, 'input never waits for measurement')
  p.reset()
  step()
  assert.equal(step(), false)
  assert.ok(step(0, true))
  assert.ok(s.crouch > 0)
})

test('finishing the street measurement at the current height does not send a second step', () => {
  for (const support of [-Infinity, ground, ground + .01, ground + .02]) {
    const { p, s, feet, tops } = yard([], [])
    let ready = false, calls = 0
    tops.under = () => {
      calls++
      return ready ? support : undefined
    }
    const step = () => p.step(1 / 60, 0, 0, false)
    p.reset()
    Object.assign(s, { x: 20, z: 1 })
    assert.ok(step())
    assert.equal(step(), false)
    ready = true
    assert.equal(step(), false)
    const done = calls
    assert.equal(step(), false)
    assert.equal(calls, done)
    assert.equal(feet(), 0)
    s.z = 2
    assert.ok(step(), 'moving to a new location still needs a picture')
  }
})

test('a new position while waiting for the paving still needs a step at the same height', () => {
  const { p, s, tops } = yard([], [])
  tops.under = () => undefined
  p.reset()
  Object.assign(s, { x: 20, z: 1 })
  assert.ok(p.step(1 / 60, 0, 0, false))
  assert.equal(p.step(1 / 60, 0, 0, false), false)
  s.x++
  assert.ok(p.step(1 / 60, 0, 0, false))
})

test('jumping and moved supports still take effect while the street is measured', () => {
  let at = -Infinity
  const movable = { changes: 0, stops() {}, car() {}, beside() {}, footing: () => at }
  const { p, s, feet, tops } = yard([], [], { movable })
  tops.under = () => undefined
  const step = () => p.step(1 / 60, 0, 0, false)
  p.reset()
  step()
  assert.equal(step(), false)
  p.jump()
  assert.ok(step())
  assert.ok(s.jump > 0)
  p.reset()
  step()
  assert.equal(step(), false)
  at = ground + .18
  movable.changes++
  assert.ok(step())
  near(feet(), .18, 1e-6)
})

test('things put down by hand rest on the same paving as the walker', () => {
  const { p, put, feet } = yard([box(20, 0, 0, 6, .08, 4)], [])
  put(20, 0)
  near(feet(), .08, 1e-6)
  const sled = p.dropPoint(0, .86)
  near(sled.y, ground + feet(), 1e-6)
  near(sled.z, -.86, 1e-6)
  // Reach beyond the edge of the paving. The item follows the ground
  // there even though the walker is still standing eight cm above it.
  put(20, -1.7)
  near(feet(), .08, 1e-6)
  near(p.dropPoint(0, .86).y, ground, 1e-6)
})

test('feet stand on a road and on steps as they are drawn, and go over a kerb stone', () => {
  // A road, three steps up to a slab with a way down over its edge, and a kerb.
  const steps = [1, 2, 3].map(n => box(20, 0, -.3 * n, 2, .17 * n, .3))
  const { s, p, feet, go, put } = yard([box(0, 0, 0, 6, .08, 4), ...steps, box(20, 0, -2.05, 2, .51, 2), box(40, 0, 0, 6, .15, .15)], [])
  const walk = x => {
    const heights = new Set()
    put(x, 3)
    go(3, 0, -1, () => { heights.add(+feet().toFixed(3)); return s.jump || s.z < -4 })
    assert.ok(s.z < -4, `stopped at ${s.z}`)
    return [...heights]
  }
  assert.deepEqual(walk(0), [0, .08], 'on the road')
  assert.equal(feet(), 0, 'beside it')
  put(0, 0)
  go(.5, 0, 0)
  near(feet(), .08, 1e-6, 'put down on it')
  assert.equal(p.step(1 / 60, 0, 0, false), false, 'at rest')
  // The feet of a friend's figure: on the road, on a step and in the grass.
  assert.deepEqual([[1, 1, .08], [20, -.6, .34], [1, 5, .08]].map(([x, z, y]) => +(p.footing(x, z, 10 + y) - 10).toFixed(3)), [.08, .34, 0])
  p.jump()
  go(2, 0, 0, () => !s.jump)
  near(feet(), .08, 1e-6, 'back on the road')
  put(20, 3)
  go(3, 0, -1, () => s.z < -1.5)
  near(feet(), .51, 1e-6, 'up on the slab')
  go(3, 0, 1, () => s.z > 1)
  assert.deepEqual([feet(), s.jump], [0, 0])
  assert.deepEqual(walk(40), [0], 'over the kerb')
})

test('rails and poles are in the way of somebody on foot, wires and blades of grass are not', () => {
  const rod = (x, a, b, r) => {
    const from = new T.Vector3(...a), along = new T.Vector3(...b).sub(from), turn = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
    return new T.CylinderGeometry(r, r, along.length(), 6).applyQuaternion(turn).translate(from.x + along.x / 2 + x, ground + from.y + along.y / 2, along.z / 2)
  }
  const lines = [[[-3, 1, 0], [3, 1, 0]], [[-3, .1, 0], [3, 2.6, 0]], [[0, 0, 0], [0, 3, 0]]]
  const { s, go, put } = yard(lines.flatMap(([a, b], i) => [rod(20 * i, a, b, .04), rod(20 * i + 10, a, b, .008)]), [])
  lines.forEach((_, i) => {
    put(20 * i + .001, 1)
    go(1, 0, -1)
    assert.ok(s.z > 0 || Math.abs(s.x - 20 * i) > .1, `through rod ${i} at ${s.x}`)
    put(20 * i + 10, 1)
    go(1, 0, -1)
    near(s.x, 20 * i + 10, .01, 'wire')
    assert.ok(s.z < -2, `held by wire ${i} at ${s.z}`)
  })
})

test('a shoulder against one wall does not let anybody walk through the next', () => {
  const { tops, s, go, put } = yard([box(-.5, 0, 0, 1, 3, 6), box(1, 0, -.5, 2, 3, 1)], [])
  for (const x of [.06, .11, .15]) {
    const hit = tops.stop(x, .13, x, .17, ground + .5, ground + 1.8)
    assert.ok(hit, `missing the end wall at ${x}`)
    near(hit.z, 0, .001)
    put(x, 2)
    go(1, 0, -1)
    near(s.z, .15, .05, 'stopped in the corner')
    go(1, 0, 1)
    assert.ok(s.z > 2, 'backed out')
  }
})

test('walking along a wall does not catch on joints between panels', () => {
  const { tops } = yard([box(-.5, 0, 1, 1, 3, 2), box(-.5, 0, -1, 1, 3, 2)], [])
  for (const x of [.06, .11, .149]) {
    for (let z = .22; z > -.1; z -= .04)
      assert.equal(tops.stop(x, z - .04, x, z, ground + .5, ground + 1.8), null)
  }
})

test('nobody is caught by a thing they are in already', () => {
  const sheets = new T.Mesh(box(20, 0, 0, 2, 3, 2), new T.MeshLambertMaterial({ side: T.DoubleSide }))
  const { s, go, put } = yard([box(0, 0, 0, 2, 3, 2)], [], { more: [sheets] })
  // In the middle, with the face right behind one of its sides and right in front of it.
  for (const [x, z] of [[0, 0], [0, .95], [0, 1.05], [20, .94], [20, 1.06]]) {
    put(x, z, Math.PI)
    go(1, 0, -1)
    assert.ok(s.z > 3, `still at ${s.z} from ${z}`)
  }
})

test('nobody stands up through a table that they have crept under, and everybody does beside it', () => {
  const { s, p, put } = yard([box(0, 1.25, 0, 2, .05, 2)], [])
  const creep = (n, back, low) => { for (let i = 0; i < n; i++) p.step(1 / 60, 0, back, false, undefined, low) }
  put(0, 2.5)
  creep(10, 0, true)
  creep(80, -1, true)
  creep(30, 0, false)
  assert.ok(Math.abs(s.z) < .8 && s.crouch > .6, `at ${s.z}, ${s.crouch} low`)
  creep(150, -1, false)
  assert.ok(s.z < -1 && s.crouch === 0, `upright behind it at ${s.z}`)
})

test('a fence with a known top is climbed over as before', () => {
  const { s, p, feet, go, put } = yard([box(0, 0, 0, 6, 1.9, .1)], [{ ...outline(0, 0, 6, .1), height: 1.9 }])
  put(0, 1.5)
  go(1, 0, -1)
  assert.ok(s.z > .1 && s.z < .25, `in front of it at ${s.z}`)
  p.jump()
  go(2, 0, -1)
  assert.ok(s.z < -1 && !feet(), `behind it at ${s.z}, ${feet()}`)
})

test('from the ground one can tell that a jump would lead up there', () => {
  const { s, p, put } = yard([box(0, 0, 0, 3, 2, 3), box(8, 0, 0, 3, 4.5, 3)], [outline(0, 0, 3, 3), outline(8, 0, 3, 3)])
  put(0, 1.9)
  assert.ok(p.canPull(0, -1), 'towards the stack')
  assert.ok(!p.canPull(0, 1) && !s.jump, 'not away from it')
  put(8, 1.9)
  assert.ok(!p.canPull(0, -1), 'too high')
})

test('a top has to hold a foot, and rails, wires and slopes do not', () => {
  const slope = new T.BoxGeometry(2, .1, 2).rotateX(1).translate(30, ground + 1.5, 0)
  const { tops } = yard([box(0, 1, 0, .06, .06, 4), box(10, 0, 0, .1, 1.5, .1), slope, box(20, .8, 0, 2, .05, .3)], [])
  assert.equal(tops.height(0, 0), -Infinity, 'a rail')
  assert.equal(tops.height(10, 0), -Infinity, 'a post')
  assert.equal(tops.height(30, 0), -Infinity, 'a slope')
  near(tops.height(20, 0), ground + .85, 1e-4, 'a board')
  assert.equal(tops.height(20, 0, ground + .5), -Infinity, 'not from below')
  assert.equal(tops.height(20, .3), -Infinity, 'beside the board')
})

test('hands go over a fence that is too thin to stand on', () => {
  const { s, p, feet, go, put, said } = yard([box(0, 0, 0, 5, 2, .05)], [outline(0, 0, 5, .12)])
  put(0, 1.4)
  go(.4, 0, -1)
  near(s.z, .47, .1)
  p.jump()
  let high = 0
  go(2.5, 0, -1, () => { high = Math.max(high, feet()); return s.z < -.4 && !s.jump && !p.climbing })
  assert.ok(s.z < -.4 && feet() < .1, `behind the fence at ${s.z}, ${feet()}`)
  assert.ok(high > 1.95 && high < 2.4, `over the top at ${high}`)
  assert.ok(said.includes('over'))
  // On the ground nobody goes through it.
  put(0, -1.4, Math.PI)
  go(2, 0, -1)
  assert.ok(s.z < -.3, s.z)
})

test('a lattice tower is climbed from its corners as well as from its sides', () => {
  // Four legs with rungs and crosses between them, like the floodlight towers by the railway. The
  // hands see the far side through the near one.
  const bars = [], half = .85, bar = (x, y, z, X, Y, Z, w = .07) => {
    const long = Math.hypot(X - x, Y - y, Z - z), g = new T.BoxGeometry(w, long, w)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(X - x, Y - y, Z - z).divideScalar(long)))
    bars.push(g.translate((x + X) / 2, ground + (y + Y) / 2, (z + Z) / 2))
  }
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]]
  corners.forEach(([x, z], i) => {
    const [X, Z] = corners[(i + 1) % 4]
    bar(x, 0, z, x, 12, z, .12)
    for (let y = 0; y < 12; y++) {
      bar(x, y + .6, z, X, y + .6, Z)
      bar(x, y + .6, z, X, y + 1.6, Z)
      bar(X, y + .6, Z, x, y + 1.6, z)
    }
  })
  const { s, p, feet, go, put } = yard(bars, [outline(0, 0, 2 * half, 2 * half)], { towers: [[0, 0]] })
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, from = `from ${k * 22.5}°`
    put(4 * Math.sin(a), 4 * Math.cos(a), a)
    let up = 0
    // Walk against it and jump, as anybody would, and then just go on.
    for (let i = 0; i < 60 && up < 8; i++) {
      if (!s.climb && !s.jump && Math.hypot(s.x, s.z) < 2.2) p.jump()
      go(.5, 0, -1)
      up = Math.max(up, feet())
    }
    assert.ok(up >= 8, `${from}: ${up.toFixed(1)} m`)
  }
  // The same bars anywhere else are no way up.
  const fence = yard(bars.map(g => g.clone()), [outline(0, 0, 2 * half, 2 * half)])
  fence.put(0, 3)
  for (let i = 0; i < 12; i++) { fence.p.jump(); fence.go(1, 0, -1) }
  assert.ok(!fence.s.climb && fence.feet() < 2, `${fence.feet()}`)
  // Through the gaps there is nothing to stand on, and a single pole gives no hold.
  const pole = yard([box(0, 0, 0, .1, 9, .1)], [outline(0, 0, .1, .1)])
  pole.put(0, 2)
  for (let i = 0; i < 6; i++) { pole.p.jump(); pole.go(1, 0, -1) }
  assert.ok(!pole.s.climb && pole.feet() < 2)
})

test('an open wagon is climbed into and out of again', () => {
  const [w, d, thin] = [6, 2.8, .08], side = [box(0, 1.45, -d / 2, w, 1.7, thin), box(0, 1.45, d / 2, w, 1.7, thin), box(-w / 2, 1.45, 0, thin, 1.7, d), box(w / 2, 1.45, 0, thin, 1.7, d)]
  // The ribs of the sides are what hands and boots find.
  const ribs = [-1, 1].flatMap(k => Array.from({ length: 9 }, (_, i) => box(0, 1.5 + .18 * i, k * (d / 2 + .06), w, .05, .06)))
  const { s, p, feet, go, put } = yard([box(0, .9, 0, w, .55, d), ...side, ...ribs, box(0, 0, 0, w, .9, .4)], [outline(0, 0, w, d + .2)])
  put(0, 3)
  go(.6, 0, -1)
  p.jump()
  go(20, 0, -1, () => !s.climb && !p.climbing && !s.jump && feet() > 1)
  near(feet(), 1.45, .03, 'on the floor of the wagon')
  assert.ok(Math.abs(s.z) < 1.3, s.z)
  go(.5, 0, 1)
  assert.ok(Math.abs(s.z) < 1.35, 'the sides are walls from inside too')
  go(1.5, 0, -1)
  p.jump()
  go(8, 0, -1, () => s.z < -1.6 && !s.climb && !p.climbing && !s.jump)
  assert.ok(s.z < -1.6 && feet() < .1, `out again at ${s.z}, ${feet()}`)
})

test('behind a high wall the body drops from its top, and over one that is too high nobody goes', () => {
  // Three metres and a half on the far side, two on this one.
  const over = high => {
    const v = yard([box(0, 0, 0, 6, high, .1), box(0, 0, 1.6, 6, high - 2.2, 3.1)], [outline(0, 0, 6, .1), { ...outline(0, 1.6, 6, 3.1), height: high - 2.2 }]), { s, p, feet, go, put } = v
    put(0, 1.5)
    near(feet(), high - 2.2, .01)
    go(.5, 0, -1)
    p.jump()
    go(3, 0, -1, () => { assert.ok(!s.climb, 'nobody hangs on a wall'); return false })
    return v
  }
  const low = over(3.6)
  assert.ok(low.feet() < .1 && low.s.z < -.4, `down at ${low.feet()}, ${low.s.z}`)
  assert.ok(!low.s.limp && !low.s.seat)
  const high = over(5.2)
  assert.ok(high.s.z > 0 && high.feet() > 2.9, `still on this side at ${high.feet()}, ${high.s.z}`)
})

test('under an eave the hands find its edge, and a beam beside the knees stops no jump', () => {
  const roof = box(0, 2.5, 0, 4, .12, 3), { s, p, feet, go, put } = yard([roof, box(0, 0, 0, 3, 2.5, .2), box(12, .7, .5, 3, .1, .5)], [outline(0, 0, 3, .2)])
  put(0, 1)
  p.jump()
  let high = 0
  go(.9, 0, 0, () => { high = Math.max(high, feet()); return false })
  near(high, 2.5 - 1.87, .06, 'the head stops at the roof')
  p.jump()
  go(3, 0, -1, () => feet() > 2.5 && !p.climbing && !s.jump)
  near(feet(), 2.62, .02, 'on the roof')
  put(12, .5)
  p.jump()
  high = 0
  go(.4, 0, 0, () => { high = Math.max(high, feet()); return false })
  assert.ok(high > 1.2, high)
})

test('a top goes where its thing goes, and nobody stands on what lives or is closed', () => {
  const cart = new T.Mesh(new T.BoxGeometry(2, 1, 2), material), cow = new T.Mesh(new T.BoxGeometry(2, 1, 2), material)
  cart.position.set(0, ground + .5, 0)
  cow.position.set(10, ground + .5, 0)
  cow.userData.alive = true
  const { tops, scene, wait } = yard([box(20, 0, 0, 2, 1, 2)], [], { closed: x => x > 15, more: [cart, cow] })
  scene.updateMatrixWorld(true)
  near(tops.height(0, 0), ground + 1, 1e-4)
  assert.equal(tops.height(10, 0), -Infinity, 'a cow')
  assert.equal(tops.height(20, 0), -Infinity, 'closed')
  cart.position.x = 4
  cart.updateMatrixWorld(true)
  assert.equal(tops.height(0, 0), -Infinity, 'it has left')
  wait(5000)
  near(tops.height(4, 0), ground + 1, 1e-4, 'it is here now')
})

test('fixed objects stop feet in their local frame, including the open space beside a round post', () => {
  const wall = new T.Mesh(new T.BoxGeometry(4, 3, .2), material)
  wall.position.set(5, ground + 1.5, 2)
  wall.rotation.y = Math.PI / 2
  const post = new T.InstancedMesh(new T.CylinderGeometry(.5, .5, 2, 16), material, 1)
  post.position.set(10, ground + 1, 0)
  post.setMatrixAt(0, new T.Matrix4().makeTranslation(2, 0, 0))
  for (const mesh of [wall, post]) {
    mesh.updateMatrix()
    mesh.matrixAutoUpdate = false
  }
  const { tops, s, go, put } = yard([], [], { more: [wall, post] })
  put(4, 2)
  go(1, 1, 0)
  near(s.x, 4.75, .05, 'rotated wall')
  put(12, 2)
  go(1, 0, -1)
  near(s.z, .65, .05, 'post')
  assert.equal(tops.stop(12.51, .58, 12.51, .7, ground + .5, ground + 1.8), null)
})

test('a step on the pavement skips the faces of furniture and moving things, a climb still finds them', () => {
  const shelf = new T.Mesh(new T.BoxGeometry(1, 1.5, 1), new T.MeshBasicMaterial())
  const cart = new T.Mesh(new T.BoxGeometry(1, 1, 1), material)
  shelf.position.set(.8, ground + .75, 1)
  cart.position.set(2.2, ground + .5, 1)
  const { tops } = yard([box(1.5, 0, 1.5, 3, .03, 3)], [], { more: [shelf, cart] })
  const reads = new Set()
  for (const mesh of [shelf, cart]) {
    const { position } = mesh.geometry.attributes, { array } = position
    Object.defineProperty(position, 'array', { get() { reads.add(mesh); return array } })
  }
  near(tops.under(.8, 1, ground, .2), ground + .03, 1e-5)
  assert.equal(tops.stop(2.2, .45, 2.2, .25, ground + .5, ground + 1.8), null)
  assert.equal(reads.size, 0)
  near(tops.height(.8, 1), ground + 1.5, 1e-5)
  near(tops.height(2.2, 1), ground + 1, 1e-5)
  assert.equal(reads.size, 2)
})

test('a refurnished street loses the old wall and gains the new step as soon as it is measured', () => {
  const frontage = new T.Group()
  const wall = new T.Mesh(box(0, 0, 0, 1, 2, 1), material)
  wall.matrixAutoUpdate = false
  frontage.add(wall)
  const { scene, seen, tops } = yard([], [], { more: [frontage] })
  const blocked = x => !!tops.stop(x, .61, x, .71, ground + .5, ground + 1.8)
  const refresh = () => { seen.refresh(); while (!seen.prepare(20)); }
  assert.ok(blocked(0) && !blocked(2))
  near(tops.height(0, 0), ground + 2, .001)
  // Re-use the same object in a new position without a query at its old one.
  frontage.position.x = 2
  refresh()
  assert.ok(!blocked(0) && blocked(2))
  assert.equal(tops.height(0, 0), -Infinity)
  wall.geometry = box(0, 0, 0, 1, .18, 1)
  refresh()
  assert.ok(!blocked(2))
  near(tops.under(2, 0, ground, .37), ground + .18, .001)
  scene.remove(frontage)
  refresh()
  assert.equal(tops.under(2, 0, ground, .37), -Infinity)
})
