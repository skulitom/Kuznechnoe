import { Vector3 } from 'three'
import { wallAt } from './rockClimb.js'

// Where the climber's own hands are on the rock. A hand stays on its hold while the body
// moves past, then reaches for the next one, and never both at once.
export const highest = 0.27, lowest = -0.13, apart = 0.19
const reachTime = 0.2, palm = 0.1

export function rockHold(level, solid, { dx, dz }, x, y, z, side, up) {
  const u = x - dz * side * apart, v = z + dx * side * apart, high = y + up
  const wall = (a, b) => solid(a, high, b) ? Infinity : -Infinity
  const far = wallAt(wall, u, v, dx, dz, high)
  if (far !== undefined) return new Vector3(u + dx * (far - palm), high, v + dz * (far - palm))
  // Over the edge and down on to the top.
  let best = -Infinity, at = 0.5
  for (const d of [0.4, 0.55, 0.7, 0.85]) {
    const h = level(u + dx * d, v + dz * d)
    if (h > best + 0.08) [best, at] = [h, d]
  }
  return new Vector3(u + dx * at, Math.max(y - 1.1, best + 0.05), v + dz * at)
}

export function rockHands(level, solid) {
  let held, last = 0, hands
  return (rock, { x, y, z }, time) => {
    if (!rock) return void (held = null)
    const dt = Math.min(0.1, Math.max(0, time - last))
    last = time
    // Left behind in a slide, both hands take new holds at once.
    if (held !== rock || hands.some(h => h.age >= 1 && h.at.y - y > 0.7 || h.at.y - y < -1.3)) {
      held = rock
      hands = [-1, 1].map(side => ({ side, at: rockHold(level, solid, rock, x, y, z, side, side > 0 ? 0.24 : 0.04), age: 1 }))
    }
    for (const hand of hands) {
      if (hand.age < 1) {
        hand.age = Math.min(1, hand.age + dt / reachTime)
        const t = hand.age * hand.age * (3 - 2 * hand.age), out = 0.09 * Math.sin(Math.PI * t)
        hand.at.lerpVectors(hand.from, hand.to, t)
        hand.at.x -= rock.dx * out
        hand.at.z -= rock.dz * out
      } else if (hands.every(h => h.age >= 1)) {
        const up = hand.at.y - y, aside = (hand.at.z - z) * rock.dx - (hand.at.x - x) * rock.dz - hand.side * apart
        if (up < lowest || up > highest + 0.12 || Math.abs(aside) > 0.24) {
          const to = rockHold(level, solid, rock, x, y, z, hand.side, up > highest ? -0.08 : highest)
          // On the edge above there is nothing higher to reach for.
          if (to.distanceTo(hand.at) > 0.06) Object.assign(hand, { from: hand.at.clone(), to, age: 0 })
        }
      }
    }
    return hands.map(hand => hand.at)
  }
}
