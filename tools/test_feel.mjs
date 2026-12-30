import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adjustField, gamepad, plugged, stick } from '../src/gamepad.js'
import { mouseLook, walkLens } from '../src/mouseLook.js'
import { firm } from '../src/tread.js'
import { eyeHeight, walker } from '../src/walk.js'
import { WalkKeys } from '../src/walkKeys.js'

const empty = { buildings: [], areas: [], roads: [], rails: [], lakes: [], lines: [], streams: [], waterways: [], route: [], outcrops: [] }
function on(ground) {
  const s = { mode: 'walk', season: 1, weather: 'clear', x: 0, z: 0, yaw: 0, pitch: 0 }
  const p = walker(empty, s, false, ground, undefined, [], undefined, { tread: () => firm, chance: () => 1 })
  return { s, p, eye: () => p.surface(s.x, s.z) + s.jump + eyeHeight(s) }
}
// The furthest the eye goes up or down from one frame to the next.
function jolt(ground, run) {
  const { p, eye } = on(ground)
  let most = 0, last = eye()
  for (let i = 0; i < 150; i++) {
    p.step(1 / 60, 0, -1, run)
    most = Math.max(most, Math.abs(eye() - last))
    last = eye()
  }
  return most
}
function pace(degrees, run) {
  const rise = Math.tan(degrees * Math.PI / 180), { s, p } = on((x, z) => -rise * z)
  for (let i = 0; i < 90; i++) p.step(1 / 60, 0, -1, run)
  const from = s.z
  for (let i = 0; i < 60; i++) p.step(1 / 60, 0, -1, run)
  return from - s.z
}

test('kerbs of any height are taken softly', () => {
  for (const high of [.03, .05, .064, .1]) {
    const edge = (x, z) => z < -3 ? high : 0
    assert.ok(jolt(edge, false) < .025, `${high} m walking: ${jolt(edge, false)}`)
    assert.ok(jolt(edge, true) < .03, `${high} m running: ${jolt(edge, true)}`)
  }
})

// Legs lift the body by 2.4 m in a second at most.
test('a steep hillside takes breath, a road does not', () => {
  for (const run of [false, true]) {
    const flat = pace(0, run)
    assert.ok(Math.abs(flat - (run ? 8 : 3.8)) < .1, flat)
    assert.ok(Math.abs(pace(8, run) - flat) < .1, 'a road up a hill')
    assert.ok(pace(45, run) < .7 * flat && pace(45, run) > 2.2, 'and still nobody crawls')
    assert.ok(pace(-20, run) >= flat - .01, 'downhill')
  }
  assert.ok(pace(20, true) < .9 * 8 && pace(30, true) < .6 * 8 && pace(30, true) > 3.8, 'a run gets slower first')
})

test('a tap between frames walks and turns once, even after a long frame', () => {
  for (const dt of [1 / 60, 1 / 30, .1]) {
    const keys = new WalkKeys(), { s, p } = on(() => 0)
    for (const key of ['w', 'l']) {
      keys.press(key, 200)
      keys.release(key, 200)
    }
    assert.deepEqual(keys.sample(0), { x: 0, z: 0, turn: 0 })
    const { x, z, turn } = keys.sample(dt)
    assert.ok(Math.abs(turn * dt + 1 / 60) < 1e-9)
    p.step(dt, x, z, false)
    assert.ok(s.z < 0)
    assert.deepEqual(keys.sample(dt), { x: 0, z: 0, turn: 0 })
    for (let i = 0; i < 45; i++) p.step(1 / 60, 0, 0, false)
    assert.ok(Math.abs(s.z + 3.8 / 60) < .001, String(s.z))
  }
})

test('two quick taps share a slow frame without exceeding a held step or spilling into the next', () => {
  const keys = new WalkKeys()
  for (const dt of [.04, .1]) {
    for (const key of ['w', 'j']) for (const time of [0, 50]) {
      keys.press(key, time)
      keys.release(key, time + 25)
    }
    const amount = Math.min(1, .05 / dt)
    assert.deepEqual(keys.sample(dt), { x: 0, z: -amount, turn: amount })
    assert.deepEqual(keys.sample(dt), { x: 0, z: 0, turn: 0 })
  }
})

