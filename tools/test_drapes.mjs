import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { advanceDrapes, drapeCovers, drapePoint, drapes, drapeTarget, drapeValid } from '../src/drapes.js'
import { windowAction } from '../src/casements.js'
import { flatLight, tiles } from '../src/flatLight.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { halfWidth, rise, stairBay, stairBlocked, stairPoint } from '../src/stairPlan.js'

const floor = stairBay.sill + flatStep * rise
const point = (u, d) => stairPoint(halfWidth + u, -flatDepth - d)
function stand(u, d) {
  const [x, z] = point(u, d)
  return { mode: 'walk', stairStep: flatStep, x, z }
}
function aim(s, u, d, y = 1.62) {
  const [x, z] = point(u, d)
  const ray = (x, y, z) => new T.Vector3(x - s.x, y - floor - 1.62, z - s.z).normalize()
  const target = ray(x, floor + y, z)
  s.yaw = Math.atan2(-target.x, -target.z)
  s.pitch = Math.asin(-target.y)
  return drapeTarget(s, floor + 1.62, p => ray(p.x, p.y, p.z).angleTo(target))
}

test('pull either edge from the room, leave the glass available in the middle, and reopen from the same spot', () => {
  for (const [index, standX, standD, left, right, middle] of [
    [0, 1.6, 7.3, .59, 2.49, 1.54],
    [1, 5.12, -3.3, 4.19, 5.82, 4.98],
    [2, 1.55, -4.2, .87, 1.97, 1.37],
  ]) {
    const s = stand(standX, standD), c = drapes[index]
    assert.ok(!stairBlocked(s.x, s.z, s), c.name)
    for (const x of [left, right]) {
      const target = aim(s, x, c.d, 1.85)
      assert.equal(target?.kind, 'fixture', c.name)
      assert.deepEqual(target.what, { act: 'draw', index })
      assert.ok(target.off < .001)
    }
    assert.equal(aim(s, middle, c.d), undefined)
    assert.equal(windowAction(s), 'openWindow')
    assert.ok(drapeValid(s, s, index, true))
    assert.ok(drapePoint(s, index).y > floor + 2)
    s[c.open] = true
    assert.ok(drapeCovers(s, c.name))
    assert.equal(windowAction(s), undefined)
    advanceDrapes(s, .25)
    assert.ok(s[c.at] > 0 && s[c.at] < 1)
    assert.ok(!drapeValid(s, s, index, false))
    assert.equal(aim(s, right, c.d), undefined)
    advanceDrapes(s, 1)
    assert.equal(s[c.at], 1)
    assert.equal(advanceDrapes(s, 1), false)
    assert.deepEqual(aim(s, middle, c.d)?.what, { act: 'part', index })
    assert.ok(drapeValid(s, s, index, false))
    s[c.open] = false
    advanceDrapes(s, .1)
    assert.ok(drapeCovers(s, c.name))
    assert.equal(windowAction(s), undefined)
    advanceDrapes(s, 0, true)
    assert.equal(s[c.at], 0)
    assert.equal(windowAction(s), 'openWindow')
  }
})

test('the host checks reach, posture, room, floor and the moving sash', () => {
  const s = stand(1.55, -4.2), index = 2, { x, z } = s
  assert.ok(drapeValid({ x, y: floor, z }, s, index, true))
  for (const pose of [
    stand(1.55, -3.55), stand(3.33, -4.2), { x, y: floor - 2.89, z }, { ...s, stairStep: flatStep + 16 },
    { ...s, seatYaw: 0 }, { ...s, jumping: true }, { ...s, onShoulders: true }, { ...s, binoculars: true },
  ]) assert.ok(!drapeValid(pose, s, index, true))
  for (const kitchen of [{ open: true, swing: 0 }, { open: true, swing: 1 }, { open: false, swing: .2 }]) {
    s.windows = { kitchen }
    assert.ok(!drapeValid(s, s, index, true))
    assert.equal(aim(s, 1.93, -5.175), undefined)
  }
})

test('the same cloth and rigid rings travel along the rails, meet and return exactly to their original positions', () => {
  const flat = new T.Group(), show = apartment(flat, () => new T.Texture())
  for (const c of drapes) {
    let rings, cloth
    flat.getObjectByName(c.name + 'Drapes').traverse(mesh => {
      if (mesh.isInstancedMesh) rings = mesh.instanceMatrix
      else if (mesh.isMesh) cloth = mesh.geometry.attributes.position
    })
    const rest = cloth.array.slice(), clips = rings.array.slice()
    const last = c.panels[0][2]
    const gap = () => rings.array[(last + 1) * 16 + 12] - rings.array[last * 16 + 12]
    const start = gap()
    assert.ok(Math.abs(start - (c.panels[1][0] - c.panels[0][1])) < .001)
    show({ [c.at]: .5, [c.open]: true })
    assert.ok(gap() < start && gap() > .1)
    show({ [c.at]: 1, [c.open]: true })
    assert.ok(gap() > .009 && gap() < .015)
    const edges = []
    for (let i = 0; i < cloth.count; i++)
      if (Math.abs(cloth.getX(i) - c.seam) < .04) edges.push(cloth.getX(i))
    assert.ok(Math.min(...edges) < c.seam && Math.max(...edges) > c.seam)
    for (let i = 0; i < clips.length; i++) if (i % 16 !== 12) assert.equal(rings.array[i], clips[i])
    const version = cloth.version
    show({ [c.at]: 1, [c.open]: true })
    assert.equal(cloth.version, version)
    show({})
    assert.deepEqual(cloth.array, rest)
    assert.deepEqual(rings.array, clips)
  }
})

test('drawing a pair softens its own daylight, keeps the room lamp usable, then restores full light', () => {
  const light = flatLight()
  function brightness(name) {
    const { x, y, w, h } = tiles[name], { width, data } = light.map.image
    const i = (y + (h >> 1)) * width + x + (w >> 1)
    return T.DataUtils.fromHalfFloat(data[4 * i + 1])
  }
  for (const [i, c] of drapes.entries()) {
    light.update({})
    const full = brightness(c.name)
    light.update({ [c.at]: .5 })
    const half = brightness(c.name)
    light.update({ [c.at]: 1 })
    const dimmed = brightness(c.name)
    assert.ok(dimmed > .1 && dimmed < half && half < full)
    assert.equal(light.uniforms.flatDrapes.value.getComponent(i), 1)
    light.update({ [c.at]: 1, lamps: { [c.name]: true } })
    assert.ok(brightness(c.name) > dimmed)
    light.update({})
    assert.equal(brightness(c.name), full)
  }
})
