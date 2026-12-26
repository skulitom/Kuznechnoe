import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { dialogue } from '../src/dialogue.js'
import { dialogueTakes } from '../src/dialogueTakes.js'
import { grandmaLines } from '../src/grandmaLines.js'
import { english, toggleLanguage, tr } from '../src/language.js'
import { pickerLines } from '../src/pickerLines.js'
import { watchPost } from '../src/pickerPlan.js'

test.afterEach(() => { if (english) toggleLanguage() })
const ready = () => new Promise(resolve => setImmediate(resolve))

function visit(load, reduced = false) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, season: 1, grandma: { visible: true, x: 1, z: 0 } }
  const files = [], starts = [], stops = []
  const room = { open: false, muted: false, picker: {} }
  const context = {
    currentTime: 10,
    createGain: () => ({ gain: { setTargetAtTime() {} }, connect() {} }),
    createBufferSource: () => ({
      connect() {},
      start: (...args) => starts.push(args),
      stop: (...args) => stops.push(args),
    }),
  }
  const samples = new Float32Array(8000)
  const decoded = { sampleRate: 100, getChannelData: () => samples }
  const decode = async name => {
    files.push(name)
    if (load) await load()
    return decoded
  }
  const player = dialogue(s, decode, () => !room.muted && { context }, {
    pickerPose: room.picker, reduced,
    covered: () => room.open,
    caption(who, text) { room.who = who; room.text = text },
  })
  return { ...player, s, files, room, starts, stops, context, samples }
}

test('each recording contains ordered, separate, named takes with text in both languages', () => {
  for (const [lang, takes] of Object.entries(dialogueTakes)) {
    for (const [name, words] of [['grandma', grandmaLines], ['picker', pickerLines]]) {
      const data = readFileSync('public/audio/' + name + '-' + lang + '.mp3')
      assert.ok(data.length > 100000 && data.length < 1000000)
      let end = 0
      for (const [key, [offset, duration]] of Object.entries(takes)) {
        if (!Object.hasOwn(words, key)) continue
        assert.ok(words[key][0] && words[key][1] && duration > 1 && offset > end, key)
        end = offset + duration
      }
      assert.ok(end > 20)
    }
    for (const key of Object.keys(takes)) assert.ok(grandmaLines[key] || pickerLines[key])
    for (const key of Object.keys(pickerLines)) assert.ok(takes[key])
  }
  for (const key of Object.keys(grandmaLines)) assert.ok(dialogueTakes.en[key])
})

test('a confirmed reply supersedes a greeting, keeps the right words and moves her mouth on audio time', async () => {
  let finish
  const wait = new Promise(resolve => { finish = resolve })
  const { s, files, room, starts, stops, speak, step, context, samples } = visit(() => wait)
  speak('wave')
  speak('greet')
  speak('stroke')
  assert.equal(room.text, grandmaLines.greet[0])
  assert.equal(room.who, 'Бабушка')
  finish()
  await ready()
  assert.deepEqual(files, ['grandma-ru'])
  const [start, length] = dialogueTakes.ru.greet
  assert.deepEqual(starts, [[10, start, length]])
  samples.fill(.16, start * 100, (start + .5) * 100)
  context.currentTime += .1
  assert.ok(step())
  assert.ok(s.grandma.speaking > .7 && s.grandma.speaking <= 1)
  context.currentTime += .6
  step()
  assert.equal(s.grandma.speaking, 0)
  s.x += 10
  step()
  assert.equal(room.text, undefined)
  assert.equal(stops.length, 1)
})

test('the chosen language and character determine both the audio and subtitles', async () => {
  const { s, files, room, starts, speak, step, stop } = visit()
  toggleLanguage()
  speak('wave')
  await ready()
  assert.equal(room.text, grandmaLines.wave[1])
  stop()
  speak('wave')
  await ready()
  assert.equal(room.text, grandmaLines.hello[1])
  Object.assign(s, watchPost(s.season))
  speak('pickerCap')
  await ready()
  assert.equal(room.who, 'Stepan Fomich')
  assert.equal(room.text, pickerLines.pickerCap[1])
  toggleLanguage()
  step()
  assert.equal(room.text, undefined)
  speak('pickerPair')
  await ready()
  assert.equal(room.text, tr(...pickerLines.pickerPair))
  assert.deepEqual(files, ['grandma-en', 'picker-en', 'picker-ru'])
  assert.deepEqual(starts.at(-1), [10, ...dialogueTakes.ru.pickerPair])
})

