import assert from 'node:assert/strict'
import test from 'node:test'
import { ArrowRight } from 'lucide'
import { itemPicture } from '../src/craftMaterials.js'
import { controlSheet } from '../src/controls.js'
import { gameGuide } from '../src/gameGuide.js'
import { toggleLanguage } from '../src/language.js'
import { oldNames } from '../src/screenPlan.js'
import { barPose, gesturePicture, thumbAction } from '../src/walkPictures.js'
import { walkPrompt, cookingPrompt, firePrompt, freightPrompt } from '../src/walkPrompt.js'

test('a steady action keeps its picture and a different item changes it even under the same verb', () => {
  let picture, words, paints = 0
  const show = walkPrompt({
    set innerHTML(value) { picture = value; paints++ },
    append(name) { words = name },
  }, () => 'generic')
  const name = 'Give · Alex <3'
  show(name, null, { item: 'bely' })
  assert.match(picture, /bagArt/)
  assert.ok(!picture.includes('Alex'))
  assert.equal(words, name)
  const first = picture
  show(name, null, { item: 'bely' })
  assert.equal(paints, 1)
  show(name, null, { item: 'lisichka' })
  assert.equal(paints, 2)
  assert.notEqual(first, picture)
  show('Open door', null)
  assert.equal(picture, '')
  show('Take', 'hand', { item: 'unknown' })
  assert.equal(picture, 'generic')
})

test('preparation, completion and missing ingredients have separate signs', () => {
  const dish = 'home-mushrooms'
  const cook = cookingPrompt({ dish, from: 'lisichka' })
  assert.equal(cook.item, 'lisichka')
  assert.equal(cook.result, dish)
  assert.ok(cookingPrompt({ dish, ready: true }).mark)
  assert.equal(cookingPrompt({ dish, missing: true }).mark, undefined)
  const offer = { act: 'skewer', id: 'fire-fish' }
  const fire = firePrompt(offer, 'okun')
  assert.equal(fire.item, 'okun')
  const label = { append() {} }
  const show = walkPrompt(label, symbol => symbol === ArrowRight ? '→' : '?')
  show('Skewer', null, fire)
  assert.equal(label.innerHTML, itemPicture('okun') + '→' + gesturePicture('skewer'))
  show('Skewer', null, firePrompt(offer, 'lisichka'))
  assert.equal(label.innerHTML, gesturePicture('skewer'))
  assert.notEqual(firePrompt({ act: 'dig' }).mark, firePrompt({ act: 'bury' }).mark)
})

test('freight wagons, calling, boarding, leaving and the lever are distinct', () => {
  const outward = freightPrompt({ act: 'board', what: 1 })
  const back = freightPrompt({ act: 'board', what: -1 })
  assert.notEqual(gesturePicture(outward.pose), gesturePicture(back.pose))
  const directions = [outward, back, freightPrompt({ act: 'down', what: 1 }), freightPrompt({ act: 'ring', what: 1 })]
  assert.equal(new Set(directions.map(cue => cue.mark)).size, 4)
  assert.equal(freightPrompt({ act: 'print', what: 'lever' }).pose, 'lever')
})

test('each thumb action keeps its local verb beside a different pose', t => {
  const poses = 'jump leap crouch stand dive surface fast free pull rung release throw place'.split(' ')
  assert.equal(new Set(poses.map(gesturePicture)).size, poses.length)
  const button = { dataset: {}, classList: { toggle() {} }, append(label) { this.textContent = label } }
  thumbAction(button, 'jump')
  assert.equal(button.textContent, 'Прыжок')
  const ladder = { rung: { end: false } }
  thumbAction(button, barPose(ladder))
  assert.equal(button.textContent, 'Дальше')
  toggleLanguage()
  t.after(toggleLanguage)
  thumbAction(button, 'jump')
  assert.equal(button.textContent, 'Jump')
  thumbAction(button, barPose({}))
  assert.equal(button.textContent, 'Pull up')
  thumbAction(button, barPose(ladder))
  assert.equal(button.textContent, 'Next rung')
  ladder.rung.end = true
  thumbAction(button, barPose(ladder))
  assert.equal(button.textContent, 'Let go')
  assert.match(button.innerHTML, /aria-hidden="true"/)
})

