import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { evenPace } from '../src/evenPace.js'
import { chase } from '../src/sledPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, passOn, readPosition, shorten, walkParty } from '../src/walkParty.js'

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

test('steps may get lost on the way, but not the first and the last, nor what is done between them', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => {}
  let ticket, x = 0
  const seen = [], fires = []
  const host = walkParty({
    makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => ({ ...pose, x }), clock: Date.now,
    receive: (p, _, slot) => seen.push([slot, p.x]), onFire: (_, p) => fires.push(p.x),
  })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const [a, b] = [1, 2].map(() => {
    const c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], hasty: [], send(text) { this.out.push(text) }, hurry(text) { return !!this.hasty.push(text) }, close() { this.open = false } })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    // Nothing overtakes the first step.
    c.emit('data', JSON.stringify({ ...pose, x: 99, t: 99900 }), true)
    c.emit('data', JSON.stringify({ ...pose, t: 99950 }))
    return c
  })
  t.mock.timers.tick(80)
  const steps = list => list.map(text => /^(from 1 )?\{/.test(text) && (text[0] === 'f' ? 'a' : 'host') + JSON.parse(text.replace('from 1 ', '')).x).filter(Boolean)
  assert.deepEqual([steps(b.out), b.hasty], [['a0', 'host0'], []])
  assert.ok(!seen.some(([, x]) => x === 99))
  // The host walks three steps and stops.
  b.out.length = seen.length = 0
  for (x = 1; x < 4; x++) {
    host.moved()
    t.mock.timers.tick(30)
  }
  x = 3
  t.mock.timers.tick(1000)
  assert.deepEqual([steps(b.hasty), steps(b.out)], [['host1', 'host2', 'host3'], ['host3']])
  assert.equal(b.hasty[1], '{"x":2,"y":5,"z":0,"yaw":0,"pitch":0,"t":1110}')
  // A guest’s steps go on in the way they came. The second was overtaken, and the clock has gone round.
  b.out.length = b.hasty.length = 0
  const step = (x, t, hasty) => a.emit('data', JSON.stringify({ ...pose, x, t }), hasty)
  for (const [x, at] of [[1, 99983], [3, 50], [2, 16]]) {
    step(x, at, true)
    t.mock.timers.tick(40)
  }
  // Held up on the way, and still they were there when they put the wood on.
  step(2.5, 33)
  step(4, 83, true)
  a.emit('data', 'fire log')
  t.mock.timers.tick(100)
  step(4, 200)
  assert.deepEqual([seen, fires], [[[1, 1], [1, 3], [1, 4], [1, 4]], [2.5]])
  assert.deepEqual([steps(b.hasty), steps(b.out)], [['a1', 'a3', 'a4'], ['a4']])
  // They are short on the way, and whole again when they arrive.
  assert.equal(b.hasty.at(-1), 'from 1 {"x":4,"y":5,"z":0,"yaw":0,"pitch":0,"t":83}')
  // Nothing else can come that way.
  for (const text of ['fire log', 'bye', 'wave', 'from 2 {}']) a.emit('data', text, true)
  assert.ok(fires.length === 1 && a.open)
})

