import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { isRest, remainder } from '../src/foodPlan.js'
import { projects } from '../src/craftPlan.js'
import { craftArt } from '../src/craftArt.js'
import { craftBook } from '../src/craftBook.js'
import { combineChoices, joinPair, receiverName } from '../src/inspectCombine.js'
import { pocket } from '../src/pocket.js'
import { pocketMirror } from '../src/pocketMirror.js'
import { english, toggleLanguage } from '../src/language.js'

function kit(mode, sticks = 1, initial = {}) {
  play(mode)
  let record = JSON.stringify(initial), fail = false
  const store = { getItem: () => record, setItem(_, value) {
    if (fail) throw Error('Storage unavailable')
    record = value
  } }
  const load = () => pocket(() => {}, () => store, null)
  const bag = load()
  const s = { mode: 'walk', sticks, x: 0, z: 0, planted: [], arms: 1 }
  bag.bindForage(s)
  const combine = { craft: (...args) => bag.craft(...args) }
  const pick = (id, other) => combineChoices(s, bag, id, combine).find(item => item.id === other)
  const join = (a, row) => joinPair(s, bag, a, row, combine)
  return { bag, s, load, pick, join, block() { fail = true } }
}

const [foil, bottle, tin, cup, carton, packet] = ['alenka', 'buratino', 'sgush', 'smetana', 'prosto', 'kirieshki'].map(remainder)
for (const mode of ['explore', 'tuesday']) {
  test(mode + ' assembles six outdoor upgrades from the exact ingredients and retains them on reload', () => {
    const { s, bag, load, pick, join } = kit(mode)
    for (const part of [carton, carton, bottle, bottle, packet, packet, cup, 'tetrad']) bag.buyFood(part)
    for (const [a, b, id, grade] of [
      [carton, bottle, 'wraps', 1], [packet, 'wraps', 'wraps', 2],
      [cup, 'tetrad', 'pads', 1], [bottle, 'pads', 'pads', 2],
      ['sticks', carton, 'sling', 1], [packet, 'sling', 'sling', 2],
    ]) {
      const row = pick(a, b)
      assert.equal(row.project, id)
      assert.equal(row.fit, grade)
      if (grade === 1) assert.equal(pick(b, a).project, id)
      assert.doesNotMatch(row.effect, /%/)
      assert.ok(join(a, row))
      assert.equal(join(a, row), false)
      assert.equal(load().craftGrade(id), grade)
    }
    assert.equal(s.sticks, 0)
    assert.equal(bag.portions('tetrad'), 11)
    assert.deepEqual(bag.rests(), [])
    assert.equal(bag.neural, false)
    for (const en of [false, true]) {
      if (english !== en) toggleLanguage()
      const mirror = pocketMirror({ s, bag, slot: 0, icon: shape => { assert.ok(shape); return '' }, used: 0 })
      for (const id of ['wraps', 'pads', 'sling']) assert.ok(mirror.includes(projects[id][1].effect[Number(en)]))
    }
  })

  test(mode + ' crafts all six upgrades without story unlocks or spending full food', () => {
    const { s, bag, load, pick, join } = kit(mode)
    for (const part of [foil, bottle, carton, packet, tin, tin, cup, 'alenka']) bag.buyFood(part)
    for (const [a, b, id, grade] of [
      ['light', foil, 'light', 1], [bottle, 'light', 'light', 2],
      [carton, packet, 'pouch', 1], [tin, 'pouch', 'pouch', 2],
      ['sticks', tin, 'pole', 1], [cup, 'pole', 'pole', 2],
    ]) {
      const row = pick(a, b)
      assert.equal(row.project, id)
      assert.equal(row.action, 'craft')
      assert.equal(row.fit, grade)
      assert.ok(row.effect && !row.effect.includes('%'))
      assert.ok(join(a, row))
      assert.equal(join(a, row), false)
      assert.equal(bag.craftGrade(id), grade)
      assert.equal(load().craftGrade(id), grade)
      assert.equal(receiverName(s, id, bag), row.result)
    }
    assert.equal(s.sticks, 0)
    assert.deepEqual(bag.rests(), [])
    assert.equal(bag.portions('alenka'), 4)
    assert.equal(bag.neural, false)
    bag.nextDay()
    assert.deepEqual(load().state().crafts, { light: 2, pouch: 2, pole: 2 })
    s.flashlight = true
    for (let lang = 0; lang <= 1; lang++) {
      if (english !== !!lang) toggleLanguage()
      const mirror = pocketMirror({ s, bag, slot: 0, icon: () => '', used: 0 })
      for (const track of [projects.light, projects.pouch, projects.pole]) assert.ok(mirror.includes(track[1].effect[lang]))
    }
  })
}

