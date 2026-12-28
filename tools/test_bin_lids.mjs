import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { drawBinLids, lidMounts } from '../src/binLids.js'
import { binCircuitView } from '../src/binCircuit.js'
import { binReplyView, clockInLids, knockBeats, tickLids } from '../src/binReply.js'
import { openings } from '../src/bins.js'
import { binKey } from '../src/claimPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { play } from '../src/gameMode.js'
import { drawLitter, weathered } from '../src/litterModel.js'
import { newBins, newOpenings } from '../src/litterPlan.js'
import { sampler } from '../src/paving.js'
import { pocket } from '../src/pocket.js'
import { binSpots, openBins, shopPoint } from '../src/shopPlan.js'
import { shiftAt } from '../src/shiftReader.js'
import { stairEntry, stairPoint } from '../src/stairPlan.js'
import { railPoint, stationBins } from '../src/stationPlan.js'

const read = name => readFileSync(new URL(`../public/geo/${name}`, import.meta.url))
const data = eastMap(JSON.parse(read('town.json'))), raw = read('height.bin')
const H = sampler(new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)))

function lids(mode) {
  play(mode)
  const scene = new T.Scene(), season = { value: new T.Vector3() }
  drawLitter({ scene, data, H, material: weathered(season), season, lay() {} })
  return scene.children.filter(m => m.name === 'bin lids')
}
test.afterEach(() => play('explore'))

test('one small cover per usable bin in story, clear of the opening and facing out', () => {
  const holes = () => openings(H, data.roads, newOpenings(data))
  const before = holes(), nearby = new Set()
  const cells = lids('tuesday')
  const mounts = new Map(lidMounts(cells[0].parent).map(m => [m.key, m.pose]))
  assert.deepEqual(holes(), before)
  const matrix = new T.Matrix4()
  for (const mesh of cells) {
    assert.equal(mesh.geometry, cells[0].geometry)
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, matrix)
      const p = new T.Vector3().setFromMatrixPosition(matrix)
      const normal = new T.Vector3(0, 0, 1).transformDirection(matrix)
      const b = before.find(bin => {
        const x = p.x - bin.x, z = p.z - bin.z
        return Math.hypot(x, z) < .65 && Math.abs(bin.y - p.y) < .12 &&
          Math.abs(normal.x * z - normal.z * x) < .005 && normal.x * x + normal.z * z > bin.wide
      })
      assert.ok(b)
      assert.ok(!nearby.has(b))
      assert.deepEqual(matrix.elements, mounts.get(binKey(b)).elements.map(Math.fround))
      nearby.add(b)
    }
  }
  assert.equal(nearby.size, before.length)
  for (const [i, u] of binSpots.entries()) {
    const [x, z] = shopPoint(u, 49.533)
    assert.equal([...nearby].some(b => b.x === x && b.z === z), openBins.includes(i))
  }
  assert.deepEqual(lids('explore'), [])
})

test('the folded paper, string and pencil can be seen looking down from a step away', () => {
  const [{ geometry, material }] = lids('tuesday')
  const sample = new T.Mesh(geometry, material), eye = new T.Vector3(0, .62, .96)
  function colour(x, y, z) {
    const ray = new T.Raycaster(eye, new T.Vector3(x, y, z).sub(eye).normalize())
    const [hit] = ray.intersectObject(sample)
    assert.ok(hit)
    return new T.Color().fromBufferAttribute(geometry.attributes.color, hit.face.a).getHex()
  }
  assert.equal(colour(-.02, -.045, .041), 0xe1d5b8)
  assert.equal(colour(-.02, -.02, .035), 0xeee3c7)
  assert.equal(colour(.106, -.032, .039), 0xc8ad7d)
  assert.equal(colour(.112, -.092, .036), 0x9b392b)
  assert.equal(colour(.108, -.158, .036), 0xc28425)
  assert.equal(colour(.1016, -.2452, .036), 0x373432)
})

