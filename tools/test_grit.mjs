// Sand and gravel: the painted squares, the code that lays them on the ground, what the
// feet hear on them and the prints that shoes leave.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'
import { bendSpot } from '../src/bendRoadPlan.js'
import { railPoint } from '../src/stationPlan.js'
import { footing } from '../src/footing.js'
import { gritTexture, isLoose, leanFirst, looseGround } from '../src/grit.js'
import { gritLayers } from '../src/gritLayers.js'
import { sandLife, sandPrints } from '../src/sandPrints.js'
import { landscapeTextures } from '../src/sceneAssets.js'

const size = 256, square = gritLayers(size), layer = size * size * 4
const point = (which, x, y) => which * layer + 4 * (((y + size) % size) * size + (x + size) % size)
const mean = (which, channel) => {
  let sum = 0
  for (let i = channel; i < layer; i += 4) sum += square.data[which * layer + i]
  return sum / layer * 4 / 255
}

test('stones, trodden sand and grass repeat without a seam and are the same on every visit', () => {
  assert.equal(square.data.length, 3 * layer)
  assert.deepEqual([square.width, square.height, square.depth], [size, size, 3])
  assert.deepEqual(gritLayers(size).data, square.data)
  for (const which of [0, 1, 2]) for (const channel of [0, 1, 2, 3]) {
    // Neighbours differ across the edges by as much as they do inside.
    const step = (x, y, dx, dy) => Math.abs(square.data[point(which, x, y) + channel] - square.data[point(which, x + dx, y + dy) + channel])
    let edge = 0, inside = 0
    for (let i = 0; i < size; i++) {
      edge += step(-1, i, 1, 0) + step(i, -1, 0, 1)
      for (const at of [31, 90, 150, 211]) inside += (step(at, i, 1, 0) + step(i, at, 0, 1)) / 4
    }
    assert.ok(edge < 1.4 * inside + size, `layer ${which}, channel ${channel}: ${edge} ${inside}`)
  }
})

test('far away the relief blurs to level ground of the same brightness', () => {
  for (const which of [0, 1, 2]) for (const channel of [0, 1]) assert.ok(Math.abs(mean(which, channel) - .5) < .01, `${which} ${channel} ${mean(which, channel)}`)
  // The shader takes these as the middle tones, see sandTone and looseGround.
  assert.ok(Math.abs(mean(1, 2) - .486) < .02 && Math.abs(mean(1, 3) - .5) < .02)
  // Not a chequerboard: the sand has places both well above and well below the middle.
  let high = 0, low = 0
  for (let i = 3; i < layer; i += 4) {
    const h = square.data[layer + i] / 255
    if (h > .7) high++
    if (h < .3) low++
  }
  assert.ok(high > .05 * size * size && low > .05 * size * size)
})

test('the blades cover the ground, a few of them dry, and a meadow is as bright close by as farther off', () => {
  // The size that phones paint, and the numbers of the ground's shader in landscape.js.
  const all = 512 * 512, { data } = gritLayers(512)
  let bare = 0, dry = 0, light = 0, open = 0
  for (let i = 8 * all; i < 12 * all; i += 4) {
    const tone = data[i + 2] / 255, high = data[i + 3] / 255
    bare += high < .1
    dry += tone > .8
    light += (.28 + 1.34 * high) * (.45 + 1.3 * Math.min(tone, .72))
    open += high > .86 - .62 * .5
  }
  assert.ok(bare < .2 * all, `${bare / all} of the ground shows`)
  assert.ok(dry > .02 * all && dry < .1 * all, `${dry / all} is dry`)
  assert.ok(Math.abs(light / all - 1) < .06, `${light / all} as bright`)
  // Where half of the ground is green, about half of the points are blades.
  assert.ok(Math.abs(open / all - .5) < .06, `${open / all} at one half`)
})

test('the paint shop works the squares out, and the page does if there is none', () => {
  const orders = []
  const ordered = gritTexture({ order: (...order) => orders.push(order) }, 64)
  assert.deepEqual(orders[0][1], ['gritLayers', 64])
  assert.equal(ordered.image.data, null)
  const own = gritTexture(undefined, 64)
  assert.equal(own.image.data.length, 3 * 4 * 64 * 64)
  assert.equal(own.flipY, false)
  assert.ok(own.version > ordered.version)
  // Nobody downloads the photograph of sand that this replaced.
  assert.ok(!landscapeTextures.includes('aerial_sand'))
})

