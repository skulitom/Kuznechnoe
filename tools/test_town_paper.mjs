import assert from 'node:assert/strict'
import test from 'node:test'
import { pelt } from '../src/catCoat.js'
import { hiders } from '../src/hiders.js'
import { english, toggleLanguage, tr } from '../src/language.js'
import { stripId } from '../src/paperPlan.js'
import { posters } from '../src/posterPlan.js'
import { townPaper } from '../src/townPaper.js'

const lines = svg => Array.from(svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g), m => m[1])

test('each tear-off shows its own cat and preserves the complete clue on the reverse', t => {
  const original = english
  t.after(() => { if (english !== original) toggleLanguage() })
  for (let i = 0; i < 2; i++) {
    const faces = new Set()
    for (const { name, title, called, words } of posters) {
      const { front, back } = townPaper(stripId(name))
      const { coat } = hiders.find(cat => cat.name === name)
      const { fur, dark, iris } = pelt(coat, name)
      for (const tint of [fur, dark, iris]) assert.ok(front.includes('#' + tint.toString(16)), name)
      assert.doesNotMatch(front + back, /<image|<foreignObject|undefined|NaN/)
      assert.deepEqual(lines(front), [tr(...title), tr(...called)])
      assert.equal(lines(back).join(' '), tr(...words))
      faces.add(front.replace(/<text [^>]*>[^<]+<\/text>|aria-label="[^"]*"/g, ''))
    }
    assert.equal(faces.size, posters.length)
    toggleLanguage()
  }
})

test('the retained coupon only prints the paid side until both hatches are used', () => {
  const print = hatchMask => lines(townPaper('coupons', {}, { hatchMask }).front)
  const cold = print(1), heat = print(2)
  assert.equal(cold[0], tr('ХОЛОД', 'COLD'))
  assert.equal(heat[0], tr('ЖАРА', 'HEAT'))
  assert.deepEqual(print(3), [...cold, ...heat])
})
