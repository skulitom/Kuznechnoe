// The pens of the map: src/sketch.js with just enough of a page around it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { installPageImports } from './pageParts.mjs'

installPageImports()
const nothing = () => {}
const element = () => {
  const names = new Set()
  return { style: { setProperty(name, value) { this[name] = value } }, getContext: () => new Proxy({}, { get: () => nothing, set: () => true }), querySelectorAll: () => [element(), element()],
    set className(all) { names.clear(); all.split(' ').forEach(n => names.add(n)) },
    classList: { add: n => names.add(n), remove: n => names.delete(n), contains: n => names.has(n), toggle: (n, on) => on ? names.add(n) : names.delete(n) } }
}
// Each curve remembers how many parts it has.
const curves = []
class Curve {
  parts = 0
  constructor() { curves.push(this) }
  moveTo() {}
  lineTo() {}
  bezierCurveTo() { this.parts++ }
}
const nodes = {}
Object.assign(globalThis, { innerWidth: 1000, innerHeight: 1000, devicePixelRatio: 1, window: {}, document: { getElementById: id => nodes[id] ??= element(), addEventListener: nothing }, Path2D: Curve })
const { sketchMap } = await import('../src/sketch.js')
const { sketchBook } = await import('../src/sketchPlan.js')

// A page with the map open, one pixel to the metre and its middle at 500, 480.
function page(t, { kept = {}, mouse = true, padded = false } = {}) {
  let time = 1000, wall = 1e6
  t.mock.method(performance, 'now', () => time)
  t.mock.method(Date, 'now', () => wall)
  const s = { mode: 'map' }, marks = [], bar = element(), view = { x: 0, z: 0, scale: 1 }
  const chart = { view, unproject: (x, y) => [view.x + (x - 500) / view.scale, view.z + (y - 480) / view.scale], point: (x, z) => [(x - view.x) * view.scale + 500, (z - view.z) * view.scale + 480], onto: nothing, people: nothing }
  const sketch = sketchMap({ s, chart, bar, icon: () => '', reduced: false, mouse: () => mouse, padded: () => padded, friends: () => ({ shown: [], mark: (who, kind) => marks.push([who, kind]) }), walker: () => null,
    refresh: () => sketch.tool ? sketch.show() : bar.className = 'dock', browser: { localStorage: kept, addEventListener: nothing } })
  const p = { sketch, s, chart, marks, kept, bar, app: nodes.app,
    wait(ms) { time += ms; wall += ms },
    // Some frames of the map.
    frames(n) { while (n--) { p.wait(16); sketch.step(.016) } },
    down: (x, y, e, many = false) => sketch.down({ pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: x, clientY: y, ...e }, many),
    move: (x, y, e) => sketch.move({ pointerId: 1, clientX: x, clientY: y, ...e }),
    up: e => sketch.up({ pointerId: 1, ...e }),
    cancel: e => sketch.cancel({ pointerId: 1, ...e }),
    // From one place to the next. Says whether that was drawing.
    stroke(points, e) {
      p.down(...points[0], e)
      for (const at of points.slice(1)) {
        p.wait(16)
        p.move(...at, e)
      }
      return p.up(e)
    },
    get lines() { return sketch.status().lines },
  }
  return p
}
const finger = { pointerType: 'touch' }, right = { button: 2, buttons: 2 }
const across = [[300, 500], [400, 500], [400, 600], [500, 600]]

test('a finger moves the map, and draws once it holds the pen', t => {
  const p = page(t, { mouse: false })
  p.down(300, 500, finger)
  assert.equal(p.move(400, 500, finger), false, 'the map may have it')
  assert.equal(p.up(finger), false)
  p.sketch.take('pen')
  assert.equal(p.stroke(across, finger), true)
  assert.equal(p.lines, 1)
  assert.equal(page(t, { kept: p.kept }).lines, 1, 'and it is kept at once')
  p.sketch.take(null)
  assert.equal(p.stroke(across, finger), false)
  assert.equal(p.lines, 1)
})