test('held keys stop on release and shorter taps take their share of the frame', () => {
  const keys = new WalkKeys()
  keys.press('arrowright', 10)
  keys.press('j', 20)
  keys.release('j', 45)
  assert.deepEqual(keys.sample(.05), { x: 1, z: 0, turn: .5 })
  assert.deepEqual(keys.sample(.05), { x: 1, z: 0, turn: 0 })
  keys.add('arrowright') // Auto-repeat.
  keys.release('arrowright', 120)
  assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 0 })
})

test('stopping cancels a pending step and losing focus cancels all input', () => {
  const keys = new WalkKeys()
  keys.press('a', 1)
  keys.release('a', 30)
  keys.press('l', 20)
  keys.delete('a')
  assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: -1 })
  keys.press('arrowup', 60)
  keys.release('arrowup', 80)
  keys.add('shift')
  keys.clear()
  assert.equal(keys.release('l', 90), false)
  assert.equal(keys.has('shift'), false)
  assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 0 })
  // Outside a walk only the currently held keys count.
  keys.add('s')
  keys.release('s', 170)
  assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 0 })
})

const pad = more => ({ index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), ...more })

test('the D-pad picks a gift recipient without moving onto a preset or selecting the placeholder', () => {
  const chosen = []
  const field = {
    tagName: 'SELECT', value: '', options: ['', '0', '2', '1'].map(value => ({ value })),
    dispatchEvent(event) {
      assert.equal(event.type, 'change')
      assert.ok(event.bubbles)
      chosen.push(this.value)
    },
  }
  for (const by of [1, 1, 1, 1, -1]) assert.equal(adjustField(field, by), true)
  assert.deepEqual(chosen, ['0', '2', '1', '2'])
  // A departure has reset the selection. Either direction can start again.
  field.options.splice(2, 1)
  field.value = ''
  for (const by of [-1, -1, -1]) adjustField(field, by)
  assert.deepEqual(chosen.slice(4), ['1', '0'])
  field.disabled = true
  assert.equal(adjustField(field, 1), false)
  assert.equal(field.value, '0')
})

test('a horizontal pad press still adjusts a slider and leaves ordinary buttons to navigation', () => {
  const changes = []
  const range = {
    type: 'range', value: 5,
    stepDown() { this.value-- },
    stepUp() { this.value++ },
    dispatchEvent(event) { changes.push([event.type, this.value]) },
  }
  assert.equal(adjustField(range, -1), true)
  assert.equal(adjustField(range, 1), true)
  assert.deepEqual(changes, [['input', 4], ['input', 5]])
  assert.equal(adjustField({ tagName: 'BUTTON' }, 1), false)
})

test('a worn stick rests in the middle, and the way out is even', () => {
  assert.deepEqual(stick(.1, -.1), [0, 0])
  assert.ok(Math.abs(Math.hypot(...stick(0, -1)) - 1) < 1e-9)
  assert.ok(Math.hypot(...stick(.9, -.9)) <= 1.0001)
  const half = -stick(0, -.58)[1]
  assert.ok(half > .45 && half < .55, half)
  assert.ok(-stick(0, -.58, 1.7)[1] < half)
})

test('a button goes down once and comes up once, also when the pad is pulled out', () => {
  const p = pad()
  let list = [null, p]
  p.buttons[0].pressed = true
  const poll = gamepad(() => list)
  assert.deepEqual(poll().pressed, [], 'held already on arrival')
  p.buttons[0].pressed = false
  assert.deepEqual(poll().released, ['a'])
  p.buttons[0].pressed = true
  assert.deepEqual(poll().pressed, ['a'])
  assert.deepEqual(poll().pressed, [])
  list = []
  const gone = poll()
  assert.equal(gone.on, false)
  assert.deepEqual(gone.released, ['a'])
})

test('a browser blocking gamepads leaves controls available and releases held buttons once', () => {
  const p = pad()
  let denied = false, errors = 0
  const read = () => {
    if (!denied) return [p]
    errors++
    throw new DOMException('Gamepad access denied by policy', 'SecurityError')
  }
  const poll = gamepad(read)
  assert.ok(poll().on)
  p.buttons[0].pressed = true
  p.axes[1] = -1
  assert.deepEqual(poll().pressed, ['a'])
  denied = true
  const gone = poll()
  assert.equal(gone.on, false)
  assert.deepEqual(gone.move, [0, 0])
  assert.deepEqual(gone.released, ['a'])
  assert.deepEqual(poll().released, [])
  assert.equal(errors, 1, 'do not trigger another policy violation every frame')
  assert.equal(plugged(read), false)
})

