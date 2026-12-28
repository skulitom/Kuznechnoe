import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { app, newPage, page, status, Tag } from './smallPage.mjs'

const { toggleLanguage } = await import('../src/language.js')
const { talking } = await import('../src/talk.js')

const field = () => page.activeElement
// A walk along z with friends in front, `up` metres higher than this player.
function walk(...friends) {
  return walkWithSight(() => ({ distance: Infinity }), ...friends)
}
function walkWithSight(sight, ...friends) {
  const others = friends.map(([slot, z = -9, up = 0]) => ({ slot, x: 0, y: up, z })), all = [...others]
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, fov: 73, bob: 0, crouch: 0, weather: 'clear' }, tags = new Map(), sent = [], count = { let: 0, lock: 0, drawn: 0 }
  newPage()
  const hud = new Tag('div')
  Object.assign(hud, { id: 'walkFriend', box: [32, 16, 300, 62] })
  app.append(hud)
  const tagOf = slot => {
    const p = all.find(o => o.slot === slot)
    if (!tags.has(slot)) tags.set(slot, { said: [], raised: 0, size: { width: 0, height: 34 }, say(list) {
      this.said = list
      if (list.length) this.size = { width: 160, height: 34 + 20 * list.length + 20 }
    }, raise(pixels) { this.raised = pixels } })
    return Object.assign(tags.get(slot), { at: { x: p.x, y: p.y + 2.2, z: p.z }, face: { x: p.x, y: p.y + 1.7, z: p.z } })
  }
  const talk = talking({ s, modal: { open: false }, hud, icon: () => '', sight, others, nameOf: slot => 'Friend' + slot, number: slot => `<i>${slot + 1}</i>`, tagOf,
    me: () => 0, send: text => sent.push(text), sound() {}, letGo: () => count.let++, lockMouse: () => count.lock++, invalidate: () => count.drawn++, connected: () => !s.cut, subtitleScale: () => s.scale ?? 1, chatCovered: () => s.menu })
  talk.mount()
  const heard = app.querySelector('#heard')
  const key = (k, code = 'Key' + k.toUpperCase(), more) => {
    const target = field(), e = target.fire('keydown', { key: k === 'enter' ? 'Enter' : k === 'escape' ? 'Escape' : k, code, repeat: false, ...more })
    // What the field keeps for itself never reaches the game.
    return e.stopped ? 'field' : window.fire('keydown', { target, ...more }).stopped ? 'nobody' : talk.key({ code, target, repeat: false, ...more }, k) ? 'talk' : 'game'
  }
  const go = (seconds, eye = { x: 0, y: 0, z: 0 }) => { for (let t = 0; t < seconds - .01; t += .05) talk.step(.05, eye) }
  return {
    s, talk, others, tagOf, sent, count, hud, heard, key, go,
    say: (slot, text) => talk.receive(text, slot),
    // What can be read at the top of the screen.
    lines: () => heard.children.filter(line => !line.classList.contains('over')).map(line => line.children.at(-1).textContent),
    under: () => parseFloat(heard.style['--under']),
  }
}

test('the reading preference extends both overhead speech and offscreen messages without slowing typing controls', () => {
  const { s, say, go, lines, tagOf, key, talk } = walk([1], [2, 9])
  s.scale = 2
  say(1, 'Рядом')
  say(2, 'Далеко')
  go(.5)
  key('u')
  go(9.5)
  assert.equal(talk.state().open, '')
  assert.deepEqual(tagOf(1).said, ['Рядом'])
  assert.deepEqual(lines(), ['Далеко'])
  go(1.2)
  assert.deepEqual(tagOf(1).said, [])
  assert.deepEqual(lines(), [])
})

