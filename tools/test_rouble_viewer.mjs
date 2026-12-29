import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { roublePlay } from '../src/roublePlan.js'
import { roubleView } from '../src/roubleView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
afterEach(() => play('explore'))

function walk(reduced = false) {
  play('tuesday')
  const s = { mode: 'walk', watch: { day: 1 }, timeOfDay: 'daytime', viewerGrade: 1, season: 1 }
  const player = { snowGround: () => 0, snowTop: () => 0, surface: () => 0, footing: () => 0, wallAt: () => false }
  let paid = 0
  const bag = { noteSeed: () => 136, noteTaken: () => false, takeNote: () => ++paid }
  const change = roublePlay(s, player, bag, () => 0), note = change.spots()[0]
  change.place(note)
  const camera = new PerspectiveCamera(73, 1.8, .12, 3000), scene = new Scene()
  const draw = roubleView(scene, reduced, camera)
  function face(distance, angle = 0) {
    s.x = note.x
    s.z = note.z + Math.sqrt(distance ** 2 - 1.6 ** 2)
    camera.position.set(s.x, note.y + 1.6, s.z)
    camera.lookAt(new Vector3(note.x, note.y, note.z))
    camera.rotateY(angle * Math.PI / 180)
  }
  const scan = (time = 0) => {
    draw(change, camera.position, time, s, player)
    const dot = scene.getObjectByName('securityGlint')
    return dot?.visible && dot.parent.visible ? dot : undefined
  }
  face(6)
  return { s, note, change, player, camera, face, scene, scan, paid: () => paid }
}

test('the lens only catches a note within the range and field of the current grade', () => {
  const { s, face, scan, camera } = walk()
  for (const grade of [1, 2]) {
    s.viewerGrade = grade
    const range = 10 * grade, angle = 15 * grade
    face(range - .001, angle - .1)
    assert.ok(scan())
    face(range + .001)
    assert.equal(scan(), undefined)
    face(6, angle + .1)
    assert.equal(scan(), undefined)
    face(6)
    camera.rotateX((angle + .1) * Math.PI / 180)
    assert.equal(scan(), undefined)
    face(6, 180)
    assert.equal(scan(), undefined)
  }
})

test('daylight is enough until night, when the reflector also needs a lit flashlight', () => {
  const { s, scan } = walk()
  for (const hour of ['morning', 'daytime', 'evening']) {
    s.timeOfDay = hour
    assert.ok(scan())
  }
  s.timeOfDay = 'night'
  for (const grade of [1, 2]) {
    s.viewerGrade = grade
    s.flashlight = false
    assert.equal(scan(), undefined)
    s.flashlight = true
    assert.equal(!!scan(), grade === 2)
  }
  for (const field of ['target', 'ride', 'seat', 'swimming']) {
    s[field] = {}
    assert.equal(scan(), undefined)
    delete s[field]
  }
  s.mode = 'aerial'
  assert.equal(scan(), undefined)
  s.mode = 'walk'
  assert.ok(scan())
  play('explore')
  assert.equal(scan(), undefined)
})

test('a wall across the sightline hides the flare and the paper keeps its original print', () => {
  const { s, scene, scan, player, note } = walk()
  s.viewerGrade = 0
  assert.equal(scan(), undefined)
  const paper = scene.getObjectByName('banknote'), print = paper.material
  assert.ok(paper.visible && !paper.children.length)
  s.viewerGrade = 1
  const dot = scan()
  assert.equal(dot.parent, paper)
  assert.ok(dot.material.depthTest && !dot.material.depthWrite)
  player.wallAt = (x, y, z) => Math.abs(z - note.z - 3) < .2 && Math.abs(y - note.y - .8) < .2
  assert.equal(scan(), undefined)
  player.wallAt = () => false
  assert.equal(scan(), dot)
  player.wallAt = (x, y, z) => Math.abs(z - s.z + .87) <= .03
  assert.equal(scan(), undefined, 'no glitter through a thin wall')
  s.viewerGrade = 0
  assert.equal(scan(), undefined)
  assert.ok(paper.visible)
  assert.equal(paper.material, print)
})

test('at 20 m the sparkle stays legible, freezes for reduced motion and never collects or extends reach', () => {
  for (const reduced of [false, true]) {
    const { s, scan, change, paid, face, note } = walk(reduced)
    s.viewerGrade = 2
    face(19.999)
    const dot = scan(), size = dot.material.uniforms.size
    const before = size.value
    assert.equal(scan(.5), dot)
    assert.ok(before >= 24 && size.value >= 24)
    assert.equal(before === size.value, reduced)
    assert.equal(change.target(() => 0), undefined)
    assert.equal(paid(), 0)
    face(2)
    const offer = change.target(() => 0)
    assert.equal(offer.what, note)
    assert.equal(change.collect(offer.what), 1)
    assert.equal(scan(1), undefined)
    assert.equal(change.collect(offer.what), 0)
    assert.equal(paid(), 1)
    assert.equal(scan(2), undefined)
  }
})
