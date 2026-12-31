import { hasReturnAddress } from './claimPlan.js'
import { useTime } from './busyPlan.js'
import { food, mealTime } from './foodPlan.js'
import { tr } from './language.js'
import { forgetDeparted, walkerId } from './partyPlayers.js'
import { facesPress, pressBoard, pressExit, pressMachine, pressPoint, sidingLanding } from './pressSidingPlan.js'
import { callShunter } from './pressTrain.js'
import { grams } from './quarryShift.js'
import { advanceProof, controls, newProof, proofLabel, proofTarget, reviseProof } from './roomProof.js'

const bell = site => pressPoint(site, .45, 1.35, -.21)
const out = bell(pressBoard), back = bell(pressExit)
const { lever } = controls
const throat = pressPoint(pressMachine, 0, 1.58, .04)
const tray = pressPoint(pressMachine, 0, 1.19, .34)
const near = (p, q, r) => Math.abs(p.x - q.x) < r && Math.hypot(p.x - q.x, p.z - q.z) < r
const onStep = (p, site) => (p.x - site.x) * Math.sin(site.yaw) + (p.z - site.z) * Math.cos(site.yaw) >= 0
const canCall = order => !order || !order.next && ['rolling', 'arrived', 'leaving'].includes(order.phase)
const handAt = (p, q) => p.use && !p.busy && !p.hid && p.seatYaw == null && !p.climbing && !p.swimming &&
  near(p, q, 2.8) && Math.hypot(p.use.x - q.x, p.use.y - q.y, p.use.z - q.z) < .015

export function sidingLabel({ act, what }) {
  if (typeof what === 'string' && act !== 'print') return proofLabel(act)
  if (act === 'print') return tr('Опустить рычаг', 'Pull the lever')
  if (act === 'down') return tr('Слезть с вагона', 'Climb down')
  if (act === 'board') return what === 1 ? tr('Забраться на вагон с гранитом', 'Climb aboard the granite train')
    : tr('На порожняке до станции', 'Ride the empties to the station')
  return what === 1 ? tr('Вызвать товарный', 'Flag down a freight train') : tr('Вызвать порожняк', 'Call the empties')
}

export { sidingLanding }

