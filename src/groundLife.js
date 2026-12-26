import * as T from 'three'
import { streetPaper } from './streetPaper.js'
import { windfall } from './windfall.js'
import { swayed } from './climbTrees.js'
import { leafShape } from './forestFloor.js'

const { abs, cos, exp, hypot, max, min, sin, sqrt } = Math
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
export function groundLife(scene, { season, floor, climbs, roofed, reduced, camera, breeze, roads, terrain = floor }) {
  const paper = roads && !reduced && streetPaper(scene, { roads, terrain, floor, roofed })
  const branches = windfall({ climbs, floor, roofed })
  const shape = leafShape()
  shape.computeVertexNormals()
  const litter = batch(scene, 'scattered leaves', shape, { side: T.DoubleSide }, 54)
  const m = new T.Matrix4(), scale = new T.Vector3(), turn = new T.Euler(), colour = new T.Color()
  const snow = batch(scene, 'branch snow', new T.IcosahedronGeometry(1, 0), { color: 0xe3efff }, 144)
  const leaves = [], powder = [], shaken = new Map()
  litter.setColorAt(0, colour)
  let seed = 1473
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296

  function footfall(p, pace, landing, surface) {
    if (reduced || !landing && pace <= 4 || roofed(p.x, p.z) || abs(p.y - floor(p.x, p.z)) > .4) return
    if (season.value.z) return shake(p, landing ? 1.8 : 1.2, false)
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

  function scatter(dt, enabled) {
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

  // Use the knee and tip of a live branch as drawn for the climber.
  // A few heavy clumps fall together, with finer powder drifting behind.
  function shed(tree, limb) {
    const { knee, tip } = limb
    const mix = k => .4 * knee[k] + .6 * tip[k]
    const y = mix('y'), sway = swayed(tree, y, breeze?.value ?? 0)
    const x = mix('x') + sway.x, z = mix('z') + sway.z
    const ground = floor(x, z), base = terrain(x, z)
    if (y - ground < .7) return
    for (let i = 0; i < 24; i++) {
      const fine = i >= 5, yaw = random() * 6.28
      const radius = (.14 + random() * .62) * (fine ? 1 : .5)
      const dx = cos(yaw) * radius + (fine ? .4 : .1), dz = sin(yaw) * radius
      const drop = y - ground + base - terrain(x + dx, z + dz)
      if (drop <= 0) continue
      if (powder.length === snow.instanceMatrix.count) powder.shift()
      powder.push({ x, y, z, dx, dz, drop, yaw, age: -.15 * random(),
        size: (fine ? .015 : .05) * (1 + random()),
        flight: sqrt(2 * drop / (fine ? 4.5 + 2.4 * random() : 9.6)) })
    }
  }

  function shake(p, reach, blast) {
    const trees = []
    climbs.eachTree(p.x, p.z, reach, tree => {
      if (shaken.has(tree.row)) return
      const distance = hypot(p.x - tree.x, p.z - tree.z, max(0, tree.foot - p.y - 1, p.y - tree.top))
      if (distance <= reach) trees.push({ tree, distance })
    })
    trees.sort((a, b) => a.distance - b.distance)
    for (const { tree } of trees.slice(0, blast ? 3 : 1)) {
      // Shake the bough facing the disturbance, not a bare stub.
      const gap = ({ knee: q }) => hypot(q.x - p.x, q.z - p.z, .48 * (q.y - p.y))
      const live = tree.limbs.filter(l => !l.dead && l.tip.y > tree.foot + .7)
      live.sort((a, b) => gap(a) - gap(b))
      for (const limb of live.slice(0, blast ? 2 : 1)) shed(tree, limb)
      if (shaken.size === 32) shaken.delete(shaken.keys().next().value)
      shaken.set(tree.row, 12)
    }
  }

  function disturb(p) {
    if (p.kind === 'paper' || p.radius < 1.5) return
    // A shell overhead makes a noise but only the launch shakes a tree.
    const height = p.y - terrain(p.x, p.z)
    if (height < -.7 || height > 30 || roofed(p.x, p.z)) return
    branches.disturb(p)
    if (reduced || !season.value.z || camera && hypot(camera.position.x - p.x, camera.position.z - p.z) > 36) return
    const blast = p.kind === 'blast'
    shake(p, min(blast ? 10 : 2.4, .83 * p.radius), blast)
  }

  function fall(dt, enabled) {
    if (!season.value.z) shaken.clear()
    for (const [tree, left] of shaken) {
      if (left <= dt) shaken.delete(tree)
      else shaken.set(tree, left - dt)
    }
    if (!powder.length) return false
    snow.count = 0
    let kept = 0
    for (const flake of powder) {
      flake.age += dt
      const rest = max(0, flake.age - flake.flight)
      if (!enabled || !season.value.z || rest >= .26) continue
      powder[kept++] = flake
      if (flake.age <= 0) continue
      const t = min(1, flake.age / flake.flight)
      const drift = .15 + .85 * t + 1.5 * rest
      const x = flake.x + flake.dx * drift
      const y = flake.y - flake.drop * t * t + rest * (1.3 - 5 * rest)
      const z = flake.z + flake.dz * drift
      const size = flake.size * min(1, t * 25, 1 - rest / .26)
      m.makeRotationY(flake.yaw + t * 8).scale(scale.set(size, .83 * size, 1.24 * size)).setPosition(x, y, z)
      snow.setMatrixAt(snow.count++, m)
    }
    powder.length = kept
    snow.visible = !!snow.count
    if (snow.visible) snow.instanceMatrix.needsUpdate = true
    return true
  }

  function step(dt, enabled, s) {
    const drifting = paper && paper(dt, s)
    const stirred = scatter(dt, enabled)
    return fall(dt, enabled) || stirred || !!drifting
  }

  return { footfall, disturb, step, branches }
}
