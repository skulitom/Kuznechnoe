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
