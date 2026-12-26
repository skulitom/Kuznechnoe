import * as T from 'three'
import { leafShape } from './forestFloor.js'

const { abs, cos, exp, max, min, sin } = Math
const ochre = [0xe7a238, 0xc06a29, 0xf5c253, 0xca8632]
const faded = [0x886c4c, 0x775b42, 0xa08460, 0x937965]

function batch(scene, name, geometry, paint, capacity) {
  const mesh = new T.InstancedMesh(geometry, new T.MeshLambertMaterial(paint), capacity)
  mesh.name = name
  mesh.count = 0
  mesh.frustumCulled = mesh.visible = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}

// Kicked leaves and shaken-off snow only live for the flight and a
// moment on the ground. Nothing is written to the stored forest plots.
export function groundLife(scene, { season, floor, climbs, roofed, reduced }) {
  const shape = leafShape()
  shape.computeVertexNormals()
  const litter = batch(scene, 'scattered leaves', shape, { side: T.DoubleSide }, 54)
  const m = new T.Matrix4(), scale = new T.Vector3(), turn = new T.Euler(), colour = new T.Color()
  const leaves = []
  litter.setColorAt(0, colour)
  let seed = 1473
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  function footfall(p, pace, landing, surface) {
    if (reduced || !landing && pace <= 4 || roofed(p.x, p.z) || abs(p.y - floor(p.x, p.z)) > .4) return
    if (season.value.z) return
    const fresh = !!season.value.y
    // Under the trees in the woods there is litter all year. In
    // autumn the broadleaf trees on the verges also drop their leaves.
    if (surface !== 'leaves' && surface !== 'litter') {
      if (!fresh || surface !== 'grass' && surface !== 'earth') return
      const tree = climbs.treeAt(p.x, p.z, 3)
      if (!tree || tree.kind !== 'birch' && tree.kind !== 'leafy') return
    }
    const count = fresh ? (landing ? 9 : 7) : 3
    for (let i = 0; i < count; i++) {
      const yaw = p.yaw + (random() - .5) * (landing ? 6.28 : 2.8)
      const travel = (.6 + random()) * (landing ? 1.15 : min(2.4, pace * .3))
      const dx = -sin(yaw) * travel, dz = -cos(yaw) * travel
      const dy = floor(p.x + dx, p.z + dz) - p.y
      if (abs(dy) > 1) continue
      if (leaves.length === litter.instanceMatrix.count) leaves.shift()
      leaves.push({ x: p.x, y: p.y, z: p.z, dx, dy, dz, age: 0, fresh,
        phase: 6.28 * random(), size: .76 + .66 * random(), flight: .55 + .45 * random(), shade: i % 4 })
    }
  }

  function step(dt, enabled) {
    if (!leaves.length) return false
    litter.count = 0
    for (const leaf of leaves) {
      leaf.age += dt
      const t = min(1, leaf.age / leaf.flight), rest = max(0, leaf.age - leaf.flight)
      if (!enabled || season.value.z || leaf.fresh !== !!season.value.y || rest >= .55) continue
      // A quick kick, then air resistance slows the leaf. It flutters
      // from side to side and settles flat on the slope ahead.
      const drift = (1 - exp(-3 * t)) / (1 - exp(-3))
      const arc = 4 * t * (1 - t), phase = leaf.phase + t * 11
      const sway = .07 * arc * sin(phase)
      const x = leaf.x + leaf.dx * drift + leaf.dz * sway
      const y = leaf.y + leaf.dy * drift + .025 + .84 * leaf.flight ** 2 * arc
      const z = leaf.z + leaf.dz * drift - leaf.dx * sway
      turn.set(1.6 * arc * cos(phase), phase, 1.1 * arc * sin(phase))
      const size = leaf.size * min(1, (.55 - rest) * 3)
      m.makeRotationFromEuler(turn).scale(scale.setScalar(size)).setPosition(x, y, z)
      litter.setMatrixAt(litter.count, m)
      litter.setColorAt(litter.count, colour.set((leaf.fresh ? ochre : faded)[leaf.shade]))
      leaves[litter.count++] = leaf
    }
    leaves.length = litter.count
    litter.visible = !!litter.count
    if (litter.visible) litter.instanceMatrix.needsUpdate = litter.instanceColor.needsUpdate = true
    return true
  }

  return { footfall, step }
}
