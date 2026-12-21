import * as T from 'three'
import { catLighting, catModel, petModel } from './catModel.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'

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

export function neighbourhoodCats(scene, terrain) {
  const spots = cats.map(c => ({ ...c, y: terrain(c.x, c.z) + c.lift, facing: c.yaw }))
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
    if (d > 2 || Math.abs(floor(s.x, s.z) - c.y) > 0.55 || inShop(s.x, s.z, true) || inSunShop(s.x, s.z)) return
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
    if (!stroke) return false
    stroke.t += dt
    if (stroke.t >= duration || s.mode !== 'walk' || s.jump || s.target ||
        distance(s, stroke) > 0.22 || Math.abs(wrap(s.yaw - stroke.yaw)) > 0.22 ||
        Math.abs(s.pitch - stroke.pitch) > 0.2) stroke = null
    return true
  }
  function status(s, floor) {
    const c = nearby(s)
    return c ? { name: c.name, coat: c.coat, x: c.x, z: c.z, distance: distance(s, c),
      canPet: !!action(s, floor), petting: stroke?.cat === c } : null
  }
  function place(c) {
    c.root = new T.Group()
    c.root.position.set(c.x, c.y, c.z)
    // Follow the local slope under the paws, including the church bank.
    const h = terrain(c.x, c.z)
    const up = new T.Vector3(h - terrain(c.x + 0.28, c.z), 0.28, h - terrain(c.x, c.z + 0.28))
    c.root.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up.normalize())
    c.body = new T.Group()
    c.root.add(c.body)
    c.animate = catModel(c.body, c.coat, lighting.material)
    scene.add(c.root)
  }
  function draw(s, time, camera, view, fov, reduced, aspect) {
    const c = nearby(s)
    for (const other of spots) if (other.root) other.root.visible = other === c
    if (hand) hand.visible = false
    if (!c) return fov
    if (!c.root) place(c)
    lighting.update(c, s)
    c.root.visible = true
    const d = distance(s, c)
    const facing = d < 0.33 ? s.yaw : Math.atan2(s.x - c.x, s.z - c.z)
    const t = stroke?.cat === c ? stroke.t : 0
    const focus = t ? (reduced ? 1 : smooth(t, 0, 0.64) * (1 - smooth(t, 2.42, duration))) : 0
    const rub = t ? smooth(t, 0.48, 0.81) * (1 - smooth(t, 2.14, 2.48)) : 0
    const phase = (t - 0.78) * 8
    const attention = 1 - smooth(d, 3, 7)
    const delta = wrap(facing - c.yaw)
    const turn = T.MathUtils.clamp(delta, -0.62, 0.62) * attention * (1 - focus)
    c.body.rotation.y = c.yaw + delta * attention - turn
    const tilt = Math.min(0.53, Math.atan2(camera.y - c.y - 0.39, d))
    c.animate(time + c.z, turn, tilt * attention * (1 - focus) + 0.19 * focus, rub, phase)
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
