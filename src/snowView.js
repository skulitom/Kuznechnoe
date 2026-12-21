import * as T from 'three'
import { maxPrints, printLife, radius } from './snowPlay.js'
import { jacketColor } from './partyPlayers.js'

// One sole, mirrored for the other boot. The bright lip is displaced powder,
// with a darker toe and heel where the lugs compressed the snow.
function bootTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 224
  const g = c.getContext('2d')
  const sole = new Path2D('M 61 19 C 99 15 110 56 97 97 Q 84 135 94 157 Q 104 204 64 204 Q 27 204 34 160 Q 39 143 28 101 C 15 51 30 23 61 19')
  g.lineJoin = g.lineCap = 'round'
  g.shadowBlur = 6
  g.shadowColor = '#29436288'
  g.strokeStyle = '#fff9'
  g.lineWidth = 8
  g.stroke(sole)
  g.shadowBlur = 0
  const hollow = g.createLinearGradient(36, 55, 94, 70)
  hollow.addColorStop(0, '#37547677')
  hollow.addColorStop(0.6, '#4f739744')
  hollow.addColorStop(1, '#88a7c22b')
  g.fillStyle = hollow
  g.fill(sole)
  g.clip(sole)
  g.strokeStyle = '#23405e65'
  g.lineWidth = 5
  g.stroke(sole)
  for (let i = 0; i < 10; i++) {
    const y = 24 + i * 19
    if (i === 6) continue
    g.beginPath()
    g.moveTo(26, y)
    g.lineTo(48, y + 6)
    g.lineTo(60, y + 1)
    g.lineTo(80, y + 9)
    g.lineTo(105, y)
    g.strokeStyle = '#223b5c69'
    g.lineWidth = 8
    g.stroke()
  }
  for (let i = 1; i < 900; i++) {
    g.fillStyle = i % 3 ? '#fff4' : '#283f6133'
    g.fillRect(64 + 43 * Math.sin(i * 15.64), 20 + (i * 53.7) % 182, 2, 2)
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Batch the whole trail. Only resample slopes when prints are added or retired.
function footsteps(scene, roads) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(maxPrints * 12), 3)
  const colors = new T.BufferAttribute(new Float32Array(maxPrints * 16).fill(1), 4)
  const uv = [], indices = []
  for (let i = 0; i < maxPrints; i++) {
    const j = 4 * i
    uv.push(0, 1, 1, 1, 0, 0, 1, 0)
    indices.push(j, j + 2, j + 1, j + 2, j + 3, j + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', colors)
  const material = new T.MeshBasicMaterial({
    map: bootTexture(), vertexColors: true, transparent: true, depthWrite: false,
    side: T.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -1,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  scene.add(mesh)
  let revision = -1
  return (play) => {
    const { prints, time } = play
    mesh.visible = prints.length > 0
    if (!mesh.visible) return
    const changed = revision !== play.revision
    for (let i = 0; i < prints.length; i++) {
      const { x, z, yaw, side, born } = prints[i]
      const fade = T.MathUtils.smoothstep(printLife - time + born, 0, 7)
      for (let j = 0; j < 4; j++) colors.setW(i * 4 + j, fade)
      if (!changed) continue
      const c = Math.cos(yaw), s = Math.sin(yaw)
      const lift = roads.blocked(x, z, null, 0) ? 0.104 : 0.014
      for (let j = 0; j < 4; j++) {
        const u = (j % 2 ? 0.119 : -0.119) * side, v = j < 2 ? -0.2 : 0.2
        const a = x + c * u + s * v, b = z - s * u + c * v
        positions.setXYZ(i * 4 + j, a, play.ground(a, b) + lift, b)
      }
    }
    if (changed) positions.needsUpdate = true
    colors.needsUpdate = true
    geometry.setDrawRange(0, prints.length * 6)
    revision = play.revision
  }
}

function packedSnow() {
  const geometry = new T.IcosahedronGeometry(radius, 10)
  const p = geometry.attributes.position
  const colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const grain = Math.sin(215 * x + 327 * y) * Math.cos(237 * z - 61 * y)
    const r = 1 + 0.026 * grain + 0.037 * Math.sin(59 * y + 23 * x) * Math.cos(66 * z)
    p.setXYZ(i, x * r, y * r * 0.97, z * r)
    const shade = 0.92 + 0.08 * grain
    colors.push(shade * 0.9, shade * 0.96, shade)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  return geometry
}

function mitten(camera, snow, material) {
  const group = new T.Group()
  camera.add(group)
  const wool = new T.MeshLambertMaterial({ color: 0x273d54 })
  const trim = new T.MeshLambertMaterial({ color: 0xffbf54 })
  const sleeve = new T.MeshLambertMaterial()
  const sphere = new T.SphereGeometry(1, 16, 12)
  function finger(x, y, z, w, h, d, tilt) {
    const part = new T.Mesh(sphere, wool)
    part.position.set(x, y, z)
    part.scale.set(w, h, d)
    part.rotation.z = tilt
    group.add(part)
  }
  finger(0.008, -0.077, 0, 0.079, 0.038, 0.089, 0.16)
  finger(-0.062, -0.046, 0.037, 0.023, 0.057, 0.029, 0.33)
  for (let i = 0; i < 4; i++)
    finger(0.069 - (i === 3 ? 0.012 : 0), -0.034 - 0.008 * i, -0.048 + 0.033 * i, 0.019, 0.054, 0.021, -0.4)
  function band(y, height, r, bottom, mat) {
    const part = new T.Mesh(new T.CylinderGeometry(r, bottom, height, 24), mat)
    part.position.set(0.017 - y * 0.32, y - 0.092, 0.027 - y * 0.38)
    part.rotation.set(-0.36, 0, 0.3)
    group.add(part)
  }
  band(-0.129, 0.19, 0.067, 0.092, sleeve)
  band(-0.027, 0.062, 0.054, 0.062, wool)
  for (const y of [-0.013, -0.024]) band(y, 0.005, 0.059, 0.06, trim)
  const ball = new T.Mesh(snow, material)
  group.add(ball)
  return (s, play, visible, slot, reduced) => {
    const follow = visible && !reduced && play.release < 0.23
    group.visible = visible && (s.snowball || follow)
    if (!group.visible) return
    sleeve.color.setHex(jacketColor(slot))
    ball.visible = !!s.snowball
    const reach = s.snowball ? 0 : 1 - play.release / 0.23
    const lift = reduced ? 1 : s.snowball ? T.MathUtils.smoothstep(play.lift, 0, 0.21) : reach
    const h = 0.39 / camera.projectionMatrix.elements[5]
    const scale = h * Math.min(2.45, camera.aspect * 3.35)
    const rest = camera.aspect < 0.85 ? 1.11 : 0.94
    group.scale.setScalar(scale)
    group.position.set(h * camera.aspect * (0.61 - 0.34 * reach),
      h * (-1.48 + rest * lift + 0.24 * reach), -0.39 - 0.08 * reach)
    group.rotation.x = -0.55 * reach
  }
}

export function snowView(scene, camera, roads, reduced) {
  const group = new T.Group()
  scene.add(group, camera)
  const trail = footsteps(group, roads)
  const geometry = packedSnow()
  const material = new T.MeshLambertMaterial({ vertexColors: true })
  const hold = mitten(camera, geometry, material)
  const balls = new T.InstancedMesh(geometry, material, 10)
  const powder = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xe3efff }), 240)
  for (const mesh of [balls, powder]) {
    mesh.frustumCulled = false
    mesh.count = 0
    group.add(mesh)
  }
  const matrix = new T.Matrix4()
  return (s, play, visible, slot) => {
    group.visible = !!play && s.mode === 'walk' && s.season === 3
    hold(s, play, group.visible && visible, slot, reduced)
    if (!group.visible) return
    trail(play)
    balls.count = powder.count = 0
    for (const b of play.balls) {
      if (!b.remote && b.age < 0.025) continue
      matrix.makeRotationX(b.age * 8).setPosition(b.x, b.y, b.z)
      balls.setMatrixAt(balls.count++, matrix)
    }
    for (const burst of play.bursts) {
      const t = play.time - burst.born
      for (let i = 0; i < (reduced ? 8 : 24); i++) {
        const a = i * 2.4, r = (0.6 + (i % 6) * 0.28) * t
        const size = (0.027 + 0.008 * (i % 4)) * (1 - t / 0.43)
        const y = Math.max(-0.04, (0.7 + i % 5 * 0.48) * t - 5 * t * t)
        matrix.makeScale(size, size, size).setPosition(burst.x + r * Math.cos(a), burst.y + y, burst.z + r * Math.sin(a))
        powder.setMatrixAt(powder.count++, matrix)
      }
    }
    if (balls.count) balls.instanceMatrix.needsUpdate = true
    if (powder.count) powder.instanceMatrix.needsUpdate = true
  }
}
