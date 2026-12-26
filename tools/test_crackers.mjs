import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { crackerIds, crackerKinds, isCracker, strikeTime, throwTime } from '../src/crackerPlan.js'
import { crackerModel, prop } from '../src/crackerModel.js'
import { bangKick, crackerPlay, maxLive, readCracker, smokeLife } from '../src/crackers.js'
import { crackerView } from '../src/crackerView.js'
import { crackerLevel, crackerNoise, crackerSounds } from '../src/crackerSound.js'
import { heldItem, pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { drawnRooms } from '../src/rooms.js'
import { drawnGround, surfaces } from '../src/surfaces.js'
import { position, readPosition } from '../src/walkParty.js'
import { bounds } from '../src/walk.js'
import { crackerStand, rocketStand, sunAction, sunPacks } from '../src/sunPlan.js'
import { shopPoint } from '../src/shopPlan.js'

const none = () => null
function thrower({ season = 3, wall = () => false, lake = () => null, rooms, reduced, drawn } = {}) {
  const bag = pocket(undefined, none)
  const s = { mode: 'walk', x: 100, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season, crackerLit: 0, crackerThrow: Infinity }
  const player = {
    surface: () => 7, snowBlocked: wall, waterAt: lake, velocity: () => ({ x: 0, z: 0 }), climbing: false, onRoof: false,
  }
  const heard = [], sent = [], spent = []
  const play = crackerPlay({ s, player, bag, rooms, reduced, drawn,
    sound: (kind, at) => heard.push([kind, { ...at }]), send: shot => sent.push(shot), spent: kind => spent.push(kind) })
  const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) play.step(1 / 60) }
  const hold = (kind, count = 5) => {
    bag.takeCrackers(kind, count)
    s.cracker = kind
  }
  return { bag, s, player, heard, sent, spent, play, run, hold, sounds: () => heard.map(([kind]) => kind) }
}

test('the till offers party poppers and both firecrackers beside the rockets and sparklers', () => {
  assert.deepEqual(sunPacks, ['poppers', 'petards', 'owls', 'rockets', 'sparklers'])
  const offers = new Set(), order = []
  const d = 3.9
  for (let u = 3.1; u < 6.4; u += .05) {
    const [x, z] = shopPoint((crackerStand.x + rocketStand.x) / 2, -d)
    const [tx, tz] = shopPoint(u, -crackerStand.d)
    const s = { mode: 'walk', x, z, yaw: Math.atan2(x - tx, z - tz), pitch: .3, sunUpper: true, jump: 0, sunDoors: [] }
    const offer = sunAction(s)
    if (sunPacks.includes(offer) && !offers.has(offer)) order.push(offer)
    offers.add(offer)
  }
  assert.deepEqual(order, sunPacks)
})

test('held and thrown firecrackers share buffers but burn down independently and reset', () => {
  for (const kind of crackerIds) {
    const held = crackerModel(kind), thrown = crackerModel(kind)
    const owl = kind === 'owls', moving = m => (owl ? m.children[0] : m).geometry
    const a = moving(held), b = moving(thrown)
    assert.equal(a.index, b.index)
    assert.equal(a.attributes.position, b.attributes.position)
    const initial = held.userData.burn().clone()
    thrown.userData.burn()
    const full = { ...b.drawRange }
    let y = initial.y
    for (const fraction of [.25, .5, .75, 1]) {
      const point = held.userData.burn(fraction)
      assert.ok(point.y < y && point.toArray().every(Number.isFinite))
      y = point.y
      assert.ok(a.drawRange.count > 0 && a.drawRange.count < full.count)
      assert.deepEqual(b.drawRange, full)
      if (owl) {
        const p = a.attributes.position
        const tip = new T.Vector3()
        const last = Math.max(...a.index.array.subarray(0, a.drawRange.count))
        tip.fromBufferAttribute(p, last).add(held.children[0].position)
        assert.ok(Math.abs(point.distanceTo(tip) - .0021) < .0002)
      }
    }
    assert.deepEqual(held.userData.burn(), initial)
    assert.deepEqual(a.drawRange, full)
  }
  for (const id of ['box', 'lighter']) assert.equal(prop(id).geometry, prop(id).geometry)
})

test('packs keep their count between visits', () => {
  const saved = new Map()
  const storage = () => ({ getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v), removeItem: k => saved.delete(k) })
  const bag = pocket(undefined, storage)
  assert.equal(bag.useCracker('petards'), false)
  bag.takeCrackers('petards', 20)
  bag.takeCrackers('owls', 4)
  bag.takeCrackers('owls', -3)
  assert.ok(bag.useCracker('petards'))
  const again = pocket(undefined, storage)
  assert.equal(again.crackers('petards'), 19)
  assert.equal(again.crackers('owls'), 4)
  assert.equal(heldItem({ cracker: 'owls' }), 'owls')
  assert.ok(isCracker('owls') && !isCracker('rockets') && !isCracker('toString'))
})

