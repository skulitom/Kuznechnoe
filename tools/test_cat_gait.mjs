import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { albumCats } from '../src/cats.js'
import { catLighting, catModel, strideLength, trotLength, turnRadius } from '../src/catModel.js'

const calm = { lie: 0, sleep: 0, wash: 0, beat: 0, stretch: 0, tail: 0, mouth: 0, run: 0, crouch: 0, wiggle: 0 }
function cat() {
  const body = new T.Group(), pose = catModel(body, 'ginger', new T.MeshLambertMaterial())
  const paws = ['hindRight', 'foreRight', 'hindLeft', 'foreLeft'].map(name => body.getObjectByName(name))
  return { body, pose, paws }
}

test('the paws clear one another through intermediate gaits and pivots', () => {
  const { body, pose, paws } = cat()
  for (const [run, bend] of [[0, 1], [0, -1], [.25, 0], [.5, 0], [.75, 0], [1, 0]]) {
    const length = T.MathUtils.lerp(strideLength, trotLength, run)
    pose(0, 0, 0, 0, 0, 1, 0, 0)
    for (let i = 0; i <= 100; i++) {
      const t = i / 100
      body.position.z = bend ? 0 : length * t
      body.rotation.y = bend * length * t / turnRadius
      pose(t, 0, 0, 0, 0, 1, 1, t, bend ? 0 : 1, bend, { ...calm, run })
      for (const [j, paw] of paws.entries()) for (let k = j + 1; k < paws.length; k++)
        assert.ok(paw.position.distanceTo(paws[k].position) > .075, `${paw.name} and ${paws[k].name}, run ${run}, bend ${bend} at ${t}`)
    }
  }
})

test('even the toes keep their footing when entering a bend', () => {
  const { body, pose, paws } = cat()
  let previous = []
  for (let i = 0; i <= 120; i++) {
    const t = i / 120, bend = .45 * Math.sin(t * Math.PI), forward = Math.sqrt(1 - bend ** 2)
    body.rotation.y += bend * strideLength / (120 * turnRadius)
    body.translateZ(forward * strideLength / 120)
    pose(t, 0, 0, 0, 0, 1, 1, t, forward, bend)
    const toes = paws.map(p => p.position.y > 0 ? null : p.localToWorld(new T.Vector3(0, 0, .04)))
    toes.forEach((p, j) => {
      if (p && previous[j]) assert.ok(p.distanceTo(previous[j]) < 1e-6, paws[j].name)
    })
    previous = toes
  }
})

test('the tail stays above ground when curled up or startled in a crouch', () => {
  const { body, pose } = cat(), box = new T.Box3()
  // The tail bends in the body's own frame, with a separate rounded tip.
  const tail = body.children.filter(part => part.isMesh && part.material.isMeshLambertMaterial)
  assert.ok(tail.length > 0)
  for (const [rise, mood] of [[0, { lie: 1, sleep: 1 }], [1, { tail: -1, crouch: 1 }]]) {
    pose(1, 0, 0, 0, 0, rise, 0, 0, 1, 0, { ...calm, ...mood })
    body.updateMatrixWorld(true)
    for (const part of tail) assert.ok(box.setFromObject(part, true).min.y >= 0, JSON.stringify(mood))
  }
})

test('the ears follow a glance and fold back under the petting hand', () => {
  const { body, pose } = cat()
  const ears = ['left ear', 'right ear'].map(name => body.getObjectByName(name))
  pose(1, 0, 0, 0, 0, 0, 0, 0)
  const still = ears.map(ear => ear.rotation.clone())
  pose(1, .5, 0, 1, 0, 0, 0, 0)
  for (const [i, ear] of ears.entries()) {
    assert.ok(ear.rotation.y > still[i].y)
    assert.ok(ear.rotation.x < still[i].x)
    assert.ok(Math.abs(ear.rotation.z) > Math.abs(still[i].z))
  }
})

test('cats with the same coat keep their own faces on a shared mesh', () => {
  const faces = new Map(), maps = new Set()
  for (const { coat, name } of albumCats) {
    const root = new T.Group(), { material } = catLighting()
    catModel(root, coat, material, name)
    const head = root.getObjectByName('face').geometry
    const first = faces.get(coat)
    if (first) {
      assert.equal(head.attributes.position, first.attributes.position)
      assert.notDeepEqual(head.attributes.color.array, first.attributes.color.array, name)
    } else faces.set(coat, head)
    maps.add(material.map)
  }
  assert.equal(maps.size, 1)
})
