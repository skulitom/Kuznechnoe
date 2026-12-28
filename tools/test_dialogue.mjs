import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import test from 'node:test'
import { dialogue } from '../src/dialogue.js'
import { dialogueTakes } from '../src/dialogueTakes.js'
import { breakfastLines, grandmaLines } from '../src/grandmaLines.js'
import { english, toggleLanguage, tr } from '../src/language.js'
import { pickerLines } from '../src/pickerLines.js'
import { watchPost } from '../src/pickerPlan.js'
import { breakfastDishes } from '../src/teaPlan.js'
import { readingTime } from '../src/words.js'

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
    pickerPose: room.picker, reduced, subtitleScale: () => room.scale ?? 1,
    covered: () => room.open,
    caption(who, text) { room.who = who; room.text = text },
  })
  return { ...player, player, s, files, room, starts, stops, context, samples }
}

test('one shared sound bank has a distinct wordless take for every caption', () => {
  const lines = { ...grandmaLines, ...pickerLines }
  assert.deepEqual(Object.keys(dialogueTakes).sort(), Object.keys(lines).sort())
  assert.ok(statSync('public/audio/chatter.mp3').size > 0)
  assert.deepEqual(readdirSync('public/audio').filter(name => /^(grandma|picker)-(ru|en)\.mp3$/.test(name)), [])
  let end = 0
  for (const [key, [offset, duration]] of Object.entries(dialogueTakes)) {
    assert.ok(lines[key][0] && lines[key][1], key)
    assert.ok(offset > end && duration > .25 && duration < 3, key)
    end = offset + duration
  }
})

test('Grandma names the dish on the table in both languages and points out the folded napkin in company', async () => {
  const names = [
    ['борщ', 'borscht'], ['блины', 'pancakes'], ['фаршированные перцы', 'stuffed peppers'], ['оливье', 'Olivier salad'],
  ]
  for (let i = 0; i < 2; i++) {
    const { s, room, files, starts, speak } = visit()
    for (const [season, dish] of breakfastDishes.entries()) {
      s.tea = { dish }
      for (const [key, words] of Object.entries(breakfastLines(s.tea))) {
        speak(key)
        await ready()
        assert.equal(room.text, tr(...words))
        assert.equal(room.text.includes(names[season][i]), ['forEveryone', 'breakfast', 'plate'].includes(key))
      }
      s.tea.settings = [2, 3, null, null]
      for (const key of ['forEveryone', 'byNapkin', 'plate']) {
        speak(key)
        await ready()
        assert.match(room.text, /салфетк|napkin/)
        assert.equal(room.text.includes(names[season][i]), key !== 'byNapkin')
      }
    }
    assert.deepEqual(files, ['chatter'])
    assert.equal(starts.length, (Object.keys(breakfastLines()).length + 3) * breakfastDishes.length)
    toggleLanguage()
  }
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
  assert.deepEqual(files, ['chatter'])
  const [start, length] = dialogueTakes.greet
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
  assert.equal(room.text, grandmaLines.greet[0], 'leaving earshot stops the sound, not the subtitle')
  assert.equal(stops.length, 1)
  step(15)
  assert.equal(room.text, undefined)
})

test('both languages share one buffer with separate gestures for each character', async () => {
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
  assert.deepEqual(files, ['chatter'])
  assert.deepEqual(starts.at(-1), [10, ...dialogueTakes.pickerPair])
})

test('changing language keeps the same sound and displays the matching quest clue or saved caption', async () => {
  const { speak, room, files, starts, stop } = visit()
  for (const en of [false, true]) {
    if (en) toggleLanguage()
    for (const key of ['askKettle', 'greet', 'askHook', 'tea', 'askQuarry', 'mark']) {
      speak(key)
      await ready()
      assert.equal(room.text, tr(...grandmaLines[key]))
      assert.deepEqual(starts.at(-1), [10, ...dialogueTakes[key]])
      stop()
    }
  }
  assert.deepEqual(files, ['chatter'])
})

test('a long clue remains readable after the short sound and mouth animation finish', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { speak, room, step, context, samples, player, s } = visit()
  samples.fill(.15)
  speak('sew')
  await ready()
  step()
  assert.ok(s.grandma.speaking > 0 && player.playing)
  now = 3200
  context.currentTime += 3.2
  step(3.2)
  assert.equal(player.playing, false)
  assert.equal(s.grandma.speaking, 0)
  assert.equal(room.text, tr(...grandmaLines.sew))
  now = 6200
  step(3)
  assert.equal(room.text, tr(...grandmaLines.sew))
  step(4)
  assert.equal(room.text, undefined)
})

test('even the shortest reply has time to read, with or without audio, in both languages', async () => {
  for (const muted of [false, true]) {
    for (const pair of [grandmaLines.toast, pickerLines.pickerIce]) {
      for (let lang = 0; lang < 2; lang++) {
        const { s, speak, step, room } = visit()
        room.muted = muted
        if (pair === pickerLines.pickerIce) Object.assign(s, watchPost(s.season))
        speak(pair === grandmaLines.toast ? 'toast' : 'pickerIce')
        await ready()
        step(5)
        assert.equal(room.text, pair[lang])
        step(2)
        assert.equal(room.text, undefined)
        toggleLanguage()
      }
    }
  }
})

