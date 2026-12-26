import * as T from 'three'
import { leftPinch } from './carryHand.js'
import { english } from './language.js'
import { jacketColor } from './partyPlayers.js'
import { posterOf, sheetHalf, spotOn, stripAt, stripSize } from './posterPlan.js'
import { tearing } from './posterPlay.js'
import { paintStrip } from './posterView.js'
import { sleeveView } from './wave.js'

const ease = T.MathUtils.smoothstep, mix = T.MathUtils.lerp
// How much of a strip is between the finger and thumb, at first and once it is read, and how much more
// paper there is below the name.
const sharp = 4, held = .1, clear = -.34, spare = .5

// Your own left hand goes to the poster, tears a strip off, holds it up to be read, with the name
// level, and puts it away.
export function stripHand(camera) {
  const arm = new T.Group(), hand = leftPinch(), { sleeve, jacket } = sleeveView(arm, new T.Group(), 1.5), { joint } = hand.userData
  const [wide, high] = stripSize, long = high * 2 * sheetHalf[1], across = wide * 2 * sheetHalf[0]
  const canvas = Object.assign(document.createElement('canvas'), { width: 49 * sharp, height: 76 * (1 + spare) * sharp }), g = canvas.getContext('2d')
  const map = Object.assign(new T.CanvasTexture(canvas), { colorSpace: T.SRGBColorSpace, anisotropy: 8 })
  // It is held by its lower end, and curls a little once it is free. The thumb would hide half the
  // name, so the paper slips on through the fingers while it comes up.
  const paper = new T.Mesh(new T.PlaneGeometry(across, long * (1 + spare), 1, 12).translate(0, long * (.5 - spare / 2), 0), new T.MeshLambertMaterial({ userData: { held: true }, map, side: T.DoubleSide }))
  const flat = paper.geometry.attributes.position.array.slice()
  arm.add(hand, paper)
  arm.visible = false
  camera.add(arm)
  const at = new T.Vector3(), up = new T.Vector3(), from = new T.Vector3(), shoulder = new T.Vector3(), down = new T.Vector3(0, -1, 0), way = new T.Vector3()
  const turn = new T.Quaternion(), level = new T.Quaternion(), euler = new T.Euler()
  let shown, curl = -1
  function bend(by) {
    if (by === curl) return
    curl = by
    const { position } = paper.geometry.attributes
    for (let i = 0; i < position.count; i++) position.setZ(i, -by * Math.max(0, flat[i * 3 + 1]) ** 2)
    position.needsUpdate = true
    paper.geometry.computeVertexNormals()
  }
  return (tear, slot, reduced) => {
    arm.visible = !!tear
    if (!tear) return
    const { name, strip, age } = tear, poster = posterOf(name), look = `${english} ${name}`
    if (look !== shown) {
      shown = look
      g.setTransform(sharp, 0, 0, sharp, 0, 0)
      paintStrip(g, poster, -76 * spare - 2)
      map.needsUpdate = true
    }
    const h = .5 / camera.projectionMatrix.elements[5], narrow = 1 - ease(camera.aspect, .52, .94), half = h * Math.min(1, camera.aspect)
    const { there, off, up: raised, read, gone } = tearing
    const comes = reduced ? 1 : ease(age, 0, there), lifts = reduced ? 1 : ease(age, off + .04, raised), leaves = reduced ? 0 : ease(age, read, gone)
    // It gives after a short tug.
    const tug = reduced ? 0 : ease(age, there, off) - ease(age, off, off + .12)
    paper.visible = age >= off
    const [x, y, z] = spotOn(poster, stripAt(strip), 2 * high * held - 1, .012)
    up.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
    from.set(-half * .9, -h * 1.9, -.5)
    at.copy(from).lerp(up, comes)
    at.y -= .012 * tug
    at.z += .02 * tug
    at.lerp(up.set(-half * (.46 - .02 * narrow), -h * .36, -.42), lifts)
    at.lerp(from.set(-half * 1.1, -h * 2.1, -.36), leaves)
    const size = mix(1, Math.min(1.05, h * 2.6), lifts)
    arm.position.copy(at)
    arm.scale.setScalar(size)
    hand.quaternion.setFromEuler(euler.set(-.25, .3, mix(-.62, -.95, lifts)))
    // From the way it hung, about the finger and thumb, until the name is level.
    paper.quaternion.copy(camera.quaternion).invert().multiply(turn.setFromEuler(euler.set(0, poster.face, poster.tilt, 'YXZ')))
    paper.quaternion.slerp(level.setFromEuler(euler.set(-.12, .1, -Math.PI / 2 + .1, 'YXZ')), lifts)
    paper.scale.setScalar(mix(1, 1.45, lifts))
    paper.position.set(0, -long * mix(held, clear, lifts), 0).multiply(paper.scale).applyQuaternion(paper.quaternion)
    bend(reduced ? 0 : 1.6 * lifts)
    // The arm goes back to a shoulder that is out of sight.
    sleeve.position.copy(joint).applyQuaternion(hand.quaternion)
    way.copy(shoulder.set(-half * .5 - .2, -.5, .02)).sub(at).divideScalar(size).sub(sleeve.position).normalize()
    sleeve.quaternion.setFromUnitVectors(down, way)
    jacket.color.setHex(jacketColor(slot))
  }
}