test('Ready counts only the next affordable step and updates when another recipe spends the same carton', () => {
  const { s, bag } = kit('tuesday')
  const page = () => craftBook(s, bag, () => '')
  for (const id of [carton, bottle, cup]) bag.buyFood(id)
  assert.match(page(), /data-ready-only[^>]*>[^<]*<b>4<\/b>/)
  assert.ok(bag.craft('wraps', 1, bottle, carton))
  assert.match(page(), /data-ready-only[^>]*>[^<]*<b>1<\/b>/)
  assert.match(page(), /data-make="bite" data-grade="1" data-part="rest-smetana" data-base="sticks"/)
  assert.ok(bag.craft('bite', 1, cup, 'sticks'))
  assert.match(page(), /data-ready-only[^>]*disabled[^>]*>[^<]*<b>0<\/b>/)
  bag.buyFood(packet)
  assert.match(page(), /data-ready-only[^>]*>[^<]*<b>1<\/b>/)
  assert.match(page(), /data-make="wraps" data-grade="2" data-part="rest-kirieshki"/)
  s.mode = 'map'
  assert.doesNotMatch(page(), /data-ready-only/)
})

test('a selected carton cannot be substituted, borrowed, spent twice or fitted from the map', () => {
  const { s, bag, pick, join } = kit('tuesday', 0)
  const other = remainder('domik')
  for (const key of [other, carton, packet]) bag.buyFood(key)
  const row = pick(carton, packet)
  assert.equal(pick(packet, carton).project, 'pouch')
  s.mode = 'map'
  assert.equal(join(carton, row), false)
  s.mode = 'walk'
  bag.eatFood(carton)
  assert.equal(join(carton, row), false)
  bag.borrow(carton)
  assert.equal(join(carton, row), false)
  assert.equal(bag.portions(other), 1)
  assert.equal(bag.craft('pouch', 1, packet, 'domik'), false)
  assert.ok(bag.craft('pouch', 1, packet, other))
  bag.buyFood(tin)
  assert.equal(bag.craft('pole', 1, tin), false)
  assert.equal(bag.portions(tin), 1)
})

test('a previously crafted picker keeps its investment as a belt pouch', () => {
  const { bag } = kit('tuesday', 0, { crafts: { picker: 2 } })
  assert.deepEqual(bag.state().crafts, { pouch: 2 })
})

test('a failed write restores the exact order, stick count and any previous upgrade', () => {
  const { bag, s, block, load } = kit('explore')
  for (const id of [foil, bottle, tin, cup, carton, packet]) bag.buyFood(id)
  assert.ok(bag.craft('light', 1, foil))
  const before = bag.state(), rests = bag.rests()
  block()
  for (const args of [['pouch', 1, packet, carton], ['light', 2, bottle], ['pole', 1, tin]]) {
    assert.equal(bag.craft(...args), false)
    assert.equal(s.sticks, 1)
    assert.deepEqual(bag.rests(), rests)
    assert.deepEqual(bag.state(), before)
    assert.deepEqual(load().state(), before)
  }
})

test('a clean kit rejects story parts, malformed grades and skipped steps', () => {
  const { bag } = kit('tuesday', 1, { crafts: { light: '2', picker: 9, pole: -1, watch: 1 } })
  assert.equal(bag.state().crafts, undefined)
  for (const id of ['ferrit', 'katushka', 'alenka', tin, bottle]) bag.buyFood(id)
  const before = bag.state()
  for (const part of bag.foods()) assert.equal(bag.craft('light', 1, part), false)
  assert.equal(bag.craft('light', 2, bottle), false)
  assert.equal(bag.craft('pouch', 2, tin), false)
  assert.equal(bag.craft('constructor', 1, tin), false)
  assert.deepEqual(bag.state(), before)
})

const jar = remainder('honey')
const gear = [
  ['roll', 'tetrad', carton, tin],
  ['viewer', 'tetrad', bottle, foil],
  ['flask', carton, jar, cup],
]
for (const mode of ['explore', 'tuesday']) {
  test(mode + ' offers the parts roll in either order and only offers climate and banknote tools in story', () => {
    const { s, bag, pick, join, load } = kit(mode)
    for (const part of ['tetrad', carton, carton, tin, bottle, foil, jar, cup]) bag.buyFood(part)
    const page = craftBook(s, bag, () => '')
    for (const [id, base, part, extra] of gear) {
      const available = mode === 'tuesday' || id === 'roll'
      assert.equal(page.includes('data-project="' + id + '"'), available)
      if (!available) {
        assert.equal(pick(base, part)?.action, undefined)
        assert.equal(bag.craft(id, 1, part, base), false)
        continue
      }
      assert.equal(pick(base, part).project, id)
      const row = pick(part, base)
      assert.equal(row.project, id)
      assert.ok(join(part, row))
      assert.ok(join(extra, pick(extra, id)))
      assert.equal(load().craftGrade(id), 2)
    }
    assert.equal(bag.neural, false)
  })
}

