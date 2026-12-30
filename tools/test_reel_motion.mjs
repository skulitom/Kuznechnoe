import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { lasts, rodId } from '../src/fishPlan.js'

function angler(ice, aspect = 16 / 9) {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 100)
  const draw = carryView(camera, new T.Group()), [right, left] = camera.children
  const s = { mode: 'walk', food: rodId, foodLeft: 1, mealAge: Infinity, fling: Infinity, x: 0, z: 0, yaw: 0, pitch: -.1 }
  let time = 0
  return (stage, age, { dt = 1 / 60, reduced = false, visible = true, winding = true, refusal, force = .8 } = {}) => {
    s.line = { stage, age, ice, winding, force, out: true, id: 'okun', level: -1.6, x: 1, z: -6, bend: .42 }
    time += dt
    draw(s, { lift: 1, time, release: 9, refusal }, visible, 1, reduced)
    camera.updateMatrixWorld(true)
    if (!visible) {
      assert.equal(draw.tackle(), undefined, 'the hidden rod has no line attachment')
      assert.equal(right.visible, false)
      return { visible: left.visible }
    }
    const { palm, rod } = draw.tackle()
    // Observe the peg on the actual spinning mesh, including any shared wrist movement.
    const [x, y, , r] = rod.knob
    let drum
    rod.model.traverseVisible(o => { if (o.isMesh && o.position.y === y) drum = o })
    const peg = drum.localToWorld(new T.Vector3(x, 0, r))
    return { visible: left.visible, at: left.position.clone(), screen: left.position.clone().project(camera),
      turn: left.quaternion.clone(), grip: right.position.clone(), angle: drum.rotation.x, gap: peg.distanceTo(left.position), palm }
  }
}

test('the fingers reach the peg before winding, follow a whole turn and stay put when winding pauses', () => {
  for (const ice of [false, true]) for (const aspect of [.46, 16 / 9]) {
    const frame = angler(ice, aspect)
    assert.ok(!frame('bite', .9).visible)
    let prev = frame('playing', 0, { dt: .3 })
    assert.ok(prev.screen.y < -1 && prev.gap > .15)
    for (let i = 1; i <= 80; i++) {
      const next = frame('playing', i / 60, { refusal: i === 42 ? .5 : 1 })
      assert.ok(next.visible && next.at.distanceTo(prev.at) < .065)
      if (i < 10) assert.equal(next.angle, 0)
      if (i > 18) assert.ok(next.gap < 1e-7)
      prev = next
    }
    assert.ok(prev.angle > 2 * Math.PI)
    const pause = frame('playing', 1.4, { winding: false })
    assert.equal(pause.angle, prev.angle)
    assert.ok(pause.gap < 1e-7)
    // A snapped line is wound back without starting a second reach.
    const back = frame('back', 0)
    assert.ok(back.gap < 1e-7 && back.angle > pause.angle)
    for (let i = 0; i < 14; i++) prev = frame('ready', 0)
    assert.ok(prev.visible && prev.screen.y < -1)
    assert.ok(!frame('ready', 0, { dt: .1 }).visible)
  }
})

test('the reel grip changes below view and the fish lands exactly on the open glove', () => {
  const frame = angler(false)
  let prev = frame('playing', 1)
  for (let i = 0; i <= 63; i++) {
    const next = frame('lifting', i / 60)
    assert.ok(next.visible && !next.palm.visible)
    assert.ok(next.at.distanceTo(prev.at) < .08 && next.turn.angleTo(prev.turn) < .12)
    if (i === 17) assert.ok(next.screen.y < -1)
    prev = next
  }
  const landing = prev.palm.matrixWorld.clone()
  const caught = frame('caught', 0)
  assert.ok(caught.palm.visible && caught.palm === prev.palm)
  assert.ok(landing.elements.every((x, i) => Math.abs(x - caught.palm.matrixWorld.elements[i]) < 1e-7))
  const winter = angler(true)
  winter('playing', 1)
  assert.ok(!winter('lifting', lasts.lifting / 2).visible)
})

test('putting the rod away cancels the reach and reduced motion skips all extra movement', () => {
  const frame = angler(false)
  frame('waiting', 1)
  assert.ok(frame('back', .1, { dt: .1 }).visible)
  assert.ok(!frame('back', .1, { visible: false }).visible)
  assert.ok(!frame('ready', 0).visible)
  const first = frame('playing', 0, { reduced: true }), later = frame('playing', .4, { reduced: true })
  assert.ok(first.visible && first.gap < 1e-7 && first.at.equals(later.at))
  assert.ok(!frame('ready', 0, { reduced: true }).visible)
  const load = frame('swing', .8, { dt: .1 })
  const thrown = frame('flying', .1, { dt: .1 })
  assert.ok(thrown.grip.z < load.grip.z - .05)
  assert.ok(frame('swing', .8, { reduced: true }).grip.equals(frame('flying', .1, { reduced: true }).grip))
})
