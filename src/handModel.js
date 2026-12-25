import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { digits, makeReady, palm, posedJoints, thumb } from './handShape.js'
import { grips } from './handGrip.js'

// A knitted glove of simple round shapes, bent at the joints of a pose and laid
// on the thing it holds. `wrist` is where the forearm joins it and `elbow` the
// way the forearm goes from there.
const up = new T.Vector3(0, 1, 0)
export function glove(way, touch, ...sizes) {
  const { pose, place: { x, y, z, move }, arm } = grips[way](touch, ...sizes), ready = makeReady(pose), parts = [], fingers = []
  const wrist = new T.Vector3(...move), hand = new T.Matrix4().makeBasis(...[x, y, z].map(v => new T.Vector3(...v))).setPosition(wrist)
  const oval = ([a, b, c], w, h = w, d = w) => parts.push(new T.SphereGeometry(1, 16, 10).scale(w, h, d).translate(a, b, c))
  const slab = new RoundedBoxGeometry(...palm.size, 3, palm.round).translate(...palm.middle)
  // It comes without an index, which the other shapes have.
  parts.push(slab.setIndex([...slab.attributes.position.array.keys()].slice(0, slab.attributes.position.count)))
  oval([0, .006, 0], .038, .03, .027)
  digits.forEach((d, i) => {
    const joints = posedJoints(i, ready).map(p => new T.Vector3(...p)), [root, next, , tip] = joints
    // A finger grows out of the palm, and the thumb out of the pad at its root.
    if (d === thumb) {
      const way = next.clone().sub(root)
      parts.push(new T.SphereGeometry(1, 16, 10).scale(.0205, .034, .0205).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, way.clone().normalize())).translate(...root.clone().addScaledVector(way, .3).toArray()))
    }
    const line = d === thumb ? joints : [new T.Vector3(d.at[0], d.at[1] - .02, 0), ...joints]
    parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(line), 18, d.r, 12))
    oval(tip.toArray(), d.r)
    fingers.push({ radius: d.r, curve: new T.CatmullRomCurve3(line.map(p => p.clone().applyMatrix4(hand))) })
  })
  const whole = mergeGeometries(parts).applyMatrix4(hand)
  // The last one is the thumb. `test_hold.mjs` checks that they touch what they hold.
  Object.assign(whole.userData, { fingers, pose, wrist, elbow: new T.Vector3(...arm).normalize() })
  return whole
}
