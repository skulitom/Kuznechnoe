import * as T from 'three'
import { jacketColor } from './partyPlayers.js'
import { openHand, sleeveView } from './wave.js'

const { sin } = Math
// How far up the sleeves are pushed, and how far it is from the wrist to the middle of the palm.
const bare = 0.21, palm = 0.068

// The walker's own bare hands under a tap, palm to palm. They stay at the tap in the world.
export function washView(scene) {
  const group = new T.Group()
  scene.add(group)
  const arms = [-1, 1].map(side => {
    const hand = openHand(true), arm = new T.Group(), { sleeve, jacket } = sleeveView(arm, hand)
    hand.scale.x = side
    for (const part of sleeve.children) if (part !== hand) {
      part.position.y -= bare
      part.scale.set(0.84, 1, 0.76)
    }
    const wrist = new T.Mesh(new T.CylinderGeometry(0.031, 0.046, bare + 0.03, 18).translate(0, -(bare + 0.03) / 2 + 0.012, 0), hand.children[0].material)
    wrist.scale.z = 0.86
    sleeve.add(wrist)
    group.add(arm)
    return { arm, jacket, side }
  })
  const right = new T.Vector3(), way = new T.Vector3(), inward = new T.Vector3(), over = new T.Vector3(), basis = new T.Matrix4()
  return (rub, camera, slot) => {
    group.visible = !!rub
    if (!rub) return
    const { at, age } = rub
    right.set(1, 0, 0).applyQuaternion(camera.quaternion).setY(0).normalize()
    for (const { arm, jacket, side } of arms) {
      // From the shoulder, past the eyes, to the water.
      way.copy(at).sub(camera.position).addScaledVector(right, -side * 0.17)
      way.y += 0.56
      way.normalize()
      // The upper hand lies half over the other one.
      inward.copy(right).multiplyScalar(-side).add(over.set(0, side > 0 ? -0.75 : 0.75, 0))
      inward.addScaledVector(way, -inward.dot(way)).normalize()
      over.crossVectors(inward, way)
      arm.quaternion.setFromRotationMatrix(basis.makeBasis(over, way, inward.negate()))
      arm.position.copy(at).addScaledVector(way, -palm + side * 0.017 * sin(7.3 * age)).addScaledVector(inward, 0.026 + 0.003 * sin(5.1 * age))
        .addScaledVector(right, side * 0.006 * sin(3.7 * age))
      jacket.color.setHex(jacketColor(slot))
    }
  }
}