test('one pocket follows the next step and releases the pin when the project is done', () => {
  const { bag, load } = kit('explore', 1, { crafts: { roll: 1 }, food: { [carton]: 1, [bottle]: 1, [packet]: 1 } })
  assert.equal(bag.pinProject('flask', true), false)
  assert.equal(bag.pinProject('wraps', true), true)
  assert.equal(bag.pinProject('pads', true), false)
  assert.deepEqual([...load().partsRoll().spare], [[packet, 1]])
  assert.ok(bag.craft('wraps', 1, bottle, carton))
  assert.equal(load().partsRoll().spare.size, 0)
  assert.ok(bag.craft('wraps', 2, packet, 'wraps'))
  assert.equal(load().partsRoll().reserved.size, 0)
  assert.equal(bag.pinProject('wraps', true), false)
  assert.equal(bag.pinProject('pads', true), false)
  bag.buyFood(cup)
  assert.equal(bag.pinProject('pads', true), true)
})

test('a shared bottle goes to a current build before a future upgrade and stays available to hand over', () => {
  const { bag } = kit('tuesday', 1, { crafts: { roll: 2 }, food: { [carton]: 2, [bottle]: 1, [cup]: 1 } })
  assert.ok(bag.pinProject('tracker', true))
  assert.ok(bag.pinProject('wraps', true))
  const { reserved, spare } = bag.partsRoll()
  assert.equal(spare.size, 0)
  assert.deepEqual(reserved.get('tracker').map(p => p.part), [carton, cup, undefined])
  assert.deepEqual(reserved.get('wraps').map(p => p.part), [carton, bottle, undefined])
  assert.ok(bag.eatFood(bottle))
  assert.equal(bag.partsRoll().reserved.get('wraps')[1].part, undefined)
  bag.borrow(bottle)
  assert.equal(bag.partsRoll().reserved.get('wraps')[1].part, undefined)
  bag.giveBack(bottle)
  bag.buyFood(bottle, 3)
  assert.equal(bag.partsRoll().spare.get(bottle), 1)
  assert.ok(bag.pinProject('tracker', false))
  assert.equal(bag.partsRoll().spare.get(bottle), 2)
})

test('damaged saves, duplicate pins and failed writes cannot create or lose protection', () => {
  const { bag, block, load } = kit('tuesday', 1, { crafts: { roll: 2, guide: 2, wraps: 1 },
    partPins: ['guide', '__proto__', 'wraps', 'wraps', 'pads', 'flask'], food: { [packet]: 1 } })
  const pins = () => [...bag.partsRoll().reserved.keys()]
  assert.deepEqual(pins(), ['wraps', 'pads'])
  block()
  assert.equal(bag.pinProject('pads', false), false)
  assert.equal(bag.craft('wraps', 2, packet, 'wraps'), false)
  assert.deepEqual(pins(), ['wraps', 'pads'])
  assert.equal(bag.partsRoll().spare.size, 0)
  assert.deepEqual(load().state().partPins, pins())
})

