import assert from 'node:assert/strict'
import { test } from 'node:test'
import { backButton } from '../src/backButton.js'
import { loadingBar } from '../src/loadingBar.js'
import { loadingTips, tipReader } from '../src/loadingTips.js'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { keepPlace, lastPlace } from '../src/resume.js'

// A tab with a history that behaves like the real one: moves arrive later.
function tab(state = null) {
  const target = new EventTarget(), entries = [{ state: null, hash: 'elsewhere' }, { state, hash: '' }]
  let at = 1
  const moves = []
  const browser = {
    left: false,
    location: { get hash() { return entries[at].hash } },
    history: {
      get state() { return entries[at].state },
      pushState(next) {
        entries.splice(++at, Infinity, { state: next, hash: entries[at - 1].hash })
      },
      go(by) { moves.push(by) },
    },
    addEventListener: (...args) => target.addEventListener(...args),
    // Deliver the moves the page asked for, then any made by the person.
    settle() {
      while (moves.length) browser.travel(moves.shift())
    },
    travel(by) {
      const before = entries[at].hash
      at += by
      if (at === 0) return browser.left = true
      target.dispatchEvent(new Event('popstate'))
      if (entries[at].hash !== before) target.dispatchEvent(new Event('hashchange'))
    },
    follow(hash) {
      entries.splice(++at, Infinity, { state: null, hash })
      target.dispatchEvent(new Event('popstate'))
      target.dispatchEvent(new Event('hashchange'))
    },
    get depth() { return at },
  }
  return browser
}
function game(browser, stack = []) {
  const back = backButton({ open: () => stack.length, close: () => stack.pop(), browser })
  const frame = () => {
    back.sync()
    browser.settle()
    back.sync()
  }
  frame()
  return {
    stack,
    frame,
    show(name) {
      stack.push(name)
      frame()
    },
    hide() {
      stack.pop()
      frame()
    },
    back() {
      browser.travel(-1)
      if (!browser.left) frame()
    },
  }
}

test('the town takes over Back while an invitation is still open, without a second listener closing the walk', () => {
  const browser = tab(), events = new AbortController()
  const sheets = []
  const early = backButton({ open: () => sheets.length, close: () => sheets.pop(), browser, signal: events.signal })
  sheets.push('join')
  early.sync()
  browser.travel(-1)
  assert.deepEqual(sheets, [])
  sheets.push('qr')
  early.sync()
  events.abort()
  const play = game(browser, sheets)
  play.back()
  assert.deepEqual(sheets, [])
  assert.equal(browser.left, false)
  play.show('current group')
  play.show('qr')
  play.back()
  assert.deepEqual(sheets, ['current group'])
  play.back()
  assert.deepEqual(sheets, [])
  assert.equal(browser.left, false)
})

test('Back closes one thing at a time and only then leaves the page', () => {
  const browser = tab(), play = game(browser)
  play.show('walk')
  play.show('phone')
  play.show('cats')
  play.back()
  assert.deepEqual(play.stack, ['walk', 'phone'])
  play.back()
  assert.deepEqual(play.stack, ['walk'])
  play.back()
  assert.deepEqual(play.stack, [])
  assert.equal(browser.left, false)
  play.back()
  assert.equal(browser.left, true)
})

test('closing something by hand leaves no dead Back presses behind', () => {
  const browser = tab(), play = game(browser)
  for (let i = 0; i < 5; i++) {
    play.show('menu')
    play.hide()
  }
  assert.equal(browser.depth, 2, 'five menus share one entry')
  play.show('walk')
  play.show('phone')
  play.hide()
  play.back()
  assert.deepEqual(play.stack, [])
  play.back()
  assert.equal(browser.left, true)
})

test('closing everything by hand still lets a single Back leave the page', () => {
  const browser = tab(), play = game(browser)
  play.show('walk')
  play.show('phone')
  play.hide()
  play.hide()
  play.back()
  assert.equal(browser.left, true)
})

test('Back in the very frame that opened something closes only that', () => {
  const browser = tab(), play = game(browser)
  play.show('walk')
  play.show('phone')
  play.stack.push('cats')
  play.back()
  assert.deepEqual(play.stack, ['walk', 'phone'])
  play.back()
  assert.deepEqual(play.stack, ['walk'])
  play.back()
  assert.deepEqual(play.stack, [])
  assert.equal(browser.left, false)
  play.back()
  assert.equal(browser.left, true)
})

