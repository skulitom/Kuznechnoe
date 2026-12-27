import { crumbs } from './birdPlan.js'
import { treats } from './cookPlan.js'
import { food } from './foodPlan.js'

// Check height too, so something landing upstairs leaves the street below quiet.
export const inRange = (animal, event, reach = event.radius) =>
  Math.hypot(animal.x - event.x, animal.y - event.y, animal.z - event.z) <= Math.min(reach, event.radius)

// A jolt to the flowers or the reeds can dislodge an insect. A shell
// high overhead makes a noise but doesn't shake the stem under its feet.
export function stirPerches(list, event) {
  for (const b of list) {
    if (b.mode === 'sit' && inRange(b, event, b.kind === 'bees' ? .65 : 5)) b.alarm = event
  }
}

// Local and shared throws use the same impact points. Copy the coordinates
// now: the flight sampler reuses its scratch point at the next bounce.
export function itemReactions(world, self = () => 0, splashInPool, notice) {
  function alert(kind, { x, y, z }, radius, by) {
    if (!world) return
    const event = { kind, x, y, z, radius }
    if (by != null) event.by = by === self() ? 'me' : by
    world.residents?.disturb(event)
    world.cats.disturb(event)
    world.birds.disturb(event)
    world.animals.disturb(event)
    world.fox?.disturb(event)
    world.crickets.disturb(event)
    world.glowworms.disturb(event)
    world.snakes.disturb(event)
    world.insects.disturb(event)
    world.dragonflies.disturb(event)
    world.groundLife?.disturb(event)
  }
  return {
    cracker: at => alert('blast', at, (at.kind === 'owls' ? 32 : 14) * (at.wet ? .45 : 1)),
    popper: at => alert('blast', at, 6),
    firework(kind, at) {
      // The shell bursts some 67 metres overhead. The fuse is quiet.
      if (kind === 'launch') alert('blast', at, 12)
      if (kind === 'burst') {
        alert('blast', at, 80)
        notice?.('firework', at)
      }
    },
    snow(at) {
      alert('impact', at, 2, at.by)
      // Keep the thrower, the struck walker and the direction of impact.
      notice?.('snow', at)
    },
    squirt: at => alert('impact', at, 1.2, at.by),
    landing({ k, g, by, w }, at, hard) {
      if (world?.puddles?.ripple(at, .45 + .65 * hard) && !w) splashInPool?.(at, hard)
      if (g) alert('blast', at, 9, by)
      else if (k === 'samolyotik' || k === 'tetrad' || food(k)?.kind === 'wrapper') alert('paper', at, 1.8, by)
      // Hens peck at bread thrown into the yard and dogs go after meat.
      else if (hard > .35 && !crumbs(k) && !treats.has(k)) alert('impact', at, 1 + 1.5 * hard, by)
    },
  }
}
