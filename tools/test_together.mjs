import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { nearbyThing } from '../src/fireworks.js'
import { handoffGrace } from '../src/tossPlan.js'
import { invitation, inviteText, poseActions, position, readPosition, walkParty } from '../src/walkParty.js'
import { longestCut } from '../src/powerCut.js'
import { localWave, wavePose, waveDuration } from '../src/wave.js'
import { trailWalker } from '../src/trailWalker.js'
import { eyeHeight, walker } from '../src/walk.js'
import { roofField } from '../src/roofWalk.js'
import { shopPoint } from '../src/shopPlan.js'
import { inSunShop, sunUpper } from '../src/sunPlan.js'
import { readTown } from './townData.mjs'
import { snowPlay, sparkLife } from '../src/snowPlay.js'
import { heldItem, pocket } from '../src/pocket.js'
import { canShare, catchTime, sparkCatcher } from '../src/sparkShare.js'

const code = 'K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32)
const pose = {
  x: 155,
  z: 24,
  yaw: 0.5,
  pitch: 0.01,
  crouch: 0,
  sunUpper: false,
  immersion: 0,
  jump: 0.4,
  season: 1,
  weather: 'rain',
  camera: 'test',
}
const player = { surface: () => 10, climbing: false, onRoof: false }
test('invites keep the Pages subpath and omit local filenames, coordinates and preferences', () => {
  const url = inviteText('https://example.test/Kuznechnoe/?season=winter#walk=1,2,3', code)
  assert.equal(url, 'https://example.test/Kuznechnoe/#together=' + code)
  assert.deepEqual(invitation(url), invitation(code))
  const english = inviteText('https://example.test/Kuznechnoe/?season=winter&lang=en#walk=1,2,3', code)
  assert.equal(english, 'https://example.test/Kuznechnoe/?lang=en#together=' + code)
  assert.deepEqual(invitation(english), invitation(code))
  assert.equal(inviteText('https://example.test/Kuznechnoe/?lang=xx', code), url)
  assert.equal(inviteText('file:///secret/private-copy.html', code), code)
  assert.ok(
    !invitation(url + '!') &&
      !invitation('https://example.test/#walk=1,2,3') &&
      !invitation(code.substring(5)),
  )
})
test('sitting sends the bench direction independently of the look direction', () => {
  const visitor = position({ ...pose, jump: 0, seat: { yaw: -2.5 } }, player)
  assert.equal(visitor.seatYaw, -2.5)
  assert.equal(visitor.yaw, pose.yaw)
  assert.deepEqual(readPosition(JSON.stringify(visitor)), visitor)
  for (const bad of [{ seatYaw: '0' }, { seatYaw: 4 }, { swimming: true }, { jumping: true }])
    assert.equal(readPosition(JSON.stringify({ ...visitor, ...bad })), undefined)
})

test('lying on a bed is sent with the direction of the bed, and older or bad poses still read as seated', () => {
  const guest = position({ ...pose, jump: 0, seat: { yaw: 1.2, lying: true } }, player)
  assert.deepEqual([guest.seatYaw, guest.lying], [1.2, true])
  assert.deepEqual(readPosition(JSON.stringify(guest)), guest)
  const read = fields => readPosition(JSON.stringify({ ...guest, ...fields }))
  assert.equal(read({ lying: 'yes' }).lying, undefined)
  assert.equal(read({ lying: 'yes' }).seatYaw, 1.2)
  // Nobody lies down in mid-air or on their feet.
  assert.equal(read({ seatYaw: undefined }).lying, undefined)
  assert.equal(position({ ...pose, jump: 0, seat: { yaw: 1.2 } }, player).lying, undefined)
})

test('other players see binoculars in hand without receiving private slot assignments', () => {
  const p = position({ ...pose, lens: true, slots: { lens: '0' } }, player)
  assert.equal(p.lens, true)
  assert.equal(p.slots, undefined)
  const read = fields => readPosition(JSON.stringify({ ...p, ...fields }))
  assert.equal(read({}).lens, true)
  assert.ok(!read({ lens: 'yes' }).lens)
  assert.equal(p.looking, undefined)
  const raised = position({ ...pose, lens: true, binoculars: { fov: 60, autoLens: true } }, player)
  assert.equal(raised.looking, true, 'raised to the eyes')
  assert.equal(raised.binoculars, undefined)
  assert.deepEqual(readPosition(JSON.stringify(raised)), raised)
  assert.ok(!read({ looking: 'yes' }).looking)
  assert.ok(!read({ lens: undefined, looking: true }).looking, 'nothing to look through')
  assert.ok(!read({ rocket: true, snowball: true, sparkTime: 0 }).rocket)
})

test('movement updates contain only validated pose fields', () => {
  const p = position(pose, player)
  assert.equal(p.y, 10.4)
  assert.ok(p.jumping && !('weather' in p) && !('camera' in p) && !('season' in p))
  assert.deepEqual(readPosition(JSON.stringify({ ...p, unknown: true })), p)
  for (const bad of [
    null,
    123,
    '{',
    ''.padEnd(400, 'a'),
    JSON.stringify({ ...p, x: null }),
    JSON.stringify({ ...p, z: -3500 }),
    JSON.stringify({ ...p, upper: 'no' }),
    JSON.stringify({ ...p, depth: -1 }),
  ]) {
    assert.ok(!readPosition(bad))
  }
})

const base = { ...position({ ...pose, jump: 0, crouch: 0.67 }, player), x: 0, y: 0, z: 0 }
function partners(roof, yaw = 0, buildings = []) {
  const state = { x: 0, z: 0, yaw, pitch: 0 }
  const walker1 = walker({ lakes: [], buildings }, state, true, () => 0, undefined, [], roof)
  const step = (seconds, friend, forward = 0) =>
    walker1.step(seconds, 0, forward, false, undefined, false, friend)
  const send = () => readPosition(JSON.stringify(position(state, walker1)))
  const mount = () => {
    walker1.jump()
    step(0.7, base)
    assert.ok(state.onShoulders)
    assert.ok(Math.abs(state.jump - 0.83) < 1e-6)
  }
  return { state, w: walker1, step, send, mount }
}

test('a real jump can land on a crouched partner approached from the normal join distance', () => {
  const { state, w, step, send } = partners()
  state.z = 2.65
  w.jump()
  step(0.7, base, -1)
  step(0.4, base)
  const pose = send()
  assert.ok(pose.onShoulders && !pose.jumping && !pose.roof)
  assert.equal(pose.y, 0.83)
  assert.ok(!w.seatAction())
  step(0.35, { ...base, crouch: 0 })
  assert.ok(state.onShoulders)
  assert.equal(send().y, 1.5)
  step(0.5, base)
  assert.equal(send().y, 0.83)
  step(1.3, base, -1)
  assert.ok(!state.onShoulders && !state.jump)
})

test('walking over a partner or jumping over an unavailable base never gives a lift', () => {
  const { state, w, step } = partners()
  step(1, base)
  assert.ok(!state.onShoulders && !state.jump)
  for (const changes of [{ crouch: 0 }, { jumping: true }, { climbing: true }, { seatYaw: 0 }, { onShoulders: true }, { x: 1 }, { y: 1 }]) {
    w.jump()
    const friend = { ...base, ...changes }
    step(0.4, friend)
    assert.ok(Math.abs(state.jump - 1.48) < 1e-6)
    step(0.6, friend)
    assert.ok(!state.jump && !state.onShoulders && !state.flip)
  }
})

test('friends step round one another, and squeeze past where there is no room', () => {
  const friend = { ...base, crouch: 0 }, wall = (x, X) => [`wall ${x}`, [[x, -4], [X, -4], [X, 4], [x, 4]]]
  for (const [buildings, run] of [[[], false], [[], true], [[wall(-1, -.5), wall(.5, 1)], false]]) {
    const { state, step } = partners(undefined, 0, buildings)
    state.z = 2
    let near = 9, wide = 0
    for (let i = 0; i < 90; i++) {
      step(1 / 60, friend, -1)
      near = Math.min(near, Math.hypot(state.x, state.z))
      wide = Math.max(wide, Math.abs(state.x))
    }
    assert.ok(state.z < -1.5, `still at ${state.z}`)
    assert.ok(buildings.length ? wide < .09 : near > .48 && wide < .6, `${near} m from the friend, ${wide} m to the side`)
  }
  // On a plank they pass through each other rather than fall off.
  const state = { x: 0, z: 2, yaw: 0, pitch: 0 }, w = walker({ lakes: [], buildings: [] }, state, true, x => Math.abs(x) < .2 ? 1 : 0)
  for (let i = 0; i < 90; i++) w.step(1 / 60, 0, -1, false, undefined, false, { ...friend, y: 1 })
  assert.ok(state.z < -1.5 && Math.abs(state.x) < .2, `${state.x}, ${state.z}`)
})

test('a rider drops smoothly on disconnect or partner movement, with no extra jump', () => {
  for (const lost of [undefined, { ...base, x: 2 }, { ...base, y: 1, jumping: true }]) {
    const { w, state, mount, step } = partners()
    mount()
    step(0.05, lost)
    assert.ok(!state.onShoulders && state.jump > 0.75 && w.velocity().up < 0)
    w.jump()
    step(0.4, lost)
    assert.ok(!state.jump && !state.flip)
  }
})

test('timing controls both height and backwards travel, allowing a late network pose', () => {
  const up = { ...base, crouch: 0 }
  function flight(offset, yaw = 0) {
    const { w, state, mount, step, send } = partners(undefined, yaw)
    mount()
    if (offset > 0) step(offset, up)
    w.jump()
    if (offset < 0) step(-offset, base)
    let peak = 0, flipped = false
    for (let i = 0; i < 110; i++) {
      step(1 / 60, up)
      peak = Math.max(peak, state.jump)
      if (i === 14) {
        const p = send()
        flipped = !!p.flip
        if (flipped) assert.ok(p.jumping && !p.onShoulders && p.flip > 0 && p.flip < 0.5)
        w.jump() // cannot stack a second boost
      }
    }
    assert.ok(!state.onShoulders && !state.jump && !state.flip)
    assert.equal(state.yaw, yaw)
    return { peak, flipped, x: state.x, z: state.z }
  }
  const just = flight(0.1), late = flight(0.28), miss = flight(0.6)
  assert.ok(just.flipped && late.flipped && !miss.flipped)
  assert.ok(just.peak > 4.9 && just.peak > late.peak && late.peak > miss.peak)
  assert.ok(just.z > 3 && just.z > late.z && late.z > miss.z)
  assert.ok(Math.abs(miss.peak - 2.98) < 0.001 && miss.z === 0)
  const early = flight(-0.08, Math.PI / 2)
  assert.ok(early.flipped && early.x > 2 && Math.abs(early.z) < 0.001)
  assert.ok(!flight(-0.31).flipped)
})

// Two friends in a lake whose bed shelves from the bank at x = 0.
function bathers(x, depth, reduced = true) {
  const state = { x, z: 0, yaw: 0, pitch: 0, season: 1 }
  const lakes = [[5, [[0, -60], [80, -60], [80, 60], [0, 60]], []]]
  const w = walker({ lakes, buildings: [] }, state, reduced, () => 5)
  w.step(1 / 60, 0, 0, false)
  assert.ok(Math.abs(state.immersion - depth) < 0.06, 'depth ' + state.immersion)
  const friend = { ...base, x: x + 1.2, y: 5, depth, swimming: depth >= 0.9 }
  const step = (seconds, mate = friend, forward = 0) => w.step(seconds, 0, forward, false, undefined, false, mate)
  const send = () => readPosition(JSON.stringify(position(state, w)))
  return { state, w, friend, step, send }
}

