import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { play, ownKey } from '../src/gameMode.js'
import { daySheet, tickets } from '../src/daySheet.js'
import { toggleLanguage } from '../src/language.js'
import { mapperId } from '../src/mapperPlan.js'
import { storyClock, dayLength, displayTime, showWatch } from '../src/storyClock.js'
import { hasLight } from '../src/wornTools.js'
import { questBits, overnight } from '../src/questTracker.js'
import { pocket } from '../src/pocket.js'
import { bagArt } from '../src/bagArt.js'

function town(t, data = {}) {
  play('tuesday')
  t.after(() => play('explore'))
  const store = new Map([[ownKey('pocket.v1'), JSON.stringify(data)]])
  const localStorage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) }
  const load = () => pocket(undefined, () => localStorage, null)
  const clock = (equipped, others) => storyClock({ localStorage }, equipped, others)
  return { load, clock, store }
}

test('a fresh morning lasts fifteen, thirty or forty-five minutes according to the equipped watch', t => {
  assert.equal(dayLength, 900)
  for (const [tier, seconds] of [[0, 900], [1, 1800], [2, 2700]]) {
    const { clock } = town(t)
    const watch = tier ? clock(() => tier) : clock()
    assert.equal(watch.tier, tier)
    assert.equal(watch.duration, seconds)
    assert.equal(watch.left, seconds)
    assert.equal(watch.step(seconds / 2), false)
    assert.equal(watch.time, '15:00')
    assert.equal(watch.left, seconds / 2)
    assert.equal(watch.step(seconds / 2 - .5), false)
    assert.equal(watch.time, '23:59')
    assert.equal(watch.step(.5), true)
    assert.equal(watch.left, 0)
    watch.dawn()
    assert.equal(watch.time, '06:00')
    assert.equal(watch.left, seconds)
  }
})

test('upgrades and stowing the watch only change the rate of time still to come', t => {
  const { clock } = town(t)
  let worn = 0
  const watch = clock(() => worn)
  watch.step(250)
  assert.equal(watch.time, '11:00')
  const before = watch.row()
  worn = 1
  assert.equal(watch.row(), before)
  assert.equal(watch.left, 1300)
  watch.step(600)
  assert.equal(watch.time, '17:00')
  worn = 2
  assert.equal(watch.left, 1050)
  watch.step(600)
  assert.equal(watch.time, '21:00')
  worn = 0
  assert.equal(watch.time, '21:00')
  assert.equal(watch.left, 150)
  assert.ok(watch.step(150))
})

test('frame stepping crosses midnight at the same instant as a single advance', t => {
  const { clock } = town(t)
  for (const [tier, hz] of [[0, 30], [1, 120], [2, 144]]) {
    const watch = clock(() => tier)
    const frames = watch.duration * hz
    for (let n = 1; n < frames; n++) watch.step(1 / hz, false)
    assert.equal(watch.left, 1)
    assert.ok(watch.step(1 / hz, false))
    assert.equal(watch.left, 0)
  }
})

test('the strongest present watch sets one crew rate, including after a host change', t => {
  const { clock } = town(t)
  const peer = { watchTier: 2 }, host = { watchTier: 1 }
  const others = [peer, { watchTier: 1 }, { watchTier: 42 }, { watchTier: '2' }, {}]
  const watch = clock(() => host.watchTier, () => others)
  watch.step(150)
  assert.equal(watch.time, '07:00')
  peer.busy = 'away'
  assert.equal(watch.tier, 1)
  watch.step(100)
  assert.equal(watch.time, '08:00')
  peer.busy = null
  const guest = clock(() => peer.watchTier, () => [host])
  assert.ok(guest.receive(watch.row()))
  assert.equal(guest.left, watch.left)
  guest.step(150, false)
  assert.equal(guest.time, '09:00')
  peer.watchTier = 0
  assert.equal(guest.tier, 1)
  host.watchTier = 0
  assert.equal(guest.tier, 0)
  assert.equal(guest.left, 750)
  guest.restore()
  assert.equal(guest.time, '08:00')
})

test('old rows keep the same day and face on reload, including a half-tick minute boundary', t => {
  const { clock, store } = town(t)
  store.set(ownKey('watch.v1'), '4 1650')
  const watch = clock(() => 1)
  assert.equal(watch.period, 'evening')
  assert.equal(watch.left, 700)
  watch.step(5 / 3)
  assert.equal(watch.time, '17:01')
  watch.save()
  const restored = clock()
  assert.equal(restored.time, watch.time)
  assert.equal(restored.day, 4)
  assert.equal(restored.left, 349)
})

