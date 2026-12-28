import * as T from 'three'
import { cans, nozzles, valveTime } from './sprayPlan.js'
import { canModel } from './sprayTin.js'
import { stamp } from './surfaces.js'

// A dense middle, a soft rim and stray droplets. White texels keep the mip
// levels clean where the alpha runs out.
function dabTexture() {
  const size = 128, data = new Uint8Array(size * size * 4).fill(255)
  let seed = 4127
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const alpha = new Float32Array(size * size)
  for (let i = 0; i < alpha.length; i++) {
    const d = Math.hypot(i % size + .5 - size / 2, (i / size | 0) + .5 - size / 2) / (size / 2)
    const core = 1 - T.MathUtils.smoothstep(d, .16, .74)
    alpha[i] = core * (.84 + .16 * random())
  }
  for (let i = 0; i < 420; i++) {
    const a = random() * 2 * Math.PI, d = (.3 + .6 * Math.sqrt(random())) * size / 2
    const x = size / 2 + Math.cos(a) * d, y = size / 2 + Math.sin(a) * d
    const r = .5 + random() ** 3 * 1.7, level = .35 + .6 * random()
    for (let v = Math.floor(y - r); v <= y + r; v++) for (let u = Math.floor(x - r); u <= x + r; u++) {
      const spot = level * Math.max(0, Math.min(1, r + .5 - Math.hypot(u - x, v - y)))
      const k = v * size + u
      if (u > 1 && v > 1 && u < size - 2 && v < size - 2) alpha[k] = Math.max(alpha[k], spot)
    }
  }
  alpha.forEach((value, i) => { data[4 * i + 3] = 255 * value })
  const texture = new T.DataTexture(data, size, size)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

// All paint shares one buffer. Once it is full, the oldest dabs give way.
export const maxFaces = 60000
function paintwork(scene) {
  const geometry = new T.BufferGeometry()
  const position = new T.BufferAttribute(new Float32Array(maxFaces * 9), 3)
  const normal = new T.BufferAttribute(new Int8Array(maxFaces * 12), 4, true)
  const uv = new T.BufferAttribute(new Int16Array(maxFaces * 6), 2, true)
  const color = new T.BufferAttribute(new Uint16Array(maxFaces * 12), 4, true)
  const attributes = { position, normal, uv, color }
  for (const [name, attribute] of Object.entries(attributes)) {
    attribute.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, attribute)
  }
  geometry.setDrawRange(0, 0)
  const material = new T.MeshLambertMaterial({
    map: dabTexture(), vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
  })
  // The signed coordinates run from -1 to 1 across the stamp.
  material.map.repeat.setScalar(.5)
  material.map.offset.setScalar(.5)
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'spray paint'
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.receiveShadow = true
  mesh.visible = false
  scene.add(mesh)
  const colours = cans.map(c => new T.Color(c.paint))
  let next = 0, drawn = 0, total = 0
  function touched(from, to) {
    for (const attribute of Object.values(attributes)) {
      attribute.addUpdateRange(from * 3 * attribute.itemSize, (to - from) * 3 * attribute.itemSize)
      attribute.needsUpdate = true
    }
  }
  return {
    get faces() { return drawn },
    get dabs() { return total },
    lay(set, dab, alpha) {
      const { r, g, b } = colours[dab.color]
      const start = next
      let i = 0, wrapped = false
      // Turn each stamp differently, but the same way for everyone.
      stamp(set, dab, dab.x * 91.7 + dab.y * 57.3 + dab.z * 73.1, (x, y, z, nx, ny, nz, u, v) => {
        const k = next * 3 + i
        position.setXYZ(k, x, y, z)
        normal.setXYZ(k, nx, ny, nz)
        uv.setXY(k, u, v)
        color.setXYZW(k, r, g, b, alpha)
        if (++i < 3) return
        i = 0
        drawn = Math.max(drawn, ++next)
        if (next === maxFaces) {
          touched(wrapped ? 0 : start, maxFaces)
          wrapped = true
          next = 0
        }
      })
      if (next !== start || wrapped) {
        total++
        touched(wrapped ? 0 : start, next)
        geometry.setDrawRange(0, drawn * 3)
        mesh.visible = true
      }
    },
  }
}