test('a firecracker is struck, thrown, bounces, rests on the ground and bangs once', () => {
  for (const kind of crackerIds) {
    const { s, play, run, hold, sounds, bag, sent, heard } = thrower({ season: 1 })
    hold(kind)
    assert.equal(play.use(), 'lit')
    assert.equal(bag.crackers(kind), 4)
    assert.ok(s.crackerLit > 0)
    assert.equal(play.use(), 'throw', 'a quick second click waits for the flame')
    run(strikeTime - .1)
    assert.equal(sent.length, 0)
    run(.2)
    assert.equal(sent.length, 1)
    assert.deepEqual(readCracker(JSON.stringify(sent[0])), sent[0])
    assert.equal(s.crackerLit, 0)
    assert.equal(play.use(), undefined, 'the arm is still swinging')
    run(2.6)
    const [p] = play.live
    assert.ok(p.rest && Math.abs(p.y - 7 - crackerKinds[kind].size) < 1e-6)
    const flew = Math.hypot(p.x - 100, p.z)
    assert.ok(flew > 4 && flew < 14, kind + ' flew ' + flew)
    assert.ok(p.z < 0, 'it goes where you look')
    run(crackerKinds[kind].fuse)
    assert.equal(play.live.length, 0)
    const [light, bang] = kind === 'owls' ? ['lighter', 'boom'] : ['strike', 'pop']
    assert.deepEqual(sounds(), [light, 'toss', bang])
    assert.equal(heard.at(-1)[1].wet, false)
    run(smokeLife[kind])
    assert.equal(play.blasts.length, 0)
    assert.equal(play.step(1 / 60), false, 'nothing left to draw')
  }
})

test('one held too long slips away in time, and every way of putting it down lets go', () => {
  for (const kind of crackerIds) {
    const { play, run, hold, sent } = thrower()
    hold(kind)
    play.use()
    run(crackerKinds[kind].hold - .1)
    assert.equal(sent.length, 0)
    run(.2)
    assert.equal(sent.length, 1)
    assert.ok(sent[0].left > 1.4, 'with time to step back')
  }
  const ways = {
    away: ({ s }) => { s.cracker = null }, swim: ({ s }) => { s.swimming = true }, climb: ({ player }) => { player.climbing = true },
    travel: ({ s }) => { s.x += 400 }, map: ({ s }) => { s.mode = 'map' },
  }
  for (const [name, change] of Object.entries(ways)) {
    const game = thrower()
    game.hold('petards')
    game.play.use()
    game.run(.6)
    change(game)
    game.run(.1)
    assert.equal(game.s.crackerLit, 0, name)
    assert.equal(game.sent.length, 1, name)
    assert.ok(Math.hypot(game.sent[0].x - 100, game.sent[0].z) < 1, name + ' drops it where it was lit')
  }
})

test('the last one from a pack leaves the hand after the throw', () => {
  const { s, play, run, hold, spent } = thrower()
  hold('petards', 1)
  play.use()
  run(.5)
  play.use()
  run(.2)
  assert.deepEqual(spent, [])
  run(throwTime)
  assert.deepEqual(new Set(spent), new Set(['petards']))
  s.cracker = null
  run(.2)
  assert.equal(play.use(), undefined)
})

test('walls send it back, roofs hold it and lakes swallow it', () => {
  const house = thrower({ season: 1, wall: (x, y, z) => z < -3 && y < 12 })
  house.hold('petards')
  house.play.use()
  house.run(.4)
  house.play.use()
  house.run(1.6)
  assert.ok(house.play.live[0].z > -3.01)
  const roof = thrower({ season: 1, wall: (x, y, z) => z < -3 && y < 8.2 })
  roof.s.pitch = -.5
  roof.hold('petards')
  roof.play.use()
  roof.run(.4)
  roof.play.use()
  roof.run(3)
  assert.ok(roof.play.live[0].rest && roof.play.live[0].y > 8.1)
  const porch = thrower({ season: 1, wall: (x, y, z) => y > 9.4 && y < 10 })
  porch.s.pitch = -1.2
  porch.hold('petards')
  porch.play.use()
  porch.run(.4)
  porch.play.use()
  porch.run(3)
  assert.ok(porch.play.live[0].rest && porch.play.live[0].y < 7.1, 'a canopy overhead sends it back down')
  const pond = (x, z) => z < -3 ? { level: 6.9, depth: 1 } : null
  for (const [kind, wet] of [['petards', 'plunk'], ['owls', 'depth']]) {
    const lake = thrower({ season: 1, lake: pond })
    lake.player.surface = (x, z) => z < -3 ? 5.4 : 7
    lake.hold(kind)
    lake.play.use()
    lake.run(.4)
    lake.play.use()
    lake.run(6)
    assert.deepEqual(lake.sounds().slice(-2), ['drop', wet])
    assert.equal(lake.play.blasts.at(-1).y, 6.9)
  }
  const ice = thrower({ season: 3, lake: pond })
  ice.hold('petards')
  ice.play.use()
  ice.run(.4)
  ice.play.use()
  ice.run(5)
  assert.equal(ice.sounds().at(-1), 'pop', 'a frozen lake is solid')
})