test('on small screens make room for chat, including the phrase list, until the last visible line expires', t => {
  const [width, height] = [innerWidth, innerHeight]
  t.after(() => {
    globalThis.innerWidth = width
    globalThis.innerHeight = height
    app.classList.remove('readingChat')
  })
  const { s, say, go, lines, key, heard, under } = walk([1, 30])
  const reading = () => app.classList.contains('readingChat')
  globalThis.innerWidth = 360
  globalThis.innerHeight = 640
  key('u')
  assert.ok(reading())
  key('u')
  assert.ok(!reading())
  status.hidden = false
  status.box = [40, 170, 280, 220]
  heard.box = [16, 70, 300, 98]
  say(1, 'Пойдём!')
  assert.ok(reading())
  assert.equal(under(), 68, 'the hidden status should leave room below the friends')
  go(2)
  s.menu = true
  go(20)
  assert.deepEqual(lines(), ['Пойдём!'])
  s.menu = false
  globalThis.innerWidth = width
  globalThis.innerHeight = height
  window.fire('resize')
  assert.ok(!reading())
  globalThis.innerWidth = 844
  globalThis.innerHeight = 390
  window.fire('resize')
  assert.ok(reading())
  go(4)
  assert.ok(!reading())
  assert.deepEqual(lines(), [])
})

test('U and a digit call a phrase, and the digits are for things again afterwards', () => {
  const { key, sent, talk, go, lines } = walk([1])
  assert.equal(key('1', 'Digit1'), 'game')
  assert.equal(key('t'), 'game', 'the watch still works with friends')
  assert.equal(key('u'), 'talk')
  assert.equal(talk.state().open, 'list')
  assert.equal(key('w'), 'game', 'one walks on meanwhile')
  assert.equal(key('3', 'Digit3'), 'talk')
  assert.deepEqual(sent, ['/look Смотри!'])
  assert.equal(talk.state().open, '')
  assert.equal(key('3', 'Digit3'), 'game')
  go(.1)
  assert.deepEqual(lines(), ['Смотри!'], 'one sees that it went out')
  key('u')
  go(8)
  assert.equal(key('2', 'Digit2', { repeat: true }), 'talk')
  go(2)
  assert.equal(talk.state().open, '', 'a list that nobody uses goes away')
  assert.equal(sent.length, 1)
})

test('no key of the game acts while somebody writes, and Escape gives the mouse back', () => {
  const { key, sent, talk, count } = walk([1])
  page.pointerLockElement = {}
  assert.equal(key('enter', 'Enter'), 'talk')
  assert.ok(talk.typing && field().tagName === 'INPUT')
  assert.equal(count.let, 1, 'whoever was running stops')
  for (const [k, code] of [['w'], ['h'], ['1', 'Digit1'], ['t'], ['u'], [' ', 'Space'], ['e']]) assert.equal(key(k, code), 'field', k)
  field().value = ' /Я на  скале! '
  field().parentNode.fire('submit')
  assert.deepEqual(sent, ['Я на скале!'])
  assert.ok(!talk.typing && field() === page.body && field().value === '')
  // The browser takes this Escape for itself and only lets go of the mouse.
  key('enter', 'Enter')
  page.pointerLockElement = null
  page.fire('pointerlockchange')
  assert.ok(!talk.typing)
  assert.equal(count.lock, 1)
  assert.equal(key('w'), 'game')
})

test('with the interface hidden, talking brings it back instead of taking keys unseen', () => {
  for (const [k, code, what] of [['u', 'KeyU', 'list'], ['enter', 'Enter', 'field']]) {
    const { key, talk, count, go } = walk([1])
    page.body.classList.add('clean')
    assert.equal(key(k, code), 'talk')
    go(.1)
    assert.equal(talk.state().open, what)
    assert.ok(!page.body.classList.contains('clean') && count.drawn, k)
    assert.equal(field().tagName, what === 'field' ? 'INPUT' : 'BODY', 'the field really takes the letters')
    // Hidden again with the list open.
    page.body.classList.add('clean')
    go(.1)
    assert.equal(talk.state().open, '')
    assert.ok(page.body.classList.contains('clean'), 'closing does not bring it back')
    assert.equal(key('2', 'Digit2'), what === 'list' ? 'game' : 'nobody')
  }
})

