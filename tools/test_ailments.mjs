import assert from 'node:assert/strict'
import test from 'node:test'
import { firstAid } from '../src/firstAid.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { treadOf } from '../src/tread.js'
import { walker } from '../src/walk.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function visit(injury) {
  let saved = JSON.stringify({ care: { injury } })
  function reload() {
    const bag = pocket(() => {}, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }), null)
    const s = { x: 0, z: 0, mode: 'walk', shoes: 'street', yaw: 0, pitch: 0 }
    const aid = firstAid({ s, bag })
    return { s, aid, bag, reload, status: aid.status }
  }
  return reload()
}

test('a scavenged aerial infects bare hands and only the right food hastens recovery', () => {
  const { aid, s, status } = visit({ health: 50 })
  s.gloves = true
  assert.equal(aid.salvage('ferrit'), false)
  s.gloves = false
  assert.equal(aid.salvage('plata'), false)
  assert.equal(aid.salvage('ferrit'), true)
  assert.equal(status().effects.infected, 90)
  aid.step(10)
  assert.equal(status().health, 54)
  aid.taste('berries')
  assert.equal(status().health, 56)
  assert.equal(status().effects.infected, 80)
  aid.taste('lingonberries')
  aid.taste('juice-mors')
  assert.equal(status().effects.infected, 20)
  aid.step(20)
  assert.equal(status().effects, undefined)
  const before = status().health
  aid.taste('home-noodles')
  assert.equal(status().health, before + 12)
  aid.taste('berries')
  assert.equal(status().health, before + 16)
  assert.equal(status().foodRecovery, 60)
})

test('bog poisoning needs three uninterrupted seconds, ticks once per second and has a safety floor', () => {
  const { aid, s, status, reload } = visit()
  s.stuck = 'bog'
  aid.step(2)
  s.stuck = null
  aid.step(1)
  s.stuck = 'bog'
  aid.step(2)
  assert.equal(status().effects, undefined)
  aid.step(4)
  assert.equal(status().health, 97)
  assert.equal(status().effects.poisoned, 12)
  assert.deepEqual(reload().status(), status())
  aid.taste('narzan')
  assert.equal(status().health, 100)
  aid.step(4)
  assert.equal(status().effects, undefined)
  const weak = visit({ health: 39 })
  weak.aid.applyEffect('poisoned')
  weak.aid.step(15)
  assert.equal(weak.status().health, 35)
  assert.equal(weak.status().effects, undefined)
})

test('poison and blood loss overlap until the safety floor, even at different frame rates', () => {
  function drain(frames) {
    const { aid, status } = visit({ health: 38.3, cut: true, bleed: 8 })
    aid.applyEffect('poisoned')
    for (let i = 0; i < frames; i++) aid.step(6 / frames)
    return status()
  }
  assert.deepEqual(drain(1), drain(360))
  assert.equal(drain(1).health, 32)
})

test('a full walking reserve still allows a useful bite and avoids redundant care saves', () => {
  const { aid, bag, status } = visit({ health: 78, bruised: true })
  aid.taste('home-noodles')
  aid.taste('home-noodles')
  assert.equal(status().health, 100)
  const full = bag.care
  aid.taste('berries')
  assert.equal(bag.care, full)
  aid.taste('alenka')
  assert.equal(status().effects.haste, 20)
})

test('a hard fall can break a bone and food does not replace a dressing', () => {
  const { aid, s, status } = visit()
  aid.impact(17, 'snow')
  assert.equal(status().effects, undefined)
  aid.impact(17, 'stone')
  assert.equal(status().effects.brokenBone, 60)
  assert.equal(s.effectPace, .7)
  const before = status().health
  aid.taste('gematogen')
  assert.equal(status().health, before)
  aid.step(8)
  assert.ok(!status().bleeding)
  aid.taste('steklo')
  assert.equal(status().effects.brokenBone, 22)
  aid.taste('kefirchik')
  assert.equal(status().effects, undefined)
  assert.equal(s.effectPace, 1)
})

test('haste changes real ground speed, refreshes without stacking and expires on walk time', () => {
  const { aid, s, status } = visit()
  const floor = () => 10
  const tread = treadOf({ s, stand: () => player.stand(), underfoot: () => 'stone' })
  const player = walker({ buildings: [], lakes: [] }, s, true, floor, floor, [], undefined, { tread })
  function forward() {
    const z = s.z
    for (let i = 0; i < 60; i++) player.step(1 / 60, 0, -1, false)
    return z - s.z
  }
  forward()
  const normal = forward()
  aid.taste('alenka')
  aid.step(10)
  aid.taste('home-coffee')
  assert.equal(status().effects.haste, 20)
  assert.ok(forward() > 1.15 * normal)
  s.mode = 'map'
  aid.step(60)
  assert.equal(status().effects.haste, 20)
  s.mode = 'walk'
  aid.step(20)
  assert.equal(status().effects, undefined)
  forward()
  assert.ok(Math.abs(forward() - normal) < .01)
})

test('Tank absorbs impact and poison, saves only unused HP, then expires without hurting the walker', () => {
  const { aid, status, reload } = visit()
  aid.taste('home-pelmeni')
  aid.taste('fire-fish')
  assert.equal(status().bonusHealth, 25)
  aid.impact(12, 'concrete')
  assert.equal(status().bonusHealth, 21)
  assert.equal(status().health, 100)
  aid.applyEffect('poisoned')
  aid.step(5)
  assert.equal(status().bonusHealth, 16)
  const next = reload()
  assert.deepEqual(next.status(), status())
  next.aid.step(40)
  assert.equal(next.status().bonusHealth, undefined)
  assert.equal(next.status().health, 100)
  assert.equal(next.status().effects, undefined)
})

test('large steps split cleanly at effect deadlines, including a shield expiring during poisoning', () => {
  function run(steps) {
    const { aid, status } = visit()
    aid.applyEffect('tank')
    aid.step(41)
    aid.applyEffect('poisoned')
    aid.applyEffect('infected')
    for (let i = 0; i < steps; i++) aid.step(20 / steps)
    return status()
  }
  assert.deepEqual(run(1), run(1200))
  assert.equal(run(1).health, 91)
})

test('timed conditions validate saved values, pause in bed and clear at dawn or in Explore', () => {
  const { aid, s, status, reload } = visit({ health: 100, bonusHealth: 26,
    effects: { unknown: 2, tank: 40, infected: 93, poisoned: -1, brokenBone: '5', haste: 999 } })
  assert.equal(status().effects, undefined)
  assert.equal(aid.applyEffect('toString'), false)
  aid.applyEffect('brokenBone')
  aid.taste('alenka')
  s.seat = { woken: true }
  for (const dt of [NaN, -1, Infinity, 90]) aid.step(dt)
  assert.deepEqual(status().effects, { brokenBone: 60, haste: 20 })
  aid.dawn()
  assert.equal(s.effectPace, 1)
  assert.equal(reload().status().effects, undefined)
  play('explore')
  assert.equal(aid.applyEffect('infected'), false)
  aid.taste('home-pelmeni')
  assert.equal(status().effects, undefined)
})
