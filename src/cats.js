import * as T from 'three'
import { catLighting, catModel, petModel } from './catModel.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'
import { inStairs } from './stairPlan.js'
import { inTicketOffice } from './ticketPlan.js'

// Local metres, height above terrain, resting yaw and the surface
// that reflects light onto the underside of the coat.
export const cats = [
  ['Ryzhik', 'Рыжика', 'ginger', 1204.108, 84.638, 0.084, 0.67, 'gravel'], // Solnishko
  ['Busya', 'Бусю', 'calico', 800.746, 1082.3, 0.114, -0.6, 'sand'], // station
  ['Dymok', 'Дымка', 'smoke', 1261.729, -165.717, 0.077, -0.7, 'paving'], // fountain
  ['Marusya', 'Марусю', 'tuxedo', 1294.163, -89.887, 0.068, -2.35, 'asphalt'], // market
  ['Barsik', 'Барсика', 'brown', 1318.351, 21.559, 0.076, 2.13, 'asphalt'], // left of Pyaterochka
  ['Persik', 'Персика', 'ginger', 1150.116, -150.636, 0, 2.02, 'grass'], // crossing
  ['Sonya', 'Соню', 'calico', 1201.574, 396.248, 0, 2.9, 'grass'], // church
  ['Sima', 'Симу', 'smoke', 1112.593, -155.017, 0.103, 2.66, 'paving'], // square
].map(([name, ru, coat, x, z, lift, yaw, surface]) => ({ name, ru, coat, x, z, lift, yaw, surface }))

const duration = 3
const smooth = (v, a, b) => T.MathUtils.smoothstep(v, a, b)
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const distance = (s, cat) => Math.hypot(s.x - cat.x, s.z - cat.z)

// Closed walks in metres east and south of each resting spot. Keep to
// one surface per cat, especially on the narrow paths by the square.
const walks = {
  Ryzhik: [[-1.37, 0.57], [-1.95, -0.16], [-1.56, -1.38], [-0.94, -1.57], [-0.55, -0.55]],
  Busya: [[1.6, 0.53], [2.59, -0.5], [1.16, -1.72], [-0.98, -2.2], [-1.83, -1.45]],
  Dymok: [[0.85, -1.55], [2.12, -1.8], [2.29, 0.64], [1.36, 1.96], [0.11, 1.32]],
  Marusya: [[1.63, -0.96], [2.12, 0.02], [0.43, 1.63], [-1.35, 1.72], [-1.82, 0.91]],
  Barsik: [[-0.19, 0.8], [-0.97, 1.18], [-1.65, 0.04], [-1.85, -1.13], [-1.04, -0.97]],
  Persik: [[-1.27, -0.14], [-1.56, -0.94], [-0.44, -1.14], [1.77, -0.32], [2.24, 0.77], [1.23, 0.72]],
  Sonya: [[-1.46, -0.7], [-2.34, 0.65], [-0.82, 1.96], [1.82, 2.18], [2.33, 0.49]],
  Sima: [[0.85, -1.88], [1.56, -1.72], [1.15, -0.13], [0.18, 1.91], [-0.59, 1.89]],
}