test('leaving the window cancels a trigger without firing it or replaying a button from another tab', () => {
  const p = pad()
  let reads = 0
  const poll = gamepad(() => { reads++; return [p] })
  poll()
  p.axes[0] = 1
  p.buttons[6].pressed = true
  assert.deepEqual(poll().pressed, ['lt'])
  const away = poll(false)
  assert.deepEqual(away, { on: false, move: [0, 0], look: [0, 0], pressed: [], released: [] })
  p.buttons[6].pressed = false
  p.buttons[3].pressed = true
  assert.deepEqual(poll(false), away)
  assert.equal(reads, 2)
  assert.deepEqual(poll().pressed, [])
  p.buttons[3].pressed = false
  poll()
  p.buttons[3].pressed = true
  assert.deepEqual(poll().pressed, ['y'])
})

test('a trigger down on arrival cannot release a throw or cast started with the mouse', () => {
  const p = pad()
  const poll = gamepad(() => p.connected ? [p] : [])
  for (const entry of ['start', 'focus', 'connect']) {
    if (entry === 'focus') poll(false)
    if (entry === 'connect') {
      p.connected = false
      poll()
      p.connected = true
    }
    p.buttons[6].pressed = true
    p.buttons[7].value = .8
    assert.deepEqual(poll().pressed, [])
    poll()
    p.buttons[6].pressed = false
    p.buttons[7].value = 0
    assert.deepEqual(poll().released, [], entry)
    p.buttons[6].pressed = p.buttons[7].pressed = true
    assert.deepEqual(poll().pressed, ['lt', 'rt'])
    p.buttons[6].pressed = p.buttons[7].pressed = false
    assert.deepEqual(poll().released, ['lt', 'rt'])
  }
})

test('an unknown layout is left alone, and the pad in use counts', () => {
  const odd = pad({ mapping: '' }), a = pad(), b = pad({ index: 1 })
  let list = [odd]
  const poll = gamepad(() => list)
  assert.equal(poll().on, false)
  list = [a, b]
  a.axes[1] = -1
  assert.equal(poll().move[1], -1)
  b.buttons[2].pressed = true
  b.axes[1] = 1
  assert.equal(poll().move[1], 1)
})

test('a fast swipe still turns the view when only one mouse delta arrives per slow frame', () => {
  for (const delay of [16, 50, 80]) {
    const view = { yaw: 0, pitch: 0 }, look = mouseLook(view)
    for (let i = 0; i < 5; i++) {
      const point = { movementX: 70, movementY: -5, timeStamp: i * delay }
      if (delay === 80) point.getCoalescedEvents = () => [point]
      look.move(point)
    }
    assert.ok(Math.abs(view.yaw + 350 * .0023) < 1e-9, `${delay} ms frames, yaw ${view.yaw}`)
    assert.ok(Math.abs(view.pitch + 25 * .0023) < 1e-9)
  }
})

test('a stray mouse delta is not confirmed by a change of direction, a small correction or a long pause', () => {
  const view = { yaw: 0, pitch: 0 }, look = mouseLook(view)
  const move = (movementX, timeStamp) => look.move({ movementX, movementY: 0, timeStamp })
  assert.equal(move(70, 0), false)
  assert.equal(move(-70, 50), false)
  assert.equal(move(-70, 150), false)
  assert.equal(move(-30, 200), true)
  assert.ok(Math.abs(view.yaw - 30 * .0023) < 1e-9)
})

test('look speed, inverted look and field of view follow the settings', () => {
  const turned = taste => {
    const view = { yaw: 0, pitch: 0, fov: 70, walkLens: 70 }, look = mouseLook(view, taste)
    for (let i = 0; i < 4; i++) look.move({ movementX: 10, movementY: 10, timeStamp: 100 + 8 * i })
    return view
  }
  const usual = turned({ look: 1 }), quick = turned({ look: 2 }), over = turned({ look: 1, invert: true })
  assert.ok(Math.abs(usual.yaw) > .05)
  assert.ok(Math.abs(quick.yaw - 2 * usual.yaw) < 1e-9)
  assert.ok(Math.abs(over.pitch + usual.pitch) < 1e-9 && over.yaw === usual.yaw)
  assert.ok(walkLens(1280, 800, 80) < walkLens(1280, 800) && walkLens(1280, 800) < walkLens(1280, 800, 110))
  assert.equal(walkLens(390, 844), 73)
})

