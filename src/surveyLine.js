import * as T from 'three'
import { merge, part } from './foodParts.js'
import { brass, iron, steel } from './strandFinish.js'
import { topOf } from './summitPlan.js'
import { surveyPoint } from './surveyPlan.js'

const cliff = topOf('cliff')
const angle = Math.atan2(cliff.z - surveyPoint.z, cliff.x - surveyPoint.x)
const dx = Math.cos(angle), dz = Math.sin(angle)
const cream = 0xfff0cb, oxide = 0xbc4127, hinge = 1.6

// Measured along the bearing on the paper. The sign picks the shoulder
// visible between the trunks from both the previous and the next station.
export const rods = [6, -28, 54, 74, 98, -118, -139, -158, 172, -186, -204, 226, -243].map(m => {
  const side = Math.sign(m), along = Math.abs(m), across = 1.2 * side
  return {
    x: surveyPoint.x + along * dx - across * dz,
    z: surveyPoint.z + along * dz + across * dx,
    yaw: -angle - side * Math.PI / 2,
  }
})

const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const pin = (z, r, d, color) => part(new T.CylinderGeometry(r, r, d, 10).rotateX(Math.PI / 2), color).translate(0, 0, z)

function rod() {
  const parts = [
    box(0, .12, 0, .077, .55, .077, steel),
    box(0, .33, 0, .095, .055, .095, iron),
    box(0, 1.728, 0, .08, .036, .08, iron),
    pin(.048, .026, .067, brass).translate(0, hinge, 0),
  ]
  for (let i = 0; i < 6; i++) parts.push(box(0, .5 + .22 * i, 0, .067, .22, .067, i % 2 ? oxide : cream))
  return merge(parts)
}

// A split tail cut from sheet metal, riveted to the arm of a mailbox flag.
function vane() {
  const shape = new T.Shape().moveTo(.088, .033).lineTo(.525, .033).lineTo(.4, -.088)
    .lineTo(.525, -.21).lineTo(.088, -.21).closePath()
  return merge([
    box(.18, 0, 0, .4, .043, .018, iron),
    part(new T.ExtrudeGeometry(shape, { depth: .008, bevelEnabled: false }), oxide).translate(0, 0, .009),
    ...[.117, .335].map(x => pin(.015, .012, .014, brass).translate(x, 0, 0)),
  ])
}

export function surveyLine(scene, floor, prepare, reduced) {
  let poles, flags, mounts, previous, lift
  const turn = new T.Matrix4(), pose = new T.Matrix4()
  return (s, time, walking, on) => {
    const near = walking && s.x > surveyPoint.x - 68 && s.x < cliff.x + 68 &&
      Math.abs((s.z - surveyPoint.z) * dx - (s.x - surveyPoint.x) * dz) < 68
    if (!near) {
      if (poles) poles.visible = flags.visible = false
      lift = undefined
      return
    }
    if (!poles) {
      const material = new T.MeshLambertMaterial({ vertexColors: true })
      prepare(material)
      poles = new T.InstancedMesh(rod(), material, rods.length)
      flags = new T.InstancedMesh(vane(), material, rods.length)
      poles.name = 'survey rods'
      flags.name = 'survey flags'
      mounts = rods.map(({ x, z, yaw }, i) => {
        const base = new T.Matrix4().makeRotationY(yaw).setPosition(x, floor(x, z), z)
        poles.setMatrixAt(i, base)
        return base.multiply(turn.makeTranslation(0, hinge, .055))
      })
      scene.add(poles, flags)
    }
    poles.visible = flags.visible = true
    const dt = T.MathUtils.clamp(time - (previous ?? time), 0, .2)
    previous = time
    if (lift === +on) return
    lift = reduced || lift == null ? +on : T.MathUtils.clamp(lift + (on ? 1 : -1) * dt * 2.4, 0, 1)
    turn.makeRotationZ(-Math.PI / 2 * (1 - T.MathUtils.smoothstep(lift, 0, 1)))
    for (const [i, mount] of mounts.entries()) flags.setMatrixAt(i, pose.multiplyMatrices(mount, turn))
    flags.instanceMatrix.needsUpdate = true
    flags.computeBoundingSphere()
  }
}
