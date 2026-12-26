import * as T from 'three'
import { creature } from './animalView.js'
import { roundLength } from './animalPose.js'
import { inRange } from './disturbance.js'
import { raining } from './conditions.js'
import { animalFloor } from './snowDepth.js'

// Woodland on both sides of the road, with a clear line between trunks.
// Each row is the centre of the road, travel direction, and paved width.
export const crossings = [
  [516.45, 107.1, .8192, -.5735, 4],
  [-599.65, -1313.4, -.9756, .2195, 6.05],
  [227.55, 1011.55, -.9797, .2004, 5.2],
]
const { abs, atan2, hypot, min, sin } = Math
const { damp, smoothstep } = T.MathUtils
const size = new T.Vector3(.58, .655, .69)

export function morningFox(ground, reduced, snowDepth) {
  let active, time = 0, again = 0
  function step(s, dt, others = []) {
    const last = active
    if (s.mode !== 'walk' || s.target || reduced) return false
    time += dt
    if (active && hypot(s.x - active.x, s.z - active.z) > 65) active = null
    if (!active && time >= again && s.timeOfDay === 'morning' && !raining(s.weather)) {
      const site = crossings.find(([x, z]) => hypot(s.x - x, s.z - z) < 26)
      if (site) {
        const [x, z, dx, dz] = site
        active = { site, x: x - dx * 11, z: z - dz * 11, yaw: atan2(dx, dz), along: -11,
          speed: 0, age: 0, phase: 0, pause: 0, look: 0, alarm: false }
        again = time + 420
      }
    }
    if (!active) return !!last
    const c = active, [x, z, dx, dz, width] = c.site
    c.age += dt
    const near = p => hypot(c.x - p.x, c.z - p.z) < 6
    if (near(s) || others.some(near) || s.weather === 'thunderstorm' || s.timeOfDay !== 'morning') c.alarm = true
    // Check the road at the verge, then trot across. A close approach or
    // the crack of a firework sends it straight into the opposite wood.
    const checking = c.along > -width / 2 - 1.8 && c.pause < 2.2 && !c.alarm
    if (checking) c.pause += dt
    const speed = c.alarm ? 4.3 : checking || c.age < 1.4 ? 0 : c.pause ? 2.25 : 1.35
    c.speed = damp(c.speed, speed, 5, dt)
    c.along += c.speed * dt
    if (c.along >= 11) {
      active = null
      return true
    }
    c.x = x + dx * c.along
    c.z = z + dz * c.along
    const height = d => {
      const a = x + dx * d, b = z + dz * d
      const y = ground(a, b) + .081 * (1 - smoothstep(abs(d), width / 2 - .18, width / 2 + .22))
      return animalFloor(snowDepth, s, a, b, y, 'fox')
    }
    c.y = height(c.along)
    c.floor = animalFloor(snowDepth, s, c.x, c.z, c.y)
    c.pitch = atan2(height(c.along + .23) - height(c.along - .23), .46)
    c.look = damp(c.look, checking ? (c.pause < 1.05 ? .86 : -.79) : 0, 6, dt)
    const gait = c.alarm ? 'bound' : 'trot'
    c.phase = (c.phase + c.speed * dt / (size.z * roundLength('dog', gait))) % 1
    c.pose = { go: min(1, c.speed * 2), gait, look: c.look, phase: c.phase, time, seed: 1,
      tip: .05 * sin(time * 4.4), low: .11, alert: checking ? 1 : 0 }
    c.seen = smoothstep(11 - abs(c.along), 0, 2)
    return true
  }
  return {
    step, get active() { return active },
    disturb(event) {
      if (active && inRange(active, event)) active.alarm = true
    },
  }
}

export function foxView(scene, prepare) {
  let body, shadow
  const q = new T.Quaternion(), e = new T.Euler()
  return c => {
    if (!c) {
      if (body) shadow.visible = body.mesh.visible = false
      return
    }
    if (!body) {
      body = creature('fox')
      prepare(body.material)
      body.mesh.name = 'red fox'
      shadow = new T.Mesh(new T.CircleGeometry(1, 24).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x20150e }))
      shadow.scale.set(.18, 1, .46)
      scene.add(body.mesh, shadow)
    }
    const { mesh } = body
    shadow.visible = mesh.visible = true
    body.pose(c.pose)
    body.seen(c.seen)
    q.setFromEuler(e.set(-c.pitch, c.yaw, 0, 'YXZ'))
    mesh.matrix.compose(c, q, size)
    mesh.matrixWorldNeedsUpdate = true
    shadow.position.set(c.x, c.floor + .015, c.z)
    shadow.quaternion.copy(q)
    shadow.material.opacity = .24 * c.seen
  }
}
