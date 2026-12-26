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
  const clock = () => storyClock({ localStorage })
  return { load, clock, store }
}

test('forty-five minutes of play make a day with four sky transitions and no offline time', t => {
  const { clock } = town(t)
  const watch = clock()
  assert.equal(dayLength, 2700)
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
  assert.deepEqual(bag.wornTools(), { ...starter, neck: 'lens', belt: 'kryuk', hip: 'nitka' })
  assert.equal(bag.clip('hip', 'whistle'), false)
  assert.equal(bag.clip('hip', 'verevka'), false)
  assert.equal(bag.clip('neck', 'whistle'), true)
  assert.equal(bag.clip('hip', 'kryuk'), true)
  assert.deepEqual(load().wornTools(), { ...starter, neck: 'whistle', belt: 'nitka', hip: 'kryuk' })
  assert.ok(bag.clip('hip', null))
  bag.eatFood('whistle')
  assert.deepEqual(load().wornTools(), { ...starter, belt: 'nitka' })
  assert.equal(bag.amount('kryuk'), 1)
  assert.equal(bag.lenses, 1)
  assert.ok(bagArt({ id: 'lens' }).includes('<svg'))
  assert.equal(bagArt({ id: '<fake>' }), '')
})

test('an early reset leaves discoveries and irreplaceable tools, with clothing available to collect again', t => {
  const { load } = town(t, { neural: true, food: { kryuk: 1, karta: 1, alenka: 7, whistle: 1 }, pack: true, rockets: 3, notes: { devices: ['kryuk'] } })
  const bag = load()
  assert.equal(bag.toggleLayer('hands'), false)
  assert.equal(bag.tryLayer('helmet'), false)
  bag.tryLayer('hands')
  bag.tryPair('rubber')
  bag.nextDay(overnight(0))
  const next = load()
  assert.ok(next.noted.devices.has('kryuk'))
  assert.ok(next.amount('karta') && next.amount('kryuk'))
  assert.equal(next.hasLayer('hands'), false)
  assert.equal(next.hasPair('rubber'), false)
  assert.equal(next.shoes, 'street')
  assert.equal(next.pack, false)
  assert.equal(next.rockets, 0)
  assert.equal(next.amount('alenka') + next.amount('whistle'), 0)
})

test('only registration keeps worn and spare clothes. Fitted devices safeguard one stack per repair', t => {
  const { load } = town(t, { food: { alenka: 3, buratino: 2, whistle: 1 }, pack: true, rockets: 3 })
  const bag = load(), s = { berries: 7, leaves: 2 }
  bag.bindForage(s)
  bag.tryLayer('coat')
  bag.tryLayer('legs')
  bag.toggleLayer('legs')
  bag.tryPair('rubber')
  bag.stitch('greet')
  assert.equal(overnight(questBits(s, load())).gear, false)
  assert.equal(bag.installChip(), false)
  assert.ok(bag.takeToken())
  assert.ok(load().hasToken)
  assert.equal(bag.registerKit(), false)
  assert.ok(bag.installChip())
  assert.ok(load().neural)
  assert.equal(bag.installChip(), false)
  assert.equal(overnight(questBits(s, bag)).gear, false)
  assert.ok(bag.registerKit())
  assert.equal(bag.registerKit(), false)
  assert.ok(load().issued)
  bag.takeDial(1)
  const first = overnight(questBits(s, bag))
  assert.deepEqual(first, { gear: true, limit: 1 })
  assert.equal(bag.mark('pogoda', 1), false)
  assert.equal(bag.mark('alenka', 0), false)
  assert.equal(bag.mark('alenka', 1), true)
  assert.equal(bag.mark('rockets', 1), false)
  bag.eatFood('alenka')
  assert.equal(bag.mark('berries', 2), true)
  bag.nextDay({ gear: true, limit: 2 })
  const tomorrow = load(), next = {}
  tomorrow.bindForage(next)
  assert.equal(tomorrow.amount('whistle'), 1)
  assert.equal(tomorrow.portions('alenka'), 2)
  assert.equal(tomorrow.portions('buratino'), 0)
  assert.equal(tomorrow.rockets, 0)
  assert.equal(tomorrow.shoes, 'rubber')
  assert.equal(tomorrow.layer('coat'), true)
  assert.ok(tomorrow.hasLayer('legs') && !tomorrow.layer('legs'))
  assert.equal(tomorrow.pack, true)
  assert.equal(next.berries, 7)
  assert.equal(s.leaves, 0)
  tomorrow.eatFood('alenka', 2)
  assert.deepEqual(tomorrow.protectedItems(2), ['berries'])
  assert.equal(tomorrow.mark('berries', 2), true)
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
  assert.equal(bag.mark('alenka', 3), false)
  bag.nextDay(overnight(0))
  assert.deepEqual(bag.state(), before)
})