test('a friend who ducks under water offers their shoulders, in the deep and in the shallows', () => {
  for (const [x, depth, high] of [[20, 1, 0.1], [2.6, 0.62, 0.914], [1.3, 0.2, 1.311]]) for (const reduced of [true, false]) {
    const { state, w, friend, step, send } = bathers(x, depth, reduced)
    // A jump on its own, or beside a friend who is up, does what it always did.
    step(0.1, { ...friend, crouch: 0 })
    assert.ok(!w.lift())
    step(0.1, { ...friend, x: x + 3 })
    assert.ok(!w.lift())
    step(0.05)
    assert.ok(w.lift())
    w.jump()
    step(0.8)
    const low = send()
    assert.ok(low.onShoulders && !low.jumping && !low.swimming, JSON.stringify(low))
    assert.ok(Math.hypot(low.x - friend.x, low.z) < 0.01)
    // Under water the rider is left standing shin-deep.
    if (depth > 0.6) assert.ok(low.y < 5.05 && low.depth > 0.25 && low.depth < 0.3, JSON.stringify(low))
    else assert.ok(low.y > 5.4 && low.depth === 0)
    assert.ok(Math.abs(eyeHeight(state) - 1.77 + 1.43 * low.depth) < 0.02)
    // They swim along together.
    for (let i = 1; i <= 40; i++) step(0.05, { ...friend, x: friend.x + i * 0.1, z: -i * 0.05 })
    const mate = { ...friend, x: friend.x + 4, z: -2 }
    step(0.3, mate)
    assert.ok(state.onShoulders && Math.hypot(state.x - mate.x, state.z - mate.z) < 0.01)
    step(0.5, { ...mate, crouch: 0 })
    const up = send()
    assert.ok(up.onShoulders && Math.abs(up.y - 5 - high) < 0.03 && up.depth < 0.02, JSON.stringify(up))
  }
})

test('coming up at the right moment throws a friend into a backflip that ends in the water', () => {
  const flight = (x, depth, wait) => {
    const { state, w, friend, step, send } = bathers(x, depth)
    step(0.05)
    w.jump()
    step(0.6)
    const up = { ...friend, crouch: 0 }
    step(wait, up)
    w.jump()
    let peak = 0, flipped = false, time = 0
    while (state.jump && time < 3) {
      step(1 / 60, up)
      time += 1 / 60
      peak = Math.max(peak, state.jump)
      if (state.flip) {
        flipped = true
        assert.ok(send(), 'a valid pose in the air')
      }
    }
    assert.ok(time > 0.8 && !state.onShoulders && !state.flip)
    step(0.4, up)
    assert.ok(state.swimming || state.wading)
    return { peak, flipped, z: state.z }
  }
  for (const [x, depth] of [[20, 1], [2.6, 0.62], [1.3, 0.2]]) {
    const good = flight(x, depth, 0.1), late = flight(x, depth, 0.7)
    assert.ok(good.flipped && !late.flipped)
    assert.ok(good.peak > 2.6 && good.peak > late.peak + 1 && good.z > 3, JSON.stringify([good, late]))
    assert.ok(late.peak > 1.4 && late.z === 0)
  }
})

test('a swimmer climbs onto the nearest free shoulders, regardless of who arrived first', () => {
  const { w, friend, step, send } = bathers(20, 1)
  const first = { ...friend, slot: 0 }, near = { ...friend, slot: 1, x: 20.4 }
  const rider = { ...near, slot: 2, swimming: false, onShoulders: true, carrier: 1 }
  step(.1, [first, near, rider])
  assert.equal(w.lift(), first)
  step(.1, [first, near])
  assert.equal(w.lift(), near)
  w.jump()
  step(.6, [first, near])
  assert.equal(send().carrier, near.slot)
})

test('shoulders in the water take one friend at a time and let go when their owner leaves', () => {
  const { state, w, friend, step } = bathers(20, 1)
  const third = { ...friend, slot: 2, crouch: 0, swimming: false, onShoulders: true }
  step(0.1, [friend, third])
  assert.ok(!w.lift())
  w.jump()
  assert.ok(!state.onShoulders && !state.jump && state.swimming)
  step(0.1)
  w.jump()
  step(0.5)
  assert.ok(state.onShoulders)
  step(0.1, [])
  assert.ok(!state.onShoulders)
  step(0.4, [])
  assert.ok(state.swimming && !state.jump)
  // Walking off is possible as well.
  step(0.1, { ...friend, x: state.x + 1 })
  w.jump()
  const mate = { ...friend, x: state.x }
  step(0.4, mate)
  assert.ok(state.onShoulders)
  step(1.2, mate, -1)
  assert.ok(!state.onShoulders && state.swimming)
})

test('a jump from the shallows can land on hidden shoulders too', () => {
  const { state, w, friend, step } = bathers(3, 0.74)
  const mate = { ...friend, x: 3.4, crouch: 0 }
  step(0.1, mate)
  w.jump()
  step(0.4, mate)
  assert.ok(state.jump > 1.4 && !state.onShoulders)
  step(0.6, { ...mate, crouch: 0.67 })
  assert.ok(state.onShoulders)
})

test('a high fall goes under for a moment, and holding crouch stays there', () => {
  const s = { x: -0.3, z: 0, yaw: 0, season: 1 }
  const w = walker({ buildings: [], lakes: [[0, [[0, -20], [24, -20], [24, 20], [0, 20]], []]] }, s, false)
  w.jump()
  w.step(0.78, 1, 0, true)
  let deepest = 1
  for (let t = 0; t < 1.6; t += 1 / 60) {
    w.step(1 / 60, 0, 0, false)
    if (s.swimming) deepest = Math.min(deepest, eyeHeight(s))
  }
  assert.ok(deepest < 0.2 && Math.abs(eyeHeight(s) - 0.34) < 0.04 && !s.crouch, 'deepest ' + deepest)
  w.step(1, 0, 0, false, undefined, true)
  assert.ok(s.crouch === 0.67 && eyeHeight(s) < 0.14)
  w.step(1, 0, 0, false)
  assert.ok(!s.crouch && Math.abs(eyeHeight(s) - 0.34) < 0.04)
})

test('a ceiling blocks shoulder lifts, and reset clears an active backflip', () => {
  const roof = roofField(() => 0)
  const { mount, state, w, step } = partners(roof)
  mount()
  roof.face([[-4, 3, -4], [4, 3, -4], [4, 3, 4], [-4, 3, 4]])
  step(0.13, { ...base, crouch: 0 })
  assert.ok(!state.onShoulders && state.jump <= 3 - 1.87)
  step(0.5, base)
  assert.equal(state.jump, 0)
  const outside = partners()
  outside.mount()
  outside.step(0.1, { ...base, crouch: 0 })
  outside.w.jump()
  outside.step(0.2, base)
  assert.ok(outside.state.flip)
  outside.w.reset()
  assert.ok(!outside.state.flip && !outside.state.onShoulders && !outside.state.jump)
})

test('a backflip can clear a nearby roof but cannot pass through a taller wall', () => {
  const footprint = [[-6, 2], [6, 2], [6, 9], [-6, 9]]
  for (const height of [4, 10]) {
    const roof = roofField(() => 0)
    roof.face(footprint.map(([x, z]) => [x, height, z]))
    const { mount, step, w, state } = partners(roof, 0, [[1, footprint]])
    mount()
    step(0.1, { ...base, crouch: 0 })
    w.jump()
    step(1.7)
    assert.equal(state.jump, 0)
    if (height === 4) {
      assert.ok(w.onRoof && state.z > 2)
      assert.equal(w.surface(state.x, state.z), height)
    } else assert.ok(!w.onRoof && state.z < 2)
  }
})

test('invalid shoulder and flip states are rejected at the peer boundary', () => {
  for (const fields of [{ flip: 0.3 }, { flip: 2, jumping: true }, { flip: '0.5', jumping: true },
    { onShoulders: 1 }, { onShoulders: true, jumping: true }, { onShoulders: true, seatYaw: 0 }])
    assert.equal(readPosition(JSON.stringify({ ...base, ...fields })), undefined)
})

function connection() {
  const c = new EventEmitter()
  c.out = []
  c.send = (data) => c.out.push(data)
  c.serialization = 'raw'
  c.open = true
  c.close = () => {
    if (c.open) {
      c.open = false
      c.emit('close')
    }
  }
  return c
}
test('the host shares only TV time and power, including late arrivals and slow receivers', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  let pass, elapsed = null
  const host = walkParty({
    makePeer: () => peer, sample: () => position(pose, player), receive() {},
    changed: (_, ticket) => { pass = ticket },
    tvTime: () => elapsed, onTV: time => { elapsed = time },
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  function join() {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(pass).key)
    c.emit('data', 'tv on') // Ignore until the first pose arrives.
    c.emit('data', JSON.stringify(position(pose, player)))
    return c
  }
  const a = join(), b = join()
  assert.equal(elapsed, null)
  assert.ok(a.out.includes('tv off'))
  for (const message of ['tv 42', 'tv file.mp4', 'from 1 tv on', 'tv https://example.org/']) a.emit('data', message)
  assert.equal(elapsed, null)
  b.dataChannel = { bufferedAmount: 9000 }
  a.emit('data', 'tv on')
  assert.equal(elapsed, 0)
  t.mock.timers.tick(80)
  assert.ok(a.out.includes('tv 0') && !b.out.includes('tv 0'))
  elapsed = 51482.82
  const c = join()
  assert.ok(c.out.includes('tv 51482'))
  b.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(80)
  assert.ok(b.out.includes('tv 51482'))
  elapsed = 66500
  t.mock.timers.tick(15100)
  assert.ok([a, b, c].every(link => link.out.includes('tv 66500')))
  c.emit('data', 'tv off')
  t.mock.timers.tick(80)
  assert.equal(elapsed, null)
  assert.ok([a, b, c].every(link => link.out.at(-1) === 'tv off'))
})

test('the two televisions of the flat are switched apart', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  let pass
  const clock = { study: null, lounge: null }
  const host = walkParty({
    makePeer: () => peer, sample: () => position(pose, player), receive() {},
    changed: (_, ticket) => { pass = ticket },
    tvTime: set => clock[set], onTV: (time, set) => { clock[set] = time },
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const c = connection()
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(pass).key)
  c.emit('data', JSON.stringify(position(pose, player)))
  assert.ok(c.out.includes('tv off') && c.out.includes('lounge off'))
  c.emit('data', 'lounge on')
  c.emit('data', 'lounge 42')
  c.emit('data', 'kitchen on')
  assert.deepEqual(clock, { study: null, lounge: 0 })
  t.mock.timers.tick(80)
  assert.equal(c.out.at(-1), 'lounge 0')
  clock.study = 700
  host.switchTV(true, 'study')
  t.mock.timers.tick(80)
  assert.ok(c.out.includes('tv 700'))
  t.mock.timers.tick(400)
  c.emit('data', 'lounge off')
  assert.deepEqual(clock, { study: 700, lounge: null })

  const other = new EventEmitter(), h = connection(), seen = []
  other.connect = () => h
  other.destroy = () => other.emit('close')
  const guest = walkParty({
    makePeer: () => other, sample: () => position(pose, player), changed() {}, receive() {},
    onTV: (time, set) => seen.push([set, time]),
  })
  t.after(() => guest.leave())
  guest.start(code)
  other.emit('open')
  h.emit('open')
  for (const message of ['welcome 2', 'lounge 512', 'tv off', 'lounge off', 'lounge https://example.org/']) h.emit('data', message)
  assert.deepEqual(seen, [['lounge', 512], ['study', null], ['lounge', null]])
  h.emit('data', JSON.stringify(position(pose, player)))
  guest.switchTV(true, 'lounge')
  guest.switchTV(true, 'study')
  t.mock.timers.tick(160)
  assert.deepEqual(h.out.filter(v => /^(tv|lounge) /.test(v)).sort(), ['lounge on', 'tv on'])
})