function roamingCat(home, index) {
  const path = new T.CatmullRomCurve3([new T.Vector3(),
    ...walks[home.name].map(([x, z]) => new T.Vector3(x, 0, z))], true)
  // Refine the arc length table so even the tight turns have an even pace.
  path.arcLengthDivisions = 600
  const length = path.getLength()
  const offset = new T.Vector3()
  const pace = 0.55 + (index * 0.09) % 0.21
  let along = 0, direction = 1, remaining = length / 2, stops = 0
  let rest = 1.8 + (index % 4) * 0.35, close = false
  const c = { ...home, heading: home.yaw, rise: 0, stride: 0, cycle: 0, move }

  function move(s, dt, petting) {
    const d = distance(s, c)
    const facing = d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    // Give a new visitor time to pet the cat, then carry on even if
    // they stand still watching. Don't walk through their feet.
    if (d < 1.94 && !close) {
      close = true
      rest = Math.max(rest, 2.4)
    } else if (d > 2.6) close = false
    path.getTangentAt(along / length, offset).multiplyScalar(direction)
    const towards = (s.x - c.x) * offset.x + (s.z - c.z) * offset.z
    if (d < 0.68 && towards > 0.02) {
      direction *= -1
      offset.negate()
      remaining = T.MathUtils.euclideanModulo(-remaining, length / 2)
      if (remaining < 0.2) remaining += length / 2
      rest = 2.4
    }
    rest = petting ? 3.5 : Math.max(0, rest - dt)
    const tangent = Math.atan2(offset.x, offset.z)
    // A seated cat can follow a passer-by with just its head. Turn
    // the shoulders as well when they come around behind the cat.
    const look = wrap(facing - c.heading)
    const swivel = look - T.MathUtils.clamp(look, -0.55, 0.55)
    const turn = rest ? (petting ? look : d < 4 ? swivel : 0) : wrap(tangent - c.heading)
    const limit = (petting ? 8 : 3.8) * dt
    const pivot = T.MathUtils.clamp(turn, -limit, limit)
    c.heading += pivot
    const wasUp = c.rise > 0
    c.rise = T.MathUtils.clamp(c.rise + dt * (rest ? -2.8 : 1.8), 0, 1)
    const speed = pace * smooth(c.rise, 0.55, 1) * (1 - smooth(Math.abs(turn), 0.18, 0.9))
    const step = rest ? 0 : Math.min(remaining, speed * dt * Math.min(1, Math.sqrt(remaining / 0.14)))
    const turning = !rest && Math.abs(turn) > 0.25
    const travel = turning ? Math.max(step, Math.abs(pivot) * 0.14) : step
    c.cycle = (c.cycle + travel / 0.36) % 1
    c.stride = T.MathUtils.damp(c.stride, step > 0 ? 1 : turning ? 0.36 : 0, 15, dt)
    if (step > 0) {
      along = T.MathUtils.euclideanModulo(along + direction * step, length)
      path.getPointAt(along / length, offset)
      c.x = home.x + offset.x
      c.z = home.z + offset.z
      remaining -= step
      if (remaining < 0.001) {
        remaining = length / 2
        rest = 3.2 + ((++stops * 3 + index) % 5) * 0.77
        if (stops % 4 === 0) direction *= -1
      }
    }
    return wasUp || c.rise > 0 || Math.abs(pivot) > 0.001
  }
  return c
}

