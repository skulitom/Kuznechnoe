import { under } from './dive.js'

export const inWater = p => !p.onShoulders && !p.jumping && (p.swimming || p.depth > 0.03)

// Follow everyone in the water and say where its surface breaks. A lake hides
// whoever is below it, so their bubbles show friends where to swim.
export function splashWatch(random = Math.random) {
  const known = new Map()
  return (people, dt) => {
    const events = []
    for (const who of known.keys()) if (!people.some(p => p.who === who)) known.delete(who)
    for (const p of people) {
      const wet = inWater(p)
      const down = wet && under(p) > 0.5
      const add = (kind, size, aside = 0) => {
        const a = 2 * Math.PI * random()
        events.push({ kind, size, who: p.who, x: p.x + aside * Math.cos(a), y: p.y, z: p.z + aside * Math.sin(a) })
      }
      const was = known.get(p.who)
      // Coming from elsewhere on the map makes no waves.
      if (!was || Math.hypot(p.x - was.x, p.z - was.z) > 4) {
        known.set(p.who, { x: p.x, z: p.z, down, top: p.jumping ? p.y : null, late: 0, breath: 0.4 })
        continue
      }
      let splashed = false
      if (p.jumping) {
        was.top = Math.max(was.top ?? p.y, p.y)
        was.late = 0.2
      } else if (was.top != null) {
        if (wet) {
          splashed = true
          add('splash', Math.min(1, 0.18 + 0.38 * Math.sqrt(Math.max(0, was.top - p.y))))
        }
        // In the shallows the depth arrives a moment after the landing.
        if (wet || (was.late -= dt) <= 0) was.top = null
      }
      if (down && !was.down) {
        if (!splashed) add('dip', 0.45)
        was.breath = 0.35
      } else if (!down && was.down) add('rise', 0.55)
      else if (down && (was.breath -= dt) <= 0) {
        was.breath = 0.16 + 0.3 * random()
        add('bubble', 0.1 + 0.08 * random(), 0.22 * random())
      }
      Object.assign(was, { x: p.x, z: p.z, down })
    }
    return events
  }
}
