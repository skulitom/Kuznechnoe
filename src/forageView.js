import * as T from 'three'
import { berryGeometry, blueberryBush, burdockGeometry, burGeometry, burSize, clockSize, dandelionGeometry, lingonberryBush, looseMaterial, nettleClump, plantainRosette, plantMaterial, raspberryCanes, seedGeometry, silkMaterial, strawberryGeometry } from './forageModel.js'
import { maxSeeds } from './dandelion.js'
import { ripe } from './foragePlan.js'

const { hypot } = Math
export const maxLoose = 72
const kinds = ['strawberry', 'burdock', 'dandelion', 'blueberry', 'raspberry', 'lingonberry', 'nettle', 'plantain']

// Only the plants around the camera are drawn. Their lists change when it has
// moved a few steps, when something was picked and with the season. `more` finds
// what else grows near a place: low plants up to one distance and tall ones up to another.
export function forageView(scene, camera, plants, ground, season, breeze, small, more = () => []) {
  for (const p of plants) p.y = ground(p.x, p.z)
  const material = plantMaterial(season, breeze)
  const group = new T.Group()
  group.name = 'forage'
  scene.add(group)
  function batch(geometry, count, material) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    group.add(mesh)
    return mesh
  }
  const far = small ? 46 : 78, close = small ? 9 : 15, edge = small ? 4.5 : 8, lawn = small ? 20 : 34
  const layers = [
    { kind: 'strawberry', from: 0, to: small ? 17 : 27, last: true, mesh: batch(strawberryGeometry(), 96, material) },
    { kind: 'burdock', from: 0, to: close, reach: far, mesh: batch(burdockGeometry(true), 12, material) },
    { kind: 'burdock', from: close, to: far, last: true, mesh: batch(burdockGeometry(false), 40, material) },
    { kind: 'dandelion', from: 0, to: edge, reach: lawn, mesh: batch(dandelionGeometry(true), 30, material) },
    { kind: 'dandelion', from: edge, to: lawn, last: true, mesh: batch(dandelionGeometry(false), 64, material) },
    { kind: 'blueberry', from: 0, to: edge, reach: lawn, mesh: batch(blueberryBush(true), 34, material) },
    { kind: 'blueberry', from: edge, to: lawn, last: true, mesh: batch(blueberryBush(false), 80, material) },
    { kind: 'lingonberry', from: 0, to: edge, reach: lawn, mesh: batch(lingonberryBush(true), 40, material) },
    { kind: 'lingonberry', from: edge, to: lawn, last: true, mesh: batch(lingonberryBush(false), 80, material) },
    { kind: 'raspberry', from: 0, to: close, reach: far, mesh: batch(raspberryCanes(true), 16, material) },
    { kind: 'raspberry', from: close, to: far, last: true, mesh: batch(raspberryCanes(false), 48, material) },
    { kind: 'nettle', from: 0, to: close, reach: far, mesh: batch(nettleClump(true), 30, material) },
    { kind: 'nettle', from: close, to: far, last: true, mesh: batch(nettleClump(false), 110, material) },
    { kind: 'plantain', from: 0, to: edge, reach: lawn, mesh: batch(plantainRosette(true), 40, material) },
    { kind: 'plantain', from: edge, to: lawn, last: true, mesh: batch(plantainRosette(false), 120, material) },
  ]
  for (const layer of layers) {
    layer.trait = new T.InstancedBufferAttribute(new Float32Array(layer.mesh.instanceMatrix.count * 4), 4).setUsage(T.DynamicDrawUsage)
    layer.mesh.geometry.setAttribute('trait', layer.trait)
  }
  const burs = [false, true].map(dry => batch(burGeometry(dry), maxLoose, looseMaterial()))
  const floating = batch(seedGeometry(13, .026), maxSeeds, silkMaterial())
  // Held berries share the loose material, so it is graded with the scene.
  berryGeometry()

  const eye = new T.Vector3(Infinity, 0, 0), last = new T.Vector3(-1, 0, 0)
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), spin = new T.Quaternion(), up = new T.Vector3(0, 1, 0), lean = new T.Vector3(), tilt = new T.Euler(), at = new T.Vector3(), size = new T.Vector3()
  let revision = -1, nearby = [], shaded
  function plant(taken) {
    for (const layer of layers) {
      const { kind, mesh, trait, from, to, reach = to, last } = layer, late = kind === 'blueberry' && season.value.y > .5
      mesh.count = 0
      for (const p of nearby) {
        if (p.kind !== kind || mesh.count === mesh.instanceMatrix.count) continue
        const d = hypot(p.x - eye.x, p.y - eye.y, p.z - eye.z)
        // Keep each plant in one layer until the next pass.
        if (d < from || d >= to + (last ? 3 : 0)) continue
        tilt.set(.05 * Math.sin(p.seed * 40), p.yaw, .05 * Math.cos(p.seed * 31))
        matrix.compose(at.set(p.x, p.y, p.z), turn.setFromEuler(tilt), size.setScalar(p.size))
        mesh.setMatrixAt(mesh.count, matrix)
        trait.setXYZW(mesh.count++, (late ? ripe(p, 2) : p.crop) & ~(taken?.(p) ?? 0), p.seed, reach, kinds.indexOf(kind))
      }
      mesh.visible = mesh.count > 0
      mesh.instanceMatrix.needsUpdate = trait.needsUpdate = true
    }
  }
  // Soft shade where the plants meet the ground.
  function stamp(press) {
    if (season.value.z) return
    for (const p of nearby)
      if (p.kind === 'strawberry') press(p.x, p.z, .2 * p.size, .5)
      else if (p.kind === 'burdock') press(p.x, p.z, .62 * p.size, .78)
      else if (p.kind === 'raspberry') press(p.x, p.z, .42 * p.size, .62)
      else if (p.kind === 'dandelion') press(p.x, p.z, .19 * p.size, .42)
      else if (p.kind === 'nettle') press(p.x, p.z, .42 * p.size, .66)
      else if (p.kind === 'plantain') press(p.x, p.z, .17 * p.size, .4)
      else press(p.x, p.z, .23 * p.size, .55)
  }
  function draw(play, seeds = []) {
    const moved = eye.distanceTo(camera.position) > 2.5, turned = !last.equals(season.value)
    if (moved || turned || revision !== (play?.revision ?? 0)) {
      if (moved || turned) {
        eye.copy(camera.position)
        last.copy(season.value)
        // The nearest first, in case there are more of them than can be drawn.
        const away = p => hypot(p.x - eye.x, p.z - eye.z)
        nearby = plants.filter(p => away(p) < far + 3).concat(more(eye.x, eye.z, lawn + 3, far + 3)).sort((a, b) => away(a) - away(b))
      }
      revision = play?.revision ?? 0
      plant(play?.taken)
    }
    for (const mesh of burs) mesh.count = 0
    for (const b of play?.loose ?? []) {
      const mesh = burs[b.dry ? 1 : 0]
      if (mesh.count === maxLoose) continue
      const s = burSize * Math.min(1, b.left ?? 1)
      matrix.compose(at.set(b.x, b.y, b.z), turn.setFromEuler(tilt.set(b.turn, b.yaw, .6 * b.turn)), size.setScalar(s))
      mesh.setMatrixAt(mesh.count++, matrix)
    }
    floating.count = 0
    for (const b of seeds) {
      if (b.wait > 0 || floating.count === maxSeeds) continue
      turn.setFromUnitVectors(up, lean.set(b.lean.x, b.lean.y, b.lean.z).normalize()).multiply(spin.setFromAxisAngle(up, b.yaw))
      // Far ones are drawn a little larger, or they would vanish.
      const d = hypot(b.x - camera.position.x, b.y - camera.position.y, b.z - camera.position.z)
      matrix.compose(at.set(b.x, b.y, b.z), turn, size.setScalar(clockSize * b.left * (1 + Math.min(1.8, d * .27))))
      floating.setMatrixAt(floating.count++, matrix)
    }
    for (const mesh of [...burs, floating]) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
    // The shade map only changes with the part of the ground it covers.
    const key = nearby.length ? `${Math.round(eye.x / 8)} ${Math.round(eye.z / 8)} ${season.value.z}` : ''
    if (key === shaded) return
    shaded = key
    return stamp
  }
  return { draw, stamp }
}