test('a fully upgraded watch follows the same sky transitions with no offline time', t => {
  const { clock } = town(t)
  const watch = clock(() => 2)
  assert.equal(watch.time, '06:00')
  assert.equal(watch.step(749), false)
  assert.equal(watch.time, '10:59')
  assert.equal(watch.period, 'morning')
  watch.step(1)
  assert.equal(watch.period, 'daytime')
  watch.step(900)
  assert.equal(watch.time, '17:00')
  assert.equal(watch.period, 'evening')
  watch.step(600)
  assert.equal(watch.period, 'night')
  assert.equal(watch.time, '21:00')
  watch.step(374)
  assert.equal(watch.late, false)
  watch.step(1)
  assert.equal(watch.time, '23:30')
  assert.equal(watch.late, true)
  watch.step(74)
  assert.equal(watch.time, '23:59')
  assert.equal(watch.left, 1)
  watch.save()
  assert.equal(clock().row(), '1 2699')
  assert.ok(watch.step(1))
  watch.dawn()
  assert.equal(watch.day, 2)
  assert.equal(watch.late, false)
  assert.equal(clock().time, '06:00')
})

test('a visit follows its host without overwriting the private watch, and a new crew starts fresh', t => {
  const { clock } = town(t)
  const watch = clock()
  watch.set('night')
  assert.equal(watch.time, '21:00')
  watch.set('evening')
  assert.equal(watch.time, '17:00')
  assert.ok(watch.receive('25 2500'))
  for (const bad of ['0 0', '2 2700', '1 -1', '1 2.5', '2 012', '1 1 x', null, {}, '1234567 3']) assert.equal(watch.receive(bad), false)
  assert.equal(watch.row(), '25 2500')
  watch.step(50, false)
  watch.dawn(false)
  watch.restore()
  assert.equal(watch.row(), '1 1650')
  play('tuesday', 'abcdef012345')
  assert.equal(clock().row(), '1 0')
})

const starter = { watch: 'watch', light: 'light' }

test('a clip is a shortcut to a real tool, never a copy, and survives reload', t => {
  const { load } = town(t, { food: { kryuk: 1, nitka: 1, whistle: 1 } })
  const bag = load()
  assert.deepEqual(bag.wornTools(), { ...starter, neck: 'lens' })
  assert.equal(bag.clip('hip', 'whistle'), false)
  assert.equal(bag.clip('hip', 'verevka'), false)
  assert.equal(bag.clip('neck', 'whistle'), true)
  assert.equal(bag.clip('hip', 'kryuk'), false)
  assert.deepEqual(load().wornTools(), { ...starter, neck: 'whistle' })
  bag.eatFood('whistle')
  assert.deepEqual(load().wornTools(), starter)
  assert.equal(bag.amount('kryuk'), 1)
  assert.equal(bag.lenses, 1)
  assert.ok(bagArt({ id: 'lens' }).includes('<svg'))
  assert.equal(bagArt({ id: '<fake>' }), '')
})

test('the installed chip carries worn gear before registration and leaves stowed gear behind', t => {
  const { load } = town(t, { neural: true, food: { kryuk: 1, karta: 1, alenka: 7, whistle: 1 }, pack: true, rockets: 3, notes: { devices: ['kryuk'] } })
  const bag = load()
  assert.equal(bag.toggleLayer('hands'), false)
  assert.equal(bag.tryLayer('helmet'), false)
  bag.tryLayer('hands')
  bag.tryPair('rubber')
  bag.nextDay(overnight(0))
  const next = load()
  assert.ok(!next.noted.devices.has('kryuk'))
  assert.ok(next.amount('karta') && !next.amount('kryuk'))
  assert.ok(next.layer('hands'))
  assert.ok(next.hasPair('rubber'))
  assert.equal(next.shoes, 'rubber')
  assert.equal(next.pack, true)
  assert.equal(next.rockets, 0)
  assert.equal(next.amount('alenka') + next.amount('whistle'), 0)
})

