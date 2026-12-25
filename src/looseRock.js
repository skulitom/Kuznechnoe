import { tr } from './language.js'
import { natural, quarried } from './cragField.js'

// Loose rock. Blasting has shaken the walls of the quarry, and frost works in the cracks of every
// other one, so here and there a hold crumbles under a hand or a boot. Every page finds out alone,
// from the place of the hold, which ones those are. So everybody sees the same stones come down, and
// nothing about them has to be sent.
const { cos, floor, hypot, imul, max, min, sin } = Math
// So many of the squares of rock, `cell` metres wide, have something loose.
const share = { [natural]: .03, [quarried]: .1 }, cell = .3
export const most = 24
const gravity = 9.8, fastest = 32, lies = 6
// From this size a stone hurts, and is called out by whoever climbs.
export const heavy = .035
// The top of the head over the eyes, and how wide it is.
const crown = .12, skull = .17, eyes = 1.77

const mixed = (i, j, k, n) => {
  let h = imul(i, 374761393) ^ imul(j, 668265263) ^ imul(k, 1274126177) ^ imul(n, 1103515245)
  h = imul(h ^ h >>> 13, 1274126177)
  h = imul(h ^ h >>> 16, 2246822519)
  return ((h ^ h >>> 13) >>> 0) / 4294967296
}
const square = (x, y, z) => [floor(x / cell), floor(y / cell), floor(z / cell)]
// How loose the rock is at a hold: nothing where it is firm, and up to 1.
export function looseness(x, y, z, kind) {
  const part = share[kind], r = part ? mixed(...square(x, y, z), 1) : 1
  return r < part ? 1 - r / part : 0
}