test('an address that arrives as a window closes is not undone', () => {
  const browser = tab(), play = game(browser)
  play.show('walk')
  play.show('phone')
  play.stack.pop()
  browser.follow('#walk=1,2,3')
  play.frame()
  assert.equal(browser.location.hash, '#walk=1,2,3')
  assert.deepEqual(play.stack, ['walk'])
})

test('swapping one window for another in the same moment keeps a single entry', () => {
  const browser = tab(), play = game(browser)
  play.show('menu')
  play.stack.pop()
  play.show('controls')
  assert.equal(browser.depth, 2)
})

test('Back returns from a walk link to the page that held the link', () => {
  const browser = tab(), play = game(browser, ['walk'])
  assert.equal(browser.depth, 1)
  play.show('phone')
  play.back()
  assert.deepEqual(play.stack, ['walk'])
  play.back()
  assert.equal(browser.left, true)
})

test('a refresh keeps the walk one step in, without the window that was open', () => {
  const browser = tab()
  browser.history.pushState({ depth: 1 })
  browser.history.pushState({ depth: 2 })
  const play = game(browser, ['walk'])
  assert.deepEqual(play.stack, ['walk'])
  play.back()
  assert.deepEqual(play.stack, [])
  assert.equal(browser.left, false)
  play.back()
  assert.equal(browser.left, true)
})

test('a new address opens its own place and does not close it again', () => {
  const browser = tab(), play = game(browser)
  play.show('card')
  browser.addEventListener('hashchange', () => {})
  play.stack.splice(0, 1, 'walk')
  browser.follow('#walk=1,2,3')
  play.frame()
  assert.deepEqual(play.stack, ['walk'])
  play.show('phone')
  play.back()
  assert.deepEqual(play.stack, ['walk'])
})

test('a browser that refuses history entries does not stop the game', () => {
  const browser = tab()
  browser.history.pushState = () => { throw new DOMException('Too many calls', 'SecurityError') }
  const play = game(browser)
  play.show('walk')
  play.show('phone')
  play.hide()
  assert.deepEqual(play.stack, ['walk'])
})

function visit(type, stored = new Map(), wasDiscarded = false) {
  return {
    stored,
    document: { wasDiscarded },
    performance: { getEntriesByType: () => [{ type }] },
    sessionStorage: {
      getItem: key => stored.get(key) ?? null,
      setItem: (key, value) => stored.set(key, value),
      removeItem: key => stored.delete(key),
    },
  }
}
const spot = { x: 1121.4, z: -162.2, yaw: .4, pitch: 0, fov: 73, upper: false, roof: false, stairStep: 0 }

test('a refresh returns to the walk and a new visit does not', () => {
  const { stored } = visit('navigate')
  keepPlace(spot, visit('navigate', stored))
  assert.deepEqual(lastPlace(visit('reload', stored)), spot)
  assert.deepEqual(lastPlace(visit('back_forward', stored)), spot)
  assert.deepEqual(lastPlace(visit('navigate', stored, true)), spot, 'a phone dropped the tab')
  assert.equal(lastPlace(visit('navigate', stored)), null)
  keepPlace(null, visit('navigate', stored))
  assert.equal(lastPlace(visit('reload', stored)), null)
})

test('a damaged or blocked record never sends anyone nowhere', () => {
  for (const text of ['', 'null', '{', '{"x":1}', '{"x":"1","z":2,"yaw":0,"pitch":0,"fov":73}'])
    assert.equal(lastPlace(visit('reload', new Map([['kuznechnoe.place', text]]))), null, text)
  const blocked = { ...visit('reload'), get sessionStorage() { throw new Error('blocked') } }
  assert.equal(lastPlace(blocked), null)
  assert.doesNotThrow(() => keepPlace(spot, blocked))
})