test('a short step says as much as a whole one', () => {
  for (const more of [{}, { crouch: .5, depth: 0 }, { swimming: true, depth: .75, crouch: 0 }, { jumping: true, flip: .5 }, { climbing: true, roof: true }, { upper: true, lens: true, sore: 1 }]) {
    const step = JSON.stringify({ ...pose, ...more, t: 7 }), short = shorten(step)
    assert.ok(short.length < step.length - 50 && !/false|(crouch|depth)":0[,}]/.test(short), short)
    assert.deepEqual(readPosition(short, true), readPosition(step))
    assert.equal(passOn(short, readPosition(short, true)), passOn(step))
    // Older pages want to hear everything, and get it.
    assert.equal(readPosition(short), undefined)
  }
})

test('steps on a channel of their own come with every frame, and the host passes them on at once', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => {}
  let ticket, x = 0
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, receive() {}, sample: () => ({ ...pose, x }), clock: Date.now })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const [a, b, older] = [true, true, false].map(quick => {
    const c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, hasty: [], hurry(text) { return quick && !!this.hasty.push([Date.now(), text]) }, close() {} })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify({ ...pose, t: 0 }))
    return c
  })
  t.mock.timers.tick(80)
  older.out.length = 0
  const step = i => a.emit('data', shorten(JSON.stringify({ ...pose, x: i, t: Date.now() })), true)
  for (let i = 1; i <= 60; i++) {
    t.mock.timers.tick(i % 3 ? 17 : 16)
    x = i
    host.moved()
    step(i)
  }
  const [own, passed] = [/^\{/, /^from 1 /].map(which => b.hasty.filter(([, text]) => which.test(text)))
  for (const list of [own, passed]) {
    assert.ok(list.length >= 59, `${list.length}`)
    assert.ok(list.every(([at, text]) => text.includes(`"t":${at}}`)), 'none of them waits')
  }
  // An older page gets as many as before.
  for (const which of [/^\{/, /^from 1 /]) {
    const { length } = older.out.filter(text => which.test(text))
    assert.ok(length >= 25 && length <= 33, `${length}`)
  }
  // Whoever is back from another tab can lead the walk, though only quick steps say so.
  a.emit('data', JSON.stringify({ ...pose, x: 61, t: Date.now(), busy: 'away' }))
  assert.equal(host.heir, 2)
  step(62)
  assert.equal(host.heir, 1)
  // Whoever sends far too many does not make the host do the same.
  t.mock.timers.tick(40)
  b.hasty.length = 0
  for (let i = 0; i < 50; i++) step(100 + i)
  assert.ok(b.hasty.length <= 4)
  t.mock.timers.tick(80)
  assert.ok(b.hasty.at(-1)[1].includes('"x":149,') && older.out.findLast(text => /^from 1 /.test(text)).includes('"x":149,'), 'but the last one arrives')
})

test('whoever moves again after a long rest is seen at once, and what comes too late is not', t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 })
  const peer = new EventEmitter(), c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', send() {}, close() {} }), seen = []
  peer.destroy = () => {}
  let ticket
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => pose, clock: Date.now, receive: p => seen.push(p.x) })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(ticket).key)
  const step = (x, ago = 0) => c.emit('data', JSON.stringify({ ...pose, x, t: (Date.now() + 100000 - ago) % 100000 }))
  step(0)
  // The clock in the steps starts anew every 100 seconds.
  for (const rest of [2, 19.9, 20.1, 50, 79.9, 80.1, 97, 97.5, 99.9, 100, 103, 198.5]) {
    t.mock.timers.tick(rest * 1000)
    step(rest)
    assert.equal(seen.at(-1), rest)
    // A direct link sends again what got lost on the way.
    for (const ago of [100, 3200, 15000]) step(-1, ago)
    assert.equal(seen.at(-1), rest)
  }
  // After a cut the last step from before it comes first, and right behind it the newest.
  for (const cut of [30, 50, 58, 70, 75]) {
    t.mock.timers.tick(cut * 1000)
    step(-1, cut * 1000)
    step(cut)
    assert.equal(seen.at(-1), cut)
  }
})

// What a friend sees of somebody who walks 1.4 m a second, as shares of that pace, one for each picture.
function seen(letters, from = 3000) {
  const pace = evenPace(), shown = { ...pose }, shares = []
  letters.sort((a, b) => a[0] - b[0])
  for (let now = 0; now < letters.at(-1)[0] - 200; now += 1000 / 60) {
    while (letters[0][0] <= now) pace.hear(letters[0][2], letters[0][1], letters.shift()[0], shown)
    const { x } = shown
    pace.step(1 / 60, now, shown)
    if (now > from) shares.push((shown.x - x) * 60 / 1.4)
  }
  return shares
}
const even = shares => assert.ok(Math.min(...shares) > .8 && Math.max(...shares) < 1.25, `${Math.min(...shares).toFixed(2)} to ${Math.max(...shares).toFixed(2)} of the pace`)

test('whoever says the same moment twice, or turns between two pictures, has not stopped', () => {
  for (const turning of [false, true]) {
    const letters = []
    for (let t = 0; t < 9000; t += 165) {
      const step = { ...pose, x: t * .0014 }
      letters.push([t + 30, t, step], [t + 150, t, turning ? { ...step, yaw: t * .0001 } : step])
    }
    even(seen(letters))
  }
})

test('a network that waits a moment every second or so stops nobody', () => {
  const letters = []
  for (let i = 0; i < 600; i++) {
    const t = Math.round(i * 1000 / 60), since = t % 1200
    letters.push([t + 30 + Math.max(0, 150 - since), t, { ...pose, x: t * .0014 }])
  }
  even(seen(letters))
})

