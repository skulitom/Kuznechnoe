import assert from 'node:assert/strict'
import test from 'node:test'
import { foodIds } from '../src/foodPlan.js'
import { mouthful } from '../src/foragePlan.js'
import { foodBonus, foodRecovery, instantRecovery, recoveryNote } from '../src/provisions.js'

test('only edible items heal, and every portion advertises the immediate and walking amounts', () => {
  for (const id of [...foodIds, ...Object.keys(mouthful), 'unknown']) {
    const reserve = foodRecovery(id), now = instantRecovery(id), hint = recoveryNote(id)
    if (!reserve) {
      assert.equal(now, 0, id)
      assert.equal(foodBonus(id), undefined, id)
      assert.equal(hint, undefined, id)
      continue
    }
    assert.equal(now, reserve === 60 ? 12 : 4, id)
    assert.ok(hint[0].includes(`${reserve} ед. здоровья`) && hint[0].includes(`${now} сразу`), id)
    assert.ok(hint[1].includes(`${reserve} HP while walking`) && hint[1].includes(`+${now} HP now`), id)
  }
})

test('hints include special effects alongside any warmth or cooling from the same portion', () => {
  for (const [id, effect, ru, en] of [
    ['alenka', 'haste', /Ускорение/, /Haste/],
    ['home-pelmeni', 'tank', /Танк.*Сильные руки/, /Tank.*Strong Arms/],
    ['uha', 'strongArms', /Сильные руки.*30%/, /Strong Arms.*30%/],
    ['blueberries', 'nightVision', /Ночное зрение/, /Night Vision/],
    ['travyanoy', 'nightVision', /Ночное зрение.*жажду/, /Night Vision.*dehydration/],
    ['berries', 'lightfoot', /Лёгкий шаг/, /Lightfoot/],
    ['lingonberries', 'infected', /Инфекция/, /infection/],
    ['juice-mors', 'infected', /Инфекция.*ожоги/, /infection.*burns/],
    ['borjomi', 'poisoned', /отравление.*ожоги/, /poisoning.*burns/],
    ['steklo', 'brokenBone', /Перелом/, /broken bone/],
    ['gematogen', 'bleeding', /Вдвое/, /Halves/],
    ['thermos', undefined, /отогреться/, /frozen/],
  ]) {
    assert.equal(foodBonus(id), effect, id)
    const hint = recoveryNote(id)
    assert.match(hint[0], ru, id)
    assert.match(hint[1], en, id)
  }
})
