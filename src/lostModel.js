import * as T from 'three'
import { packModel } from './packModel.js'
import { whistle } from './whistleModel.js'
import { cordModel, sledModel } from './sledModel.js'
import { discInHand, discModel } from './discModel.js'
import { ropeCoil, ropeInHand } from './ropeModel.js'
import { ropeId } from './ropePlan.js'
import { discId, isSled, sledId } from './sledPlan.js'
import { isRare, rareNumber } from './rarePlan.js'
import { isTape, tapeNumber } from './tapeList.js'
import { cassetteModel, tapeSize } from './tapeModel.js'
import { dialId } from './dialPlan.js'
import { strandKind } from './strandTools.js'
import { story } from './gameMode.js'
import { strandRest } from './strandRest.js'
import { strandModel } from './strandModel.js'
import { mapperId } from './mapperPlan.js'
import { dialGlow, dialModel } from './dialModel.js'
import { mapperCradle } from './mapperCradle.js'
import { rocketModel } from './rocketModel.js'
import { cup, thermos } from './flaskModel.js'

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

// All of them where they were left, for as long as this player has none.
export function lostView(scene, reduced = false) {
  const shown = new Map()
  function model(spot) {
    const { id, flat, up } = spot
    const group = new T.Group(), inner = new T.Group()
    group.add(inner)
    if (id === 'backpack') {
      const pack = packModel(false)
      pack.position.set(0, -.1, -.2)
      inner.add(pack)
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
    } else if (strandKind(id)) {
      const tool = strandModel(strandKind(id))
      group.userData.tick = tool.userData.tick
      group.userData.tool = tool
      inner.add(strandRest(strandKind(id), up), tool)
    } else if (id === dialId) {
      inner.add(dialModel(), group.userData.glow = dialGlow())
    } else if (id === mapperId) {
      group.userData.hinge = mapperCradle(inner, spot, reduced)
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
  function place(spot) {
    if (shown.has(spot)) return shown.get(spot)
    const { x, y, z, a, tip = 0, bank = 0 } = spot
    const it = model(spot)
    it.position.set(x, y, z)
    it.rotation.set(tip, a, bank, 'YXZ')
    it.visible = false
    shown.set(spot, it)
    scene.add(it)
    return it
  }
  // A small find can bring a whole sheet and a new lighting program
  // into the first street view, even through the walls of a building.
  // Prepare the actual models so only visibility changes on approach.
  function* prepare(spots = []) {
    const models = []
    for (const spot of spots) {
      if (spot.story && !story()) continue
      models.push(place(spot))
      yield
    }
    return models
  }
  function update(spots, eye, gone, time) {
    for (const spot of spots) {
      const { id, x, z } = spot
      const nearby = !!eye && Math.hypot(x - eye.x, z - eye.z) < 60
      const available = nearby && !gone(id, spot)
      const near = available || (nearby && story() && (id === mapperId || !!strandKind(id)))
      const it = near ? place(spot) : shown.get(spot)
      if (it) it.visible = near
      if (near && it.userData.hinge) it.userData.hinge(available, time, Math.hypot(x - eye.x, z - eye.z))
      if (near && it.userData.tool) {
        it.userData.tool.visible = available
        if (available) it.userData.tick(time, reduced)
      }
      if (near) it.userData.glow?.userData.shine(time, Math.hypot(x - eye.x, z - eye.z))
    }
  }
  return Object.assign(update, { prepare })
}
