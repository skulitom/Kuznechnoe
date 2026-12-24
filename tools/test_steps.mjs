import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { evenPace } from '../src/evenPace.js'
import { chase } from '../src/sledPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, walkParty } from '../src/walkParty.js'

const pose = { x: 0, y: 5, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
const paint = { createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }
globalThis.document = { createElement: () => ({ getContext: () => paint }) }

test('a jump is over when the figure is down, on a hill too', () => {
  for (const hill of [0, .3]) {
    const walker = trailWalker(), pace = evenPace(), shadow = walker.root.children.find(c => c.geometry?.parameters?.width === 1.05)
    const down = x => 20 - hill * x, high = t => Math.max(0, 7.4 * t - 9.25 * t * t)
    let height, over, shown
    for (let i = 0; i < 240; i++) {
      const now = i * 1000 / 60, t = now / 1000 - 1
      // Eight times a second and a tenth late, as through a server.
      if (i % 7 === 0) {
        const then = t - .1, x = 8 * Math.max(0, then + 1), up = then > 0 ? high(then) : 0
        const step = { ...pose, x, y: down(x) + up, jumping: up > 0 }
        pace.hear(step, 1000 + Math.round(1000 * then), now, shown)
        shown = { ...step, ...shown }
      }
      pace.step(1 / 60, now, shown)
      walker.update({ ...shown }, 1 / 60, 1, null, false, null, 0, null, Infinity, null, 0, null, 0)
      const { x, y } = walker.root.position
      if (!shadow.visible) height = over = undefined
      else if (t > .3) {
        height ??= y - down(x)
        over ??= t
      }
    }
    assert.ok(height < .3, `${height} m up on a slope of ${hill}`)
    assert.ok(over < 1.4, `${over} s after the start on a slope of ${hill}`)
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