test('the loading bar only moves forward and ends full', async () => {
  const fill = { style: {} }, label = {}, bar = { firstElementChild: fill, setAttribute(name, value) { this[name] = value } }
  const root = { querySelector: q => q === 'span' ? label : bar }
  const progress = loadingBar(root, { wait: async () => {} })
  const seen = [progress.value], files = []
  for (let i = 0; i < 10; i++) {
    const file = Promise.withResolvers()
    files.push({ ...file, done: progress.fetching(file.promise) })
  }
  async function arrive(n) {
    for (const { resolve, done } of files.splice(0, n)) {
      resolve('town')
      assert.equal(await done, 'town')
      seen.push(progress.value)
    }
  }
  await arrive(6)
  for (const name of ['terrain', 'town']) {
    await progress.stage(name)
    seen.push(progress.value)
  }
  assert.ok(seen.at(-1) < .8, 'files are still on the way')
  await arrive(4)
  for (const name of ['forest', 'lights']) {
    await progress.stage(name)
    seen.push(progress.value)
  }
  assert.deepEqual(seen, seen.toSorted((a, b) => a - b))
  assert.equal(progress.value, 1)
  assert.equal(bar['aria-valuenow'], '100')
  assert.ok(label.textContent)
})

test('lobby progress leaves room for the first view and ignores late file reports while furnishing', async () => {
  const label = {}, bar = { firstElementChild: { style: {} }, setAttribute() {} }
  const root = { querySelector: q => q === 'span' ? label : bar }
  const seen = [], pause = async () => {}
  const progress = loadingBar(root, { wait: pause, pass: pause, report: (value, label) => seen.push({ value, label }) })
  assert.equal(progress.interactive, true)
  await progress.fetching(Promise.resolve())
  await progress.stage('lights')
  assert.equal(progress.value, 1)
  assert.ok(seen.at(-1).value < 1)
  for (const step of ['rooms', 'items', 'surfaces', 'textures', 'bedroom']) progress.prepare(step)
  const count = seen.length
  await progress.fetching(Promise.resolve())
  assert.equal(seen.length, count)
  assert.ok(seen.every(({ value, label }, i) => value < 1 && (!i || label && value > seen[i - 1].value)))
})

test('each visit reads on where the last one stopped', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  const kept = new Map(), store = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
  const browser = { localStorage: store, sessionStorage: store, location: { protocol: 'https:' } }, place = {}, read = []
  for (let visit = 0; visit < loadingTips.length / 2; visit++) {
    const close = tipReader(place, browser)
    read.push(place.textContent)
    t.mock.timers.tick(6000)
    read.push(place.textContent)
    close()
    t.mock.timers.tick(60000)
    assert.equal(place.textContent, read.at(-1), 'nothing changes after loading')
  }
  assert.equal(new Set(read).size, loadingTips.length)
  // A damaged record begins at the beginning.
  kept.set('kuznechnoe.tip', 'walk')
  tipReader(place, browser)()
  assert.equal(place.textContent, read[0])
  // They have to fit three lines of a small phone.
  for (const [ru, en] of loadingTips) assert.ok(ru.length < 125 && en.length < 125, en)
})

test('the first story visit introduces the clock without losing the next Explore tip', t => {
  t.mock.timers.enable({ apis: ['setInterval'] })
  t.after(() => play('explore'))
  for (const lang of [0, 1]) {
    const kept = new Map(), store = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }
    const browser = { localStorage: store, location: { protocol: 'https:' } }, place = {}
    play('explore')
    tipReader(place, browser)()
    play('tuesday')
    tipReader(place, browser)()
    assert.match(place.textContent, /Телефон.*время|phone.*time/)
    const spoilers = /минут игры|minutes of play|днём недели|day of the week|вторник|Tuesday|полноч|midnight/i
    assert.doesNotMatch(place.textContent, spoilers)
    const close = tipReader(place, browser)
    assert.match(place.textContent, /Цели|Objectives/)
    for (let i = 0; i < 6; i++) {
      assert.ok(place.textContent.length < 125)
      assert.doesNotMatch(place.textContent, spoilers)
      t.mock.timers.tick(6000)
    }
    assert.equal(place.textContent, loadingTips[0][lang])
    close()
    play('explore')
    tipReader(place, browser)()
    assert.equal(place.textContent, loadingTips[1][lang])
    toggleLanguage()
  }
})