// `ground(x, z)` is the bare ground, which also lies under overhanging rock, `ropes` are the ways of
// those that hang there, and `call(slot)` lets a friend shout a warning.
export function looseRock({ s, player, ground = () => -Infinity, faces = () => {}, ropes = () => [], friends = () => [], sound = () => {}, say = () => {}, hint = () => {}, startle = () => {}, call = () => {} }) {
  const stones = [], gone = new Set(), grips = new Map()
  let jerk = 0

  const below = (x, y, z) => max(player.floor(x, z, y), ground(x, z))

  // Something comes off under a boot or a hand. `by` is the friend who climbs there.
  function crumble({ x, y, z }, kind, nx, nz, by) {
    const loose = looseness(x, y, z, kind), at = square(x, y, z), key = at.join()
    if (!loose || gone.has(key)) return
    gone.add(key)
    const count = 2 + floor(3.99 * mixed(...at, 2)), big = loose > .6
    // Clear of the wall, whose ground may come up behind the drawn rock.
    let free = .06
    while (free < .6 && below(x + free * nx, y + .1, z + free * nz) > y - .2) free += .09
    for (let i = 0; i < count; i++) {
      const r = n => mixed(...at, 10 + 7 * i + n), out = .3 + .7 * r(0), aside = .5 * (r(1) - .5)
      if (stones.length === most) stones.shift()
      stones.push({ x: x + free * nx, y, z: z + free * nz, vx: out * nx + aside * nz, vy: -.3 * r(2), vz: out * nz - aside * nx, nx, nz,
        size: big && !i ? heavy + .03 * r(3) : .008 + .016 * r(3), turn: 6 * r(4), spin: 5 + 14 * r(5), shade: r(6), rest: 0, by })
    }
    sound('crumble', { x, y, z }, big ? 1 : .6)
    if (!big) return
    const under = p => p.y < y - 2 && hypot(p.x - x, p.z - z) < 14
    if (by !== undefined) return void (under({ x: s.x, y: feet(), z: s.z }) && call(by))
    // The fright costs some strength.
    s.arms = max(0, s.arms - .06)
    jerk = max(jerk, .5)
    if (friends().some(under)) hint('loose', tr('Камень вырвался, и вы крикнули друзьям внизу: «Камень!»', 'That foothold came off, and you shouted “Rock!” to your friends below'), 3600, 3)
    else hint('loose', tr('Камень вырвался из-под ноги. Проверяйте, куда ступаете', 'That foothold came off. Test them before you trust them'), 3400, 2)
  }
  // For whatever the walker's own hands and boots do.
  function tell(what, limb) {
    if ((what === 'hold' || what === 'foot') && limb && s.climb && !limb.cord && !limb.bark && !limb.pole) crumble(limb, limb.kind, s.climb.nx, s.climb.nz)
  }
  const cord = (x, y, z) => ropes().some(({ path: p }) => x > p.west - .2 && x < p.east + .2 && z > p.north - .2 && z < p.south + .2 && p.knots.some(k => hypot(k.x - x, k.y - y, k.z - z) < .15))
  // Friends tell where their hands and boots are, but not on what.
  function madeOf({ x, y, z }) {
    let made
    faces(x - .12, y - .12, z - .12, x + .12, y + .12, z + .12, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => { if (share[kind]) made = kind })
    return made
  }
  function watch(p) {
    const { grip } = p, before = grips.get(p.slot)
    if (!grip) return void grips.delete(p.slot)
    const now = [p.x, p.y, p.z, p.x, p.y, p.z, p.x, p.y, p.z, p.x, p.y, p.z].map((d, i) => d + grip[i + 1] / 100)
    grips.set(p.slot, now)
    if (before) for (let i = 0; i < 12; i += 3) {
      const [x, y, z] = now.slice(i, i + 3)
      if (hypot(x - before[i], y - before[i + 1], z - before[i + 2]) < .08 || !looseness(x, y, z, quarried) || cord(x, y, z)) continue
      const kind = madeOf({ x, y, z })
      if (kind) crumble({ x, y, z }, kind, sin(grip[0]), cos(grip[0]), p.slot)
    }
  }
  const strikes = (stone, before, p) => {
    const top = p.y + eyes - (p.crouch ?? 0) + crown
    return before > top && stone.y <= top && hypot(stone.x - p.x, stone.z - p.z) < skull + stone.size
  }
  function hit(stone, p, own) {
    const speed = hypot(stone.vx, stone.vy, stone.vz)
    // Off to one side, and slower.
    stone.vx = 1.2 * stone.nx + .6 * stone.nz
    stone.vz = 1.2 * stone.nz - .6 * stone.nx
    stone.vy *= -.15
    sound(p.helmet ? 'helm' : 'stone', p, min(1, speed / 9) * (stone.size < heavy ? .4 : 1))
    if (stone.size < heavy) return
    if (!own) return startle(p)
    jerk = 1
    if (s.climb) s.arms = max(0, s.arms - (p.helmet ? .05 : .3))
    if (p.helmet) hint('helmet', tr('Камень щёлкнул по каске. Хорошо, что она есть', 'A stone clicks off your helmet. Good thing you wear it'), 3200, 3)
    else say(tr('Ай! Сверху летят камни. Отойдите в сторону или наденьте каску', 'Ow! Stones are coming down. Step aside, or find a helmet'), 3600)
  }
  function fall(stone, dt, all) {
    const before = stone.y
    stone.vy = max(-fastest, stone.vy - gravity * dt)
    stone.x += stone.vx * dt
    stone.y += stone.vy * dt
    stone.z += stone.vz * dt
    stone.turn += stone.spin * dt
    for (const p of all) if (p.slot !== stone.by && strikes(stone, before, p)) return hit(stone, p, p.slot === undefined)
    const floor = below(stone.x, before + .3, stone.z)
    if (stone.y - .6 * stone.size > floor) return
    stone.y = floor + .6 * stone.size
    const speed = hypot(stone.vx, stone.vy, stone.vz)
    if (speed > 1.6) sound('stone', stone, min(1, speed / 12) * min(1, .25 + stone.size / heavy * .75))
    if (-stone.vy < 1.3) return void (stone.rest = lies)
    stone.vy *= -.28
    // It jumps on away from the wall.
    stone.vx = .55 * stone.vx + .35 * stone.nx
    stone.vz = .55 * stone.vz + .35 * stone.nz
    stone.spin *= .7
  }
  const feet = () => player.surface(s.x, s.z) + s.jump
  return {
    tell, stones, crumble,
    // Says whether there is anything new to see.
    step(dt) {
      const walks = s.mode === 'walk'
      if (walks) for (const p of friends()) watch(p)
      let lively = jerk > 0
      jerk = max(0, jerk - dt / .4)
      if (!stones.length) return lively
      const all = walks ? [...friends(), { x: s.x, y: feet(), z: s.z, crouch: s.crouch, helmet: s.helmet }] : []
      for (const stone of stones) {
        if (stone.rest) stone.rest -= dt
        else for (let t = min(dt, .25); t > 1e-6 && !stone.rest; t -= 1 / 60) fall(stone, min(t, 1 / 60), all)
      }
      const falling = stones.some(stone => !stone.rest)
      for (let i = stones.length - 1; i >= 0; i--) if (stones[i].rest < 0) {
        stones.splice(i, 1)
        lively = true
      }
      return lively || falling
    },
    // The head nods when a stone hits it.
    kick: () => jerk ? { pitch: .09 * jerk * jerk, roll: .03 * jerk * sin(9 * jerk) } : null,
    clear() { stones.length = 0 },
  }
}
