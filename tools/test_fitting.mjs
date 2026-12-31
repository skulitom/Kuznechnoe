import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { sockets } from '../src/dialPlan.js'
import { flatStep } from '../src/flatPlan.js'
import { fitIds, fitting, handling, heard, reception, senders, toolOf, tools } from '../src/fitPlan.js'
import { parts } from '../src/partPlan.js'
import { apply, deckId, fresh, home, listening, playing, readDeck, readDeed, writeDeck, writeDeed } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'
import { play } from '../src/gameMode.js'
import { clockHands } from '../src/powerHouse.js'
import { advanceHouse, groups, houseAction, onLine, phoneAt, powerHouse, useHouse } from '../src/powerHousePlan.js'
import { deckHeard } from '../src/tapeMusic.js'
import { airRate, airWave } from '../src/airSound.js'

play('tuesday')
const near = (a, b, by = 0.01) => Math.abs(a - b) <= by

test('only parts that suit a thing fit, and every one that does makes a tool with a name of its own', () => {
  for (const [host, fits] of Object.entries(tools)) for (const [id, tool] of Object.entries(fits)) {
    assert.ok(parts[id], id)
    assert.ok(fitIds.includes(id), id + ' has a number')
    assert.ok(tool.name.length === 2 && tool.ask.length === 2)
    assert.equal(toolOf(host, fitting(host, id)), tool)
  }
  assert.equal(fitting(deckId, 'lampa'), undefined)
  assert.equal(fitting(deckId, undefined), undefined)
  assert.equal(fitting('kirpich', 'ferrit'), undefined)
  assert.equal(fitting(deckId, 'constructor'), undefined)
  assert.equal(toolOf(deckId, null), undefined)
})

test('a part goes in only in the hands of whoever carries it, and the tape stops for an aerial', () => {
  const deck = fresh(), [aerial, , speaker] = fitIds.map((_, i) => i)
  assert.equal(apply(deck, 'fit', 0, aerial), false, 'it stands on the desk')
  apply(deck, 'take', 0)
  apply(deck, 'play', 0)
  assert.equal(apply(deck, 'fit', 1, aerial), false, 'somebody else has it')
  assert.equal(apply(deck, 'fit', 0, 7), false)
  assert.ok(apply(deck, 'fit', 0, speaker) && playing(deck) && !listening(deck))
  assert.ok(apply(deck, 'fit', 0, aerial) && !playing(deck) && listening(deck))
  assert.equal(apply(deck, 'fit', 0, aerial), false, 'it is in already')
  apply(deck, 'play', 0)
  assert.ok(!listening(deck), 'a tape is louder')
  assert.ok(apply(deck, 'unfit', 0) && deck.fit === null && !apply(deck, 'unfit', 0))
})

test('friends hear of the part, and an older page still understands a player without one', () => {
  for (const place of [{}, { by: 2, low: 18, x: 40, z: 60, home: false }, { home: false, x: 5, y: 20, z: 7, a: 1 }]) for (const fit of [null, 0, 1, 2]) {
    const text = writeDeck({ ...fresh(), ...place, fit }, 'fit'), { deck, act } = readDeck(text)
    assert.ok(deck.fit === fit && act === 'fit' && deck.by === (place.by ?? null), text)
  }
  assert.ok(!writeDeck(fresh()).includes('f'))
  assert.equal(readDeck('0 0 0').deck.fit, null)
  for (const bad of ['0 0 0 f3', '0 0 0 f', '0 0 0 f12', '0 0 0 f-1', '0 0 0 fit f1']) assert.equal(readDeck(bad), undefined, bad)
  assert.deepEqual(readDeed(writeDeed('fit', 1)), { act: 'fit', what: 1 })
  assert.deepEqual(readDeed('unfit'), { act: 'unfit' })
  for (const bad of ['fit', 'fit 3', 'fit 11', 'fit -1', 'unfit 1']) assert.equal(readDeed(bad), undefined, bad)
})

