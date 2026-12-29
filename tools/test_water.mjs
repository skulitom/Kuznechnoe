import assert from 'node:assert/strict'
import test from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { forageSounds } from '../src/forageSound.js'
import { runHeard, runningWave, runRate, runs } from '../src/tapSound.js'
import { spot } from '../src/teaPlan.js'
import { along, apply, at, bowl, flow, fresh, full, head, inTub, mixer, onToilet, readDeed, readWater, refill, sink, tapNames, taps, tub, wc, writeDeed, writeWater } from '../src/waterPlan.js'
import { showering, washing, waterPlay } from '../src/waterPlay.js'

const floor = spot([0, 0]).y
// Somebody in the flat, without the rest of the town.
function visitor(links = {}) {
  const heard = [], sent = [], clean = [], felt = [], s = { mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep, seat: null }
  const offBy = p => {
    const dx = p.x - s.x, dy = p.y - floor - (s.seat?.tub ? 1.8 : 1.6), dz = p.z - s.z, far = Math.hypot(dx, dy, dz)
    return Math.acos(Math.min(1, (Math.cos(s.pitch) * (-Math.sin(s.yaw) * dx - Math.cos(s.yaw) * dz) - Math.sin(s.pitch) * dy) / far))
  }
  let now = 0
  const player = {
    rest: seat => { s.seat = seat; Object.assign(s, { x: seat.x, z: seat.z, yaw: seat.yaw }); return true },
    toggleSeat: () => out(),
  }
  const play = waterPlay({ s, player, offBy, sound: kind => heard.push(kind), send: text => sent.push(text), clean: what => clean.push(what),
    felt: (what, by) => felt.push([what, by]), clock: () => now, ...links })
  const look = (at, from) => {
    const a = spot(from)
    Object.assign(s, { x: a.x, z: a.z, yaw: Math.atan2(a.x - at.x, a.z - at.z), pitch: Math.atan2(floor + 1.6 - at.y, Math.hypot(a.x - at.x, a.z - at.z)) })
  }
  const run = time => { for (let t = 0; t < time - 1e-6; t += 0.05) { now += 50; play.step(0.05) } }
  const out = () => { s.seat = null; Object.assign(s, { x: tub.exit.x, z: tub.exit.z }) }
  return { s, play, look, run, out, heard, sent, clean, felt, skip: ms => { now += ms } }
}
const byBasin = [0.98, -2.72], bySink = [0.95, -3.76], byBath = [1.2, -2.72], byToilet = [1.42, -1.1]

test('a tap opens and shuts, and hands wash themselves under it', () => {
  for (const [tap, aim, from] of [['basin', bowl, byBasin], ['sink', sink, bySink]]) {
    const me = visitor()
    me.look(aim, from)
    assert.deepEqual(me.play.target().tap, tap)
    assert.equal(me.play.use(), 'on')
    me.run(1.5)
    assert.equal(me.s.rub.tap, tap)
    assert.ok(me.s.lather > 0.9)
    // The hands are in the stream, above whatever it falls on.
    const { x, y, z } = me.s.rub.at, tip = at(taps[tap].tip)
    assert.ok(Math.hypot(x - tip.x, z - tip.z) < 0.05 && y < tip.y - 0.05 && y - floor > taps[tap].base)
    assert.deepEqual(me.clean, [])
    me.run(washing + 2)
    assert.deepEqual(me.clean, ['hands'])
    assert.equal(me.s.lather, 0, 'rinsed')
    assert.equal(me.play.use(), 'off')
    me.run(0.1)
    assert.equal(me.s.rub, null)
    assert.deepEqual(me.heard, ['valve', 'shut'])
  }
  const busy = visitor({ free: () => false })
  busy.look(bowl, byBasin)
  busy.play.use()
  busy.run(5)
  assert.equal(busy.s.rub, null, 'not with something in the hands')
})

test('nobody reaches the water from another room, or from the flat below', () => {
  for (const [aim, from] of [[bowl, [2.4, -2.6]], [sink, [1.4, -2.7]], [wc.button, [2.4, -1.1]], [mixer, [0.8, -4]]]) {
    const me = visitor()
    me.look(aim, from)
    assert.equal(me.play.target(), undefined)
  }
  const below = visitor()
  below.look(bowl, byBasin)
  below.s.stairStep = flatStep - 16
  assert.equal(below.play.target(), undefined)
})

