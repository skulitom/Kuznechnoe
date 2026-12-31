import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { directLine } from '../src/directLine.js'
import { play } from '../src/gameMode.js'
import { sameOffer } from '../src/offers.js'
import { powerHouseFront } from '../src/powerHouse.js'
import { advanceHouse, directAt, houseAction, level, phoneAt, powerHouse, useHouse } from '../src/powerHousePlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function setup(extra = {}, reduced = false) {
  const [x, z] = powerHouse.point(3.36, 1.94), eye = () => level + 1.77
  const s = { mode: 'walk', x, z, timeOfDay: 'morning', weather: 'clear', season: 1, mains: 1, watch: { day: 1 }, ...extra }
  const heard = [], learned = new Set(), sound = kind => heard.push(kind)
  const dir = at => new T.Vector3(at.x - s.x, at.y - eye(), at.z - s.z)
  let looking
  function aim(at) {
    looking = dir(at)
    s.yaw = Math.atan2(-looking.x, -looking.z)
    s.pitch = Math.atan2(-looking.y, Math.hypot(looking.x, looking.z))
  }
  const line = directLine({ s, eye, sound, bag: { learn: key => learned.add(key) },
    offBy: at => looking.angleTo(dir(at)) })
  function run(n, dial = 0) {
    for (let i = 0; i < Math.round(n * 20); i++) {
      advanceHouse(s, .05, reduced, [], sound, dial)
      line.step(.05, reduced)
    }
  }
  function black(act) {
    aim(phoneAt)
    assert.equal(line.target(), undefined)
    const action = houseAction(s, eye())
    assert.equal(action.act, act)
    useHouse(s, action)
  }
  return { line, s, heard, learned, aim, run, black }
}

test('on return power, a ring before the last digit, a patient pilot, and an answer that belongs to the listener', () => {
  const { s, line, aim, run, black, heard, learned } = setup({ feederOn: true })
  black('lift')
  run(.5)
  black('dial')
  aim(directAt)
  run(2.5)
  assert.ok(!line.target())
  run(.45)
  assert.ok(s.dutyDialOpen && !s.dutyDialled)
  const call = line.target()
  assert.equal(call.act, 'answer')
  run(2)
  black('hang')
  assert.ok(!line.use(call))
  run(170)
  assert.deepEqual(heard, ['clink', 'clink'])
  assert.equal(learned.size, 0)
  aim(directAt)
  assert.ok(sameOffer(line.target(), call))
  assert.ok(line.use(call))
  run(.4)
  assert.ok(!line.target())
  run(1.5)
  assert.ok(learned.has('direct-line'))
  assert.ok(!sameOffer(line.target(), call))
  assert.ok(!line.use(call))
  assert.ok(line.use(line.target()))
  run(1)
  assert.ok(!s.direct)
  assert.deepEqual(heard.slice(-3), ['pickup', 'chalkKnock', 'clunk'])
})

test('the second voice on the aerial supplies the other path without the yard or a dial', () => {
  for (const n of [2, 3]) {
    const deck = { ...phoneAt, air: {} }
    const { line, s, black, aim, run, learned } = setup({ deck })
    black('lift')
    aim(directAt)
    run(1, n)
    assert.ok(!line.target())
    run(18, n)
    assert.equal(!!line.target(), n === 3)
    if (n === 3) {
      line.use(line.target())
      run(15, n)
      assert.ok(s.lastCall && learned.has('direct-line'))
      assert.ok(!s.feederOn && !s.dutyDialled)
    }
  }
})

test('no unsolicited answers on mains, in Explore or standing outside, and no dropped animation under reduced motion', () => {
  for (const mode of ['town', 'explore', 'outside', 'reduced']) {
    play(mode === 'explore' ? 'explore' : 'tuesday')
    const { line, s, black, aim, run, learned } = setup({ feederOn: mode !== 'town' }, mode === 'reduced')
    black('lift')
    run(.5)
    black('dial')
    if (mode === 'outside') [s.x, s.z] = powerHouse.point(3.33, -.2)
    aim(directAt)
    run(6)
    assert.equal(!!s.direct, mode === 'reduced')
    if (!s.direct) continue
    const offer = line.target()
    assert.equal(s.direct.shake, 0)
    assert.ok(line.use(offer))
    run(.05)
    assert.equal(s.direct.up, 1)
    assert.ok(learned.has('direct-line'))
    black('hang')
    s.watch.day++
    run(1)
    assert.ok(!s.direct)
  }
})

test('crossing the partition into the hall puts back the ivory phone even while a friend is dialling', () => {
  const { line, s } = setup({ dutyPhoneOpen: true, feederOn: true, dutyDialOpen: true, dutyDialSwing: .8 })
  line.step(.05)
  assert.ok(s.direct)
  const [x, z] = powerHouse.point(6.1, 1.1)
  Object.assign(s, { x, z })
  line.step(.05)
  assert.equal(s.direct, null)
  line.step(.05)
  assert.equal(s.direct, null)
})

test('two subscribers hear the shared dial, only an answerer sees the chair in the notebook', () => {
  const pair = [setup({ feederOn: true }), setup({ feederOn: true })]
  for (const p of pair) {
    Object.assign(p.s, { dutyPhoneOpen: true, dutyDialOpen: true })
    p.aim(directAt)
    p.run(5)
    assert.ok(p.line.target())
  }
  assert.ok(pair[0].line.use(pair[0].line.target()))
  for (const p of pair) p.run(2)
  assert.ok(pair[0].learned.has('direct-line'))
  assert.equal(pair[1].line.target().act, 'answer')
  assert.equal(pair[1].learned.size, 0)
})

test('the two handsets leave the paper and its five-castor shadow in clear view', () => {
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    const scene = new T.Scene()
    class Batch { face() {} finish() { return { material: { userData: {} } } } }
    const frame = () => ({ box() {}, local(x, y, z) {
      const [a, b] = powerHouse.point(x, -z)
      return new T.Vector3(a, level + y - powerHouse.sill, b)
    } })
    const update = powerHouseFront({ scene, Batch, frame, rod() {}, surface: () => new T.Texture() })
    const { s } = setup({ dutyPhoneSwing: 1, feederOn: true, direct: { up: 0 } })
    const eye = new T.Vector3(s.x, level + 1.77, s.z)
    update(eye, s)
    const paper = scene.getObjectByName('absent chair')
    if (mode === 'explore') {
      assert.equal(paper, undefined)
      continue
    }
    assert.ok(!paper.visible)
    const pilot = scene.getObjectByName('ivory pilot').material.color
    assert.equal(pilot.getHex(), 0x66ffbf)
    s.direct = { answered: true, up: 1 }
    update(eye, s)
    assert.equal(pilot.getHex(), 0xffdc82)
    scene.updateMatrixWorld()
    assert.ok(paper.visible)
    for (const [x, z] of [[0, 0], [0, -43], [-31, 38], [31, 38]]) {
      const to = paper.localToWorld(new T.Vector3(x, 0, z))
      const ray = new T.Raycaster(eye, to.sub(eye).normalize())
      assert.equal(ray.intersectObject(scene)[0].object.name, 'absent chair')
    }
  }
})