test('an aerial hears more the nearer it is, and the long one best straight ahead', () => {
  for (const far of [9, 140, 1400]) {
    let last = Infinity
    for (let away = 0; away <= far + 5; away += far / 60) {
      const level = heard(away, far)
      assert.ok(level <= last + 1e-9 && level >= 0 && level <= 1, `${away} of ${far}`)
      last = level
    }
    assert.ok(heard(0, far) > 0.95 && heard(far, far) === 0)
  }
  const [ferrit, coil] = [toolOf(deckId, 0), toolOf(deckId, 1)], places = { call: [{ x: 0, z: -500 }], bin: [{ x: 3, z: 0 }, { x: 90, z: 0 }] }, at = { x: 0, z: 0 }
  const ahead = reception(at, 0, ferrit, places), behind = reception(at, Math.PI, ferrit, places), aside = reception(at, Math.PI / 2, ferrit, places)
  assert.ok(ahead.call > 0.2 && ahead.call > 8 * behind.call && near(aside.call, behind.call))
  // Yaw goes round to the left: a sender in the west is ahead at a quarter turn.
  assert.ok(reception(at, Math.PI / 2, ferrit, { call: [{ x: -500, z: 0 }] }).call > 0.2)
  assert.ok(near(ahead.bin, behind.bin) && ahead.bin > 0.3, 'close by it does not matter')
  assert.equal(ahead.stone, 0)
  // The coil has to be nearer, but hears all round.
  assert.equal(reception(at, 0, coil, places).call, 0)
  const close = { call: [{ x: 0, z: -90 }] }
  assert.ok(near(reception(at, 0, coil, close).call, reception(at, 2, coil, close).call, 1e-9) && reception(at, 0, coil, close).call > 0.15)
})

test('a second loudspeaker carries the tape farther', () => {
  const plain = { ...fresh(), home: false, x: 0, y: 20, z: 0, on: true }, big = { ...plain, fit: 2 }, at = x => ({ x, z: 0, stairStep: null })
  for (const x of [2, 20, 60]) assert.ok(deckHeard(at(x), big).level > 1.5 * deckHeard(at(x), plain).level, String(x))
  assert.ok(deckHeard(at(90), big).level > 0 && !deckHeard(at(90), plain).level)
})

test('what the aerial hears is quiet, dark and goes round without a click', () => {
  for (const kind of senders) {
    const work = airWave(kind)
    let step
    do step = work.next(); while (!step.done)
    const wave = step.value, loud = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length)
    assert.ok(wave.length >= 5 * airRate && loud > 0.01 && loud < 0.13 && wave.every(v => Math.abs(v) < 0.9), `${kind} ${loud}`)
    assert.ok(Math.abs(wave[0] - wave.at(-1)) < 0.06, kind)
  }
})

test('the hands take the old part out first', () => {
  const [first, swap, empty] = [handling(null, 0), handling(1, 0), handling(0, null)]
  assert.ok(first.out === 0 && first.into > 0.5 && swap.into > swap.out && swap.out > 0 && empty.into === empty.out)
  for (const { into, end } of [first, swap, empty]) assert.ok(end > into && end < 2.2)
})