test('the short quest directions and longer cloth readings follow the player’s language', async () => {
  for (const en of [false, true]) {
    if (en) toggleLanguage()
    const { speak, room, files, starts, stop } = visit()
    const lang = tr('ru', 'en')
    for (const [question, cloth] of [['askKettle', 'greet'], ['askHook', 'tea'], ['askQuarry', 'mark']]) {
      const key = en || question === 'askQuarry' ? question : cloth
      const before = starts.length
      speak(question)
      await ready()
      assert.equal(room.text, tr(...grandmaLines[key]))
      const take = dialogueTakes[lang][key]
      if (take) assert.deepEqual(starts.at(-1), [10, ...take])
      else assert.equal(starts.length, before)
      assert.deepEqual(files, ['grandma-' + lang])
      stop()
    }
  }
})

test('only the visible speaker moves, and reduced motion keeps both still', async () => {
  for (const reduced of [true, false]) {
    const { s, room, speak, step, samples, stop } = visit(undefined, reduced)
    samples.fill(.18)
    speak('wave')
    await ready()
    step()
    assert.equal(!!s.grandma.speaking, !reduced)
    Object.assign(s, watchPost(s.season))
    speak('pickerDevice')
    await ready()
    step()
    assert.equal(!!s.grandma.speaking, false)
    assert.equal(!!room.picker.speaking, !reduced)
    stop()
    assert.equal(!!room.picker.speaking, false)
  }
})

test('muting keeps captions, and a delayed download never starts in another room or on a map', async () => {
  for (const reason of ['map', 'sleep', 'mute', 'hidden', 'language']) {
    const { speak, step, mute, room, starts, s } = visit()
    speak('help')
    if (reason === 'map') s.mode = 'map'
    if (reason === 'sleep') s.grandma.act = 'sleep'
    if (reason === 'mute') mute()
    if (reason === 'hidden') room.open = true
    if (reason === 'language') toggleLanguage()
    await ready()
    step()
    assert.deepEqual(starts, [])
    assert.equal(!!room.text, reason === 'mute')
  }
})

test('handkerchief playback toggles, stops on turning over, and never animates a distant speaker', async () => {
  const { speak, step, mute, room, starts, s, stops } = visit()
  room.open = true
  s.grandma.visible = false
  const b = { isConnected: true, closest: q => q === 'dialog' ? room : b.hidden,
    setAttribute: (k,v) => { b[k] = v } }
  speak('greet', b)
  assert.equal(b['aria-pressed'], 'true')
  speak('greet', b)
  await ready()
  assert.equal(b['aria-pressed'], 'false')
  assert.equal(starts.length, 0)
  speak('greet', b)
  await ready()
  step()
  assert.equal(room.text, undefined)
  assert.equal(s.grandma.speaking, undefined)
  b.hidden = true
  step()
  assert.equal(stops.length, 1)
  assert.equal(b['aria-pressed'], 'false')
  b.hidden = false
  speak('tea', b)
  await ready()
  mute()
  assert.equal(stops.length, 2)
  assert.equal(b['aria-pressed'], 'false')
})

test('muted and unavailable recordings leave readable clues, with no wrong-language substitution', async () => {
  const { room, files, starts, speak } = visit(() => { throw new Error('offline') })
  room.muted = true
  speak('tea')
  assert.equal(room.text, grandmaLines.tea[0])
  assert.deepEqual(files, [])
  room.muted = false
  speak('greet')
  await ready()
  assert.equal(room.text, grandmaLines.greet[0])
  speak('mark')
  await ready()
  assert.equal(room.text, grandmaLines.mark[0])
  assert.ok(files.every(x => x === 'grandma-ru'))
  assert.deepEqual(starts, [])
})