// A shop with a deep counter along the back wall, and a ceiling.
function shop(options) {
  const scene = new T.Scene(), skin = new T.MeshLambertMaterial()
  const box = (w, h, d, x, y, z) => scene.add(new T.Mesh(new T.BoxGeometry(w, h, d).translate(x, y, z), skin))
  box(8, .2, 8, 100, 6.9, -2)
  box(8, .2, 8, 100, 9.8, -2)
  box(8, 3, .2, 100, 8.4, -4.1)
  box(8, 1, 2.1, 100, 7.5, -2.95)
  scene.updateMatrixWorld()
  const index = surfaces(scene)
  while (!index.prepare(20));
  const game = thrower({ rooms: drawnRooms(index), wall: (x, y, z) => z < -3.9, ...options })
  game.player.room = (x, y, z) => Math.abs(x - 100) < 4 && z < 2 && z > -4 ? { name: 'shop', floor: 7, ceiling: 9.7 } : undefined
  return game
}
function throwOne(game, kind, pitch) {
  game.s.pitch = pitch
  game.hold(kind)
  assert.equal(game.play.use(), 'lit')
  game.run(.4)
  game.play.use()
}

test('indoors it lands on the counter you see and stays between the walls and the ceiling', () => {
  for (const kind of ['petards', 'owls']) {
    const game = shop()
    throwOne(game, kind, 0)
    const seen = []
    for (let i = 0; i < 600 && !game.play.blasts.length; i++) {
      game.play.step(1 / 60)
      if (game.play.live[0]) seen.push({ ...game.play.live[0] })
    }
    for (const p of seen) assert.ok(p.y > 7 && p.y < 9.7 && p.z > -4, kind)
    const [b] = game.play.blasts
    assert.ok(Math.abs(b.y - 8 - crackerKinds[kind].size) < .02, kind + ' lies on the counter at ' + b.y)
    assert.equal(b.room, 'shop')
    assert.ok(!b.snow && b.floor === 7 && b.ceiling === 9.7, 'no snow is thrown up in a shop')
    assert.equal(game.heard.at(-1)[1].room, 'shop')
  }
  for (const pitch of [-1.4, -.6, 0, 1.2]) {
    const game = shop()
    throwOne(game, 'owls', pitch)
    for (let i = 0; i < 600 && !game.play.blasts.length; i++) {
      game.play.step(1 / 60)
      for (const p of game.play.live) assert.ok(p.y > 7 && p.y < 9.7 && p.z > -4, 'thrown at ' + pitch)
    }
    assert.equal(game.play.blasts.length, 1)
  }
})

test('it still works indoors before the shelves are measured', () => {
  const game = shop({ rooms: { ready: false, touch: () => {}, below: () => {} } })
  throwOne(game, 'petards', 0)
  game.run(1.6)
  const [p] = game.play.live
  assert.ok(p.y >= 7 && p.y < 7.1 && p.z > -4)
})

test('it rests on the ground you see, even if that is measured late', () => {
  let ready = false
  const game = thrower({ season: 1, drawn: () => ready ? 7.07 : undefined })
  game.hold('owls')
  game.play.use()
  game.run(.4)
  game.play.use()
  game.run(3)
  assert.equal(game.play.live[0].lift, 0)
  ready = true
  game.run(3)
  const { size } = crackerKinds.owls
  assert.ok(Math.abs(game.play.blasts[0].y - 7.07 - size) < 1e-6)
})