// ----- The telephone -----
function call(more = {}, time = 30, dial, watch = () => {}) {
  const lit = []
  const s = { mode: 'walk', x: phoneAt.x, z: phoneAt.z - 0.8, season: 1, timeOfDay: 'evening', weather: 'rain', dutyPhoneOpen: true, deck: { x: phoneAt.x + 1, y: phoneAt.y, z: phoneAt.z, air: { call: 0 } }, ...more }, heard = []
  for (let t = 0; t < time; t += 0.05) {
    const changed = advanceHouse(s, 0.05, false, [], kind => heard.push([kind, t]), dial)
    watch(s, changed)
    lit.push(s.dutyLine?.lit > 0)
  }
  return { s, heard, lit }
}
// Tones that follow each other closely belong together.
function counts(heard) {
  const sets = []
  let last = -Infinity
  for (const [kind, t] of heard) if (kind === 'pip') {
    if (t - last > 0.6) sets.push(0)
    sets[sets.length - 1]++
    last = t
  }
  return sets
}
test('beside a listening aerial the line answers with the season, the hour and the weather', () => {
  const { s, heard, lit } = call()
  assert.equal(heard[0][0], 'pickup')
  assert.equal(lit.filter((on, i) => on && !lit[i - 1]).length, heard.filter(([kind]) => kind === 'pip').length, 'the eye blinks once with every tone')
  assert.deepEqual(groups(s), [2, 3, 3])
  assert.deepEqual(counts(heard).slice(0, 6), [2, 3, 3, 2, 3, 3])
  // Somebody changes the weather in the middle of it.
  s.weather = 'clear'
  s.season = 3
  assert.deepEqual(groups(s), [4, 3, 1])
})
test('the wall clock follows one change on the line without changing the walk', () => {
  for (const [timeOfDay, number, other, second, h, m] of [['evening', 3, 'morning', 1, 7, 20], ['morning', 1, 'night', 4, 1, 25]]) {
    const group = new Group(), tick = clockHands(group), readings = []
    const { heard } = call({ timeOfDay }, 40, sockets.length, (s, changed) => {
      const hour = s.dutyLine?.hour
      if (!s.dutyLine || readings.length && readings.at(-1).hour === hour) return
      assert.ok(changed)
      tick(s)
      readings.push({ hour, hands: group.children[0].children.map(hand => hand.rotation.z) })
      assert.equal(s.timeOfDay, timeOfDay)
    })
    assert.deepEqual(readings.map(r => r.hour), [undefined, other, undefined])
    assert.deepEqual(readings[1].hands, [-(h + m / 60) * Math.PI / 6, -m * Math.PI / 30])
    assert.deepEqual(readings[0].hands, readings[2].hands)
    assert.deepEqual(counts(heard).slice(0, 12), [2, number, 3, 2, second, 3, 2, number, 3, 2, number, 3])
  }
})
test('a short row or an Explore walk leaves the call alone', () => {
  for (const [mode, dial] of [['tuesday', sockets.length - 1], ['explore', sockets.length]]) {
    play(mode)
    const { heard } = call({}, 30, dial, s => assert.equal(s.dutyLine?.hour, undefined))
    assert.deepEqual(counts(heard).slice(0, 9), [2, 3, 3, 2, 3, 3, 2, 3, 3])
  }
  play('tuesday')
})
test('hanging up, losing power or losing reception immediately clears the clock', () => {
  for (const change of ['hang', 'cut', 'away', 'leave', 'remove']) {
    const { s } = call({ z: phoneAt.z - 0.8, yaw: Math.PI, pitch: 0 }, 13, sockets.length)
    const target = houseAction(s, phoneAt.y)
    assert.equal(target.act, 'hang')
    assert.ok(s.dutyLine.hour && !s.dutyDialled)
    if (change === 'hang') useHouse(s, target)
    if (change === 'cut') s.mains = 0
    if (change === 'away') s.deck.x += 10
    if (change === 'leave') s.x += 10
    assert.ok(advanceHouse(s, 0.05, true, [], undefined, sockets.length - (change === 'remove' ? 1 : 0)))
    assert.equal(s.dutyLine?.hour, undefined)
    assert.equal(s.lastCall, undefined)
    assert.equal(s.timeOfDay, 'evening')
  }
})
test('the first two sets share a reading, then return to the live settings', () => {
  const { s, heard } = call({}, 30, sockets.length, s => {
    if (s.dutyLine) Object.assign(s, { season: 3, weather: 'clear', timeOfDay: 'night' })
  })
  assert.deepEqual(counts(heard).slice(0, 9), [2, 3, 3, 2, 1, 3, 4, 4, 1])
  assert.deepEqual(s.lastCall, [2, 3, 3])
})
test('the partition keeps both a listener and an aerial in the entrance hall off the duty line', () => {
  const [x, z] = powerHouse.point(6.1, 1.1)
  const { s } = call({ x, z }, 0)
  for (let n = 0; n < 500; n++) advanceHouse(s, .05, false, [phoneAt], undefined, sockets.length)
  assert.ok(s.dutyPhoneOpen && s.dutyLine)
  assert.ok(!s.dutyLine.listened && !s.lastCall)
  Object.assign(s.deck, { x, z })
  assert.ok(!onLine(s))
})

test('a friend can keep the line open without bringing the tones home to a distant walker', () => {
  const { s } = call({ x: phoneAt.x + 30 }, 0)
  let changed = false
  for (let n = 0; n < 500; n++) {
    advanceHouse(s, 0.05, false, [phoneAt], undefined, sockets.length)
    if (s.dutyLine?.hour) changed = true
  }
  assert.ok(changed && s.dutyPhoneOpen && !s.dutyLine.hour)
  assert.equal(s.lastCall, undefined)
})
test('the wall lamps count the transmitted pips, clear on hang-up and stay out of Explore', () => {
  const group = new Group(), tick = clockHands(group), lights = group.children[1], sets = []
  const { s } = call({}, 23, sockets.length, (s, changed) => {
    if (!changed) return
    tick(s)
    const row = s.dutyLine?.lamps
    if (!row) return
    assert.equal(lights.count, row[0] + row[1] + row[2])
    assert.ok(lights.visible)
    if (s.dutyLine.group === 2 && !s.dutyLine.left && s.dutyLine.lit > 0) sets.push(row.slice())
  })
  assert.deepEqual(sets, [[2, 3, 3], [2, 1, 3]])
  useHouse(s, { act: 'hang' })
  advanceHouse(s, .05, false)
  tick(s)
  assert.ok(!lights.visible)
  play('explore')
  const quiet = new Group()
  clockHands(quiet)(s)
  assert.equal(quiet.children.length, 1)
  play('tuesday')
})

