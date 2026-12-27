import assert from 'node:assert/strict'
import test from 'node:test'
import { beamMode } from '../src/atmosphere.js'
import { firstAid } from '../src/firstAid.js'
import { play } from '../src/gameMode.js'
import { returnObstacle } from '../src/returnVisit.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(care) {
  const s = { x: 0, z: 0, mode: 'walk', season: 0, arms: 1 }
  const bag = { care, saveCare(value) { this.care = structuredClone(value) } }
  const aid = firstAid({ s, bag })
  return { s, aid, reload: () => visit(bag.care) }
}

test('rain needs uninterrupted exposure, then shelter and fire speed up drying', () => {
  const { s, aid, reload } = visit()
  s.weather = 'rain'
  aid.step(7)
  s.sheltered = true
  aid.step(1)
  s.sheltered = false
  aid.step(7)
  assert.equal(s.soaked, 0)
  aid.step(1)
  assert.equal(s.soaked, 45)
  assert.equal(reload().s.soaked, 45)
  aid.step(90)
  assert.equal(s.soaked, 45)
  s.sheltered = true
  aid.step(2)
  assert.equal(s.soaked, 37)
  s.sheltered = false
  s.weather = 'clear'
  aid.step(5)
  assert.equal(s.soaked, 32)
  s.thermal.fire = true
  aid.step(4)
  assert.equal(s.soaked, 0)
  s.thermal.fire = false
  s.weather = 'thunderstorm'
  aid.step(4)
  assert.equal(s.soaked, 45)
})

test('being wet cools heat faster and only accelerates cold while wet, even on a long frame', () => {
  const { s, aid } = visit()
  s.swimming = true
  s.thermal.strain = 80
  aid.step(2)
  assert.equal(s.soaked, 45)
  assert.equal(s.thermal.strain, 48)
  s.swimming = false
  s.thermal.strain = 0
  s.season = 3
  s.sheltered = true
  aid.step(10)
  s.sheltered = false
  assert.equal(s.soaked, 5)
  aid.step(10)
  assert.equal(s.soaked, 0)
  assert.ok(Math.abs(s.thermal.strain + 30) < 1e-8) // 5s at 3.6/s, then 5s at 2.4/s
})

test('a shock briefly stops the walker and interrupts the flashlight without changing its switch', () => {
  const { s, aid, reload } = visit()
  Object.assign(s, { gloves: true, flashlight: true, lightGrade: 2 })
  assert.equal(aid.applyEffect('shocked'), false)
  s.gloves = false
  assert.ok(aid.applyEffect('shocked'))
  assert.equal(aid.status().health, 100)
  assert.equal(s.hurtRest, true)
  assert.equal(beamMode(s), 0)
  assert.equal(beamMode(s, true), 3)
  aid.step(.75)
  assert.equal(s.hurtRest, false)
  assert.equal(reload().s.hurtRest, false)
  assert.equal(aid.applyEffect('shocked'), false)
  aid.step(.25)
  assert.equal(beamMode(s), 3)
  aid.step(3)
  assert.equal(beamMode(s), 0)
  aid.step(4)
  assert.equal(s.shocked, 0)
  assert.equal(beamMode(s), 3)
  assert.equal(s.flashlight, true)
})

test('a wet shock spends Tank first and cannot repeatedly stun or damage', () => {
  const { s, aid, reload } = visit()
  s.swimming = true
  aid.step(.1)
  s.swimming = false
  aid.applyEffect('tank')
  assert.ok(aid.applyEffect('shocked'))
  assert.equal(aid.status().bonusHealth, 17)
  assert.equal(aid.status().health, 100)
  assert.equal(aid.applyEffect('shocked'), false)
  assert.deepEqual(reload().aid.status(), aid.status())
  aid.step(45)
  assert.equal(aid.status().effects, undefined)
  aid.applyEffect('soaked')
  aid.applyEffect('shocked')
  assert.equal(aid.status().health, 92)
})

test('only a compromised map arrival splits the walker, and a bench settles both copies sooner', () => {
  for (const cause of ['infected', 'shocked']) {
    const { s, aid, reload } = visit()
    assert.equal(aid.mapArrival(), false)
    aid.applyEffect(cause)
    aid.step(1)
    assert.ok(aid.mapArrival())
    assert.equal(s.splintered, 30)
    assert.ok(returnObstacle(s, {}, 100, false))
    s.mode = 'map'
    aid.step(5)
    assert.equal(s.splintered, 30)
    s.mode = 'walk'
    aid.step(6)
    assert.equal(reload().s.splintered, 24)
    s.seat = {}
    aid.step(4)
    assert.equal(s.splintered, 0)
    assert.equal(aid.status().effects?.splintered, undefined)
  }
})