function yard(reduced = false) {
  play('tuesday')
  const scene = new T.Scene()
  drawBinLids(scene, data, H, newBins(data), weathered({ value: new T.Vector3() }))
  const show = binReplyView(scene, reduced)
  const mount = ([x, z]) => lidMounts(scene).find(m => m.key === binKey({ x, z }))
  const [a, b] = openBins.map(i => mount(shopPoint(binSpots[i], 49.533)))
  function update(state) {
    show({ mode: 'walk', x: a.x, z: a.z, claimStage: 'posted', claimMark: 'pine', replyFrom: a.key, ...state })
    scene.updateMatrixWorld()
    return scene.children.filter(m => !m.isInstancedMesh && m.visible)
  }
  return { a, b, scene, update, mounts: lidMounts(scene), station: mount(railPoint(...stationBins[0])) }
}

const at = (sheet, mount) => new T.Vector3().setFromMatrixPosition(sheet.matrixWorld)
  .distanceTo(new T.Vector3().setFromMatrixPosition(mount.pose)) < .001

// Aim from the street (or from behind) at a point on the printed face in mm.
function print(sheet, mount, side) {
  const eye = new T.Vector3(0, .62, side * .96).applyMatrix4(mount.pose)
  return (x, y) => {
    const aim = new T.Vector3(side * x - 9, y + 14, side > 0 ? -10 : -12.4)
      .multiplyScalar(.001).applyMatrix4(sheet.matrixWorld)
    const [hit] = new T.Raycaster(eye, aim.sub(eye).normalize()).intersectObjects(sheet.parent.children)
    if (!hit) return
    assert.ok(hit.object === sheet)
    return new T.Color().fromBufferAttribute(sheet.geometry.attributes.color, hit.face.a).getHex()
  }
}

test('a personal copy answers at the other hinge, with punched edges and a legible mark on both faces', () => {
  const { a, b, update, station } = yard()
  assert.equal(update({ replyFrom: undefined }).length, 0)
  const strokes = { pine: [-51, 74], fish: [0, 62], moon: [-52, 83] }
  for (const claimMark of Object.keys(strokes)) {
    const sheets = update({ claimMark })
    assert.equal(sheets.length, 1)
    assert.ok(at(sheets[0], b))
    for (const side of [1, -1]) {
      const ink = print(sheets[0], b, side)
      for (const [mark, point] of Object.entries(strokes))
        assert.equal(ink(...point), mark === claimMark ? 0x243763 : 0xffedc2)
      assert.equal(ink(82, 72), undefined)
      assert.equal(ink(82, 78), 0xffedc2)
      assert.equal(ink(0, 108), 0x304775)
    }
  }
  assert.ok(at(update({ replyFrom: b.key })[0], a))
  const away = update({ x: station.x, z: station.z })
  assert.ok(away.some(m => at(m, station)))
  assert.ok(!away.some(m => at(m, b)))
  assert.equal(update({ mode: 'map' }).length, 0)
  assert.ok(at(update()[0], b))
  play('explore')
  assert.equal(update().length, 0)
})

test('two knocks lift the paper in stages while reduced motion shows a still, fully raised sheet', () => {
  function heights(reduced) {
    const { b, update } = yard(reduced)
    return [0, .32, .62, null].map(age => {
      const [sheet] = update({ knock: age === null ? null : { age, key: b.key } })
      const relative = cover(b).invert().multiply(sheet.matrixWorld)
      assert.ok(new T.Vector3().setFromMatrixPosition(relative).length() < .0001)
      return new T.Box3().setFromBufferAttribute(sheet.geometry.attributes.position).applyMatrix4(relative).max.y
    })
  }
  const [flat, first, second, end] = heights(false)
  assert.ok(flat < .01 && first > .04 && second > first + .04 && end > .11)
  assert.deepEqual(heights(true), [end, end, end, end])
})

function cover({ mesh, index }) {
  const matrix = new T.Matrix4()
  mesh.getMatrixAt(index, matrix)
  return matrix
}

