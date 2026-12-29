import { along, apply, at, bowl, flow, fresh, full, head, inTub, mixer, onToilet, readDeed, readWater, refill, roomOf, rush, sink, taps, tapNames, tub, wc, writeDeed, writeWater } from './waterPlan.js'
import { kettleAt, spot, worktop } from './teaPlan.js'

const { cos, hypot, max, min, sin } = Math
const kettle = spot(kettleAt, worktop + 0.12)
const mouths = Object.fromEntries(tapNames.map(tap => [tap, at(taps[tap].tip)]))
// How long hands have to be under the water, and somebody under the shower, to come out clean.
export const washing = 3, showering = 6

// The taps, the shower and the toilet of the flat. Everybody on a walk shares the water: it runs
// for all of them until somebody turns it off. The host has the last word.
export function waterPlay({ s, player, offBy, free = () => true, sound = () => {}, friends = () => [], slot = () => 0, guest = () => false,
  send = () => {}, ask = () => false, felt = () => {}, clean = () => {}, clock = () => performance.now() }) {
  // `cloth`, `lid` and `mist` run from 0 to 1: how far the curtain is drawn, the lid is up and the
  // mirror has steamed over.
  const water = s.water = { ...fresh(), tub: false, sat: false, used: false, chill: 0, scald: 0, cloth: 0, lid: 0, mist: 0 }
  let waiting = 0, last = clock(), inside = false, startingBath = false, rinsed = 0, rubbed = 0
  const flat = p => hypot(p.x - s.x, p.z - s.z)
  const here = () => s.mode === 'walk' && !s.wave && !s.binoculars && roomOf(s)
  const me = () => !!s.seat?.tub
  const crowd = () => friends().filter(p => p.y !== undefined)
  const occupied = (before = Infinity) => friends().some(p => (p.slot ?? 0) < before && inTub(p.told ?? p))
  const turn = tap => ({ act: water[tap] === null ? 'on' : 'off', tap })

  function target() {
    const room = here()
    if (!room || waiting > 0) return
    if (me()) {
      const off = min(offBy(mixer), 0.8 * offBy(head))
      return off < 0.24 ? { ...turn('shower'), off: 0 } : undefined
    }
    if (s.seat) return
    if (room === 'toilet') {
      // Whoever gets up is not asked to look for the button.
      if (full(water) && (water.used || offBy(wc.button) < 0.13)) return { act: 'flush', off: 0 }
      return
    }
    if (room === 'kitchen') {
      const off = offBy(sink)
      return flat(sink) < 1.4 && off < 0.3 && off < offBy(kettle) ? { ...turn('sink'), off: 0 } : undefined
    }
    if (room !== 'bath') return
    const offers = [{ ...turn('basin'), off: flat(bowl) < 1.45 ? 0.5 * offBy(bowl) : 9, most: 0.2 }, { ...turn('shower'), off: flat(mixer) < 1.6 ? offBy(mixer) : 9, most: 0.14 }]
    if (!occupied()) offers.push({ act: 'bathe', off: 0.5 * min(...along.map(offBy)), most: 0.24 })
    const best = offers.filter(o => o.off < o.most).sort((a, b) => a.off - b.off)[0]
    return best && { act: best.act, ...(best.tap && { tap: best.tap }), off: 0.4 * best.off }
  }

  // Everybody hears it, and whoever stands under the shower feels it.
  function show({ act, tap, by }) {
    if (by === slot()) waiting = 0
    if (tap === 'shower') {
      // A guest can leave before the host starts the water. Check for the
      // last person out again, but only for that guest's own start.
      inside = me() || (startingBath && by === slot() && act === 'on')
      startingBath = false
    }
    if (act === 'flush') {
      water.used = false
      sound('flush', wc.button)
      if (by === slot()) clean('flush')
    } else sound(act === 'on' ? 'valve' : 'shut', mouths[tap])
    // Less cold water in the pipes, or less hot.
    if (!me() || water.shower === null || by === slot() || act === 'off') return
    if (act === 'flush') water.scald = 5
    else if (tap !== 'shower') water.chill = 5
    else return
    felt(act === 'flush' ? 'hot' : 'cold', by)
  }
  function perform(what, by) {
    if (!apply(water, what.act, what.tap)) return false
    send(`${writeWater(water)} ${by} ${writeDeed(what)}`)
    show({ ...what, by })
    return true
  }
  function attempt(what) {
    if (!guest()) return perform(what, slot())
    if (!ask(writeDeed(what))) return false
    if (what.tap === 'shower') startingBath = me() && what.act === 'on'
    waiting = 1.2
    return true
  }
  function use() {
    const found = target()
    if (!found) return
    if (found.act !== 'bathe') return attempt(found) && found.act
    if (!player.rest({ ...tub })) return
    inside = true
    if (water.shower === null) attempt({ act: 'on', tap: 'shower' })
    return 'bathe'
  }
  // A friend asks, and is close enough to do it. Whoever gets out of the bath stands beside it.
  function requested(text, pose, by) {
    const what = readDeed(text)
    if (!what) return false
    catchUp()
    const spot = what.tap ? mouths[what.tap] : wc.button, floor = tub.exit.y
    return hypot(spot.x - pose.x, spot.z - pose.z) < 2.4 && Math.abs(pose.y - floor) < 1.2 && perform(what, +by)
  }
  function match(text) {
    const news = readWater(text)
    if (!news) return false
    Object.assign(water, news.water)
    if (news.done) show(news.done)
    else startingBath = false
    return true
  }

  // Bare hands go under the water by themselves while one looks at it.
  function rub() {
    if (!here() || s.seat || !free()) return
    for (const [tap, over] of [['basin', bowl], ['sink', sink]]) {
      if (water[tap] === null || water[tap] < 0.35 || taps[tap].room !== roomOf(s) || flat(over) > 1.15 || offBy(mouths[tap]) > 0.62) continue
      const { x, y, z } = mouths[tap], near = 0.03
      return { tap, age: rubbed, at: { x: x + near * sin(s.yaw), y: y - taps[tap].tip[1] + taps[tap].hands, z: z + near * cos(s.yaw) } }
    }
  }
  function step(dt) {
    last = clock()
    waiting -= dt
    const filling = !full(water)
    for (const tap of flow(water, dt)) sound('shut', mouths[tap])
    // Bathers stand, so the usual seat tie-break cannot see them. Use the latest
    // shared position even while their feet are still moving on screen.
    const taken = occupied()
    if (taken && me() && occupied(slot())) player.toggleSeat()
    const bathing = me()
    // The last one out turns the shower off.
    if (inside && !bathing && water.shower !== null && s.mode === 'walk' && !taken) attempt({ act: 'off', tap: 'shower' })
    inside = bathing
    water.tub = bathing || taken
    const sat = !!s.seat && onToilet({ x: s.x, y: s.seat.y, z: s.z, seatYaw: s.seat.yaw }) || crowd().some(onToilet)
    if (sat && !water.sat) sound('seatLid', wc.middle)
    if (sat) water.used = true
    water.sat = sat
    water.chill = max(0, water.chill - dt)
    water.scald = max(0, water.scald - dt)
    const ease = (now, to, up, down = up) => now < to ? min(to, now + dt / up) : max(to, now - dt / down)
    const { cloth, lid, mist } = water
    water.cloth = ease(cloth, +water.tub, 0.9)
    water.lid = ease(lid, +(sat || water.flush < rush + 0.8), 0.45, 0.7)
    water.mist = ease(mist, water.shower !== null && !water.chill ? 1 : 0, 22, 70)
    if (bathing && water.shower !== null) {
      const before = rinsed
      rinsed += dt
      if (before < showering && rinsed >= showering) clean('shower')
    } else rinsed = 0
    const hands = rub()
    s.rub = hands ?? null
    if (hands) {
      const before = rubbed
      rubbed += dt
      s.use = { ...hands.at, left: 0.3 }
      if (before < washing && rubbed >= washing) clean('hands')
    } else rubbed = 0
    // First the soap, then it is rinsed off.
    s.lather = hands ? max(0, min(1, rubbed / 1.1, (washing + 1.6 - rubbed) / 1.4)) : 0
    // It only has to move for somebody who is there to see it.
    const lively = tapNames.some(tap => water[tap] !== null) || filling || mist || cloth !== water.cloth || lid !== water.lid
    return !!lively && !!roomOf(s) && flat(wc) < 6
  }
  // A page in the background stands still, but its guests go on.
  function catchUp() {
    const gap = (clock() - last) / 1000
    if (gap > 0.5) step(gap)
  }
  return {
    target, use, requested, match, step, row: () => writeWater(water), fresh: () => match(writeWater(fresh())),
    status: () => {
      const found = target()
      return { ...Object.fromEntries(tapNames.map(tap => [tap, water[tap] !== null])), filling: full(water) ? 0 : Math.round(refill - water.flush), bathing: me(), washing: !!s.rub, used: water.used,
        offer: found ? [found.tap, found.act].filter(Boolean).join(' ') : null }
    },
  }
}
