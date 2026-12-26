import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { plantTree } from '../src/treePlacement.js'
import { treeLimbs, treeShape } from '../src/treeDetail.js'
import { drawnKinds, shapeOf } from '../src/treeKinds.js'
import { climbTrees, closer, swayed } from '../src/climbTrees.js'
import { climbable } from '../src/climbable.js'
import { sampler } from '../src/paving.js'
import { atOnce } from '../src/frameBudget.js'
import { placeForest } from '../src/forestPlacement.js'
import { forest } from '../src/forestScene.js'
import { roadsideGrass } from '../src/roadsideGrass.js'
import { paintTufts } from '../src/verges.js'
import { rand, sceneryRandom } from '../src/scenery.js'
import { everywhere, surveyedTrees } from '../src/surveyedTrees.js'
import { noRoom } from '../src/treeRoom.js'
import { walker } from '../src/walk.js'
import { trailWalker } from '../src/trailWalker.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$|Pattern$/.test(k) ? () => ({ addColorStop() {} }) : /ImageData$/.test(k) ? (a, b, w = a, h = b) => ({ data: new Uint8ClampedArray(4 * w * h), width: w, height: h }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }

const { hypot, cos, sin, atan2, max, PI } = Math
// Trees planted as in the forest.
function stand(trees) {
  const base = [], species = []
  for (const { x, z, ground = 10, h, kind, hue = .5, tone = .5, spin = .3 } of trees) {
    plantTree(base, x, ground, z, h, kind > 3.5)
    species.push(kind, hue, tone, spin)
  }
  return climbTrees(new Float32Array(base), new Float32Array(species))
}
const near = (a, b, d, say = '') => assert.ok(Math.abs(a - b) <= d, `${say} ${a} is not ${b} within ${d}`)
const { pine, youngPine, spruce, closedSpruce, birch, closedBirch, garden, alder } = drawnKinds
const some = [
  { x: 100, z: 40, h: 20, kind: pine, hue: .1, tone: .9, spin: .13 }, { x: 130, z: 40, h: 17, kind: spruce, hue: .8, tone: .2, spin: .71 },
  { x: 160, z: 40, h: 15, kind: birch, hue: .5, tone: .5, spin: .42 }, { x: 190, z: 40, h: 24, kind: garden, hue: .6, tone: .3, spin: .05 },
  { x: 220, z: 40, h: 6.5, kind: youngPine, hue: .5, tone: .5, spin: .3 }, { x: 250, z: 40, h: 19, kind: closedSpruce, hue: .4, tone: .6, spin: .6 },
  { x: 280, z: 40, h: 16, kind: closedBirch, hue: .7, tone: .4, spin: .8 }, { x: 310, z: 40, h: 18, kind: alder, hue: .3, tone: .7, spin: .2 },
  // In the wood along the lake road they are slimmer.
  { x: -600, z: -900, h: 18, kind: pine, hue: .9, tone: .1, spin: .97 }]
// Where the lowest living branch of each shape leaves the stem.
const lowest = { 0: .5, 1: .1, 2: .24, 3: .24, 11: .27, 12: .42, 13: .07, 14: .42 }

test('every kind of tree has a ladder of branches, and asking for it does not change the tree', () => {
  for (const [type, count, stubs] of [[0, 23, 11], [1, 46, 8], [2, 17, 3], [3, 17, 3], [11, 38, 30], [12, 15, 3], [13, 37, 0], [14, 15, 3]]) {
    const limbs = treeLimbs(type), live = limbs.filter(l => !l.dead)
    assert.deepEqual([live.length, limbs.length - live.length], [count, stubs], `shape ${type}`)
    near(live[0].t, lowest[type], .021)
    assert.ok(limbs.every((l, i) => !i || l.t >= limbs[i - 1].t) && live.at(-1).t > (type === 13 ? .75 : .88) && live.at(-1).t < .965, `shape ${type}, ${live.at(-1).t}`)
    // The faces for the boots are where the wood is drawn: every branch begins on the stem, and its
    // bend and its end are corners of the model.
    const { position } = treeShape(type).attributes, spots = new Set()
    for (let i = 0; i < position.count; i++) spots.add(Math.round(position.getY(i) * 60))
    for (const { t, foot, knee } of limbs) {
      near(foot.y, t, 1e-9)
      assert.ok([-1, 0, 1].some(d => spots.has(Math.round(knee.y * 60) + d)))
    }
    assert.deepEqual(treeShape(type, []).attributes.position.array, treeShape(type).attributes.position.array)
  }
})

