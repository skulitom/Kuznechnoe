import { across, angelField, eyesOf, lies, neck, readAngel, soles, steps, strokes, writeAngel } from './angelPlan.js'
import { heldItem } from './pocket.js'
import { forgetDeparted, walkerId } from './partyPlayers.js'

const { sin, cos, hypot, abs, floor, max, min, PI } = Math
// One stroke out and back, and the fall that comes before it, in seconds.
export const strokeTime = 1.7, fallTime = .8
const stride = soles - neck
// Straight back if there is room, or else a little to one side.
const turns = [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, PI]

// Look down at untouched snow, fall over backwards and sweep the arms and legs.
// Everybody sees it. In the other seasons it cannot be seen, and with the snow it is there again.
export function angelPlay({ s, player, soft = () => true, friends = () => [], fires = () => [], guest = () => false, send = () => {}, ask = () => {}, empty = () => {}, sound = () => {}, puff = () => {}, reduced = false }) {
  // As with things on the ground, visiting a friend's world only swaps it in.
  const own = angelField(), shared = angelField()
  const field = () => guest() ? shared : own
  const news = () => own.list.map(writeAngel)
  let mine = null, phase = 0, goal = 0, falling = 0, pressed = false, told = 0, swishes = 0
  let known = '', found, settled
  const cover = () => Math.round((s.freshSnow || 0) * 255)
  const heard = new Map()
  s.sweep = s.aside = 0

  // The height of open snow, if that is what is there.
  function snow(x, z) {
    const y = player.snowGround(x, z)
    // Test the bare ground for a floor or obstacle, then rest on the drift.
    if (abs(player.surface(x, z) - y) < .03 && !player.blockedAt(x, z, y + .3)) return player.snowTop?.(x, z) ?? y
  }
  const free = () => s.mode === 'walk' && s.season === 3 && s.pitch > .62 && !s.seat && !s.seatMotion && !s.jump && !s.swimming && !s.onShoulders && !s.hold && !s.wave &&
    !s.binoculars && !player.climbing && !player.onRoof && !heldItem(s) && hypot(player.velocity().x, player.velocity().z) < .3
  function room() {
    for (const turn of turns) {
      const yaw = s.yaw + turn, angel = { x: s.x + stride * sin(yaw), z: s.z + stride * cos(yaw), yaw, arm: 0, leg: 0, rub: 0 }
      if ([-.4, .3, 1.1].some(v => { const at = across(angel, 0, v); return field().near(at.x, at.z, 1.15) })) continue
      const y = lies(angel, snow)
      if (y == null || ![[0, 0], [-.75, 0], [.75, 0], [0, 1.2]].every(([u, v]) => soft(...Object.values(across(angel, u, v))))) continue
      // Get up past the feet, so that nothing is spoilt, and turn round to look.
      const exit = [.55, .3, 0].map(v => across(angel, 0, stride + v)).find(p => snow(p.x, p.z) != null)
      return { angel: readAngel(writeAngel(angel)), y, exit: { ...exit ?? { x: s.x, z: s.z }, yaw: yaw + PI, pitch: .8 } }
    }
  }
  function target() {
    if (!free()) return
    // Not while looking at one that is there already.
    const d = 1.77 / Math.tan(s.pitch)
    if (field().near(s.x - d * sin(s.yaw), s.z - d * cos(s.yaw), .8)) return
    const key = [s.x.toFixed(2), s.z.toFixed(2), s.yaw.toFixed(1), field().revision, cover()].join(' ')
    if (key !== known) {
      known = key
      found = room()
    }
    // A friend or a campfire may have come since.
    if (found && ![...friends(), ...fires()].some(p => [-.3, .5, 1.3].some(v => { const at = across(found.angel, 0, v); return hypot(p.x - at.x, p.z - at.z) < .85 }))) return found
  }
  function use(to = target()) {
    if (!to) return false
    empty()
    const { angel, y, exit } = to
    mine = { ...angel }
    settled = cover()
    phase = s.sweep = s.aside = told = swishes = 0
    // The first two strokes come by themselves.
    goal = 2
    falling = reduced ? .001 : fallTime
    player.rest({ ...eyesOf(angel), y, yaw: angel.yaw, pitch: -.3, eye: .36, lying: true, snow: true, winter: true, exit })
    return true
  }
  function tell() {
    told = 0
    const text = writeAngel(mine)
    if (guest()) ask(text)
    else send(text)
  }
  // Others are heard, too: the fall, and every stroke.
  function listen() {
    const others = friends()
    forgetDeparted(heard, others)
    for (const p of others) {
      const id = walkerId(p), last = heard.get(id)
      if (p.sweep == null) {
        if (last) heard.delete(id)
        continue
      }
      const way = !last || abs(p.sweep - last.sweep) < .004 ? 0 : Math.sign(p.sweep - last.sweep)
      if (!last) sound('flop', p)
      else if (way && way !== last.way) sound('sweep', p)
      heard.set(id, { sweep: p.sweep, way: way || (last?.way ?? 0) })
    }
  }
  function step(dt) {
    if (!guest()) shared.clear()
    listen()
    if (!s.seat?.snow || !mine) {
      if (mine && told) tell()
      mine = null
      s.sweep = s.aside = 0
      pressed = false
      return false
    }
    if (player.snowTop && settled !== cover()) {
      settled = cover()
      s.seat.y = lies(mine, player.snowTop) ?? s.seat.y
    }
    if (falling > 0) {
      falling -= dt
      if (falling > 0) return true
      field().add(mine)
      tell()
      sound('flop', s)
      for (const [u, v] of [[-.55, .35], [.55, .35], [-.35, 1.1], [.35, 1.1]]) puff({ ...across(mine, u, v), y: s.seat.y })
    }
    // Any push finishes the stroke, so the arms always come back to rest.
    if (pressed || abs(s.aside) > .3) goal = max(goal, floor(phase + .02) + 1)
    if (phase >= goal) return false
    const before = floor(2 * phase + .02)
    phase = min(goal, phase + dt / strokeTime)
    s.sweep = (1 - cos(2 * PI * phase)) / 2
    const half = floor(2 * phase + .02), reach = Math.round(steps * s.sweep)
    // Once each way, but not when the arms are back and stop there.
    if (half >= swishes && half < 2 * goal) {
      swishes = half + 1
      sound('sweep', s)
    }
    const rub = min(strokes, half)
    if (reach > mine.arm || rub > mine.rub) {
      mine.arm = mine.leg = max(mine.arm, reach)
      mine.rub = max(mine.rub, rub)
      field().add(mine)
      told++
    }
    // Several times in a stroke is enough for friends to see it grow.
    if (told > 4 || told && (phase >= goal || half !== before)) tell()
    return true
  }
  return {
    target, use, step,
    press() {
      if (!mine) return false
      pressed = true
      return true
    },
    release() { pressed = false },
    get list() { return s.season === 3 ? field().list : [] },
    get revision() { return field().revision },
    get busy() { return !!mine },
    // Somebody may be about to lie down, so the figure can be made ready.
    get ready() { return !!found },
    // The host hears that a friend lies in the snow, and tells everybody.
    requested(text, pose) {
      const angel = readAngel(text)
      if (!angel || s.season !== 3 || hypot(pose.x - angel.x, pose.z - angel.z) > 3) return false
      own.add(angel)
      return true
    },
    receive(text) {
      // Replace the previous host's field, even when the new snow is untouched.
      if (text === 'all') {
        shared.clear()
        return true
      }
      const angel = readAngel(text)
      return !!angel && shared.add(angel)
    },
    news, snapshot: () => ['all', ...news()],
    // The host has left, and those of the walk are looked after here from now on.
    adopt() {
      own.clear()
      for (const angel of shared.list) own.add(angel)
    },
    // A new morning finds the snow untouched.
    fresh: () => field().clear(),
    restore(texts) {
      if (Array.isArray(texts)) for (const text of texts) {
        const angel = readAngel(text)
        if (angel) own.add(angel)
      }
    },
  }
}