test('two fingers move the map also with the pen in hand', t => {
  const p = page(t, { mouse: false })
  p.sketch.take('pen')
  // The second finger comes a moment later, and the first has already drawn a little.
  p.down(300, 500, finger)
  p.wait(60)
  assert.ok(p.move(320, 510, finger))
  assert.equal(p.lines, 1)
  p.down(600, 500, { ...finger, pointerId: 2 }, true)
  assert.equal(p.lines, 0)
  for (const e of [finger, { ...finger, pointerId: 2 }]) assert.equal(p.move(350, 540, e), false)
  assert.equal(p.up({ ...finger, pointerId: 2 }), false)
  assert.equal(p.move(380, 540, finger), false, 'the finger that is left does not draw either')
  assert.equal(p.up(finger), false)
  // A line that has been on its way for longer stays.
  p.down(300, 500, finger)
  for (const [x, y] of across) {
    p.wait(150)
    p.move(x, y, finger)
  }
  p.down(600, 500, { ...finger, pointerId: 2 }, true)
  assert.equal(p.lines, 1)
  assert.equal(p.move(900, 900, finger), false)
})

test('two fingers never rub anything out, and a finger that the system takes away leaves no dot', t => {
  const p = page(t, { mouse: false })
  p.sketch.take('pen')
  p.stroke(across, finger)
  p.sketch.take('rubber')
  p.down(350, 500, finger)
  assert.equal(p.lines, 0)
  p.wait(80)
  p.down(600, 500, { ...finger, pointerId: 2 }, true)
  assert.equal(p.lines, 1, 'the first finger only came down to move the map')
  p.sketch.take('pen')
  p.down(700, 700, finger)
  p.wait(900)
  p.cancel(finger)
  assert.equal(p.lines, 1)
  assert.equal(p.up(finger), false)
  // What has been drawn until then stays.
  p.down(700, 700, finger)
  for (const x of [720, 740, 760]) {
    p.wait(200)
    p.move(x, 700, finger)
  }
  p.cancel(finger)
  assert.equal(p.lines, 2)
})

test('a save before touch cancellation does not leave a stray line on the next visit', t => {
  const p = page(t, { mouse: false })
  p.sketch.take('pen')
  p.stroke(across, finger)
  p.down(150, 150, finger)
  p.move(250, 150, finger)
  assert.equal(p.lines, 2)
  // A hidden page can save before the controls let go.
  assert.equal(p.sketch.save(), true)
  p.cancel(finger)
  assert.equal(p.lines, 1)
  assert.equal(page(t, { kept: p.kept }).lines, 1)
})

test('a retried save during an abandoned erasure keeps the restored line', t => {
  let blocked = true
  const kept = new Proxy({}, { set(target, key, value) {
    if (blocked) throw Error('storage busy')
    return Reflect.set(target, key, value)
  } })
  const p = page(t, { kept, mouse: false })
  p.stroke(across, right)
  assert.equal(p.sketch.save(), false)
  p.sketch.take('rubber')
  p.down(350, 500, finger)
  assert.equal(p.lines, 0)
  blocked = false
  assert.equal(p.sketch.save(), true)
  p.down(600, 500, { ...finger, pointerId: 2 }, true)
  assert.equal(p.lines, 1)
  assert.equal(page(t, { kept }).lines, 1)
})

test('the map can be moved on under a pen that rests, and opens without a pen', t => {
  const p = page(t)
  p.sketch.take('pen')
  p.down(500, 480)
  p.move(520, 480)
  for (let i = 0; i < 20; i++) {
    p.chart.view.x += 15
    p.wait(16)
    p.sketch.step(.016, true)
  }
  p.up()
  assert.equal(p.sketch.status().metres, 320)
  p.down(500, 480)
  p.move(560, 480)
  p.wait(400)
  p.sketch.close()
  assert.equal(p.sketch.tool, null)
  assert.equal(p.sketch.status().drawing, false)
  assert.equal(p.lines, 2)
})