test('nobody else on the walk: the last words stay to be read, and no letter moves the game', () => {
  const { key, talk, others, say, go, lines } = walk([1])
  key('enter', 'Enter')
  say(1, 'Мне пора, до завтра!')
  go(.5)
  // Their page is closed. The arrows go, and the field with them.
  others.length = 0
  go(.1)
  assert.deepEqual(lines(), ['Мне пора, до завтра!'])
  assert.ok(!talk.typing)
  for (const k of ['h', 'm', 'w']) assert.equal(key(k), 'nobody', 'still on the way to the field')
  assert.equal(key('w', 'KeyW', { repeat: true }), 'nobody')
  assert.ok(!window.fire('keydown', { target: new Tag('input') }).stopped, 'any other field takes its letters')
  go(1)
  assert.equal(key('w'), 'game')
  go(8)
  assert.deepEqual(lines(), [], 'and then it is quiet')
})

test('words over a head take no line away from somebody out of sight', () => {
  const { say, go, lines, tagOf } = walk([1, -9], [2, 30], [3, 34])
  say(2, 'Где вы?')
  for (const words of ['Иди сюда!', 'Смотри!', 'Тут белка']) {
    say(1, words)
    go(.2)
  }
  assert.deepEqual(tagOf(1).said, ['Смотри!', 'Тут белка'])
  assert.deepEqual(lines(), ['Где вы?'])
  for (const words of ['раз', 'два', 'три']) say(3, words)
  go(.1)
  assert.deepEqual(lines(), ['раз', 'два', 'три'], 'three lines at the most')
})

test('a slow sightline is shared between frames and new words from the same friend', async () => {
  const reads = []
  const { say, go, lines, tagOf } = walkWithSight(() => ({ distance: new Promise(resolve => reads.push(resolve)) }), [1])
  say(1, 'Сюда!')
  go(.4)
  say(1, 'Смотри!')
  go(.4)
  assert.deepEqual(lines(), ['Сюда!', 'Смотри!'])
  assert.equal(reads.length, 1)
  reads[0](Infinity)
  await Promise.resolve()
  go(.2)
  assert.deepEqual(tagOf(1).said, ['Сюда!', 'Смотри!'])
  assert.equal(reads.length, 1, 'measuring the words does not draw another picture')
  go(.6)
  assert.equal(reads.length, 2)
  assert.deepEqual(lines(), [], 'keep the last answer while checking again')
  reads[1](2)
  await Promise.resolve()
  go(.4)
  assert.deepEqual(lines(), ['Сюда!', 'Смотри!'])
})

test('a late answer cannot put words over a new friend with the same number', async () => {
  const reads = []
  const { say, go, others, tagOf } = walkWithSight(() => ({ distance: new Promise((resolve, reject) => reads.push({ resolve, reject })) }), [1])
  say(1, 'Пока!')
  go(.1)
  const left = others.pop()
  go(.1)
  others.push({ ...left })
  say(1, 'Привет!')
  go(.1)
  reads[0].resolve(Infinity)
  await Promise.resolve()
  go(.4)
  assert.deepEqual(tagOf(1).said, [])
  reads[1].reject(new Error('lost context'))
  await Promise.resolve()
  go(.7)
  assert.equal(reads.length, 3)
  reads[2].resolve(Infinity)
  await Promise.resolve()
  go(.2)
  assert.deepEqual(tagOf(1).said, ['Привет!'])
})

test('words left at the top stop asking for depth', async () => {
  let reads = 0
  function sight() {
    reads++
    return { distance: Promise.resolve(Infinity) }
  }
  const { say, go, lines, hud } = walkWithSight(sight, [1, -9, 3.6])
  hud.box = [500, 20, 780, 75]
  say(1, 'Высоко!')
  go(.1)
  await Promise.resolve()
  go(1.2)
  assert.deepEqual(lines(), ['Высоко!'])
  assert.equal(reads, 1)
})