test('only a nearby walker wearing the chip sees the service, even with shared power and a reply', () => {
  const { scene, a, b } = yard()
  const show = binCircuitView(scene, false)
  const s = { mode: 'walk', ...approach(a, 1), neural: true, overnight: { gear: true }, replyFrom: b.key }
  const lit = (patch = {}) => {
    show({ ...s, ...patch }, 3)
    return scene.children.filter(m => m.visible && m.name.endsWith('circuit'))
  }
  assert.equal(lit({ neural: false, hasToken: true, lidResponse: clockInLids([a, b], a) }).length, 0)
  assert.equal(lit({ overnight: { gear: false } }).length, 0)
  const active = lit()
  assert.ok(active.length && active.every(m => m.material.depthTest && !m.material.depthWrite))
  const ink = active[0].material.uniforms, full = ink.power.value
  lit(approach(a, 3.5))
  assert.ok(ink.power.value > 0 && ink.power.value < full)
  show(s, 4, a.pose.elements[13] + 8)
  assert.ok(active.every(m => !m.visible))
  for (const patch of [{ neural: false }, { sheltered: true }, { mode: 'map' }, { x: -9000 }]) {
    assert.equal(lit(patch).length, 0)
    assert.deepEqual(lit(), active)
  }
  play('explore')
  assert.equal(lit().length, 0)
})

test('the personal mark follows deliverable mail and clears on collection', () => {
  const { scene, a } = yard()
  const show = binCircuitView(scene, true)
  const s = { mode: 'walk', ...approach(a, 1), neural: true, overnight: { gear: true } }
  const faces = () => scene.children.filter(m => m.visible && m.name === 'bin circuit')
  show(s, 0)
  const plain = faces()[0].geometry
  const patterns = new Set()
  for (const claimMark of ['fish', 'pine', 'moon']) {
    show({ ...s, claimMark, replyFrom: a.key }, 1)
    const [sender, other] = faces()
    assert.equal(sender.geometry, plain)
    assert.equal(sender.material.uniforms.amber.value, 0)
    assert.equal(other.material.uniforms.amber.value, 1)
    assert.ok(other.geometry.index.count > plain.index.count)
    patterns.add(other.geometry)
    show({ ...s, claimMark, replyFrom: '*' }, 3)
    assert.equal(faces()[0].geometry, other.geometry)
  }
  assert.equal(patterns.size, 3)
  show(s, 6)
  assert.ok(faces().every(m => m.geometry === plain && !m.material.uniforms.amber.value))
})

test('the light travels with each hinge in turn and stays steady with reduced motion', () => {
  for (const reduced of [false, true]) {
    const { scene, a, b, update } = yard(reduced)
    const show = binCircuitView(scene, reduced)
    const lidResponse = clockInLids([a, b], a)
    const state = { mode: 'walk', ...approach(a, 1), neural: true, overnight: { gear: true }, lidResponse, replyFrom: undefined }
    function frame(age) {
      lidResponse.age = age
      update(state)
      show(state, age)
      const lids = scene.children.filter(m => m.visible && m.name === 'lid circuit')
      assert.deepEqual(lids.map(l => l.matrix), [cover(a), cover(b)])
      return lids.map(l => l.material.uniforms.front.value)
    }
    const first = frame(.65), second = frame(1.23)
    if (reduced) assert.deepEqual(first, second)
    else {
      assert.ok(first[0] > 0 && first[1] <= 0)
      assert.ok(second[0] > first[0] && second[1] > 0)
    }
  }
})

function approach(mount, distance) {
  const { x, z } = new T.Vector3(0, 0, distance).applyMatrix4(mount.pose)
  return { x, z, yaw: Math.atan2(x - mount.pose.elements[12], z - mount.pose.elements[14]) }
}

test('only the envelope in view stirs on the first outing, then the sender stays shut', () => {
  const { a, b, update } = yard()
  const slip = { claimStage: '', replyFrom: undefined }
  const closed = [cover(a), cover(b)]
  const both = () => [cover(a), cover(b)]
  const near = approach(a, 1.25)
  for (const patch of [{ stairStep: 25 }, { sheltered: true }, { ...approach(a, 6) }, { yaw: near.yaw + Math.PI }]) {
    update({ ...slip, ...near, ...patch })
    assert.deepEqual(both(), closed)
  }
  assert.equal(update({ ...slip, ...near }).length, 0)
  assert.notDeepEqual(cover(a), closed[0])
  assert.deepEqual(cover(b), closed[1])
  const version = a.mesh.instanceMatrix.version
  update({ ...slip, ...near })
  assert.equal(a.mesh.instanceMatrix.version, version)
  update({ ...near, hasEnvelope: true })
  assert.deepEqual(both(), closed)
  const [copy] = update(approach(b, 1.25))
  assert.deepEqual(cover(a), closed[0])
  assert.notDeepEqual(cover(b), closed[1])
  assert.ok(new T.Vector3().setFromMatrixPosition(cover(b).invert().multiply(copy.matrixWorld)).length() < .0001)
  update({ claimStage: 'copy', replyFrom: undefined })
  assert.deepEqual(both(), closed)
  const still = yard(true)
  still.update({ ...slip, ...approach(still.a, 1.25) })
  assert.deepEqual(cover(still.a), closed[0])
})