test('the shower starts for whoever steps in, steams the mirror and stops behind them', () => {
  const me = visitor()
  me.look(along[1], byBath)
  assert.equal(me.play.target().act, 'bathe')
  assert.equal(me.play.use(), 'bathe')
  assert.ok(inTub(me.s.seat) && me.s.water.shower === 0)
  // The shower is in front of the eyes, and does not turn itself off by a careless E.
  assert.equal(me.play.target(), undefined)
  me.run(showering + 0.1)
  assert.deepEqual(me.clean, ['shower'])
  assert.equal(me.s.water.cloth, 1)
  me.run(18)
  assert.equal(me.s.water.mist, 1)
  me.out()
  me.run(2)
  assert.deepEqual([me.s.water.shower, me.s.water.cloth], [null, 0])
  assert.ok(me.s.water.mist > 0.9, 'the mirror clears slowly')
  me.run(80)
  assert.equal(me.s.water.mist, 0)
  assert.deepEqual(me.heard, ['valve', 'shut'])
  // The way out of the bath is a free place on the floor beside it.
  assert.ok(Math.hypot(tub.exit.x - tub.x, tub.exit.z - tub.z) < 0.9 && !inTub(tub.exit))
  // From inside, the tap can be turned as well.
  const ahead = Math.atan2(tub.x - head.x, tub.z - head.z)
  assert.ok(Math.abs(ahead - tub.yaw) < 0.2)
})

test('the toilet flushes, and is ready again once the cistern is full', () => {
  const me = visitor()
  me.look(wc.middle, byToilet)
  assert.equal(me.play.target(), undefined, 'there one sits down')
  me.look(wc.button, byToilet)
  assert.equal(me.play.use(), 'flush')
  assert.deepEqual([me.heard, me.clean], [['flush'], ['flush']])
  me.run(1)
  assert.equal(me.s.water.lid, 1)
  assert.equal(me.play.target(), undefined)
  me.run(refill)
  assert.ok(full(me.s.water) && me.s.water.lid === 0)
  // Whoever has sat there is reminded without looking for the button.
  me.s.seat = { x: wc.x, z: wc.z, y: floor + 0.5, yaw: 1 }
  Object.assign(me.s, { x: wc.x, z: wc.z })
  me.run(1)
  assert.equal(me.s.water.lid, 1)
  me.s.seat = null
  me.look(at([2.4, 1.4, -1.1]), [1.3, -1.1])
  me.run(0.1)
  assert.equal(me.play.target().act, 'flush')
  assert.equal(me.play.use(), 'flush')
  me.run(refill + 0.1)
  assert.equal(me.play.target(), undefined)
})

test('a forgotten tap turns itself off', () => {
  const water = fresh()
  for (const tap of tapNames) {
    assert.ok(apply(water, 'on', tap) && !apply(water, 'on', tap))
    assert.deepEqual(flow(water, taps[tap].runs - 1), [])
    assert.deepEqual(flow(water, 1.1), [tap])
    assert.ok(!apply(water, 'off', tap))
  }
  assert.ok(!apply(water, 'on', 'hose') && !apply(water, 'dance') && !apply(water, 'flush', 'basin'))
})

