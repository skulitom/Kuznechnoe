import assert from 'node:assert/strict'
import test from 'node:test'
import { craftArt } from '../src/craftArt.js'
import { craftBook, rollView } from '../src/craftBook.js'
import { craftStep, lensLimit } from '../src/craftPlan.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair } from '../src/inspectCombine.js'
import { pocket } from '../src/pocket.js'
import { sketches, sketchPairs } from '../src/summitRiddles.js'
import { oldEntries, topOf } from '../src/summitPlan.js'
import { sketchLead, sketchSlip } from '../src/summitSketch.js'
import { english, toggleLanguage } from '../src/language.js'

const bottle = 'rest-buratino', tin = 'rest-sgush', foil = 'rest-alenka', pack = 'rest-kirieshki'
const tools = { fins: [bottle, pack, bottle], scope: [tin, 'rest-honey', foil], guard: [tin, foil, 'rest-smetana'] }
const icon = () => ''
const s = { mode: 'walk', planted: [] }
function kit(mode, initial = {}) {
  play(mode)
  let record = JSON.stringify(initial), blocked = false
  const notices = []
  const storage = { getItem: () => record, setItem(_, value) {
    if (blocked) throw Error('Full')
    record = value
  } }
  const load = () => pocket(undefined, () => storage, null, undefined, undefined, ids => notices.push(ids))
  const bag = load()
  const combine = { craft: (...args) => bag.craft(...args) }
  const pair = (a, b) => combineChoices(s, bag, a, combine).find(item => item.id === b)
  const join = (a, choice) => joinPair(s, bag, a, choice, combine)
  return { bag, pair, join, notices, load, block: value => { blocked = value } }
}

for (const mode of ['explore', 'tuesday']) for (const [id, [base, part, extra]] of Object.entries(tools)) {
  test(mode + ' hides ' + id + ' until a successful experiment in either order', () => {
    for (const [a, b] of [[base, part], [part, base]]) {
      const { bag, pair, join, notices, load, block } = kit(mode, { crafts: { roll: 2 } })
      for (const key of [a, b, extra]) bag.buyFood(key)
      assert.equal(load().knowsRecipe(id), false)
      assert.ok(!craftBook(s, bag, icon).includes(`data-project="${id}"`))
      assert.ok(!rollView(bag, icon).includes(`data-pin-project="${id}"`))
      assert.equal(bag.pinProject(id, true), false)
      const preview = pair(a, b)
      assert.equal(preview.action, 'experiment')
      assert.equal(preview.project, undefined)
      for (const name of craftStep(id, 1).name) assert.ok(!JSON.stringify(preview).includes(name))
      const before = bag.state()
      notices.length = 0
      block(true)
      assert.equal(join(a, preview), false)
      assert.deepEqual(bag.state(), before)
      assert.deepEqual(notices, [])
      block(false)
      assert.ok(join(a, preview))
      assert.equal(join(a, preview), false)
      assert.equal(load().craftGrade(id), 1)
      assert.ok(load().knowsRecipe(id))
      assert.ok(craftBook(s, bag, icon).includes(craftArt(id, 1)))
      assert.deepEqual(bag.rests(), [extra])
      assert.ok(bag.pinProject(id, true))
      assert.equal(pair(id, extra).action, 'craft')
      assert.ok(join(extra, pair(extra, id)))
      assert.equal(load().craftGrade(id), 2)
      assert.notEqual(craftArt(id, 1), craftArt(id, 2))
      assert.ok(craftBook(s, bag, icon).includes(craftArt(id, 2)))
      assert.deepEqual(notices, [[id]])
      assert.deepEqual(bag.rests(), [])
    }
  })

  test(mode + ' can piece together ' + id + ' from both notebooks, in either order, without parts', () => {
    for (const [one, two] of [sketchPairs[id], [...sketchPairs[id]].reverse()]) {
      const { bag, load, notices, block } = kit(mode)
      assert.ok(oldEntries[one].length)
      const correct = top => sketches[top].answer
      assert.equal(bag.answerSketch(one, (correct(one) + 1) % 3), false)
      assert.equal(bag.solvedSketch(one), false)
      assert.ok(bag.answerSketch(one, correct(one)))
      assert.equal(bag.answerSketch(one, correct(one)), false)
      bag.nextDay()
      const second = load()
      assert.ok(second.solvedSketch(one))
      assert.equal(second.knowsRecipe(id), false)
      block(true)
      assert.equal(second.answerSketch(two, correct(two)), false)
      assert.equal(second.solvedSketch(two), false)
      assert.equal(second.knowsRecipe(id), false)
      assert.deepEqual(notices, [])
      block(false)
      assert.ok(second.answerSketch(two, correct(two)))
      assert.ok(load().knowsRecipe(id))
      assert.equal(load().craftGrade(id), 0)
      assert.ok(craftBook(s, second, icon).includes(`data-project="${id}"`))
      assert.equal(second.craft(id, 1, part, base), false)
      assert.deepEqual(notices, [[id]])
      second.buyFood(base)
      second.buyFood(part)
      assert.ok(second.craft(id, 1, part, base))
      assert.deepEqual(notices.flat().filter(key => key === id), [id])
    }
  })
}