const plain = () => ({
  uniforms: {},
  vertexShader: 'void main() {\n#include <begin_vertex>\n}',
  fragmentShader: 'void main() {\nstony=.5;\n#include <normal_fragment_maps>\n}',
})
const count = (text, part) => text.split(part).length - 1
test('the ground gets one more picture, one place and one tilt, in the order that light needs', () => {
  const assets = { grits: {} }, shader = plain()
  looseGround(shader, assets, 'weather.z')
  // Its own word for snow, which the rain in atmosphere.js asks for as well.
  assert.equal(count(shader.fragmentShader, '#define LYING_SNOW (weather.z)'), 1)
  assert.ok(shader.fragmentShader.includes('length(vViewPosition),LYING_SNOW)'))
  assert.equal(shader.uniforms.grits.value, assets.grits)
  assert.equal(count(shader.fragmentShader, 'uniform mediump sampler2DArray'), 1)
  for (const code of [shader.vertexShader, shader.fragmentShader]) assert.equal(count(code, 'varying vec2 courtXY;'), 1)
  // Ground that already knows its place keeps it.
  const placed = plain()
  for (const part of ['vertexShader', 'fragmentShader']) placed[part] = 'varying vec2 courtXY;' + placed[part]
  looseGround(placed, assets)
  for (const part of ['vertexShader', 'fragmentShader']) assert.equal(count(placed[part], 'varying vec2 courtXY;'), 1)
  assert.equal(count(placed.vertexShader, 'courtXY='), 0)
  // The code of the flashlight comes first and uses the tilt.
  assert.ok(isLoose(shader.fragmentShader) && !isLoose(plain().fragmentShader))
  const lit = leanFirst('vec3 beam() { return lean; }' + shader.fragmentShader)
  assert.equal(count(lit, 'vec3 lean='), 1)
  assert.ok(lit.indexOf('vec3 lean=') < lit.indexOf('beam()'))
})

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8'))), under = footing(town)
const heard = (x, z, more) => under({ x, z, season: 1, ...more })
test('feet hear the loose ground that is drawn', () => {
  for (const [x, z] of [[-845, -1517], [-812, -1527], [-274, -400], [-268, -388], [1800, 322]]) assert.equal(heard(x, z), 'sand', `${x} ${z}`)
  // The car park of the beach, a track in the pine hollow and the floor of the quarry.
  for (const [x, z] of [[-818.1, -1573.4], [-838, -1578], [1770.9, 328.8], [700, -1500], [953, -1519]]) assert.equal(heard(x, z), 'gravel', `${x} ${z}`)
  // Not the grass around them.
  for (const [x, z] of [[-274, -375], [-255, -400], [-845, -1600]]) assert.ok(!['sand', 'gravel'].includes(heard(x, z)), `${x} ${z}`)
  // Boulders and slabs on loose ground stay what they are.
  assert.equal(under({ x: 700, z: -1500, season: 1 }, false, { on: 'stone' }), 'stone')
})

test('feet hear the grit at the station bend, before the platform, and inside the substation', () => {
  const is = (kind, places, more) => { for (const [x, z] of places) assert.equal(under({ x, z, season: 1 }, false, more), kind, `${x} ${z}`) }
  // The open shoulder and the new pavements are loose. The road between them is not.
  is('gravel', [bendSpot(52, 6.2), bendSpot(60, 6.2), bendSpot(80, 6)])
  is('gravel', [bendSpot(30, 6.8), bendSpot(20, -5)], { raised: .15 })
  is('asphalt', [bendSpot(60, 1), bendSpot(60, 4), bendSpot(20, 0)])
  is('earth', [[803, 768], bendSpot(20, -6.9)])
  is('gravel', [railPoint(-10, -.6), railPoint(-20, -2)], { raised: .1 })
  is('concrete', [railPoint(-10, 1.4)], { raised: .1 })
  is('asphalt', [railPoint(20, 0)], { raised: .9 })
  is('gravel', [[433, -75.5], [469, -60]])
  is('earth', [[430, -45], [420, -100]])
})

function stroll({ season = 1, ground = () => 'sand', wet = () => undefined, top = 5 } = {}) {
  const s = { mode: 'walk', season, x: -845, z: -1517, yaw: 0 }
  const player = { waterAt: wet, surface: () => top, snowGround: () => 5 }
  const treads = sandPrints(s, player, ground)
  const walk = metres => {
    let drawn = 0
    for (let i = 0; i < metres * 10; i++) {
      s.z -= .1
      if (treads.step(1 / 30, [])) drawn++
    }
    return drawn
  }
  return { s, treads, walk }
}
test('shoes leave prints in sand and nowhere else', () => {
  const { treads, walk } = stroll()
  assert.ok(walk(8) >= 9)
  assert.ok(treads.prints.length >= 9 && treads.prints.length <= 11)
  // Left and right in turn, on both sides of the way.
  treads.prints.forEach((p, i, all) => assert.ok(!i || p.side === -all[i - 1].side))
  for (const p of treads.prints) assert.ok(Math.sign(p.x + 845) === p.side && Math.abs(p.x + 845) < .2)
  for (const other of [{ ground: () => 'gravel' }, { ground: () => 'grass' }, { season: 3 }, { wet: () => ({ level: 5 }) }, { top: 5.4 }]) {
    const { treads, walk } = stroll(other)
    assert.equal(walk(8), 0)
    assert.equal(treads.prints.length, 0)
  }
})

test('prints in sand run in again after a while, and snow covers them at once', () => {
  const { s, treads, walk } = stroll()
  walk(8)
  const made = treads.prints.length
  for (let t = 0; t < sandLife - 10; t++) assert.equal(treads.step(1, []), false, 'nothing to draw while they lie there')
  assert.equal(treads.prints.length, made)
  let fades = 0
  for (let t = 0; t < 12; t += .1) fades += treads.step(.1, [])
  assert.ok(fades > 10)
  assert.equal(treads.prints.length, 0)
  walk(4)
  assert.ok(treads.prints.length)
  s.season = 3
  assert.equal(treads.step(.1, []), true)
  assert.equal(treads.prints.length, 0)
})

test('friends leave prints too', () => {
  const { treads } = stroll()
  for (let i = 0; i < 60; i++) treads.step(1 / 30, [{ slot: 2, x: -830, z: -1517 - .1 * i, yaw: 0 }])
  assert.ok(treads.prints.length >= 6 && treads.prints.every(p => Math.abs(p.x + 830) < .2))
})