test('lost steps interrupt neither a turn on the spot nor a slow walk', () => {
  for (const [key, change] of [['yaw', .015], ['pitch', .002], ['x', .005]]) {
    const pace = evenPace(), shown = { ...pose }, shares = []
    for (let i = 0; i < 400; i++) {
      const t = i * 16, now = t + 20, value = i * change
      // Four frames go missing every half second, even as yaw wraps through ±π.
      if (i % 30 < 26) pace.hear({ ...pose, [key]: key === 'yaw' ? Math.atan2(Math.sin(value), Math.cos(value)) : value }, t, now, shown)
      const before = shown[key]
      pace.step(.016, now, shown)
      const delta = shown[key] - before
      if (i > 150) shares.push((key === 'yaw' ? Math.atan2(Math.sin(delta), Math.cos(delta)) : delta) / change)
    }
    even(shares)
  }
})

test('flips and snow angel strokes progress between packets and end with their pose', () => {
  for (const [key, doing] of [['flip', { jumping: true }], ['sweep', { lying: true, seatYaw: 0 }]]) {
    const pace = evenPace(), shown = { ...pose, ...doing, [key]: 0 }
    let most = 0
    for (let t = 0; t <= 1100; t += 10) {
      if (t % 80 === 0 && t <= 880) pace.hear(t === 880 ? pose : { ...pose, ...doing, [key]: t / 800 }, t, t + 30, shown)
      const before = shown[key]
      pace.step(.01, t + 30, shown)
      if (shown[key] != null) most = Math.max(most, shown[key] - before)
      else if (before != null) assert.equal(before, 1)
    }
    assert.ok(most > 0 && most < .025, `${key} advanced ${most} in 10 ms`)
    assert.equal(shown[key], undefined)
  }
})

test('a page that draws seldom says each step once, and the last one again when it has stopped', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter(), c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], hasty: [], send(text) { this.out.push(text) }, hurry(text) { return !!this.hasty.push(text) }, close() {} })
  peer.destroy = () => {}
  let ticket, x = 0, frame = 0
  const host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, receive() {}, sample: () => ({ ...pose, x }), clock: () => frame })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  peer.emit('connection', c)
  c.emit('data', 'join ' + invitation(ticket).key)
  c.emit('data', JSON.stringify({ ...pose, t: 0 }))
  const picture = moved => {
    frame = Date.now()
    if (moved) {
      x++
      host.moved()
    }
    for (let i = 0; i < 16; i++) t.mock.timers.tick(10)
  }
  picture()
  c.out.length = 0
  for (let i = 0; i < 20; i++) picture(true)
  assert.deepEqual([c.hasty.length, c.out.length], [20, 0])
  picture()
  assert.deepEqual(c.out.map(text => JSON.parse(text).x), [20])
})

test('whoever comes back from another tab after a minute and a half is seen at once, and may lead again', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const peer = new EventEmitter()
  peer.destroy = () => {}
  let ticket
  const places = [], host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => pose, clock: Date.now, receive: (p, _, slot) => slot === 1 && places.push(p.x) })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const [a] = [1, 2].map(() => {
    const c = Object.assign(new EventEmitter(), { open: true, serialization: 'raw', send() {}, hurry: () => true, close() {} })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify({ ...pose, t: 0 }))
    return c
  })
  const say = (more, at, hasty) => a.emit('data', JSON.stringify({ ...pose, ...more, t: at }), hasty)
  t.mock.timers.tick(100)
  assert.equal(host.heir, 1)
  say({ busy: 'away' }, 5000, true)
  assert.equal(host.heir, 2)
  // The clock of a page that draws nothing stands still.
  for (let i = 0; i < 97; i++) {
    t.mock.timers.tick(1000)
    if (i % 2) say({ busy: 'away' }, 5000)
  }
  t.mock.timers.tick(500)
  for (let i = 1; i <= 30; i++) {
    t.mock.timers.tick(17)
    say({ x: i }, 2500 + i * 17, true)
    assert.deepEqual([places.at(-1), host.heir], [i, 1])
  }
  // What has been overtaken on the way still does not count.
  say({ x: 29.5 }, 2500 + 29 * 17 + 8, true)
  assert.equal(places.at(-1), 30)
})