test('the stem and the branches are where the vertex shader draws them', () => {
  const { treeAt } = stand(some)
  some.forEach((t, n) => {
    const tree = treeAt(t.x + .6, t.z, .8), type = shapeOf(t.kind)
    assert.equal(tree.row, n)
    near(tree.foot, 10, 1e-4); near(tree.h, t.h, 1e-4); near(tree.first, t.h * lowest[type], .021 * t.h)
    const { position, surface } = treeShape(type).attributes, a = 2 * PI * t.spin, slim = t.x < -272 && t.x > -1012 && t.z > -1745 && t.z < -640 ? .75 : 1
    const wide = (.82 + .36 * t.hue) * slim * t.h
    let rings = 0
    for (let i = 0; i < 260; i++) {
      const x = position.getX(i) * wide, y = position.getY(i), z = position.getZ(i) * wide
      if (surface.getZ(i) >= 0 || y < .1 || y > .9) continue
      const m = tree.at(y * t.h), dx = t.x + cos(a) * x - sin(a) * z + y * t.h * (t.hue - .5) * .071 - m.x, dz = t.z + sin(a) * x + cos(a) * z + y * t.h * (t.tone - .5) * .071 - m.z
      near(hypot(dx, dz), m.r, .03, `${tree.kind} at ${(y * t.h).toFixed(1)} m`)
      rings++
    }
    assert.ok(rings > 60, rings)
    for (const l of tree.limbs) if (!l.dead) {
      const m = tree.at(l.up)
      near(hypot(l.from.x - m.x, l.from.z - m.z), 0, .002); near(l.from.y, 10 + l.up, .002)
    }
  })
})

test('the wind moves a climber as far as the bark', () => {
  const glsl = readFileSync(new URL('../src/treeDetail.js', import.meta.url), 'utf8')
  // The numbers of the shader, so that nobody changes only one of the two.
  assert.ok(glsl.includes('return .68*sin(breeze*1.39-dot(p,vec2(.36,.18))) + .32*sin(breeze*2.49+p.y*.74-p.x*.41);'))
  assert.ok(glsl.includes('float sway=level*level*.011;') && glsl.includes('p.xz+=vec2(1.,.42)*h*sway*gust(base.xz);'))
  const tree = { x: 12, z: -40, foot: 3, h: 20 }
  let most = 0
  for (let time = 0; time < 30; time += .05) {
    const a = swayed(tree, 3, time), b = swayed(tree, 13, time), c = swayed(tree, 23, time)
    near(a.x, 0, 1e-9)
    near(b.x, c.x / 4, 1e-9)
    near(c.z, .42 * c.x, 1e-9)
    near(c.x, .22 * (.68 * Math.sin(1.39 * time - .36 * 12 + .18 * 40) + .32 * Math.sin(2.49 * time - .74 * 40 - .41 * 12)), 1e-9)
    most = Math.max(most, Math.abs(c.x))
  }
  assert.ok(most > .12 && most < .221, `${most}`)
  near(swayed(tree, 40, 1).x, swayed(tree, 23, 1).x, 1e-9)
  // And the hands stay on it.
  const body = trailWalker(), fist = new T.Vector3(), pose = { y: 17, yaw: 0, pitch: 0, crouch: 0, depth: 0, climbing: true, grip: [0, -15, 165, -28, 15, 150, -28, -14, 15, -28, 14, 30, -28] }
  let first
  for (let i = 0; i < 1200; i++) {
    const by = swayed(tree, 18, i / 60), p = { ...pose, x: 12 + by.x, z: -39.55 + by.z, by }
    body.update(p, 1 / 60, 1, { x: 12, y: 17, z: -36 }, false, null, 0, null, Infinity, null, 0, null, 0)
    body.root.updateMatrixWorld(true)
    if (i < 60) continue
    const { x, z } = fist.setFromMatrixPosition(body.limbs[0].fist.matrixWorld)
    first ??= [x - p.x, z - p.z]
    near(hypot(x - p.x - first[0], z - p.z - first[1]), 0, .02, 'hand')
  }
})