export function sidingPlay({ s, bag, eye, offBy, sound, onProof }) {
  let day, phase, printing = false
  const reaching = new Map()
  function target() {
    if (!s.watch || s.mode !== 'walk' || s.watch.day !== day || s.seatMotion || s.target || s.binoculars || s.pc) return
    const order = s.shunt
    if (s.seat?.wagon) {
      if (order?.phase === 'boarding') return { kind: 'siding', what: order.direction, act: 'down', off: 0 }
      return
    }
    if (s.seat || s.roof || s.stairStep || s.jump || s.climb || s.hang || s.onShoulders || s.wave || s.hold ||
        s.cast || s.ride || s.swimming || s.offer || s.tied || s.fling < Infinity ||
        s.food && s.mealAge < mealTime[food(s.food)?.way]) return
    // The back of each ring is within reach from the live track. A
    // passenger standing there would signal and obstruct the same train.
    const at = near(s, out, 2.5) && onStep(s, pressBoard) ? out
      : near(s, back, 2.5) && onStep(s, pressExit) ? back : null
    if (at && Math.abs(eye() - at.y) < 1.45) {
      const what = at === out ? 1 : -1
      const boarding = order?.direction === what && order.phase === 'boarding'
      const off = offBy(at)
      if (off < (boarding ? .95 : .29) && (boarding || canCall(order)))
        return { kind: 'siding', what, act: boarding ? 'board' : 'ring', at, off }
    }
    if (s.roomProof) return proofTarget(s, eye, offBy, bag.roomOrder || bag.roomPrint?.seen)
    if (near(s, lever, 2.55) && facesPress(s) && Math.abs(eye() - lever.y) < 1.45 && (s.pressCycle == null || s.pressCycle === 1)) {
      const off = Math.min(offBy(lever), offBy(throat), offBy(tray))
      if (off < .26) return { kind: 'siding', what: 'lever', act: 'print', at: lever, off }
    }
  }

  function ring(direction) {
    // A second call must never move the train under another passenger.
    if (s.shunt && s.shunt.phase !== 'leaving') s.shunt.next = direction
    else s.shunt = callShunter(direction, day)
    sound('clink', direction === 1 ? out : back, .9)
  }
  function print(personal) {
    s.roomProof = null
    s.blankProof = !hasReturnAddress(bag)
    s.pressInk = bag.loadPending || bag.loadInk || null
    s.pressCycle = 0
    printing = personal
    sound('clunk', lever, .7)
  }

  function changeSeat(player, seat) {
    // Sitting on a steel lip is no cure for a sprain.
    const { limp, arms } = s
    if (seat) player.rest(seat)
    else {
      s.seat.wait = 0
      player.toggleSeat()
    }
    Object.assign(s, { limp, arms, use: null })
    if (s.seatMotion) {
      s.seatMotion.time = .95
      s.seatMotion.wagon = !!seat
    }
    sound('clunk', s, .55)
  }

  function use(shown, train, player, others, slot) {
    const part = target()
    if (!part || shown?.kind !== part.kind || shown.act !== part.act || shown.what !== part.what) return
    const { act, at, what } = part
    if (act === 'board') {
      const place = train?.perch(slot)
      if (!place || player.onRoof || player.sliding || player.reeling || player.climbing) return
      const exit = { x: s.x, z: s.z, yaw: s.yaw, pitch: s.pitch }
      changeSeat(player, { ...place, wagon: true, wait: Infinity, exit })
    } else if (act === 'down') {
      const backTo = s.seat.exit
      // Someone can step into the gap before their avatar reaches it.
      if (others.some(p => near(p, backTo, .75) || p.told && near(p.told, backTo, .75)) ||
          player.start(backTo.x, backTo.z, 0).error) {
        const landing = sidingLanding(-what, player, others, slot, s)
        if (!landing) return
        s.seat.exit = landing
      }
      changeSeat(player)
    } else {
      s.use = { ...at, left: useTime }
      if (act === 'ring') ring(what)
      else if (act === 'print') print(true)
      else return reviseProof(s, bag, part, sound)
    }
    return true
  }

  function step(dt, train, player, others, slot, turning, reduced) {
    // A cancelled vote can reopen the same day with the rider still seated.
    if (!s.watch || turning) return false
    let dirty = false
    if (s.watch.day !== day) {
      day = s.watch.day
      s.shunt = s.pressInk = s.roomProof = null
      s.pressCycle = phase = undefined
      reaching.clear()
      printing = false
    }
    if (s.shunt?.phase === 'leaving' && s.shunt.next) s.shunt = callShunter(s.shunt.next, day)
    // Replicate pulls, never choices to board or entries in a notebook.
    // A single reach can move between the bell and the lever. Only
    // suppress a held control for the same person, even if slots change hands.
    if (reaching.size) forgetDeparted(reaching, others)
    for (const friend of others) {
      const p = friend.told ?? friend, id = walkerId(friend)
      const direction = handAt(p, out) && onStep(p, pressBoard) ? 1 : handAt(p, back) && onStep(p, pressExit) ? -1 : 0
      if (!direction && !handAt(p, lever)) {
        reaching.delete(id)
        continue
      }
      if (reaching.get(id) === direction) continue
      reaching.set(id, direction)
      if (direction && canCall(s.shunt)) ring(direction)
      if (!direction && !s.roomProof && onStep(p, pressMachine) && near(s, lever, 20) && (s.pressCycle == null || s.pressCycle === 1)) print(false)
    }
    if (phase !== s.shunt?.phase) {
      phase = s.shunt?.phase
      if (phase === 'boarding' || phase === 'arrived') sound('clunk', (phase === 'boarding') === (s.shunt.direction === 1) ? out : back, .7)
      dirty = true
    }
    if (s.seat?.wagon && s.shunt) {
      const pose = train.perch(slot)
      if (pose) {
        s.yaw += Math.atan2(Math.sin(pose.yaw - s.seat.yaw), Math.cos(pose.yaw - s.seat.yaw))
        Object.assign(s.seat, pose)
        s.x = pose.x
        s.z = pose.z
      }
      if (phase === 'arrived') {
        const exit = sidingLanding(s.shunt.direction, player, others, slot, s)
        if (exit) {
          s.seat.exit = exit
          changeSeat(player)
          if (s.shunt.direction === 1) bag.learn('granite-run')
        }
      }
      dirty = true
    }
    if (s.pressCycle != null && !near(s, lever, 20)) {
      s.pressCycle = undefined
      s.pressInk = s.roomProof = null
      printing = false
      dirty = true
    }
    if (s.pressCycle != null && s.pressCycle < 1) {
      const last = s.pressCycle
      s.pressCycle = Math.min(1, last + dt / 3.5)
      for (const beat of [.37, .56, .9]) {
        if (last < beat && s.pressCycle >= beat) sound(beat === .9 ? 'clink' : 'clunk', lever, .6)
      }
      if (s.pressCycle === 1 && printing) {
        if (!s.blankProof) s.roomProof = newProof(!!(bag.roomOrder || bag.roomPrint?.seen))
        if (bag.learn(s.blankProof ? 'blank-press' : 'day-press')) onProof?.()
      }
      dirty = true
    }
    if (s.roomProof) {
      // A player can read the waybill without stepping away from the wheel.
      const p = s.roomProof, wired = bag.knows('direct-line')
      const weight = bag.weighbill === 3 ? grams(s.discoveries) : null
      if (p.wired !== wired || p.counterweight !== weight) {
        p.wired = wired
        p.counterweight = weight
        dirty = true
      }
      if (advanceProof(s, dt, eye, others, reduced, wired, sound)) dirty = true
    }
    return dirty
  }
  return { target, use, step }
}
