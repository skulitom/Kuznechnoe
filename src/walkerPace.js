import { story } from './gameMode.js'

const { hypot, exp } = Math

export const lightfoot = s => s.lightfoot > 0 && story() && s.mode === 'walk' &&
  !s.swimming && !s.wading && !s.ride && !s.seat && !s.onShoulders && !s.jump && !s.climb

// Every group of animals keeps its own last sighting of each walker. Friends'
// steps arrive in lumps, and a jump across the map is not a run.
export function trackPace(people, last, dt, s, observe) {
  for (const p of people) {
    const old = last.get(p.id), moved = old ? hypot(p.x - old.x, p.z - old.z) : 0
    if (old && dt > 0 && moved < 3) {
      const speed = moved / dt
      p.pace = speed + (old.pace - speed) * exp(-6 * dt)
    } else p.pace = 0
    // Keep real pace for feeding and animation. Only the sound of the
    // local walker's steps carries less far, never a companion's steps.
    p.stepReach = p.id === 'me' && p.pace > .35 && lightfoot(s) ? .6 : 1
    observe?.(p, old)
  }
  last.clear()
  for (const p of people) last.set(p.id, p)
}