test('words that would hang behind the interface are at the top', () => {
  const ahead = walk([1])
  ahead.say(1, 'Сюда!')
  ahead.go(1)
  assert.deepEqual([ahead.tagOf(1).said, ahead.lines()], [['Сюда!'], []])

  // Up on a rock, right behind the buttons.
  const above = walk([1, -9, 3.6])
  above.hud.box = [500, 20, 780, 75]
  above.say(1, 'Отсюда видно озеро')
  above.go(1)
  assert.deepEqual([above.tagOf(1).said, above.lines()], [[], ['Отсюда видно озеро']])
  // They do not jump back over the head while somebody reads them, and the next words are looked at anew.
  above.hud.box = null
  above.go(2)
  assert.deepEqual(above.lines(), ['Отсюда видно озеро'])
  above.say(1, 'Лезьте!')
  above.go(1)
  assert.deepEqual([above.tagOf(1).said, above.lines()], [['Отсюда видно озеро', 'Лезьте!'], []])

  // So are those behind what somebody else says.
  const two = walk([1, -9, 3.6], [2, 30])
  two.heard.box = [410, 34, 870, 120]
  two.say(2, 'Где вы?')
  two.say(1, 'Наверху')
  two.go(1)
  assert.deepEqual(two.lines(), ['Где вы?', 'Наверху'])
})

test('the lines stay clear of the arrows, of the list and of what the game says', () => {
  const { say, go, hud, heard, under, key } = walk([1, 30], [2, 34])
  heard.box = [410, 34, 870, 90]
  say(1, 'Где вы?')
  go(.1)
  assert.equal(under(), 34)
  hud.box = [32, 16, 532, 62]
  say(2, 'Мы у магазина')
  assert.equal(under(), 68)
  status.hidden = false
  status.box = [410, 34, 870, 76]
  hud.querySelector('#talkPanel').box = [33, 67, 420, 385]
  key('u')
  assert.equal(under(), 391)
  key('u')
  assert.equal(under(), 82)
})

test('while the connection is gone, words stay in the field, which shakes its head', () => {
  const { s, key, sent, talk, lines } = walk([1]), shaken = () => app.querySelectorAll('.nudged').length
  s.cut = true
  key('u')
  key('3', 'Digit3')
  assert.equal(shaken(), 1, 'the list')
  key('enter')
  field().value = 'где вы?'
  field().parentNode.onsubmit({ preventDefault() {} })
  assert.deepEqual([sent, lines(), shaken(), talk.state().open, field().value], [[], [], 2, 'field', 'где вы?'])
  s.cut = false
  field().parentNode.onsubmit({ preventDefault() {} })
  assert.deepEqual([sent.length, talk.state().open], [1, ''])
})

test('what a friend sends is only ever text, in lines that no flood can fill', () => {
  const { say, go, heard, talk } = walk([1, 30])
  say(1, '<img src=x onerror=alert(1)>')
  assert.equal(heard.children[0].children.at(-1).own, '<img src=x onerror=alert(1)>')
  // A tab in the background takes messages and draws nothing.
  for (let i = 0; i < 300; i++) say(1, 'раз ' + i)
  assert.ok(heard.children.length < 10)
  go(.1)
  assert.equal(talk.state().lines.length, 3)
  assert.doesNotThrow(() => { for (const odd of ['', '/', '/nope', '/come', '\n']) say(1, odd) })
  say(7, 'Кто это?')
  // The page of a host goes on in the background, but nobody reads there.
  document.hidden = true
  go(20)
  assert.ok(heard.children.length > 3)
  document.hidden = false
  go(.1)
  assert.equal(talk.state().lines.length, 3)
  go(20)
  assert.equal(heard.children.length, 0)
})

