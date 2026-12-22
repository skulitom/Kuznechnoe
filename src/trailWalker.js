import * as T from 'three'
import { openHand } from './wave.js'
import { binocularHand, carryHand, crackerHand, findsHand, sprayHand } from './carryHand.js'
import { burModel, seedModel } from './forageModel.js'
import { fluffLeft } from './dandelion.js'
import { crackerKinds } from './crackerPlan.js'
import { sparklerModel } from './sparklerView.js'
import { jacketColor } from './partyPlayers.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// The origin is the soles when standing, the plank when seated and the
// mattress below the eyes when lying down.
// Local -Z is forward, as it is for the first-person camera.
export function trailWalker(reduced = false) {
  const group = (parent) => {
    const node = new T.Group()
    parent?.add(node)
    return node
  }
  const root = group(),
    hips = group(root),
    chest = group(hips),
    head = group(chest)
  root.name = 'Walking companion'
  root.visible = false
  // Small contact shadow at the boot soles, also visible when the
  // renderer disables the directional shadow map on mobile.
  const pad = document.createElement('canvas')
  pad.width = pad.height = 64
  const ctx = pad.getContext('2d'),
    fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, 'rgba(15,17,19,.59)')
  fade.addColorStop(0.48, 'rgba(15,17,19,.33)')
  fade.addColorStop(1, 'rgba(15,17,19,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.05, 0.74),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(pad),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.044, -0.03)
  root.add(shadow)
  const colors = new Map()
  const material = (color) => {
    if (!colors.has(color)) colors.set(color, new T.MeshLambertMaterial({ color }))
    return colors.get(color)
  }
  const shell = new T.MeshLambertMaterial()
  function part(parent, geo, color, x, y, z) {
    const mesh = new T.Mesh(geo, color === null ? shell : material(color))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const ballGeo = new T.SphereGeometry(1, 16, 12)
  const ball = (parent, c, x, y, z, w, h, d) => {
    const mesh = part(parent, ballGeo, c, x, y, z)
    mesh.scale.set(w, h, d)
    return mesh
  }
  const box = (parent, c, x, y, z, w, h, d, r = 0.018) =>
    part(parent, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z)
  const limb = (parent, c, y, len, r) =>
    part(parent, new T.CapsuleGeometry(r, len - 2 * r, 5, 10), c, 0, y, 0)
  const navy = 0x233442,
    seam = 0x18242e,
    wool = 0x344a50,
    boot = 0x523e32,
    skin = 0xc88a67,
    hair = 0x452f29,
    cream = 0xfce3b5,
    pack = 0x425e5f
  ball(hips, navy, 0, 0.015, 0, 0.196, 0.145, 0.15)
  box(chest, null, 0, 0.32, 0, 0.404, 0.603, 0.302, 0.102)
  box(chest, navy, 0, 0.09, 0, 0.406, 0.071, 0.311, 0.029)
  box(chest, seam, 0, 0.33, -0.153, 0.012, 0.453, 0.014)
  box(chest, cream, 0.015, 0.49, -0.161, 0.017, 0.044, 0.01)
  // Quilted day pack, canvas straps, top flap and small trail patch.
  box(chest, pack, 0, 0.35, 0.199, 0.361, 0.485, 0.205, 0.069)
  box(chest, wool, 0, 0.488, 0.254, 0.354, 0.161, 0.136, 0.047)
  box(chest, navy, 0, 0.202, 0.29, 0.274, 0.138, 0.088, 0.036)
  box(chest, cream, 0, 0.49, 0.327, 0.075, 0.065, 0.012).rotation.z = Math.PI / 4
  box(chest, 0xc87642, 0, 0.49, 0.336, 0.04, 0.04, 0.009).rotation.z = Math.PI / 4
  ball(chest, wool, 0, 0.556, 0.065, 0.252, 0.14, 0.195)
  ball(chest, navy, 0, 0.595, -0.024, 0.204, 0.087, 0.179)
  head.position.y = 0.64
  box(head, skin, 0, 0.11, -0.032, 0.227, 0.262, 0.222, 0.075)
  ball(head, hair, 0, 0.14, 0.008, 0.126, 0.142, 0.123)
  ball(head, skin, 0, 0.097, -0.145, 0.021, 0.031, 0.022)
  for (const side of [-1, 1])
    box(head, 0x633830, side * 0.013, 0.052, -0.142, 0.028, 0.005, 0.004).rotation.z = side * 0.15
  ball(head, null, 0, 0.232, -0.017, 0.145, 0.128, 0.151)
  part(head, new T.CylinderGeometry(0.15, 0.15, 0.068, 24), navy, 0, 0.201, -0.019)
  box(head, cream, 0, 0.203, -0.17, 0.046, 0.036, 0.009)
  const limbs = []
  const hand = openHand()
  hand.position.y = -0.273
  hand.visible = false
  let snowball, rocket, wand, spark, binoculars, burnt = 0
  const bangers = {}, gathered = {}
  const tins = new Map()
  for (const side of [-1, 1]) {
    ball(head, skin, side * 0.118, 0.094, -0.011, 0.023, 0.037, 0.025)
    ball(head, 0x312423, side * 0.047, 0.122, -0.143, 0.009, 0.012, 0.006)
    box(head, hair, side * 0.05, 0.146, -0.143, 0.043, 0.008, 0.006).rotation.z = side * 0.06
    box(chest, wool, side * 0.147, 0.425, -0.131, 0.051, 0.364, 0.049).rotation.z = side * 0.088
    box(chest, cream, side * 0.147, 0.4, -0.16, 0.052, 0.027, 0.01)
    box(chest, navy, side * 0.115, 0.234, -0.144, 0.086, 0.019, 0.021).rotation.z = side * 0.65
    box(chest, 0x778785, side * 0.155, 0.28, -0.147, 0.021, 0.027, 0.018)
    box(chest, seam, side * 0.098, 0.155, 0.311, 0.022, 0.059, 0.035)
    const arm = group(chest),
      fore = group(arm),
      leg = group(hips),
      shin = group(leg),
      foot = group(shin)
    arm.position.set(side * 0.235, 0.499, 0)
    arm.rotation.z = side * 0.093
    fore.position.y = -0.299
    limb(arm, null, -0.128, 0.419, 0.09)
    limb(fore, null, -0.117, 0.357, 0.076)
    limb(fore, navy, -0.249, 0.113, 0.056)
    const fist = ball(fore, skin, 0, -0.321, -0.01, 0.053, 0.076, 0.057)
    if (side === 1) fore.add(hand)
    leg.position.x = side * 0.105
    shin.position.y = -0.425
    foot.position.y = -0.395
    limb(leg, navy, -0.21, 0.599, 0.102)
    limb(shin, navy, -0.18, 0.504, 0.086)
    box(foot, boot, 0, -0.017, -0.044, 0.164, 0.166, 0.277, 0.048)
    box(foot, seam, 0, -0.081, -0.044, 0.166, 0.056, 0.282, 0.021)
    for (let i = 0; i < 3; i++) box(foot, 0xb79c79, 0, 0.028, -0.096 - i * 0.026, 0.096, 0.012, 0.013)
    limbs.push({ side, arm, fore, fist, leg, shin, foot })
  }
  // Clothes that burs cling to, in the order they are named to friends. Each
  // is an upright rounded post in the frame of the joint that moves it.
  const [left, right] = limbs
  const cloth = [
    { node: chest, box: [.202, .02, .62, -.156, .3] }, { node: hips, low: -.06, high: .08, r: .19 },
    { node: head, low: .1, high: .22, r: .142 },
    ...[left, right].flatMap(l => [{ node: l.arm, low: -.27, high: .02, r: .09 }, { node: l.fore, low: -.25, high: -.02, r: .078 }]),
    ...[left, right].flatMap(l => [{ node: l.leg, low: -.4, high: -.02, r: .102 }, { node: l.shin, low: -.34, high: -.04, r: .088 }]),
  ]
  const at = new T.Vector3(), out = new T.Vector3(), upward = new T.Vector3(0, 1, 0), clinging = []
  // The nearest point of the clothes, if a bur has reached them.
  function touch(p, margin = .035) {
    if (!root.visible) return
    root.updateWorldMatrix(true, true)
    let best, least = margin
    cloth.forEach(({ node, box, low, high, r }, part) => {
      node.worldToLocal(at.set(p.x, p.y, p.z))
      let gap
      if (box) {
        const [w, bottom, top, front, back] = box, { x, y, z } = at
        at.set(T.MathUtils.clamp(x, -w, w), T.MathUtils.clamp(y, bottom, top), T.MathUtils.clamp(z, front, back))
        gap = Math.hypot(x - at.x, y - at.y, z - at.z)
        if (!gap) {
          // Already inside: come out through the closest side.
          const sides = [w - Math.abs(x), z - front, back - z], i = sides.indexOf(Math.min(...sides))
          gap = -sides[i]
          if (i) at.z = i === 1 ? front : back
          else at.x = Math.sign(x) * w
        }
      } else {
        const y = T.MathUtils.clamp(at.y, low, high), d = Math.hypot(at.x, at.y - y, at.z)
        gap = d - r
        at.set(at.x / d * r, y + (at.y - y) / d * r, at.z / d * r)
      }
      if (gap >= least) return
      least = gap
      best = { part, x: at.x, y: at.y, z: at.z }
    })
    return best
  }
  function wear(burs = []) {
    for (const model of clinging.splice(0)) model.removeFromParent()
    for (const { part, x, y, z, dry } of burs) {
      const model = burModel(dry)
      model.position.set(x, y, z)
      // They hang on by their side, with the purple tuft outward and up. A
      // little larger than life, so that a friend can spot them.
      out.set(x, 0, part ? z : Math.abs(x) > .19 ? 0 : z)
      if (out.lengthSq()) out.normalize()
      out.y = .75 + .35 * Math.sin(97 * x + 61 * y)
      out.x += .3 * Math.sin(83 * y + 47 * z)
      model.quaternion.setFromUnitVectors(upward, out.normalize())
      model.scale.multiplyScalar(1.4)
      cloth[part].node.add(model)
      clinging.push(model)
    }
  }
  // Dandelion seeds that floated into them. They blow away again by themselves.
  const downy = []
  function fluff({ part, x, y, z }) {
    if (downy.length >= 18) downy.shift().model.removeFromParent()
    const model = seedModel()
    model.position.set(x, y, z)
    out.set(x * 3, 1, z * 3).normalize()
    model.quaternion.setFromUnitVectors(upward, out)
    cloth[part].node.add(model)
    downy.push({ model, left: 7 + 6 * Math.random() })
  }
  let puffed = 0
  let yaw = 0,
    phase = 0,
    pace = 0,
    duck = 0,
    immersion = 0,
    flip = 0,
    previous = null
  function update(p, dt, slot, camera, instant, wave, pickup = 0) {
    if (!p) {
      root.visible = false
      previous = null
      return
    }
    shell.color.setHex(jacketColor(slot))
    for (let i = downy.length - 1; i >= 0; i--) {
      if ((downy[i].left -= dt) > 0) continue
      downy[i].model.removeFromParent()
      downy.splice(i, 1)
    }
    const seated = p.seatYaw != null
    shadow.visible = !seated && !p.onShoulders && !p.jumping && !p.climbing && p.depth < 0.03
    const pos = root.position
    const snap = !previous || Math.hypot(p.x - pos.x, p.z - pos.z, p.y - pos.y) > 7.5
    const blend = snap || instant ? 1 : 1 - Math.exp(-dt * 16)
    const dx = (p.x - pos.x) * blend,
      dz = (p.z - pos.z) * blend
    pos.x += dx
    pos.z += dz
    pos.y += (p.y - pos.y) * blend
    const facing = p.seatYaw ?? p.yaw
    yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * blend
    // Look around without rotating legs through the backrest.
    const look = seated ? Math.atan2(Math.sin(p.yaw - facing), Math.cos(p.yaw - facing)) : 0
    head.rotation.y += (T.MathUtils.clamp(look, -1.24, 1.24) - head.rotation.y) * blend
    root.rotation.y = yaw
    const distance = snap ? 0 : Math.hypot(dx, dz)
    const speed = distance / Math.max(0.01, dt)
    pace += (Math.min(1, speed / 3.2) - pace) * blend
    phase += distance * (p.swimming ? 1.8 : 3.33) * (dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0 ? -1 : 1)
    immersion += (p.depth - immersion) * blend
    duck += (p.crouch / 0.67 - duck) * blend
    head.rotation.x += (-p.pitch * 0.63 - duck * 0.36 - head.rotation.x) * blend
    // Rotate about the hips in the walker's local frame. Positive X
    // takes the head towards +Z (backwards). Ease through the last packet.
    if (!p.jumping) flip = 0
    else flip += ((p.flip ?? (flip ? 1 : 0)) - flip) * blend
    const tuck = Math.sin(Math.PI * flip) ** 2
    hips.rotation.x = Math.PI * (1 - Math.cos(Math.PI * flip))
    const walk = Math.sin(phase) * pace * (1 - tuck)
    const bend = duck * 1.105
    hips.position.y = 0.929 - 0.46 * duck - 0.945 * immersion + 0.026 * Math.abs(walk)
    chest.position.y = -0.109 * duck
    chest.position.z = seated ? -0.024 : 0
    chest.rotation.x = -0.54 * duck - 0.065 * pace - 0.49 * tuck
    if (seated) {
      hips.position.y = 0.1
      chest.rotation.x = -0.14
    }
    // Face up along the bed with the feet ahead of the pillow.
    hips.position.z = p.lying ? -0.76 : 0
    if (p.lying) {
      hips.position.y = 0.1
      hips.rotation.x = Math.PI / 2
      chest.position.z = 0
      chest.rotation.x = -0.05
      head.rotation.x = -T.MathUtils.clamp(Math.PI / 2 + p.pitch, 0, 0.6)
    }
    if (p.swimming) {
      hips.position.y = 0.115
      chest.rotation.x = -1.18
      head.rotation.x = 1.03 - p.pitch * 0.26
    }
    const carrying = !!(p.lens || p.rocket || p.snowball || p.sparkler || p.can || p.cracker || p.finds) && !wave && !p.climbing && !p.swimming
    for (const { side, arm, fore, fist, leg, shin, foot } of limbs) {
      const swing = side * walk
      leg.rotation.z = p.onShoulders ? side * 0.16 : 0
      leg.rotation.x = bend + swing * 0.62 + (p.jumping ? 0.32 : 0) + 1.62 * tuck
      shin.rotation.x = -bend * 2 - Math.max(0, -swing) * 0.54 - (p.jumping ? 0.65 : 0) - 1.53 * tuck
      foot.rotation.x = -leg.rotation.x - shin.rotation.x
      arm.rotation.x = -swing * 0.57 + duck * 0.98 + 0.81 * tuck
      fore.rotation.x = 0.24 + pace * 0.48 + duck * 0.48 + 0.82 * tuck
      arm.rotation.z = side * 0.093
      if (p.swimming) {
        leg.rotation.x = -1.26 + swing * 0.27
        shin.rotation.x = -0.2
        foot.rotation.x = 0.36
        arm.rotation.x = 2.38 + swing * 0.46
        arm.rotation.z = side * (0.85 + Math.cos(phase) * 0.47)
      }
      if (seated) {
        leg.rotation.x = Math.PI / 2
        shin.rotation.x = -1.45
        foot.rotation.x = -leg.rotation.x - shin.rotation.x
        arm.rotation.x = 0.24
        arm.rotation.z = -side * 0.125
        fore.rotation.x = 0.84
      }
      if (p.lying) {
        leg.rotation.x = shin.rotation.x = 0
        foot.rotation.x = 0.2
        arm.rotation.x = -0.02
        arm.rotation.z = side * 0.12
        fore.rotation.x = 0.06
      }
      if (p.climbing) arm.rotation.x = 2.45
      if (side === -1) fist.material = material(carrying ? navy : skin)
      if (side === 1) {
        if (carrying) {
          if (p.lens && !binoculars) {
            binoculars = binocularHand()
            binoculars.position.set(-.03, -.36, -.081)
            binoculars.rotation.x = -1.64
            fore.add(binoculars)
          }
          if (p.rocket && !rocket) {
            rocket = carryHand(true)
            rocket.position.set(-.035, -.338, -.023)
            rocket.rotation.x = -1.5
            fore.add(rocket)
          }
          if (p.sparkler && !wand) {
            spark = sparklerModel()
            wand = carryHand(true, spark.stick)
            wand.position.set(-.035, -.338, -.023)
            fore.add(wand)
          }
          if (p.can && !tins.has(p.can)) {
            const tin = sprayHand(p.can)
            tin.position.set(-.035, -.338, -.03)
            tins.set(p.can, tin)
            fore.add(tin)
          }
          if (p.cracker && !bangers[p.cracker]) {
            const hand = bangers[p.cracker] = crackerHand(p.cracker)
            hand.position.set(-.035, -.338, -.023)
            fore.add(hand)
          }
          if (p.finds && !gathered[p.finds]) {
            const palm = gathered[p.finds] = findsHand(p.finds)
            if (p.finds === 'clocks') palm.position.set(-.035, -.338, -.023)
            else palm.position.set(-.03, -.337, -.081)
            palm.rotation.x = p.finds === 'clocks' ? -1.5 : -1.64
            fore.add(palm)
          }
          puffed = p.blowing ? puffed + dt : 0
          if (p.finds === 'clocks') gathered.clocks.userData.show(fluffLeft(p.fluff ?? 2, p.blowing ? puffed : undefined))
          else if (p.finds) gathered[p.finds].userData.show(p.finds === 'blueberries' ? 11 : 4, p.dry)
          if (p.snowball && !snowball) {
            const snow = ball(fore, 0xeef6ff, 0, 0, 0, .079, .079, .079)
            snowball = carryHand(false, snow)
            snowball.position.set(-.03, -.337, -.081)
            snowball.rotation.x = -1.64
            fore.add(snowball)
          }
          const reachDown = p.reaching ? 0 : T.MathUtils.smoothstep(pickup, 0, .3)
          arm.rotation.x = p.reaching ? 1.18 - .56 * p.pitch : .34 + .15 * reachDown
          // Reaching brings the burning tip across onto the line of sight.
          arm.rotation.z = p.reaching ? -.2 : .17
          fore.rotation.x = (p.reaching ? .35 : p.rocket ? 1.16 : 1.3) - chest.rotation.x - .98 * reachDown
          if (p.eating || p.blowing) {
            arm.rotation.x += .5
            arm.rotation.z = -.34
            fore.rotation.x += .74
          }
          // Keep the tin upright however the arm is bent.
          if (p.can) tins.get(p.can).rotation.x = -arm.rotation.x - fore.rotation.x - chest.rotation.x
          if (p.cracker) {
            // Held up and away from the coat once it is burning.
            burnt = p.lit ? burnt + dt : 0
            if (p.lit) arm.rotation.x += .5
            bangers[p.cracker].rotation.x = -1.5
            bangers[p.cracker].userData.show(p.lit ? Math.max(.1, crackerKinds[p.cracker].fuse - burnt) : 0, reduced)
          }
          if (p.sparkler) {
            wand.rotation.x = p.reaching ? -2.83 - .32 * p.pitch : -1.68
            spark.update(p.sparkTime, reduced)
          }
        }
        if (binoculars) binoculars.visible = carrying && !!p.lens
        if (rocket) rocket.visible = carrying && !!p.rocket
        if (wand) wand.visible = carrying && !!p.sparkler
        if (snowball) snowball.visible = carrying && !!p.snowball
        for (const [id, tin] of tins) tin.visible = carrying && p.can === id
        for (const id in bangers) bangers[id].visible = carrying && p.cracker === id
        for (const id in gathered) gathered[id].visible = carrying && p.finds === id
        const lift = wave?.lift ?? 0
        const swing = wave?.swing ?? 0
        arm.rotation.y = 0.55 * lift
        arm.rotation.x += (0.32 * duck - arm.rotation.x) * lift
        arm.rotation.z += (1.31 - arm.rotation.z) * lift
        fore.rotation.x *= 1 - lift
        fore.rotation.z = (1.8 + 0.31 * swing) * lift
        hand.rotation.set(0, 0.43, Math.PI + 0.17 * swing)
        hand.visible = lift > 0.16
        fist.visible = !hand.visible && !carrying
      }
    }
    previous = p
    // Don't draw the rider's boots through the supporting player's eyes.
    root.visible = !camera || (p.onShoulders
      ? Math.hypot(camera.x - pos.x, camera.z - pos.z) > 0.75
      : Math.hypot(camera.x - pos.x, camera.z - pos.z, camera.y - pos.y) > 0.55)
  }
  return { root, update, touch, wear, fluff }
}
