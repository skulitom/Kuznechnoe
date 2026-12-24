import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { playback } from '../src/playback.js'
import { chase } from '../src/sledPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, walkParty } from '../src/walkParty.js'

const pose = { x: 0, y: 5, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
const paint = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }
globalThis.document = { createElement: () => ({ getContext: () => paint }) }

// Somebody runs at 6 m/s. `sent` gives the times of the steps, `late` how long each is on its
// way (they keep their order), and `draw` gets a frame of the friend's page 60 times a second.
function run({ sent, late, stamp = true, seconds = 6, draw }) {
  const news = sent.map((t, i) => ({ pose: { ...pose, x: 6 * t / 1000, yaw: .3 * t / 1000, ...stamp && { t: 40 + Math.round(t) } }, at: t + late(t, i) }))
  for (let i = 1; i < news.length; i++) news[i].at = Math.max(news[i].at, news[i - 1].at)
  const steps = playback()
  let newest
  for (let i = 1; i < 60 * seconds; i++) {
    const now = i * 1000 / 60
    while (news[0]?.at <= now) steps.hear(newest = news.shift().pose, now)
    const at = steps.at(1 / 60, now)
    if (at) draw(now, at, newest)
  }
}
// Every second frame, now and then a frame more.
const frames = Array.from({ length: 150 }, (_, i) => 1000 * (2 * i + (i % 7 > 4)) / 60)
const shaky = (_, i) => 20 + 13 * Math.sin(2.4 * i) ** 2

test('a friend is seen to run as evenly as they do, however unevenly the news comes', () => {
  const paces = [], turns = [], lags = []
  let last
  run({ sent: frames, late: shaky, seconds: 5, draw(now, at, newest) {
    assert.ok(at.x <= newest.x, 'never further than they said')
    if (last && now > 1500 && now < 4800) {
      paces.push((at.x - last.x) * 60)
      turns.push((at.yaw - last.yaw) * 60)
      lags.push(now - at.x * 1000 / 6)
    }
    last = at
  } })
  assert.ok(paces.every(v => Math.abs(v - 6) < .35), `${Math.min(...paces)} to ${Math.max(...paces)} m/s`)
  assert.ok(turns.every(v => Math.abs(v - .3) < .02), `${Math.min(...turns)} to ${Math.max(...turns)} a second`)
  assert.ok(Math.max(...lags) < 85, `${Math.max(...lags)} ms late`)
})

test('after a stall a friend is soon as close behind as before, and never goes back', () => {
  for (const stall of [200, 600, 2000]) {
    let last = 0, usual, soon = 0
    run({ sent: Array.from({ length: 200 }, (_, i) => i * 33.3), late: t => Math.max(25, 3000 + stall - t) * (t > 3000) || 25, seconds: 6.6, draw(now, { x }) {
      assert.ok(x >= last - 1e-9, `back by ${last - x} m after ${stall} ms`)
      last = x
      const lag = now - x * 1000 / 6
      if (now < 3000) usual = lag
      if (now > 3000 + stall + 250) soon = Math.max(soon, lag)
    } })
    assert.ok(soon < usual + 40, `${stall} ms: ${soon} instead of ${usual} ms late`)
  }
})

test('steps from an older page, a rest, a refreshed page and another place', () => {
  let last
  run({ sent: frames, late: shaky, stamp: false, seconds: 5, draw(now, at, newest) {
    assert.ok(at.x <= newest.x && (!last || at.x >= last.x))
    if (now > 1500 && now < 4800) assert.ok(now - at.x * 1000 / 6 < 120)
    last = at
  } })
  const steps = playback()
  assert.equal(steps.at(.016, 0), undefined)
  steps.hear({ ...pose, x: 1, t: 5e6 }, 1000)
  steps.hear({ ...pose, x: 1.2, t: 5e6 + 33 }, 1033)
  assert.equal(steps.at(.5, 1500).x, 1.2, 'the last word counts')
  // The clock of a refreshed page begins again.
  steps.hear({ ...pose, x: 1.3, t: 70 }, 9000)
  steps.at(.016, 9016)
  assert.equal(steps.at(.1, 9116).x, 1.3)
  steps.hear({ ...pose, x: 300, t: 103 }, 9130)
  assert.equal(steps.at(.016, 9131).x, 300)
})