const fieldRecipes = [
  ['bite', 'sticks', cup, tin],
  ['beacon', 'sticks', foil, jar],
  ['diary', 'tetrad', jar, packet],
  ['cleats', carton, tin, foil],
  ['creel', 'sticks', jar, carton],
  ['cookbook', tin, packet, foil],
]
for (const mode of ['explore', 'tuesday']) {
  for (const [id, base, part, extra] of fieldRecipes) {
    if (mode === 'explore' && id === 'creel') continue
    test(`${mode} inspects ${id} in both orders and saves each pinned step in Russian and English`, () => {
      assert.notEqual(craftArt(id, 1), craftArt(id, 2))
      for (const lang of [0, 1]) {
        if (english !== !!lang) toggleLanguage()
        const { s, bag, pick, join, load } = kit(mode, 1, { crafts: { roll: 2 } })
        if (base !== 'sticks') bag.buyFood(base)
        bag.buyFood(part)
        bag.buyFood(extra)
        assert.ok(bag.pinProject(id, true))
        const reserved = () => load().partsRoll().reserved.get(id)?.map(p => p.part)
        assert.deepEqual(reserved(), isRest(base) ? [base, part, extra] : [part, extra])
        for (const [grade, host, material] of [[1, base, part], [2, id, extra]]) {
          const { name, effect } = projects[id][grade - 1]
          const page = craftBook(s, bag, () => '')
          assert.ok(page.includes(`<b>${name[lang]}</b><p>${effect[lang]}</p>`))
          const button = page.match(new RegExp(`<button data-make="${id}"[^>]*>`))?.[0]
          assert.ok(button?.includes(`data-grade="${grade}" data-part="${material}" data-base="${host}"`))
          assert.doesNotMatch(button, /disabled/)
          const [a, b] = lang ? [material, host] : [host, material]
          const row = pick(a, b)
          for (const choice of [row, pick(b, a)]) {
            assert.equal(choice.action, 'craft')
            assert.equal(choice.project, id)
            assert.equal(choice.fit, grade)
            assert.equal(choice.result, name[lang])
            assert.equal(choice.effect, effect[lang])
            assert.match(choice.effect, lang ? /[A-Za-z]/ : /[А-Яа-яЁё]/)
            assert.doesNotMatch(choice.effect, /%/)
          }
          assert.ok(join(a, row))
          assert.equal(join(a, row), false)
          const saved = load()
          assert.equal(saved.craftGrade(id), grade)
          const art = craftArt(id, grade)
          assert.match(art, /^<svg /)
          assert.ok(craftBook(s, saved, () => '').includes(art))
          assert.equal(receiverName(s, id, saved), name[lang])
          assert.deepEqual(saved.rests(), grade === 1 ? [extra] : [])
          assert.deepEqual(reserved(), grade === 1 ? [extra] : undefined)
          assert.equal(saved.portions('tetrad'), base === 'tetrad' ? 11 : 0)
          assert.equal(s.sticks, base === 'sticks' ? 0 : 1)
          const status = () => pocketMirror({ s, bag: saved, slot: 0, icon: shape => { assert.ok(shape); return '' }, used: 0 })
          if (id === 'cleats') {
            s.cleatsGrade = 0
            assert.ok(!status().includes(effect[lang]))
            s.cleatsGrade = grade
          }
          assert.ok(status().includes(effect[lang]))
        }
        assert.ok(!craftBook(s, bag, () => '').includes(`data-make="${id}"`))
      }
    })
  }
}

test('Explore cannot reserve or craft the creel even with all three ingredients', () => {
  const { s, bag, pick } = kit('explore', 1, { crafts: { roll: 2 }, food: { [jar]: 1, [carton]: 1 } })
  assert.doesNotMatch(craftBook(s, bag, () => ''), /data-project="creel"/)
  assert.equal(bag.pinProject('creel', true), false)
  assert.equal(pick('sticks', jar)?.action, undefined)
  assert.equal(pick(jar, 'sticks')?.action, undefined)
  assert.equal(bag.craft('creel', 1, jar, 'sticks'), false)
  assert.equal(s.sticks, 1)
  assert.equal(bag.portions(jar), 1)
})

test('the recipe box needs the selected empty tin even if another tin is available', () => {
  const { bag, pick, join, load } = kit('explore')
  const second = remainder('goroshek')
  for (const id of ['sgush', tin, second, packet]) bag.buyFood(id)
  const full = bag.portions('sgush')
  assert.equal(pick('sgush', packet)?.action, undefined)
  const row = pick(packet, second)
  assert.equal(row.project, 'cookbook')
  assert.ok(bag.eatFood(second))
  assert.equal(join(packet, row), false)
  assert.equal(bag.portions(tin), 1)
  assert.ok(join(tin, pick(tin, packet)))
  assert.deepEqual(load().rests(), [])
  assert.equal(load().portions('sgush'), full)
})

test('the bite indicator accepts each empty cup and only consumes the selected one', () => {
  for (const food of ['smetana', 'chudo', 'rastishka', 'yantar', 'viola', 'ikorka']) {
    const { bag, pick, join, load } = kit('explore')
    const chosen = remainder(food), other = chosen === cup ? remainder('chudo') : cup
    for (const item of [food, other, chosen]) bag.buyFood(item)
    const full = bag.portions(food)
    assert.equal(pick('sticks', food)?.action, undefined)
    assert.ok(join('sticks', pick('sticks', chosen)))
    const saved = load()
    assert.deepEqual(saved.rests(), [other])
    assert.equal(saved.portions(food), full)
  }
})
