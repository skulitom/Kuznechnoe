import assert from 'node:assert/strict'
import test from 'node:test'
import { aidSign, temperatureSign } from '../src/aidView.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { pocketMirror } from '../src/pocketMirror.js'

test.beforeEach(() => {
  play('tuesday')
  if (!english) toggleLanguage()
})
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

test('the mirror shows each timed effect, its remedy and the actual HP left on Tank', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const h = { health: 100, dressings: 2, effects: { poisoned: 6, infected: 81, brokenBone: 52, haste: 12, tank: 39 }, bonusHealth: 17 }
  const s = { mode: 'walk', arms: 1 }
  const view = () => pocketMirror({ s, bag, aid: { status: () => h, capacity: 2 }, icon: () => '', slot: 0, used: 0 })
  const html = view()
  const effects = Array.from(html.matchAll(/class="effect (\w+)" role="img" aria-label="([^"]+)" aria-description="([^"]+)"/g))
  assert.deepEqual(effects.map(([, tone, label]) => [tone, label]), [
    ['harm', 'Poisoned · 6s'], ['harm', 'Infected · 81s'], ['harm', 'Broken bone · 52s'],
    ['benefit', 'Haste · 12s'], ['benefit', 'Tank · 39s · +17 HP'],
  ])
  for (const [i, hint] of [/mineral water/i, /lingonberries/i, /kefir/i, /coffee/i, /pelmeni/i].entries())
    assert.match(effects[i][3], hint)
  assert.match(html, /100 \/ 100 \+17/)
  toggleLanguage()
  assert.match(view(), /Отравление · 6 с.+Заражение · 81 с.+Перелом · 52 с.+Ускорение · 12 с.+Танк · 39 с/)
})

test('thermal injury supersedes the matching warning and yields to an opposite hazard', () => {
  assert.equal(temperatureSign(-10)[1], 'Freezing')
  assert.equal(temperatureSign(-80)[1], 'Frozen')
  assert.equal(temperatureSign(80)[1], 'Burned')
  assert.equal(temperatureSign(0, 'cold')[1], 'Frozen')
  assert.equal(temperatureSign(0, 'cold', 'heat')[1], 'Overheating')
  assert.equal(temperatureSign(0), undefined)
})

test('the walk indicator handles temporary effects at full health and keeps the bleeding meter', t => {
  const previous = globalThis.document
  globalThis.document = { createElement: () => ({ style: {}, setAttribute(k, v) { this[k] = v } }) }
  t.after(() => {
    if (previous) globalThis.document = previous
    else delete globalThis.document
  })
  const ui = [], app = { append: (...elements) => ui.push(...elements) }
  const h = { health: 100 }, s = { mode: 'walk' }
  const refresh = aidSign(app, s, { status: () => h }, () => '<svg/>', () => {})
  const button = ui.find(el => el.id === 'firstAid')
  refresh()
  assert.ok(button.hidden)
  h.effects = { tank: 44, haste: 10 }
  h.bonusHealth = 25
  refresh()
  assert.ok(!button.hidden)
  assert.match(button.title, /Haste.*Tank/)
  assert.match(button.innerHTML, /\+25/)
  Object.assign(h, { bleeding: true, health: 82, effects: { infected: 12 }, bonusHealth: 0 })
  refresh()
  assert.match(button.title, /Bleeding cut.*Infected/)
  assert.match(button.innerHTML, /--level:82%/)
  assert.doesNotMatch(button.innerHTML, /\+25/)
  assert.doesNotMatch(button.title, /Tank/)
  Object.assign(h, { bleeding: false, health: 72, maxHealth: 90, effects: { contaminated: 56 } })
  refresh()
  assert.match(button['aria-label'], /Contaminated.*72\/90/)
  assert.match(button.innerHTML, /--level:80%/)
  h.maxHealth = 80
  refresh()
  assert.match(button['aria-label'], /72\/80/)
  assert.match(button.innerHTML, /--level:90%/)
})

test('each new hazard has its own icon, localized hover advice and no visible caption', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', arms: 1, sore: 'sting', smart: .5 }
  const h = { health: 100, dressings: 2, effects: { shocked: 7, splintered: 28, ringingEars: 4, soaked: 44 } }
  const view = () => {
    const icons = new Set()
    const html = pocketMirror({ s, bag, aid: { status: () => h, capacity: 2 },
      icon: (shape, size) => { if (size === 23) icons.add(shape); return '<svg/>' }, slot: 0, used: 0 })
    const strip = html.split('class="effectStrip">')[1].split('<span class="mirrorStats">')[0]
    assert.equal(strip.replace(/<[^>]+>/g, '').trim(), '')
    assert.ok(icons.size >= 5)
    return Array.from(strip.matchAll(/role="img" aria-label="([^"]+)" aria-description="([^"]+)"/g))
  }
  const rows = view()
  assert.deepEqual(rows.map(([, label]) => label), ['Nettle sting · 38s', 'Shocked · 7s', 'Splintered · 28s', 'Ringing ears · 4s', 'Soaked · 44s'])
  for (const [i, help] of [/plantain/, /flashlight/, /bench/, /ushanka/, /campfire/].entries()) assert.match(rows[i][2], help)
  toggleLanguage()
  assert.deepEqual(view().map(([, label]) => label), ['Ожог крапивой · 38 с', 'Удар током · 7 с', 'Раздвоение · 28 с', 'Звон в ушах · 4 с', 'Промокли · 44 с'])
})

