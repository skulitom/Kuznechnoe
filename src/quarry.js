// Rovnoye pit, in the town's east/south metre grid. The ground carries the
// shot across town in well under a second. The sound follows several seconds
// later, at its real speed.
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
  const strength = Math.min(1, (420 / distance) ** 0.65)
  const { glass, pan } = windowNearby(buildings, x, z, yaw)
  return {
    distance, strength, inside,
    rattle: strength * (inside ? 1 : 0.7 * glass),
    pan,
    bearing: ((pit[0] - x) * Math.cos(yaw) - (pit[1] - z) * Math.sin(yaw)) / Math.max(1, distance),
    ground: distance / 5000,
    air: distance / 343,
  }
}

const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

// A faint first arrival, then slower waves that swell for the length of the
// shot and die away. They draw apart and last longer farther from the pit.
export function groundSwell(t, distance) {
  const s = t - distance * 0.000145
  return 0.2 * ease(t / 0.05) * Math.exp(-3 * Math.max(0, t)) +
    0.8 * ease(s / (0.16 + distance / 9000)) * Math.exp(-Math.max(0, s - 0.35) / (0.4 + distance / 5500))
}

// Uneven trembling from waves that drift in and out of step.
const waves = [[5.3, 0.36], [7.1, 0.3], [8.7, 0.21], [12.4, 0.13]]
function quiver(t, phase) {
  let sum = 0
  for (const [i, [hertz, level]] of waves.entries())
    sum += level * Math.sin(2 * Math.PI * hertz * t + phase * (i + 1.7))
  return sum
}

// Transient local offsets only. Walking, aiming and network poses stay put.
// A few millimetres at the eye is plenty for a shot on the far side of town.
export function tremor({ elapsed, ground, air, strength, distance }) {
  const t = elapsed - ground, h = elapsed - air
  // The pressure wave gives the ground a much smaller nudge of its own.
  const swell = strength * ((t > 0 ? groundSwell(t, distance) : 0) +
    (h > 0 ? 0.24 * ease(h / 0.09) * Math.exp(-3.4 * h) : 0))
  if (swell < 0.002) return null
  return {
    x: 0.007 * swell * quiver(t, 2.3),
    y: 0.013 * swell * quiver(t, 0.6),
    pitch: 0.0082 * swell * quiver(t, 4.1),
    roll: 0.0028 * swell * quiver(t, 5.2),
  }
}

export function quarryEvents({ state, buildings, inside, feel, hear, send, random = Math.random }) {
  const interval = () => (7 + 7 * random()) * 60
  let next = interval(), cooldown = 0, event = null
  function trigger(remote = false) {
    if (cooldown > 0 || state.mode !== 'walk') return false
    event = { ...blastAt(buildings, state, inside()), elapsed: 0 }
    // From the far side of the map, wait for this one to be heard first.
    cooldown = Math.max(blastCooldown, event.air + 1)
    next = interval()
    feel(event)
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
        const { air } = event, before = event.elapsed, trembled = tremor(event)
        event.elapsed += dt
        if (before < air && event.elapsed >= air) {
          // The walker may have turned, or gone indoors, while it travelled.
          const { rattle, pan, bearing, inside: sheltered } = blastAt(buildings, state, inside())
          Object.assign(event, { rattle, pan, bearing, inside: sheltered })
          hear(event)
        }
        // Only draw extra frames while something moves.
        const moving = !!(trembled || tremor(event))
        if (event.elapsed > air + 3) event = null
        return moving
      }
      if (automatic && (state.timeOfDay === 'morning' || state.timeOfDay === 'daytime')) {
        next -= dt
        if (next <= 0) return trigger()
      }
      return false
    },
  }
}
