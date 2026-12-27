// What is under the boots stays the same when the boots change. The walker
// samples this along with the tread so a landing needs no second ground query.
export function sinking(s, reduced) {
  const ground = { kind: 'firm', sink: 0 }
  let weight, free
  function reset() {
    weight = free = 0
    s.stuck = null
    s.struggle = 0
  }
  reset()
  function release() {
    reset()
    free = 4
  }
  function soft() {
    if (s.jump || s.swimming || s.wading || s.onShoulders || s.ride) return
    if (ground.kind === 'bog' && s.shoes !== 'rubber') return 'bog'
    if (ground.kind === 'snow' && ground.sink >= .1 && s.shoes !== 'felt') return 'snow'
  }
  function catchLegs(kind) {
    s.stuck = kind
    s.struggle = 1
  }
  function land(speed) {
    const kind = soft()
    // An ordinary jump on level ground comes down at about 7.4 m/s.
    if (kind && speed > 8.6 && !free) catchLegs(kind)
  }
  function step(dt, moving, run, crouch) {
    const kind = soft()
    if (!kind || s.stuck && s.stuck !== kind) {
      if (s.stuck || weight || free) reset()
      return
    }
    if (free > 0) {
      free = Math.max(0, free - dt)
      return
    }
    if (s.stuck) {
      // A careful step lifts a leg, and crouching works even against a wall.
      const effort = crouch ? .8 : !moving ? 0 : run ? .22 : .48
      s.struggle -= effort * dt
      if (s.struggle <= 0) release()
    } else if (kind === 'bog') {
      const load = crouch ? -1 : !moving ? .4 : run ? 1 : -1
      weight = Math.max(0, weight + load * dt)
      if (weight >= 1) catchLegs(kind)
    } else weight = 0
  }
  return {
    ground, reset, step, land, release,
    depth: () => (reduced ? .18 : s.stuck === 'snow' ? .52 : .4) * s.struggle,
    pace: () => s.stuck ? .05 + .21 * (1 - s.struggle) : 1,
    working: crouch => s.stuck ? crouch : !crouch && soft() === 'bog',
  }
}