test('settings are kept, and a name is cleaned before it is shown', async () => {
  const kept = new Map([['kuznechnoe.look', '1.7'], ['kuznechnoe.lens', '400'], ['kuznechnoe.invert', 'true'], ['kuznechnoe.name', '<Аня "x">']])
  const store = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v), removeItem: k => kept.delete(k) }
  globalThis.window ??= {}
  const tab = new Map()
  const sessionStorage = { getItem: k => tab.get(k) ?? null, setItem: (k, v) => tab.set(k, v), removeItem: k => tab.delete(k) }
  Object.assign(window, { localStorage: store, sessionStorage, location: { protocol: 'https:', search: '' } })
  const { tune, tuning, tuningSheet, shown } = await import('../src/tuning.js')
  assert.deepEqual([tuning.look, tuning.lens, tuning.invert, tuning.stride, tuning.name], [1.7, 96, true, false, 'Аня x'])
  assert.equal(tuning.subtitles, 1)
  tune('subtitles', 2.5)
  assert.equal(kept.get('kuznechnoe.subtitles'), '2.5')
  assert.ok(!tab.has('kuznechnoe.subtitles'))
  assert.equal(shown('subtitles'), '250%')
  assert.match(tuningSheet({ sound: false }), /id="panel-display"[^]*?aria-valuetext="250%" data-tune="subtitles"/)
  tune('subtitles', 1)
  assert.equal(tuning.footsteps, .8)
  tune('footsteps', .55)
  assert.equal(kept.get('kuznechnoe.footsteps'), '0.55')
  assert.equal(shown('footsteps'), '55%')
  assert.equal(shown('volume'), '100%')
  assert.equal(tuning.compass, true)
  assert.equal(tuning.resolution, 1)
  tune('compass', false)
  tune('resolution', .8)
  assert.equal(shown('resolution'), '80%')
  assert.equal(kept.get('kuznechnoe.compass'), 'false')
  assert.equal(kept.get('kuznechnoe.resolution'), '0.8')
  const sheet = tuningSheet({ sound: true, fullscreen: false, enabled: false, labels: false })
  for (const tab of ['controls', 'display', 'audio']) {
    assert.ok(sheet.includes(`aria-controls="panel-${tab}"`))
    assert.ok(sheet.includes(`aria-labelledby="tab-${tab}"`))
  }
  for (const key of ['enabled', 'compass', 'fullscreen', 'labels'])
    assert.ok(sheet.includes(`aria-checked="false" data-tune="${key}"`))
  assert.doesNotMatch(tuningSheet({ sound: false }), /tab-audio|data-tune="fullscreen"/)
  assert.doesNotMatch(tuningSheet({ sound: false }), /data-tune="footsteps"/)
  tune('name', '  Bob &amp; Co  ')
  assert.equal(tuning.name, 'Bob amp Co')
  assert.equal(kept.get('kuznechnoe.name'), 'Bob amp Co')
  for (const touch of [false, true]) {
    const html = tuningSheet({ touch, sound: true })
    assert.match(html, /value="Bob amp Co"/)
    assert.match(html, /data-tune="footsteps"/)
    assert.equal(html.includes('data-tune="swipe"'), touch)
    assert.equal(html.includes('data-tune="stride"'), !touch)
  }
})

test('Display shows the longest interval in the report in either language', async t => {
  globalThis.window ??= {}
  const { tuningSheet, freezeSummary } = await import('../src/tuning.js')
  const language = await import('../src/language.js')
  const { toggleLanguage, english } = language
  t.after(() => { if (language.english !== english) toggleLanguage() })
  if (english) toggleLanguage()
  const freezes = { enabled: false, count: 3, longestMs: 3427 }
  assert.match(tuningSheet({ freezes }), /id="freezeLongest">[^<]*3,427 с</)
  assert.match(freezeSummary(351.4), /351,4 мс/)
  toggleLanguage()
  assert.match(tuningSheet({ freezes }), /id="freezeLongest">Longest interval 3.427 s</)
  assert.equal(freezeSummary(351.4), 'Longest interval 351.4 ms')
  assert.equal(freezeSummary(0), 'No pauses recorded yet')
})