test('an ushanka halves new ringing without curing an earlier blast and dawn clears everything', () => {
  const { s, aid, reload } = visit()
  s.hat = 'ushanka'
  aid.applyEffect('ringingEars')
  assert.equal(s.ringingEars, 6)
  s.helmet = 1
  aid.applyEffect('ringingEars')
  assert.equal(s.ringingEars, 12)
  s.helmet = 0
  aid.step(1)
  aid.applyEffect('ringingEars')
  assert.equal(reload().s.ringingEars, 11)
  aid.applyEffect('shocked')
  aid.mapArrival()
  aid.applyEffect('soaked')
  aid.dawn()
  assert.deepEqual([s.ringingEars, s.shocked, s.splintered, s.soaked, s.hurtRest], [0, 0, 0, 0, false])
  assert.equal(reload().aid.status().effects, undefined)
})

test('Explore ignores hazards and incompatible timers are discarded on load', () => {
  const invalid = { injury: { health: 100, effects: { shocked: 10, ringingEars: -1, splintered: '20', soaked: 50 } } }
  assert.equal(visit(invalid).aid.status().effects, undefined)
  play('explore')
  const { s, aid } = visit()
  Object.assign(s, { weather: 'rain', swimming: true })
  aid.step(120)
  for (const effect of ['infected', 'shocked', 'ringingEars', 'soaked', 'splintered'])
    assert.equal(aid.applyEffect(effect), false)
  assert.equal(aid.mapArrival(), false)
  assert.equal(aid.status().effects, undefined)
})

test('dehydration needs a sustained sunny summer sprint and accepts drinks even at full HP', () => {
  const { s, aid, reload } = visit()
  const sunny = { season: 1, weather: 'clear', timeOfDay: 'daytime', sprinting: true }
  for (const safe of [{ season: 0 }, { weather: 'rain' }, { sheltered: true }, { sprinting: false }, { timeOfDay: 'night' }]) {
    Object.assign(s, sunny, { sheltered: false }, safe)
    aid.step(21)
    assert.equal(s.dehydrated, 0)
  }
  Object.assign(s, sunny)
  aid.step(19)
  s.sprinting = false
  aid.step(.1)
  s.sprinting = true
  aid.step(19)
  assert.equal(s.dehydrated, 0)
  aid.step(1)
  assert.equal(s.dehydrated, 45)
  aid.taste('home-noodles')
  aid.taste('ikorka') // uses a drinking animation
  assert.equal(s.dehydrated, 45)
  for (const drink of ['borjomi', 'juice-apple', 'home-tea', 'thermos', 'kefirchik']) {
    const thirsty = reload()
    thirsty.aid.taste(drink)
    assert.equal(thirsty.reload().s.dehydrated, 0, drink)
  }
  s.sprinting = false
  aid.step(45)
  assert.equal(s.dehydrated, 0)
})

test('a cool drink can wear off partway through a long hot run', () => {
  function run(frames) {
    const { s, aid } = visit()
    Object.assign(s, { season: 1, weather: 'clear', timeOfDay: 'daytime', sprinting: true })
    aid.taste('borjomi')
    for (let i = 0; i < frames; i++) aid.step(79 / frames)
    assert.equal(s.dehydrated, 0)
    aid.step(1)
    assert.equal(s.dehydrated, 45)
  }
  run(1)
  run(790)
})

test('only a close blast or an unprotected heavy landing dazes the walker', () => {
  const { s, aid } = visit()
  aid.blast(false)
  assert.equal(s.dazed, 0)
  assert.equal(s.ringingEars, 12)
  aid.blast(true)
  assert.equal(s.dazed, 5)
  aid.step(5)
  assert.equal(s.dazed, 0)
  s.helmet = 1
  aid.blast(true)
  assert.equal(s.dazed, 0)
  aid.impact(17, 'stone')
  assert.equal(s.dazed, 0)
  assert.equal(aid.status().effects.brokenBone, 60)
  const bare = visit()
  bare.aid.impact(17, 'stone')
  assert.equal(bare.s.dazed, 5)
  assert.equal(bare.reload().s.dazed, 5)
  assert.ok(!bare.s.hurtRest)
})

