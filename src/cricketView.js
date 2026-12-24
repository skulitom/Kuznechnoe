import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { egg, hair } from './insectView.js'
import { outsideView, viewSlope } from './spatialBatches.js'

// Crickets on the leaves of plantains. One unit is the length of the body, and it faces +z.
const { PI, cos, hypot, max, min, sin } = Math
const plain = g => {
  g.deleteAttribute('uv')
  g.deleteAttribute('wing')
  return g
}
const looks = {
  // Brown, broad and shiny, with short wings and two feelers behind.
  cricket: { skin: 0x3a261a, dark: 0x1d130e, wings: 0x8a6237, leg: 0x4d3322, wide: 1.3, tail: .4, knee: [.27, .2, -.36], long: .9 },
  // Green and slim, with wings beyond its tail and knees higher than its back.
  hopper: { skin: 0x7fb43f, dark: 0x5f9432, wings: 0x96c552, leg: 0x86b848, wide: .92, tail: 0, knee: [.24, .44, -.3], long: 1.35 },
}
export function cricketGeometry(kind, leaping = false) {
  const { skin, dark, wings, leg, wide, tail, knee, long } = looks[kind], green = kind === 'hopper'
  const parts = [
    egg([0, .02, .43], [.13 * wide, .15, .1], green ? skin : dark, 10), egg([0, .05, .27], [.15 * wide, .155, .15], dark, 10),
    egg([0, -.02, -.08], [.13 * wide, .125, .4], (x, y, z) => Math.sin(z * 42) > .55 ? dark : skin, 12),
    egg([0, .085, green ? -.2 : -.08], [.1 * wide, .085, green ? .52 : .32], (x, y) => green && y > .14 ? 0x86713a : wings, 10),
  ]
  for (const s of [-1, 1]) {
    parts.push(egg([s * .1 * wide, .07, .47], [.035, .045, .04], 0x120c09, 6))
    // Feelers longer than the body.
    parts.push(hair([s * .04, .1, .5], [s * .2, .38, .95], .009, leg), hair([s * .2, .38, .95], [s * .42, .42, 1.5], .006, leg))
    if (tail) parts.push(hair([s * .06, 0, -.44], [s * .17, .05, -.44 - tail], .013, leg))
    for (const [z, out, far] of [[.32, .3, .5], [.14, .36, .08]]) parts.push(hair([s * .12, -.04, z], [s * out, .06, (z + far) / 2], .02, leg), hair([s * out, .06, (z + far) / 2], [s * (out + .1), -.2, far], .013, leg))
    // The great hind legs, folded to spring or stretched out behind.
    const hip = [s * .12, -.01, -.02], bend = leaping ? [s * .2, -.1, -.46] : [s * knee[0], knee[1], knee[2]], heel = leaping ? [s * .22, -.2, -.46 - .55 * long] : [s * (knee[0] + .05), -.2, -.3 - .32 * long]
    parts.push(hair(hip, hip.map((v, i) => v + .45 * (bend[i] - v)), .07, leg), hair(hip.map((v, i) => v + .4 * (bend[i] - v)), bend, .045, leg), hair(bend, heel, .016, leg), hair(heel, [heel[0] + s * .03, heel[1] - (leaping ? .04 : 0), heel[2] - .12], .012, dark))
  }
  return mergeGeometries(parts.map(plain))
}
// A plantain: broad ribbed leaves flat on the ground.
export function plantain() {
  const position = [], colour = [], index = [], c = new T.Color()
  for (let n = 0; n < 7; n++) {
    const a = 2 * PI * n / 7 + .3 * sin(5 * n), long = .085 + .022 * cos(3 * n), wide = .24 * long, first = position.length / 3
    for (let i = 0; i <= 6; i++) for (const v of [-1, -.5, 0, .5, 1]) {
      const t = i / 6, w = v * (t < .2 ? .16 * wide : wide * max(0, sin(PI * (.22 + .78 * t))) ** .7), r = .004 + long * t, y = .006 + .05 * t * (1.25 - t) + (v ? .0035 : 0) - .002 * v * v - .014 * t ** 3 + .0012 * n
      position.push(r * sin(a) + w * cos(a), y, r * cos(a) - w * sin(a))
      // Pale ribs run along the leaf.
      c.set(v === 0 ? 0x7c9553 : v % 1 ? 0x4c7030 : 0x5b7d3b).multiplyScalar(1.02 + .42 * t - (n % 3) * .09).toArray(colour, colour.length)
    }
    for (let i = 0; i < 6; i++) for (const k of [0, 1, 2, 3]) { const p = first + 5 * i + k; index.push(p, p + 5, p + 1, p + 1, p + 5, p + 6) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

const most = 24, leafMost = 64
export const cricketSight = 14
export function cricketView(scene, prepare) {
  let meshes, leaves
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3(), forward = new T.Vector3()
  function make() {
    const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    prepare(material)
    const batch = (geometry, count) => {
      const mesh = new T.InstancedMesh(geometry, material, count)
      mesh.count = 0
      mesh.frustumCulled = mesh.visible = false
      mesh.receiveShadow = true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      scene.add(mesh)
      return mesh
    }
    meshes = Object.fromEntries(['cricket', 'hopper'].flatMap(kind => [[kind, batch(cricketGeometry(kind), most)], [kind + ' leaps', batch(cricketGeometry(kind, true), 6)]]))
    leaves = batch(plantain(), leafMost)
  }
  const put = mesh => { if (mesh.count < mesh.instanceMatrix.count) mesh.setMatrixAt(mesh.count++, matrix) }
  return (list, camera, time = 0) => {
    const eye = camera.position, near = list.filter(c => hypot(c.x - eye.x, c.z - eye.z) < cricketSight)
    if (near.length && !meshes) make()
    if (!meshes) return
    const all = [...Object.values(meshes), leaves], slope = near.length ? viewSlope(camera, forward) : 0
    for (const mesh of all) mesh.count = 0
    for (const c of near) {
      for (const l of c.leaves) {
        if (outsideView(l.x - eye.x, l.z - eye.z, forward, slope, .3)) continue
        const d = hypot(l.x - eye.x, l.z - eye.z), big = l.size * min(1, max(0, (cricketSight - d) / 2))
        put((matrix.compose(at.set(l.x, l.y, l.z), turn.setFromEuler(tilt.set(0, l.yaw, 0)), size.setScalar(big)), leaves))
      }
      if (outsideView(c.x - eye.x, c.z - eye.z, forward, slope, .3)) continue
      // Far ones are drawn a little larger, or they would vanish.
      const d = hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z), s = c.size * (1 + min(1.1, max(0, d - 1.4) * .2)), sway = c.shake ? .035 * sin(.19 * time) : 0
      matrix.compose(at.set(c.x, c.y + .2 * s, c.z), turn.setFromEuler(tilt.set(-c.pitch - (c.leap ? 0 : .06), c.yaw, sway)), size.setScalar(s))
      put(meshes[c.leap ? c.kind + ' leaps' : c.kind])
    }
    for (const mesh of all) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    }
  }
}
