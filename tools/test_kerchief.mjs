import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { grandmaLines } from '../src/grandmaLines.js'
import { dialogueTakes } from '../src/dialogueTakes.js'
import { kerchiefCard, kerchiefLine } from '../src/kerchief.js'
import { toggleLanguage, tr } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { element, installPageImports } from './pageParts.mjs'

const newCloth = { met: true, days: 0 }
test('both sides play exactly the words on the cloth, leaving the narrator silent', () => {
  assert.equal(kerchiefCard(null, false, true), '')
  assert.doesNotMatch(kerchiefCard(newCloth), /data-listen/)
  for (const [changes, front, back, spare] of [
    [{}, 'greet'],
    [{ days: 1 }, 'greet', 'days'],
    [{ tea: true }, 'tea'],
    [{ mark: true, days: 2 }, 'show', 'mark'],
    [{ inside: true }, 'show', 'sew'],
    [{ tea: true, mark: true, pocket: true }, 'pocket', 'mark'],
    [{ tea: true, inside: true, pocket: true }, 'pocket', 'sew'],
    [{ tea: true, inside: true, mark: true, pocket: true }, 'spare', 'sew', true],
  ]) {
    const cloth = { ...newCloth, ...changes }
    assert.equal(kerchiefLine(cloth, false, spare), front)
    assert.equal(kerchiefLine(cloth, true, spare), back)
    for (let i = 0; i < 2; i++) {
      const html = kerchiefCard(cloth, spare, true)
      const keys = [...html.matchAll(/data-listen="(\w+)" aria-pressed="false"/g)].map(m => m[1])
      const lines = back ? [front, back] : [front]
      assert.deepEqual(keys, lines.filter(k => dialogueTakes[tr('ru', 'en')][k]))
      for (const key of lines) assert.ok(html.includes('<p>' + tr(...grandmaLines[key]) + '</p>'))
      if (!back) assert.ok(html.includes(tr('Бабушка завязывает', 'Grandma ties')))
      if (keys.length) for (const label of [tr('Слушать', 'Listen'), tr('Стоп', 'Stop'), tr('Звук выключен', 'Sound off')]) assert.ok(html.includes(label))
      toggleLanguage()
    }
  }
})

test('replay stays in the phone and passes the same button to play and stop, respecting mute', async t => {
  installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  const { makePhone } = await import('../src/phone.js')
  play('tuesday')
  const bag = pocket(() => {}, () => null, null), screen = element(), button = element()
  bag.stitch('greet')
  screen.querySelectorAll = () => []
  const modal = { querySelector: key => key === '.screen' ? screen : null,
    querySelectorAll: key => key === '[data-listen]' ? [button] : [] }
  const calls = []
  let muted = true
  const phone = makePhone({ modal, bag, s: { mode: 'walk', planted: [] }, icon: () => '', dialog() {},
    hearing: () => !muted, listen: (key, b) => calls.push([key, b]) })
  t.after(() => { phone.close(); play('explore') })
  phone.readCloth()
  assert.ok(button.disabled)
  button.dataset.listen = screen.innerHTML.match(/data-listen="(\w+)"/)[1]
  button.closest = key => key === 'button' ? button : null
  screen.onclick({ target: button })
  assert.deepEqual(calls, [])
  muted = false
  phone.readCloth()
  assert.equal(button.disabled, false)
  screen.onclick({ target: button })
  screen.onclick({ target: button })
  assert.deepEqual(calls, [['greet', button], ['greet', button]])
})
