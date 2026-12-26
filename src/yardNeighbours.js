import * as T from 'three'
import { trailWalker } from './trailWalker.js'
import { pieces } from './pickerModel.js'
import { stairBay, stairPoint, halfWidth } from './stairPlan.js'
import { yardWindows } from './flatPlan.js'
import { levels } from './tiledPlan.js'
import { raining } from './conditions.js'
import { yard as yardSpot } from './residentDay.js'

const { hypot, PI, sin, cos } = Math
const ease = T.MathUtils.smoothstep
const standing = { pitch: .22, crouch: 0, depth: 0, left: 0 }
const mesh = parts => new T.Mesh(parts.finish(), new T.MeshLambertMaterial({ vertexColors: true }))

// A birch broom on the path between the station plots. Bring it back a
// little above the ground, then sweep three times before pausing to look up.
function sweep(scene, H, still) {
  const { x, z } = yardSpot, here = { ...standing, x, y: H(x, z), z, yaw: .93 }
  const keeper = trailWalker(still, false, 0x4a675e), broom = pieces()
  broom.rod(0xb38551, [0, .38, 0], [0, -.8, 0], .017)
  for (let i = -11; i <= 11; i++) {
    broom.rod(i % 2 ? 0x87603c : 0x685132, [.003 * i, -.74, 0], [.015 * i, -1.08, .032 * sin(i)], .016, .01, 5)
  }
  broom.rod(0x423839, [0, -.76, 0], [0, -.795, 0], .055)
  const brush = mesh(broom)
  keeper.root.add(brush)
  scene.add(keeper.root)
  const hand = new T.Vector3(), elbow = new T.Vector3()
  let clock = 0, pause = 0, look = 0, gesture
  return (s, dt, ambience, outside, notice) => {
    const d = hypot(s.x - x, s.z - z)
    if (!outside || d > 58) {
      pause = 0
      const visible = keeper.root.visible
      if (visible) keeper.update(null)
      return visible
    }
    const was = keeper.root.visible
    if (still && was) return false
    const event = !still && notice?.(here)
    if (event && (!pause || event.kind === 'blast' && gesture !== 'blast')) {
      gesture = event.kind
      const turn = Math.atan2(x - event.x, z - event.z) - here.yaw
      look = T.MathUtils.clamp(Math.atan2(sin(turn), cos(turn)), -.92, .92)
      pause = 2.5
    }
    pause = Math.max(0, pause - dt)
    const turn = ease(pause, .7, 1.15) - ease(pause, 2.18, 2.5)
    const nod = gesture === 'wave' ? sin(PI * ease(pause, 1.25, 2.05)) : 0
    const duck = gesture === 'blast' || gesture === 'impact' ? turn * ease(pause, 1.6, 2.13) : 0
    const before = clock
    if (!still && pause < .7) clock = (clock + dt) % 10
    const t = Math.min(5.1, clock) / 1.7, stroke = t * 2 * PI
    if (clock < 5.1 && before % 1.7 < .11 && clock % 1.7 >= .11 && d < 14) ambience.forage('sweep', here, .86)
    keeper.update(here, dt, 2)
    keeper.chest.rotation.x = -.17 - .05 * sin(stroke) + .14 * turn - .24 * duck
    keeper.head.rotation.x = (-.32 + .31 * sin((clock - t * 1.7) * .64)) * (1 - turn) - .25 * nod - .31 * duck
    keeper.head.rotation.y = look * turn
    brush.rotation.set(.19, 0, .19 - .35 * cos(stroke))
    brush.position.set(.01, 1.08 * cos(.19) * cos(brush.rotation.z) + .034 + .105 * Math.max(0, -sin(stroke)), -.415)
    for (const arm of keeper.limbs) {
      hand.set(0, arm.side === 1 ? -.025 : .267, 0)
      keeper.chest.worldToLocal(brush.localToWorld(hand))
      keeper.reachFor(arm, hand, elbow.set(arm.side, -.7, .7))
    }
    return !still || !was
  }
}