test('new ailments have distinct icons and translated hover advice, with a single warning for burs', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', arms: 1, worn: [{}, {}] }
  const effects = { dehydrated: 44, dazed: 5, entangled: 10, contaminated: 58, disoriented: 20, feverish: 26 }
  const h = { health: 80, maxHealth: 80, dressings: 2, effects }
  const icons = new Set()
  const icon = (shape, size) => {
    if (size === 23) icons.add(shape)
    return '<svg/>'
  }
  const view = () => pocketMirror({ s, bag, aid: { status: () => h, capacity: 2 }, icon, slot: 0, used: 0 })
  const rows = () => {
    const strip = view().split('class="effectStrip">')[1].split('<span class="mirrorStats">')[0]
    assert.equal(strip.replace(/<[^>]+>/g, '').trim(), '')
    return Array.from(strip.matchAll(/role="img" aria-label="([^"]+)" aria-description="([^"]+)"/g))
  }
  const en = rows()
  assert.equal(icons.size, 6)
  assert.deepEqual(en.map(([, label]) => label), ['Dehydrated · 44s', 'Dazed · 5s', 'Entangled · 10s',
    'Contaminated · 58s', 'Disoriented · 20s', 'Feverish · 26s'])
  for (const [i, advice] of [/water/, /helmet/, /swim/, /shower/, /map/, /lingonberries/].entries())
    assert.match(en[i][2], advice)
  toggleLanguage()
  const ru = rows()
  assert.deepEqual(ru.map(([, label]) => label), ['Обезвоживание · 44 с', 'Ошеломление · 5 с', 'Запутались · 10 с',
    'Загрязнение · 58 с', 'Потеря ориентации · 20 с', 'Лихорадка · 26 с'])
  for (const [i, advice] of [/воды/, /Каска/, /искупайтесь/, /душ/, /картой/, /брусника/].entries())
    assert.match(ru[i][2], advice)
  delete effects.entangled
  assert.match(view(), /Репьи на одежде × 2/)
})

test('health uses the current maximum while arm strength and temporary HP stay independent', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', arms: .42 }
  const h = { health: 80, maxHealth: 80, dressings: 2, effects: { contaminated: 40, tank: 28 }, bonusHealth: 15 }
  const view = () => pocketMirror({ s, bag, aid: { status: () => h, capacity: 2 }, icon: () => '', slot: 0, used: 0 })
  const html = view()
  assert.match(html, /80 \/ 80 \+15/)
  assert.match(html, /<progress max="80" value="80" aria-label="Health"/)
  assert.match(html, /<progress max="100" value="42" aria-label="Arm strength"/)
  assert.doesNotMatch(html, /A snack or a cup of tea/)
  h.health = 72
  assert.match(view(), /A snack or a cup of tea/)
})

test('timed benefits have six distinct icons and localized hover descriptions without captions', () => {
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', arms: 1 }
  const effects = { strongArms: 43, nightVision: 88, lightfoot: 58, secondWind: 28, grounded: 55, attuned: 41 }
  const aid = { status: () => ({ health: 100, dressings: 2, effects }), capacity: 2 }
  function view() {
    const icons = new Set()
    const icon = (shape, size) => {
      if (size === 23) icons.add(shape)
      return '<svg/>'
    }
    const html = pocketMirror({ s, bag, aid, icon, slot: 0, used: 0 })
    const strip = html.split('class="effectStrip">')[1].split('<span class="mirrorStats">')[0]
    assert.equal(strip.replace(/<[^>]+>/g, '').trim(), '')
    assert.doesNotMatch(strip, /effect harm/)
    assert.equal(icons.size, 6)
    return Array.from(strip.matchAll(/role="img" aria-label="([^"]+)" aria-description="([^"]+)"/g))
  }
  const en = view()
  assert.deepEqual(en.map(([, label]) => label), ['Strong Arms · 43s', 'Night Vision · 88s', 'Lightfoot · 58s',
    'Second Wind · 28s', 'Grounded · 55s', 'Attuned · 41s'])
  for (const [i, advice] of [/30%/, /Blueberries/, /wildlife/, /twice/, /shocks/, /carbon paper/].entries())
    assert.match(en[i][2], advice)
  toggleLanguage()
  const ru = view()
  assert.deepEqual(ru.map(([, label]) => label), ['Сильные руки · 43 с', 'Ночное зрение · 88 с', 'Лёгкий шаг · 58 с',
    'Второе дыхание · 28 с', 'Заземление · 55 с', 'В резонансе · 41 с'])
  for (const [i, advice] of [/30%/, /Черника/, /малины/, /вдвое/, /током/, /копирки/].entries())
    assert.match(ru[i][2], advice)
})
