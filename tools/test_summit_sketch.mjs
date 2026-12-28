import assert from 'node:assert/strict'
import test from 'node:test'
import { craftArt } from '../src/craftArt.js'
import { craftBook, rollView } from '../src/craftBook.js'
import { craftStep, lensLimit } from '../src/craftPlan.js'
import { graphite, impressions } from '../src/graphite.js'
import { drawingName, pressureDrawing } from '../src/graphiteArt.js'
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
      const solve = (bag, top) => {
        if (mode === 'explore') return bag.answerSketch(top, correct(top))
        const sheet = graphite(top)
        for (const [, x, y] of impressions[top]) sheet.stroke(x, y)
        return bag.keepSketch(top, sheet)
      }
      assert.equal(bag.answerSketch(one, (correct(one) + 1) % 3), false)
      assert.equal(bag.solvedSketch(one), false)
      assert.ok(solve(bag, one))
      assert.equal(solve(bag, one), false)
      bag.nextDay()
      const second = load()
      assert.ok(second.solvedSketch(one))
      assert.equal(second.knowsRecipe(id), false)
      block(true)
      assert.equal(solve(second, two), false)
      assert.equal(second.solvedSketch(two), false)
      assert.equal(second.knowsRecipe(id), false)
      assert.deepEqual(notices, [])
      block(false)
      assert.ok(solve(second, two))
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

test('only a rubbing from this notebook with all three impressions can be filed', () => {
  const { bag, load, block } = kit('tuesday')
  assert.equal(graphite('constructor'), undefined)
  assert.ok(!bag.keepSketch('school', { count: 3 }))
  assert.ok(!bag.answerSketch('school', sketches.school.answer))
  const sheet = graphite('school')
  assert.ok(!sheet.stroke(99, NaN) && !sheet.stroke(-10, 110))
  assert.ok(sheet.stroke(52, 105) && !sheet.stroke(52, 105))
  assert.ok(sheet.stroke(283, 103))
  sheet.lift()
  assert.ok(!sheet.stroke(120, 42))
  sheet.lift()
  assert.ok(!sheet.stroke(228, 42))
  assert.equal(sheet.count, 2)
  assert.ok(!bag.keepSketch('school', sheet))
  assert.ok(sheet.stroke(120, 43))
  assert.equal(sheet.count, 3)
  assert.ok(sheet.has(1))
  assert.ok(!bag.keepSketch('okunovka', sheet))
  block(true)
  assert.ok(!bag.keepSketch('school', sheet) && !bag.solvedSketch('school'))
  block(false)
  assert.ok(bag.keepSketch('school', sheet))
  assert.ok(load().solvedSketch('school'))
  assert.ok(!load().solvedSketch('okunovka'))
  assert.ok(!kit('explore').bag.keepSketch('school', sheet))
})

test('Tuesday hides the answer lists and gives the pencil a name in both languages', t => {
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  const { bag } = kit('tuesday')
  for (const lang of [0, 1]) {
    if (english !== !!lang) toggleLanguage()
    for (const pair of Object.values(sketchPairs)) for (const top of pair) {
      const slip = sketchSlip(top, bag, true)
      assert.ok(slip.includes('data-sketch-toggle'))
      assert.ok(!slip.includes(sketches[top].question[lang]))
      assert.doesNotMatch(slip, /data-sketch-answer/)
      const page = pressureDrawing(top)
      assert.equal(page.match(/data-patch=/g).length, 3)
      assert.ok(page.includes(lang ? 'Dents in the paper' : 'Продавленные линии'))
      assert.ok(!page.includes(drawingName(top, 2)))
    }
  }
  play('explore')
})

test('the workshop and summit list have no pencil or cat leads until something turns up', () => {
  const { bag } = kit('tuesday')
  const page = () => craftBook(s, bag, icon)
  assert.doesNotMatch(page(), /data-app="summits"|data-cat-lead|class="craftHints"/)
  for (const id of Object.keys(sketches)) assert.equal(sketchLead(id, bag), '')
  const school = graphite('school')
  for (const [, x, y] of impressions.school) school.stroke(x, y)
  assert.ok(bag.keepSketch('school', school))
  assert.match(page(), /data-app="summits"/)
  assert.ok(sketchLead('school', bag) && sketchLead('okunovka', bag))
  assert.equal(sketchLead('church', bag), '')
  assert.doesNotMatch(page(), /data-cat-lead/)
  assert.ok(bag.followTishka(2))
  assert.match(page(), /data-cat-lead/)
  assert.doesNotMatch(page(), /Pawprints on the porch|на крыльце дома 4/i)
  play('explore')
})
