// How friends are drawn between the steps that arrive from them.
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { evenPace } from '../src/evenPace.js'
import { invitation, position, readPosition, walkParty } from '../src/walkParty.js'
import { walker } from '../src/walk.js'

const { hypot, sin, cos, abs, max, min } = Math
const base = { x: 0, y: 10, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
let seed = 11
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
// Somebody walks over hills, runs, turns, jumps and stops, with 60 pictures a second.
function stroll() {
  const s = { x: 300, z: -120, yaw: .4, pitch: 0, season: 1, weather: 'clear', mode: 'walk', crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const hills = (x, z) => 12 + 1.5 * sin(x / 17) + 1.2 * cos(z / 23), player = walker({ buildings: [], lakes: [], roads: [] }, s, true, hills, hills), film = []
  player.start(s.x, s.z, s.yaw, false, true)
  for (const [seconds, back, fast, turn = 0, jump] of [[1.5, 0], [4, -1], [4, -1, true], [1.5, -1, true, 1.2], [2, -1, true, 0, true], [3.2, 0], [3, -1], [2.5, 0]]) {
    if (jump) player.jump()
    for (let i = 0; i < seconds * 60; i++) {
      s.yaw += turn / 60
      player.step(1 / 60, 0, back, fast)
      film.push(position(s, player))
    }
  }
  return film
}
const film = stroll()
// What is told of it every 40 ms, and when it arrives.
function mail(late, uneven) {
  const letters = []
  let last, sent = -Infinity, there = 0
  for (let at = 20; at < film.length * 1000 / 60; at += 40) {
    const i = Math.floor(at * .06), text = JSON.stringify(film[i])
    if (text === last && at - sent < 1900) continue
    last = text
    sent = at
    there = max(there, at + late + uneven * random())
    letters.push({ at: there, t: Math.round(i * 1000 / 60), pose: readPosition(text) })
  }
  return letters
}
// What is seen of it, `fps` times a second.
function watch(letters, fps, pace = evenPace()) {
  const seen = [], queue = [...letters]
  let shown
  for (let now = 9; now < film.length * 1000 / 60; now += 1000 / fps) {
    while (queue[0]?.at <= now) {
      const { at, t, pose } = queue.shift()
      pace.hear(pose, t, at, shown)
      shown = { ...pose, ...shown }
    }
    if (shown) seen.push({ now, even: pace.step(1 / fps, now, shown), ...shown })
  }
  return seen
}
const far = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)

test('friends walk evenly however unevenly their steps arrive', () => {
  for (const uneven of [8, 40, 100, 180]) for (const fps of [60, 30]) {
    seed = 11
    const seen = watch(mail(30, uneven), fps), way = seen.slice(1).map((p, i) => far(p, seen[i]))
    // Nobody goes further in one picture than the runner did.
    const furthest = max(...film.slice(60 / fps).map((p, i) => far(p, film[i])))
    assert.ok(max(...way) < 1.12 * furthest, `${(100 * max(...way)).toFixed()} cm in one picture, ${uneven} ms at ${fps} fps`)
    // From 6 s to 9 s they run straight ahead.
    const run = way.filter((_, i) => seen[i].now > 6500 && seen[i].now < 9400).map(d => d * fps / 8), mean = run.reduce((a, b) => a + b) / run.length
    const spread = Math.sqrt(run.reduce((a, b) => a + (b - mean) ** 2, 0) / run.length)
    assert.ok(abs(mean - 1) < .04 && spread < .09, `pace ${mean.toFixed(2)}, spread ${spread.toFixed(3)}, ${uneven} ms at ${fps} fps`)
    // They are as late as the unevenness asks for, and never leave the path.
    for (const p of seen.filter(p => p.now > 2500)) {
      const i = Math.round(p.now * .06), delays = film.slice(max(0, i - 36), i + 1)
      assert.ok(min(...delays.map(q => far(p, q))) < .12)
      if (p.now > 6500 && p.now < 9400) assert.ok(far(p, film[i]) / 8 * 1000 < 30 + uneven + 70, `${far(p, film[i]) / .008} ms late, ${uneven} ms at ${fps} fps`)
    }
  }
})

test('whoever has been standing does not creep, and stops where they stop', () => {
  const pace = evenPace(), shown = { ...base }, at = x => ({ ...base, x })
  for (let i = 0; i < 10; i++) pace.hear(at(i * .12), i * 40, 30 + i * 40, shown)
  // They stand for a second and a half.
  for (let now = 400; now < 1900; now += 16) pace.step(.016, now, shown)
  assert.equal(shown.x, 9 * .12)
  pace.hear(at(1.2), 1870, 1900, shown)
  let most = 0
  for (let now = 1900; now < 2100; now += 16) {
    const before = shown.x
    pace.step(.016, now, shown)
    most = max(most, shown.x - before)
  }
  assert.equal(shown.x, 1.2)
  assert.ok(most > .03, 'the first step takes one step’s time, not the whole pause')
  // Nothing arrives for a while. Nobody goes on through the wall that may be there.
  for (let now = 2100; now < 2600; now += 16) pace.step(.016, now, shown)
  assert.equal(shown.x, 1.2)
})

test('a jump after a rest leaves the ground on time even when the first steps are lost', () => {
  for (const first of [40, 100]) {
    const pace = evenPace(), shown = { ...base }
    let up, down, highest = 0, grounded = 0
    // They stop walking, stand still for 1.2 s and jump for .8 s.
    for (let at = 0; at <= 3000; at += 10) {
      const t = at - 1600, s = t / 1000
      if (at % 20 === 0 && at <= 400) pace.hear({ ...base, x: (at - 400) / 2000 }, at, at + 30, shown)
      if (t % 20 === 0 && t >= first && t <= 800) {
        pace.hear({ ...base, jumping: t < 800, y: base.y + 7.4 * s - 9.25 * s * s }, at, at + 30, shown)
      }
      pace.step(.01, at + 30, shown)
      if (shown.jumping) up ??= t
      else {
        grounded = max(grounded, shown.y - base.y)
        if (up != null) down ??= t
      }
      highest = max(highest, shown.y - base.y)
    }
    assert.ok(up >= first && up < first + 80 && down >= 800 && down < 940, `jump from ${up} to ${down} ms`)
    assert.ok(highest > 1.45 && grounded < .01, `${grounded} m off the ground before takeoff`)
  }
})

test('a step that is late makes them wait, and then they go on from there', () => {
  const pace = evenPace(), shown = { ...base }, letters = []
  for (let i = 0; i < 100; i++) letters.push([30 + i * 40 + (i >= 50 && i < 58 ? 320 - 40 * (i - 50) : 0), i * 40, { ...base, z: i * .15 }])
  let most = 0, back = 0, last = 0
  for (let now = 0; now < 4100; now += 16.7) {
    while (letters[0]?.[0] <= now) pace.hear(letters[0][2], letters[0][1], letters.shift()[0], shown)
    pace.step(.0167, now, shown)
    most = max(most, shown.z - last)
    back = min(back, shown.z - last)
    last = shown.z
  }
  assert.ok(back === 0 && most < .1, `${most} forward, ${back} back`)
  assert.ok(pace.status().wait < 270)
})

test('a hitch every second is remembered until the next one, however many steps come in between', () => {
  const pace = evenPace(), shown = { ...base }
  let still = 0, was, held = 0
  for (let i = 0; i < 1800; i++) {
    const now = i * 1000 / 60
    // Everything waits for a tenth of a second, and then it all comes at once.
    if (now % 1200 < 100) held++
    else for (; held >= 0; held--) pace.hear({ ...base, x: (i - held) * .1 }, Math.round((i - held) * 1000 / 60), now, shown)
    held = max(0, held)
    pace.step(1 / 60, now, shown)
    if (i > 300 && shown.x - was < .02) still++
    was = shown.x
  }
  assert.equal(still, 0)
})

test('old news that somebody stands there does not hold up their next steps', () => {
  const pace = evenPace(), shown = { ...base }, letters = [], place = t => .003 * (min(t, 2000) + max(0, t - 3500))
  for (let t = 0; t < 5000; t += 33) if (t < 2030 || t > 3490) letters.push([t + 30, t, { ...base, z: place(t) }])
  // They say it once more while they rest. It gets lost, and what is sent again arrives as they set off.
  letters.push([3520, 2130, { ...base, z: place(2000) }])
  letters.sort((a, b) => a[0] - b[0])
  let behind = 0
  for (let now = 0; now < 4900; now += 16.7) {
    while (letters[0]?.[0] <= now) pace.hear(letters[0][2], letters[0][1], letters.shift()[0], shown)
    pace.step(.0167, now, shown)
    if (now > 300) behind = max(behind, place(now) - shown.z)
  }
  assert.ok(behind < .003 * 110, `${(behind / .003).toFixed()} ms behind`)
})

test('a page that starts anew has another clock, and far away nobody runs there', () => {
  for (const [x, soon] of [[3, .4], [90, 0]]) {
    const pace = evenPace(), shown = { ...base }
    for (let i = 0; i < 20; i++) pace.hear({ ...base }, 99000 + i * 40, 30 + i * 40, shown)
    for (let i = 20; i < 40; i++) pace.hear({ ...base }, (99000 + i * 40) % 100000, 30 + i * 40, shown)
    pace.step(.016, 1600, shown)
    assert.equal(shown.x, 0)
    pace.hear({ ...base, x }, 700, 1700, shown)
    let steps = 0, most = 0
    for (let now = 1700; shown.x !== x && steps < 200; now += 16, steps++) {
      const before = shown.x
      pace.step(.016, now, shown)
      most = max(most, shown.x - before)
    }
    assert.ok(steps < 45, `${x} m away after ${steps} pictures`)
    assert.ok(soon ? most < soon : most === x, `${most} m at once`)
  }
})

test('whoever turns on the spot turns evenly through a server, also before their first walk', () => {
  for (const every of [80, 118]) {
    const pace = evenPace(), shown = { ...base }, seen = []
    let next = 0
    for (let now = 0; now < 6000; now += 1000 / 60) {
      for (; next + 60 <= now; next += every) pace.hear({ ...base, yaw: next * .0005 }, next, next + 60, shown)
      pace.step(1 / 60, now, shown)
      if (now > 3500) seen.push(shown.yaw)
    }
    // Over four pictures, a fifteenth of a second.
    const turns = seen.slice(4).map((yaw, i) => (yaw - seen[i]) * 30)
    assert.ok(min(...turns) > .85 && max(...turns) < 1.15, `${min(...turns)} to ${max(...turns)} of the pace, every ${every} ms`)
  }
})

test('whoever goes to another place after standing for long is there at once', () => {
  const pace = evenPace(), shown = { ...base }, places = new Set()
  for (let t = 0; t <= 400; t += 40) pace.hear({ ...base }, t, t + 30, shown)
  for (let now = 430; now < 8000; now += 16) {
    if (now === 6430) pace.hear({ ...base, x: 60 }, 6400, now, shown)
    pace.step(.016, now, shown)
    places.add(shown.x)
  }
  assert.deepEqual([...places], [0, 60])
})

test('a change of place after a short rest does not replay the pause as a run', () => {
  for (const x of [12, 60]) {
    const pace = evenPace(), shown = { ...base }, places = new Set()
    pace.hear({ ...base }, 0, 30, shown)
    for (let at = 0; at <= 1400; at += 10) {
      if (at === 1200) pace.hear({ ...base, x }, at, at + 30, shown)
      pace.step(.01, at + 30, shown)
      places.add(shown.x)
    }
    assert.deepEqual([...places], [0, x])
  }
})

test('hands stay on the rock and on the bar while the body moves', () => {
  const pace = evenPace(), shown = { ...base }, holds = [-.3, 11.6, -.5, .3, 11.9, -.5, -.2, 10.3, -.4, .2, 10.1, -.4]
  const climbing = i => ({ ...base, climbing: true, x: .01 * i, y: 10 + .03 * i, grip: [.5, ...holds.map((h, k) => Math.round(100 * (h - [.01 * i, 10 + .03 * i, 0][k % 3])))] })
  for (let i = 0; i < 12; i++) {
    pace.hear(climbing(i), i * 40, 30 + i * 40, shown)
    for (let k = 0; k < 3; k++) {
      pace.step(1 / 75, 30 + i * 40 + k * 40 / 3, shown)
      if (!shown.grip) continue
      assert.equal(shown.grip[0], .5)
      holds.forEach((h, n) => assert.ok(abs([shown.x, shown.y, shown.z][n % 3] + shown.grip[n + 1] / 100 - h) < .008))
    }
  }
  assert.ok(shown.y > 10.2)
  const bar = evenPace(), hanging = y => ({ ...base, y, climbing: true, hang: [12.3 - y, 1] })
  for (let i = 0; i < 9; i++) {
    bar.hear(hanging(10 + .05 * i), i * 40, 30 + i * 40, shown)
    bar.step(.04, 40 + i * 40, shown)
    if (i > 1) assert.ok(abs(shown.y + shown.hang[0] - 12.3) < 1e-9 && shown.hang[1] === 1)
  }
})

test('sitting down is no slide across the floor', () => {
  const pace = evenPace(), shown = { ...base }
  for (let i = 0; i < 5; i++) {
    pace.hear({ ...base }, i * 40, 30 + i * 40, shown)
    pace.step(.04, 40 + i * 40, shown)
  }
  pace.hear({ ...base, x: 1, y: 10.4, seatYaw: 1 }, 200, 230, shown)
  const places = new Set()
  for (let now = 230; now < 400; now += 8) {
    pace.step(.008, now, shown)
    places.add([shown.x, shown.y, shown.seatYaw].join())
  }
  assert.deepEqual([...places], ['0,10,', '1,10.4,1'])
})

test('older pages and sleds are drawn as they always were', () => {
  const pace = evenPace(), shown = { ...base }
  pace.hear({ ...base, x: 1 }, undefined, 0, shown)
  assert.equal(pace.step(.016, 10, shown), false)
  pace.hear({ ...base, x: 1 }, 40, 50, shown)
  assert.equal(pace.step(.016, 60, shown), true)
  pace.hear({ ...base, x: 1, seatYaw: 0, ride: 1 }, 80, 90, shown)
  assert.equal(pace.step(.016, 100, shown), false)
})

test('a page nobody looks at keeps few steps, and a slow one keeps up', () => {
  const pace = evenPace(), shown = { ...base }
  for (let i = 0; i < 3000; i++) pace.hear({ ...base, x: i * .1 }, i * 40 % 100000, 30 + i * 40, shown)
  assert.ok(pace.status().steps <= 90)
  let now = 30 + 3000 * 40
  pace.step(.1, now, shown)
  assert.ok(shown.x > 298)
  // Two pictures a second, of which the game counts a tenth of a second each.
  for (let i = 3000; i < 3200; i++) {
    pace.hear({ ...base, x: i * .1 }, i * 40 % 100000, 30 + i * 40, shown)
    if (i % 12 === 0) pace.step(.1, now = 30 + i * 40, shown)
  }
  assert.ok(abs(shown.x - now / 400) < 2.5, `${now / 400 - shown.x} m behind`)
})

const connection = () => Object.assign(new EventEmitter(), { open: true, serialization: 'raw', out: [], send(text) { this.out.push(text) }, close() { this.open = false } })
test('steps carry a time, and whoever stands still says so only every two seconds', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] })
  const peer = Object.assign(new EventEmitter(), { open: true, destroy() {} }), here = { ...base, x: 155 }
  let ticket, clock = 99900
  const heard = [], host = walkParty({ makePeer: () => peer, changed: (_, key) => { ticket = key }, sample: () => here, receive: (p, first, slot) => heard.push([slot, p.x, p.t]), clock: () => clock })
  t.after(() => host.leave())
  host.start()
  peer.emit('open')
  const friends = [connection(), connection()], poses = c => c.out.filter(m => m[0] === '{').map(JSON.parse), relayed = c => c.out.filter(m => m.startsWith('from'))
  for (const c of friends) {
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(ticket).key)
    c.emit('data', JSON.stringify({ ...base, t: 5 }))
  }
  const run = ms => { for (let i = 0; i < ms; i += 20) { clock += 20; t.mock.timers.tick(20) } }
  run(200)
  assert.deepEqual(heard[0], [1, 0, 5])
  for (const c of friends) c.out.length = 0
  // Ten seconds of standing around, while the time goes on.
  for (let i = 0; i < 100; i++) {
    run(100)
    for (const c of friends) if (i % 20 === 0) c.emit('data', JSON.stringify({ ...base, t: 5 + i }))
  }
  assert.ok(poses(friends[0]).length >= 4 && poses(friends[0]).length <= 6, `${poses(friends[0]).length} poses`)
  assert.ok(relayed(friends[0]).length <= 7, `${relayed(friends[0]).length} passed on`)
  assert.ok(poses(friends[0]).every(p => Number.isInteger(p.t) && p.t >= 0 && p.t < 100000))
  // On the move there are 25 a second, each with its time.
  friends[0].out.length = 0
  for (let i = 0; i < 50; i++) {
    here.x += .1
    run(20)
  }
  const told = poses(friends[0])
  assert.ok(told.length >= 23 && told.length <= 27)
  assert.ok(told.slice(1).every((p, i) => (p.t - told[i].t + 100000) % 100000 === 40))
  friends[1].out.length = 0
  friends[0].emit('data', JSON.stringify({ ...base, x: 156, t: 4321 }))
  run(60)
  assert.ok(relayed(friends[1]).some(m => m.includes('"t":4321')))
})
