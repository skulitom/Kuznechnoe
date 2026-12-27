import assert from 'node:assert/strict'
import test from 'node:test'
import { craftArt } from '../src/craftArt.js'
import { craftResult } from '../src/craftBook.js'
import { craftBenefit } from '../src/craftBenefits.js'
import { materialArt } from '../src/craftMaterials.js'
import { projects } from '../src/craftPlan.js'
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