test('a jump is over when the figure is down, on a hill too', () => {
  for (const hill of [0, .3]) {
    const walker = trailWalker(), steps = playback(), shadow = walker.root.children.find(c => c.geometry?.parameters?.width === 1.05)
    const down = x => 20 - hill * x, high = t => Math.max(0, 7.4 * t - 9.25 * t * t)
    let height, over, newest
    for (let i = 0; i < 240; i++) {
      const now = i * 1000 / 60, t = now / 1000 - 1
      // Eight times a second and a tenth late, as through a server.
      if (i % 7 === 0) {
        const then = t - .1, x = 8 * Math.max(0, then + 1), up = then > 0 ? high(then) : 0
        steps.hear(newest = { ...pose, x, y: down(x) + up, jumping: up > 0, t: 1000 + Math.round(1000 * then) }, now)
      }
      walker.update(newest, 1 / 60, 1, null, false, null, 0, null, Infinity, null, 0, null, steps.every / 2, { at: steps.at(1 / 60, now) })
      const { x, y } = walker.root.position
      if (!shadow.visible) [height, over] = [undefined, undefined]
      else if (t > .3) [height, over] = [height ?? y - down(x), over ?? t]
    }
    assert.ok(height < .2, `${height} m up on a slope of ${hill}`)
    assert.ok(over < 1.3, `${over} s after the start on a slope of ${hill}`)
  }
})

test('a sled is as fast as its rider says, not as the news comes', () => {
  const rough = stamp => {
    let c = null, told, worst = 0, last, sent = 0
    for (let i = 0; i < 480; i++) {
      const t = i / 120
      while (sent * .04 + .015 * Math.sin(sent * 2.4) + .02 <= t) {
        told = { x: 0, y: 0, z: 9 * sent * .04, seatYaw: Math.PI, ...stamp && { t: sent * 40 } }
        sent++
      }
      if (!told) continue
      c = chase(c, told, 1 / 120)
      if (t > 1.5) worst = Math.max(worst, Math.abs((c.z - last) * 120 - 9))
      last = c.z
    }
    return worst
  }
  assert.ok(rough(true) < .7 * rough(false), `${rough(true)} against ${rough(false)}`)
})

test('a step leaves with the frame that made it, 30 times a second, and says when that was', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push([Date.now(), text]) }, close() {} })
  peer.destroy = () => {}
  let ticket, frame = 0, mine = pose
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, receive() {}, sample: () => mine, clock: () => frame })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(ticket).key)
  c.emit('data', JSON.stringify(pose))
  const steps = () => c.out.filter(([, text]) => text.startsWith('{')).map(([at, text]) => [at, JSON.parse(text)])
  c.out.length = 0
  for (let i = 1; i <= 60; i++) {
    t.mock.timers.tick(i % 3 ? 17 : 16)
    frame = Date.now() + .4
    mine = { ...pose, x: i }
    host.moved()
  }
  const sent = steps()
  assert.ok(sent.length >= 29 && sent.length <= 31, `${sent.length}`)
  assert.ok(sent.every(([at, p]) => p.t === at), 'none waits for a timer')
  assert.ok(sent.slice(1).every(([at], i) => at - sent[i][0] <= 34), 'and they are even')
  // Whoever rests repeats the same words now and then, and nobody has to draw them again.
  t.mock.timers.tick(100)
  c.out.length = 0
  frame += 500
  for (let i = 0; i < 100; i++) t.mock.timers.tick(40)
  const [first, ...more] = c.out.map(([, text]) => text)
  assert.ok(more.length && more.every(text => text === first))
  // A page that draws seldom still tells of every step.
  c.out.length = 0
  for (let i = 0; i < 5; i++) {
    mine = { ...pose, x: 100 + i }
    t.mock.timers.tick(40)
  }
  assert.equal(steps().length, 5)
})