test('TV guests trust only host timestamps and coalesce power requests under backpressure', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection(), received = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const guest = walkParty({
    makePeer: () => peer, sample: () => position(pose, player), changed() {}, receive() {},
    onTV: time => received.push(time),
  })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  for (const message of ['tv -1', 'tv NaN', 'tv 9999999999999', 'tv on', 'from 1 tv off', 'tv 8220'])
    c.emit('data', message)
  c.emit('data', JSON.stringify(position(pose, player)))
  assert.deepEqual(received, [8220])
  c.dataChannel = { bufferedAmount: 5000 }
  guest.switchTV(false)
  guest.switchTV(true)
  t.mock.timers.tick(160)
  c.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(80)
  assert.deepEqual(c.out.filter(v => v.startsWith('tv ')), ['tv on'])
  c.emit('data', 'tv off')
  assert.deepEqual(received, [8220, null])
})

test('the host sends only shared conditions before spawning each guest and merges validated edits', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  const sky = { season: 3, weather: 'snow', timeOfDay: 'night', event: 'new-year' }
  const changed = []
  let ticket
  const party = walkParty({
    makePeer: () => peer,
    changed: (_, pass) => { ticket = pass },
    sample: () => position(pose, player),
    receive() {},
    conditions: () => ({ ...sky, camera: 'private', flashlight: true }),
    onConditions: edit => { changed.push(edit); Object.assign(sky, edit) },
  })
  t.after(() => party.leave())
  party.start()
  peer.open = true
  peer.emit('open')
  const join = () => {
    const channel = connection()
    peer.emit('connection', channel)
    channel.emit('data', 'join ' + invitation(ticket).key)
    assert.deepEqual(channel.out, ['welcome 1', 'sky ' + JSON.stringify(sky), JSON.stringify(position(pose, player))])
    return channel
  }
  const c = join()
  c.emit('data', 'sky {"season":2}')
  c.emit('data', JSON.stringify(position(pose, player)))
  for (const bad of ['null', '[]', '{}', '{', '{"weather":"sun"}', '{"season":"1"}', '{"season":4}',
    '{"event":"unknown"}', '{"timeOfDay":0}', '{"season":2,"x":5}', '{"__proto__":"rain"}']) c.emit('data', 'sky ' + bad)
  t.mock.timers.tick(80)
  assert.deepEqual(changed, [])
  assert.equal(c.out.length, 3)
  sky.timeOfDay = 'morning'
  party.changeCondition('timeOfDay', 'morning')
  c.emit('data', 'sky {"season":0,"weather":"thunderstorm","event":"none"}')
  t.mock.timers.tick(80)
  assert.deepEqual(sky, { season: 0, weather: 'thunderstorm', timeOfDay: 'morning', event: 'none' })
  assert.equal(c.out[3], 'sky ' + JSON.stringify(sky))
  c.emit('data', 'bolt 5 5 22')
  assert.equal(c.out.length, 4)
  party.lightning({ x: 600, z: -95, seed: 74 })
  assert.equal(c.out.at(-1), 'bolt 600 -95 74')
  c.emit('data', 'bye')
  join()
  c.emit('data', 'sky {"season":1}')
  assert.equal(changed.length, 1)
})

test('a moving guest reaches peers in one tick and slow links catch up without replaying a burst', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  let ticket, mine = base
  const host = walkParty({
    makePeer: () => peer, sample: () => mine, receive() {},
    changed: (_, pass) => { ticket = pass },
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join(), slow = join()
  t.mock.timers.tick(40)
  for (const c of [a, b, slow]) c.out.length = 0
  slow.dataChannel = { bufferedAmount: 5000 }
  const send = x => a.emit('data', JSON.stringify({ ...base, x, extra: 1 }))
  const forwarded = x => 'from 1 ' + JSON.stringify(readPosition(JSON.stringify({ ...base, x })))
  send(23)
  assert.deepEqual(b.out, [forwarded(23)])
  send(24)
  send(25)
  assert.deepEqual(b.out, [forwarded(23)])
  assert.deepEqual(a.out, [])
  mine = { ...base, x: 26 }
  t.mock.timers.tick(40)
  assert.deepEqual(b.out, [forwarded(23), forwarded(25), JSON.stringify(mine)])
  assert.deepEqual(slow.out, [])
  slow.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(400)
  assert.deepEqual(slow.out, [forwarded(25), JSON.stringify(mine)])
  assert.equal(b.out.length, 3)
})

test('friends of a host whose page is hidden still see each other walk and paint', t => {
  // Only the date goes on. The timer of a hidden page may take a minute.
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  globalThis.document = { hidden: true }
  const peer = new EventEmitter()
  peer.destroy = () => {}
  let ticket, strokes = []
  const host = walkParty({
    makePeer: () => peer, sample: () => base, receive() {},
    changed: (_, pass) => { ticket = pass },
    onPaint: text => strokes.push(text), nextPaint: link => link.id === 2 && strokes.shift(),
  })
  t.after(() => {
    host.leave()
    delete globalThis.document
  })
  host.start()
  peer.emit('open')
  const [a, b] = [connection(), connection()]
  for (const c of [a, b]) {
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
  }
  b.out.length = 0
  for (let i = 1; i <= 50; i++) {
    t.mock.timers.setTime(1000 + 40 * i)
    a.emit('data', JSON.stringify({ ...base, x: i }))
    a.emit('data', 'paint ' + i)
    const last = b.out.findLast(m => m.startsWith('from 1 '))
    assert.ok(i < 2 || i - JSON.parse(last.slice(7)).x <= 1, 'step ' + i)
  }
  // Several at once, and then they stand still.
  for (const x of [51, 52, 53]) a.emit('data', JSON.stringify({ ...base, x }))
  assert.equal(JSON.parse(b.out.findLast(m => m.startsWith('from 1 ')).slice(7)).x, 53)
  assert.ok(b.out.filter(m => m.startsWith('paint ')).length > 20)
  assert.ok(b.out.filter(m => m.startsWith('from 1 ')).length <= 53, 'nothing goes out twice')
})

test('the first step and a shared sky change reach ready links before the next tick', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  let ticket, mine = base, samples = 0
  const sky = { season: 1, weather: 'clear', timeOfDay: 'night', event: 'none' }
  const host = walkParty({
    makePeer: () => peer, sample: () => { samples++; return mine }, receive() {},
    changed: (_, pass) => { ticket = pass },
    conditions: () => sky, onConditions: edit => Object.assign(sky, edit),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const a = connection(), b = connection(), slow = connection()
  for (const c of [a, b, slow]) {
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
  }
  t.mock.timers.tick(40)
  for (const c of [a, b, slow]) c.out.length = 0
  slow.dataChannel = { bufferedAmount: 5000 }
  samples = 0
  mine = { ...base, x: 26 }
  host.moved()
  const first = JSON.stringify(mine)
  mine = { ...base, x: 27 }
  host.moved()
  assert.equal(samples, 1)
  for (const c of [a, b]) assert.deepEqual(c.out, [first])
  a.emit('data', 'sky {"weather":"rain"}')
  await Promise.resolve()
  const rain = 'sky ' + JSON.stringify(sky)
  assert.equal(sky.weather, 'rain')
  for (const c of [a, b]) assert.deepEqual(c.out, [first, rain])
  t.mock.timers.tick(40)
  for (const c of [a, b]) assert.deepEqual(c.out, [first, rain, JSON.stringify(mine)])
  assert.deepEqual(slow.out, [])
  slow.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(40)
  assert.deepEqual(slow.out, [rain, JSON.stringify(mine)])
})

test('shoulder jump timing and using an item are urgent, ordinary animation frames are not', () => {
  const changed = poseActions()
  const state = { ...pose, jump: 0 }
  const step = edit => {
    Object.assign(state, edit)
    return changed(state, player, heldItem(state))
  }
  assert.ok(step({}))
  assert.ok(!step({ x: 156, crouch: .48 }))
  assert.ok(step({ crouch: .5499 })) // 0.55 on the wire
  assert.ok(!step({ crouch: .67 }))
  assert.ok(step({ crouch: .5 }))
  assert.ok(step({ swimming: true, crouch: 0 }))
  assert.ok(step({ crouch: .67 }), 'ducking under is urgent')
  assert.ok(step({ crouch: 0 }))
  assert.ok(step({ swimming: false, onShoulders: true, jump: .85 }))
  assert.ok(!step({ jump: 1.1 }))
  assert.ok(step({ onShoulders: false, jump: 1.6 }))
  assert.ok(!step({ jump: 1.8 }))
  assert.ok(step({ jump: 0, sparkler: true }))
  assert.ok(step({ sparkTime: 12 }))
  assert.ok(!step({ sparkTime: 11.9 }))
  assert.ok(step({ reaching: true, stroke: 2 }))
  assert.ok(!step({ sparkTime: 11.8 }))
  assert.ok(step({ reaching: false }))
  assert.ok(step({ sparkler: false, can: 'red' }))
  assert.ok(step({ spraying: 3 }))
  assert.ok(!step({ spraying: 2.5 }))
  assert.ok(step({ spraying: 0 }))
})

test('a turn and then a jump within one tick reach both host and guests without a second wait', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => {}
  let ticket, mine = base
  const host = walkParty({
    makePeer: () => peer, sample: () => mine, receive() {},
    changed: (_, pass) => { ticket = pass },
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const a = connection(), b = connection(), slow = connection()
  for (const c of [a, b, slow]) {
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
  }
  t.mock.timers.tick(80)
  for (const c of [a, b, slow]) c.out.length = 0
  slow.dataChannel = { bufferedAmount: 5000 }
  const send = (pose, action = false) => {
    mine = { ...base, ...pose }
    host.moved(action)
    const wire = JSON.stringify(mine)
    a.emit('data', wire)
    return [wire, 'from 1 ' + JSON.stringify(readPosition(wire))]
  }
  const turn = send({ yaw: .25 })
  send({ yaw: .35, crouch: .61 })
  t.mock.timers.tick(7)
  const jump = send({ jumping: true, x: 2 }, true)
  const landing = send({ jumping: false, x: 3 }, true)
  assert.deepEqual(b.out, [...turn, ...jump])
  assert.deepEqual(slow.out, [])
  slow.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(33)
  assert.deepEqual(slow.out, landing.toReversed())
  assert.deepEqual(b.out, [...turn, ...jump, ...landing.toReversed()])
  b.out.length = 0
  // The following interval has a fresh allowance. A fuse countdown is
  // continuous but starting to draw a line in snow is an action.
  const held = { sparkTime: 4 }
  a.emit('data', JSON.stringify({ ...base, ...held }))
  a.emit('data', JSON.stringify({ ...base, sparkTime: 3.96 }))
  a.emit('data', JSON.stringify({ ...base, sparkTime: 3.95, stroke: 3 }))
  assert.equal(b.out.length, 2)
  assert.equal(JSON.parse(b.out[1].slice(7)).stroke, 3)
})

test('a mid-run action goes out early once, then the newest pose catches up even on a busy link', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), c = connection()
  peer.destroy = () => {}
  peer.connect = () => c
  let mine = base
  const guest = walkParty({ makePeer: () => peer, sample: () => mine, receive() {}, changed() {} })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 1')
  c.emit('data', JSON.stringify(base))
  mine = { ...base, x: 1 }
  t.mock.timers.tick(40)
  c.out.length = 0
  mine = { ...base, x: 2, jumping: true }
  guest.moved()
  assert.deepEqual(c.out, [])
  guest.moved(true)
  const first = JSON.stringify(mine)
  assert.deepEqual(c.out, [first])
  mine = { ...mine, x: 3, rocket: true }
  guest.moved(true)
  assert.deepEqual(c.out, [first])
  c.dataChannel = { bufferedAmount: 5000 }
  t.mock.timers.tick(40)
  mine = { ...base, x: 4 }
  guest.moved(true)
  assert.deepEqual(c.out, [first])
  c.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(40)
  assert.deepEqual(c.out, [first, JSON.stringify(mine)])
})

test('remote feet settle within 10% in two pose intervals without overshooting or drifting after a teleport', t => {
  const before = globalThis.document
  const ctx = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  t.after(() => { globalThis.document = before })
  const run = steps => {
    const walker = trailWalker()
    const move = (x, dt) => {
      walker.update({ ...base, x }, dt, 1, null, false)
      return walker.root.position.x
    }
    move(0, .016)
    let x = 0
    for (let i = 0; i < steps; i++) {
      const next = move(1, .08 / steps)
      assert.ok(next > x && next < 1)
      x = next
    }
    assert.ok(x > .9)
    assert.equal(move(20, .016), 20)
    assert.ok(Math.abs(move(20, .016) - 20) < 1e-10)
    walker.update(null)
    assert.equal(move(19, .016), 19)
    return x
  }
  assert.ok(Math.abs(run(1) - run(8)) < 1e-10)

  // A constant 4 m/s walk sampled at 25 Hz must also look steady when
  // packets and frames are out of phase. Discard the first second of startup.
  // Through a server there are only ten a second or so.
  for (const [fps, hertz, late] of [[30, 25, .06], [60, 25, .06], [120, 25, .06], [60, 12, .15], [60, 8.5, .21]]) {
    const walker = trailWalker()
    let lastX = 0, error = 0, lag = 0
    for (let i = 0; i <= 3 * fps; i++) {
      const time = i / fps, packet = Math.floor(i * hertz / fps) / hertz
      walker.update({ ...base, x: 4 * packet }, 1 / fps, 1, null, false, null, 0, null, time - packet, null, 0, null, 1000 / hertz)
      const x = walker.root.position.x
      if (time > 1) {
        error += ((x - lastX) * fps - 4) ** 2
        lag += time - x / 4
      }
      lastX = x
    }
    const uneven = Math.sqrt(error / (2 * fps))
    assert.ok(uneven < (hertz < 25 ? .95 : .55), `uneven pace at ${fps} fps and ${hertz} steps: ${uneven}`)
    assert.ok(lag / (2 * fps) < late, `late at ${fps} fps and ${hertz} steps: ${lag / (2 * fps)}`)
  }
})

test('guest menu changes merge before the next tick and never leak into a later room', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const guest = walkParty({ makePeer: () => peer, changed() {}, sample: () => base, receive() {} })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 1')
  c.emit('data', JSON.stringify(base))
  c.out.length = 0
  guest.changeCondition('season', 3)
  guest.changeCondition('weather', 'snow')
  await Promise.resolve()
  assert.deepEqual(c.out, ['sky {"season":3,"weather":"snow"}'])
  t.mock.timers.tick(40)
  guest.changeCondition('season', 1)
  guest.leave()
  await Promise.resolve()
  assert.deepEqual(c.out, ['sky {"season":3,"weather":"snow"}', 'bye'])
})