test('a full map takes no more, also in the middle of a line, and the rubber lights up', t => {
  const p = page(t)
  p.sketch.take('pen')
  // Points that all lie on one line would be left out.
  const zigzag = (n, y) => Array.from({ length: n }, (_, i) => [i % 1000, y + 40 * (i % 2)])
  for (let i = 0; i < 12; i++) p.stroke(zigzag(990, 50 * i))
  const full = () => p.app.classList.contains('sketchFull') && nodes.pen.classList.contains('nudged'), quiet = () => (p.app.classList.remove('sketchFull'), nodes.pen.classList.remove('nudged'))
  assert.ok(!full())
  p.stroke(zigzag(990, 700))
  assert.ok(full())
  quiet()
  const { lines } = p
  p.stroke(across)
  assert.equal(p.lines, lines)
  assert.ok(full())
  quiet()
  p.sketch.undo()
  p.stroke(across)
  assert.equal(p.lines, lines)
  assert.ok(!full())
})

test('the right mouse button draws at once, and with the pen in hand it moves the map', t => {
  const p = page(t)
  assert.equal(p.stroke([[300, 500], [301, 501]], right), false, 'a click is not a line')
  assert.equal(p.stroke(across, right), true)
  assert.equal(p.stroke(across), false)
  assert.equal(p.lines, 1)
  p.sketch.take('pen')
  assert.equal(p.stroke(across), true)
  assert.equal(p.stroke(across, right), false)
  assert.equal(p.stroke(across, { shiftKey: true }), false)
  assert.equal(p.lines, 2)
  // A click with the pen is a dot, and does not choose a start for a walk.
  assert.equal(p.stroke([[700, 700]]), true)
  assert.equal(p.lines, 3)
  // Somebody who picks a start clicks where they want to begin.
  p.sketch.take(null)
  p.s.picking = true
  assert.equal(p.stroke(across, right), false)
  assert.equal(p.lines, 3)
})

test('a stylus draws by itself, and its other end rubs out', t => {
  const p = page(t, { mouse: false }), stylus = { pointerType: 'pen' }
  assert.equal(p.stroke([[300, 500]], stylus), false, 'a tap still opens what is there')
  assert.equal(p.stroke(across, stylus), true)
  assert.equal(p.lines, 1)
  p.stroke([[350, 450], [350, 550]], { ...stylus, button: 5, buttons: 32 })
  assert.equal(p.lines, 0)
})

test('the rubber takes whole lines, and each step can be undone', t => {
  const p = page(t)
  p.sketch.take('pen')
  p.stroke(across)
  p.stroke([[600, 300], [700, 300]])
  p.sketch.take('rubber')
  p.stroke([[350, 200], [350, 300]])
  assert.equal(p.lines, 2, 'nothing was there')
  p.stroke([[350, 450], [350, 550]])
  assert.equal(p.lines, 1)
  p.sketch.undo()
  assert.equal(p.lines, 2)
  // Both in one go, and both come back.
  p.stroke([[350, 450], [350, 550], [650, 550], [650, 250]])
  assert.equal(p.lines, 0)
  p.sketch.undo()
  assert.equal(p.lines, 2)
  // From here on the lines go in the order in which they were drawn.
  p.sketch.undo()
  assert.equal(p.lines, 1)
  p.sketch.undo()
  p.sketch.undo()
  assert.equal(p.lines, 0)
})

test('undo still reaches the original stroke after many erasures and a cancelled one', t => {
  const p = page(t)
  p.stroke(across, right)
  p.sketch.take('rubber')
  for (let i = 0; i < 31; i++) {
    p.stroke([[350, 500]])
    assert.equal(p.lines, 0)
    p.sketch.undo()
    assert.equal(p.lines, 1)
  }
  p.down(350, 500, finger)
  p.cancel(finger)
  assert.equal(p.lines, 1)
  p.sketch.undo()
  assert.equal(p.lines, 0)
})

test('two map windows keep independent strokes without bringing erased lines back', t => {
  for (const blank of [true, false]) {
    const kept = {}, first = page(t, { kept })
    if (!blank) first.stroke(across, right)
    const second = page(t, { kept })
    first.stroke([[100, 100], [200, 200]], right)
    second.stroke([[600, 600], [700, 600]], right)
    const start = blank ? 0 : 1
    assert.equal(page(t, { kept }).lines, start + 2)
    first.sketch.undo()
    assert.equal(page(t, { kept }).lines, start + 1)
    second.stroke([[700, 300], [800, 400]], right)
    assert.equal(page(t, { kept }).lines, start + 2)
    second.sketch.undo()
    second.sketch.undo()
    assert.equal(page(t, { kept }).lines, start)
  }
})

