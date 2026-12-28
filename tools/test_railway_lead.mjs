import test from 'node:test'
import assert from 'node:assert/strict'
import { claimStamp } from '../src/claimPaper.js'
import { travelPaper } from '../src/travelPaper.js'
import { play } from '../src/gameMode.js'
import { boxStamp, freightLabel } from '../src/freightLabel.js'
import { english, toggleLanguage } from '../src/language.js'
import { depot } from '../src/plazas.js'
import { pocket } from '../src/pocket.js'
import { openRailway, railwayLabel, railwayNote, railwayTarget, railwayTask } from '../src/railwayLead.js'
import { returnStop } from '../src/returnVisit.js'
import { datum, deck, nameBoards, railPoint, stationSurface } from '../src/stationPlan.js'
import { booths, hallLevel, ticketBlocked } from '../src/ticketPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const walking = { mode: 'walk', watch: { day: 4 } }
const counter = (i = 0) => {
  const u = booths.left + booths.width * (i + .5)
  return { ...walking, x: depot.x + Math.cos(depot.angle) * u, z: depot.z + Math.sin(depot.angle) * u }
}
const sign = (u = nameBoards[0], w = 0) => {
  const [x, z] = railPoint(u, w)
  return { ...walking, x, z }
}
const find = (s, bag, angle = 0, floor = hallLevel) => railwayTarget(s, bag, () => floor + 1.77, () => angle)
const registered = { neural: true, issued: true, railway: 0 }

test('both ticket trays and both town-side signs work on foot with no live track crossing', () => {
  for (const i of [0, 1]) {
    const s = counter(i)
    assert.equal(ticketBlocked(s.x, s.z, s), false)
    const tray = find(s, registered)
    assert.equal(tray.kind, 'railway')
    assert.ok(tray.what.tray)
    assert.equal(tray.what, find(s, registered).what)
    assert.notEqual(railwayLabel(tray.what, registered), railwayLabel(tray.what, { railway: 2 }))
    assert.equal(find(s, registered, .8), undefined)
    assert.equal(find(s, registered, 0, hallLevel + 4), undefined)
    for (const changes of [{ mode: 'map' }, { ride: true }, { jump: 1 }, { seat: true }])
      assert.equal(find({ ...s, ...changes }, registered), undefined)
  }
  const bag = { ...registered, railway: 1 }
  for (const u of nameBoards) {
    assert.equal(stationSurface(u, 0), deck)
    assert.equal(find(sign(u), registered), undefined)
    assert.ok(find(sign(u), bag, 0, datum + deck))
    assert.equal(find(sign(u, -3), bag), undefined)
    assert.equal(find(sign(u), { ...bag, railway: 2 }), undefined)
  }
})

test('a ticket already in hand leaves the tray clear until it is ready to punch', () => {
  const ticket = { ...registered, railway: 1 }
  const held = { ...counter(), paper: 'railTicket' }
  assert.equal(find(held, ticket), undefined)
  assert.ok(find({ ...held, paper: 'fax' }, ticket).what.tray)
  assert.ok(find(counter(), ticket).what.tray)
  assert.equal(find({ ...sign(), paper: 'railTicket' }, ticket, 0, datum + deck).kind, 'railway')
  assert.ok(find(held, { ...ticket, railway: 2 }).what.tray)
  assert.ok(find(held, { ...ticket, railway: 3, matched: true }).what.tray)
})

test('no objectives or free pass before a personal find, even in a registered crew', () => {
  const crew = { ...counter(), overnight: { gear: true } }
  assert.equal(railwayTask(registered), null)
  assert.equal(railwayNote(crew, registered), '')
  assert.equal(find(counter(), { neural: true }), undefined)
  assert.equal(find(crew, {}), undefined)
  assert.ok(find(crew, { neural: true }))
  assert.ok(railwayTask({ neural: true, railway: 1 }, crew))
  assert.equal(railwayTask({ neural: true, railway: 1 }, counter()), null)
  play('explore')
  assert.equal(find(crew, registered), undefined)
  assert.equal(railwayTask({ ...registered, railway: 1 }, crew), null)
  assert.equal(railwayNote(crew, { ...registered, railway: 3 }), '')
})