test('palms and soles lie on the bark that is drawn, also where the stem is thin', () => {
  const tree = stand(some.slice(0, 1)).treeAt(some[0].x, some[0].z)
  let thin = 0
  for (let up = 1; up < tree.upTo(); up += .5) {
    const m = tree.at(up)
    for (let a = 0; a < 6; a++) {
      const x = m.x + max(.17, m.r) * cos(a), z = m.z + max(.17, m.r) * sin(a), by = closer(tree, x, m.y, z)
      near(hypot(x + by.x - m.x, z + by.z - m.z), m.r, .002, `at ${up} m`)
      // A boot on a branch stays where it is.
      assert.deepEqual(Object.values(closer(tree, m.x + .27 * cos(a), m.y, m.z + .27 * sin(a))).map(Math.abs), [0, 0])
    }
    if (m.r < .1) thin++
  }
  assert.ok(thin > 5, `${thin}`)
})

test('the nearest bark wins, and a small tree that is always flat is no tree to climb', () => {
  const { treeAt } = stand([{ x: 0, z: 0, h: 20, kind: pine }, { x: 1.5, z: 0, h: 9, kind: spruce }, { x: 40, z: 0, h: 2.8, kind: spruce }])
  assert.equal(treeAt(.5, 0).row, 0)
  assert.equal(treeAt(1.2, 0).row, 1)
  assert.equal(treeAt(-3, 0, 1), null)
  assert.equal(treeAt(40, .3, 2), null)
})

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
function atFoot(t, side) {
  const trees = stand([t]), tree = trees.treeAt(t.x, t.z, 2), r = .012 * t.h + .19
  const s = { x: t.x + 1.6 * sin(side), z: t.z + 1.6 * cos(side), yaw: side, pitch: 0, season: 1, weather: 'clear', mode: 'walk' }
  const p = walker({ ...town, roads: [], buildings: [], crags: [] }, s, true, () => 10, () => 10, [], null, {
    round: (x, z, visit) => { if (hypot(x - t.x, z - t.z) < 2) visit(t.x, t.z, r) }, rock: { ...climbable([trees]), wet: () => 0 }, chance: () => .999 })
  return { s, p, tree }
}

test('anybody can jump at a trunk, climb into the crown, go round the stem and come down again', () => {
  for (const t of some.slice(0, -1)) for (let side = 0; side < 2 * PI; side += PI / 3) {
    const { s, p, tree } = atFoot(t, side), say = `${tree.kind} from ${side.toFixed(1)}`, go = (seconds, right, back, until = () => false) => { for (let q = 0; q < seconds && !until(); q += 1 / 60) p.step(1 / 60, right, back, false) }
    go(.15, 0, -1)
    p.jump()
    go(1.5, 0, -1, () => s.climb)
    assert.ok(s.climb, say + ': no hold')
    let rest = false
    for (let q = 0; q < 90 && s.climb; q += 1 / 60) {
      rest = rest ? s.arms < .7 : s.arms < .15
      p.step(1 / 60, 0, rest ? 0 : -1, false)
    }
    // At the top the climber stays, with the feet where the stem is still as thick as an arm.
    assert.ok(s.climb, say + ': fell')
    near(s.jump, Math.min(t.h - .85, tree.upTo(.045)), .45, say)
    const from = atan2(s.x - tree.at(s.jump).x, s.z - tree.at(s.jump).z), high = s.jump
    s.arms = 1
    go(1, 1, 0)
    assert.ok(s.climb && s.jump > high - .8, `${say}: fell while going round, from ${high} to ${s.jump}`)
    assert.ok(Math.abs(Math.sin((atan2(s.x - tree.at(s.jump).x, s.z - tree.at(s.jump).z) - from) / 2)) > .2, say + ': did not go round')
    // The bare stem under the crown has nothing to rest on.
    for (let q = 0; q < 90 && s.climb; q += 1 / 60) {
      rest = s.jump > tree.first + 1.5 && (rest ? s.arms < .95 : s.arms < .5)
      p.step(1 / 60, 0, rest ? 0 : 1, false)
    }
    assert.ok(!s.climb && s.jump < 1.6, say + ': not down')
  }
})

