import * as T from 'three'
import { trackMargin, trail } from './forestPlan.js'

// Follow the bulbous stem up to the underside of the cap, then curl
// over the lip. A slight lean keeps the young caps from looking machined.
function bolete() {
  const positions = [], colours = [], faces = []
  const slices = 12
  for (const [radius, h, hex] of [
    [0.032, -0.051, 0x503625], [0.038, 0.018, 0xbba382], [0.022, 0.096, 0xffebca],
    [0.067, 0.089, 0xc6a576], [0.092, 0.104, 0xe6bb74], [0.094, 0.115, 0x99401a],
    [0.08, 0.147, 0xce6020], [0.046, 0.169, 0xd67a38], [0, 0.175, 0xdc8a45],
  ]) {
    const colour = new T.Color(hex), row = positions.length / 3
    for (let i = 0; i < slices; i++) {
      const a = i * Math.PI * 2 / slices, r = radius * (1 + 0.05 * Math.sin(a * 3))
      positions.push(r * Math.cos(a) + h * 0.15, h + r * 0.077 * Math.sin(a), r * Math.sin(a))
      colours.push(colour.r, colour.g, colour.b)
      if (!row) continue
      const j = row + i, k = row + (i + 1) % slices
      faces.push(j - slices, j, k - slices)
      if (radius) faces.push(j, k, k - slices)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}

// Seed by position, not by the order in which the player visits trees.
export function boletes(scene, shade, base, forestCount, season, ground, clear) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed*=1.-smoothstep(8.,14.,distance(cameraPosition,instanceMatrix[3].xyz));
    `)
  }
  const mesh = new T.InstancedMesh(bolete(), mat, 256)
  mesh.name = 'boletes'
  mesh.receiveShadow = true
  mesh.visible = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // The colours are part of the shader. Have them from the start, so that
  // the first mushroom does not need another one.
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(3 * 256), 3).setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  const transform = new T.Matrix4(), scale = new T.Vector3(), colour = new T.Color()
  function cluster(x, z, stamp) {
    if (Math.hypot(shade.centre.x - x, shade.centre.y - z) > 27) return
    let seed = Math.imul(Math.floor(x * 101), 5791) ^ Math.imul(Math.floor(z * 79), 613)
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const yaw = rand() * 6.28
    const count = 2 + Math.floor(rand() * 3)
    const brown = rand()
    for (let j = 0; j < count && mesh.count < mesh.instanceMatrix.count; j++) {
      const a = yaw + j * 2.4, r = 0.22 * Math.sqrt(j)
      const u = x + Math.sin(a) * r, v = z + Math.cos(a) * r
      const size = j ? 0.49 + rand() * 0.42 : 0.95 + rand() * 0.33
      if (!clear(u, v) || trackMargin(u, v) < 0.3) continue
      transform.makeRotationY(a).scale(scale.setScalar(size))
      transform.setPosition(u, ground(u, v), v)
      stamp(u, v, 0.14 + size * 0.18, 0.87)
      mesh.setMatrixAt(mesh.count, transform)
      mesh.setColorAt(mesh.count++, colour.setRGB(1 - brown * 0.53, 0.94 - brown * 0.29, 0.84 - brown * 0.18))
    }
  }
  return stamp => {
    mesh.count = 0
    if (season.value.z || season.value.x) {
      mesh.visible = false
      return
    }
    const autumn = season.value.y
    // Along the mixed woodland trail, use the same glades even on
    // mobile, where some of the smaller trees are omitted.
    for (let i = 1; i < trail.length; i += autumn ? 1 : 2) {
      const [x, z] = trail[i], [a, b] = trail[i - 1]
      const t = (i % 4 < 2 ? 1.59 : -1.88) / Math.hypot(x - a, z - b)
      cluster(x + (z - b) * t, z - (x - a) * t, stamp)
    }
    for (const i of shade.nearby) {
      if (i >= forestCount || base.getW(i) < 5) continue
      const x = base.getX(i), z = base.getZ(i)
      const angle = x * 7.49 + z * 11.61
      if (angle - Math.floor(angle) < (autumn ? 0.51 : 0.26))
        cluster(x + Math.cos(angle) * 1.08, z + Math.sin(angle) * 1.08, stamp)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor.needsUpdate = true
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.computeBoundingSphere()
  }
}
