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
    // How far the pit lies to the right of the view, and how far in front.
    bearing: ((pit[0] - x) * Math.cos(yaw) - (pit[1] - z) * Math.sin(yaw)) / Math.max(1, distance),
    ahead: -((pit[0] - x) * Math.sin(yaw) + (pit[1] - z) * Math.cos(yaw)) / Math.max(1, distance),
    ground: distance / 5000,
    air: distance / 343,
  }
}

const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)

// 1 among the drill holes, about a half on the rim and next to nothing in town.
// Distance takes the sharpness out of the ground first, then the strength.
const closeness = distance => 1 / (1 + (distance / 480) ** 2.6)

// A faint first arrival, then slower waves that swell for the length of the
// shot and die away. Close by, every row of holes is a shove of its own. The
// waves draw apart and last longer farther from the pit.
export function groundSwell(t, distance) {
  const s = t - distance * 0.000145, close = closeness(distance)
  const rows = 1 - 0.55 * close * (0.5 + 0.5 * Math.cos(2 * Math.PI * (s / 0.33 - 0.36))) * ease((1.3 - s) / 0.3)
  return 0.2 * ease(t / 0.05) * Math.exp(-3 * Math.max(0, t)) +
    0.8 * rows * ease(s / (0.09 + distance / 5200)) * Math.exp(-Math.max(0, s - 0.35 - 0.45 * close) / (0.34 + distance / 4600))
}

// Uneven trembling from waves that drift in and out of step. Only solid rock
// close to the pit still carries the quick ones.
const waves = [[3.1, 0.2, 0.14], [4.7, 0.34, 0.24], [6.3, 0.28, 0.3], [8.9, 0.14, 0.28], [12.1, 0.04, 0.14]]
function quiver(t, phase, close) {
  let sum = 0
  for (const [i, [hertz, far, near]] of waves.entries())
    sum += (far + (near - far) * close) * Math.sin(2 * Math.PI * hertz * t + phase * (i + 1.7))
  return sum
}

// Transient local offsets only. Walking, aiming and network poses stay put.
// Standing over the shot is hard to look through. In town the view only sways.
export function tremor({ elapsed, ground, air, distance, bearing = 0, ahead = 0, inside }) {
  const t = elapsed - ground, h = elapsed - air, close = closeness(distance)
  const swell = (inside ? 1.25 : 1) / (1 + distance / 330) * (t > 0 ? groundSwell(t, distance) : 0)
  // The pressure wave shoves whoever stands near the pit away from it, and
  // they sway back. Its last buffets only stir the view farther out.
  const blow = h > 0 ? (inside ? 0.4 : 1) / (1 + (distance / 210) ** 1.35) * ease(h / 0.05) : 0
  const shove = blow * Math.exp(-5.5 * h) * Math.cos(2 * Math.PI * 1.7 * h), buffet = 0.4 * blow * Math.exp(-2.6 * h)
  const force = swell + buffet
  if (force + Math.abs(shove) < 0.001) return null
  return {
    x: 0.072 * force * quiver(t, 2.3, close) - 0.1 * shove * bearing,
    y: 0.1 * force * quiver(t, 0.6, close),
    z: 0.1 * shove * ahead,
    pitch: 0.156 * force * quiver(t, 4.1, close) + 0.064 * shove * ahead,
    yaw: 0.104 * force * quiver(t, 1.3, close) + 0.036 * shove * bearing,
    roll: 0.044 * force * quiver(t, 5.2, close) - 0.032 * shove * bearing,
  }
}

export function quarryEvents({ state, buildings, inside, feel, hear, send, random = Math.random, ringEars }) {
  const interval = () => (7 + 7 * random()) * 60
  let next = interval(), cooldown = 0, event = null, heard = false
  function trigger(remote = false) {
    if (cooldown > 0 || state.mode !== 'walk') return false
    event = { ...blastAt(buildings, state, inside()), elapsed: 0 }
    heard = false
    // From the far side of the map, wait for this one to be heard first.
    cooldown = Math.max(blastCooldown, event.air + 1)
    next = interval()
    feel(event)
    if (!remote) send()
    return true
  }
  return {
    trigger,
    // A host looking at a map still passes the shot on to walkers.
    scheduled() {
      if (state.mode === 'walk') return trigger()
      if (!cooldown) send()
    },
    get cooldown() { return Math.ceil(cooldown) },
    get event() { return event },
    step(dt, automatic) {
      cooldown = Math.max(0, cooldown - dt)
      if (state.mode !== 'walk') {
        event = null
        return false
      }
      if (event) {
        const { air } = event, trembled = tremor(event)
        event.elapsed += dt
        if (!heard && event.elapsed >= air) {
          heard = true
          // The walker may have turned, or gone indoors, while it travelled.
          const { rattle, pan, bearing, ahead, distance, inside: sheltered } = blastAt(buildings, state, inside())
          Object.assign(event, { rattle, pan, bearing, ahead, inside: sheltered })
          hear(event)
          if (!sheltered && distance < 300) ringEars?.(distance < 100)
        }
        // Only draw extra frames while something moves.
        const moving = !!(trembled || tremor(event))
        if (event.elapsed > air + 3) event = null
        return moving
      }
      if (automatic && !state.watch && (state.timeOfDay === 'morning' || state.timeOfDay === 'daytime')) {
        next -= dt
        if (next <= 0) return trigger()
      }
      return false
    },
  }
}