test('whoever talks too fast is not heard, and sees the list shake', () => {
  const { key, sent } = walk([1])
  const call = () => {
    key('u')
    key('1', 'Digit1')
    key('escape', 'Escape')
  }
  for (let i = 0; i < 3; i++) call()
  assert.equal(app.querySelectorAll('.nudged').length, 0)
  call()
  assert.equal(sent.length, 3)
  assert.equal(app.querySelectorAll('.nudged').length, 1)
})

// The page's own keeping of friends, with somebody else's voice in place of the network.
registerHooks({
  resolve: (name, from, next) => name === './walkParty.js' && from.parentURL.endsWith('/together.js') ? { url: 'pretend:party', shortCircuit: true } : next(name, from),
  load: (url, from, next) => url === 'pretend:party' ? { format: 'module', shortCircuit: true, source: `export * from '${import.meta.resolve('../src/walkParty.js')}'; export const walkParty = hooks => globalThis.pretendParty(hooks)` } : next(url, from),
})
const { position } = await import('../src/walkParty.js')
const { together } = await import('../src/together.js')
function group() {
  newPage()
  const stands = { climbing: false, onRoof: false, surface: () => 0, giveWay: () => false }
  const person = z => ({ mode: 'walk', x: 0, z, yaw: 0, pitch: 0, fov: 73, bob: 0, crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity, season: 1, weather: 'clear', timeOfDay: 'daytime' })
  const s = person(0), told = [], modal = Object.assign(new Tag('dialog'), { close() { modal.open = false } }), net = { slot: 0, active: true, session: {}, moved() {}, say() {}, start() {}, lying() {} }
  app.append(modal, ...['tools', 'menu'].map(id => Object.assign(new Tag('div'), { id })))
  globalThis.pretendParty = hooks => Object.assign(net, { hooks })
  const friends = together({ world: { sight: () => ({ distance: Infinity }), addVisitor() {}, cats: {}, tv: {} }, s, player: stands, modal, icon: () => '<svg></svg>', tell: text => told.push(text), startHost: () => true, reduced: true,
    dialog(html, kind) {
      modal.innerHTML = html
      modal.className = kind
      modal.open = true
    },
    points: { forget() {}, arm: () => null }, invalidate() {}, heavy: () => ({ hands: () => null }), belaying: () => null, doing: () => page.hidden ? 'away' : null, onWords() {}, letGo() {}, lockMouse() {} })
  friends.mount()
  const { hooks } = net, go = () => friends.update(.05)
  return {
    friends, hooks, told, go, modal,
    open: () => page.getElementById('together').onclick(),
    come(slot, z = -9, y = 0) {
      hooks.receive(position(person(z), { ...stands, surface: () => y }), false, slot)
      go()
    },
    badge: who => app.querySelector('#company').children.find(b => typeof who === 'string' ? b.title === who : b.textContent.startsWith(who + 1)),
  }
}

test('a name stays with its owner, at the number, over the head and in what is read out', () => {
  const { friends, hooks, told, come, go, badge } = group()
  hooks.changed('connected')
  come(1)
  come(2)
  assert.deepEqual(friends.state().names, ['Игрок 2', 'Игрок 3'])
  hooks.onNamed('Маша', 1)
  hooks.onNamed('Олег', 2)
  go()
  assert.deepEqual(friends.state().names, ['Маша', 'Олег'])
  assert.equal(badge(1)['aria-label'], 'Маша')
  hooks.onWave(1)
  go()
  const disc = badge('Маша').querySelector('.playerNumber')
  assert.match(friends.state().news, /Маша машет рукой$/)
  assert.ok(disc.querySelector('svg') && !disc.textContent, 'a hand in place of the number')
  hooks.removed(1)
  assert.match(friends.state().news, /Маша уходит$/)
  assert.ok(app.querySelector('#company').children.length === 2 && disc.querySelector('svg'), 'seen off for a moment')
  assert.deepEqual(told, [])
  // Somebody else gets the number, and has said no name.
  come(1, -20, 4)
  assert.deepEqual(friends.state().names, ['Игрок 2', 'Олег'])
  assert.equal(badge(1)['aria-label'], 'Игрок 2')
  hooks.onNamed('', 2)
  assert.equal(friends.nameOf(2), 'Игрок 3', 'a name can be taken back')
})

