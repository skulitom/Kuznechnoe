import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Raycaster, Scene, Texture, Vector3 } from 'three'
import { Fish, Moon, TreePine } from 'lucide'
import { coachGlass, coachPalms } from '../src/coachGlassPlan.js'
import { coachGlassView } from '../src/coachGlassView.js'
import { commuterInterior } from '../src/commuterInterior.js'
import { play } from '../src/gameMode.js'
import { datum, deck, express, railLocal, railPoint } from '../src/stationPlan.js'
import { batchesFor } from '../src/townBatch.js'
import { paint } from './pageParts.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const [u] = railLocal(coachGlass.x, coachGlass.z)
const [x, z] = railPoint(u, .92)
const here = { mode: 'walk', x, z }

function view(t, reduced = false) {
  const scene = new Scene(), show = coachGlassView(scene, reduced)
  const document = globalThis.document, path = globalThis.Path2D
  t.after(() => {
    globalThis.document = document
    globalThis.Path2D = path
  })
  globalThis.Path2D = class { constructor(d) { this.d = d } }
  globalThis.document = { createElement: () => {
    const art = { paths: [], labels: [] }
    const context = new Proxy(paint, { get(target, key) {
      if (key === 'stroke') return p => { if (p?.d) art.paths.push(p.d) }
      if (key === 'fillText') return name => art.labels.push(name)
      return target[key]
    } })
    return { art, getContext: () => context }
  } }
  return { scene, show, outside: () => scene.getObjectByName('platform handprint'),
    inside: () => scene.getObjectByName('inside handprint') }
}

test('a faint smudge takes a breath, with no premature signature or upload on each frame', t => {
  const { scene, show, outside, inside } = view(t)
  play('explore')
  show(here)
  play('tuesday')
  show({ ...here, x: x + 40 })
  show({ ...here, mode: 'map' })
  assert.equal(scene.children.length, 0)
  const s = { ...here, claimMark: 'fish' }
  show(s)
  const { material } = outside(), faint = material.opacity, { map } = material, version = map.version
  assert.ok(faint > 0)
  show({ ...s, coachMist: true })
  assert.ok(material.opacity > faint)
  assert.equal(map.version, version)
  assert.ok(!map.image.art.paths.includes(Fish[0][1].d))
  assert.ok(!inside())
  show({ ...s, coachPrint: 1 })
  assert.ok(map.image.art.paths.includes(Fish[0][1].d))
  assert.ok(map.version > version)
  assert.ok(!inside())
  const marked = map.version
  show({ ...s, coachPrint: 1, coachTouch: .5 })
  assert.equal(map.version, marked)
  play('explore')
  show(s)
  assert.ok(!outside().parent.visible)
})

test('the return impression mirrors the personal mark, then both faces receive a punch', t => {
  const { show, outside, inside } = view(t)
  show({ ...here, coachPrint: 1 })
  const sheet = outside().material.map, art = sheet.image.art
  assert.ok(!art.paths.includes(Moon[0][1].d))
  for (const [mark, symbol] of [['moon', Moon], ['pine', TreePine]]) {
    show({ ...here, coachPrint: 2, claimMark: mark })
    for (const part of [outside(), inside()]) {
      assert.ok(part.visible && part.material.opacity > 0)
      for (const [, { d }] of symbol) assert.ok(part.material.map.image.art.paths.includes(d))
    }
  }
  const reply = inside().material.map
  assert.deepEqual(art.labels, [])
  assert.equal(reply.image.art.labels.at(-1), '7–20')
  show({ ...here, coachPrint: 3, claimMark: 'pine' })
  assert.equal(art.labels.at(-1), '01')
  assert.equal(reply.image.art.labels.at(-1), '7–20')
  show(here)
  assert.ok(!inside().visible)
})

test('each print lies five millimetres from the actual pane, without blocking either sight line', t => {
  const { scene, show, outside, inside } = view(t)
  const train = commuterInterior(scene, () => new Texture(), batchesFor(() => 0))
  const s = { ...here, coachPrint: 2 }
  show(s)
  const from = w => {
    const [x, z] = railPoint(u, w)
    return new Vector3(x, datum + deck + 1.77, z)
  }
  for (const eye of [from(.92), from(express.w)]) {
    train(eye, s, 1)
    scene.updateMatrixWorld()
    for (const [i, panel] of [outside(), inside()].entries()) {
      assert.ok(panel.material.transparent && !panel.material.depthWrite)
      assert.equal(panel.material.side, DoubleSide)
      assert.ok(panel.position.distanceTo(coachPalms[i]) < .00001)
      const centre = panel.getWorldPosition(new Vector3())
      const w = railLocal(centre.x, centre.z)[1]
      assert.ok(Math.abs(w - (express.w - 1.553 + (i ? .005 : -.005))) < .00001)
      const ray = new Raycaster(eye, centre.clone().sub(eye).normalize(), 0, eye.distanceTo(centre) + .02)
      const hits = ray.intersectObject(scene)
      assert.ok(hits.length && hits.every(hit => hit.object.material.transparent && hit.object !== panel))
    }
  }
  const normal = panel => panel.getWorldDirection(new Vector3())
  assert.ok(normal(outside()).dot(normal(inside())) < -.999)
})

test('reduced motion holds the impression steady through the contact', t => {
  const { show, outside } = view(t, true)
  const s = { ...here, coachPrint: 1 }
  show({ ...s, coachTouch: .95 })
  const pressed = outside().material.opacity
  show({ ...s, coachTouch: .4 })
  assert.equal(outside().material.opacity, pressed)
  show(s)
  assert.ok(outside().material.opacity < pressed)
})
