import { cropAt } from './foragePlan.js'
import { grandmaPick, grandmaTrail } from './grandmaOutdoors.js'
import { grandmaBlocked, grandmaPath, grandmaStops } from './grandmaPaths.js'
import { grandmaStairs, grandmaStairDoor } from './grandmaStairs.js'

const { abs, atan2, sin, cos, hypot, min, max, PI } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
const arc = a => atan2(sin(a), cos(a))
const clamp = n => max(0, min(1, n))
const trail = [...grandmaStairs, ...grandmaTrail.slice(1)]
const last = trail.length - 1
const kitchen = [grandmaStops.hall, ...grandmaPath('hall', 'table')]
const legs = new Map()

// The destination identifies both the tread and the contents of the basket.
// On the way back an empty basket goes on the hook in the hall.
function leg(name, from, to, next, options) {
  legs.set(name, { ...to, name, from, next, yaw: bearing(from, to), ...options })
}
for (let i = 1; i <= last; i++) {
  const door = grandmaStairDoor(i - 1, i)
  leg('out' + i, trail[i - 1], trail[i], i === last ? 'gather' : 'out' + (i + 1), { door, back: 'back' + (i - 1) })
  for (const prefix of ['back', 'full']) {
    const picked = prefix === 'full'
    const next = i > 1 ? prefix + (i - 2) : picked ? 'bring1' : 'hall'
    leg(prefix + (i - 1), trail[i], trail[i - 1], next, { door, picked })
  }
}
for (let i = 1; i < kitchen.length; i++) {
  leg('bring' + i, kitchen[i - 1], kitchen[i], kitchen[i + 1] ? 'bring' + (i + 1) : 'table', { picked: true, inside: true })
}
const patch = trail[last], reach = bearing(patch, grandmaPick)
for (const name of ['gather', 'lift']) {
  leg(name, patch, patch, 'full' + (last - 1), { yaw: reach, gathering: true, picked: name === 'lift' })
}

export function grandmaForage({ s, pose, terrain, friends, feet, gather, leave, reduced }) {
  let away, cooldown, opened
  function reset() {
    away = cooldown = 0
    opened = undefined
  }
  function suitable() {
    return cropAt('mushroom', s.season) && (s.timeOfDay === 'morning' || s.timeOfDay === 'daytime') &&
      s.weather !== 'thunderstorm' && s.weather !== 'snow'
  }
  function due(dt, home, introduced) {
    cooldown = max(0, cooldown - dt)
    if (home || cooldown || s.mode !== 'walk' || !suitable()) away = 0
    // Let a first-time visitor find her at home. Until they have met,
    // start a trip only when somebody is close enough to follow.
    else if (introduced || distance(s, trail[0]) < 95 ||
      friends().some(p => p.busy !== 'away' && distance(p, trail[0]) < 95)) away += dt
    return away >= 25
  }
  // Both ends of a flight can be directly above another flight. Never
  // infer the floor from the player or accept a height from the network.
  function height({ stop, x, z }) {
    const p = legs.get(stop)
    if (!p || !Number.isFinite(x) || !Number.isFinite(z)) return
    const a = p.from, dx = p.x - a.x, dz = p.z - a.z
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))
    if (hypot(x - a.x - t * dx, z - a.z - t * dz) > .005) return
    if (a.y == null && p.y == null) return terrain(x, z)
    // Ease off the last concrete step onto uneven ground.
    const start = a.y ?? terrain(a.x, a.z), end = p.y ?? terrain(p.x, p.z)
    return start + t * (end - start)
  }
  function change(stop) {
    if (stop === 'bring1' && !grandmaPath('hall', 'table', s.fort?.list).length) stop = 'hall'
    const p = legs.get(stop)
    if (!p) {
      if (stop === 'table') leave()
      const { x, y, z, yaw } = grandmaStops[stop]
      Object.assign(pose, { x, y, z, yaw, stop, act: 'idle', progress: 0, walk: 0 })
      cooldown = 360
      away = 0
      return
    }
    Object.assign(pose, { stop, act: p.gathering ? 'gather' : 'idle', progress: stop === 'lift' ? .5 : 0, cup: false, turn: 0, tilt: 0 })
  }
  function pass({ door, back }) {
    if (opened && door !== opened) {
      s[opened + 'Open'] = false
      opened = undefined
    }
    if (!door) return true
    if (!s[door + 'Open']) {
      if (!s[door + 'Swing']) s[door + 'Out'] = !!back
      s[door + 'Open'] = true
      opened = door
    }
    return s[door + 'Swing'] >= .999
  }
  function blocked(x, z, inside) {
    const across = p => distance(p, { x, z }) < .55 && distance(p, { x, z }) < distance(p, pose)
    return inside && grandmaBlocked(x, z, s.fort?.list) ||
      s.mode === 'walk' && across(s) && abs(feet() - pose.y) < .85 ||
      friends().some(p => p.busy !== 'away' && abs(p.y - pose.y) < .85 && across(p))
  }
  function step(dt) {
    let p = legs.get(pose.stop)
    if (!suitable() && (p.back || pose.stop === 'gather')) {
      change(p.back || 'back' + (last - 1))
      p = legs.get(pose.stop)
    }
    pose.time += dt
    const turn = arc(p.yaw - pose.yaw)
    pose.yaw = arc(pose.yaw + max(-3.2 * dt, min(3.2 * dt, turn)))
    const clear = pass(p)
    let moved = 0
    if (p.gathering) {
      if (abs(turn) < .05) pose.progress += dt / 7
      if (!p.picked && pose.progress >= .5) change(gather(grandmaPick) ? 'lift' : 'back' + (last - 1))
      else if (pose.progress >= 1) change(p.next)
    } else if (clear && abs(turn) < .65) {
      const d = distance(p, pose), t = d ? min(1, dt * (p.y == null ? 1.08 : .84) / d) : 1
      const x = pose.x + (p.x - pose.x) * t, z = pose.z + (p.z - pose.z) * t
      if (!blocked(x, z, p.inside)) {
        moved = d * t
        pose.x = x
        pose.z = z
        pose.y = height(pose)
        pose.stride = (pose.stride + moved * 2 * PI / .91) % (2 * PI)
        if (t === 1) change(p.next)
      }
    }
    pose.walk += (Number(moved > 0) - pose.walk) * (reduced ? 1 : min(1, 7 * dt))
    return !legs.has(pose.stop)
  }
  return { due, reset, start: () => change('out1'), step, height, way: name => legs.get(name) }
}
