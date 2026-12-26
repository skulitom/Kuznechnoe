import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { block, gloss, merge, part } from './foodParts.js'
import { cordModel, sledModel } from './sledModel.js'
import { discInHand, discModel } from './discModel.js'
import { ropeCoil, ropeInHand } from './ropeModel.js'
import { ropeId } from './ropePlan.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { isRare, rareNumber } from './rarePlan.js'
import { isTape, tapeNumber } from './tapeList.js'
import { cassetteModel, tapeSize } from './tapeModel.js'
import { mapperId } from './mapperPlan.js'
import { lampGlow, mapperModel } from './mapperModel.js'
import { rocketModel } from './rocketModel.js'
import { cup, thermos } from './flaskModel.js'

const steel = 0xb4babd, shade = 0x7f868a
const made = {}
const mesh = (group, name, make, material) => {
  const m = new T.Mesh(made[name] ??= make(), material)
  group.add(m)
  return m
}
const tube = (points, radius, color) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 6 * points.length, radius, 6), color)

// A referee's whistle with a pea in it, on a red cord.
function whistle() {
  const group = new T.Group()
  mesh(group, 'whistle', () => merge([
    part(new T.CylinderGeometry(.0115, .0115, .018, 22).rotateX(Math.PI / 2), steel), block(.034, .0085, .0165, steel, { soft: .0015, fine: .008 }).translate(-.021, .0068, 0),
    block(.0055, .004, .0125, 0x24282a, { soft: .0008, fine: .008 }).translate(-.0055, .0105, 0), part(new T.TorusGeometry(.0042, .0009, 6, 14).translate(.0148, .002, 0), shade),
    tube([[.0185, .001, 0], [.034, -.02, .006], [.03, -.064, .009], [.008, -.082, .004], [.004, -.05, -.007], [.0185, .001, 0]], .0012, 0x9c3a2e),
  ]), gloss())
  // Held by the ring, so that all of it can be seen.
  for (const m of group.children) m.position.x = -.02
  return { group, hold: ['stem', 'edge'], lips: new T.Vector3(-.057, .0068, 0), show() {} }
}
// The sled as it stands in the snow. The hand has only the end of its rope.
function sled() {
  const group = new T.Group(), body = sledModel()
  body.castShadow = body.receiveShadow = true
  group.add(body)
  return { group, hold: ['cord'], cord: cordModel, lips: new T.Vector3(), show() {} }
}
function disc() {
  const group = new T.Group(), body = discModel()
  body.castShadow = body.receiveShadow = true
  group.add(body)
  return { group, hold: ['handle'], cord: discInHand, lips: new T.Vector3(), show() {} }
}
function rope() {
  const group = new T.Group(), body = ropeCoil()
  body.castShadow = body.receiveShadow = true
  group.add(body)
  return { group, hold: ['coil'], cord: ropeInHand, lips: new T.Vector3(), show() {} }
}
export const lostModels = { thermos, whistle, 'flask-tea': cup, [sledId]: sled, [discId]: disc, [ropeId]: rope }

// The canvas day pack, on somebody's back.
export function wearPack(back, box) {
  const wool = 0x344a50, navy = 0x233442, cream = 0xfce3b5
  box(back, 0x425e5f, 0, .35, .199, .361, .485, .205, .069)
  box(back, wool, 0, .488, .254, .354, .161, .136, .047)
  box(back, navy, 0, .202, .29, .274, .138, .088, .036)
  box(back, cream, 0, .49, .327, .075, .065, .012).rotation.z = Math.PI / 4
  box(back, 0xc87642, 0, .49, .336, .04, .04, .009).rotation.z = Math.PI / 4
  for (const side of [-1, 1]) box(back, 0x18242e, side * .098, .155, .311, .022, .059, .035)
}

// All of them where they were left, for as long as this player has none.
export function lostView(scene) {
  const shown = new Map(), colors = new Map()
  const paint = c => colors.get(c) ?? colors.set(c, new T.MeshLambertMaterial({ color: c })).get(c)
  function model({ id, flat }) {
    const group = new T.Group(), inner = new T.Group()
    group.add(inner)
    if (id === 'backpack') {
      const box = (parent, c, x, y, z, w, h, d, r = .018) => {
        const m = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), paint(c))
        m.position.set(x, y - .1, z - .2)
        m.castShadow = m.receiveShadow = true
        parent.add(m)
        return m
      }
      wearPack(inner, box)
      for (const side of [-1, 1]) box(inner, 0x344a50, side * .1, .37, .088, .05, .37, .03, .012)
      inner.rotation.set(-.2, 0, 0)
    } else if (isRare(id)) {
      const rocket = rocketModel(rareNumber(id))
      rocket.castShadow = true
      rocket.position.y = .21
      inner.add(rocket)
    } else if (isTape(id)) {
      const tape = cassetteModel(tapeNumber(id))
      tape.castShadow = tape.receiveShadow = true
      if (flat) tape.rotation.x = -Math.PI / 2
      tape.position.y = tapeSize[flat ? 2 : 1] / 2
      inner.add(tape)
    } else if (id === mapperId) {
      inner.add(mapperModel({ asleep: true }), group.userData.glow = lampGlow())
    } else {
      const { group: thing, show } = lostModels[id]()
      show(1)
      inner.add(thing)
      if (isSled(id)) inner.position.y = 0
      else if (id === 'whistle') inner.position.y = .0125, inner.rotation.x = -Math.PI / 2 + .06
      else inner.position.y = .11
    }
    return group
  }
  return (spots, eye, gone, time) => {
    for (const spot of spots) {
      const { id, x, y, z, a, tip = 0, bank = 0 } = spot, near = !gone(id, spot) && !!eye && Math.hypot(x - eye.x, z - eye.z) < 60
      let it = shown.get(spot)
      if (near && !it) {
        shown.set(spot, it = model(spot))
        it.position.set(x, y, z)
        it.rotation.set(tip, a, bank, 'YXZ')
        scene.add(it)
      }
      if (it) it.visible = near
      if (near) it.userData.glow?.userData.shine(time, Math.hypot(x - eye.x, z - eye.z))
    }
  }
}