test('spare clothes reset despite registration and each repair expands bin storage', t => {
  const { load } = town(t, { food: { alenka: 3, buratino: 2, whistle: 1 }, pack: true, rockets: 3 })
  const bag = load(), s = { berries: 7, leaves: 2 }
  bag.bindForage(s)
  bag.tryLayer('coat')
  bag.tryLayer('legs')
  bag.toggleLayer('legs')
  bag.tryPair('rubber')
  bag.rememberGrandma('greet')
  assert.equal(overnight(questBits(s, load())).gear, false)
  assert.equal(bag.installChip(), false)
  assert.ok(collectToken(bag))
  assert.ok(load().hasToken)
  assert.equal(bag.registerKit(), false)
  assert.ok(bag.installChip())
  assert.ok(load().neural)
  assert.equal(bag.installChip(), false)
  assert.equal(overnight(questBits(s, bag)).gear, false)
  assert.ok(bag.registerKit())
  assert.equal(bag.registerKit(), false)
  assert.ok(load().issued)
  assert.ok(bag.clip('neck', 'whistle'))
  bag.takeDial(1)
  const first = overnight(questBits(s, bag))
  assert.deepEqual(first, { gear: true, limit: 1 })
  assert.equal(bag.deposit('pogoda', 'a', first.limit), false)
  bag.eatFood('alenka')
  assert.ok(bag.deposit('alenka', 'a', first.limit))
  assert.equal(bag.deposit('berries', 'a', 0), false)
  assert.ok(bag.deposit('berries', 'a', first.limit))
  assert.equal(bag.deposit('rockets', 'a', first.limit), false)
  bag.nextDay(first)
  const tomorrow = load(), next = {}
  tomorrow.bindForage(next)
  assert.equal(tomorrow.amount('whistle'), 1)
  assert.equal(tomorrow.portions('alenka'), 0)
  assert.ok(tomorrow.collect('b', 'alenka'))
  assert.equal(tomorrow.portions('alenka'), 2)
  assert.equal(tomorrow.portions('buratino'), 0)
  assert.equal(tomorrow.rockets, 0)
  assert.equal(tomorrow.shoes, 'rubber')
  assert.equal(tomorrow.layer('coat'), true)
  assert.ok(!tomorrow.hasLayer('legs') && !tomorrow.layer('legs'))
  assert.equal(tomorrow.pack, true)
  assert.equal(next.berries ?? 0, 0)
  assert.ok(tomorrow.collect('b', 'berries'))
  assert.equal(next.berries, 7)
  assert.equal(s.leaves, 0)
  tomorrow.eatFood('alenka', 2)
  assert.deepEqual(tomorrow.parcels, [])
  tomorrow.nextDay(first)
  assert.equal(next.berries, 0)
  assert.equal(tomorrow.amount('alenka'), 0)
})

test('Explore has no story layers, storage or reset even with an old or malformed save', t => {
  const { load } = town(t)
  play('explore')
  const bag = load()
  bag.buyFood('alenka')
  const before = bag.state()
  assert.equal(bag.tryLayer('hands'), false)
  assert.equal(bag.deposit('alenka', 'a', 3, true), false)
  bag.nextDay(overnight(0))
  assert.deepEqual(bag.state(), before)
})

test('previously clipped pocket tools reset at dawn even with a registered kit', t => {
  const { load } = town(t, { neural: true, issued: true, food: { verevka: 1, thermos: 3, alenka: 4 },
    clips: { belt: 'verevka', hip: 'thermos' } })
  const bag = load()
  assert.deepEqual(bag.atRisk().sort(), ['alenka', 'thermos', 'verevka'])
  assert.deepEqual(load().wornTools(), { ...starter, neck: 'lens', ear: 'token' })
  assert.equal(bag.deposit('verevka', 'a'), false)
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay({ gear: true, limit: 1 })
  assert.equal(bag.amount('verevka'), 0)
  assert.equal(bag.amount('thermos'), 0)
  assert.equal(bag.portions('alenka'), 0)
  assert.ok(bag.collect('b'))
  assert.equal(bag.portions('alenka'), 4)
})

test('the dawn record counts loose stacks once and survives eating the saved food', t => {
  const { load } = town(t, { neural: true, food: { karta: 1, alenka: 2, whistle: 1, buratino: 2, kryuk: 1 }, rockets: 2 })
  const bag = load()
  const s = { berries: 4 }
  assert.ok(bag.clip('neck', 'whistle'))
  bag.bindForage(s)
  assert.deepEqual(bag.atRisk(true).sort(), ['alenka', 'berries', 'buratino', 'kryuk', 'rockets'])
  assert.ok(bag.deposit('alenka', 'a', 1, true))
  bag.nextDay({ gear: true, limit: 1 })
  assert.ok(bag.collect('b', 'alenka', true))
  bag.eatFood('alenka', 2)
  const saved = load()
  assert.deepEqual(saved.morning, { lost: 4, kept: ['alenka'], worn: ['whistle', 'karta'],
    missing: ['rockets', 'berries', 'buratino', 'kryuk'] })
  assert.ok(!saved.noted.devices.has('kryuk'))
  assert.ok(saved.noted.devices.has('karta'))
  assert.deepEqual(saved.atRisk(true), [])
  saved.nextDay({ gear: true, limit: 1 })
  assert.deepEqual(load().morning, { lost: 0, kept: [], worn: ['whistle', 'karta'] })
})