test('friends share the water, the host decides, and the bather feels it', () => {
  let pals = []
  const host = visitor(), asked = [], guest = visitor({ guest: () => true, slot: () => 1, ask: text => asked.push(text), friends: () => pals })
  const pose = { ...spot(byBasin) }
  guest.look(bowl, byBasin)
  assert.equal(guest.play.use(), 'on')
  assert.deepEqual(asked, ['basin on'])
  assert.equal(guest.s.water.basin, null, 'only once the host agrees')
  assert.equal(guest.play.target(), undefined, 'one press is enough')
  assert.ok(!host.play.requested('basin on', { ...pose, x: pose.x + 9 }, 1))
  assert.ok(!host.play.requested('basin on', { ...pose, y: pose.y - 3 }, 1), 'not from the flat below')
  assert.ok(!host.play.requested('basin boil', pose, 1))
  assert.ok(host.play.requested('basin on', pose, 1))
  assert.ok(guest.play.match(host.sent.at(-1)))
  assert.deepEqual([guest.heard, guest.s.water.basin], [['valve'], 0])
  // A guest in the shower, and the host at the basin and at the toilet.
  guest.look(along[1], byBath)
  guest.run(1.3)
  assert.equal(guest.play.use(), 'bathe')
  assert.ok(host.play.requested(asked.at(-1), { ...tub, y: tub.y }, 1))
  guest.play.match(host.sent.at(-1))
  assert.deepEqual(guest.felt, [])
  host.look(sink, bySink)
  host.play.use()
  guest.play.match(host.sent.at(-1))
  host.look(wc.button, byToilet)
  host.play.use()
  guest.play.match(host.sent.at(-1))
  assert.deepEqual(guest.felt, [['cold', 0], ['hot', 0]])
  assert.deepEqual(guest.clean, [], 'the host has flushed, not the guest')
  // Somebody who comes later gets the same water, without the noise.
  const late = visitor({ slot: () => 2, guest: () => true })
  assert.ok(late.play.match(host.play.row()))
  assert.deepEqual([late.heard, late.s.water.shower !== null, full(late.s.water)], [[], true, false])
  // While a friend is in the bath, the shower stays on, and nobody else climbs in.
  pals = [{ x: tub.x, y: tub.y, z: tub.z, slot: 0 }]
  guest.out()
  guest.run(1)
  assert.equal(asked.length, 2)
  assert.equal(guest.s.water.cloth, 1)
  guest.look(along[1], byBath)
  assert.notEqual(guest.play.target()?.act, 'bathe')
  // The host's page slept: what should have stopped has stopped.
  host.skip(300000)
  assert.ok(host.play.requested('basin on', pose, 1))
  assert.deepEqual([host.s.water.sink, host.s.water.shower], [null, null])
})

test('the last bather can step right back out, even before the water starts', () => {
  const solo = visitor()
  solo.look(along[1], byBath)
  solo.play.use()
  solo.out()
  solo.run(.1)
  assert.equal(solo.s.water.shower, null)

  for (const delay of [0, 1.5]) for (const next of ['empty', 'occupied', 'started by a friend']) {
    const asked = [], pals = []
    const guest = visitor({ guest: () => true, slot: () => 1, ask: text => asked.push(text), friends: () => pals })
    guest.look(along[1], byBath)
    guest.play.use()
    guest.run(.1)
    guest.out()
    guest.run(delay)
    assert.deepEqual(asked, ['shower on'])
    if (next === 'occupied') pals.push({ ...tub, slot: 2 })
    const by = next === 'started by a friend' ? 2 : 1
    guest.play.match('- - 0 - ' + by + ' shower on')
    guest.run(2)
    assert.deepEqual(asked, next === 'empty' ? ['shower on', 'shower off'] : ['shower on'])
  }
})

test('simultaneous bathers leave the shower running for just one of them', () => {
  // They see each other a frame after stepping in. The displayed feet are still by the bath.
  for (const slot of [1, 3]) {
    const pals = [], me = visitor({ friends: () => pals, slot: () => slot })
    me.look(along[1], byBath)
    assert.equal(me.play.use(), 'bathe')
    me.run(.1)
    pals.push({ slot: 2, ...tub.exit, told: { x: tub.x, y: floor, z: tub.z } })
    me.run(showering + .1)
    assert.equal(!!me.s.seat, slot === 1)
    assert.deepEqual(me.clean, slot === 1 ? ['shower'] : [])
    assert.deepEqual(me.heard, ['valve'])
    assert.equal(me.s.water.tub, true)
    if (slot === 3) {
      me.look(along[1], byBath)
      assert.notEqual(me.play.target()?.act, 'bathe')
      // The departing friend is still drawn inside, but has stepped out.
      pals[0] = { slot: 2, ...tub, told: tub.exit }
      assert.equal(me.play.use(), 'bathe')
      me.run(.1)
      assert.ok(me.s.seat?.tub)
    }
  }
})