test('guests see only direct, valid, spaced lightning cues during a thunderstorm', t => {
  const peer = new EventEmitter(), c = connection(), strikes = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const sky = { season: 1, weather: 'rain', timeOfDay: 'morning', event: 'none' }
  const party = walkParty({
    makePeer: () => peer, sample: () => base, changed() {}, receive() {},
    conditions: () => sky, onConditions: values => Object.assign(sky, values),
    onLightning: strike => strikes.push(strike),
  })
  t.after(() => party.leave())
  party.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  c.emit('data', 'bolt 600 0 1')
  c.emit('data', 'sky ' + JSON.stringify({ ...sky, weather: 'thunderstorm' }))
  for (const message of ['bolt 0 1', 'bolt 0 NaN 5', 'bolt 5 8000 17', 'bolt 0 1 4294967296',
    'from 1 bolt 0 1 2', 'bolt 600 -95 74', 'bolt 400 200 55']) c.emit('data', message)
  assert.deepEqual(strikes, [{ x: 600, z: -95, seed: 74 }])
})

test('the power fails for guests when their host says so, and lamps cannot be made to flash', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] })
  const peer = new EventEmitter(), c = connection(), dark = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const party = walkParty({
    makePeer: () => peer, sample: () => base, changed() {}, receive() {}, onDark: (...said) => dark.push(said),
  })
  t.after(() => party.leave())
  party.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', 'dark 60 0')
  c.emit('data', JSON.stringify(base))
  for (const message of ['dark', 'dark 60', 'dark -5 0', 'dark 900 0', 'dark 60 NaN', 'from 1 dark 60 0']) c.emit('data', message)
  assert.deepEqual(dark, [])
  for (const message of [`dark ${longestCut} 4`, 'dark 0 0', 'dark 80 0', 'dark 70 0']) c.emit('data', message)
  assert.deepEqual(dark, [[longestCut, 4], [0, 0]], 'the longest cut the host can call reaches the others')
  t.mock.timers.tick(15001)
  c.emit('data', 'dark 60 0')
  assert.deepEqual(dark.at(-1), [60, 0])
  party.dark(60, 0)
  assert.ok(!c.out.some(m => String(m).startsWith('dark')), 'a guest never says so')
})

test('a host tells everybody about the power, and whoever joins in the dark', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection()
  peer.destroy = () => peer.emit('close')
  let now = [42, 18], pass
  const party = walkParty({ makePeer: () => peer, sample: () => base, changed: (_, ticket) => { pass = ticket }, receive() {}, darkness: () => now })
  t.after(() => party.leave())
  party.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(pass).key)
  c.emit('data', JSON.stringify(base))
  t.mock.timers.tick(400)
  assert.deepEqual(c.out.filter(m => m.startsWith('dark')), ['dark 42 18'])
  now = null
  party.dark(0, 0)
  t.mock.timers.tick(400)
  assert.deepEqual(c.out.filter(m => m.startsWith('dark')), ['dark 42 18', 'dark 0 0'])
  // The host may have refreshed the page in the dark, and has power again.
  const back = connection()
  peer.emit('connection', back)
  back.emit('data', 'join ' + invitation(pass).key)
  back.emit('data', JSON.stringify(base))
  t.mock.timers.tick(400)
  assert.deepEqual(back.out.filter(m => m.startsWith('dark')), ['dark 0 0'])
})

test('a burst of refused bicycle actions gets one fresh host row once the link clears', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), c = connection()
  peer.destroy = () => peer.emit('close')
  let pass, accepted = 0, row = '[]'
  const host = walkParty({
    makePeer: () => peer, sample: () => position(pose, player), receive() {},
    changed: (_, ticket) => { pass = ticket },
    onHome: text => text === 'bikes 2' && ++accepted,
    homeNow: () => ['water off', 'bikes ' + row],
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(pass).key)
  c.emit('data', JSON.stringify(position(pose, player)))
  c.out.length = 0
  c.dataChannel = { bufferedAmount: 5000 }
  for (let i = 0; i < 40; i++) c.emit('data', 'home bikes 2')
  assert.equal(accepted, 8)
  t.mock.timers.tick(160)
  assert.deepEqual(c.out, [])
  row = '[[2,16,17,0]]'
  c.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(320)
  assert.deepEqual(c.out.filter(m => m.startsWith('home ')), ['home bikes ' + row])
  c.emit('data', 'home bikes 2')
  assert.equal(accepted, 9)
  c.emit('data', 'home bikes take')
  t.mock.timers.tick(160)
  assert.equal(c.out.filter(m => m === 'home bikes ' + row).length, 2)
})

test('taking and parking a bicycle keep their riding pose on a backed-up connection', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const s = { ...pose, jump: 0 }
  const party = walkParty({ makePeer: () => peer, sample: () => position(s, player), receive() {}, changed() {} })
  t.after(() => party.leave())
  party.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome')
  c.emit('data', JSON.stringify(position(pose, player)))
  c.out.length = 0
  c.dataChannel = { bufferedAmount: 4097 }
  assert.equal(party.askHome('water flush'), false)
  const cycle = { id: 3, pitch: 0, lean: 0, steer: 0, wheel: 0, crank: 0 }
  s.seat = { cycle, yaw: .3, y: 10 }
  assert.ok(party.askHome('bikes take'))
  s.x += 4.123456
  cycle.parked = true
  assert.ok(party.askHome('bikes 3'))
  s.seat = null
  assert.equal(c.out.length, 4)
  assert.equal(readPosition(c.out[0]).cycle.id, 3)
  assert.equal(c.out[1], 'home bikes take')
  assert.equal(readPosition(c.out[2]).x, s.x)
  assert.equal(c.out[3], 'home bikes 3')
})

test('guests adopt the host sky before spawning and send only local edits, even under backpressure', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const events = []
  const party = walkParty({
    makePeer: () => peer,
    changed() {},
    sample: () => position(pose, player),
    receive: (_, first) => events.push(first ? 'spawn' : 'move'),
    onConditions: next => events.push(next),
  })
  t.after(() => party.leave())
  party.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome')
  c.emit('data', 'sky {"weather":"rain"}')
  const sky = { season: 3, weather: 'mist', timeOfDay: 'night' }
  c.emit('data', 'sky ' + JSON.stringify(sky))
  c.dataChannel = { bufferedAmount: 5000 }
  c.emit('data', JSON.stringify(position(pose, player)))
  assert.deepEqual(events, [sky, 'spawn'])
  party.changeCondition('season', 2)
  party.changeCondition('weather', 'snow')
  party.changeCondition('weather', 'clear')
  party.changeCondition('camera', 'private')
  party.changeCondition('event', 'new-year')
  t.mock.timers.tick(160)
  assert.equal(c.out.length, 1)
  c.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(80)
  assert.equal(c.out[1], JSON.stringify(position(pose, player)))
  assert.equal(c.out[2], 'sky {"season":2,"weather":"clear","event":"new-year"}')
  const final = { season: 2, weather: 'clear', timeOfDay: 'morning', event: 'new-year' }
  c.emit('data', 'sky ' + JSON.stringify(final))
  t.mock.timers.tick(160)
  assert.deepEqual(events, [sky, 'spawn', final])
  assert.equal(c.out.length, 3)
})