test('friends hear and see the same bang in the same place', () => {
  const near = thrower(), far = thrower()
  far.s.x = 180
  near.hold('owls')
  near.play.use()
  near.run(.8)
  near.play.use()
  near.run(1 / 60)
  far.play.receive(readCracker(JSON.stringify(near.sent[0])))
  near.run(5)
  far.run(5.1)
  const [a, b] = [near, far].map(({ heard }) => heard.at(-1)[1])
  assert.equal(far.sounds().at(-1), 'boom')
  for (const k of ['x', 'y', 'z']) assert.ok(Math.abs(a[k] - b[k]) < .02, k)
  assert.equal(a.seed, b.seed)
  assert.equal(far.play.kick(), null, 'too far off to feel')
  for (let i = 0; i < maxLive + 9; i++) far.play.receive({ ...near.sent[0], left: 5, seed: i })
  assert.equal(far.play.live.length, maxLive)
})

test('bad throws from the network are ignored', () => {
  const good = { kind: 0, x: 100, y: 8, z: 0, vx: 1, vy: 2, vz: -9, left: 3, seed: 5, at: 1 }
  assert.deepEqual(readCracker(JSON.stringify({ ...good, name: 'extra' })), good)
  for (const bad of [{ kind: 2 }, { kind: '0' }, { kind: -1 }, { x: bounds.east + 1 }, { y: 999 }, { vx: 400 }, { vz: null },
    { left: 0 }, { left: 99 }, { seed: -1 }, { seed: 1.5 }, { at: 'now' }])
    assert.equal(readCracker(JSON.stringify({ ...good, ...bad })), undefined, JSON.stringify(bad))
  for (const text of ['', 'null', '[]', '{']) assert.equal(readCracker(text), undefined)
})

test('the view shakes briefly close by and never with reduced motion', () => {
  assert.ok(bangKick(.03, 1).pitch > .01)
  assert.equal(bangKick(.5, 1), null)
  assert.equal(bangKick(.03, 1, true), null)
  for (let t = 0; t < .42; t += .01) assert.ok(Math.abs(bangKick(t, 1).pitch) < .025)
})

test('every sound starts cleanly, ends in silence and stays below full scale', () => {
  assert.deepEqual([...crackerSounds].sort(), ['boom', 'boomInside', 'depth', 'drop', 'lighter', 'plunk', 'pop', 'popInside', 'popper', 'popperInside', 'strike', 'toss'])
  for (const kind of crackerSounds) {
    const noise = crackerNoise(kind)
    const wave = noise.samples ?? noise
    let peak = 0
    for (const v of wave) {
      assert.ok(Number.isFinite(v), kind)
      peak = Math.max(peak, Math.abs(v))
    }
    assert.ok(peak > .05 && peak <= 1, kind + ' peaks at ' + peak)
    assert.ok(Math.abs(wave.at(-1)) < .02, kind + ' stops with a click')
  }
  for (const kind of ['pop', 'boom']) {
    assert.ok(crackerLevel(kind, 2) > crackerLevel(kind, 60))
    assert.ok(crackerLevel(kind, 2) <= 1.2)
  }
  assert.ok(crackerLevel('boom', 200) > crackerLevel('pop', 200))
})

// Nothing is painted here.
function canvas(t) {
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  globalThis.Path2D ??= class { constructor() { return pen } }
  t.after(() => { delete globalThis.document })
}

test('a bang in the air marks the ground close below it, or nothing at all', t => {
  canvas(t)
  const lies = [], town = new T.Scene()
  // The turf you see is a little above the simplified ground.
  town.add(new T.Mesh(new T.BoxGeometry(20, .2, 20).translate(100, 6.96, 0), new T.MeshLambertMaterial()))
  town.updateMatrixWorld()
  const index = surfaces(town)
  while (!index.prepare(20));
  for (const [floor, rooms] of [[7], [7.06, drawnRooms(index)]]) for (const kind of [0, 1]) for (let left = .1; left < 2.6; left += .1) {
    const { play, run, s } = thrower({ season: 1, rooms }), scene = new T.Scene(), draw = crackerView(scene, true)
    // Straight down from three metres, so it bounces before it lies still.
    play.receive({ kind, x: 100, y: 10, z: 0, vx: 0, vy: 0, vz: 0, left, seed: 7, at: 0 })
    run(left + .03)
    draw(play, s)
    const [b] = play.blasts, over = b.y - floor - crackerKinds[b.kind].size
    lies.push(over < .01 ? 'still' : over < .3 ? 'low' : 'high')
    if (Math.abs(over - .3) > .01) assert.equal(b.high, over > .3, `${b.kind} ${over} above the ground`)
    assert.ok(b.high ? b.mark === undefined : Math.abs(b.mark - floor) < 1e-4)
    const [scraps, soot] = [1600, 90].map(most => scene.children[0].children.find(o => o.instanceMatrix?.count === most))
    assert.equal(soot.count, b.high ? 0 : 1)
    const at = new T.Vector3(), matrix = new T.Matrix4()
    for (const mesh of [scraps, soot]) for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      at.setFromMatrixPosition(matrix)
      assert.ok(at.y > floor && at.y < floor + .02, `left at ${at.y} over ${floor}`)
    }
  }
  for (const way of ['still', 'low', 'high']) assert.ok(lies.includes(way), way)
})