test('the two clock faces use town time even on the last tick of the day', t => {
  const { load, clock } = town(t)
  const bag = load(), watch = clock()
  watch.set('night')
  watch.step(149.5)
  const s = { watch, timeOfDay: 'night', overnight: overnight(0) }
  const face = { dataset: {} }, root = { querySelector: () => face, querySelectorAll: () => [] }
  for (const period of ['Ночь', 'Night']) {
    showWatch(root, s, bag)
    const slip = daySheet(s, bag, () => '')
    assert.ok(face.innerHTML.includes('23:59'))
    assert.ok(face.innerHTML.includes(period === 'Ночь' ? 'ВТ 14' : 'Tue 14'))
    assert.doesNotMatch(face.innerHTML, /Day \d|День \d/)
    assert.ok(!slip.includes('23:59'))
    for (const text of [slip, face.innerHTML]) {
      assert.ok(text.includes(period))
      assert.doesNotMatch(text, /минут|мин игры|minutes?|min of play|data-minutes|<progress/)
    }
    toggleLanguage()
  }
})

test('the phone tells town time even without a working wristwatch', t => {
  const { load, clock } = town(t)
  const bag = load(), s = { watch: clock(), timeOfDay: 'morning', overnight: overnight(0) }
  const phone = {}, face = { dataset: {} }, root = { querySelector: () => face, querySelectorAll: () => [phone] }
  function check(time) {
    showWatch(root, s, bag)
    assert.equal(phone.textContent, s.watch.time)
    assert.ok(face.innerHTML.includes(time))
    assert.ok(!daySheet(s, bag, () => '').includes(`<strong>${time}</strong>`))
    assert.equal(displayTime(s, load()), time)
  }
  check('06:00')
  assert.ok(bag.clip('watch', null))
  s.watch.step(50)
  assert.equal(s.watch.time, '07:00')
  check('--:--')
  assert.ok(bag.clip('watch', 'watch'))
  bag.takeDial()
  check('07:00')
  assert.ok(bag.clip('watch', 'pogoda'))
  check('--:--')
  bag.buyFood('kondensator')
  assert.ok(bag.fitDial('kondensator'))
  check('07:00')
  assert.ok(bag.fitDial())
  check('--:--')
  assert.ok(bag.clip('watch', 'watch'))
  check('07:00')
})

test('a flashlight can stay stowed across saves and mornings, and each game has its own equipment', t => {
  const { load } = town(t)
  const bag = load()
  assert.ok(hasLight(bag))
  assert.equal(bag.clip('light', 'watch'), false)
  assert.equal(bag.clip('watch', 'light'), false)
  assert.ok(bag.clip('light', null))
  assert.equal(hasLight(load()), false)
  bag.nextDay(overnight(0))
  assert.equal(hasLight(load()), false)
  assert.ok(bag.clip('light', 'light'))
  assert.ok(hasLight(load()))
  play('explore')
  const other = load()
  assert.ok(hasLight(other))
  assert.match(displayTime({}, other), /^\d\d:\d\d$/)
  assert.ok(other.clip('light', null))
  assert.ok(other.clip('watch', null))
  assert.equal(hasLight(load()), false)
  assert.equal(displayTime({}, load()), '--:--')
  play('tuesday')
  assert.ok(hasLight(load()))
  assert.equal(load().wornTools().watch, 'watch')
})

