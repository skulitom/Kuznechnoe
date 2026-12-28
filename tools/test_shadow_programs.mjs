import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { compileShadows } from '../src/shadowPrograms.js'
import { grandmaModel } from '../src/grandmaModel.js'

test('the first shadow pass and a change of hour see the same lights, without scene fog', () => {
  const scene = new T.Scene(), sun = new T.DirectionalLight(), fog = scene.fog = new T.FogExp2()
  sun.castShadow = true
  scene.add(sun, new T.HemisphereLight())
  const leaves = new T.MeshBasicMaterial({ map: new T.Texture(), alphaTest: .4 })
  const tree = new T.Mesh(new T.BoxGeometry(), leaves)
  tree.castShadow = true
  scene.add(tree, tree.clone(), new T.Mesh())
  const seen = new Set(), samples = []
  const renderer = { compile(root, camera, target) {
    assert.equal(target, scene, 'Three stores light counts on the target scene')
    assert.equal(camera, sun.shadow.camera)
    assert.equal(scene.fog, null)
    root.traverse(mesh => samples.push(mesh))
  } }
  compileShadows(renderer, scene, sun, seen)
  assert.equal(samples.length, 1)
  const { material } = samples[0]
  assert.ok(material.isMeshDepthMaterial)
  assert.equal(material.side, T.BackSide)
  assert.equal(material.map, leaves.map)
  assert.equal(material.alphaTest, leaves.alphaTest)
  assert.equal(scene.fog, fog)
  assert.equal(tree.material, leaves)
  const grove = new T.InstancedMesh(tree.geometry, leaves, 10)
  grove.castShadow = true
  grove.customDepthMaterial = new T.MeshDepthMaterial()
  grove.customDepthMaterial.customProgramCacheKey = () => 'winter'
  scene.add(grove)
  compileShadows(renderer, scene, sun, seen)
  assert.equal(samples.length, 2)
  assert.ok(samples[1].isInstancedMesh)
  assert.equal(samples[1].material.customProgramCacheKey(), 'winter')
  assert.throws(() => compileShadows({ compile() { throw Error('lost') } }, scene, sun, new Set()), /lost/)
  assert.equal(scene.fog, fog)
})

test('the hidden flat prepares a moving face separately from rigid pieces of the same model', () => {
  const scene = new T.Scene(), sun = new T.DirectionalLight(), seen = new Set(), samples = []
  const renderer = { compile(root) { root.traverse(mesh => samples.push(mesh)) } }
  compileShadows(renderer, scene, sun, seen)
  const { root } = grandmaModel()
  root.visible = false
  scene.add(root)
  compileShadows(renderer, scene, sun, seen)
  assert.ok(samples.some(mesh => !mesh.geometry.morphAttributes.position))
  assert.equal(samples.filter(mesh => mesh.geometry.morphAttributes.position).length, 1)
  const count = samples.length
  compileShadows(renderer, scene, sun, seen)
  assert.equal(samples.length, count, 'later visits reuse both depth programs')
})