test('changing duration while paused stretches only the unread part of a line', () => {
  const { speak, step, room } = visit()
  room.muted = true
  speak('wave')
  step(2)
  room.open = true
  step(60)
  room.scale = 3
  room.open = false
  step(10)
  assert.equal(room.text, grandmaLines.wave[0])
  step(1)
  assert.equal(room.text, undefined)
})

test('inventory and hidden tabs spend no reading time and do not start the voice again', async t => {
  let now = 0
  t.mock.method(performance, 'now', () => now)
  const { s, speak, step, room, starts, stops, samples } = visit()
  samples.fill(.18)
  speak('askHook')
  await ready()
  step(.2)
  assert.ok(s.grandma.speaking > 0)
  room.open = true
  step(2)
  assert.equal(room.text, undefined)
  assert.equal(s.grandma.speaking, 0)
  assert.equal(stops.length, 1)
  now += 60000
  step(60)
  room.open = false
  step(.1)
  step(readingTime(grandmaLines.askHook[0]) - .4)
  assert.equal(room.text, grandmaLines.askHook[0])
  assert.equal(starts.length, 1)
  step(.2)
  assert.equal(room.text, undefined)
})

test('a one-off reply while the phone covers the view is readable after it closes, even if decode was pending', async () => {
  const { s, speak, step, room, starts } = visit()
  Object.assign(s, watchPost(s.season))
  speak('pickerCap')
  room.open = true
  await ready()
  step(20)
  room.open = false
  step(.1)
  assert.equal(room.text, pickerLines.pickerCap[0])
  room.open = true
  speak('pickerRing')
  assert.equal(room.text, undefined)
  step(20)
  room.open = false
  step(.1)
  assert.equal(room.text, pickerLines.pickerRing[0])
  assert.deepEqual(starts, [])
})

test('a covered line never follows the player into a new day or a different view', () => {
  for (const change of ['day', 'map', 'language']) {
    const { s, speak, step, room } = visit()
    s.watch = { day: 1 }
    speak('askQuarry')
    room.open = true
    step(1)
    if (change === 'day') s.watch.day++
    if (change === 'map') s.mode = 'map'
    if (change === 'language') toggleLanguage()
    step(1)
    s.mode = 'walk'
    room.open = false
    step(.2)
    assert.equal(room.text, undefined)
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

test('dialogue playback toggles, stops when hidden, and never animates a distant speaker', async () => {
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

test('muted and unavailable sounds leave readable clues and a later interaction can retry', async () => {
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
  assert.deepEqual(files, ['chatter', 'chatter'])
  assert.deepEqual(starts, [])
})

test('recent dialogue keeps interrupted replies, including the original dish in either language', async () => {
  const { player, speak, step, s, room, starts } = visit()
  room.muted = true
  s.tea = { dish: breakfastDishes[0] }
  const breakfast = breakfastLines(s.tea).breakfast
  speak('breakfast')
  s.tea.dish = breakfastDishes[1]
  speak('askKettle')
  speak('askKettle')
  speak('wave')
  Object.assign(s, watchPost(s.season))
  speak('pickerCap')
  step(30)
  assert.equal(room.text, undefined)
  for (let lang = 0; lang < 2; lang++) {
    const recent = player.recent
    assert.deepEqual(recent.map(line => line.words), [pickerLines.pickerCap[lang], grandmaLines.askKettle[lang], breakfast[lang]])
    assert.deepEqual(recent.map(line => line.who), [tr('Степан Фомич', 'Stepan Fomich'), tr('Бабушка', 'Grandma'), tr('Бабушка', 'Grandma')])
    recent.length = 0
    toggleLanguage()
  }
  await ready()
  assert.deepEqual(starts, [])
  assert.ok(!player.playing && !room.text, 'rereading never replays a scene')
  assert.deepEqual(visit().player.recent, [], 'another game has no record of the previous one')
})

test('only the last twelve actual character lines are kept, never previews or distant cues', () => {
  const { player, s, room, speak } = visit()
  s.x = 12
  speak('greet')
  room.open = true
  const button = { isConnected: true, closest: q => q === 'dialog' && room, setAttribute() {} }
  speak('askHook', button)
  speak('askHook', button)
  speak('wave')
  assert.deepEqual(player.recent, [])
  room.open = false
  s.x = 0
  const keys = Object.keys(grandmaLines).filter(key => !['wave', 'shush', 'stroke', 'gather', 'pulse'].includes(key))
  for (const key of keys) speak(key)
  assert.equal(player.recent.length, 12)
  assert.deepEqual(player.recent.map(line => line.words), keys.slice(-12).reverse().map(key => grandmaLines[key][0]))
})