test('a line erased elsewhere stays gone when a stale window adds a new one', t => {
  const first = page(t)
  first.stroke(across, right)
  const second = page(t, { kept: first.kept })
  first.sketch.undo()
  second.stroke([[100, 100], [200, 200]], right)
  assert.equal(page(t, { kept: first.kept }).lines, 1)
})

test('an unavailable map can be saved again without wiping earlier drawings', t => {
  const first = page(t)
  first.stroke(across, right)
  let missed = false
  const brief = new Proxy(first.kept, {
    get(target, key) {
      if (missed) return target[key]
      missed = true
      throw Error('busy')
    },
  })
  assert.equal(page(t, { kept: brief }).lines, 1)
  let blocked = true
  const kept = new Proxy(first.kept, {
    get(target, key) {
      if (blocked) throw Error('storage unavailable')
      return target[key]
    },
  })
  const second = page(t, { kept })
  second.stroke([[100, 100], [200, 200]], right)
  assert.equal(second.sketch.save(), false)
  blocked = false
  assert.equal(second.sketch.save(), true)
  assert.equal(page(t, { kept }).lines, 2)
})

test('old strokes cannot recreate a cleared map or leak into a replacement game', t => {
  const first = page(t)
  first.stroke(across, right)
  const file = 'kuznechnoe.sketch.v1'
  delete first.kept[file]
  first.stroke([[100, 100], [200, 200]], right)
  assert.equal(first.sketch.save(), false)
  assert.equal(first.kept[file], undefined)
  const replacement = page(t, { kept: first.kept })
  replacement.stroke([[600, 600], [700, 600]], right)
  const saved = first.kept[file]
  assert.equal(first.sketch.save(), false)
  assert.equal(first.kept[file], saved)
  assert.equal(page(t, { kept: first.kept }).lines, 1)
})

test('what I have drawn is there on my next visit', t => {
  const first = page(t)
  first.stroke(across, right)
  first.stroke([[100, 100], [200, 200]], right)
  assert.equal(page(t, { kept: first.kept }).lines, 2)
  // A browser that keeps nothing, or rubbish.
  for (const kept of [Object.freeze({}), { 'kuznechnoe.sketch.v1': '{' }, { 'kuznechnoe.sketch.v1': '[7,{"a":[]}]' }]) {
    const p = page(t, { kept })
    assert.equal(p.lines, 0)
    p.stroke(across, right)
    assert.equal(p.lines, 1)
  }
})

test('keys take the pens, but only the bare ones', t => {
  const p = page(t), key = (k, more = {}) => p.sketch.key(more, k)
  assert.ok(key('p') && p.sketch.tool === 'pen')
  assert.ok(key('x') && p.sketch.tool === 'rubber')
  assert.ok(key('x') && p.sketch.tool === null)
  assert.equal(key('p', { ctrlKey: true }), false, 'the browser prints')
  assert.equal(key('x', { metaKey: true }), false)
  assert.equal(key('m'), false)
  p.stroke(across, right)
  assert.equal(key('z'), false, 'plain Z opens the phone')
  assert.equal(key('z', { ctrlKey: true, shiftKey: true }), false)
  assert.equal(p.lines, 1)
  assert.ok(key('z', { ctrlKey: true }))
  assert.equal(p.lines, 0)
  p.stroke(across, right)
  assert.ok(key('z', { metaKey: true }))
  assert.equal(p.lines, 0)
})

test('a gamepad draws through the middle while the map moves below it', t => {
  const p = page(t, { padded: true })
  p.sketch.press('pen')
  for (let i = 0; i < 30; i++) {
    p.chart.view.x += 10
    p.frames(1)
  }
  p.sketch.press('rubber')
  p.sketch.lift('rubber')
  assert.equal(p.sketch.status().drawing, true, 'the other trigger cannot lift the pen')
  p.sketch.lift('pen')
  p.chart.view.x += 500
  p.frames(5)
  assert.equal(p.lines, 1)
  assert.equal(p.sketch.status().drawing, false)
  p.chart.view.x = 150
  p.chart.view.z = -60
  p.sketch.press('rubber')
  for (let i = 0; i < 12; i++) {
    p.chart.view.z += 10
    p.frames(1)
  }
  p.sketch.lift('rubber')
  assert.equal(p.lines, 0)
})

