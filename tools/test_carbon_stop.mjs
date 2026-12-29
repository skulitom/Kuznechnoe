import assert from 'node:assert/strict'
import test from 'node:test'
import { copyPaper, useCopy } from '../src/carbonStop.js'
import { discoveryList } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const done = {
  neural: true, issued: true, food: { karta: 1 }, clips: { map: 'karta' }, currency: 2, roubles: 2500,
  weighbill: 3, tracings: ['watch', 'pogoda', 'karta'], counterfoil: true,
}
const at = { x: 573, z: -1481, yaw: 1.25 }
const here = { ...at, mode: 'walk' }, away = { ...here, x: 320, z: -231 }
const flat = {
  stand: () => ({ level: 6, raised: 0 }), blockedAt: () => false, groundAt: () => 'grass',
  start: (x, z) => ({ x, z }), floor: () => 6, surface: () => 6, soil: () => 6, snowDepth: () => 0,
}
function disk(seed = {}) {
  let raw = JSON.stringify({ ...done, ...seed })
  const storage = {
    getItem: () => raw,
    setItem(_, record) {
      if (storage.full) throw Error('quota')
      raw = record
    },
  }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}
const key = bag => copyPaper(away, bag).match(/data-copy-key="([^"]*)"/)?.[1]
const notes = bag => discoveryList({ discoveries: 0 }, bag).find(page => page.id === 'karta')?.notes.map(n => n.id)

test('the personal print, a worn map and the insert are required, even in a shared journal', () => {
  play('tuesday', '000111222333')
  for (const change of [{ neural: false, linked: true }, { food: {} }, { clips: { map: null } },
      { counterfoil: false }, { weighbill: 2 }, { tracings: ['karta', 'watch'] }]) {
    const bag = disk(change).load()
    assert.equal(copyPaper(here, bag), '')
    assert.equal(bag.copyStop(at), false)
  }
  play('explore')
  const explore = disk({ carbonStop: at }).load()
  assert.equal(copyPaper(here, explore), '')
  assert.equal(explore.carbonStop, undefined)
  assert.equal(explore.copyStop(at), false)
})

test('a copied stop belongs to the traveller through dawn, then pays for one trip only', () => {
  const { load } = disk()
  let bag = load()
  assert.ok(!notes(bag)?.includes('carbon-copy'))
  assert.deepEqual(useCopy('copy', '', here, bag, flat, []), { copied: true })
  assert.ok(Object.isFrozen(bag.carbonStop))
  assert.equal(disk().load().carbonStop, undefined)
  assert.equal(bag.copyStop(away), false)
  assert.ok(useCopy('ride', key(bag), here, bag, flat, []).error)
  assert.ok(notes(bag).includes('carbon-copy'))
  assert.ok(!notes(bag).includes('carbon-ride'))
  bag.nextDay()
  bag = load()
  assert.deepEqual(bag.carbonStop, at)
  const first = key(bag)
  assert.match(copyPaper(away, bag), /\d{3}°/)
  assert.ok(bag.clip('map', null))
  assert.ok(useCopy('ride', first, away, bag, flat, []).error)
  assert.equal(bag.clearStop(bag.carbonStop), false)
  assert.ok(bag.clip('map', 'karta'))
  const trip = useCopy('ride', first, away, bag, flat, [])
  assert.deepEqual(trip.at, { ...at, pitch: .018, stairStep: 0 })
  bag = load()
  assert.equal(bag.carbonStop, undefined)
  assert.equal(bag.roubles, 2500)
  assert.ok(notes(bag).includes('carbon-ride'))
  assert.ok(useCopy('ride', first, away, bag, flat, []).error)
  assert.ok(bag.copyStop(away))
  assert.ok(useCopy('tear', first, here, bag, flat, []).error)
  assert.ok(bag.carbonStop)
})

test('an incoming friend blocks the copied spot even before the animation reaches it', () => {
  const { load } = disk(), bag = load()
  assert.ok(bag.copyStop(at))
  const code = key(bag), others = [{ ...away, told: at }]
  const fenced = { ...flat, blockedAt: (x, z) => Math.abs(Math.hypot(x - at.x, z - at.z) - .75) < .08 }
  assert.ok(useCopy('ride', code, away, bag, fenced, others).error)
  const retry = load()
  assert.equal(key(retry), code)
  const { at: landed } = useCopy('ride', code, away, retry, flat, others)
  assert.ok(Math.hypot(landed.x - at.x, landed.z - at.z) >= 1)
  assert.equal(landed.yaw, at.yaw)
  assert.ok(!load().carbonStop)
})

test('invalid ground, unsafe arrival and failed writes never consume a stop or record a ride', () => {
  const { load, storage } = disk()
  const bag = load()
  storage.full = true
  assert.ok(useCopy('copy', '', here, bag, flat, []).error)
  assert.equal(bag.carbonStop, undefined)
  storage.full = false
  assert.ok(useCopy('copy', '', { ...here, jump: 1 }, bag, flat, []).error)
  assert.ok(bag.copyStop(at))
  const code = key(bag)
  assert.equal(useCopy('ride', code, away, bag, flat, [], 'busy').error, 'busy')
  assert.ok(useCopy('ride', code, away, bag, { ...flat, groundAt: x => x > 500 ? 'bog' : 'grass' }, []).error)
  storage.full = true
  for (const action of ['ride', 'tear']) {
    assert.ok(useCopy(action, code, away, bag, flat, []).error)
    assert.deepEqual(bag.carbonStop, at)
    assert.deepEqual(load().carbonStop, at)
    assert.ok(!bag.knows('carbon-ride'))
  }
  storage.full = false
  assert.ok(useCopy('tear', code, away, bag, flat, []).cleared)
  assert.equal(load().carbonStop, undefined)
  assert.ok(!load().knows('carbon-ride'))
})

test('a player on foot by a wall can board with normal map clearance, while recording needs landing space', () => {
  const bag = disk().load()
  const byWall = { ...flat, blockedAt: x => x > away.x + .2 && x < away.x + .4 }
  assert.ok(useCopy('copy', '', away, bag, byWall, []).error)
  assert.ok(bag.copyStop(at))
  const code = key(bag)
  assert.equal(useCopy('ride', code, away, bag, byWall, [], 'recover').error, 'recover')
  assert.ok(useCopy('ride', code, away, bag, byWall, []).at)
  assert.equal(bag.carbonStop, undefined)
})

test('save data is read only as a bounded location, and both languages expose an explicit tear step', () => {
  for (const change of [{ x: -1e6 }, { z: 1e6 }, { yaw: '2' }, { z: null }]) {
    assert.equal(disk({ carbonStop: { ...at, ...change } }).load().carbonStop, undefined)
  }
  const bag = disk({ carbonStop: { ...at, arbitrary: 1 } }).load()
  assert.deepEqual(bag.carbonStop, at)
  for (let i = 0; i < 2; i++) {
    const paper = copyPaper(away, bag)
    assert.doesNotMatch(paper, /data-copy-stop="tear"|undefined|NaN/)
    assert.match(paper, /data-copy-stop="ask"/)
    assert.match(paper, english ? /Return once/ : /Вернуться/)
    assert.match(copyPaper(away, bag, true), /data-copy-stop="tear"/)
    toggleLanguage()
  }
})