test('a bad invite or fifth player cannot receive poses or displace the group', (t) => {
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  const received = []
  let active, pass
  const room = walkParty({
    makePeer: () => peer,
    sample: () => position(pose, player),
    receive: (p) => received.push(p),
    changed: (state, token) => {
      active = state
      pass = token
    },
  })
  t.after(() => room.leave())
  room.start()
  peer.open = true
  peer.emit('open')
  const key = invitation(pass).key
  function join(secret) {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + secret)
    return c
  }
  assert.deepEqual(join('wrong').out, ['invalid'])
  const first = join(key)
  assert.equal(first.out[0], 'welcome 1')
  const middle = join(key), third = join(key)
  assert.equal(middle.out[0], 'welcome 2')
  assert.equal(third.out[0], 'welcome 3')
  assert.equal(active, 'connected')
  const other = join(key)
  assert.deepEqual(other.out, ['full'])
  other.emit('data', JSON.stringify(position(pose, player)))
  assert.equal(received.length, 0)
  first.emit('data', JSON.stringify(position(pose, player)))
  assert.equal(received.length, 1)
  middle.emit('data', 'bye')
  assert.equal(active, 'connected')
  const replacement = join(key)
  assert.equal(replacement.out[0], 'welcome 2')
  first.emit('data', 'bye')
  third.close()
  assert.equal(active, 'connected')
  replacement.close()
  assert.equal(active, 'waiting')
  const second = join(key)
  assert.equal(second.out[0], 'welcome 1')
  room.leave()
  assert.equal(active, 'idle')
  assert.equal(second.out.at(-1), 'bye')
})
test('a four-player host relays validated snapshots per recipient, including late joins and slot reuse', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'] })
  const peer = new EventEmitter()
  peer.open = true
  peer.destroy = () => peer.emit('close')
  const sky = { season: 3, weather: 'clear', timeOfDay: 'daytime' }
  const moves = [], left = [], waves = [], throws = [], points = []
  let token
  const host = walkParty({
    makePeer: () => peer, changed: (_, code) => { token = code },
    sample: () => base, conditions: () => sky, onConditions: update => Object.assign(sky, update),
    receive: (p, first, id) => moves.push([p, first, id]),
    removed: id => left.push(id), onWave: id => waves.push(id),
    onThrow: (p, id) => throws.push([p, id]), onPoint: (at, id) => points.push([at, id]),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = id => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    assert.equal(c.out[0], 'welcome ' + id)
    assert.equal(c.out[1], 'sky ' + JSON.stringify(sky))
    assert.equal(c.out.at(-1), JSON.stringify(base))
    c.emit('data', JSON.stringify({ ...base, x: id, privateField: 'hidden' }))
    return c
  }
  const a = join(1), b = join(2), c = join(3)
  t.mock.timers.tick(80)
  const poseOf = id => JSON.stringify({ ...readPosition(JSON.stringify(base)), x: id })
  const sent = (slot, msg) => 'from ' + slot + ' ' + msg
  for (const [i, member] of [a, b, c].entries()) {
    const siblings = [1, 2, 3].filter(id => id !== i + 1)
    assert.deepEqual(member.out.filter(m => m.startsWith('from ')), siblings.map(id => sent(id, poseOf(id))))
    member.out.length = 0
  }
  assert.deepEqual(moves.map(([, first, id]) => [first, id]), [[false, 1], [false, 2], [false, 3]])
  a.emit('data', 'from 2 wave')
  a.emit('data', 'left 3')
  a.emit('data', 'from 3 ' + poseOf(7))
  a.emit('data', 'throw {}')
  a.emit('data', poseOf(99999))
  assert.equal(moves.length, 3)
  assert.deepEqual(left, [])
  assert.deepEqual(throws, [])
  assert.deepEqual(waves, [])
  a.emit('data', 'wave')
  // A brief backlog can skip a position update, never a one-shot throw.
  b.dataChannel = { bufferedAmount: 4500 }
  c.emit('data', 'throw ' + poseOf(3))
  assert.deepEqual(a.out, [sent(3, 'throw ' + poseOf(3))])
  assert.deepEqual(c.out, [sent(1, 'wave')])
  assert.deepEqual(b.out, [sent(1, 'wave'), sent(3, 'throw ' + poseOf(3))])
  assert.deepEqual(waves, [1])
  assert.equal(throws[0][1], 3)
  // Everyone but the sender sees where somebody points, in plain numbers.
  for (const member of [a, b, c]) member.out.length = 0
  a.emit('data', 'point 12.5 -3 700.25')
  a.emit('data', 'point 13 -3 700.25')
  a.emit('data', 'from 2 point 1 2 3')
  b.emit('data', 'point 1 2 <b>')
  b.emit('data', 'point 9 9')
  assert.deepEqual(points, [[{ x: 12.5, y: -3, z: 700.25 }, 1]])
  assert.deepEqual([a.out, b.out, c.out], [[], [sent(1, 'point 12.5 -3 700.25')], [sent(1, 'point 12.5 -3 700.25')]])
  host.point({ x: 1.239, y: 2, z: -3 })
  assert.deepEqual([a.out, b.out.at(-1), c.out.at(-1)], [['point 1.24 2 -3'], 'point 1.24 2 -3', 'point 1.24 2 -3'])
  // A guest can stow right away. Neither repeated clears nor another
  // quick click can break the sender's rate limit.
  for (const member of [a, b, c]) member.out.length = 0
  points.length = 0
  a.emit('data', 'point beam0')
  for (const msg of ['1 2 3 beam3', '1 2 3 beam1', 'beam0', 'beam0', '1 2 3 beam2']) b.emit('data', 'point ' + msg)
  const beam = [sent(2, 'point 1 2 3 beam1'), sent(2, 'point beam0')]
  assert.deepEqual(points, [[{ x: 1, y: 2, z: 3, grade: 1 }, 2], [{ grade: 0 }, 2]])
  assert.deepEqual([a.out, b.out, c.out], [beam, [], beam])
  t.mock.timers.tick(60)
  b.emit('data', 'point 1 2 3 beam2')
  assert.deepEqual(points.at(-1), [{ x: 1, y: 2, z: 3, grade: 2 }, 2])
  host.point({ x: 9, y: 8, z: 7, grade: 2 })
  host.point({ grade: 0 })
  for (const member of [a, b, c]) assert.deepEqual(member.out.slice(-2), ['point 9 8 7 beam2', 'point beam0'])
  for (const member of [a, b, c]) member.out.length = 0
  b.out.push('', '')
  a.emit('data', 'sky {"weather":"mist"}')
  c.emit('data', 'sky {"timeOfDay":"evening"}')
  a.emit('data', poseOf(8))
  t.mock.timers.tick(80)
  assert.equal(b.out.length, 2)
  assert.equal(c.out.at(-1), sent(1, poseOf(8)))
  a.emit('data', poseOf(9))
  b.dataChannel.bufferedAmount = 0
  t.mock.timers.tick(80)
  assert.equal(b.out.at(-1), sent(1, poseOf(9)))
  for (const member of [a, b, c])
    assert.ok(member.out.includes('sky {"season":3,"weather":"mist","timeOfDay":"evening"}'))
  a.close()
  assert.deepEqual(left, [1])
  assert.equal(b.out.at(-1), 'left 1')
  const returning = join(1)
  t.mock.timers.tick(80)
  assert.equal(c.out.at(-1), sent(1, poseOf(1)))
  host.leave()
  for (const member of [returning, b, c]) assert.equal(member.out.at(-1), 'bye')
})

test('a guest spawns by the host once and keeps other guests separate', t => {
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const events = []
  const group = walkParty({
    makePeer: () => peer, changed() {}, sample: () => base,
    receive: (_, first, id) => events.push([first ? 'spawn' : 'move', id]),
    onWave: id => events.push(['wave', id]), onThrow: (_, id) => events.push(['throw', id]),
    removed: id => events.push(['left', id]),
  })
  t.after(() => group.leave())
  group.start(code)
  peer.emit('open')
  c.emit('open')
  const p = JSON.stringify(base)
  for (const msg of ['welcome 3', 'from 1 ' + p, 'from 3 ' + p, 'from 0 ' + p, 'from 2 {}',
    p, 'from 1 wave', 'from 1 throw ' + p, 'left 1', 'from 1 ' + p, p]) c.emit('data', msg)
  assert.equal(group.slot, 3)
  assert.deepEqual(events, [['move', 1], ['spawn', 0], ['wave', 1], ['throw', 1], ['left', 1], ['move', 1], ['move', 0]])
})

test('after a handover every guest has a separate place even before receiving the other guests', () => {
  const { w } = partners()
  const slots = [0, 1, 2, 3]
  for (const host of slots) {
    const guests = []
    for (const slot of slots.filter(i => i !== host)) {
      const at = w.beside(base, [], slot, host)
      assert.ok(Math.hypot(at.x, at.z) < 4)
      for (const other of guests) assert.ok(Math.hypot(at.x - other.x, at.z - other.z) > .94)
      guests.push(at)
    }
  }
})

test('separate spawn positions and a shoulder boost stay tied to the right player', () => {
  const { state, w, step } = partners()
  const visitors = []
  for (let slot = 1; slot <= 3; slot++) {
    const at = w.beside(base, visitors, slot)
    assert.ok(Math.hypot(at.x, at.z) < 4)
    for (const p of visitors) assert.ok(Math.hypot(at.x - p.x, at.z - p.z) > 0.94)
    visitors.push(at)
  }
  const standing = { ...base, slot: 1, crouch: 0 }, low = { ...base, slot: 2 }
  w.jump()
  step(0.7, [standing, low])
  assert.ok(state.onShoulders)
  w.jump()
  step(0.05, [standing, low])
  assert.ok(!state.flip)
  step(0.08, [{ ...low, crouch: 0 }, standing])
  assert.ok(state.flip)
})

test('a quarry blast is shared once without echo, client coordinates or replay to late joiners', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter()
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket, blasts = 0
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key },
    sample: () => base, receive() {}, onBlast: () => blasts++,
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  assert.equal(host.schedulesBlasts, true)
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', 'blast')
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join()
  a.emit('data', 'blast 1,2')
  a.emit('data', 'from 2 blast')
  assert.equal(blasts, 0)
  a.emit('data', 'blast')
  b.emit('data', 'blast')
  assert.equal(blasts, 1)
  assert.deepEqual(b.out.filter(m => m.includes('blast')), ['from 1 blast'])
  assert.ok(!a.out.some(m => m.includes('blast')))
  const late = join()
  assert.ok(!late.out.some(m => m.includes('blast')))
})

test('only the host schedules blasts while guests can receive or request one', t => {
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  let blasts = 0
  const guest = walkParty({
    makePeer: () => peer, changed() {}, receive() {},
    sample: () => base, onBlast: () => blasts++,
  })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', 'blast')
  assert.equal(guest.schedulesBlasts, false)
  assert.equal(blasts, 0)
  c.emit('data', JSON.stringify(base))
  c.emit('data', 'from 1 blast')
  c.emit('data', 'blast')
  assert.equal(blasts, 1)
  guest.blast()
  assert.equal(c.out.at(-1), 'blast')
  guest.leave()
  assert.equal(guest.schedulesBlasts, true)
})

test('waves are one-shot events between paired walkers and cannot spawn or move a guest', (t) => {
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const events = []
  const room = walkParty({
    makePeer: () => peer,
    changed: () => {},
    sample: () => position(pose, player),
    receive: (_, spawn) => events.push(spawn ? 'join' : 'move'),
    onWave: () => events.push('wave'),
  })
  t.after(() => room.leave())
  room.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome')
  c.emit('data', 'wave')
  room.wave()
  assert.equal(c.out.length, 1)
  const sample = JSON.stringify(position(pose, player))
  c.emit('data', sample)
  c.emit('data', 'wave visitor')
  c.emit('data', 'wave')
  c.emit('data', sample)
  assert.deepEqual(events, ['join', 'wave', 'move'])
  room.wave()
  assert.deepEqual(c.out, ['join ' + invitation(code).key, sample, 'wave'])
  room.leave()
  room.wave()
  c.emit('data', 'wave')
  assert.equal(events.length, 3)
  assert.equal(c.out.at(-1), 'bye')
})

test('poses share lit sparklers and stroke breaks with bounded fields', () => {
  const held = position({ ...pose, sparkler: true, sparkTime: 21.5, reaching: true, stroke: 3 }, player)
  const remote = readPosition(JSON.stringify(held))
  assert.equal(remote.sparkTime, 21.5)
  assert.equal(remote.stroke, 3)
  assert.ok(remote.sparkler && remote.reaching)
  const invalid = readPosition(JSON.stringify({ ...held, sparkTime: 999 }))
  assert.ok(!invalid.sparkler && !invalid.reaching)
})

// Two walkers face each other. The second stands on -Z holding an unlit sparkler.
function sparklerPair() {
  function person(z, yaw, slot) {
    const state = { mode: 'walk', season: 1, x: 0, z, yaw, pitch: 0 }
    const w = walker({ lakes: [], buildings: [] }, state, true, () => 0)
    const play = snowPlay(state, w), bag = pocket(undefined, () => null)
    bag.takeSparklers(2)
    play.takeInHand('sparkler')
    // What everyone else receives, after the trip over the wire.
    const wire = () => ({ ...readPosition(JSON.stringify(position(state, w))), slot })
    return { state, play, bag, wire, mine: () => position(state, w) }
  }
  const lighter = person(0, 0, 0), friend = person(-1.4, Math.PI, 1)
  // Aim at the other sparkler, which is in the friend's right hand.
  lighter.state.yaw = .22
  lighter.state.pitch = .3
  return { lighter, friend }
}