// The whole forest on a bare map. Each page starts with its own copy of the same random sequence.
const read = name => { const b = readFileSync(new URL('../public/geo/' + name, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length) }
const H = sampler(new Int16Array(read('height.bin'))), trees = new Uint16Array(read('trees.bin')), roads = { blocked: () => false }, room = noRoom(roads, H, () => false)
function planting() {
  const trees = Array.from({ length: 40 }, (_, i) => [900 + 7 * i, 1700, 6 + i % 9, i % 3 ? 1 : -4])
  return { trees, shrubs: [], grass: [], meadow: [], flowers: [], posts: [] }
}

test('the forest is the same if the worker has gone through the survey', () => {
  // The bog is only known to the page.
  const bog = (x, z) => Math.sin(.011 * x) + Math.cos(.013 * z) > 1.2
  const foothold = (x, z) => [x, z], dry = () => false
  const surveyed = atOnce(surveyedTrees(trees, { crowded: room, H, roads, ground: H, drowned: dry, foothold, clear: () => true }))
  function grow(crowded, surveyed) {
    const plants = planting()
    const placed = atOnce(placeForest({
      trees, crowded, H, roads, plants, exposed: bog, treeGround: H, inChannel: dry,
      drowned: dry, foothold, surveyed, rand: sceneryRandom(),
    }))
    return { ...placed, plants }
  }
  const own = grow((x, z, h) => bog(x, z) || room(x, z, h)), sent = grow(bog, surveyed)
  assert.deepEqual(sent, own)
  const { base, forestCount, bushes, plants } = own
  assert.ok(forestCount > 150000 && forestCount < 230000 && bushes.length > 10000 && plants.meadow.length > 100000,
    `${forestCount} trees, ${bushes.length / 3} bushes, ${plants.meadow.length / 4} tufts`)
  for (let i = 0; i < 4 * forestCount; i += 4) if (bog(base[i], base[i + 2])) assert.fail('a tree in the bog')
})

test('a phone grows the same forest as a computer, only with fewer low trees', () => {
  function woods(small) {
    const scene = new T.Scene(), quiet = new Proxy({}, { get: () => () => {} })
    const { stand: [base, count, share, , total], climbs, shoots } = forest(
      scene, trees, room, H, { value: new T.Vector3() }, small, false, roads, planting(), { value: 0 },
      () => false, H, () => false, quiet, { value: 0 }, undefined, undefined, undefined, undefined, sceneryRandom(),
    )
    assert.equal(total, base.length / 4, 'the ground hears of every tree')
    const rows = new Map(), shapes = new Map()
    for (let i = 0; i < base.length / 4; i++) rows.set(base[4 * i] + ' ' + base[4 * i + 2], base.slice(4 * i, 4 * i + 4).join(' '))
    // Check the shaders and buffers in the actual near and far views.
    assert.ok(shoots.shader.vertexShader.includes('inBlossom(kind,season)'))
    let pictures = 0
    scene.traverse(({ geometry, material }) => {
      const { base, species, treeLimit } = geometry?.attributes ?? {}
      if (!base?.isInstancedBufferAttribute) return
      assert.ok(material.vertexShader.includes('inBlossom(species.x,season)'))
      assert.ok(material.vertexShader.includes('mod(floor(species.x+.01),2.)'), 'a marked bush keeps its picture')
      assert.ok(treeLimit.isInstancedBufferAttribute && treeLimit.array instanceof Float32Array)
      assert.equal(treeLimit.count, base.count)
      pictures += base.count
      for (let i = 0; i < base.count; i++) if (species.getX(i) < 7.5) shapes.set(base.getX(i) + ' ' + base.getZ(i), shapeOf(species.getX(i)))
    })
    assert.equal(pictures, total)
    return { rows, shapes, count, share, climbs }
  }
  const computer = woods(false), phone = woods(true)
  let tall = 0
  for (const [at, row] of phone.rows) assert.equal(row, computer.rows.get(at), 'the same place and height')
  for (const [at, row] of computer.rows) if (+row.split(' ')[3] >= everywhere * 1.05) {
    tall++
    assert.ok(phone.rows.has(at), `${row} is missing on a phone`)
  }
  assert.ok(tall > 80000, `${tall} tall ones`)
  assert.ok(phone.share > .7 && phone.share < .76 && computer.share === 1, `a phone draws ${phone.share} of them`)
  near(phone.count / computer.count, phone.share, 1e-9)
  // The neighbours give a tree its shape, also those that a phone leaves out.
  const seen = {}
  for (const [at, shape] of phone.shapes) {
    if (shape !== computer.shapes.get(at)) assert.fail(`${at}: shape ${shape} on a phone, ${computer.shapes.get(at)} on a computer`)
    seen[shape] = (seen[shape] ?? 0) + 1
  }
  assert.ok([0, 1, 2, 11, 12, 13, 14].every(shape => seen[shape] > 1000), JSON.stringify(seen))
  // A friend holds the same bark and the same branches on both.
  let checked = 0, n = 0
  for (const at of phone.rows.keys()) if (n++ % 40 === 0) {
    const [x, z] = at.split(' ').map(Number), [a, b] = [computer, phone].map(w => w.climbs.treeAt(x, z, .1))
    if (!b || b.x !== x || b.z !== z) continue
    assert.deepEqual([a.x, a.z, a.kind, a.h, a.at(3), a.limbs.at(-1)], [b.x, b.z, b.kind, b.h, b.at(3), b.limbs.at(-1)])
    checked++
  }
  assert.ok(checked > 3000, checked)
  // A rope only goes to a tree that stands in everybody's town.
  let stems = 0, places = 0
  for (const at of computer.rows.keys()) if (n++ % 400 === 0) {
    const [x, z] = at.split(' ').map(Number), [a, b] = [computer, phone].map(w => w.climbs.trunks(x, z, 9))
    const sorted = list => list.sort((p, q) => p.x - q.x || p.z - q.z)
    assert.deepEqual(sorted(a), sorted(b))
    stems += a.length
    places++
  }
  assert.ok(stems > 3 * places, `${stems} stems near ${places} places`)
})

test('planting extra trees cannot move the roadside grass or change its painted blades', () => {
  const verge = () => roadsideGrass([[[[-1500, 1600], [-1470, 1600]], 3, true]], H, roads)
  function blades(seed) {
    const strokes = []
    paintTufts({ beginPath() {}, moveTo() {}, stroke() {}, fillRect() {}, quadraticCurveTo(...line) { strokes.push(line) } }, seed)
    return strokes
  }
  const before = verge(), original = blades(before.sown)
  assert.ok(before.tufts.length && original.length)
  for (let i = 0; i < 57; i++) rand()
  assert.deepEqual(verge(), before)
  assert.deepEqual(blades(before.sown), original)
  assert.notDeepEqual(blades(before.sown + 1)[0], original[0], 'painting continues from the last grass seed')
})
