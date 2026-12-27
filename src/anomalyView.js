import * as T from 'three'
import { visitLoops } from './anomalyPlan.js'
import { loopBits } from './loopIds.js'

const { cos, sin, PI } = Math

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

export function anomalyView(scene, reduced) {
  let geometry, count = 0
  const pool = []
  function add() {
    geometry ??= carbonLoop()
    const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
    mesh.name = 'Carbon loop'
    mesh.raycast = () => {}
    pool.push(mesh)
    return mesh
  }
  return (s, player) => {
    if (!s.attuned && !s.loopMask && !count) return
    let seen = 0
    visitLoops(s, player, reduced, (site, at, _distance, scale, t) => {
      const mesh = pool[seen] ?? add()
      seen++
      if (!mesh.parent) scene.add(mesh)
      mesh.position.copy(at)
      mesh.rotation.set(.12 * sin(t), site.yaw + .26 * sin(.9 * t), .09 * sin(1.3 * t))
      mesh.scale.setScalar(scale)
      const read = s.loopMask & loopBits[site.id]
      const colour = s.attuned > 0 ? (read ? 0xffb481 : 0xffffff) : (read ? 0xbf8c66 : 0x93aabb)
      mesh.material.color.setHex(colour)
    })
    while (count > seen) pool[--count].removeFromParent()
    count = seen
  }
}
