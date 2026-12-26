// Glow-worms in the long grass where a meadow meets the trees. The females cannot fly. On
// summer nights they climb a blade of grass and shine a steady green light for the males, in
// June and July on the Karelian Isthmus too. Which edges have them is made up. The date
// decides, so friends find the same ones. Whoever stamps past or shines a torch at one puts
// it out for a while.
import { hash } from './fallenSticks.js'
import { inRange } from './disturbance.js'
import { eyeHeight } from './walk.js'
import { nightOf, whiteNight } from './summerNight.js'

const { abs, cos, exp, floor, hypot, max, min, sin, PI } = Math
export const glowReach = 46, glowCell = 7
export const isShining = s => whiteNight(s) && s.weather !== 'rain' && s.weather !== 'thunderstorm' && s.weather !== 'snow'
// Where the light sits on the model, in metres from the foot of its blade of grass.
export const lamp = [.035, .222, 0]

// Some stretches have many of them and most have none.
export function wormIn(i, j, night, place) {
  const a = floor(i / 6), b = floor(j / 6), f = i / 6 - a, g = j / 6 - b, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (m, n) => hash(m, n, 811)
  const many = (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v
  if (hash(i, j, 821 + night % 97) > 2.4 * (many - .44)) return
  for (let go = 0; go < 5; go++) {
    const x = (i + hash(i * 5 + go, j, 823 + night % 97)) * glowCell, z = (j + hash(i * 5 + go, j, 827 + night % 97)) * glowCell
    if (place(x, z)) return { id: `${i} ${j}`, x, z, seed: hash(i, j, 829), size: .85 + .35 * hash(i, j, 831) }
  }
}

export function glowworms({ place, ground }) {
  const known = new Map(), out = new Map(), paces = new Map()
  let list = [], here = '', time = 0
  function gather(s, night) {
    const now = `${floor(s.x / glowCell)} ${floor(s.z / glowCell)} ${night}`
    if (now === here) return
    if (!here.endsWith(` ${night}`)) {
      known.clear()
      list = []
    }
    here = now
    const reach = glowReach + glowCell, old = new Map(list.map(w => [w.id, w]))
    list = []
    for (let i = floor((s.x - reach) / glowCell); i <= (s.x + reach) / glowCell; i++) for (let j = floor((s.z - reach) / glowCell); j <= (s.z + reach) / glowCell; j++) {
      const id = `${i} ${j}`
      if (!known.has(id)) known.set(id, wormIn(i, j, night, place))
      const w = known.get(id)
      if (!w || hypot(w.x - s.x, w.z - s.z) > reach) continue
      if (!old.has(id)) {
        const yaw = 2 * PI * w.seed, [a, up] = lamp
        Object.assign(w, { yaw, y: ground(w.x, w.z), lit: out.has(id) ? 0 : .55 + .45 * w.seed, seen: 0 })
        w.at = [w.x + cos(yaw) * a * w.size, w.y + up * w.size, w.z - sin(yaw) * a * w.size]
      }
      list.push(w)
    }
    if (known.size > 4000) {
      known.clear()
      // Those in sight keep their light and their place.
      for (const w of list) known.set(w.id, w)
    }
  }
  // How fast each person has been going of late.
  function paceOf(p, id, dt) {
    const last = paces.get(id), gone = last ? hypot(p.x - last.x, p.z - last.z) : 0
    // Nobody walks so far in one step. They were set down somewhere else.
    const v = dt > 0 && gone < 1 + 12 * dt ? gone / dt : 0
    const pace = last ? v + (last.pace - v) * exp(-5 * dt) : 0
    paces.set(id, { x: p.x, z: p.z, pace })
    return pace
  }
  return {
    disturb(event) {
      for (const w of list) if (inRange(w, event)) {
        const until = time + (event.kind === 'blast' ? 9 : 3) + 7 * w.seed
        out.set(w.id, max(until, out.get(w.id) ?? 0))
      }
    },
    step(s, dt, others = [], seconds = Date.now() / 1000) {
      if (s.mode !== 'walk' || !isShining(s)) {
        list = []
        here = ''
        return false
      }
      time += dt
      gather(s, nightOf(seconds))
      const people = [{ x: s.x, z: s.z, pace: paceOf(s, 'me', dt) }, ...others.map((p, i) => ({ x: p.x, z: p.z, pace: paceOf(p, p.id ?? i, dt) }))]
      const eye = ground(s.x, s.z) + eyeHeight(s), level = cos(s.pitch ?? 0), way = [-sin(s.yaw) * level, -sin(s.pitch ?? 0), -cos(s.yaw) * level]
      for (const w of list) {
        const [x, y, z] = w.at, dx = x - s.x, dy = y - eye, dz = z - s.z, d = hypot(dx, dy, dz)
        const glare = s.flashlight && d < 9 && (dx * way[0] + dy * way[1] + dz * way[2]) / d > .982
        w.seen = max(0, w.seen + (glare ? dt : -dt))
        const trodden = people.some(p => hypot(p.x - w.x, p.z - w.z) < (p.pace > 4.5 ? 2.1 : p.pace > .5 ? .95 : .22))
        if (trodden || w.seen > 1.1) out.set(w.id, time + 11 + 14 * w.seed)
        if (out.get(w.id) < time) out.delete(w.id)
        const goal = out.has(w.id) ? 0 : .8 + .2 * sin(time * .55 + 40 * w.seed), rate = goal < w.lit ? 1.5 : .32
        w.lit += max(-rate * dt, min(rate * dt, goal - w.lit))
        if (abs(w.lit) < .002) w.lit = 0
      }
      return list.length > 0
    },
    get list() { return list },
    status(s) {
      let nearest = null
      for (const w of list) {
        const d = hypot(w.x - s.x, w.z - s.z)
        if (!(nearest?.d <= d)) nearest = { d: +d.toFixed(2), lit: +w.lit.toFixed(2), x: +w.x.toFixed(2), y: +w.at[1].toFixed(2), z: +w.z.toFixed(2) }
      }
      return { count: list.length, lit: list.filter(w => w.lit > .3).length, nearest }
    },
  }
}