test('holding a burning sparkler to a friend’s unlit one lights it from their own stock', () => {
  const { lighter, friend } = sparklerPair()
  const touch = sparkCatcher()
  const wait = seconds => touch(friend.mine(), [lighter.wire()], seconds)
  assert.ok(!canShare(lighter.mine(), friend.wire()), 'both unlit')
  assert.ok(lighter.play.lightSparkler(lighter.bag))
  assert.ok(canShare(lighter.mine(), friend.wire()), 'the prompt shows before reaching out')
  lighter.play.releaseSparkler()
  assert.equal(wait(1), undefined, 'a burning sparkler at rest lights nothing')

  lighter.play.lightSparkler(lighter.bag)
  assert.equal(wait(catchTime * .6), undefined)
  lighter.play.releaseSparkler()
  wait(.01)
  lighter.play.lightSparkler(lighter.bag)
  assert.equal(wait(catchTime * .6), undefined, 'letting go starts the touch again')
  assert.equal(wait(catchTime * .6).slot, 0)
  assert.ok(friend.play.igniteSparkler(friend.bag))
  assert.equal(friend.state.sparkTime, sparkLife)
  assert.ok(!friend.state.reaching)
  assert.deepEqual([lighter.bag.sparklers, friend.bag.sparklers], [1, 1])

  // An already burning sparkler keeps its time and costs nothing more.
  friend.play.step(5)
  assert.equal(wait(1), undefined)
  assert.ok(!friend.play.igniteSparkler(friend.bag))
  assert.equal(friend.state.sparkTime, sparkLife - 5)
  assert.equal(friend.bag.sparklers, 1)
  assert.ok(!canShare(lighter.mine(), friend.wire()))
})

test('a sparkler only catches when the friend aims at it up close', () => {
  const { lighter, friend } = sparklerPair()
  lighter.play.lightSparkler(lighter.bag)
  const can = (from = {}, to = {}) => canShare({ ...lighter.wire(), ...from }, { ...friend.wire(), ...to })
  assert.ok(can())
  for (const bad of [{ yaw: .8 }, { yaw: .22 + Math.PI }, { pitch: 1 }, { pitch: -.3 }, { z: 1.2 }, { y: 3 },
    { swimming: true }, { climbing: true }])
    assert.ok(!can(bad), JSON.stringify(bad))
  for (const bad of [{ swimming: true }, { climbing: true }, { sparkTime: undefined }, { sparkTime: 3 }])
    assert.ok(!can({}, bad), JSON.stringify(bad))
  // Drawing on the snow at the friend's feet leaves their sparkler alone.
  assert.ok(!can({ pitch: .93 }))
  // Crouched and seated friends hold it lower.
  assert.ok(!can({}, { crouch: .67 }) && can({ pitch: .8 }, { crouch: .67 }))
  assert.ok(!can({}, { seatYaw: Math.PI }) && can({ pitch: .9 }, { seatYaw: Math.PI }))
})

test('held snowballs follow the pose, throws use a validated one-shot origin after pairing', t => {
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const origin = position({ ...pose, jump: 0 }, player)
  const held = position({ ...pose, jump: 0, snowball: true }, player)
  const received = [], thrown = []
  const room = walkParty({
    makePeer: () => peer, changed() {}, sample: () => origin,
    receive: p => received.push(p), onThrow: p => thrown.push(p),
  })
  t.after(() => room.leave())
  room.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome')
  const message = 'throw ' + JSON.stringify(origin)
  c.emit('data', message)
  room.throwSnowball()
  assert.equal(c.out.length, 1)
  assert.equal(thrown.length, 0)
  c.emit('data', JSON.stringify(held))
  assert.deepEqual(received, [held])
  c.emit('data', 'throw {}')
  c.emit('data', 'throw ' + JSON.stringify({ ...origin, x: 50000 }))
  assert.equal(thrown.length, 0)
  c.emit('data', message)
  assert.deepEqual(thrown, [origin])
  assert.equal(received.length, 1)
  c.dataChannel = { bufferedAmount: 4500 }
  room.throwSnowball()
  assert.equal(c.out.at(-1), message)
})

test('waves rise, sweep in both directions and return to rest, or hold still with reduced motion', () => {
  assert.equal(wavePose(waveDuration, false).lift, 0)
  assert.ok(wavePose(waveDuration - 0.48, false).swing > 0.9)
  assert.ok(wavePose(waveDuration - 0.79, false).swing < -0.9)
  assert.deepEqual(wavePose(0.5, true), { lift: 1, swing: 0 })
  assert.equal(wavePose(0, true), null)
  assert.equal(wavePose(0, false), null)
})

test('a still local wave only needs the first and last picture', () => {
  const wave = localWave(null, waveDuration, true, 3)
  for (let i = 1; i < 114; i++) assert.equal(localWave(wave, waveDuration - i / 60, true, 3), wave)
  assert.equal(localWave(wave, 0, true, 3), null)
  assert.notEqual(localWave(wave, 1, false, 3), wave)
  assert.equal(localWave(wave, 1, true, 4).slot, 4)
  assert.deepEqual(localWave({ five: true, slot: 3 }, 1, true, 3), wave)
})

test('the guest spawns only on the first pose, never on movement or a later update', (t) => {
  const peer = new EventEmitter(),
    c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const called = []
  const room = walkParty({
    makePeer: () => peer,
    sample: () => position(pose, player),
    receive: (_, spawn) => called.push(spawn),
    changed: () => {},
  })
  t.after(() => room.leave())
  room.start(code)
  peer.emit('open')
  c.emit('open')
  assert.deepEqual(c.out, ['join ' + invitation(code).key])
  c.emit('data', 'welcome')
  c.emit('data', '{}')
  assert.equal(c.out.length, 1)
  for (const x of [155, 180, 360]) c.emit('data', JSON.stringify(position({ ...pose, x }, player)))
  assert.deepEqual(called, [true, false, false])
  room.leave()
  c.emit('data', JSON.stringify(position(pose, player)))
  assert.equal(called.length, 3)
})
test('meet points avoid walls, follow the inviting player and preserve the roof', () => {
  const wall = [
    [-0.1, -1],
    [0.1, -1],
    [0.1, -0.8],
    [-0.1, -0.8],
  ]
  const g = () => 0
  const roof = roofField(g)
  roof.face([
    [-4, 3, -4],
    [4, 3, -4],
    [4, 3, 4],
    [-4, 3, 4],
  ])
  const state = {}
  const w = walker({ lakes: [], buildings: [[1, wall]] }, state, true, g, g, [], roof)
  const p = { x: 0, z: 0, y: 0, yaw: 0 }
  const at = w.beside(p)
  assert.ok(Math.abs(at.x) > 1)
  assert.ok(!w.start(at.x, at.z, 0).error)
  const high = w.beside({ ...p, roof: true, y: 3 })
  assert.ok(high.roof)
  Object.assign(state, high)
  w.standOnRoof()
  assert.equal(w.surface(state.x, state.z), 3)
  assert.ok(w.onRoof)
})
test('meet on the same shop floor or in the water', () => {
  const town = readTown()
  const w = walker(town, {}, true, () => 0)
  const [x, z] = shopPoint(5, -2.5)
  const at = w.beside({ x, z, yaw: 0, upper: true })
  assert.ok(inSunShop(at.x, at.z) && sunUpper(at.x, at.z, at.upper))
  const lake = [
    5,
    [
      [-25, -25],
      [25, -25],
      [25, 25],
      [-25, 25],
    ],
    [],
  ]
  const s = {}
  const swim = walker({ buildings: [], lakes: [lake] }, s, true, () => 5)
  Object.assign(s, swim.beside({ x: 0, z: 0, yaw: 1, swimming: true, depth: 1 }))
  swim.refreshWater()
  assert.equal(s.swimming, true)
})

test('leaving while the network library is loading cannot open a late connection', async () => {
  let resolve, calls = 0
  const party = walkParty({
    loadPeer: () => new Promise(done => { resolve = done }),
    changed: () => {},
  })
  const start = party.start()
  assert.ok(party.active)
  party.leave()
  resolve(() => { calls++ })
  await start
  assert.equal(calls, 0)
  assert.equal(party.active, false)
})

test('a guest is told when the friend was found but the networks would not connect them', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  for (const [found, reason] of [[true, 'direct'], [false, 'lost']]) {
    const peer = new EventEmitter(), conn = new EventEmitter(), said = []
    Object.assign(conn, { serialization: 'raw', close: () => conn.emit('close') })
    Object.assign(peer, { open: true, destroy: () => peer.emit('close'), connect: () => conn })
    let given
    const guest = walkParty({ makePeer: (id, pass) => { given = pass; return peer }, sample: () => null, receive() {}, changed: kind => said.push(kind) })
    const code = 'K1-' + '1'.repeat(32) + '-' + '2'.repeat(32)
    await guest.start(code)
    assert.deepEqual(given, { code, id: 'kuz1-' + '1'.repeat(32), key: '2'.repeat(32) })
    peer.emit('open')
    if (found) conn.emit('iceStateChanged', 'checking')
    conn.emit('close')
    assert.equal(said.at(-1), reason)
    assert.equal(guest.active, false)
  }
})

test('four walkers share rocket bursts and ground items with a single winner per pickup', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter()
  peer.open = true
  peer.destroy = () => peer.emit('close')
  const launches = []
  let ticket, collected = 0
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key },
    sample: () => base, receive() {},
    onRocket: (shot, slot) => launches.push([shot, slot]), onPickup: () => collected++,
  })
  t.after(() => host.leave())
  const point = { x: 0, y: 0, z: -1 }
  const shot = { ...point, y: 1, yaw: 0, angle: 1.12, at: 1000, seed: 812, fuse: true }
  const message = 'rocket ' + JSON.stringify(shot)
  host.dropRocket(point)
  host.start()
  peer.emit('open')
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', message)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join()
  assert.equal(launches.length, 0)
  b.dataChannel = { bufferedAmount: 5000 }
  a.emit('data', 'from 2 ' + message)
  a.emit('data', 'rocket {}')
  a.emit('data', 'rocket ' + JSON.stringify({ ...shot, celebration: true }))
  a.emit('data', message)
  a.emit('data', message)
  assert.deepEqual(launches, [[shot, 1]])
  assert.ok(!a.out.some(m => m.includes('rocket ')))
  const prefix = 'from 1 rocket '
  assert.deepEqual(b.out.filter(m => m.startsWith(prefix)).map(m => JSON.parse(m.slice(prefix.length))), [shot])
  const late = join()
  assert.ok(!late.out.some(m => m.includes('rocket ')))
  assert.equal(late.out.at(-1), 'item 1 ' + JSON.stringify(point))
  b.emit('data', 'take 1')
  a.emit('data', 'take 1')
  host.pickUp(1)
  assert.equal(host.drops.size, 0)
  assert.equal(collected, 0)
  for (const c of [a, b, late]) assert.deepEqual(c.out.filter(m => m.startsWith('taken ')), ['taken 1 2'])
  a.emit('data', 'drop ' + JSON.stringify({ ...point, y: 8 }))
  assert.equal(a.out.at(-1), 'returned')
  assert.equal(host.drops.size, 0)
  a.emit('data', 'drop ' + JSON.stringify(point))
  assert.deepEqual(host.drops.get(2), point)
  host.pickUp(2)
  assert.equal(collected, 1)
  host.launchRocket(shot)
  for (const c of [a, b, late]) assert.equal(c.out.at(-1), message)
})