export function neighbourhoodCats(scene, terrain) {
  const spots = cats.map((home, i) => {
    const c = roamingCat(home, i)
    c.y = terrain(c.x, c.z) + c.lift
    return c
  })
  const lighting = catLighting()
  const point = new T.Vector3()
  let stroke, hand
  function nearby(s) {
    if (s.mode !== 'walk' || s.target) return
    let closest, range = 24
    for (const c of spots) {
      const d = distance(s, c)
      if (d < range) {
        closest = c
        range = d
      }
    }
    return closest
  }
  function action(s, floor) {
    const c = nearby(s)
    if (!c || stroke || s.seat || s.jump || s.swimming || s.wading || s.onIce) return
    const d = distance(s, c)
    if (d > 2 || Math.abs(floor(s.x, s.z) - c.y) > 0.55 || inShop(s.x, s.z, true) || inSunShop(s.x, s.z) || inTicketOffice(s.x, s.z) || inStairs(s.x, s.z)) return
    const forward = (s.x - c.x) * Math.sin(s.yaw) + (s.z - c.z) * Math.cos(s.yaw)
    if (d < 0.33 || (forward > d * 0.45 && s.pitch > -0.29)) return c
  }
  function pet(s, floor) {
    const cat = action(s, floor)
    if (!cat) return false
    stroke = { cat, t: 0, x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
    return true
  }
  function step(s, dt) {
    const active = !!stroke
    if (stroke) {
      stroke.t += dt
      if (stroke.t >= duration || s.mode !== 'walk' || s.jump || s.target ||
          distance(s, stroke) > 0.22 || Math.abs(wrap(s.yaw - stroke.yaw)) > 0.22 ||
          Math.abs(s.pitch - stroke.pitch) > 0.2) stroke = null
    }
    const c = nearby(s)
    if (!c) return active
    const moving = c.move(s, dt, stroke?.cat === c)
    c.y = terrain(c.x, c.z) + c.lift
    return active || moving
  }
  function status(s, floor) {
    const c = nearby(s)
    return c ? { name: c.name, coat: c.coat, x: c.x, z: c.z, distance: distance(s, c),
      y: c.y, walking: c.stride > 0.1 && !stroke, canPet: !!action(s, floor), petting: stroke?.cat === c } : null
  }
  function place(c) {
    c.root = new T.Group()
    c.body = new T.Group()
    c.root.add(c.body)
    c.animate = catModel(c.body, c.coat, lighting.material)
    scene.add(c.root)
  }
  const vertical = new T.Vector3(0, 1, 0), up = new T.Vector3()
  function draw(s, time, camera, view, fov, reduced, aspect) {
    const c = nearby(s)
    for (const other of spots) if (other.root) other.root.visible = other === c
    if (hand) hand.visible = false
    if (!c) return fov
    if (!c.root) place(c)
    c.root.position.set(c.x, c.y, c.z)
    // Sample across the paws so even the church bank changes slope smoothly.
    const { x, z } = c
    up.set(terrain(x - 0.16, z) - terrain(x + 0.16, z), 0.32, terrain(x, z - 0.16) - terrain(x, z + 0.16))
    c.root.quaternion.setFromUnitVectors(vertical, up.normalize())
    lighting.update(c, s)
    c.root.visible = true
    const d = distance(s, c)
    const facing = d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    const t = stroke?.cat === c ? stroke.t : 0
    const focus = t ? (reduced ? 1 : smooth(t, 0, 0.64) * (1 - smooth(t, 2.42, duration))) : 0
    const rub = t ? smooth(t, 0.48, 0.81) * (1 - smooth(t, 2.14, 2.48)) : 0
    const phase = (t - 0.78) * 8
    const rise = smooth(c.rise, 0, 1)
    const attention = (1 - smooth(d, 3, 7)) * (1 - focus) * (1 - 0.85 * rise)
    const turn = T.MathUtils.clamp(wrap(facing - c.heading), -0.62, 0.62) * attention
    c.body.rotation.y = c.heading + wrap(facing - c.heading) * focus
    const tilt = Math.min(0.53, Math.atan2(camera.y - c.y - 0.39, d))
    c.animate(time, turn, tilt * attention + 0.19 * focus - 0.11 * rise, rub, phase,
      rise, c.stride * rise, c.cycle)
    if (!t) return fov

    // Move only the rendered camera. Walking, jumping or looking away
    // immediately releases the view without changing position or heading.
    if (!hand) {
      hand = new T.Group()
      hand.animate = petModel(hand, lighting.material, lighting.heart)
    }
    if (hand.parent !== c.body) c.body.add(hand)
    hand.visible = true
    hand.animate(rub, phase, t / duration)
    point.set(c.x + Math.sin(facing) * 0.8, c.y + 0.695, c.z + Math.cos(facing) * 0.8)
    camera.lerp(point, focus)
    view.lerp(point.set(c.x, c.y + 0.303, c.z), focus)
    // Keep the ears, whiskers and heart in frame on portrait phones.
    const portrait = 2 * T.MathUtils.radToDeg(Math.atan(0.324 / aspect))
    return T.MathUtils.lerp(fov, Math.max(56, portrait), focus)
  }
  return {
    materials: [lighting.material, lighting.heart],
    action, step, pet, status, draw,
    get petting() { return !!stroke },
  }
}
