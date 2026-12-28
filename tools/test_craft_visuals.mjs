import assert from 'node:assert/strict'
import test from 'node:test'
import { bagArt } from '../src/bagArt.js'
import { recipes } from '../src/cookPlan.js'
import { craftArt } from '../src/craftArt.js'
import { craftResult, flaskView, rollView } from '../src/craftBook.js'
import { craftBenefit } from '../src/craftBenefits.js'
import { materialArt } from '../src/craftMaterials.js'
import { projects } from '../src/craftPlan.js'
import { creelView, moneyBook } from '../src/craftJournal.js'
import { fishIds } from '../src/fishPlan.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { recipeBox } from '../src/recipeBox.js'
import { english, toggleLanguage } from '../src/language.js'

test('both grades have a short benefit and reusable illustrations for both ingredients', t => {
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  for (const en of [false, true]) {
    if (english !== en) toggleLanguage()
    for (const [id, steps] of Object.entries(projects)) {
      for (const [index, step] of steps.entries()) {
        const label = craftBenefit(id, index + 1)
        assert.match(label, en ? /[a-z]/i : /[а-яё]/i)
        assert.ok(label.length <= 30, label)
        const result = craftResult(id, index + 1, () => '')
        assert.ok(result.includes(step.name[+en]))
        const assembly = materialArt(step.base) + materialArt(step.material) + craftArt(id, index + 1)
        assert.ok(result.includes(assembly), `${id} should show the grade just made`)
        for (const kind of [step.base, step.material]) {
          const image = materialArt(kind)
          assert.match(image, /^<svg [^>]*class="(materialArt|craftArt)"/, kind)
          assert.match(image, /aria-hidden="true"/)
          assert.doesNotMatch(image, /\bid=|undefined/)
        }
      }
    }
  }
})

test('every kitchen choice has an illustration and each dish and fish is visually distinct', () => {
  const dishes = new Set()
  for (const id of [...fishIds, ...[...recipes.values()].flatMap(({ dish, goods }) => [dish, ...goods])]) {
    const image = bagArt({ id })
    assert.match(image, /^<svg [^>]*class="bagArt"/, id)
    assert.match(image, /aria-hidden="true"/)
    assert.doesNotMatch(image, /\bid=|undefined|NaN/)
    if (recipes.has(id)) dishes.add(image)
  }
  assert.equal(dishes.size, recipes.size)
  assert.equal(new Set(fishIds.map(id => bagArt({ id }))).size, fishIds.length)
})

test('the illustrated journals reflect real servings, pinned materials, flask charges and the chosen catch', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const save = {
    crafts: { cookbook: 2, ledger: 2, roll: 2, flask: 2, creel: 2 },
    recipes: ['wraps'], partPins: ['wraps'], flask: { kind: 'hot', left: 1 },
    food: { slon: 2, 'rest-buratino': 2, 'rest-prosto': 1, shchuka: 1, plotva: 1, okun: 1 },
  }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(save), setItem() {} }), null)
  const empty = () => ''
  const box = recipeBox(bag, empty, empty)
  assert.equal(box.match(/<details data-recipe=/g).length, recipes.size)
  assert.ok(box.includes(bagArt({ id: 'slon' })))
  assert.match(box, /× 2<\/li>/)
  const flask = flaskView({ mode: 'walk' }, bag, empty)
  assert.match(flask, /canteen heated/)
  assert.equal(flask.match(/class="filled"/g).length, 1)
  assert.equal(rollView(bag, empty).match(/class="keptPart"/g).length, 2)
  assert.ok(moneyBook(bag, empty, empty, true).includes(materialArt('bottle') + '×1'))
  const catchList = creelView(bag, empty, empty, true, ['okun', 'plotva', 'shchuka'])
  assert.equal(catchList.match(/data-catch=/g).length, 3)
  assert.match(catchList, /data-sell-fish="220" >/)
})
