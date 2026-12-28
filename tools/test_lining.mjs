import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, OrthographicCamera, Raycaster, Vector3 } from 'three'
import { canSet, seasonContacts, sharedDial } from '../src/dialPlan.js'
import { fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair, receiverName } from '../src/inspectCombine.js'
import { inspectionDrawing } from '../src/inspectionDrawing.js'
import { paperPlate, visiblePlate } from '../src/inspectFace.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { pocket } from '../src/pocket.js'
import { liningWire } from '../src/shoes.js'
import { collectToken } from './tokenFixture.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function walker(data = {}) {
  let value = JSON.stringify(data)
  const storage = { getItem: () => value, setItem: (_, v) => { value = v } }
  const load = () => pocket(undefined, () => storage, null)
  const bag = load(), others = [], s = { mode: 'walk' }
  const canLine = () => bag.neural && canSet(sharedDial(bag.dial, others), 'season')
  const combine = { canLine, fitCoat: part => bag.fitCoat(part, canLine()) }
  const row = (a, b) => combineChoices(s, bag, a, combine).find(r => r.id === b)
  const join = (id, choice) => joinPair(s, bag, id, choice, combine)
  const link = () => assert.ok(collectToken(bag) && bag.installChip())
  return { load, bag, others, s, row, join, link, fail() { storage.setItem = () => { throw Error('quota') } } }
}

test('the ticket, the pale thread and the live thread are separate discoveries', () => {
  const { bag, row, link, load, others } = walker()
  link()
  assert.ok(bag.learn('cuff'))
  const notes = () => fieldNotes({}, load(), 'coat')
  assert.deepEqual(notes().map(n => n.id), ['cuff'])
  assert.doesNotMatch(notes()[0].detail, /jacket|куртк/i)
  bag.tryLayer('coat')
  bag.buyFood(liningWire)
  assert.doesNotMatch(row('coat', liningWire).reason, /бесцветные|pale/)
  assert.ok(bag.learn('pale-stitches'))
  assert.match(row('coat', liningWire).reason, /бесцветные|pale/)
  others.push({ dial: 3 })
  assert.equal(row('coat', liningWire).action, 'fitCoat')
  assert.deepEqual(notes().map(n => n.id), ['cuff', 'pale-stitches'])
  assert.ok(bag.learn('four-stitches'))
  others.pop()
  assert.match(row(liningWire, 'coat').reason, /бесцветные|pale/)
  assert.deepEqual(notes(), savedDiscoveries(['cuff', 'pale-stitches', 'four-stitches'])[0].notes)
})

test('the season colours appear in order on the reverse, in 3D and on paper', () => {
  for (const seasonStitches of [false, true]) {
    const { root, dispose } = inspectModel({ inspectId: 'coat', seasonStitches })
    const patch = root.getObjectByName('stitches')
    const { color, position } = patch.geometry.attributes
    const dye = new Color(), holes = new Map()
    for (let i = 0; i < color.count; i++) {
      const hex = '#' + dye.fromBufferAttribute(color, i).getHexString()
      if (seasonContacts.includes(hex)) holes.set(hex, position.getX(i))
    }
    const colours = seasonStitches ? seasonContacts : []
    assert.deepEqual([...holes.keys()].sort((a, b) => holes.get(a) - holes.get(b)), colours)
    const drawing = inspectionDrawing('coat', { seasonStitches })
    assert.deepEqual(seasonContacts.filter(hex => drawing.includes(hex)).sort((a, b) => drawing.indexOf(a) - drawing.indexOf(b)), colours)
    const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 10)
    camera.position.z = 5
    camera.updateMatrixWorld()
    for (const [yaw, zoom, clear] of [[0, 1, false], [Math.PI, 1, true], [Math.PI, 50, false]]) {
      root.rotation.y = yaw
      root.updateMatrixWorld(true)
      camera.zoom = zoom
      camera.updateProjectionMatrix()
      assert.equal(visiblePlate(patch, camera), clear)
      assert.equal(paperPlate('coat', { yaw, zoom, pitch: 0, panX: 0, panY: 0 }, 640, 480).clear, clear)
    }
    dispose()
  }
})

test('a worn or pocketed jacket accepts one personal winding in either order after the last socket', () => {
  for (const worn of [true, false]) {
    const { bag, row, join, link, load } = walker()
    bag.tryLayer('coat')
    if (!worn) bag.toggleLayer('coat')
    bag.buyFood(liningWire, 2)
    bag.buyFood('dinamik')
    assert.equal(row('coat', liningWire).reason, row('coat', 'dinamik').reason)
    assert.ok(!bag.retrofit('coat') && !bag.fitCoat(liningWire, true))
    link()
    bag.takeDial(2)
    assert.equal(row(liningWire, 'coat').result, undefined)
    assert.ok(!bag.fitCoat(liningWire, false))
    bag.buyFood('transformator')
    assert.ok(bag.fitDial('transformator'))
    assert.ok(row('coat', 'dinamik').reason)
    const [a, b] = worn ? ['coat', liningWire] : [liningWire, 'coat']
    const choice = row(a, b)
    assert.equal(choice.action, 'fitCoat')
    assert.notEqual(receiverName({}, 'coat', bag), choice.result)
    assert.equal(bag.portions(liningWire), 2)
    assert.ok(join(a, choice))
    assert.ok(!join(a, choice))
    assert.equal(receiverName({}, 'coat', bag), choice.result)
    assert.equal(row(liningWire, 'coat').name, choice.result)
    assert.ok(row(a, b).reason)
    assert.equal(bag.portions(liningWire), 1)
    assert.equal(load().layer('coat'), worn)
    assert.ok(load().fitted('coat'))
    bag.nextDay()
    const next = load()
    assert.equal(next.layer('coat'), worn)
    assert.equal(next.hasLayer('coat'), worn)
    assert.equal(next.fitted('coat'), worn)
    if (!worn) assert.ok(next.tryLayer('coat') && next.fitted('coat'))
    next.clip('ear', null)
    next.nextDay()
    const bare = load()
    assert.ok(bare.tryLayer('coat') && !bare.fitted('coat'))
  }
})