test('on a narrow beam the mark stays on top and the paper falls past the edge', t => {
  canvas(t)
  const town = new T.Scene(), skin = new T.MeshLambertMaterial()
  town.add(new T.Mesh(new T.BoxGeometry(20, .2, 20).translate(100, 6.9, 0), skin), new T.Mesh(new T.BoxGeometry(6, 1.5, .3).translate(100, 7.75, 0), skin))
  town.updateMatrixWorld()
  const index = surfaces(town)
  while (!index.prepare(20));
  for (const kind of [0, 1]) {
    const { play, run, s } = thrower({ season: 1, rooms: drawnRooms(index) }), scene = new T.Scene(), draw = crackerView(scene, true)
    play.receive({ kind, x: 100, y: 8.6, z: 0, vx: 0, vy: 0, vz: 0, left: 2, seed: 7, at: 0 })
    run(2.03)
    draw(play, s)
    const [b] = play.blasts
    assert.ok(Math.abs(b.mark - 8.5) < .01, 'it lies on the beam, not at ' + b.mark)
    const [scraps, soot] = [1600, 90].map(most => scene.children[0].children.find(o => o.instanceMatrix?.count === most))
    const at = new T.Vector3(), size = new T.Vector3(), matrix = new T.Matrix4()
    soot.getMatrixAt(0, matrix)
    assert.ok(size.setFromMatrixScale(matrix).z * .6 <= .15 && Math.abs(at.setFromMatrixPosition(matrix).y - 8.512) < .01)
    const heights = Array.from({ length: scraps.count }, (_, i) => {
      scraps.getMatrixAt(i, matrix)
      at.setFromMatrixPosition(matrix)
      const top = Math.abs(at.z) < .15 ? 8.5 : 7
      assert.ok(at.y > top && at.y < top + .02, `paper hangs at ${at.y}, ${at.z} from the middle`)
      return top
    })
    assert.ok(heights.includes(7) && heights.includes(8.5))
  }
})

test('bangs leave bounded paper and soot, and clear their smoke', t => {
  canvas(t)
  const scene = new T.Scene()
  const { play, run, hold, s } = thrower()
  const draw = crackerView(scene, false)
  s.timeOfDay = 'night'
  hold('owls', 200)
  play.use()
  for (let i = 0; i < 130; i++) {
    play.receive({ kind: 1, x: 100 + i % 9, y: 8, z: -5, vx: 0, vy: 0, vz: 0, left: .3, seed: i, at: 0 })
    run(.4)
    draw(play, s)
  }
  run(12)
  draw(play, s)
  scene.traverse(o => {
    if (!o.isInstancedMesh) return
    assert.ok(o.count <= o.instanceMatrix.count, 'within its buffer')
  })
  assert.equal(play.blasts.length, 0)
})

test('the drawn ground is found just above or below the simplified one', () => {
  const scene = new T.Scene()
  scene.add(new T.Mesh(new T.PlaneGeometry(40, 40).rotateX(-Math.PI / 2).translate(0, 5.06, 0), new T.MeshLambertMaterial()))
  scene.updateMatrixWorld()
  const index = surfaces(scene)
  while (!index.prepare(20));
  assert.ok(Math.abs(drawnGround(index, 1, 5, 2) - 5.06) < 1e-4)
  assert.equal(drawnGround(index, 300, 5, 2), undefined)
})

test('taking a firecracker in hand puts other things away, and friends see it', () => {
  const s = { mode: 'walk', x: 100, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, season: 3, immersion: 0 }
  const player = { surface: () => 7, onRoof: false, climbing: false }
  const hands = snowPlay(s, player, () => {})
  hands.takeInHand('sparkler')
  hands.takeInHand('petards')
  assert.ok(!s.sparkler)
  assert.equal(s.cracker, 'petards')
  s.crackerLit = 2
  const seen = readPosition(JSON.stringify(position(s, player)))
  assert.equal(seen.cracker, 'petards')
  assert.ok(seen.lit)
  hands.takeInHand('rocket')
  assert.ok(!s.cracker && s.rocket)
  const plain = JSON.parse(JSON.stringify(position(s, player)))
  assert.equal(readPosition(JSON.stringify({ ...plain, rocket: undefined, cracker: 7 })).cracker, undefined)
})