test('moving the map with a finger cannot take the pen from a held trigger', t => {
  const p = page(t, { padded: true })
  p.sketch.press('pen')
  p.chart.view.x += 50
  p.frames(2)
  p.down(200, 100, finger)
  assert.equal(p.move(300, 100, finger), false)
  assert.equal(p.up(finger), false)
  assert.ok(p.sketch.status().drawing)
  p.down(100, 100, right)
  p.up(right)
  assert.ok(p.sketch.status().drawing)
  p.sketch.lift('pen')
  assert.equal(p.lines, 1)
  p.sketch.undo()
  assert.equal(p.lines, 0)
})

test('disconnecting a controller cannot make a dot or erase a line with a cancelled tap', t => {
  const p = page(t, { padded: true })
  p.sketch.press('pen')
  p.sketch.lift('pen', true)
  assert.equal(p.lines, 0)
  p.sketch.press('pen')
  p.sketch.lift('pen')
  assert.equal(p.lines, 1)
  p.sketch.press('rubber')
  assert.equal(p.lines, 0)
  p.sketch.lift('rubber', true)
  assert.equal(p.lines, 1)
})

test('whatever else needs the bar below the map takes the pen away', t => {
  const p = page(t)
  p.sketch.take('pen')
  p.frames(1)
  assert.equal(p.sketch.tool, 'pen')
  assert.ok(p.app.classList.contains('sketching'))
  p.bar.className = 'detail glass'
  p.frames(1)
  assert.equal(p.sketch.tool, null)
  assert.ok(!p.app.classList.contains('sketching'))
})

// The host of the walk, drawing on their own copy.
function friend(p, saved) {
  const book = sketchBook(saved), here = {}, there = {}
  book.own = 0
  p.sketch.begin(false)
  const f = { book, carry() {
    p.wait(120)
    for (let text; (text = p.sketch.next(here, true, 1));) book.receive(text, there, false, 1, Date.now())
    for (let text; (text = book.next(there, false, Date.now()));) p.sketch.receive(text, here, true, 0, 1)
  } }
  f.carry()
  return f
}

test('joining a walk in a second tab keeps the active stroke and its undo history', t => {
  for (const when of ['drawn', 'drawing', 'erased', 'erasing', 'cancel', 'trigger']) {
    const saved = { mark: 'Anna', lines: [['Anna123', 'W00W00']] }
    const p = page(t, { kept: { 'kuznechnoe.sketch.v1': JSON.stringify(saved) } })
    if (when === 'trigger') {
      p.sketch.press('pen')
      p.chart.view.z = -100
      p.frames(1)
    } else if (when === 'drawing') {
      p.down(...across[0], right)
      p.move(...across[1], right)
    } else p.stroke(across, right)
    if (['erased', 'erasing', 'cancel'].includes(when)) {
      p.sketch.take('rubber')
      p.down(350, 500)
      if (when === 'erased') p.up()
    }
    const host = friend(p, saved)
    host.carry()
    if (when === 'drawing') {
      p.move(...across[2], right)
      p.move(...across[3], right)
      p.up(right)
    } else if (when === 'trigger') {
      p.chart.view.z = -300
      p.frames(1)
      p.sketch.lift('pen')
    } else if (when === 'cancel') p.cancel()
    else {
      if (when === 'erasing') p.up()
      if (when !== 'drawn') p.sketch.undo()
    }
    host.carry()
    assert.equal(p.sketch.status().metres, 300, when)
    assert.equal(host.book.lines.size, 2, when)
    p.sketch.undo()
    host.carry()
    assert.equal(p.sketch.status().mine, 0, when)
    assert.deepEqual([...host.book.lines.keys()], ['Anna123'], when)
  }
})