test('unmatched experiments and stale previews cost nothing, including a traded part', () => {
  const { bag, pair, join } = kit('explore')
  for (const key of [bottle, pack, foil]) bag.buyFood(key)
  const preview = pair(bottle, pack), miss = pair(bottle, foil)
  assert.equal(preview.action, miss.action)
  assert.equal(preview.effect, miss.effect)
  assert.equal(preview.result, miss.result)
  const before = bag.state()
  assert.equal(join(bottle, miss), false)
  assert.deepEqual(bag.state(), before)
  bag.eatFood(pack)
  assert.equal(join(bottle, preview), false)
  assert.equal(bag.portions(bottle), 1)
  assert.equal(bag.knowsRecipe('fins'), false)
})

test('invalid answers and forged pins do not teach hidden recipes', () => {
  const { bag } = kit('explore', { summitSketches: ['school', 'school', 'bogus'], crafts: { roll: 2 }, partPins: ['fins'] })
  assert.equal(bag.answerSketch('constructor', undefined), false)
  assert.equal(bag.answerSketch('okunovka', '2'), false)
  assert.deepEqual(bag.state().summitSketches, ['school'])
  assert.equal(bag.knowsRecipe('fins'), false)
  assert.equal(bag.partsRoll().reserved.size, 0)
  assert.deepEqual([0, 1, 2].map(lensLimit), [12, 9, 6])
})

test('the pencil marks follow the missing half and keep each design hidden in both languages', t => {
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  for (const lang of [0, 1]) {
    if (english !== !!lang) toggleLanguage()
    const { bag, load } = kit('explore')
    const page = () => craftBook(s, bag, icon)
    assert.match(page(), /data-app="summits"/)
    assert.equal(sketchSlip('cliff', bag, true), '')
    assert.equal(sketchLead('highest', bag), '')
    for (const [project, [one, two]] of Object.entries(sketchPairs)) {
      const name = craftStep(project, 1).name[lang]
      const title = topOf(two).name[lang]
      assert.ok(!page().includes(name))
      assert.ok(!sketchSlip(one, bag, false).includes(sketches[one].question[lang]))
      for (const top of [one, two]) {
        const slip = sketchSlip(top, bag, true)
        assert.ok(!slip.includes(name))
        assert.ok(slip.includes(sketches[top].question[lang]))
        assert.equal(slip.match(/data-sketch-answer=/g).length, 3)
        assert.ok(sketches[top].choices.every(choice => slip.includes(choice[lang])))
      }
      assert.ok(bag.answerSketch(one, sketches[one].answer))
      assert.ok(sketchLead(one, load()).includes(title))
      assert.ok(sketchSlip(one, load(), true).includes(title))
      assert.ok(!sketchSlip(one, bag, true).includes(name))
      assert.ok(bag.answerSketch(two, sketches[two].answer))
      assert.ok(page().includes(name))
      for (const top of [one, two]) {
        assert.equal(sketchLead(top, bag), '')
        assert.ok(sketchSlip(top, load(), true).includes(name))
      }
    }
    assert.doesNotMatch(page(), /data-app="summits"/)
    assert.match(page(), /data-cat-lead/)
    assert.ok(!page().includes(craftStep('signal', 1).name[lang]))
    bag.petCat('Tishka')
    bag.followTishka(7)
    assert.ok(bag.answerTishka('wool'))
    assert.doesNotMatch(page(), /class="craftHints"/)
  }
})