test('the seal rises above the blind side of the real courtyard bin on the way out', () => {
  for (const reduced of [false, true]) {
    const { mounts, update } = yard(reduced)
    const [x, z] = stairPoint(stairEntry.x, .21)
    const [aheadX, aheadZ] = stairPoint(stairEntry.x, 1)
    const yaw = Math.atan2(x - aheadX, z - aheadZ)
    const mount = mounts.find(m => Math.hypot(m.x - x, m.z - z) < 5)
    const closed = cover(mount)
    const state = { x, z, yaw, claimStage: '', replyFrom: undefined }
    const [paper] = update(state)
    assert.ok(paper, 'visible when leaving the building')
    const seal = new T.Vector3(-.009, .069, -.013).applyMatrix4(paper.matrixWorld)
    assert.ok(seal.y > mount.pose.elements[13] + .045)
    const eye = new T.Vector3(x, H(x, z) + 1.6, z)
    const ray = new T.Raycaster(eye, seal.clone().sub(eye).normalize())
    assert.ok(ray.intersectObject(paper).length > 0)
    assert.ok(ray.intersectObject(mount.mesh).every(hit => hit.distance > seal.distanceTo(eye)))
    assert.equal(cover(mount).equals(closed), reduced)
    for (const patch of [{ hasEnvelope: true }, { sheltered: true }, { stairStep: 25 }, { hasToken: true },
      { yaw: yaw + Math.PI }, { mode: 'map' }, { claimStage: 'copy' }]) {
      assert.equal(update({ ...state, ...patch }).length, 0)
      assert.deepEqual(update(state), [paper])
    }
    play('explore')
    assert.equal(update(state).length, 0)
    assert.deepEqual(cover(mount), closed)
  }
})

test('only the sounding cover kicks, with a stronger second impact, for the pencil copy and for a parcel', () => {
  for (const claimStage of ['posted', 'sent']) {
    const { a, b, station, update } = yard()
    const rest = [cover(a), cover(b)]
    const state = { claimStage, replyFrom: station.key }
    const [first, second] = [a, b].map(m => update(state).find(sheet => at(sheet, m)))
    assert.ok(first && second)
    const other = second.matrix.clone()
    const [one, two] = knockBeats
    const lid = age => {
      update({ ...state, knock: { key: a.key, age } })
      assert.deepEqual(cover(b), rest[1])
      assert.deepEqual(second.matrix, other)
      return cover(a)
    }
    assert.deepEqual(lid(0), rest[0])
    const low = lid(one / 2)
    assert.deepEqual(lid(one), rest[0])
    const high = lid((one + two) / 2)
    assert.deepEqual(lid(two), rest[0])
    const tip = new T.Vector3(.1016, -.2452, .036)
    assert.ok(tip.clone().applyMatrix4(low).y > tip.clone().applyMatrix4(rest[0]).y)
    assert.ok(tip.clone().applyMatrix4(high).y > tip.clone().applyMatrix4(low).y)
    lid(one / 2)
    update({ mode: 'map' })
    assert.deepEqual(cover(a), rest[0])
  }
})

test('the ticket stays put when the opposite cover has mail, including reduced motion', () => {
  for (const reduced of [false, true]) {
    const { a, b, update } = yard(reduced)
    const state = { benchFare: 'held', claimStage: 'sent' }
    const closed = [cover(a), cover(b)]
    const fare = update(state).find(m => at(m, a))
    const rest = fare.matrix.clone()
    update({ ...state, knock: { key: b.key, age: .27 } })
    assert.deepEqual(fare.matrix, rest)
    assert.deepEqual(cover(a), closed[0])
    assert.equal(cover(b).equals(closed[1]), reduced)
    update({ ...state, knock: { key: a.key, age: .27 } })
    assert.deepEqual([cover(a), cover(b)], closed)
  }
})