test('overnight advice needs a real lid and the instrument before it connects the two clocks', t => {
  const { load, clock } = town(t)
  const bag = load(), s = { watch: clock(), timeOfDay: 'morning', overnight: overnight(0) }
  const advice = () => daySheet(s, bag, () => '').split('class="daySaves"').at(-1)
  const tv = /телевизор|old TV/, repair = /подстанц|substation/
  const both = check => {
    check()
    toggleLanguage()
    try { check() } finally { toggleLanguage() }
  }
  both(() => {
    assert.doesNotMatch(advice(), /полночь|midnight/i)
    assert.doesNotMatch(advice(), tv)
    assert.doesNotMatch(advice(), repair)
  })
  assert.ok(collectToken(bag))
  both(() => {
    assert.doesNotMatch(advice(), tv)
    assert.doesNotMatch(advice(), repair)
  })
  assert.ok(bag.installChip())
  s.neural = bag.neural
  bag.buyFood(mapperId)
  both(() => {
    const first = daySheet(s, bag, () => '')
    assert.match(first, tv)
    assert.doesNotMatch(first, /class="daySaves"|полночь|midnight/i)
  })
  bag.nextDay()
  s.watch.dawn()
  both(() => {
    assert.match(advice(), /полночь|midnight/i)
    assert.doesNotMatch(advice(), /поле|поля|field/i)
    assert.doesNotMatch(advice(), tv)
    assert.doesNotMatch(advice(), repair)
    assert.doesNotMatch(tickets(s, bag, () => ''), /подстанц|substation|карьер|quarry/i)
  })
  bag.takeDial()
  both(() => assert.doesNotMatch(advice(), /подстанц|substation|бак|bin\b/i))
  assert.ok(bag.registerKit())
  s.overnight = overnight(questBits(s, bag))
  bag.buyFood('alenka')
  both(() => assert.doesNotMatch(advice(), /подстанц|substation|бак|bin\b/i))
  assert.ok(bag.learn('bin'))
  both(() => {
    assert.match(advice(), /бак|bins?\b/i)
    assert.doesNotMatch(advice(), repair)
  })
  assert.ok(bag.learn('mail-clock'))
  s.overnight.limit = 1
  both(() => {
    assert.match(advice(), repair)
    assert.match(advice(), /бак|bins?\b/i)
    assert.doesNotMatch(daySheet(s, bag, () => ''), /data-save-stack|data-protect|Keep overnight|Сохранить до утра/)
    assert.doesNotMatch(advice(), /<button/)
  })
})

test('only a shift reader can activate the bins after a reload', t => {
  const old = town(t, { kerchief: { met: true }, pack: true }).load()
  assert.equal(overnight(1).gear, true)
  assert.equal(overnight(questBits({}, old)).gear, false)
  assert.equal(old.neural, false)
  const { load } = town(t, { pack: true })
  const bag = load()
  bag.rememberGrandma('greet')
  const fresh = load(), rights = overnight(questBits({}, fresh))
  assert.equal(rights.gear, false)
  fresh.nextDay(rights)
  assert.equal(load().pack, false)
  assert.equal(load().issued, false)
})

test('putting the token away leaves the player unlinked until deliberately installed', t => {
  const { load } = town(t, {})
  const bag = load()
  assert.ok(collectToken(bag))
  assert.ok(load().hasToken)
  assert.ok(!load().neural)
  load().nextDay(overnight(0))
  const next = load()
  assert.ok(!next.hasToken && !next.installChip())
  assert.ok(collectToken(next) && next.installChip())
  next.nextDay(overnight(0))
  assert.ok(load().neural && load().hasToken)
})

test('stowed devices return to their original places without giving out copies or erasing fitted parts', t => {
  const { load } = town(t, { neural: true, issued: true, lenses: 3, cans: ['sprayRed'], food: { karta: 1, kryuk: 1, nitka: 1, thermos: 1 } })
  const bag = load()
  assert.ok(bag.takeDial(2))
  assert.ok(bag.clip('watch', 'watch'))
  assert.ok(bag.clip('map', null))
  assert.equal(bag.clip('hip', 'thermos'), false)
  assert.ok(bag.eatFood('nitka'))
  bag.note('tapes', 'tape-moon')
  bag.buyFood('tape-moon')
  assert.ok(bag.tryPair('felt') && bag.retrofit('felt') && bag.tryPair('rubber'))
  bag.nextDay({ gear: true })
  const next = load()
  assert.deepEqual(next.foods(), [])
  assert.deepEqual([...next.noted.devices], [])
  assert.equal(next.dial, undefined)
  assert.equal(next.cans.size, 0)
  assert.equal(next.lenses, 1)
  assert.equal(next.noted.tapes.size, 0)
  assert.equal(next.progress('tapes')[0], 1)
  assert.equal(next.hasPair('felt'), false)
  assert.equal(next.shoes, 'rubber')
  assert.ok(next.tryPair('felt') && next.fitted('felt'))
  next.nextDay({ gear: true })
  const later = load()
  assert.ok(later.takeDial())
  assert.equal(later.dial, 2)
  assert.ok(later.fitDial())
  assert.equal(later.portions('plata'), 1)
  assert.equal(later.dial, 1)
  later.note('tapes', 'tape-moon')
  assert.equal(later.progress('tapes')[0], 1)
  later.note('tapes', 'tape-train')
  assert.equal(later.progress('tapes')[0], 2)
})