function desk() {
  let held
  let page, html, buttons, discs, feed, focus
  const modal = { setAttribute() {}, querySelector: () => page, contains: key => page.contains(key), close() { this.open = false } }
  function dialog(content) {
    html = content
    modal.open = true
    feed = {}
    const nodes = { h2: {}, '[data-feed]': feed, '[role=status]': {}, '[data-file]': { focus() {} }, '[data-tag]': { focus() {} } }
    nodes['[data-slide]'] = { setAttribute(name, value) { this[name] = value }, focus() {},
      addEventListener(type, handle) { this['on' + type] = handle } }
    nodes['[data-stencil]'] = { setAttribute() {} }
    nodes['[data-left]'] = {}
    nodes['[data-right]'] = {}
    discs = [...html.matchAll(/<i><\/i>/g)].map(() => ({ textContent: '' }))
    buttons = [...html.matchAll(/data-punch="(.)"/g)].map(([, punch]) => ({
      dataset: { punch }, closest() { return this }, setAttribute(name, value) { this[name] = value },
      focus() { focus = punch },
    }))
    page = {
      querySelector: key => nodes[key],
      querySelectorAll: key => key === '[data-punch]' ? buttons : key === '.railCatch i' ? discs : [],
      contains: key => buttons.includes(key) || key.page === page || key === nodes['[data-tag]'] || key === nodes['[data-slide]'],
    }
  }
  const button = letter => buttons.find(key => key.dataset.punch === letter)
  function punch(text) {
    for (const letter of text) {
      const key = letter === '-' ? { page, dataset: { clear: '' }, closest() { return this } } : button(letter)
      page.onclick({ target: key })
    }
  }
  function move(letter, key) {
    page.onkeydown({ target: button(letter), key, preventDefault() {} })
    return focus
  }
  const slide = () => page.querySelector('[data-right]').onclick()
  function visit(options) {
    const { s, bag } = options
    openRailway({ ...options, modal, dialog, receivePaper(id) {
      assert.ok(!modal.open)
      held = id
      html = travelPaper(id, s, bag).front
    } })
  }
  return { modal, dialog, visit, punch, button, move, slide, get held() { return held }, get html() { return html }, get status() { return feed.textContent },
    get tray() { return discs.map(disc => disc.textContent).join('') } }
}

test('the stencil needs a live sign, a personal chip and a successful save on release', () => {
  const s = sign(), view = desk()
  let attempts = 0, blocked = false
  const bag = { ...registered, railway: 1, railwayStep(next) {
    if (!attempts++) return false
    this.railway = next
    return true
  } }
  const open = () => view.visit({ s, bag, what: find(s, bag).what, blocked: () => blocked })
  open()
  view.slide()
  view.modal.close()
  view.slide()
  open()
  view.slide()
  bag.neural = false
  view.slide()
  bag.neural = true
  blocked = true
  view.slide()
  blocked = false
  const x = s.x
  s.x += 50
  view.slide()
  s.x = x
  assert.equal(attempts, 0)
  view.slide()
  assert.equal(attempts, 1)
  assert.equal(bag.railway, 1)
  assert.doesNotMatch(view.html, /06:00/)
  view.slide()
  view.slide()
  assert.equal(bag.railway, 2)
  assert.match(view.html, /06:00/)
})

