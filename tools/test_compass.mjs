import { registerHooks } from 'node:module'
import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'

registerHooks({ load: (url, from, next) => url.endsWith('.css') ? { format: 'module', shortCircuit: true, source: '' } : next(url, from) })
globalThis.document = { documentElement: {} }
const { bearing, compass, winds } = await import('../src/compass.js')
const { toggleLanguage } = await import('../src/language.js')

// The strip as it stands on the page: letters at their places, moved as a whole.
function page() {
  const strip = { style: {}, set innerHTML(text) { strip.letters = [...text.matchAll(/left:(-?\d+)px">([^<]+)</g)].map(([, at, name]) => ({ at: +at, name })) } }
  const classes = new Set()
  const classList = { toggle: (key, active) => active ? classes.add(key) : classes.delete(key) }
  const root = { set innerHTML(_) {}, children: [strip, {}], classList }, dial = compass(root), moved = () => +/translateX\((-?[\d.]+)px\)/.exec(strip.style.transform)[1]
  // What stands within `reach` pixels of the mark in the middle.
  return { dial, strip, moved, classes, seen: reach => strip.letters.map(({ at, name }) => ({ off: at + moved(), name })).filter(({ off }) => Math.abs(off) <= reach) }
}
const facing = degrees => -degrees * Math.PI / 180

test('the letter in the middle is where one faces', () => {
  const { dial, seen } = page()
  dial.print()
  // The world has +x to the east and +z to the south, and a view looks along (-sin yaw, -cos yaw).
  for (const [yaw, x, z] of [[0, 0, -1], [-Math.PI / 2, 1, 0], [Math.PI, 0, 1], [Math.PI / 2, -1, 0]]) {
    assert.ok(Math.abs(-Math.sin(yaw) - x) < 1e-9 && Math.abs(-Math.cos(yaw) - z) < 1e-9)
    dial.turn(yaw)
    const [{ off, name }] = seen(5)
    assert.equal(off, 0)
    assert.equal(name, z < 0 ? winds()[0] : x > 0 ? winds()[2] : z > 0 ? winds()[4] : winds()[6])
  }
})

test('turning right brings what is to the right into the middle, without a gap anywhere', () => {
  const { dial, seen, moved } = page()
  dial.print()
  let last
  for (let degrees = -400; degrees < 800; degrees += 7) {
    dial.turn(facing(degrees))
    // As far as one sees at a time there is a letter for every eighth of a turn.
    const around = seen(125)
    assert.ok(around.length >= 2 && around.at(-1).off > 34 && around[0].off < -34, degrees + ': ' + JSON.stringify(around))
    for (let i = 1; i < around.length; i++) {
      assert.equal(around[i].off - around[i - 1].off, 90)
      assert.equal((winds().indexOf(around[i - 1].name) + 1) % 8, winds().indexOf(around[i].name))
    }
    if (last !== undefined && moved() < last) assert.ok(last - moved() < 15)
    last = moved()
  }
})

test('it follows any number of turns, and stands still while nobody turns', () => {
  assert.equal(Math.round(bearing(facing(725))), 5)
  assert.equal(Math.round(bearing(facing(-90))), 270)
  const { dial, strip } = page()
  dial.print()
  dial.turn(1)
  let writes = 0
  strip.style = { set transform(_) { writes++ } }
  dial.turn(1)
  dial.turn(1.0001)
  assert.equal(writes, 0)
  dial.turn(1.02)
  assert.equal(writes, 1)
})

test('both languages have eight directions of their own', () => {
  const first = winds()
  toggleLanguage()
  const second = winds()
  toggleLanguage()
  assert.equal(new Set(first).size, 8)
  assert.equal(new Set(second).size, 8)
  assert.ok(first.every((name, i) => name !== second[i]))
})

test('only the Story compass drifts, marks its uncertainty and settles on the true heading again', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { dial, moved, classes, seen } = page(), yaw = facing(180)
  dial.print()
  dial.turn(yaw, 20)
  assert.ok(classes.has('uncertain'))
  const first = moved()
  dial.turn(yaw, 15)
  assert.notEqual(moved(), first)
  for (let left = 20; left > 0; left -= .25) {
    dial.turn(yaw, left)
    assert.ok(Math.abs(moved() + 360) <= 60)
    assert.equal(bearing(yaw), 180)
  }
  dial.turn(yaw, 0)
  assert.equal(moved(), -360)
  assert.ok(!classes.has('uncertain'))
  dial.turn(0, 20)
  assert.ok(seen(125).length >= 2)
  play('explore')
  dial.turn(0, 20)
  assert.equal(moved(), 0)
  assert.ok(!classes.has('uncertain'))
})

test('reduced motion keeps a fixed offset until recovery and turning still moves the strip', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const { dial, moved, classes } = page()
  dial.turn(facing(90), 20, true)
  const first = moved()
  assert.notEqual(first, -180)
  assert.ok(classes.has('uncertain'))
  dial.turn(facing(90), 1, true)
  assert.equal(moved(), first)
  dial.turn(facing(135), 1, true)
  assert.equal(moved(), first - 90)
  dial.turn(facing(135), 0, true)
  assert.equal(moved(), -270)
  assert.ok(!classes.has('uncertain'))
})