test('on a walk a pencil shows when a friend draws, and the map opens where they did', t => {
  const p = page(t), f = friend(p)
  p.s.mode = 'walk'
  const id = f.book.begin(800, -300, Date.now())
  for (let i = 1; i < 6; i++) f.book.extend(id, 800 + 40 * i, -300 + 20 * (i % 2), Date.now())
  f.carry()
  assert.deepEqual(p.marks.at(-1), [0, 'pen'])
  assert.ok(p.app.classList.contains('sketched'))
  assert.equal(p.app.style['--sketcher'], '#68d5ff')
  const [left, top, right, bottom] = p.sketch.unseen
  assert.ok(left === 800 && right === 1000 && top === -300 && bottom === -280, [left, top, right, bottom].join())
  // It is there again for as long as they go on.
  const before = p.marks.length
  p.wait(20000)
  f.book.extend(id, 900, 100, Date.now())
  f.carry()
  assert.equal(p.marks.length, before + 1)
  p.s.mode = 'map'
  p.frames(2)
  assert.equal(p.sketch.unseen, null)
  assert.ok(!p.app.classList.contains('sketched'))
  // Only they themselves can rub it out while they are here. The rubber shakes its head.
  p.sketch.take('rubber')
  p.chart.view.x = 900
  p.stroke([[500, 0], [500, 900], [500, 0], [500, 900]])
  assert.equal(p.lines, 1)
  assert.ok(nodes.rubber.classList.contains('nudged'))
})

test('with the map open, the number of a friend who draws out of sight waits at the edge on that side', t => {
  nodes.sketch ??= element()
  const numbers = [], pen = new Proxy({}, { get: (_, key) => key === 'fillText' ? (text, x, y) => numbers.push([text, x, y]) : nothing, set: () => true })
  t.mock.method(nodes.sketch, 'getContext', () => pen)
  const q = page(t), g = friend(q)
  const dash = (x, z) => {
    const id = g.book.begin(x, z, Date.now())
    for (let i = 1; i < 6; i++) g.book.extend(id, x + 20 * i, z + 9 * (i % 2), Date.now())
    g.carry()
    numbers.length = 0
    q.frames(2)
    return numbers.at(-1)
  }
  const [who, x, y] = dash(-200, 100)
  assert.ok(who === '1' || who === 1)
  assert.ok(x > 200 && x < 500 && y > 500 && y < 640, `beside the line: ${x} ${y}`)
  const [, right] = dash(1500, 100)
  assert.ok(right > 940 && right < 1000, `at the right edge: ${right}`)
  assert.deepEqual(q.marks, [], 'and nothing at the numbers of the walk')
})

test('a friend’s line comes in pieces and grows evenly', t => {
  const p = page(t), f = friend(p)
  const id = f.book.begin(0, 0, Date.now()), sizes = []
  for (let piece = 0; piece < 4; piece++) {
    for (let i = 1; i <= 12; i++) f.book.extend(id, piece * 60 + i * 5, 30 * (i % 2), Date.now())
    f.carry()
    for (let i = 0; i < 20; i++) {
      p.frames(1)
      sizes.push(curves.at(-1).parts)
    }
  }
  const steps = sizes.slice(1).map((v, i) => v - sizes[i])
  assert.ok(steps.every(v => v >= 0 && v < 3), Math.max(...steps) + ' points in one frame')
  assert.ok(steps.filter(Boolean).length > 24, 'in many small steps')
  p.frames(60)
  assert.equal(curves.at(-1).parts, 48)
})

test('what a friend has drawn while I walked is there in full once I open the map', t => {
  const p = page(t), f = friend(p), id = f.book.begin(0, 0, Date.now())
  p.s.mode = 'walk'
  for (let i = 1; i <= 40; i++) f.book.extend(id, i * 5, 30 * (i % 2), Date.now())
  f.carry()
  p.wait(9000)
  p.s.mode = 'map'
  p.sketch.step(.016, true)
  p.frames(90)
  assert.equal(curves.at(-1).parts, 40)
  const { length } = curves
  p.frames(60)
  assert.equal(curves.length, length, 'then the map rests')
})