test('clocking in taps the two real covers beside the TV, nearest first, without signalling a delivery', () => {
  const { a, b, mounts, update } = yard()
  const bins = openings(H, data.roads, newOpenings(data))
  const plate = shiftAt(H), events = []
  const rest = mount => cover(mount).elements.every((v, i) => v === Math.fround(mount.pose.elements[i]))
  let response = clockInLids(bins, plate)
  const pair = [a, b].sort((p, q) => Math.hypot(p.x - plate.x, p.z - plate.z) - Math.hypot(q.x - plate.x, q.z - plate.z))
  for (const mount of pair) {
    response = tickLids(response, events.length ? .33 : .64, bin => events.push(bin))
    assert.equal(update({ claimStage: 'sent', replyFrom: undefined, lidResponse: response }).length, 0)
    assert.deepEqual(mounts.filter(m => !rest(m)).map(m => m.key), [mount.key])
    const relative = mount.pose.clone().invert().multiply(cover(mount))
    const pin = new T.Vector3(.086, .011, -.031)
    assert.ok(pin.clone().applyMatrix4(relative).distanceTo(pin) < .0001)
    const tip = new T.Vector3(.1016, -.2452, .036).applyMatrix4(relative)
    assert.ok(tip.z > .19 && tip.y > -.17)
    response = tickLids(response, .25, bin => events.push(bin))
    assert.equal(events.at(-1), bins.find(bin => binKey(bin) === mount.key))
    update({ replyFrom: undefined, lidResponse: response })
    assert.ok(mounts.every(rest))
  }
  assert.equal(tickLids(response, .6, bin => events.push(bin)), null)
  assert.deepEqual(events.map(binKey), pair.map(m => m.key))
  assert.equal(clockInLids([], plate), null)
  assert.equal(clockInLids(bins, { x: -9000, z: 20 }), null)
})

test('clock-in handles a missed frame, reduced motion, interruption and a real delivery', () => {
  const { a, b, update } = yard(true)
  const bins = openings(H, data.roads, newOpenings(data))
  const plate = shiftAt(H), taps = []
  const response = clockInLids(bins, plate)
  const frame = props => update({ claimStage: 'sent', replyFrom: undefined, lidResponse: response, ...props })
  const covers = () => [cover(a), cover(b)]
  const closed = covers()
  tickLids(response, .45, bin => taps.push(bin))
  frame()
  const still = covers()
  assert.notDeepEqual(still, closed)
  tickLids(response, .3, bin => taps.push(bin))
  frame()
  assert.deepEqual(covers(), still)
  for (const patch of [{ lidResponse: null }, { mode: 'map' }, { replyFrom: a.key }, { benchFare: 'held' }]) {
    frame(patch)
    assert.deepEqual(covers(), closed)
    frame()
    assert.deepEqual(covers(), still)
  }
  assert.equal(tickLids(response, 1, bin => taps.push(bin)), null)
  assert.equal(taps.length, 2)
  frame()
  assert.deepEqual(covers(), closed)
  play('explore')
  assert.equal(clockInLids(bins, plate), null)
})

test('the morning sample goes from the TV end to the other rim and gives way to a real reply', () => {
  const { mounts, update } = yard()
  const taps = clockInLids(mounts, shiftAt(H)).taps
  const [first, last] = taps.map(t => t.bin)
  const state = { routine: { collection: true }, claimStage: '', claimMark: undefined, replyFrom: undefined }
  const frame = (age, scheduled = true) => update({ ...state, lidResponse: { taps, age, scheduled } })
  const onHinge = (paper, mount) => new T.Vector3()
    .setFromMatrixPosition(cover(mount).invert().multiply(paper.matrixWorld)).length() < .0001
  assert.equal(frame(.25).length, 0)
  const [paper] = frame(.64)
  assert.ok(onHinge(paper, first))
  assert.equal(frame(.9).length, 0)
  assert.deepEqual(frame(1.28), [paper])
  assert.ok(onHinge(paper, last))
  assert.equal(frame(1.28, false).length, 0)
  assert.deepEqual(update(state), [paper])
  assert.ok(at(paper, last))
  for (const side of [1, -1]) {
    const ink = print(paper, last, side)
    assert.equal(ink(0, 55), 0xab3c29)
    assert.equal(ink(43, 68), 0x304775)
    assert.equal(ink(82, 72), undefined)
  }
  const closed = cover(last)
  update({ ...state, ...approach(first, 1.25) })
  assert.deepEqual(cover(last), closed)
  assert.ok(cover(first).elements.some((v, i) => v !== Math.fround(first.pose.elements[i])), 'an unposted lid moves on approach')
  update({ ...state, ...approach(last, 1.25) })
  assert.notDeepEqual(cover(last), closed)
  assert.ok(onHinge(paper, last))
  const [reply] = update({ ...state, replyFrom: last.key, claimStage: 'posted', claimMark: 'pine' })
  assert.equal(paper.visible, false)
  assert.ok(at(reply, first))
  assert.equal(print(reply, first, 1)(-51, 74), 0x243763)
})