// Across the landing from the walkable flat. Leave the frame and glass in
// place even when the neighbour goes back inside.
export const kitchen = stairPoint(-halfWidth - yardWindows.kitchen.x, 0)
function window(scene, still) {
  const [x, z] = kitchen, y = levels(0).floor(1), wall = new T.Group()
  wall.position.set(x, y, z)
  wall.rotation.y = -stairBay.angle
  scene.add(wall)
  const fixed = pieces(), moving = pieces(), paint = 0xdfded4, dark = 0x443632
  fixed.slab(dark, 0, 1.59, -1.15, 1.85, 1.65, .04)
  for (const side of [-1, 1]) {
    fixed.slab(dark, .88 * side, 1.59, -.63, .04, 1.5, 1.05)
    fixed.slab(dark, 0, 1.59 + .75 * side, -.63, 1.76, .04, 1.05)
  }
  function pane(b, u, width) {
    b.slab(0x536678, u, 1.59, 0, width, 1.46, .017)
    for (const sign of [-1, 1]) {
      b.slab(paint, u + sign * (width - .06) / 2, 1.59, 0, .06, 1.5, .065)
      b.slab(paint, u, 1.59 + sign * .71, 0, width - .12, .08, .065)
    }
  }
  pane(fixed, -.54, .66)
  pane(moving, -.54, 1.08)
  moving.slab(0xa7987d, -1.04, 1.56, -.047, .02, .152, .032)
  const frame = mesh(fixed), sash = mesh(moving)
  frame.position.z = -.105
  sash.position.set(.87, 0, -.105)
  const neighbour = trailWalker(still, false, 0xb36053, { hatless: true })
  wall.add(frame, sash, neighbour.root)
  const person = { ...standing, x: .26, y: 0, z: -.48, yaw: PI }
  const here = { x, y, z }
  let clock = 0, seed = 428, closing = 0, start
  function step(s, dt, birds, outside, notice) {
    const before = clock
    if (!outside || hypot(s.x - x, s.z - z) > 24) {
      if (!clock && !neighbour.root.visible) return false
      clock = closing = 0
    } else clock = (clock + dt) % 86
    let open = ease(clock, 1, 2.4) - ease(clock, 9.4, 10.8)
    // Draw back before pulling the window shut. Skip the remaining
    // handfuls of seed, then wait until the next visit to the sill.
    if (!still && open && !closing && notice?.(here)?.kind === 'blast') {
      closing = 1.15
      start = open
    }
    if (closing) {
      closing = Math.max(0, closing - dt)
      open = Math.min(open, start * ease(closing, 0, .86))
      if (!closing) clock = 11
    }
    sash.rotation.y = 1.27 * (still ? +(open > .5) : open)
    if (!open) {
      const visible = neighbour.root.visible
      if (visible) neighbour.update(null)
      return visible
    }
    const lean = (ease(clock, 2, 3.1) - ease(clock, 8.2, 9.4)) * (closing ? ease(closing, .71, 1.15) : 1)
    person.z = -.69 + .4 * lean
    neighbour.update(person, dt, 1)
    neighbour.chest.rotation.x = -.29 * lean
    neighbour.head.rotation.x = -.31
    const right = neighbour.limbs[1]
    let reach = 0
    for (const toss of [3.7, 6.9]) {
      reach += ease(clock, toss - .43, toss) - ease(clock, toss + .19, toss + .87)
      if (!closing && before < toss && clock >= toss)
        birds.strew({ x, z, yaw: PI - stairBay.angle, hand: y + 1.46, far: 2.8, seed: seed++ })
    }
    if (still) reach = lean
    right.arm.rotation.set(.48 + 1.12 * reach, .05, -.12)
    right.fore.rotation.set(1.42 - 1.03 * reach, 0, 0)
    return true
  }
  // Upload the figure without advancing the sash or the feeding clock.
  function prepare() {
    neighbour.view.dress(1)
    return neighbour.root
  }
  return Object.assign(step, { prepare })
}

export function yardNeighbours(scene, H, still) {
  const yard = sweep(scene, H, still), feed = window(scene, still)
  function step(s, dt, ambience, birds, ctx = {}) {
    const outside = s.mode === 'walk' && !s.target && !raining(s.weather) && s.weather !== 'snow' && s.timeOfDay !== 'night'
    const sweeping = yard(s, dt, ambience, outside && s.season !== 3 && ctx.outside !== false, ctx.notice)
    return feed(s, dt, birds, outside, ctx.notice) || sweeping
  }
  return Object.assign(step, { prepareWindow: feed.prepare })
}