test('a friend in the room can keep the line open, but a passerby or late arrival misses the echo', () => {
  const street = phoneAt.z + 1.8
  const { s } = call({ z: street }, 0)
  for (let i = 0; i < 500; i++) {
    if (s.dutyLine?.hour) s.z = phoneAt.z - .8
    advanceHouse(s, .05, false, [phoneAt], undefined, sockets.length)
  }
  assert.ok(s.dutyLine?.listened)
  assert.ok(!s.dutyLine.firstLocal)
  assert.equal(s.lastCall, undefined)
  s.deck.z = street
  assert.ok(!onLine(s))
  advanceHouse(s, .05, false, [phoneAt], undefined, sockets.length)
  assert.equal(s.dutyLine, undefined)
  s.z = street
  advanceHouse(s, .05, false)
  assert.ok(!s.dutyPhoneOpen)
})
function listen(seconds = 24) {
  const { s } = call({}, 0), heard = [], lit = []
  let now = 0
  const music = tapePlay({ s, clock: () => now, sound: (kind, at) => {
    assert.equal(at, s.deck)
    heard.push([kind, now / 1000])
  } })
  Object.assign(s.deck, phoneAt, { fit: 0, home: false })
  function run(time) {
    for (let n = 0; n < time * 20; n++) {
      now += 50
      music.step(0.05)
      advanceHouse(s, 0.05, false, [], undefined, sockets.length)
      lit.push(s.deck.air?.line)
    }
  }
  run(seconds)
  useHouse(s, { act: 'hang' })
  music.fresh()
  run(1)
  lit.length = 0
  const visit = () => Object.assign(s, { x: home.x, z: home.z + 0.7, stairStep: flatStep, timeOfDay: 'morning', weather: 'clear' })
  return { s, music, visit, run, heard, lit }
}
test('a nearby listening deck repeats the original tones once, without changing its saved row', () => {
  const { s, music, visit, run, heard, lit } = listen()
  const row = music.row()
  visit()
  run(10)
  music.dawn()
  s.stairStep = null
  run(10)
  assert.deepEqual(heard, [])
  visit()
  run(20)
  assert.deepEqual(counts(heard), [2, 3, 3])
  assert.equal(lit.filter((on, i) => on && !lit[i - 1]).length, 8)
  assert.equal(music.row(), row)
  music.fresh()
  music.dawn()
  run(10)
  assert.equal(heard.length, 8)
})
test('no replay after an interrupted call, and it stops if the listener leaves or starts a tape', () => {
  for (const change of ['short', 'leave', 'play', 'move']) {
    const { s, music, visit, run, heard } = listen(change === 'short' ? 13 : 24)
    music.dawn()
    visit()
    run(1.5)
    if (change === 'leave') s.x += 10
    if (change === 'play') apply(s.deck, 'play')
    if (change === 'move') apply(s.deck, 'take')
    run(1)
    music.fresh()
    visit()
    run(10)
    assert.equal(heard.length, change === 'short' ? 0 : 1, change)
  }
})
test('nobody answers without one, far from it, in a power cut, while the dial turns or with the handset down', () => {
  for (const more of [{ deck: { x: phoneAt.x, y: phoneAt.y, z: phoneAt.z, air: null } }, { deck: undefined }, { deck: { x: phoneAt.x + 9, y: phoneAt.y, z: phoneAt.z, air: {} } }, { mains: 0 }, { dutyPhoneOpen: false }])
    assert.deepEqual(call(more).heard, [], JSON.stringify(more))
  const { s } = call()
  assert.ok(onLine(s) && s.dutyLine)
  s.dutyPhoneOpen = false
  advanceHouse(s, 0.05, false, [])
  assert.equal(s.dutyLine, undefined)
  // Dialled, it rings at first, until the aerial comes near.
  s.dutyPhoneOpen = true
  s.deck.air = null
  s.dutyDialOpen = true
  for (let t = 0; t < 6; t += 0.05) advanceHouse(s, 0.05, false, [])
  assert.ok(s.dutyCall > 0)
  s.deck.air = { call: 0 }
  advanceHouse(s, 0.05, false, [])
  assert.ok(s.dutyLine && !s.dutyCall)
})
