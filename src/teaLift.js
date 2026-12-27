import { useTime } from './busyPlan.js'
import { beamHitsStamp, carbonObstacle } from './carbonLight.js'
import { drinkProtection } from './exposure.js'
import { food, keeps, mealTime } from './foodPlan.js'
import { tr } from './language.js'
import { heldItem } from './pocket.js'
import { teaLandings, teaLiftSite, teaLiftTarget, teaLower, teaUpper } from './teaLiftPlan.js'

const warmCup = (id, left) => drinkProtection(id) === 'cold' && left > keeps(id)
const glass = site => site === 'lower' ? teaLower : teaUpper
const plates = [teaLower, teaUpper].map(p => ({ ...p, y: p.y - .131, z: p.z + .155 }))
export const teaLiftLabel = act => act === 'ride' ? tr('Подняться на край карьера', 'Ride up to the rim')
  : tr('Звякнуть ложкой', 'Tap the spoon')

// Reserve each rider's place before distributing the spares. Look at
// both ends of an interpolated step when someone is already on the rim.
export function teaLanding(player, others, slot) {
  const first = Number.isInteger(slot) && slot >= 0 && slot < 4 ? slot : 0
  const waiting = new Set([first])
  for (const p of others)
    if (teaLiftSite(p.told ?? p) === 'lower') waiting.add(p.slot)
  const open = teaLandings.map(at => {
    const { x, z } = at
    const occupied = p => Math.hypot(p.x - x, p.z - z) < 1
    if (others.some(p => occupied(p) || p.told && occupied(p.told))) return
    const spot = player.start(x, z, 0)
    if (spot.error || spot.x !== x || spot.z !== z || !(Math.abs(player.surface(x, z) - teaUpper.y + 1.2) < .6)) return
    return at
  })
  if (open[first]) return open[first]
  const before = open.filter((p, i) => !p && waiting.has(i) && i < first).length
  return open.filter((p, i) => p && !waiting.has(i))[before]
}

export function teaLiftPlay({ s, bag, eye, offBy, sound, travel }) {
  let day, heat = 0, light = 0, ringing = 0, moving = 0
  function target() {
    if (!s.watch || s.offer || s.fling < Infinity || s.food && s.mealAge < mealTime[food(s.food)?.way]) return
    const part = teaLiftTarget(s, eye, offBy)
    if (!part) return
    const ride = part.what === 'lower' && s.neural && s.teaLiftWarm
    return { ...part, act: ride ? 'ride' : 'tap' }
  }

  function tap(at) {
    s.teaLiftKnock = .7
    sound('clink', at)
  }

  function use(shown, player, others, slot) {
    const part = target()
    // Never turn a tap into a journey as a companion arrives with tea.
    if (!part || shown?.kind !== part.kind || part.what !== shown.what || part.act !== shown.act ||
        day !== s.watch.day || s.teaLiftSite !== part.what) return false
    if (part.act === 'tap') {
      if (s.teaLiftKnock) return false
      s.use = { ...part.at, left: useTime }
      tap(part.at)
      return true
    }
    // A cup in hand is welcome. Any other load follows the cupboard rules.
    const carryingTea = warmCup(s.food, s.foodLeft) && heldItem(s) === s.food
    const blocked = carbonObstacle(s, player, carryingTea)
    if (blocked) return blocked
    const at = teaLanding(player, others, slot)
    if (!at) return tr('На краю тесно. Ложка подождёт.', 'The rim is crowded. The spoon can wait.')
    const { arms, limp } = s
    sound('clunk', teaLower)
    travel({ ...at, stairStep: 0, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens })
    light = 0
    Object.assign(s, { arms, limp, use: null, teaLiftSite: 'upper', teaLiftLit: false, teaLiftArrival: 3, teaLiftKnock: 0 })
    bag.learn('tea-lift')
    sound('clink', teaUpper)
    return true
  }

  function step(dt, others, turningDay, reduced = false) {
    const site = !turningDay && s.watch && s.mode === 'walk' ? teaLiftSite(s) : undefined
    const changed = site !== s.teaLiftSite
    if (moving > 0) moving = Math.max(0, moving - dt)
    if (!site && !changed) return moving > 0
    if (changed || day !== s.watch.day) {
      day = s.watch?.day
      s.teaLiftSite = site
      heat = light = ringing = s.teaLiftArrival = s.teaLiftKnock = 0
      s.teaLiftLit = s.teaLiftWarm = false
    }
    if (!site) {
      moving = reduced ? 0 : .75
      return true
    }
    const at = glass(site)
    const plate = plates[site === 'lower' ? 0 : 1]
    const beam = beamHitsStamp(s, eye, others, reduced, plate, 0, teaLiftSite) ||
      beamHitsStamp(s, eye, others, reduced, at, 0, teaLiftSite)
    let warm = s.thermal?.drink === 'cold' && s.thermal.left > 0 || warmCup(s.food, s.foodLeft)
    let hands = 0
    for (const friend of others) {
      const p = friend.told ?? friend
      if (p.busy || p.hid || p.climbing || p.swimming || p.seatYaw != null) continue
      const end = teaLiftSite(p)
      if (!end) continue
      if (p.warm === true || warmCup(p.food, p.left)) warm = true
      // The other spoon answers a deliberate tap. A hand still reaching
      // on several successive frames rings once.
      const other = glass(end)
      if (p.use && Math.hypot(p.use.x - other.x, p.use.y - other.y, p.use.z - other.z) < .015)
        hands |= 1 << friend.slot
    }
    if (hands & ~ringing) tap(at)
    ringing = hands
    heat = warm ? 6 : Math.max(0, heat - dt)
    const heated = s.teaLiftWarm !== (heat > 0)
    s.teaLiftWarm = heat > 0
    light = beam ? 1.5 : Math.max(0, light - dt)
    const lit = s.teaLiftLit !== (light > 0)
    s.teaLiftLit = light > 0
    if (heated && heat || !heat && lit && light) sound('clink', at, .55)
    const knock = s.teaLiftKnock, arrival = s.teaLiftArrival
    s.teaLiftKnock = Math.max(0, knock - dt)
    s.teaLiftArrival = Math.max(0, arrival - dt)
    if (knock > .28 && s.teaLiftKnock <= .28) sound('clink', at, .55)
    // A software renderer normally sleeps while the camera is still.
    // Finish lowering the cage even after the light and steam go out.
    if (heated || lit || changed || arrival > 0 && !s.teaLiftArrival) moving = reduced ? 0 : .75
    return !!(changed || heated || lit || knock || arrival || moving)
  }

  return { target, use, step }
}
