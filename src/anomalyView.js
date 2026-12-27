import * as T from 'three'
import { foldRoom } from './foldRoomPlan.js'
import { story } from './gameMode.js'
import { scalePoint } from './quarryPath.js'
import { bearing, datum, deck, railPoint } from './stationPlan.js'

const { cos, sin, hypot, PI } = Math
const [x, z] = railPoint(30, 0)
const sites = [
  { x, z, y: datum + deck + 1.5, yaw: -bearing },
  { x: scalePoint.x + 2.4, z: scalePoint.z + 1, y: scalePoint.y + .35, yaw: .4 },
  { x: foldRoom.x, z: foldRoom.front - 2, y: foldRoom.y + 1.45, yaw: 0 },
]

// A strip of the map's blue carbon paper, punched like a ticket. The
// two passes through the centre miss each other by a hand's breadth.
function carbonLoop() {
  const points = [], colours = [], ink = new T.Color()
  function face(colour, ...corners) {
    ink.setHex(colour)
    for (const p of corners) {
      points.push(p.x, p.y, p.z)
      colours.push(ink.r, ink.g, ink.b)
    }
  }
  function section(i) {
    const t = i * PI / 32
    const centre = new T.Vector3(.43 * sin(t), .19 * sin(2 * t), .12 * cos(t))
    const tangent = new T.Vector3(.43 * cos(t), .38 * cos(2 * t), -.12 * sin(t)).normalize()
    const across = new T.Vector3(-tangent.y, tangent.x, 0).normalize()
    across.applyAxisAngle(tangent, .9 * sin(3 * t))
    return [-.057, -.048, -.016, .016, .048, .057].map(w => centre.clone().addScaledVector(across, w))
  }
  let a = section(0)
  for (let i = 1; i <= 64; i++) {
    const b = section(i), blue = i % 16 < 8 ? 0x197297 : 0x254378
    const bands = [0x94ffec, blue, i % 4 ? blue : 0xffc971, blue, 0x94ffec]
    for (let j = 0; j < bands.length; j++) {
      if (j === 2 && i % 4 === 2) continue
      face(bands[j], a[j], b[j], b[j + 1], a[j], b[j + 1], a[j + 1])
    }
    a = b
  }
  // The two gold punch-outs hang inside the loops.
  for (const x of [-.265, .265]) {
    const top = new T.Vector3(x, .08, 0), bottom = new T.Vector3(x, -.08, 0)
    const corner = i => new T.Vector3(x + .052 * cos(i * PI / 2), 0, .052 * sin(i * PI / 2))
    for (let i = 0; i < 4; i++) {
      face(i % 2 ? 0xffca62 : 0xfff5b9, top, corner(i), corner(i + 1))
      face(i % 2 ? 0xdb652a : 0xffa438, bottom, corner(i), corner(i + 1))
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  return geometry
}

// Find clear air once, while the walker is settling. Keep the loop in
// that spot when they get up, turn away or come back from the map.
function beside(s, player) {
  let at
  if (player.dropPoint) {
    for (const turn of [0, -.45, .45]) {
      const spot = player.dropPoint(turn, 3)
      if (spot && hypot(spot.x - s.x, spot.z - s.z) > 1.5) {
        at = spot
        break
      }
    }
  }
  const distance = player.dropPoint ? 1.25 : 3
  const x = at?.x ?? s.x - distance * sin(s.yaw), z = at?.z ?? s.z - distance * cos(s.yaw)
  const y = s.seat?.y != null ? s.seat.y + (s.seat.eye ?? .81) : (at?.y ?? player.surface(s.x, s.z)) + 1.45
  return { x, z, y, yaw: s.yaw }
}

export function anomalyView(scene, reduced) {
  let geometry, material, local, last, count = 0
  const pool = []
  function add() {
    geometry ??= carbonLoop()
    material ??= new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
    const mesh = new T.Mesh(geometry, material)
    mesh.name = 'Carbon loop'
    mesh.raycast = () => {}
    pool.push(mesh)
    return mesh
  }
  return (s, player) => {
    const left = s.attuned
    if (!left && !local) return
    let seen = 0
    if (s.mode === 'walk' && !s.target && player && story() && left > 0) {
      if (!local || left > last) local = beside(s, player)
      last = left
      for (const site of [local, ...sites]) {
        const distance = hypot(s.x - site.x, s.z - site.z)
        if (distance > 30 || distance < .55) continue
        if (site !== local && hypot(local.x - site.x, local.z - site.z) < 1.5) continue
        const mesh = pool[seen] ?? add()
        seen++
        if (!mesh.parent) scene.add(mesh)
        const t = reduced ? 0 : left
        mesh.position.set(site.x, site.y + .055 * sin(t * 1.6), site.z)
        mesh.rotation.set(.12 * sin(t), site.yaw + .26 * sin(.9 * t), .09 * sin(1.3 * t))
        const size = T.MathUtils.smoothstep(distance, .55, 1.25) * (1 - T.MathUtils.smoothstep(distance, 22, 30))
        mesh.scale.setScalar(size)
      }
    } else if (!left && s.mode === 'walk' && !s.target) local = null
    while (count > seen) pool[--count].removeFromParent()
    count = seen
  }
}
