import assert from 'node:assert/strict'
import test from 'node:test'
import { journey } from '../src/journey.js'
import { english, toggleLanguage } from '../src/language.js'
import { routePlayer } from '../src/routePlayer.js'
import { readTown } from './townData.mjs'

const trip = journey(readTown().route)
function panel(options = {}) {
  const control = () => ({ style: {}, setAttribute(key, value) { this[key] = String(value) } })
  const nodes = new Map(), stops = trip.stops.map(control)
  const find = selector => {
    if (!nodes.has(selector)) nodes.set(selector, control())
    return nodes.get(selector)
  }
  const bar = { querySelector: find }
  find('.stops').querySelectorAll = () => stops
  let samples = 0, redraws = 0, ended = false
  const route = routePlayer({
    trip, bar, icon: () => '', btn: id => '<button id="' + id + '"></button>',
    H: () => { samples++; return 10 }, exit: () => { ended = true }, redraw: () => redraws++,
  }, { d: 0, playing: false, foot: false, ...options })
  route.show()
  return { route, bar, find, stops, samples: () => samples, ended: () => ended, redraws: () => redraws }
}

test('a paused route link starts at the requested ground view and stays put', () => {
  const { route, find, bar } = panel({ d: 995, foot: true })
  assert.deepEqual(route.update(3), trip.pose(995, () => 10, true))
  assert.equal(find('#profile input').value, 995)
  assert.equal(find('#position').style.left, 995 / trip.length * 100 + '%')
  assert.doesNotMatch(bar.innerHTML, /NaN|Infinity/)
  assert.equal(panel({ d: trip.length + 500 }).route.d, trip.length)
})

test('speed and view changes affect playback, and seeking pauses it', () => {
  const { route, find, stops, redraws } = panel({ playing: true })
  route.update(2)
  assert.equal(route.d, 46)
  find('#perspective').onclick()
  find('#speed').onclick()
  assert.equal(route.update(3).target.foot, true)
  assert.equal(route.d, 76)
  for (const speed of [4, .5, 1]) {
    find('#speed').onclick()
    assert.equal(find('#speed').textContent, speed + '×')
  }
  const slider = find('#profile input')
  slider.value = '123'
  slider.oninput()
  route.update(1)
  assert.equal(route.playing, false)
  assert.equal(route.d, 123)
  find('#play').onclick()
  stops[3].onclick()
  assert.equal(route.playing, false)
  const { x, z } = route.update(0)
  assert.deepEqual([x, z], trip.at(trip.stops[3].d))
  assert.deepEqual(stops.map(b => b['aria-pressed']), stops.map((_, i) => String(i === 3)))
  assert.ok(redraws() > 1)
})

test('the route stops at the beach, replays from the start and can be closed', () => {
  const { route, find, ended } = panel({ d: trip.length - 5, playing: true })
  route.update(1)
  assert.equal(route.d, trip.length)
  assert.equal(route.playing, false)
  find('#play').onclick()
  assert.equal(route.d, 0)
  assert.equal(route.playing, true)
  find('#end').onclick()
  assert.ok(ended())
})

test('switching language keeps playback and the sampled height profile', t => {
  const { route, find, bar, samples } = panel({ d: 450, playing: true, foot: true })
  find('#speed').onclick()
  const before = samples()
  assert.match(bar.innerHTML, /К Окунёвке/)
  toggleLanguage()
  t.after(() => { if (english) toggleLanguage() })
  route.show()
  assert.match(bar.innerHTML, /Okunovka route/)
  assert.equal(find('#play')['aria-label'], 'Pause route')
  assert.equal(find('#perspective').innerHTML.trim(), 'Aerial view')
  assert.equal(samples(), before)
  assert.equal(route.d, 450)
  assert.equal(route.speed, 2)
})

test('illustrated stop labels and profile marks use the same distances as seek', () => {
  const { bar, route, stops } = panel()
  const cards = bar.innerHTML.match(/<svg [^>]*class="guidePostcard"[^]*?<\/svg>/g)
  assert.equal(cards.length, trip.stops.length)
  assert.equal(new Set(cards).size, cards.length)
  const marks = [...bar.innerHTML.matchAll(/class="profileStop" style="left:([0-9.]+)%"/g)]
  assert.deepEqual(marks.map(m => Number(m[1])), trip.stops.map(({ d }) => 100 * d / trip.length))
  for (const [i, button] of stops.entries()) {
    button.onclick()
    route.update(0)
    assert.equal(route.d, trip.stops[i].d)
    assert.equal(button['aria-pressed'], 'true')
  }
})