test('Things to try opens the relevant pictured activity and keeps the other notes folded', () => {
  for (const touch of [true, false]) {
    const sheet = controlSheet({ icon: () => '', mode: 'walk', touch, tale: true, mapped: false, activity: 'climb' })
    assert.match(sheet, /data-activity="climb" aria-pressed="true"/)
    assert.equal(sheet.match(/data-activity=/g).length, 9)
    assert.equal(sheet.match(/<li>/g).length, 45)
    assert.equal(sheet.match(/<section [^>]+ hidden>/g).length, 8)
    assert.match(sheet, /class="controlDemo"/)
    if (touch) {
      assert.doesNotMatch(sheet, /<kbd>|Shift|WASD|gestureKeys/)
      assert.equal(sheet.match(/<dt><button type="button" class="controlDemo"/g).length, 5)
    } else assert.match(sheet, /gestureKeys/)
  }
})

test('Outdoors explains pushing the bicycle with the active controls in both languages', t => {
  const push = opts => {
    const sheet = controlSheet({ icon: () => '', mode: 'walk', activity: 'roam', ...opts })
    const outdoors = sheet.match(/<section id="tips-roam"[^>]*>(.*?)<\/section>/s)[1]
    const tips = [...outdoors.matchAll(/<li>(.*?)<\/li>/gs)].map(m => m[1])
    const matches = tips.filter(note => /Вести велосипед рядом|Push bicycle/.test(note))
    assert.equal(matches.length, 1)
    return matches[0]
  }
  const stick = [{ touch: true }, { pad: true, activePad: true }]
  assert.match(push({}), /Зажмите E.*Вести велосипед рядом.*W\/S.*A\/D/)
  for (const opts of stick) assert.match(push(opts), /кнопку действия.*Вести велосипед рядом.*стиком/)
  toggleLanguage()
  t.after(toggleLanguage)
  assert.match(push({ pad: true }), /Hold E.*Push bicycle.*W\/S.*A\/D/)
  for (const opts of stick) assert.match(push(opts), /action button.*Push bicycle.*stick/)
})

test('each ride and the basketball hoop have a distinct prompt and playground help follows the input', t => {
  const art = ['swing', 'seesaw', 'roundabout', 'slide', 'hoop'].map(gesturePicture)
  assert.equal(new Set(art).size, 5)
  for (const image of art) assert.match(image, /class="walkPicture"/)
  const topic = opts => {
    const sheet = controlSheet({ icon: () => '', mode: 'walk', activity: 'play', ...opts })
    assert.match(sheet, /data-activity="play" aria-pressed="true"/)
    const tips = sheet.match(/<section id="tips-play"[^>]*>(.*?)<\/section>/s)[1]
    assert.match(tips, /demo-swing/)
    return tips
  }
  assert.match(topic({}), /четвером.*воздушный шарик/)
  toggleLanguage()
  t.after(toggleLanguage)
  assert.match(topic({}), /<kbd>W<\/kbd>.*A\/D to spin/)
  for (const hints of [topic({ touch: true }), topic({ pad: true, activePad: true })]) {
    assert.match(hints, /Stick up.*four riders.*hoop.*balloon.*empty hands.*letter blocks/)
    assert.doesNotMatch(hints, /<kbd>|A\/D/)
  }
})

test('each study game has its own action, task and destination drawing', () => {
  const strips = oldNames.map(gameGuide)
  assert.equal(new Set(strips).size, oldNames.length)
  for (const strip of strips) {
    assert.match(strip, /aria-hidden="true"/)
    assert.doesNotMatch(strip, /undefined|NaN|<text/)
  }
})