test('a friend is known in the bath and on the toilet by the place alone', () => {
  assert.ok(inTub({ x: tub.x, y: tub.y, z: tub.z }) && !inTub({ x: tub.x, y: tub.y - 2.9, z: tub.z }) && !inTub(tub.exit))
  const seated = { x: wc.x, y: wc.y + 0.45, z: wc.z, seatYaw: 1 }
  assert.ok(onToilet(seated) && !onToilet({ ...seated, seatYaw: undefined }) && !onToilet({ ...seated, y: seated.y + 2.9 }))
})

test('the water survives the wire, and nonsense does not', () => {
  const water = { basin: 12.34, sink: null, shower: 0, flush: 3.21 }
  assert.deepEqual(readWater(writeWater(water)), { water: { basin: 12.3, sink: null, shower: 0, flush: 3.2 } })
  assert.deepEqual(readWater(writeWater(fresh())).water, fresh())
  for (const deed of [{ act: 'flush' }, { act: 'on', tap: 'sink' }, { act: 'off', tap: 'shower' }]) {
    assert.deepEqual(readDeed(writeDeed(deed)), deed)
    assert.deepEqual(readWater(`${writeWater(water)} 2 ${writeDeed(deed)}`).done, { ...deed, by: 2 })
  }
  for (const bad of [undefined, 5, '', '- - -', '- - - - -', '9999 - - -', '-1 - - -', '- - - - 7 flush', '- - - - 1 hose on', '- - - - 1'])
    assert.equal(readWater(bad), undefined, String(bad))
})

test('every sound of the water exists, is soft on top and goes round without a click', () => {
  assert.ok(['valve', 'shut', 'lid', 'flush'].every(kind => forageSounds.includes(kind)))
  for (const kind of runs) {
    const run = runningWave(kind)
    // Leave opportunities to pause during filtering, between groups of bubbles
    // and between impacts on the steel sink. test:timing measures CPU time.
    let next = run.next(), pauses = 0
    while (!next.done) {
      pauses++
      next = run.next()
    }
    const wave = next.value
    assert.ok(pauses >= (kind === 'sink' ? 70 : 40) * wave.length / runRate, `${kind} only paused ${pauses} times`)
    let sum = 0, peak = 0, top = 0, step = 0
    for (let i = 0; i < wave.length; i++) {
      const jump = Math.abs(wave[i] - wave[i ? i - 1 : wave.length - 1])
      sum += wave[i] ** 2
      peak = Math.max(peak, Math.abs(wave[i]))
      if (i) step = Math.max(step, jump)
      top += jump ** 2
    }
    assert.ok(wave.length / runRate > 4 && peak < 0.9, kind + peak)
    assert.ok(Math.abs(Math.sqrt(sum / wave.length) - 0.1) < 0.005, kind)
    // White noise would give 2 here. This is water, not static.
    assert.ok(top / sum < 0.35, kind + top / sum)
    assert.ok(Math.abs(wave[0] - wave.at(-1)) <= step, kind)
  }
})

test('running water is heard best beside it, dully from the other rooms, and not outside', () => {
  const water = { ...fresh(), basin: 1, sink: 1, shower: 1, flush: 5 }
  for (const [kind, near, hall, far] of [['shower', byBath, [2.4, -2.6], [1.4, 5]], ['basin', byBasin, [2.4, -2.6], [1.4, 5]], ['sink', bySink, [2.4, -3], [1.4, 5]], ['refill', byToilet, [2.4, -1.1], [1.4, 5]]]) {
    const heard = p => runHeard(kind, { ...spot(p), stairStep: flatStep, water }), [a, b, c] = [near, hall, far].map(heard)
    assert.ok(a.level > b.level && b.level > c.level && a.level < 0.25, kind)
    assert.ok(a.tone > b.tone && b.tone >= c.tone, kind)
    assert.equal(runHeard(kind, { ...spot(near), stairStep: flatStep - 16, water }).level, 0)
    assert.equal(runHeard(kind, { ...spot(near), stairStep: flatStep, water: fresh() }).level, 0)
  }
})
