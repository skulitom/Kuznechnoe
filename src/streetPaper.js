import * as T from 'three'
import { gust } from './soundStage.js'

const { abs, cos, hypot, max, min, sin, PI } = Math

// A creased scrap of a handbill, paler on the fold.
function handbill() {
  const shape = new T.PlaneGeometry(.17, .245, 4, 12).rotateX(-PI / 2)
  const p = shape.attributes.position, colours = []
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 5), col = i % 5
    p.setY(i, abs(p.getX(i)) * .25 + .008 * cos(.6 * row + col))
    const ink = col === 0 || col === 4 ? 0 : row === 2 ? .53 : row >= 5 && row % 2 ? .24 : 0
    colours.push(.85 - ink, .79 - ink * .86, .68 - ink * .49)
  }
  shape.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  shape.computeVertexNormals()
  return shape
}

// Wind usually blows east and slightly south, like the smoke. Where
// the wind runs along a street, a gust still carries scraps to one side.
function crossing(roads, roofed, walker, reach) {
  const x = walker.x - sin(walker.yaw) * reach, z = walker.z - cos(walker.yaw) * reach
  let best, near = 9
  for (const s of roads.near(x, z) ?? []) {
    if (s.dirt || s.stairs || s.width < 4 || s.width > 12 || s.d2 < 16) continue
    const t = max(.08, min(.92, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.d2))
    const u = s.x + t * s.dx, v = s.z + t * s.dz, gap = hypot(u - x, v - z)
    if (gap >= near || hypot(u - walker.x, v - walker.z) < 3) continue
    const d = Math.sqrt(s.d2), ax = s.dx / d, az = s.dz / d
    const along = (ax + .42 * az) * min(4.5, d * .28)
    const side = (az > .42 * ax ? 1 : -1) * (.5 * s.width + .36)
    const dx = side * az + along * ax, dz = -side * ax + along * az
    if (roofed(u - dx, v - dz) || roofed(u + dx, v + dz)) continue
    best = { x: u, z: v, dx, dz, ax, az }
    near = gap
  }
  return best
}

// Decorative scraps only. Player-owned paper and notebooks stay in
// the authoritative shared item list, where they can still be picked up.
export function streetPaper(scene, { roads, terrain, floor, roofed }) {
  const mesh = new T.InstancedMesh(handbill(), new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), 3)
  mesh.name = 'windblown paper'
  mesh.count = 0
  mesh.visible = mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const rotation = new T.Euler(), scale = new T.Vector3(), matrix = new T.Matrix4()
  let gusts = 0, wait = 3, time = 0, flight
  return function step(dt, s) {
    time += dt
    const shown = mesh.visible
    mesh.count = 0
    mesh.visible = false
    if (!s || s.mode !== 'walk' || s.weather === 'snow' || s.freshSnow > .5 || roofed(s.x, s.z)) {
      flight = null
      wait = 3
      return shown
    }
    const storm = s.weather === 'thunderstorm'
    if (!flight && (wait -= dt) <= 0) {
      wait = 2
      const path = crossing(roads, roofed, s, 9 + 3 * sin(3.71 * gusts))
      if (path) {
        const wind = gust(time, storm) * (storm ? 4.8 : s.weather === 'mist' ? 1.8 : 3.1)
        const duration = 2 * hypot(path.dx, path.dz) / wind
        flight = { ...path, duration, age: 0, count: storm ? 3 : 1 + gusts % 2 }
        wait = (storm ? 9 : 21) + 4 * sin(4.17 * ++gusts)
      }
    }
    if (!flight) return shown
    const f = flight
    f.age += dt
    if (f.age > f.duration + 2 || hypot(f.x - s.x, f.z - s.z) > 32) {
      flight = null
      return shown
    }
    for (let i = 0; i < f.count; i++) {
      const age = f.age - .36 * i, rest = max(0, age - f.duration)
      if (age <= 0 || rest >= 1.28) continue
      // Skitter along the ground, catch the air twice, then tumble
      // into the grass on the far side. The corners clear the road crown.
      const t = min(1, age / f.duration), phase = t * 2 * PI
      const across = 2 * t - 1 - .12 * sin(phase)
      const lift = abs(sin(phase)) ** 1.5
      const flutter = sin(phase * 4 + i), aside = .46 * i + .4 * flutter * lift
      const x = f.x + f.dx * across + f.ax * aside, z = f.z + f.dz * across + f.az * aside
      const y = max(floor(x, z), terrain(x, z) + .12) + .044 + (.44 + .32 * t + .08 * i) * lift
      const size = (.85 + .22 * cos(4 * i)) * min(1, 6 * age, (1.28 - rest) * 2)
      rotation.set(phase * 2 + .51 * lift * flutter, .43 * phase + i * 3.7, lift * sin(7 * phase + i))
      matrix.makeRotationFromEuler(rotation).scale(scale.setScalar(size)).setPosition(x, y, z)
      mesh.setMatrixAt(mesh.count++, matrix)
    }
    mesh.visible = !!mesh.count
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
    return shown || mesh.visible
  }
}
