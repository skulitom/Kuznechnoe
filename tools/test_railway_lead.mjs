import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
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
  let page, html
  const modal = { setAttribute() {}, querySelector: () => page, contains: key => page.contains(key), close() { this.open = false } }
  function dialog(content) {
    html = content
    modal.open = true
    const nodes = { h2: {}, '[role=status]': {}, '[data-file]': { focus() {} }, '[data-tag]': { focus() {} } }
    page = { querySelector: key => nodes[key], contains: key => key.page === page || key === nodes['[data-tag]'] }
  }
  function punch(text) {
    for (const letter of text) {
      const key = { page, dataset: letter === '-' ? { clear: '' } : { punch: letter }, closest: () => key }
      page.onclick({ target: key })
    }
  }
  return { modal, dialog, punch, get html() { return html }, get status() { return page.querySelector('[role=status]').textContent } }
}

test('the rubbing survives a detour, the punch allows retries and only the owner gets travel buttons', () => {
  for (let i = 0; i < 2; i++) {
    const view = desk()
    const bag = { ...registered, railwayStep(next) { assert.equal(next, this.railway + 1); this.railway = next; return true } }
    const open = s => openRailway({ modal: view.modal, dialog: view.dialog, bag, s, what: find(s, bag).what })
    open(counter())
    assert.equal(bag.railway, 1)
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
    assert.equal(view.html.match(/data-punch/g).length, 7)
    assert.equal(view.html.match(/aria-label="(?:Пробить|Punch) ./g).length, 7)
    view.punch(print.join(''))
    assert.match(view.status, english ? /Wrong/ : /Чужой/)
    assert.equal(bag.railway, 2)
    view.punch('К-')
    assert.equal(view.status, '_ _ _')
    const reverse = print.reverse().join('')
    view.punch(reverse.slice(0, 2))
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
    openRailway({ s: at, bag, what, modal: view.modal, dialog: view.dialog, icon: () => '<svg/>' })
    assert.match(view.html, /data-tag/)
    return view.modal.querySelector('.railPage').querySelector('[data-tag]').onclick
  }
  const pull = open(s)
  s.x += 15
  pull()
  assert.ok(!bag.bay && !view.modal.open)
  open(counter(1))()
  assert.ok(bag.bay)
  assert.match(view.html, /data-issued/)
  assert.equal(find(counter(), bag), undefined)
  assert.equal(railwayTask(bag), null)
  assert.match(railwayNote(counter(), bag), /\+1/)
})
