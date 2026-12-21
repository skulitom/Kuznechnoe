// Rovnoye pit, in the town's east/south metre grid. Travel times are
// compressed for a short event, with ground vibration arriving before air.
const pit = [555, -1745]
export const quarryDistance = (x, z) => Math.hypot(pit[0] - x, pit[1] - z)
export const blastCooldown = 10

function windowNearby(buildings, x, z, yaw) {
  let range = 24, pan = 0
  for (const [, ring, kind, levels] of buildings) {
    if (kind === 'garages' || kind === 'garage' || kind === 'shed' || (kind === 'yes' && levels < 2)) continue
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [a, b] = ring[j], [c, d] = ring[i]
      const u = c - a, v = d - b
      const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
      const dx = a + t * u - x, dz = b + t * v - z
      const r = Math.hypot(dx, dz)
      if (r < range) {
        range = r
        pan = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(1, r)
      }
    }
  }
  return { glass: (1 - range / 24) ** 1.4, pan }
}

export function blastAt(buildings, { x, z, yaw = 0 }, inside = false) {
  const distance = quarryDistance(x, z)
  const strength = 1 / (1 + (distance / 2100) ** 2)
  const { glass, pan } = windowNearby(buildings, x, z, yaw)
  return {
    distance, strength,
    boom: strength * (inside ? 0.67 : 1),
    rattle: strength * (inside ? 1 : glass),
    pan,
    ground: 0.15 + distance / 5600,
    air: 0.24 + distance / 2200,
  }
}

// Transient local offsets only. Walking, aiming and network poses stay put.
export function tremor({ elapsed, ground, air, strength, rattle }) {
  const t = elapsed - ground, h = elapsed - air
  if (t <= 0) return null
  const pulse = (s, decay) => s > 0 ? Math.min(1, s * 32) * Math.exp(-s * decay) : 0
  const jolt = pulse(t, 2.8) + 0.55 * pulse(t - 0.17, 3.6) + 0.6 * pulse(h, 3.4)
  const roll = strength * jolt
  return {
    y: 0.044 * roll * (Math.sin(49 * t) + 0.36 * Math.sin(79 * t)),
    pitch: 0.009 * roll * Math.sin(39 * t) + 0.003 * rattle * pulse(h, 4) * Math.sin(87 * h),
    roll: 0.005 * roll * Math.sin(31 * t),
  }
}

export function quarryEvents({ state, buildings, inside, play, send, random = Math.random }) {
  const interval = () => (7 + 7 * random()) * 60
  let next = interval(), cooldown = 0, event = null
  function trigger(remote = false) {
    if (cooldown > 0 || state.mode !== 'walk') return false
    cooldown = blastCooldown
    next = interval()
    event = { ...blastAt(buildings, state, inside()), elapsed: 0 }
    play(event)
    if (!remote) send()
    return true
  }
  return {
    trigger,
    get cooldown() { return Math.ceil(cooldown) },
    get event() { return event },
    step(dt, automatic) {
      cooldown = Math.max(0, cooldown - dt)
      if (state.mode !== 'walk') {
        event = null
        return false
      }
      if (event) {
        event.elapsed += dt
        if (event.elapsed > event.air + 3.2) event = null
        return true
      }
      if (automatic && (state.timeOfDay === 'morning' || state.timeOfDay === 'daytime')) {
        next -= dt
        if (next <= 0) return trigger()
      }
      return false
    },
  }
}