test('nothing in the corner turns or counts while a friend walks about', () => {
  const { hooks, come, badge } = group(), look = () => [badge(1).innerHTML, badge(1).className, badge(1)['aria-label']].join('|')
  hooks.changed('connected')
  come(1)
  const still = look()
  for (const [z, y] of [[-40, 0], [25, 0], [-3, 12], [-3, -12], [-900, 30]]) {
    come(1, z, y)
    assert.equal(look(), still, z + ' m away, ' + y + ' m up')
  }
  assert.ok(!/svg|\d+ ?м/.test(still), still)
})

test('a new walk knows no names of the last one', () => {
  const { friends, hooks, told, come, open, badge, go } = group()
  hooks.changed('connected')
  come(1)
  hooks.onNamed('Маша', 1)
  hooks.changed('ended')
  open()
  page.getElementById('hostWalk').onclick()
  // This comes before the first sight of whoever it is about, and then stands at their number.
  hooks.onWays(new Map([[1, { way: 'direct', old: true }]]))
  assert.deepEqual(told, ['Ведущий завершил прогулку.'], 'nothing about them on the line')
  hooks.changed('connected')
  come(1)
  go()
  assert.match(badge(1)['aria-label'], /^Игрок 2 · старая версия/)
  assert.ok(badge(1).querySelector('.mark svg') ?? badge(1).querySelector('.mark').querySelector('svg'))
})

test('friends come and go while somebody types their own name into the list', () => {
  const { hooks, come, open, modal } = group()
  hooks.changed('connected')
  come(1)
  open()
  const field = page.getElementById('ownName')
  const rows = () => modal.querySelectorAll('.companion').map(row => {
    assert.ok(row.querySelector('.partyFace').querySelector('svg'))
    const number = row.querySelector('.playerNumber').textContent
    const name = row.contains(field) ? field.value : row.querySelector('div').textContent
    return [number, name]
  })
  field.focus()
  field.value = 'Ан'
  come(2)
  hooks.onNamed('Олег', 2)
  assert.equal(page.getElementById('ownName'), field)
  assert.deepEqual(rows(), [['1', 'Ан'], ['2', 'Игрок 2'], ['3', 'Олег']])
  assert.equal(modal.querySelector('.partyCount').textContent, 'На прогулке3 / 4')
  const seats = () => modal.querySelector('.partySeats').querySelectorAll('i').map(seat => seat.dataset.seat)
  assert.deepEqual(seats(), ['1', '2', '3', undefined])
  assert.equal(modal.querySelector('.partySeats')['aria-hidden'], 'true')
  hooks.removed(1)
  assert.deepEqual(seats(), ['1', '3', undefined, undefined])
  field.value = 'Аня <3'
  field.onkeydown({ key: 'Enter', preventDefault() {} })
  assert.deepEqual(rows(), [['1', 'Аня 3'], ['3', 'Олег']])
  assert.equal(hooks.named(), 'Аня 3')
  modal.close()
})

test('friends see who is writing, and that nobody is looking when the page is hidden', () => {
  const { friends, hooks, come, go } = group()
  hooks.changed('connected')
  come(1)
  assert.equal(friends.remember().busy, undefined)
  assert.ok(friends.talk.key({ code: 'Enter', target: page.body, repeat: false }, 'enter'))
  assert.equal(friends.remember().busy, 'phone')
  page.hidden = true
  assert.equal(friends.remember().busy, 'away')
  page.hidden = false
  // The last friend says something and goes.
  hooks.onSay('/thanks Thanks!', 1)
  hooks.changed('ended')
  go()
  assert.ok(app.querySelector('#heard').textContent.includes('Спасибо!'))
  assert.equal(friends.talk.typing, false)
})