test('only field of view previews the scene while dragging a settings slider', async t => {
  globalThis.window ??= {}
  const { tuning, tuningRange, tune } = await import('../src/tuning.js')
  const { look, volume, footsteps, resolution, lens, subtitles } = tuning
  t.after(() => {
    for (const [key, value] of Object.entries({ look, volume, footsteps, resolution, lens, subtitles })) tune(key, value)
  })
  const effects = [], controls = {
    sound: (volume, steps) => effects.push(['sound', volume, steps]),
    lens: across => effects.push(['lens', across]),
    resize: scale => effects.push(['resize', scale]),
  }
  function drag(key, ...values) {
    const input = { dataset: { tune: key }, nextElementSibling: {} }
    tuningRange(input, controls)
    for (const value of values) {
      input.value = String(value)
      input.oninput()
      assert.equal(tuning[key], value)
    }
    return input
  }
  drag('look', .9, 1.2, 1.5)
  drag('volume', .45, .5)
  drag('footsteps', .35)
  assert.deepEqual(effects.splice(0), [['sound', .45, footsteps], ['sound', .5, footsteps], ['sound', .5, .35]])
  const duration = drag('subtitles', 1.5, 2, 3)
  assert.equal(duration.nextElementSibling.textContent, '300%')
  assert.equal(duration.ariaValueText, '300%')
  const scale = drag('resolution', .9, .85, .75)
  assert.equal(scale.nextElementSibling.textContent, '75%')
  assert.deepEqual(effects, [])
  scale.onchange()
  drag('lens', 95, 97)
  assert.deepEqual(effects, [['resize', .75], ['lens', 95], ['lens', 97]])
})

test('checking the map releases movement and keeps crouch until the matching release', () => {
  for (const key of ['c', 'ctrlLeft', 'ctrlRight', 'touchCrouch', 'padDuck']) {
    const keys = new WalkKeys()
    keys.add(key)
    keys.press('w', 20)
    keys.press('j', 25)
    keys.release('j', 36)
    keys.add('stickRun')
    keys.stopMoving()
    assert.deepEqual([...keys], [key])
    assert.deepEqual(keys.sample(.05), { x: 0, z: 0, turn: 0 })
    assert.ok(keys.release(key, 61))
    keys.stopMoving()
    assert.equal(keys.size, 0)
  }
})

test('a fresh press takes over once and releases the previous controller’s crouch', () => {
  const a = pad({ axes: [-1, 0] }), b = pad({ index: 1, axes: [1, 0] })
  const poll = gamepad(() => [a, b])
  poll()
  a.buttons[1].pressed = true
  assert.deepEqual(poll().pressed, ['b'])
  b.buttons[2].pressed = true
  const first = poll()
  assert.deepEqual(first.released, ['b'])
  assert.deepEqual(first.pressed, ['x'])
  assert.ok(first.switched)
  for (let i = 0; i < 4; i++) {
    const next = poll()
    assert.deepEqual(next.move, [1, 0])
    assert.deepEqual(next.pressed, [])
    assert.deepEqual(next.released, [])
  }
  a.buttons[1].pressed = false
  assert.deepEqual(poll().released, [])
  a.buttons[7].value = .8
  const back = poll()
  assert.deepEqual(back.move, [-1, 0])
  assert.deepEqual(back.pressed, ['rt'])
  assert.deepEqual(back.released, ['x'])
})

test('disconnecting with another controller connected releases buttons without pretending to press any', () => {
  const a = pad(), b = pad({ index: 1 })
  const poll = gamepad(() => [a, b])
  poll()
  a.buttons[0].pressed = true
  assert.deepEqual(poll().pressed, ['a'])
  b.connected = false
  poll()
  b.buttons[2].pressed = true
  b.connected = true
  assert.deepEqual(poll().pressed, [])
  a.connected = false
  const next = poll()
  assert.equal(next.on, true)
  assert.deepEqual(next.released, ['a'])
  assert.deepEqual(next.pressed, [])
})

test('the same button on a new controller ends the old press and starts a new one', () => {
  const a = pad(), b = pad({ index: 1 })
  const poll = gamepad(() => [a, b])
  poll()
  a.buttons[0].pressed = true
  assert.deepEqual(poll().pressed, ['a'])
  b.buttons[0].pressed = true
  const next = poll()
  assert.deepEqual(next.released, ['a'])
  assert.deepEqual(next.pressed, ['a'])
  // Switch back with X while the old A is still physically down.
  a.buttons[2].pressed = true
  const back = poll()
  assert.deepEqual(back.released, ['a'])
  assert.deepEqual(back.pressed, ['x'])
  a.buttons[0].pressed = false
  assert.deepEqual(poll().released, [], 'the old A press already ended at the handoff')
})