test('a shared season dial powers separate repairs, with stale previews and failed saves spending nothing', () => {
  const host = walker(), guest = walker()
  host.link()
  guest.link()
  host.bag.takeDial(3)
  const { bag, others, row, join, load, s } = guest
  others.push(host.bag)
  bag.buyFood(liningWire)
  assert.ok(!bag.fitCoat(liningWire, true))
  bag.tryLayer('coat')
  const ready = row(liningWire, 'coat')
  assert.equal(ready.action, 'fitCoat')
  host.bag.fitDial()
  assert.ok(!join(liningWire, ready))
  host.bag.fitDial('transformator')
  s.mode = 'map'
  assert.ok(!join(liningWire, ready))
  s.mode = 'walk'
  bag.clip('ear', null)
  assert.ok(!join(liningWire, ready))
  bag.clip('ear', 'token')
  assert.equal(bag.portions(liningWire), 1)
  bag.eatFood(liningWire)
  assert.ok(!join(liningWire, ready))
  bag.buyFood(liningWire)
  assert.ok(join(liningWire, ready))
  assert.equal(bag.portions(liningWire), 0)
  assert.ok(load().fitted('coat') && !host.bag.fitted('coat'))
  host.bag.tryLayer('coat')
  host.bag.buyFood(liningWire)
  host.fail()
  assert.ok(!host.join('coat', host.row('coat', liningWire)))
  for (const copy of [host.bag, host.load()]) {
    assert.ok(!copy.fitted('coat'))
    assert.equal(copy.portions(liningWire), 1)
  }
})

test('unlinked saves and free roam cannot supply a working lining', () => {
  const data = { layers: ['coat'], wearing: ['coat'], fitted: ['coat'], food: { [liningWire]: 1 } }
  assert.ok(!walker(data).bag.fitted('coat'))
  play('explore')
  const { bag } = walker({ ...data, neural: true })
  assert.ok(!bag.fitted('coat') && !bag.fitCoat(liningWire, true))
})

test('turning the jacket over reveals the cut thread, then the actual coil, even while stowed', () => {
  const { bag, link } = walker()
  link()
  bag.tryLayer('coat')
  bag.toggleLayer('coat')
  bag.buyFood(liningWire)
  for (const lined of [false, true]) {
    if (lined) assert.ok(bag.fitCoat(liningWire, true))
    const snap = inspectSnapshot({}, bag, 'coat')
    assert.equal(snap.lined, lined)
    const { root, dispose } = inspectModel(structuredClone(snap))
    const patch = root.getObjectByName(lined ? liningWire : 'stitches')
    assert.ok(patch)
    for (const angle of [0, Math.PI]) {
      root.rotation.y = angle
      root.updateMatrixWorld(true)
      const p = patch.localToWorld(new Vector3(.039, 0, 0))
      const ray = new Raycaster(new Vector3(p.x, p.y, 1), new Vector3(0, 0, -1))
      const hit = ray.intersectObject(root)[0]
      assert.equal(hit.object === patch, angle !== 0)
    }
    dispose()
  }
})

test('the lining records each enamel stitch on its own side and carries both on the next morning', () => {
  const { bag, link, load } = walker()
  link()
  bag.tryLayer('coat')
  bag.buyFood(liningWire)
  assert.ok(bag.fitCoat(liningWire, true))
  for (const [side, mask] of [['heat', 2], ['cold', 3]]) {
    assert.ok(bag.redeemHatch(side))
    bag.nextDay()
    const snap = inspectSnapshot({}, load(), 'coat')
    assert.equal(snap.hatchMask, mask)
    const { root, dispose } = inspectModel(snap)
    const { color, position } = root.getObjectByName(liningWire).geometry.attributes
    const swatch = new Color(), pins = new Set()
    for (let i = 0; i < color.count; i++) {
      const hex = swatch.fromBufferAttribute(color, i).getHex()
      if (hex === 0xe8652d || hex === 0x8ccbdd) {
        assert.equal(position.getY(i) > 0, hex === 0xe8652d)
        pins.add(hex)
      }
    }
    assert.deepEqual(pins, new Set(mask === 2 ? [0xe8652d] : [0xe8652d, 0x8ccbdd]))
    dispose()
  }
})
