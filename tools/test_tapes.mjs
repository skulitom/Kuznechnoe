import assert from 'node:assert/strict'
import test from 'node:test'
import { deckHeard, musicRate, musicWave, tunes } from '../src/tapeMusic.js'
import { apply, casesSpot, cassettes, deckSpot, fresh, playing, readDeck, side, swapping, wind, writeDeck } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'
import { flatStep } from '../src/flatPlan.js'
import { spot } from '../src/teaPlan.js'
import { forageSounds } from '../src/forageSound.js'

const floor = spot([0, 0]).y
function listener(links = {}) {
  const heard = [], sent = [], s = { mode: 'walk', yaw: 0, pitch: 0, stairStep: flatStep }
  const offBy = p => {
    const dx = p.x - s.x, dy = p.y - floor - 1.6, dz = p.z - s.z, far = Math.hypot(dx, dy, dz)
    return Math.acos(Math.min(1, (Math.cos(s.pitch) * (-Math.sin(s.yaw) * dx - Math.cos(s.yaw) * dz) - Math.sin(s.pitch) * dy) / far))
  }
  let now = 0
  const play = tapePlay({ s, offBy, sound: kind => heard.push(kind), send: text => sent.push(text), clock: () => now, ...links })
  const look = (at, from = [4.75, 1.9]) => {
    const a = spot(from)
    Object.assign(s, { x: a.x, z: a.z, yaw: Math.atan2(a.x - at.x, a.z - at.z), pitch: Math.atan2(floor + 1.6 - at.y, Math.hypot(a.x - at.x, a.z - at.z)) })
  }
  const run = time => { for (let t = 0; t < time - 1e-6; t += 0.05) { now += 50; play.step(0.05) } }
  return { s, play, look, run, heard, sent, skip: ms => { now += ms } }
}

test('a tape is started, stopped and changed, and goes on where it stood', () => {
  const me = listener()
  me.look(deckSpot)
  assert.equal(me.play.target().act, 'play')
  assert.equal(me.play.use(), 'play')
  me.run(3)
  assert.equal(me.play.use(), 'stop')
  me.run(5)
  assert.ok(Math.abs(me.s.deck.at - 3) < 0.1)
  assert.equal(me.play.use(), 'play')
  me.look(casesSpot)
  assert.deepEqual([me.play.target().act, me.play.target().next], ['swap', 1])
  assert.equal(me.play.use(), 'swap')
  assert.ok(!playing(me.s.deck), 'silent while the door is open')
  me.run(swapping + 0.1)
  assert.ok(playing(me.s.deck) && me.s.deck.tape === 1)
  assert.deepEqual(me.heard, ['key', 'key', 'key', 'cassette'])
  assert.ok(me.heard.every(kind => forageSounds.includes(kind)))
  for (let i = 0; i < 2; i++) { me.play.use(); me.run(2) }
  assert.equal(me.s.deck.tape, 0, 'after the last one comes the first')
})

test('nobody reaches it from the next room or through a wall, and the key springs up at the end', () => {
  const me = listener()
  me.look(deckSpot, [4.9, 0.4])
  assert.equal(me.play.target(), undefined)
  me.look(deckSpot, [4.6, 3])
  assert.equal(me.play.target(), undefined)
  const deck = { ...fresh(), on: true, at: side - 0.04 }
  assert.ok(wind(deck, 0.05))
  assert.deepEqual([deck.on, deck.at], [false, 0])
  assert.ok(!apply(deck, 'stop') && apply(deck, 'play') && !apply(deck, 'play'))
})

test('friends hear the same place on the same tape, and the host decides', () => {
  const host = listener(), asked = [], guest = listener({ guest: () => true, ask: text => asked.push(text) })
  guest.look(deckSpot)
  assert.equal(guest.play.use(), 'play')
  assert.deepEqual(asked, ['play'])
  assert.ok(!guest.s.deck.on, 'only once the host agrees')
  assert.equal(guest.play.target(), undefined, 'one press is enough')
  const pose = { ...spot([4.75, 1.9]) }
  assert.ok(!host.play.requested('play', { ...pose, x: pose.x + 9 }))
  assert.ok(!host.play.requested('play', { ...pose, y: pose.y - 3 }), 'not from the flat below')
  assert.ok(!host.play.requested('eject', pose))
  assert.ok(host.play.requested('play', pose))
  assert.ok(guest.play.match(host.sent.at(-1)))
  assert.deepEqual(guest.heard, ['key'])
  host.run(12); guest.run(12)
  assert.ok(playing(guest.s.deck) && Math.abs(guest.s.deck.at - host.s.deck.at) < 0.2)
  // The host's page slept for a while.
  host.look(deckSpot, [4.6, 3])
  host.skip(20000)
  assert.ok(host.play.requested('stop', pose))
  assert.ok(Math.abs(host.s.deck.at - 32) < 0.3)
})

test('the state survives the wire, and nonsense does not', () => {
  const deck = { tape: 2, on: true, at: 61.24 }
  assert.deepEqual(readDeck(writeDeck(deck)), { deck: { tape: 2, on: true, at: 61.2 } })
  assert.equal(readDeck(writeDeck(deck, 'swap')).act, 'swap')
  for (const bad of [undefined, 7, '', '3 1 0', '0 2 0', '0 1 -4', '0 1 9999', '0 1 10 dance', '0 1']) assert.equal(readDeck(bad), undefined, String(bad))
})

test('the music is quiet, clean, in time and goes round without a click', () => {
  assert.equal(tunes.length, cassettes.length)
  for (const [i, name] of tunes.entries()) {
    const run = musicWave(i)
    let next, slowest = 0
    do {
      const start = performance.now()
      next = run.next()
      slowest = Math.max(slowest, performance.now() - start)
    } while (!next.done)
    const wave = next.value, seconds = wave.length / musicRate
    let sum = 0, peak = 0, mean = 0
    for (const v of wave) { sum += v * v; mean += v; peak = Math.max(peak, Math.abs(v)) }
    assert.ok(seconds > 45 && seconds < 60, name)
    assert.ok(peak < 0.7 && peak > 0.3, name + peak)
    assert.ok(Math.abs(mean / wave.length) < 1e-3, name)
    assert.ok(Math.abs(Math.sqrt(sum / wave.length) - 0.115) < 0.01, name)
    // The step over the seam is like any other.
    let step = 0
    for (let k = 1; k < 4000; k++) step = Math.max(step, Math.abs(wave[k] - wave[k - 1]))
    assert.ok(Math.abs(wave[0] - wave.at(-1)) <= step * 1.5 + 0.01, name)
    assert.ok(slowest < 60, `${name} holds up a frame for ${slowest} ms`)
  }
})

test('it is heard best beside it, dully from the other rooms, and not outside the flat', () => {
  const at = (x, d) => deckHeard({ ...spot([x, d]), stairStep: flatStep }), near = at(4.75, 1.9), hall = at(4.8, 0.3), lounge = at(1.4, 5), kitchen = at(1.5, -4.4)
  assert.ok(near.level > hall.level && hall.level > lounge.level && lounge.level > 0 && kitchen.level < 0.02)
  assert.ok(near.tone > hall.tone && hall.tone > kitchen.tone && near.level < 0.3)
  assert.equal(deckHeard({ ...spot([4.75, 1.9]), stairStep: flatStep - 16 }).level, 0)
  assert.equal(deckHeard({ ...spot([20, 1.9]), stairStep: flatStep }).level, 0)
})