const thrown = { x: 0, y: 0, z: -1, k: 'alenka', r: 3, a: 1, s: 77, legs: [[0, 1.6, 1, 0, 1, -1, .7]] }
test('a thrown thing flies for everybody and goes to whoever picks it up first', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), got = [], seen = []
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {},
    onPickup: item => got.push(item), onItems: item => item && seen.push(item),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join(), items = c => c.out.filter(m => m.startsWith('item ')).map(m => JSON.parse(m.replace(/^item \d+ /, '')))
  // Nobody can throw in another player's name.
  a.emit('data', 'toss ' + JSON.stringify({ ...thrown, by: 3 }))
  for (const c of [a, b]) assert.deepEqual(items(c), [{ ...thrown, by: 1 }])
  assert.equal(seen.length, 1)
  assert.equal(seen[0].time, .7)
  assert.deepEqual(items(join()), [{ ...thrown, legs: undefined, by: 1 }].map(i => JSON.parse(JSON.stringify(i))), 'it lies still for a latecomer')
  b.emit('data', 'take 1')
  a.emit('data', 'take 1')
  host.pickUp(1)
  assert.deepEqual(a.out.filter(m => m.startsWith('taken ')), ['taken 1 2'])
  assert.equal(got.length, 0)
  // The host throws and takes back.
  assert.ok(host.toss({ ...thrown, s: 78 }))
  host.pickUp(2)
  assert.equal(got[0].k, 'alenka')
  assert.equal(got[0].r, 3)
  // From too far away, or nonsense.
  for (const bad of [{ x: 200 }, { k: 'tank' }, { legs: [[0, 0]] }]) {
    a.emit('data', 'toss ' + JSON.stringify({ ...thrown, ...bad }))
    assert.equal(a.out.at(-1), 'back')
  }
  for (let i = 0; i < 30; i++) a.emit('data', 'toss ' + JSON.stringify({ ...thrown, s: 100 + i }))
  assert.ok(host.drops.size <= 9, 'nobody can throw thirty at once')
  // The ground has room for the newest food, and keeps the rockets.
  host.dropRocket({ x: 0, y: 0, z: 0 })
  for (let i = 0; i < 500; i++) assert.ok(host.toss({ ...thrown, s: 200 + i }))
  assert.equal(host.drops.size, 400)
  assert.equal([...host.drops.values()].filter(i => !i.k).length, 1)
  host.clear([...host.drops.keys()].at(-1))
  assert.equal(host.drops.size, 399)
})

test('a handoff reserves exactly one item for its intended walker, even against the host', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), got = []
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base,
    receive() {}, onPickup: item => got.push(item),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const sender = join(), recipient = join(), other = join()
  const offer = slot => nearbyThing(host.drops, { mode: 'walk', x: 0, z: 0, jump: 0, yaw: 0 }, { surface: () => 0 }, slot)
  sender.emit('data', 'toss ' + JSON.stringify({ ...thrown, to: 2 }))
  const gift = host.drops.get(1)
  other.emit('data', 'take 1')
  gift.age = gift.time
  host.pickUp(1)
  sender.emit('data', 'take 1')
  assert.equal(offer(0), undefined)
  assert.equal(offer(2), 1)
  assert.equal(got.length, 0)
  // Another object within reach remains available.
  host.dropRocket({ x: 0, y: 0, z: -1.5 })
  assert.equal(offer(3), 2)
  other.emit('data', 'take 2')
  recipient.emit('data', 'take 1')
  sender.emit('data', 'take 1')
  assert.deepEqual(sender.out.filter(m => m.startsWith('taken ')), ['taken 2 3', 'taken 1 2'])

  // A full bag leaves the gift on the ground until the catch window closes.
  host.toss({ ...thrown, to: 1 })
  const missed = host.drops.get(3)
  missed.age = missed.time + handoffGrace - .001
  recipient.emit('data', 'take 3')
  assert.equal(host.drops.get(3), missed)
  missed.age = missed.time + handoffGrace
  assert.equal(offer(2), 3)
  recipient.emit('data', 'take 3')
  assert.equal(other.out.at(-1), 'taken 3 2')

  sender.emit('data', 'toss ' + JSON.stringify({ ...thrown, to: 0 }))
  other.emit('data', 'take 4')
  host.pickUp(4)
  assert.equal(got.length, 1)
  host.toss({ ...thrown, to: 3 })
  other.emit('data', 'bye')
  host.pickUp(5)
  assert.equal(got.length, 2)
  assert.equal(host.drops.size, 0)
})

test('the host makes the tea for everybody, and guests only ask', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), asked = []
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket, willing = true
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {},
    onTea: (text, from, slot) => { asked.push([text, from.x, slot]); return willing }, teaNow: () => '32 0 00000',
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = metadata => {
    const c = connection()
    c.metadata = metadata
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', 'tea boil')
    c.emit('data', JSON.stringify(base))
    return c
  }
  const poured = c => c.out.filter(m => m.startsWith('tea '))
  const a = join(), b = join()
  assert.deepEqual(asked, [], 'nobody asks before they are here')
  for (const c of [a, b]) assert.deepEqual(poured(c), ['tea 32 0 00000'], 'a latecomer finds the kettle on')
  a.emit('data', 'tea boil')
  b.emit('data', 'tea pour 2')
  assert.deepEqual(asked, [['boil', base.x, 1], ['pour 2', base.x, 2]])
  host.tellTea('- 5 00400 2 pour 2')
  for (const c of [a, b]) assert.equal(poured(c).at(-1), 'tea - 5 00400 2 pour 2')
  const current = join({ teaReceipts: true })
  assert.deepEqual(poured(current), ['tea all 32 0 00000'])
  willing = false
  current.emit('data', 'tea take 2')
  assert.equal(poured(current).at(-1), 'tea no')
  assert.equal(poured(b).at(-1), 'tea - 5 00400 2 pour 2')
  willing = true
  asked.length = 0
  for (let i = 0; i < 40; i++) a.emit('data', 'tea take 2')
  assert.ok(asked.length < 40 && asked.length > 3, 'nobody can empty the table in a blink')
  assert.ok(!host.askTea('boil'), 'the host does not ask')
})

test('things to play with at home are asked for by name and told to everybody', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), asked = []
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {},
    onHome: (text, from, slot) => { asked.push([text, from.x, slot]); return true }, homeNow: () => ['tape 1 1 305', 'sofa ------'],
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const c = connection()
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(ticket).key)
  c.emit('data', 'home tape play')
  c.emit('data', JSON.stringify(base))
  assert.deepEqual(asked, [])
  assert.deepEqual(c.out.filter(m => m.startsWith('home ')), ['home tape 1 1 305', 'home sofa ------'], 'a latecomer hears the music')
  c.emit('data', 'home tape stop')
  assert.deepEqual(asked, [['tape stop', base.x, 1]])
  host.tellHome('tape 1 0 311 stop')
  assert.equal(c.out.at(-1), 'home tape 1 0 311 stop')
  for (let i = 0; i < 60; i++) c.emit('data', 'home tape play')
  assert.ok(asked.length < 20, 'nobody can rattle the keys')
  c.emit('data', 'home tape unfit')
  assert.equal(c.out.at(-1), 'home tape no', 'release the space reserved for the part')
  for (const deed of ['quick 2', 'swap 1', 'fit 2']) {
    c.emit('data', 'home tape ' + deed)
    assert.equal(c.out.at(-1), 'home tape no ' + deed, 'release only the item that was refused')
  }
  assert.ok(!host.askHome('tape play'))
})

test('a guest hears about the tea from the host alone', t => {
  const peer = new EventEmitter(), c = connection(), heard = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onTea: (text, from) => heard.push([text, from]), teaNow: () => '- 0 00000' })
  t.after(() => guest.leave())
  assert.ok(!guest.askTea('boil'))
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  c.emit('data', 'tea - 6 00000 0 brew')
  assert.deepEqual(heard, [['- 6 00000 0 brew', undefined]])
  assert.ok(guest.askTea('pour 1'))
  assert.equal(c.out.at(-1), 'tea pour 1')
  const sent = c.out.length
  guest.tellTea('- 6 44444')
  assert.equal(c.out.length, sent, 'a guest cannot fill the glasses of others')
})

test('a door opened while the connection is being mended is told afterwards', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => {}
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  c.dataChannel = { bufferedAmount: Infinity }
  guest.turnDoor(4, 1)
  assert.ok(guest.askAngel('1 2 3'))
  assert.deepEqual(c.out.slice(-4), [JSON.stringify(base), 'door 4 1', JSON.stringify(base), 'angel 1 2 3'])
  // The line stands in the notebook of whoever wrote it already.
  assert.ok(guest.askSummit('a line'))
  assert.equal(c.out.at(-1), 'summit a line')
  // Whether these can be done, the player learns at once.
  assert.ok(!guest.askFire('light 1') && !guest.askTea('boil') && !guest.toss(thrown))
})

test('the host repeats the doors only when whoever moved one is ready to believe it', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), c = connection()
  peer.destroy = () => {}
  let ticket
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, receive() {}, sample: () => base, doorsNow: () => '010' })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(ticket).key)
  c.emit('data', JSON.stringify(base))
  c.out.length = 0
  c.emit('data', 'door 1 1')
  t.mock.timers.tick(1200)
  assert.ok(!c.out.includes('doors 010'))
  t.mock.timers.tick(200)
  assert.ok(c.out.includes('doors 010'))
})

test('what was in the air when the host was lost comes back', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  const peer = new EventEmitter(), c = connection(), returned = []
  let rockets = 0
  peer.connect = () => c
  peer.destroy = () => {}
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onReturn: item => returned.push(item.s), onPickup: () => rockets++ })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  assert.ok(guest.toss(thrown) && guest.toss({ ...thrown, s: 78 }))
  c.emit('data', 'item 5 ' + JSON.stringify({ ...thrown, by: 2 }))
  assert.ok(guest.dropRocket({ x: 0, y: 0, z: -1 }))
  c.close()
  assert.deepEqual([returned, rockets], [[78], 1])
})

test('who leaves over a dead link takes back what nobody caught, and over a live one the host has it', () => {
  for (const silent of [true, false]) {
    const peer = new EventEmitter(), c = connection(), returned = []
    let rockets = 0
    peer.connect = () => c
    peer.destroy = () => {}
    const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onReturn: item => returned.push(item.s), onPickup: () => rockets++ })
    guest.start(code)
    peer.emit('open')
    c.emit('open')
    c.emit('data', 'welcome 2')
    c.emit('data', JSON.stringify(base))
    assert.ok(guest.toss(thrown) && guest.dropRocket({ x: 0, y: 0, z: -1 }))
    c.silent = silent
    guest.leave()
    assert.deepEqual([returned, rockets], silent ? [[thrown.s], 1] : [[], 0])
  }
})

test('a guest sees their own throw at once and gets it back if it was refused', t => {
  const peer = new EventEmitter(), c = connection(), returned = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onReturn: item => returned.push(item) })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  let credits = 0
  assert.ok(guest.toss(thrown, () => credits++))
  assert.equal(credits, 0)
  assert.equal(c.out.at(-1), 'toss ' + JSON.stringify(thrown))
  const [[id, mine]] = guest.drops
  assert.ok(id < 0)
  mine.age = .4
  c.emit('data', 'item 5 ' + JSON.stringify({ ...thrown, by: 2 }))
  assert.equal(credits, 1)
  assert.deepEqual([...guest.drops.keys()], [5])
  assert.equal(guest.drops.get(5), mine, 'the flight goes on')
  assert.ok(guest.toss({ ...thrown, s: 78 }, () => credits++))
  // Another player's comes in between.
  c.emit('data', 'item 6 ' + JSON.stringify({ ...thrown, by: 1 }))
  assert.equal(guest.drops.size, 3)
  c.emit('data', 'back')
  assert.deepEqual([...guest.drops.keys()], [5, 6])
  assert.equal(returned[0].s, 78)
  c.emit('data', 'back')
  assert.equal(returned.length, 1)
  assert.equal(credits, 1)
  c.emit('data', 'item 7 ' + JSON.stringify({ ...thrown, k: 'tank' }))
  assert.equal(guest.drops.size, 2)
  assert.ok(!guest.toss({ ...thrown, r: 99 }))
})

