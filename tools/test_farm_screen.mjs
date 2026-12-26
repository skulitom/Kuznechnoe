import { test } from 'node:test'
import assert from 'node:assert/strict'
import { farmScreen } from '../src/farmScreen.js'
import { toggleLanguage } from '../src/language.js'

test('each crop has one action and cannot be tapped while growing', () => {
  const state = { plots: [0, 1, 2], harvest: 18, day: 7 }
  const ru = farmScreen(state)
  assert.match(ru, /День 7/)
  assert.match(ru, /Собрано\s*<b>18<\/b>/)
  assert.match(ru, /data-farm-close aria-label="Закрыть"/)
  assert.deepEqual([...ru.matchAll(/data-plot="(\d)"[^>]*aria-label="([^"]+)"( disabled)?>/g)]
    .map(([, index, label, disabled]) => [index, label, !!disabled]), [
    ['0', 'Морковь · Посадить', false],
    ['1', 'Капуста · Полить', false],
    ['2', 'Клубника · Растёт', true],
  ])
  toggleLanguage()
  try {
    const en = farmScreen({ ...state, plots: [1, 2, 3] })
    assert.match(en, /Day 7/)
    assert.match(en, /Harvest\s*<b>18<\/b>/)
    assert.match(en, /aria-label="Carrots · Water">/)
    assert.match(en, /aria-label="Cabbage · Growing" disabled>/)
    assert.match(en, /aria-label="Strawberries · Pick">/)
  } finally {
    toggleLanguage()
  }
})