test('unclipping a single rope leaves both loops free, and a new gear unlock frees storage immediately', t => {
  const { load } = town(t, { food: { verevka: 1, alenka: 4 } })
  const bag = load()
  assert.equal(bag.wornTools().belt, 'verevka')
  bag.clip('belt', null)
  assert.deepEqual(load().wornTools(), { ...starter, neck: 'lens' })
  assert.ok(bag.mark('verevka', 1, false))
  assert.deepEqual(bag.protectedItems(1, true), [])
  assert.ok(bag.mark('alenka', 1, true))
  bag.nextDay({ gear: true, limit: 1 })
  assert.equal(bag.amount('verevka'), 1)
  assert.equal(bag.portions('alenka'), 4)
})

test('the dawn record counts loose stacks once and survives eating the saved food', t => {
  const { load } = town(t, { neural: true, food: { karta: 1, alenka: 2, whistle: 1, buratino: 2, kryuk: 1 }, rockets: 2 })
  const bag = load()
  const s = { berries: 4 }
  bag.bindForage(s)
  assert.deepEqual(bag.atRisk(true).sort(), ['alenka', 'berries', 'buratino', 'rockets'])
  bag.mark('alenka', 1, true)
  bag.nextDay({ gear: true, limit: 1 })
  bag.eatFood('alenka', 2)
  const saved = load()
  assert.deepEqual(saved.morning, { lost: 3, kept: ['alenka'] })
  assert.ok(saved.noted.devices.has('kryuk'))
  assert.ok(saved.noted.devices.has('karta'))
  assert.deepEqual(saved.atRisk(true), [])
  saved.nextDay({ gear: true, limit: 1 })
  assert.deepEqual(load().morning, { lost: 0, kept: [] })
})

test('the two clock faces use town time even on the last tick of the day', t => {
  const { load, clock } = town(t)
  const bag = load(), watch = clock()
  watch.set('night')
  watch.step(449)
  const s = { watch, timeOfDay: 'night', overnight: overnight(0) }
  const face = { dataset: {} }, root = { querySelector: () => face, querySelectorAll: () => [] }
  for (const period of ['Ночь', 'Night']) {
    showWatch(root, s, bag)
    const slip = daySheet(s, bag, () => '')
    assert.ok(face.innerHTML.includes('23:59'))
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
  s.watch.step(150)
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

test('overnight advice follows the chip and the clock this player actually found', t => {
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
    assert.match(advice(), /полночь|midnight/i)
    assert.doesNotMatch(advice(), tv)
    assert.doesNotMatch(advice(), repair)
  })
  assert.ok(bag.takeToken())
  both(() => {
    assert.doesNotMatch(advice(), tv)
    assert.doesNotMatch(advice(), repair)
  })
  assert.ok(bag.installChip())
  s.neural = bag.neural
  bag.buyFood(mapperId)
  both(() => {
    assert.match(advice(), tv)
    assert.doesNotMatch(advice(), repair)
    assert.doesNotMatch(tickets(s, bag, () => ''), /подстанц|substation|карьер|quarry/i)
  })
  bag.takeDial()
  both(() => assert.match(advice(), repair))
})

test('only a shift reader can confer an equipment allowance after a reload', t => {
  const old = town(t, { kerchief: { met: true }, pack: true }).load()
  assert.equal(overnight(1).gear, true)
  assert.equal(overnight(questBits({}, old)).gear, false)
  assert.equal(old.neural, false)
  const { load } = town(t, { pack: true })
  const bag = load()
  bag.stitch('greet')
  const fresh = load(), rights = overnight(questBits({}, fresh))
  assert.equal(rights.gear, false)
  fresh.nextDay(rights)
  assert.equal(load().pack, false)
  assert.equal(load().issued, false)
})

test('putting the token away leaves the player unlinked until deliberately installed', t => {
  const { load } = town(t, {})
  const bag = load()
  assert.ok(bag.takeToken())
  assert.ok(load().hasToken)
  assert.ok(!load().neural)
  load().nextDay(overnight(0))
  const next = load()
  assert.ok(!next.hasToken && !next.installChip())
  assert.ok(next.takeToken() && next.installChip())
  next.nextDay(overnight(0))
  assert.ok(load().neural && load().hasToken)
})
