import * as T from 'three'
import { part, merge } from './foodParts.js'
import { story } from './gameMode.js'
import { brass, iron, steel } from './strandFinish.js'
import { staffs } from './surveyStep.js'

const chalk = 0xfff2ce, ochre = 0xffbd35, oxide = 0xb53927, blue = 0x286074
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const disk = (x, y, z, radius, depth, color, n = 16) =>
  part(new T.CylinderGeometry(radius, radius, depth, n), color).rotateX(Math.PI / 2).translate(x, y, z)

// A portable survey target. Two split enamel arcs and the binocular
// symbol are riveted to opposite faces. Short spikes grip the sloping scree.
function staff() {
  const parts = [
    box(0, .6, 0, .075, 1.3, .077, iron),
    disk(0, 1.55, 0, .306, .047, iron, 36),
    disk(0, 1.55, 0, .293, .055, chalk, 36),
    box(0, 1.165, 0, .19, .151, .082, blue),
    disk(0, 1.55, 0, .043, .071, brass),
  ]
  for (const yaw of [0, 2.09, 4.19]) {
    parts.push(box(0, -.49, 0, .043, 1.13, .061, steel).rotateX(-.31).translate(0, .88, .048).rotateY(yaw))
    parts.push(box(0, .027, .327, .103, .066, .122, iron).rotateY(yaw))
    parts.push(box(0, -.069, .327, .044, .15, .048, steel).rotateY(yaw))
  }
  for (let i = 0; i < 7; i++) parts.push(box(0, .31 + i * .118, 0, .086, .117, .088, i % 2 ? ochre : iron))
  for (const side of [0, Math.PI]) {
    const items = []
    for (const sign of [-1, 1]) {
      items.push(part(new T.RingGeometry(.134, .227, 20, 1, -1.48, 2.96),
        sign === -1 ? oxide : blue).rotateZ(sign === -1 ? Math.PI : 0).translate(.028 * sign, 1.55, .029))
      items.push(box(sign * .14, 1.55, .031, .218, .014, .003, iron))
      items.push(disk(sign * .043, 1.15, .044, .035, .01, chalk), disk(sign * .043, 1.15, .051, .023, .009, blue))
      items.push(box(sign * .031, 1.19, .043, .037, .05, .008, chalk))
    }
    items.push(box(0, 1.55, .031, .014, .53, .003, iron), box(0, 1.185, .042, .058, .016, .007, chalk))
    for (const item of items) parts.push(item.rotateY(side))
  }
  return merge(parts)
}

export function staffView(scene, floor, prepare) {
  let targets
  return s => {
    const near = story() && s.mode === 'walk' && s.x > 273 && s.x < 1265 && s.z < -1010 && s.z > -1840
    if (near && !targets) {
      const material = new T.MeshLambertMaterial({ vertexColors: true })
      prepare(material)
      targets = new T.InstancedMesh(staff(), material, staffs.length)
      targets.name = 'split sights'
      for (const p of staffs) {
        const next = staffs[p.i + 1] ?? staffs[p.i - 1]
        const yaw = Math.atan2(next.x - p.x, next.z - p.z)
        targets.setMatrixAt(p.i, new T.Matrix4().makeRotationY(yaw).setPosition(p.x, floor(p.x, p.z), p.z))
      }
      scene.add(targets)
    }
    if (targets) targets.visible = near
  }
}