// Fine droplets between the nozzle and the surface.
const drops = 90
function mist(parent) {
  const position = new T.BufferAttribute(new Float32Array(drops * 3), 3)
  const geometry = new T.BufferGeometry().setAttribute('position', position)
  const points = new T.Points(geometry, new T.PointsMaterial({
    size: .0075, transparent: true, opacity: .5, depthWrite: false,
  }))
  points.frustumCulled = false
  points.visible = false
  parent.add(points)
  const along = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3()
  return (from, to, id, time, width = 1, drift = 0) => {
    points.visible = !!from
    if (!from) return
    points.material.opacity = .5 * (1 - drift)
    points.material.color.set(cans.find(c => c.id === id).paint)
    along.subVectors(to, from)
    const length = along.length()
    side.set(along.z, 0, -along.x).normalize()
    up.crossVectors(side, along).normalize()
    for (let i = 0; i < drops; i++) {
      const cycle = time * (5 + i % 5) + i * .618, f = drift + (1 - drift) * (cycle % 1)
      const a = i * 2.4 + Math.floor(cycle) * 17.3
      const spread = (.004 + .05 * f * length * width) * Math.sqrt((i * .381) % 1)
      const c = Math.cos(a) * spread, s = Math.sin(a) * spread
      position.setXYZ(i, from.x + along.x * f + side.x * c + up.x * s,
        from.y + along.y * f + side.y * c + up.y * s, from.z + along.z * f + side.z * c + up.z * s)
    }
    position.needsUpdate = true
  }
}

export function sprayView(scene, camera, height, others) {
  const hidden = new Map(cans.map(can => {
    const mesh = canModel(can.id, true)
    const [x, z] = can.spot
    mesh.position.set(x, can.y(x, z, height), z)
    // Keep the label out of sight, against whatever the can stands by.
    mesh.rotation.y = Math.atan2(x - can.open[0], z - can.open[1])
    mesh.receiveShadow = true
    scene.add(mesh)
    return [can.id, mesh]
  }))
  const paint = paintwork(scene)
  // Create every cloud before the outdoor light is applied to the scene.
  const mine = mist(camera), theirs = Array.from({ length: others }, () => mist(scene))
  const from = new T.Vector3(), to = new T.Vector3()
  return {
    paint,
    can: id => hidden.get(id),
    place: id => hidden.get(id).position,
    take(id) { hidden.get(id).visible = false },
    bring(id) { hidden.get(id).visible = true },
    draw(state, friends, time, reduced) {
      const clock = reduced ? time * .3 : time
      const { nozzle } = camera.userData
      const puff = !reduced && state.sprayPuff
      const reach = state.spraying || puff
      if (reach && nozzle) mine(nozzle, to.set(0, 0, -reach), state.can, clock,
        nozzles[state.nozzle ?? 1].size, puff ? state.valveAge / valveTime : 0)
      else mine()
      theirs.forEach((cloud, i) => {
        const p = friends?.[i]
        if (!p?.can || !p.spray) return cloud()
        const c = Math.cos(p.pitch), dx = -Math.sin(p.yaw) * c, dy = -Math.sin(p.pitch), dz = -Math.cos(p.yaw) * c
        const eye = p.y + 1.77 - p.crouch
        to.set(p.x + dx * p.spray, eye + dy * p.spray, p.z + dz * p.spray)
        from.set(p.x + dx * .55 + Math.cos(p.yaw) * .19, eye - .3 + dy * .55, p.z + dz * .55 - Math.sin(p.yaw) * .19)
        cloud(from, to, p.can, clock + i * 1.7)
      })
    },
  }
}