test('late arrivals see their own sample until they post, with still lids in reduced motion', () => {
  const { mounts, update } = yard(true)
  const last = clockInLids(mounts, shiftAt(H)).taps[1].bin
  const closed = cover(last)
  const state = { ...approach(last, 1.25), routine: { collection: true }, claimStage: 'slip', replyFrom: undefined }
  const [paper] = update(state)
  assert.ok(at(paper, last))
  assert.deepEqual(cover(last), closed)
  for (const patch of [{ mode: 'map' }, { routine: { collection: false } }, { routine: null }, { hasToken: true },
    { neural: true }, { claimStage: 'copy' }, { knock: {} }, { benchFare: 'held' }, { x: last.x + 50 }]) {
    assert.ok(!update({ ...state, ...patch }).includes(paper))
    assert.deepEqual(update(state), [paper])
  }
  play('explore')
  assert.equal(update(state).length, 0)
})

test('only lids with a ready parcel show the ribbon, including opposite deliveries at two senders', () => {
  const { a, b, update } = yard()
  let storage = JSON.stringify({ neural: true, issued: true, food: { alenka: 2, buratino: 3 } })
  const load = () => pocket(undefined, () => ({ getItem: () => storage, setItem(_, data) { storage = data } }), null)
  let bag = load()
  const show = () => update({ replyFrom: bag.replyFrom, claimStage: bag.claimStage, claimMark: bag.claim.mark })
  assert.ok(bag.deposit('alenka', a.key) && bag.deposit('buratino', b.key, 1))
  assert.equal(show().length, 0)
  assert.ok(bag.expedite())
  const early = show()
  assert.equal(early.length, 1)
  assert.ok(at(early[0], b))
  bag.nextDay()
  bag = load()
  const both = show()
  assert.equal(both.length, 2)
  for (const mount of [a, b]) {
    const sheet = both.find(m => at(m, mount))
    for (const side of [1, -1]) {
      const ink = print(sheet, mount, side)
      assert.equal(ink(30, 46), 0xb8733e)
      assert.equal(ink(30, 79), 0xe2ab62)
      assert.equal(ink(37, 62), 0xab3c29)
    }
  }
  assert.ok(bag.collect(b.key, 'alenka'))
  const last = show()
  assert.equal(last.length, 1)
  assert.ok(at(last[0], a))
  assert.ok(bag.collect(a.key, 'buratino'))
  assert.equal(show().length, 0)
})

test('an unspent ticket lifts a chair flag at usable lids without hiding a parcel', () => {
  const { a, b, update } = yard(true)
  const ride = { replyFrom: undefined, claimStage: 'done', benchFare: 'held' }
  assert.equal(update({ ...ride, benchFare: 'tray' }).length, 0)
  const sheets = update(ride)
  assert.equal(sheets.length, 2)
  for (const mount of [a, b]) {
    const sheet = sheets.find(m => at(m, mount))
    for (const side of [1, -1]) {
      const ink = print(sheet, mount, side)
      assert.equal(ink(36, 54), 0x304775)
      assert.equal(ink(36, 82), 0xab3c29)
      assert.equal(ink(36, 40), 0xc0e0df)
    }
  }
  const both = update({ ...ride, replyFrom: a.key })
  assert.equal(print(both.find(m => at(m, a)), a, 1)(36, 54), 0x304775)
  assert.equal(print(both.find(m => at(m, b)), b, 1)(30, 46), 0xb8733e)
  assert.equal(update({ ...ride, benchFare: 'used' }).length, 0)
  assert.equal(update(ride).length, 2)
  play('explore')
  assert.equal(update(ride).length, 0)
})