test('the rubbing survives a detour, the punch allows retries and only the owner gets travel buttons', () => {
  for (let i = 0; i < 2; i++) {
    const view = desk()
    const bag = { ...registered, railwayStep(next) { assert.equal(next, this.railway + 1); this.railway = next; return true } }
    const open = s => view.visit({ bag, s, what: find(s, bag).what })
    open(counter())
    assert.equal(bag.railway, 1)
    assert.equal(view.held, 'railTicket')
    assert.match(view.html, /23:59/)
    assert.doesNotMatch(view.html, /data-punch/)
    assert.doesNotMatch(view.html, /КУЗНЕЧНОЕ|data-punch|railOverlay/)
    const sketch = railwayNote(counter(), bag, () => '22 m')
    assert.match(sketch, /22 m/)
    assert.match(sketch, /class="railSketch".*role="img"/)
    assert.match(sketch, /aria-label="[^"]*1, 5, 6"/)
    assert.match(railwayTask(bag).detail[Number(english)], english ? /red train/ : /красной электрички/)
    const holes = [...sketch.matchAll(/<circle cx="(\d+)"/g)].map(m => (Number(m[1]) - 20) / 20)
    assert.deepEqual(holes, [0, 4, 5])
    open(counter(1))
    assert.equal(bag.railway, 1)
    open(sign())
    assert.equal(bag.railway, 1)
    assert.match(view.html, /data-stencil/)
    assert.doesNotMatch(view.html, /06:00|railOverlay/)
    view.slide()
    assert.equal(bag.railway, 1)
    view.slide()
    assert.equal(bag.railway, 2)
    assert.match(view.html, /06:00/)
    const clues = railwayNote(sign(), bag, () => '26 m')
    assert.match(clues, english ? /← Return/ : /← Обратно/)
    assert.match(clues, english ? /Arrow pointing left/ : /Стрелка влево/)
    assert.doesNotMatch(railwayTask(bag).detail.join(' '), /reverse|обратном порядке/)
    assert.doesNotMatch(clues, /data-return/)
    const print = [...clues.matchAll(/<b>(.)<\/b>/g)].map(m => m[1])
    assert.deepEqual(print, holes.map(i => 'КУЗНЕЧНОЕ'[i]))
    assert.ok(clues.includes(print.join(', ')))
    const s = counter()
    open(s)
    assert.equal(view.html.match(/aria-label="(?:Пробить|Punch) ./g).length, 3)
    assert.match(view.html, /class="railDies" role="group"/)
    assert.match(view.html, english ? /← Return/ : /← Обратно/)
    const row = [...view.html.matchAll(/(?:aria-hidden="true">|data-punch=")([А-Я])/g)].map(m => m[1])
    assert.equal(row.join(''), 'КУЗНЕЧНОЕ')
    assert.deepEqual([...view.html.matchAll(/data-punch="(.)"/g)].map(m => m[1]), print)
    assert.equal(view.move('Е', 'ArrowLeft'), 'К')
    assert.equal(view.move('Е', 'ArrowRight'), 'Ч')
    view.punch(print.join(''))
    assert.match(view.status, english ? /Wrong/ : /Чужой/)
    assert.equal(bag.railway, 2)
    assert.equal(view.tray, '')
    view.punch('КК')
    assert.equal(view.tray, 'К')
    assert.equal(view.button('К')['aria-disabled'], 'true')
    view.punch('-')
    assert.equal(view.tray, '')
    assert.equal(view.button('К')['aria-disabled'], 'false')
    assert.match(view.status, english ? /under/ : /дырок|дырки/)
    const reverse = print.reverse().join('')
    view.punch(reverse.slice(0, 2))
    assert.equal(view.tray, reverse.slice(0, 2))
    s.x += 15
    view.punch(reverse[2])
    assert.equal(bag.railway, 2)
    assert.equal(view.modal.open, false)
    open(counter())
    view.punch(reverse)
    assert.equal(bag.railway, 3)
    assert.equal(railwayTask(bag), null)
    const rewards = railwayNote(counter(), bag)
    assert.match(rewards, /data-return="station"/)
    assert.match(rewards, /data-return="home"/)
    assert.equal(railwayNote(counter(), registered), '')
    toggleLanguage()
  }
})

test('a blocked press, a lost chip or a full save leaves the counter retryable', () => {
  const view = desk(), s = counter()
  let blocked = false, full = true, calls = 0
  const bag = { ...registered, railway: 2, railwayStep(next) {
    calls++
    if (full) return false
    this.railway = next
    return true
  } }
  const open = () => view.visit({ s, bag, what: find(s, bag).what, blocked: () => blocked })
  open()
  const order = [...view.html.matchAll(/data-punch="(.)"/g)].map(m => m[1]).reverse().join('')
  view.punch(order.slice(0, 2))
  blocked = true
  view.punch(order.slice(2))
  assert.equal(view.tray, order.slice(0, 2))
  blocked = false
  bag.neural = false
  view.punch(order.slice(2))
  assert.equal(calls, 0)
  assert.equal(view.modal.open, false)
  bag.neural = true
  open()
  view.punch(order)
  assert.equal(view.tray, '')
  assert.equal(calls, 1)
  assert.equal(bag.railway, 2)
  assert.match(view.status, /записать/)
  full = false
  view.punch(order)
  assert.equal(calls, 2)
  assert.equal(bag.railway, 3)
})

test('personal progress saves in order and unlocks exactly two stops without a map', () => {
  let saved = JSON.stringify({ neural: true })
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, data) => { saved = data } }), null)
  const bag = load()
  assert.equal(bag.railwayStep(1), false)
  for (const step of [1, 2, 3]) {
    assert.equal(returnStop('home', bag), undefined)
    assert.equal(bag.railwayStep(step + 1, true), false)
    assert.ok(bag.railwayStep(step, true))
    assert.equal(load().railway, step)
  }
  assert.equal(returnStop('station', load()).id, 'station')
  assert.equal(returnStop('home', load()).id, 'home')
  assert.equal(returnStop('town', load()), undefined)
  play('explore')
  assert.equal(returnStop('home', bag), undefined)
})

test('the owner can pull a tag at either window, once and only while still in reach', () => {
  const s = counter(), view = desk()
  const bag = { ...registered, railway: 3, matched: false, bay: false, claim: { mark: 'moon' },
    claimBay() { this.bay = true; return true } }
  assert.equal(find(s, bag), undefined)
  bag.matched = true
  const open = at => {
    const what = find(at, bag).what
    view.visit({ s: at, bag, what, icon: () => '<svg/>' })
    assert.match(view.html, /data-tag/)
    assert.doesNotMatch(view.html, /boxStamp/)
    return view.modal.querySelector('.railPage').querySelector('[data-tag]').onclick
  }
  const pull = open(s)
  s.x += 15
  pull()
  assert.ok(!bag.bay && !view.modal.open)
  open(counter(1))()
  assert.ok(bag.bay)
  assert.equal(view.held, 'luggageTag')
  assert.match(view.html, /right buckle|правой лямке/)
  assert.match(view.html, /M2-24A25/) // the same crescent this passenger chose
  assert.doesNotMatch(view.html, /boxStamp|data-freight-ride/)
  assert.equal(find(counter(), bag), undefined)
  assert.equal(railwayTask(bag), null)
  assert.match(railwayNote(counter(), bag), /\+1/)
})

test('a matched parcel leaves its mark on the pass before claiming the tag', () => {
  const bag = { ...registered, claim: { mark: 'moon' }, matched: false, railwayStep(step) { this.railway = step; return true } }
  const view = desk()
  const open = s => view.visit({ s, bag, what: find(s, bag).what, icon: () => '<svg/>' })
  open(counter())
  const stamp = claimStamp('moon', 170, 342)
  assert.ok(!view.html.includes(stamp))
  assert.doesNotMatch(view.html, /boxStamp/)
  bag.matched = true
  open(counter())
  assert.ok(view.html.includes(stamp))
  open(sign())
  view.slide()
  view.slide()
  open(counter())
  view.punch('ЧЕК')
  assert.equal(bag.railway, 3)
  assert.ok(view.html.includes(stamp))
  assert.match(view.html, /Бессрочный проездной/)
  assert.doesNotMatch(view.html, /boxStamp|data-issued/)
})

test('the return label pairs the same seat with the item, bin, live bearing and a single boarding control', () => {
  for (let i = 0; i < 2; i++) {
    const label = freightLabel('027', 'A & B <toy>', '417 m · NE')
    assert.ok(label.includes(boxStamp()))
    assert.match(label, english ? /passenger seat/ : /пассажирское кресло/)
    assert.match(label, /<s>A &amp; B &lt;toy&gt;<\/s>/)
    assert.match(label, english ? /1 passenger · 1 ride/ : /1 пассажир · 1 рейс/)
    assert.equal(label.match(/data-freight-ride/g).length, 1)
    assert.match(label, /<button type="button" data-freight-ride>[\s\S]*027<small>417 m · NE<\/small>/)
    assert.match(label, english ? /Ride back/ : /Ехать обратно/)
    assert.match(label, /<small role="status" data-freight-status><\/small>/)
    toggleLanguage()
  }
})

test('an interrupted drag leaves the outbound ticket intact and a release can align all three rings', () => {
  const view = desk(), s = sign()
  const bag = { ...registered, railway: 1, railwayStep(next) { this.railway = next; return true } }
  view.visit({ s, bag, what: find(s, bag).what })
  const slider = view.modal.querySelector('.railPage').querySelector('[data-slide]')
  Object.assign(slider, { clientWidth: 432, setPointerCapture(id) { this.captured = id },
    hasPointerCapture(id) { return this.captured === id } })
  const start = { pointerId: 11, button: 0, clientX: 18 }
  const aligned = { ...start, clientX: 82 }
  slider.onpointerdown(start)
  slider.captured = undefined
  slider.onpointermove(aligned)
  assert.equal(slider['aria-valuenow'], -2)
  slider.onkeydown({ key: 'End', preventDefault() {} })
  assert.equal(slider['aria-valuenow'], 2, 'losing a touch frees the keyboard')
  slider.onkeydown({ key: 'Home', preventDefault() {} })
  slider.onpointerdown(start)
  slider.onpointermove(aligned)
  assert.equal(bag.railway, 1)
  slider.onpointerup({ ...aligned, pointerId: 12 })
  slider.onlostpointercapture(start)
  slider.onpointerup(aligned)
  assert.equal(bag.railway, 1)
  slider.onpointerdown(start)
  slider.onpointerup(aligned)
  assert.equal(bag.railway, 2)
})

test('the personal railway pass offers the ringing backpack only while its service is available', () => {
  const s = counter()
  const bag = { ...registered, railway: 3, bay: true, pack: true, luggage: [{ id: 'alenka' }] }
  assert.match(railwayNote(s, bag), /data-examine="backpack"/)
  for (const change of [{ luggage: [] }, { luggageUsed: true }, { pack: false }, { neural: false }, { bay: false }])
    assert.doesNotMatch(railwayNote(s, { ...bag, ...change }), /data-examine/)
  assert.doesNotMatch(railwayNote({ ...s, mode: 'map' }, bag), /data-examine/)
})