test('dawn expires guest pickups, throws and rockets without taking hats or fresh reservations', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout'] })
  for (const reply of ['accepted', 'refused', 'lost']) {
    const peer = new EventEmitter(), c = connection(), returned = [], picked = []
    let held = 0, credits = 0
    peer.connect = () => c
    peer.destroy = () => {}
    const guest = walkParty({
      makePeer: () => peer, changed() {}, receive() {}, sample: () => base,
      onReserve() { held++; return () => held-- },
      onReturn: item => returned.push(item.k), onPickup: item => picked.push(item.k ?? 'rocket'),
    })
    t.after(() => guest.leave())
    guest.start(code)
    peer.emit('open')
    c.emit('open')
    const send = text => c.emit('data', text)
    send('welcome 2')
    send(JSON.stringify(base))
    const rocket = { x: 0, y: 0, z: -1 }
    send('item 1 ' + JSON.stringify({ ...thrown, by: 1 }))
    send('item 2 ' + JSON.stringify({ ...rocket, k: 'brim', s: 11 }))
    assert.ok(guest.pickUp(1))
    assert.ok(guest.toss(thrown, () => credits++))
    assert.ok(guest.toss({ ...rocket, k: 'cap', s: 900 }))
    assert.ok(guest.dropRocket(rocket))
    assert.equal(held, 4)
    guest.dawn()
    guest.dawn()
    assert.equal(held, 1)
    assert.deepEqual([...guest.drops.keys()], [2, -901])
    if (reply === 'lost') {
      c.close()
      assert.deepEqual(returned, ['cap'])
    } else {
      // Reuse the very same throw seed and rocket spot before either reply.
      assert.ok(guest.toss(thrown, () => credits++))
      assert.ok(guest.dropRocket(rocket))
      send('taken 1 2')
      send(reply === 'accepted' ? 'item 3 ' + JSON.stringify({ ...thrown, by: 2 }) : 'back')
      send('returned')
      assert.equal(held, 3)
      assert.equal(credits, 0)
      assert.deepEqual([...guest.drops.keys()], [2, -901, -thrown.s - 1])
      send('back')
      assert.deepEqual(returned, ['cap'])
      send('item 4 ' + JSON.stringify({ ...thrown, by: 2 }))
      send('placed')
      assert.equal(credits, 1)
      assert.deepEqual([...guest.drops.keys()], [2, 4])
    }
    assert.equal(held, 0)
    assert.deepEqual(picked, [])
  }
})

test('a pending hat never hides the last confirmed drop and comes back just once if refused', t => {
  const peer = new EventEmitter(), c = connection(), returned = []
  peer.connect = () => c
  peer.destroy = () => {}
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onReturn: item => returned.push(item.k) })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  const hat = { x: 0, y: 0, z: -1, k: 'cap', s: 900 }
  for (let i = 1; i < 400; i++) c.emit('data', 'item ' + i + ' ' + JSON.stringify({ x: 0, y: 0, z: 0 }))
  assert.ok(guest.toss(hat))
  c.emit('data', 'item 400 ' + JSON.stringify({ ...hat, by: 0, k: 'pompom' }))
  c.emit('data', 'back')
  assert.equal(guest.drops.size, 400)
  assert.equal(guest.drops.get(400).k, 'pompom')
  assert.deepEqual(returned, ['cap'])
  assert.ok(!guest.toss(hat))
  c.emit('data', 'taken 1 0')
  assert.ok(guest.toss(hat))
  c.emit('data', 'item 401 ' + JSON.stringify({ ...hat, by: 2 }))
  c.close()
  assert.deepEqual(returned, ['cap'])
})

test('signal whistles address street cats while ordinary signs still only address player slots', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), heard = []
  peer.open = true
  peer.destroy = () => peer.emit('close')
  let ticket
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => base, receive() {},
    onSign: (...args) => heard.push(args),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', 'sign callone 1')
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join()
  for (const what of ['callone', 'calltwo 8', 'calltwo -1', 'callone 01', 'calltwo 0 1', 'five 4', 'five 0 1',
    'found 7', 'found 0 0', 'found 0 10000', 'found 0 01', 'found 0 1.5'])
    a.emit('data', 'sign ' + what)
  assert.deepEqual(heard, [])
  a.emit('data', 'sign callone 0')
  a.emit('data', 'sign calltwo 1')
  t.mock.timers.tick(150)
  a.emit('data', 'sign calltwo 7')
  assert.deepEqual(heard, [['callone', 0, 1], ['calltwo', 7, 1]])
  assert.deepEqual(b.out.filter(m => m.startsWith('from 1 sign ')), ['from 1 sign callone 0', 'from 1 sign calltwo 7'])
  host.sign('calltwo', 0)
  assert.ok(a.out.includes('sign calltwo 0'))
  t.mock.timers.tick(150)
  a.emit('data', 'sign found 2 9999')
  t.mock.timers.tick(150)
  a.emit('data', 'sign found 0')
  assert.deepEqual(heard.slice(2), [['found', 2, 1, 9999], ['found', 0, 1]])
  assert.ok(b.out.includes('from 1 sign found 2 9999'))
})

test('a short stall keeps separate guest launches intact without repeating them or admitting a flood', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 20000 })
  const peer = new EventEmitter(), seen = []
  peer.destroy = () => peer.emit('close')
  let ticket
  const host = walkParty({
    makePeer: () => peer, sample: () => base, receive() {}, changed: (_, pass) => { ticket = pass },
    onRocket: ({ seed }) => seen.push('rocket ' + seed), onCracker: ({ seed }) => seen.push('cracker ' + seed),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  function join() {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(base))
    return c
  }
  const a = join(), b = join()
  function send(seed, at) {
    const point = { x: 0, y: 11, z: 0, at, seed }
    a.emit('data', 'rocket ' + JSON.stringify({ ...point, yaw: 0, angle: 1.3, fuse: true }))
    a.emit('data', 'cracker ' + JSON.stringify({ ...point, kind: 0, vx: 1, vy: 1, vz: 1, left: 1 }))
  }
  // All arrive in a single frame. The guest's clock runs ahead of the host's.
  for (let i = 1; i <= 4; i++) send(i, 60000 + i * 650)
  send(5, 62601)
  send(6, 63250)
  const expected = [1, 2, 3, 4].flatMap(n => ['rocket ' + n, 'cracker ' + n])
  assert.deepEqual(seen, expected)
  t.mock.timers.tick(1300)
  send(2, 61300)
  send(7, 64000)
  send(8, 64001)
  expected.push('rocket 7', 'cracker 7')
  assert.deepEqual(seen, expected)
  const relayed = b.out.flatMap(m => {
    const match = /^from 1 (rocket|cracker) (.+)$/.exec(m)
    return match ? [match[1] + ' ' + JSON.parse(match[2]).seed] : []
  })
  assert.deepEqual(relayed, expected)
})

test('what the host let through reaches a guest in full, even if a stall brings it all at once', t => {
  const peer = new EventEmitter(), c = connection(), seen = {}
  const count = what => () => { seen[what] = (seen[what] ?? 0) + 1 }
  peer.connect = () => c
  peer.destroy = () => {}
  const guest = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => base,
    onRocket: count('rocket'), onCracker: count('cracker'), onThrow: count('throw'), onBlow: count('blow'), onBur: count('bur'), onSign: count('sign') })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  const here = { x: 0, y: 11, z: 0 }, flies = { ...here, vx: 1, vy: 1, vz: 1 }, at = Date.now()
  for (const seed of [1, 2]) for (const message of ['rocket ' + JSON.stringify({ ...here, yaw: 0, angle: 1.3, seed, at }), 'cracker ' + JSON.stringify({ kind: 0, ...flies, left: 1, seed, at }),
    'throw ' + JSON.stringify(base), 'blow ' + JSON.stringify({ ...here, yaw: 0, pitch: 0, n: 1, seed, at }), 'bur ' + JSON.stringify({ ...flies, dry: 0, seed, at }), 'sign whistle']) c.emit('data', 'from 1 ' + message)
  assert.deepEqual(seen, { rocket: 2, cracker: 2, throw: 2, blow: 2, bur: 2, sign: 2 })
})

test('a guest sees simultaneous host and town rockets without replaying duplicate launches', t => {
  const peer = new EventEmitter(), c = connection(), seen = []
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  const guest = walkParty({
    makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onRocket: shot => seen.push(shot),
  })
  t.after(() => guest.leave())
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  const personal = { x: 1, y: 2, z: 3, yaw: 0, angle: 1, at: 100, seed: 123 }
  const town = { ...personal, seed: 456, celebration: true }
  const next = { ...personal, seed: 789, at: 800 }
  for (const shot of [town, personal, next, town, personal]) c.emit('data', 'rocket ' + JSON.stringify(shot))
  assert.deepEqual(seen, [town, personal, next])
})

test('a guest exchanges items without overwriting solo drops or duplicating a pickup', t => {
  const peer = new EventEmitter(), c = connection()
  peer.connect = () => c
  peer.destroy = () => peer.emit('close')
  let pickups = 0
  const guest = walkParty({
    makePeer: () => peer, changed() {}, receive() {}, sample: () => base, onPickup: () => pickups++,
  })
  t.after(() => guest.leave())
  const point = { x: 1, y: 0, z: 0 }
  guest.dropRocket(point)
  guest.start(code)
  peer.emit('open')
  c.emit('open')
  c.emit('data', 'welcome 2')
  c.emit('data', JSON.stringify(base))
  assert.equal(guest.drops.size, 0)
  assert.ok(guest.dropRocket(point))
  assert.equal(c.out.at(-1), 'drop ' + JSON.stringify(point))
  c.emit('data', 'item 6 ' + JSON.stringify(point))
  c.emit('data', 'placed')
  guest.pickUp(6)
  assert.equal(c.out.at(-1), 'take 6')
  c.emit('data', 'taken 6 2')
  c.emit('data', 'taken 6 2')
  assert.equal(pickups, 1)
  assert.equal(guest.drops.size, 0)
  guest.leave()
  assert.deepEqual(guest.drops.get(1), point)
  const carried = position({ ...pose, rocket: true }, player)
  assert.equal(readPosition(JSON.stringify(carried)).rocket, true)
})

test('a host checks the sockets available to the party before accepting a sky request', async t => {
  const { play } = await import('../src/gameMode.js')
  play('tuesday')
  t.after(() => play('explore'))
  t.mock.timers.enable({ apis: ['setInterval'] })
  const peer = new EventEmitter()
  peer.destroy = () => peer.emit('close')
  const sky = { season: 1, weather: 'clear', timeOfDay: 'morning', event: 'none' }
  let ticket
  const party = walkParty({
    makePeer: () => peer,
    changed: (_, pass) => { ticket = pass },
    sample: () => position(pose, player),
    receive() {},
    conditions: () => sky, onConditions: edit => Object.assign(sky, edit),
  })
  t.after(() => party.leave())
  party.start()
  peer.open = true
  peer.emit('open')
  const join = dial => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify(position({ ...pose, dial }, player)))
    return c
  }
  const one = join()
  one.emit('data', 'sky {"timeOfDay":"night"}')
  assert.equal(sky.timeOfDay, 'morning')
  sky.dial = 1
  one.emit('data', 'sky {"timeOfDay":"evening","weather":"mist"}')
  assert.equal(sky.timeOfDay, 'morning')
  one.emit('data', 'sky {"timeOfDay":"evening"}')
  assert.equal(sky.timeOfDay, 'evening')
  const two = join(2)
  one.emit('data', 'sky {"weather":"rain"}')
  assert.equal(sky.weather, 'rain')
  one.emit('data', 'sky {"event":"new-year"}')
  assert.equal(sky.event, 'none')
  two.emit('data', JSON.stringify(position({ ...pose, dial: 3 }, player)))
  one.emit('data', 'sky {"event":"new-year","season":3}')
  assert.equal(sky.event, 'new-year')
  assert.equal(sky.season, 3)
  two.emit('data', JSON.stringify(position(pose, player)))
  one.emit('data', 'sky {"season":0}')
  assert.equal(sky.season, 3)
})
