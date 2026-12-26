import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { digits, makeReady, palm, posedJoints, thumb } from './handShape.js'
import { grips } from './handGrip.js'

// A knitted glove of simple round shapes, bent at the joints of a pose and laid
// on the thing it holds. `wrist` is where the forearm joins it and `elbow` the
// way the forearm goes from there.
const up = new T.Vector3(0, 1, 0)
export const glove = (way, touch, ...sizes) => shape(grips[way](touch, ...sizes))
// Empty hands use the very same glove, posed in the wrist's own frame.
const flat = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], move: [0, 0, 0] }
export const gestureGlove = pose => shape({ pose, place: flat, arm: [0, -1, 0] })

function shape({ pose, place, arm }) {
  const { x, y, z, move } = place, ready = makeReady(pose), parts = [], fingers = []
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
  Object.assign(whole.userData, { fingers, pose, place, arm, wrist, frame: new T.Quaternion().setFromRotationMatrix(hand), elbow: new T.Vector3(...arm).normalize() })
  return whole
}

// The fingers of a glove move through some more poses, given what they are now.
// Each of those is shaped once, and in between the wool is drawn from one to the
// next. `f` counts them, and 0 is the glove as it was. `name` keeps them apart.
const same = (a, b, f) => a.map((v, i) => Array.isArray(v) ? same(v, b[i], f) : v + (b[i] - v) * f)
export const between = (a, b, f) => ({ fingers: same(a.fingers, b.fingers, f), thumb: same(a.thumb, b.thumb, f) })
export function flex(mitten, name, poses, f) {
  const { userData } = mitten, base = mitten.geometry === userData.moving ? userData.base : mitten.geometry, { pose, place, arm, kept = {} } = base.userData
  base.userData.kept = kept
  const keys = kept[name] ??= [base, ...poses(pose)], at = Math.min(keys.length - 1, Math.max(0, f)), i = Math.min(keys.length - 2, at | 0), t = at - i
  // One of them at a time, unless it is wanted now.
  const make = k => keys[k].attributes ? keys[k] : keys[k] = shape({ pose: keys[k], place, arm })
  if (!at) {
    const next = keys.findIndex(k => !k.attributes)
    if (next > 0) make(next)
    mitten.geometry = base
    return next < 0
  }
  const a = make(i), b = make(i + 1)
  userData.base = base
  userData.moving ??= base.clone()
  for (const kind of ['position', 'normal']) {
    const to = userData.moving.attributes[kind], [p, q] = [a, b].map(g => g.attributes[kind].array)
    for (let k = 0; k < p.length; k++) to.array[k] = p[k] + (q[k] - p[k]) * t
    to.needsUpdate = true
  }
  mitten.geometry = userData.moving
  return true
}