test('a snag lasts at most ten seconds and freeing it preserves other movement effects', () => {
  const { s, aid, reload } = visit()
  aid.applyEffect('brokenBone')
  aid.applyEffect('entangled')
  assert.equal(s.effectPace, .6)
  aid.step(3)
  const copy = reload()
  assert.equal(copy.s.entangled, 7)
  assert.ok(aid.clearEffect('entangled'))
  assert.equal(s.effectPace, .7)
  assert.equal(reload().s.entangled, 0)
  copy.aid.step(7)
  assert.equal(copy.s.entangled, 0)
  assert.equal(copy.s.effectPace, .7)
})

test('infection progresses after a minute of untreated walking, including across a long step', () => {
  const { s, aid, reload } = visit()
  Object.assign(s, { season: 1, timeOfDay: 'daytime', weather: 'clear' })
  aid.salvage('ferrit')
  aid.step(59)
  assert.equal(s.feverish, 0)
  assert.equal(s.thermal.strain, 0)
  aid.step(2)
  assert.equal(s.feverish, 29)
  assert.equal(s.thermal.strain, .8)
  const copy = reload()
  assert.equal(copy.s.feverish, 29)
  copy.aid.step(29)
  assert.equal(copy.aid.status().effects, undefined)
  aid.taste('mors')
  assert.equal(s.feverish, 0)
  assert.equal(aid.status().effects?.infected, undefined)
  const treated = visit()
  treated.aid.salvage('ferrit')
  treated.aid.taste('lingonberries')
  const next = treated.reload()
  next.aid.step(35)
  assert.equal(next.aid.status().effects.infected, 25)
  assert.equal(next.s.feverish, 0)
})

test('contamination builds only in an unshielded aisle, persists after leaving and clears on washing or expiry', () => {
  const { s, aid, reload } = visit()
  Object.assign(s, { canvas: true, lined: true })
  s.thermal.zone = 'cold'
  aid.step(40)
  assert.equal(aid.status().effects, undefined)
  s.canvas = false
  aid.step(7)
  s.thermal.zone = null
  aid.step(10)
  s.thermal.zone = 'heat'
  aid.step(7)
  assert.equal(aid.status().effects, undefined)
  aid.step(1)
  assert.equal(aid.status().effects.contaminated, 60)
  aid.step(6)
  assert.equal(aid.status().maxHealth, 94)
  const loaded = reload()
  assert.equal(loaded.aid.status().maxHealth, 94)
  loaded.aid.step(15)
  assert.equal(loaded.aid.status().maxHealth, 94)
  assert.equal(loaded.aid.status().effects.contaminated, 45)
  assert.ok(loaded.aid.clearEffect('contaminated'))
  assert.equal(loaded.s.maxHealth, 100)
  assert.equal(loaded.reload().aid.status().maxHealth, undefined)
  aid.step(40)
  assert.equal(s.maxHealth, 80)
  assert.equal(aid.status().health, 35)
  s.thermal.zone = null
  s.seat = {}
  aid.step(20)
  assert.equal(aid.status().health, 80)
  aid.taste('home-noodles')
  assert.equal(aid.status().health, 80)
  assert.equal(aid.status().foodRecovery, 60)
  aid.step(40)
  assert.equal(aid.status().maxHealth, undefined)
  assert.equal(s.maxHealth, 100)
  aid.step(5)
  assert.equal(aid.status().health, 100)
})

test('a bleeding cut can carry contamination into an infection, a dressed cut cannot', () => {
  for (const treated of [true, false]) {
    const { s, aid } = visit()
    aid.impact(14, 'stone')
    if (treated) assert.ok(aid.bandage())
    s.thermal.zone = 'heat'
    aid.step(8)
    assert.equal(aid.status().effects.infected, treated ? undefined : 90)
  }
  const { aid } = visit()
  aid.applyEffect('contaminated')
  aid.impact(11, 'stone')
  assert.equal(aid.status().effects.infected, 90)
})

test('the new effects pause away from the walk, clear at dawn and stay out of Explore', () => {
  const ids = ['dehydrated', 'dazed', 'entangled', 'contaminated', 'disoriented', 'feverish']
  const { s, aid, reload } = visit()
  for (const id of ids) assert.ok(aid.applyEffect(id))
  const before = aid.status()
  s.mode = 'map'
  aid.step(90)
  assert.deepEqual(reload().aid.status(), before)
  s.mode = 'walk'
  aid.dawn()
  assert.equal(reload().aid.status().effects, undefined)
  for (const id of ids) if (id !== 'contaminated') assert.equal(s[id], 0)
  play('explore')
  const other = visit()
  other.aid.blast(true)
  for (const id of ids) assert.equal(other.aid.applyEffect(id), false)
  assert.equal(other.aid.status().effects, undefined)
})
