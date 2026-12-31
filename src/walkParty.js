import { readGrip, writeGrip, writePress } from './gripPlan.js'
import { readNudge, readPlay, writeNudge, writePlay } from './ridePose.js'
import { readCycle, writeCycle } from './cyclePose.js'
import { canSet, sharedDial, validDial } from './dialPlan.js'
import { reach, strandKind } from './strandTools.js'
import { codeMark, crew, story } from './gameMode.js'
import { cleanWords, readName, writeName } from './names.js'
import { bounds } from './walk.js'
import { longestCut } from './powerCut.js'
import { baseLayers, bottomIds, jacketIds, summerTee, topIds } from './garments.js'
import { apparelIds, outlastsNight } from './apparel.js'
import { isHat } from './hats.js'
import { readHelmet } from './powerHousePlan.js'
import { readScreen } from './screenPlan.js'
import { sparkLife } from './snowPlay.js'
import { skies, periods, events } from './conditions.js'
import { partySize, roundPose as round } from './partyPlayers.js'
import { blastCooldown } from './quarry.js'
import { canPickUp, passes, readThing, writeThing } from './tossPlan.js'
import { greetings, palReach, signs } from './pals.js'
import { signalGrade } from './catSignal.js'
import { validTrail } from './tishkaCase.js'
import { readAid } from './aidTogether.js'
import { holds, readHeavy } from './heavyPlan.js'
import { readPoint, writePoint } from './pointing.js'
import { atBeacon, beaconAt, readBeacon } from './beacon.js'
import { readRocket, readDrop, readPlanted, writePlanted, withinReach } from './fireworks.js'
import { canIds, sprayReach } from './sprayPlan.js'
import { crackerIds } from './crackerPlan.js'
import { readCracker } from './crackers.js'
import { readCue } from './nearbySound.js'
import { pieId, squares } from './berryPie.js'
import { food, foodIds, isDevice, isDish, isRest, mealTime } from './foodPlan.js'
import { isSkewer } from './firePlan.js'
import { readLine, rodId, writeLine } from './fishPlan.js'
import { eatTime, readBur, readStick, readWorn, writeStick, writeWorn } from './forage.js'
import { findIds } from './foragePlan.js'
import { blowTime, puffs, readBlow } from './dandelion.js'
import { readFeed, strewRest } from './feedPlan.js'
import { soreness } from './remedy.js'
import { deckId } from './tapeList.js'
import { readDoor, readDoors } from './sharedDoors.js'
import { readCats } from './sharedCats.js'
import { doings, readUse, writeUse } from './busyPlan.js'
import { tired } from './climbPlay.js'
import { gearMark, readGear } from './walkGear.js'

// One invite per group. The server sees a random routing ID. The second
// half of the invite is checked over the data channel before sending a pose.
const ticket = /^K[12]-([a-f0-9]{32})-([a-f0-9]{32})$/
const nonce = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
export function invitation(text) {
  const code = text.trim().split('#together=').at(-1)
  const parts = ticket.exec(code)
  return parts && { code, id: 'kuz1-' + parts[1], key: parts[2] }
}
export function inviteText(base, code) {
  const url = new URL(base)
  if (!['https:', 'http:'].includes(url.protocol)) return code
  // Friends start in the language of whoever invites them, and can switch.
  url.search = url.searchParams.get('lang') === 'en' ? 'lang=en' : ''
  url.username = url.password = ''
  url.hash = 'together=' + code
  return url.href
}
// Send one number for the day and the two things left on this walker's mat.
// Even an empty plate belongs to a particular morning.
function breakfastMark(s) {
  if (!story() || !s.watch || s.tea?.placemat !== true) return
  const day = s.watch.day, left = s.tea.breakfast
  if (Number.isInteger(day) && day >= 1 && day <= 999999 && Number.isInteger(left) && left >= 0 && left <= 3)
    return day * 4 + left
}
const radioMark = s => story() && s.pack && s.receiver ? s.neural ? 'linked' : 'day' : undefined
// A hot drink protects against cold. Only the warmth travels, never the
// drink, its remaining duration or the rest of the player's condition.
const warmMark = s => story() && s.thermal?.drink === 'cold' && s.thermal.left > 0 ? 1 : undefined
function offerTarget(s) {
  if (s.offer === 'hand') return s.handTo ?? undefined
  if (s.offer === 'belay') return s.belayTo ?? undefined
  if (greetings.includes(s.offer)) return s.offerTo ?? undefined
}
// Discrete changes can be sent before rendering, even during a run.
// Continuous motion, fuse timers and spray distance keep to the usual pace of
// the steps. Compare crouching at the same threshold a partner sees on receipt.
export function poseActions() {
  let hand, stance, seat, using, pet, hurts, hat, helmet, packedHelmet, top, bottom, breakfast
  let gear, pack, receiver, torch, portions, warm, offer, offerTo, pumping, pushing
  return (s, player, item) => {
    const next = s.onShoulders ? 'shoulders' : s.swimming ? round(s.crouch) >= .55 ? 'dipped' : 'swimming' : player.climbing ? 'climbing' :
      s.jump > .03 ? 'jumping' : round(s.crouch) >= .55 ? 'crouched' : 'standing'
    const use = s.sparkler ? (s.reaching ? 'drawing' : s.sparkTime > 0 ? 'lit' : '') :
      s.cracker ? s.crackerLit > 0 : s.can ? !!s.spraying : s.lens ? !!s.binoculars :
      s.cast ? 'cast' : s.food === rodId ? s.line?.stage + s.line?.out : s.tapes ? 'tapes' : s.food ? s.roasting ? 'roasting' : s.mealAge < mealTime[food(s.food).way] :
      s.finds ? s.eating < eatTime || s.blowing < blowTime : false, sore = soreness(s)
    const visible = s.canvas ? 'coat' : s.top, mat = breakfastMark(s)
    const worn = gearMark(s), radio = radioMark(s), heat = warmMark(s), to = offerTarget(s)
    const changed = pumping !== s.seat?.play?.input || pushing !== s.nudge?.seq || gear !== worn || pack !== s.pack || receiver !== radio || torch !== s.flashlight || portions !== s.foodLeft || warm !== heat ||
      offer !== s.offer || offerTo !== to || item !== hand || next !== stance || seat !== s.seat || use !== using || pet !== s.petting || sore !== hurts ||
      hat !== s.hat || helmet !== s.helmet || packedHelmet !== s.packedHelmet || top !== visible || bottom !== s.bottom || mat !== breakfast
    offer = s.offer
    offerTo = to
    pumping = s.seat?.play?.input
    pushing = s.nudge?.seq
    gear = worn
    pack = s.pack
    receiver = radio
    warm = heat
    torch = s.flashlight
    portions = s.foodLeft
    breakfast = mat
    top = visible
    bottom = s.bottom
    hat = s.hat
    helmet = s.helmet
    packedHelmet = s.packedHelmet
    hurts = sore
    pet = s.petting
    hand = item
    stance = next
    seat = s.seat
    using = use
    return changed
  }
}

// What somebody does with both hands or holds out to a friend.
// Append new cuts without changing the numbers used by older friends.
// Everybody's own jacket takes the colour of their number. Only a jacket
// that has changed hands needs to be named.
const storyTops = [...topIds, baseLayers.top, summerTee.id, ...jacketIds]
const tops = storyTops.map(id => id === summerTee.id ? null : id)
const visibleTops = () => story() ? storyTops : tops
const visibleBottoms = [...bottomIds, baseLayers.bottom]
const ups = [...greetings, 'hand', 'belay', 'tied']
// What friends see in the hand. Nothing, while it is just being thrown.
const held = s => ({
  ...(s.lens && { lens: true, ...(s.binoculars && { looking: true }) }),
  ...(s.snowball && { snowball: true }),
  ...(s.apparel && { apparel: apparelIds.indexOf(s.apparel) }),
  ...(s.rocket && { rocket: true }),
  ...(s.sparkler && { sparkTime: round(s.sparkTime || 0), ...(s.reaching && { stroke: s.stroke }) }),
  ...(s.can && { can: canIds.indexOf(s.can), ...(s.spraying && { spray: round(s.spraying) }) }),
  ...(s.cracker && { cracker: crackerIds.indexOf(s.cracker), ...(s.crackerLit > 0 && { lit: true }) }),
  ...(s.finds && { finds: findIds.indexOf(s.finds), ...(s.burDry && { dry: true }), ...(s.eating < eatTime && { eating: true }),
    ...(s.finds === 'clocks' && { fluff: s.fluff, ...(s.blowing < blowTime && { blowing: true }) }) }),
  ...(s.food === rodId && s.line && { line: writeLine(s.line) }),
  ...(s.food && { food: foodIds.indexOf(s.food), left: s.foodLeft, ...(isSkewer(s.food) && { toast: Math.round(20 * (s.toasts?.[s.food] ?? 0)), ...(s.roasting && { roasting: true }) }), ...(s.mealAge < mealTime[food(s.food).way] && { eating: true, ...(s.mealMore && { more: true }) }), ...(s.food === deckId && s.tapes && { eating: true }) }),
})
// The map camera can move far away while the walker stays put. Refresh
// the outfit and actions that can change without taking another step.
export function dressPosition(step, s) {
  function set(key, value) {
    if (value !== undefined) step[key] = value
    else if (key in step) delete step[key]
  }
  const top = visibleTops().indexOf(s.top), bottom = visibleBottoms.indexOf(s.bottom)
  set('pack', s.pack ? true : undefined)
  set('g', gearMark(s) || undefined)
  set('watchTier', story() && (s.watchTier === 1 || s.watchTier === 2) ? s.watchTier : undefined)
  set('receiver', radioMark(s))
  set('w', warmMark(s))
  set('mapper', s.mapper ? true : undefined)
  set('dial', validDial(s.dial) ? s.dial : undefined)
  set('torch', s.flashlight ? true : undefined)
  // A raised hand can come down and a belay can end while the map stays open.
  set('up', s.offer || (s.tied ? 'tied' : undefined))
  set('upTo', offerTarget(s))
  // Retracting a line can also put a borrowed tool back in a pocket.
  // Show the item that came back into the hand at the original spot.
  if (s.mode !== 'walk' && (step.cast && !s.cast || step.line && s.line?.stage === 'ready')) {
    delete step.cast
    delete step.line
    delete step.food
    delete step.left
    Object.assign(step, held(s))
  }
  // The walker may start or stop hiding without leaving the map.
  set('hid', s.hid ? true : undefined)
  set('h', s.hid ? s.hideRound : undefined)
  // Only the visible garments travel, by their number on each rail.
  set('canvas', s.canvas ? true : undefined)
  set('top', !s.canvas && top >= 0 ? top : undefined)
  set('bottom', bottom >= 0 ? bottom : undefined)
  // Leaving it out keeps the original hat for this slot. Null means bareheaded.
  set('hat', s.hat === null || isHat(s.hat) ? s.hat : undefined)
  set('helmet', s.helmet || undefined)
  set('packedHelmet', !s.helmet && s.packedHelmet || undefined)
  return step
}

export function position(s, player) {
  const cycle = s.seat?.cycle, play = s.seat?.play
  // The last pose before getting off places the parked bike. Rounding a
  // wheel or a foot onto the next tread can make it impossible to push.
  const place = cycle?.parked ? n => n : round
  const b = breakfastMark(s)
  return dressPosition({
    x: place(s.x),
    z: place(s.z),
    // Off a seat, share the actual height of the soles in the snow.
    y: round(s.climb ? s.climb.y : s.seat && (s.ride || s.seat.snow || cycle || play) ? s.seat.y : player.surface(s.x, s.z) + s.jump + (s.snowLift || 0)),
    yaw: round(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw))),
    pitch: round(s.pitch),
    crouch: round(s.crouch),
    // Whoever is under the shower stands in the bath.
    ...(s.seat && !s.seat.tub && { seatYaw: place(Math.atan2(Math.sin(s.seat.yaw), Math.cos(s.seat.yaw))), ...(s.seat.lying && { lying: true }), ...(s.seat.den != null && { low: true }), ...(s.seat.snow && { sweep: round(s.sweep) }) }),
    // Whose sled they sit on. Their own has their own number. On a disc of
    // their own it is whoever they hold on to.
    ...(s.ride && s.seat && { ride: s.ride.at, ...(s.ride.disc && { disc: true }), ...(s.ride.lean && { lean: s.ride.lean }), ...(s.ride.heels && { heels: true }), ...(s.ride.pushing && { feet: true }) }),
    ...(cycle && { cycle: writeCycle(cycle) }),
    ...(play && { play: writePlay(play) }),
    ...(s.nudge && !s.seat && { nudge: writeNudge(s.nudge) }),
    ...(s.pull > .1 && { pull: Math.round(4 * s.pull) / 4 }),
    // Climbers and riders have their hands full.
    ...(s.fling < Infinity && s.finds !== 'burs' || s.climb || cycle || play ? {} : held(s)),
    ...(s.busy && { busy: s.busy }),
    ...(s.use && { use: writeUse(s.use) }),
    ...(story() && s.seat?.woken && s.seat.lying && { woken: true }),
    ...(s.cast && { cast: s.cast.map(round) }),
    ...(s.hold && { hold: s.hold }),
    ...(s.pc && { pc: s.pc }),
    ...(soreness(s) && { sore: soreness(s) }),
    ...(s.petting != null && { pet: s.petting }),
    ...(s.pot && { pot: foodIds.indexOf(s.pot.dish), ...(s.pot.ready && { ready: true }),
      ...(s.pot.dish === pieId && s.pot.ready && { pieces: s.pot.pieces }) }),
    ...(b && { b }),
    depth: round(s.immersion),
    upper: !!s.sunUpper,
    roof: player.onRoof,
    jumping: !s.onShoulders && s.jump > 0.03,
    ...(s.onShoulders && { onShoulders: true, carrier: s.carrier }),
    ...(s.flip && s.jump > 0.03 && { flip: round(s.flip) }),
    ...(player.sliding && { sliding: true }),
    swimming: !!s.swimming,
    climbing: player.climbing,
    // How far the bar is above the soles, and the way the body faces.
    ...(s.hang && { hang: [round(s.hang.y - player.surface(s.x, s.z) - s.jump), round(s.hang.yaw)] }),
    ...(s.climb && s.arms < tired && { weak: true }),
    ...(s.climb ? { grip: writeGrip(s.climb) } : s.press && { grip: writePress(s.press, { x: s.x, y: player.surface(s.x, s.z) + s.jump, z: s.z }) }),
  }, s)
}
// `short` ones leave out what is usual.
export function readPosition(raw, short, relayed = false) {
  // The mark takes at most 12 bytes. With "from 1 " a relayed step still fits in 440.
  if (typeof raw !== 'string' || raw.length > 432) return
  let p
  try {
    p = JSON.parse(raw)
  } catch {
    return
  }
  if (!p || typeof p !== 'object') return
  if (short || p.q === 1) p = { ...usual, ...p }
  const inside = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
  const marked = story() && Number.isInteger(p.b) && inside(p.b, 4, 3999999)
  if (!marked && raw.length > 420) return
  if (
    !inside(p.x, bounds.west, bounds.east) ||
    !inside(p.z, bounds.north, bounds.south) ||
    !inside(p.y, -50, 300) ||
    !inside(p.yaw, -3.142, 3.142) ||
    !inside(p.pitch, -1.6, 1.6) ||
    !inside(p.depth, 0, 1.001) ||
    !inside(p.crouch, 0, 0.68) ||
    (p.onShoulders !== undefined && (p.onShoulders !== true || p.jumping || p.swimming || p.climbing || p.seatYaw != null)) ||
    (p.flip !== undefined && (!inside(p.flip, 0, 1) || !p.jumping || p.swimming || p.climbing)) ||
    (p.seatYaw !== undefined && (!inside(p.seatYaw, -3.142, 3.142) || p.swimming || p.climbing || p.jumping)) ||
    !['upper', 'roof', 'jumping', 'swimming', 'climbing'].every((k) => typeof p[k] === 'boolean')
  )
    return
  const { x, y, z, yaw, pitch, crouch, depth, upper, roof, jumping, swimming, climbing } = p
  const pose = { x, y, z, yaw, pitch, crouch, depth, upper, roof, jumping, swimming, climbing }
  if (p.sliding === true) pose.sliding = true
  if (p.seatYaw !== undefined) {
    pose.seatYaw = p.seatYaw
    if (p.low === true) pose.low = true
    if (p.lying === true) {
      pose.lying = true
      if (story() && p.woken === true && p.sweep == null) pose.woken = true
      // Making a snow angel: how far the arms and legs are out.
      if (inside(p.sweep, 0, 1)) pose.sweep = p.sweep
    } else if (Number.isInteger(p.ride) && inside(p.ride, 0, partySize)) {
      pose.ride = p.ride
      if (p.disc === true) pose.disc = true
      if (p.lean === 1 || p.lean === -1) pose.lean = p.lean
      if (p.heels === true) pose.heels = true
      else if (p.feet === true) pose.feet = true
    } else if (p.cycle && !pose.low) {
      const cycle = readCycle(p.cycle)
      if (cycle) pose.cycle = cycle
    } else if (p.play && !pose.low) {
      const play = readPlay(p.play, pose)
      if (play) pose.play = play
    }
  } else if (p.nudge) {
    const push = readNudge(p.nudge, pose)
    if (push) pose.nudge = push
  }
  if (p.lens === true) {
    pose.lens = true
    if (p.looking === true) pose.looking = true
  }
  else if (p.snowball === true) pose.snowball = true
  else if (p.rocket === true) pose.rocket = true
  else if (Number.isInteger(p.can) && canIds[p.can]) {
    pose.can = canIds[p.can]
    if (inside(p.spray, .01, sprayReach)) {
      pose.spray = p.spray
      pose.reaching = true
    }
  } else if (Number.isInteger(p.cracker) && crackerIds[p.cracker]) {
    pose.cracker = crackerIds[p.cracker]
    if (p.lit === true) pose.lit = true
  } else if (Number.isInteger(p.finds) && findIds[p.finds]) {
    pose.finds = findIds[p.finds]
    if (p.dry === true) pose.dry = true
    if (p.eating === true) pose.eating = true
    if (Number.isInteger(p.fluff) && p.fluff >= 0 && p.fluff <= puffs) pose.fluff = p.fluff
    if (p.blowing === true) pose.blowing = true
  } else if (Number.isInteger(p.food) && foodIds[p.food] && Number.isInteger(p.left) && inside(p.left, 0, food(foodIds[p.food]).portions)) {
    pose.food = foodIds[p.food]
    pose.left = p.left
    if (isSkewer(pose.food)) {
      if (Number.isInteger(p.toast) && inside(p.toast, 0, 20)) pose.toast = p.toast
      if (p.roasting === true) pose.roasting = true
    }
    // What the rod is doing, and where the float is.
    if (pose.food === rodId) Object.assign(pose, readLine(p.line, pose))
    // Looking through cassettes, or else having a bite.
    if (p.eating === true && pose.food === deckId) pose.tapes = true
    else if (p.eating === true) {
      pose.eating = true
      if (p.more === true) pose.more = true
    }
  } else if (Number.isInteger(p.apparel) && apparelIds[p.apparel]) {
    pose.apparel = apparelIds[p.apparel]
  } else if (inside(p.sparkTime, 0, sparkLife)) {
    pose.sparkler = true
    pose.sparkTime = p.sparkTime
    if (p.sparkTime && Number.isInteger(p.stroke) && inside(p.stroke, 0, 255)) {
      pose.stroke = p.stroke
      pose.reaching = true
    }
  }
  // What they have on the cooker at home.
  if (Number.isInteger(p.pot) && foodIds[p.pot] && isDish(foodIds[p.pot])) {
    pose.pot = { dish: foodIds[p.pot], ready: p.ready === true }
    if (pose.pot.dish === pieId && pose.pot.ready && Number.isInteger(p.pieces) && p.pieces >= 1 && p.pieces <= squares)
      pose.pot.pieces = p.pieces
  }
  if (marked) {
    pose.breakfast = p.b % 4
    pose.breakfastDay = Math.floor(p.b / 4)
  }
  if (inside(p.pull, .1, 1)) pose.pull = p.pull
  if (Number.isInteger(p.pet) && inside(p.pet, 0, 40)) pose.pet = p.pet
  if (climbing && Array.isArray(p.hang) && p.hang.length === 2 && inside(p.hang[0], .5, 2.8) && inside(p.hang[1], -3.142, 3.142)) pose.hang = p.hang
  if (climbing && !pose.hang && readGrip(p.grip)) {
    pose.grip = p.grip
    if (p.weak === true) pose.weak = true
  }
  if (doings.includes(p.busy)) pose.busy = p.busy
  const use = readUse(p.use, pose)
  if (use) pose.use = use
  const kind = strandKind(pose.food)
  if (story() && kind && Array.isArray(p.cast) && p.cast.length === 5 && p.cast.every(Number.isFinite)) {
    const [x, y, z, progress, effect] = p.cast
    if (inside(progress, 0, 1) && (effect === -1 || kind === 'wire' && effect === -2 || inside(effect, 0, 1)) &&
        Math.hypot(x - p.x, y - p.y, z - p.z) <= reach[kind] + 6) pose.cast = p.cast
  }
  if (p.pack === true) pose.pack = true
  readGear(pose, p.g)
  if (story() && (p.watchTier === 1 || p.watchTier === 2)) pose.watchTier = p.watchTier
  if (story() && pose.pack && (p.receiver === 'day' || p.receiver === 'linked')) pose.receiver = p.receiver
  if (story() && p.w === 1) pose.warm = true
  if (p.mapper === true) pose.mapper = true
  if (validDial(p.dial)) pose.dial = p.dial
  if (ups.includes(p.up)) {
    // A malformed address must not turn into an open invitation.
    if ((greetings.includes(p.up) || p.up === 'belay' || p.up === 'hand') && p.upTo !== undefined) {
      if (Number.isInteger(p.upTo) && p.upTo >= 0 && p.upTo < partySize) {
        pose.up = p.up
        pose.upTo = p.upTo
      }
    } else pose.up = p.up
  }
  if (holds.includes(p.hold) && !p.swimming && !p.jumping) pose.hold = p.hold
  if (p.torch === true) pose.torch = true
  if (p.canvas === true) pose.canvas = true
  else if (Number.isInteger(p.top) && visibleTops()[p.top]) pose.top = visibleTops()[p.top]
  if (Number.isInteger(p.bottom) && visibleBottoms[p.bottom]) pose.bottom = visibleBottoms[p.bottom]
  if (p.hat === null || isHat(p.hat)) pose.hat = p.hat
  if (readHelmet(p.helmet)) pose.helmet = p.helmet
  else if (readHelmet(p.packedHelmet)) pose.packedHelmet = p.packedHelmet
  if (readScreen(p.pc)) pose.pc = p.pc
  if (p.hid === true) {
    pose.hid = true
    if (Number.isInteger(p.h) && inside(p.h, 1, 9999)) pose.hideRound = p.h
  }
  if ([1, 2, 3].includes(p.sore)) pose.sore = p.sore
  if (p.onShoulders) {
    pose.onShoulders = true
    if (Number.isInteger(p.carrier) && p.carrier >= 0 && p.carrier < partySize) pose.carrier = p.carrier
  }
  if (p.flip) pose.flip = p.flip
  if (relayed && Number.isSafeInteger(p.v) && p.v > 0) pose.v = p.v
  if (Number.isInteger(p.t) && inside(p.t, 0, 99999)) {
    pose.t = p.t
    if (Number.isInteger(p.o) && inside(p.o, 1, 65535)) pose.o = p.o
  }
  return pose
}
// When a step was taken, in milliseconds by the walker’s own clock. Friends draw it from that as
// evenly as it was walked. It is no part of the pose: who stands still says nothing new.
// Two actions in the same animation frame can arrive in either order.
// Only those extra changes need a tie breaker. Keep the actual frame time
// for interpolation, including when the page is no longer drawing.
const stamped = (pose, t, order, visit) => fitPose(t === undefined && !visit ? pose :
  pose.slice(0, -1) + (visit ? ',"v":' + visit : '') + (order ? ',"o":' + order : '') +
  (t === undefined ? '' : ',"t":' + t) + '}')
// Most steps are taken upright and on dry ground. Saying so would fill more than half of them.
const usual = { crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
const needless = new RegExp(`,"(${Object.keys(usual).join('|')})":(0|false)(?=[,}])`, 'g')
export const shorten = step => step.replace(needless, '')
// A full outfit, a held item and a shared action can overflow a reliable
// packet. Mark just those packets to restore the same defaults as a quick step.
export const fitPose = raw => raw.length <= 420 ? raw : shorten(raw).replace('{', '{"q":1,')
// Steps can overtake each other. Their clock starts anew every 100 seconds, so after a long rest, or
// after a cut that a link may survive for 75, it would take new ones for old.
const overtaken = (t, order, last, now) => !!last && now - last.at < 20000 &&
  (t === last.t ? order < last.order : (last.t - t + 100000) % 100000 < 20000)

// What a host passes on to the others: only what has been checked, but written the way it
// came. Otherwise they would not see what somebody holds.
export function passOn(raw, pose = readPosition(raw)) {
  if (!pose) return
  const sent = JSON.parse(raw), { fish, bend, floatX, floatZ, sparkler, reaching, t, o, breakfast, breakfastDay,
    tapes, gear, shoes, gloves, bareHands, socks, gaiters, padded, warm, hideRound, ...out } = pose
  const g = gearMark(pose)
  if (g) out.g = g
  if (tapes) out.eating = true
  if (breakfastDay) out.b = breakfastDay * 4 + breakfast
  if (warm) out.w = 1
  if (hideRound) out.h = hideRound
  for (const key of ['can', 'cracker', 'finds', 'food', 'apparel', 'line', 'use', 'cycle', 'play', 'nudge', 'top', 'bottom']) if (key in out) out[key] = sent[key]
  if (pose.pot) {
    out.pot = sent.pot
    if (pose.pot.ready) out.ready = true
    if (pose.pot.pieces) out.pieces = pose.pot.pieces
  }
  return JSON.stringify(out)
}

// Compare validated poses only. A continuous change in aim, position,
// crouch depth or a burning fuse must not consume the extra action packet.
const actionKeys = ['jumping', 'onShoulders', 'carrier', 'swimming', 'climbing', 'lying', 'woken', 'ride', 'heels', 'disc', 'lean',
  'lens', 'looking', 'snowball', 'rocket', 'can', 'cracker', 'lit', 'finds', 'food', 'apparel', 'line', 'fish',
  'eating', 'left', 'tapes', 'roasting', 'blowing', 'sparkler', 'reaching', 'pet', 'pack', 'receiver', 'watchTier', 'dial', 'up', 'upTo', 'hold', 'torch',
  'canvas', 'top', 'bottom', 'hat', 'helmet', 'packedHelmet', 'pc', 'hid', 'hideRound', 'sore', 'busy', 'breakfast', 'breakfastDay', 'warm']
function changedAction(a, b) {
  if (gearMark(a) !== gearMark(b)) return true
  // A sled turns under whoever sits on it, so only sitting down and getting up count.
  if (!!a.cast !== !!b.cast || a.cycle?.id !== b.cycle?.id || a.cycle?.push !== b.cycle?.push) return true
  if (a.play?.key !== b.play?.key || a.play?.seat !== b.play?.seat ||
      a.play?.input !== b.play?.input || a.nudge?.seq !== b.nudge?.seq) return true
  if ((a.crouch >= .55) !== (b.crouch >= .55) || !!a.sparkTime !== !!b.sparkTime || (a.seatYaw == null) !== (b.seatYaw == null)) return true
  for (const key of actionKeys) if (a[key] !== b[key]) return true
  return false
}

// Guests send just the settings they edited. The host merges them in arrival
// order and sends a complete snapshot, so concurrent edits to different
// controls survive and all browsers agree on the final result.
const settings = new Map([
  ['season', [0, 1, 2, 3]],
  ['weather', skies],
  ['timeOfDay', periods],
  ['event', events],
])
export function readConditionsMessage(text, full) {
  let changes
  try {
    changes = JSON.parse(text)
  } catch {
    return
  }
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return
  const keys = Object.keys(changes)
  // Older Friends builds send the three sky fields without an event.
  if (!keys.length || (full && !['season', 'weather', 'timeOfDay'].every(key => keys.includes(key)))) return
  if (keys.every(k => settings.get(k)?.includes(changes[k]) ||
    k === 'trials' && full && story() && Array.isArray(changes.trials) && changes.trials.length <= settings.size &&
    changes.trials.every(key => settings.has(key)))) return changes
}

const guestSlots = Array.from({ length: partySize - 1 }, (_, i) => i + 1)
// On the wire the host is always at place 0. When somebody else takes over the walk they move
// there, and everybody still keeps the number they are known by: one digit for each place.
const plain = [0, ...guestSlots].join('')
export const readFaces = text => typeof text === 'string' && [...text].sort().join('') === plain ? Array.from(text, Number) : undefined
export function succeeded(faces, next) {
  const after = [...faces]
  after[0] = faces[next]
  after[next] = faces[0]
  return after
}
// How long to keep trying an invite after a refresh or a dropped connection.
const patience = 90000
// How many times the lead has moved on. Whoever took over last keeps it.
export const readTerm = term => Number.isInteger(term) && term > 0 && term < 1e6 ? term : 0
const wayMarks = { direct: 'd', server: 's', searching: 'w' }
// How long after the last door the host repeats the whole row. Whoever moved
// one believes their own eyes for 1.2 s (sharedDoors.js), so not before that.
const settled = 1300
// The name each television of the flat has in a message.
const channels = { tv: 'study', lounge: 'lounge' }

// The two bags interpret the offer. The host checks the envelope, the
// players' identities and their reach without unpacking either bag.
function readHandoff(text, show) {
  if (typeof text !== 'string' || !text || text.length > (show ? 180 : 400) || /[\x00-\x1f]/.test(text)) return
  if (show) return { near: true }
  const [, what, token, body] = /^(ask|ready|send|done|no|cancel|check) ([0-9a-f]{16})(?: (.+))?$/.exec(text) ?? []
  if (!what || (what !== 'no' && !!body !== (what === 'ask'))) return
  // Once a bag has paid, the other one must be able to accept or reject
  // the delivery even if somebody has stepped away in the meantime.
  return { what, token, near: what === 'ask' || what === 'ready' }
}
const inReach = (a, b) => a && b && a.busy !== 'away' && b.busy !== 'away' &&
  Math.hypot(a.x - b.x, a.z - b.z) <= palReach && Math.abs(a.y - b.y) <= 1.1
const dawnMessage = (word, round) => 'dawn ' + word + (round ? ' #' + round : '')

// A short stall can deliver several throws in one frame. Only the host
// meters them. Allow up to four together if the sender spaced them out,
// charging each against the usual interval on the host's own clock.
function acceptShot(history, channel, { seed, at }, host, interval = 300) {
  const last = history.get(channel) ?? { recent: [], next: 0 }
  if (last.recent.some(q => q.seed === seed && (q.at === at || q.at === undefined || at === undefined))) return false
  if (host) {
    const now = Date.now(), gap = last.next - now
    // A shorter throw can hit first. Without both times, use arrival alone.
    const spaced = at !== undefined && last.at !== undefined && Math.abs(at - last.at) >= interval
    if (gap > 0 && (gap > 3 * interval || !spaced)) return false
    last.next = Math.max(now, last.next) + interval
    last.at = at
  }
  // A delayed copy can turn up after a newer launch from this same player.
  last.recent.push({ seed, at })
  if (last.recent.length > 8) last.recent.shift()
  history.set(channel, last)
  return true
}

// Guests only connect to the host. The host assigns slots, validates each
// message and relays it to the rest of the group without echoing the sender.
export function walkParty(game) {
  // A story lobby can find friends while the town is still being built.
  // Keep this peer and its authenticated seats when the game takes over.
  const { loadPeer, lobby: initialLobby } = game
  // An existing crew save can open its own waiting room after loading.
  // It uses the same seat reports, without deferring world messages.
  const seats = () => initialLobby?.open ? initialLobby : game.waitingLobby?.open ? game.waitingLobby : null
  // If the host disappears, wait this long before the lowest number
  // takes over, then a quarter as long again for each other friend.
  const { calm = 25000 } = game
  let { makePeer } = game
  let loading = !!initialLobby
  let room = null
  let dawnRound = 0
  // The number of whoever is at this place. Places are only for the wire.
  const number = place => room?.faces[place] ?? place
  // Solo drops stay with this world when hosting. Visiting another world
  // temporarily swaps in its ground items without merging inventories.
  const local = new Map(), capacity = 400
  let nextItem = 1
  // Rockets put down for a friend are only a place. Thrown things also say
  // what they are and how they flew.
  const readItem = text => /"k":/.test(text) ? readThing(text) : readDrop(text)
  const writeItem = item => item.k ? writeThing(item) : JSON.stringify({ x: item.x, y: item.y, z: item.z })
  function put(item) {
    if (item.to !== undefined && item.to !== number(0) && !room?.seen.has(item.to)) delete item.to
    if (local.size >= capacity) {
      // Broken glass and what is in the bins make room, then the oldest berries, burs and
      // snowballs, then food. Nothing else is swept away.
      const old = [...local].filter(([, item]) => canPickUp(item, nobody)), [stale] = old.find(([, i]) => i.g) ?? old.find(([, i]) => i.b !== undefined && isRest(i.k)) ?? old.find(([, i]) => findIds.includes(i.k) || i.k === 'snowball') ?? old.find(([, i]) => isRest(i.k)) ?? old.find(([, i]) => !isDevice(i.k) && foodIds.includes(i.k)) ?? []
      if (!stale) return false
      take(stale, nobody)
    }
    const id = nextItem++
    local.set(id, item)
    broadcast('item ' + id + ' ' + writeItem(item), 0, true)
    game.onItems?.(item)
    return true
  }
  // Everything on the ground of this player's own world, lying still, with a
  // sparkler partly burnt.
  function lying(items = local) {
    const list = []
    for (const [id, item] of items) {
      // A guest's negative IDs are throws the host has yet to confirm.
      if (id <= 0) continue
      const still = item.k ? { ...item, legs: null, to: canPickUp(item, nobody) ? undefined : item.to } : item
      if (item.k === 'sparklers') still.r = Math.max(0, item.r - (item.age ?? 0))
      list.push([id, writeItem(still)])
    }
    return list
  }
  function savedItem(text) {
    const item = typeof text === 'string' && text.length < 440 && readItem(text)
    if (item) delete item.to
    return item
  }
  // A refreshed guest may have to lead before the host comes back. Keep
  // this copy separate from both the private town and a new host's live list.
  function sharedGround(rows) {
    const items = new Map()
    for (const row of rows.slice(0, capacity)) {
      if (!Array.isArray(row) || row.length !== 2) continue
      const [id, text] = row
      if (!Number.isInteger(id) || id <= 0 || id >= 1e10 || items.has(id)) continue
      const item = savedItem(text)
      if (item) items.set(id, item)
    }
    return items
  }
  const nobody = 9
  function take(id, slot) {
    const item = local.get(id)
    // Both a guest's request and the host's own pickup go through here.
    // Handoffs address walker numbers, which can differ from wire slots.
    if (!item || slot !== nobody && !canPickUp(item, number(slot))) return
    local.delete(id)
    broadcast('taken ' + id + ' ' + slot, 0, true)
    if (!slot) game.onPickup?.(item)
    game.onItems?.()
    return true
  }
  // What has already happened here, such as a door that was opened, is `sure`
  // to be told, even if the connection has to mend first.
  function request(message, sure) {
    const link = room.links.get(0)
    if (!link?.ready || !(sure ? link.conn.open : canSend(link.conn))) return false
    // Send the current feet position first, even between regular pose ticks.
    sendPose(link, JSON.stringify(game.sample()), Date.now())
    link.conn.send(message)
    return true
  }
  const canSend = (link) => link.open && (link.dataChannel?.bufferedAmount ?? 0) <= 4096
  const time = () => game.clock && Math.round(game.clock()) % 100000
  // A hasty step may get lost, except for the first.
  function sendPose(link, message, now, hasty) {
    const frame = time()
    link.sentOrder = frame == null || frame !== link.stamp ? 0 : link.sentOrder + Number(message !== link.lastPose)
    link.stamp = frame
    const step = stamped(message, frame, link.sentOrder)
    link.unsure = hasty && link.lastPose !== undefined && !!link.conn.hurry?.(shorten(step))
    if (link.unsure) link.quickAt = now
    else link.conn.send(step)
    link.lastSend = now
    link.lastPose = message
  }
  // Explore puts back the hour but keeps the season, weather and holiday.
  // Tuesday's watch and dial choose the whole sky again at dawn.
  function acrossDawn(edits) {
    if (!edits || game.onWatch) return null
    const { timeOfDay, ...kept } = edits
    return Object.keys(kept).length ? kept : null
  }
  function sendSky(r, link) {
    if (link.sendConditions && game.conditions) {
      const { season, weather, timeOfDay, event } = game.conditions()
      // All guests see the same sky. Only the one who actually changed a
      // setting should record the experiment in their notebook.
      const sky = { season, weather, timeOfDay, event }
      if (story() && link.conn.metadata?.dialReceipts === true)
        sky.trials = Object.keys(link.trials ?? {}).filter(key => link.trials[key] === sky[key])
      link.trials = undefined
      link.conn.send('sky ' + JSON.stringify(sky))
      link.sendConditions = false
    } else if (!r.host && r.edits) {
      // A newly fitted part can take effect before the next movement tick.
      if (story()) sendPose(link, JSON.stringify(game.sample()), Date.now())
      link.conn.send('sky ' + JSON.stringify(r.edits))
      r.edits = null
    }
  }
  // Share menu edits before the next expensive redraw. Merge synchronous
  // edits and leave bursts and blocked connections to the regular tick.
  function queueSky(r) {
    if (r.skyQueued) return
    r.skyQueued = true
    queueMicrotask(() => {
      if (r !== room || !r.skyQueued) return
      for (const link of r.links.values()) {
        if (link.ready && link.lastPose && canSend(link.conn)) sendSky(r, link)
      }
    })
  }
  // The ground has positive IDs, unconfirmed throws have negative ones,
  // and only one rocket can be put down at a time. Keep these reservations
  // off the items that travel to other walkers or to a saved town.
  function reserve(r, id, item) {
    const release = game.onReserve?.(item)
    if (!release && item.asked === undefined && (id <= 0 || !story())) return
    // Earlier hosts say nothing when a pickup is out of reach.
    const timer = id > 0 && !r.links.get(0)?.pickups ? setTimeout(() => free(r, id), 1500) : null
    r.reserved.set(id, () => {
      clearTimeout(timer)
      release?.()
      // A confirmed pickup has already left the ground list. If the
      // request failed or expired, leave the item for an ordinary pickup.
      if (id > 0 && item.asked !== undefined && r.items.get(id) === item) {
        delete item.asked
        item.missed = true
      }
    })
  }
  function free(r, id) {
    r.reserved.get(id)?.()
    r.reserved.delete(id)
  }
  function freeAll(r) {
    for (const release of r.reserved.values()) release()
    r.reserved.clear()
  }
  // The host sweeps its ground at dawn. A guest may still be waiting
  // for a catch, throw or rocket from the night before. Clothes survive.
  // Leave the throw queue in order for the host's unnumbered refusals.
  const inFlight = (r, item) => r.items.get(-item.s - 1) === item
  function dawn() {
    const r = room
    if (!r || r.host) return
    if (r.placing) {
      r.oldPlacements++
      r.placing = false
      free(r, 0)
    }
    for (const [id, item] of r.items) {
      if (outlastsNight(item.k) || id > 0 && !r.reserved.has(id)) continue
      r.items.delete(id)
      free(r, id)
    }
  }
  function confirmThrow(item) {
    const done = item.confirmed
    delete item.confirmed
    done?.()
  }
  // Nobody answered for what had just left the hand.
  function giveBack(r) {
    freeAll(r)
    const { flying, placing } = r
    for (const lost of flying) if (inFlight(r, lost)) game.onReturn?.(lost)
    if (placing) game.onPickup?.({})
  }
  // Stop taking part. The connections are still there for a last word.
  function quit() {
    const r = room
    room = null
    if (!r) return
    freeAll(r)
    clearInterval(r.timer)
    clearTimeout(r.wait)
    // Whoever has not answered yet must not let me in any more.
    if (r.conn && !r.conn.open) r.conn.close()
    if (!r.host) return r
    // Alone again, my own number is the first one, and what lay in my own world comes back.
    for (const item of local.values()) {
      if (r.faces.includes(item.by)) item.by = r.faces.indexOf(item.by)
      delete item.to
    }
    for (const item of r.before ?? []) if (local.size < capacity) local.set(nextItem++, item)
    return r
  }
  function end(reason = 'idle', farewell = 'bye') {
    const r = quit()
    if (r) {
      // Over a link that still works, the host gets it before the farewell.
      if (r.links.get(0)?.conn.silent) giveBack(r)
      if (farewell) r.peer?.farewell?.(farewell)
      if (farewell) for (const { conn } of r.links.values()) if (conn.open) conn.send(farewell)
      r.peer?.destroy()
    }
    game.changed(reason, null)
  }
  // Who could lead the walk from here, the lowest number first, and those who are not looking or
  // cannot be heard just now last. Older pages, whose steps carry no time, would not know what to do.
  function heirs() {
    const late = link => (link.conn.way === 'searching') * 2 + /"busy":"away"/.test(link.step)
    return !room?.host ? [] : [...room.links.values()].filter(link => link.t !== undefined && link.conn.open)
      .sort((a, b) => late(a) - late(b) || number(a.id) - number(b.id))
  }
  // Ends the question below at once.
  let hurry
  // Leave the walk to a friend. First comes a question, to be sure that somebody hears it. Who
  // leads is said to everybody at once and only one time, or two of them would.
  function handOver() {
    const waiting = heirs()
    if (!waiting.length) return end()
    const r = quit()
    if (r.peer) r.peer.leaving = true
    let over = false, left, asked
    function finish(...words) {
      if (over) return
      over = true
      clearInterval(r.timer)
      for (const { conn } of r.links.values()) if (conn.open) for (const word of words) conn.send(word)
      // Then the invitation is free for whoever leads now.
      setTimeout(() => r.peer?.destroy(), 300)
    }
    function ask() {
      const next = asked = waiting.shift()
      if (!next) return finish('bye')
      left = waiting.length ? 15 : 40
      // Older pages only hear that they should wait.
      next.conn.on('data', text => text === 'lead' && finish('heir ' + next.id, 'wait'))
      next.conn.send('lead')
    }
    // The page closes before anybody has answered. A friend with a direct link still hears who
    // leads. Through a server only the words that are ready can be said, and then it is over.
    hurry = () => {
      if (over) return
      const next = [asked, ...waiting].find(({ conn }) => conn.open && (conn.way ?? 'direct') === 'direct')
      r.peer?.farewell?.(next ? 'wait' : 'bye')
      finish(...next ? ['heir ' + next.id, 'wait'] : ['bye'])
    }
    ask()
    // In small steps, so that a page that stutters still hears the answer first.
    r.timer = setInterval(() => --left || ask(), 100)
    game.changed('idle', null)
  }
  function broadcast(message, source = 0, reliable = false, except) {
    if (!room) return
    for (const link of room.links.values()) {
      if (link !== except && link.ready && (!source || link.id !== source) && (reliable ? link.conn.open : canSend(link.conn)))
        link.conn.send(source ? 'from ' + source + ' ' + message : message)
    }
  }
  function sendLobby(link, row, now) {
    const text = 'lobby ' + (loading ? '0 ' : '1 ') + row
    if (text !== link.lobby || !link.ready && now - link.lobbyAt >= 1800) {
      link.conn.send(text)
      link.lobby = text
      link.lobbyAt = now
    }
  }
  // A wave works before either friend has sent a pose. Only the host
  // attaches a seat number. The sender already saw their own wave.
  function waveInLobby(slot, source) {
    const lobby = seats()
    if (room?.state !== 'connected' || !lobby?.wave(slot)) return false
    for (const link of room.links.values()) {
      if (link === source || !canSend(link.conn)) continue
      // A new seat or edited name may still be waiting for the next
      // regular update. Send it first on the same ordered channel.
      sendLobby(link, lobby.row(), Date.now())
      link.conn.send(room.host ? 'lobby-wave ' + slot : 'lobby-wave')
    }
    return true
  }
  // Only the two walkers concerned need the exchange. A guest goes via
  // the host, who supplies the actual source just as for ordinary steps.
  function sendTo(text, to, source = 0, pose) {
    if (!room || to === number(room.slot)) return false
    const link = room.links.get(room.host ? room.faces.indexOf(to) : 0)
    if (!link?.ready || !link.conn.open) return false
    if (pose) {
      sendPose(link, JSON.stringify(pose), Date.now())
      if (!link.conn.open) return false
    }
    link.conn.send(source ? 'from ' + source + ' ' + text : text)
    return !!link.conn.open
  }
  // Only onlookers need the separate gesture. They never receive the
  // offer, its token or the receipt through the game message handler.
  function showOthers(text, to, source) {
    const data = 'show ' + to + ' ' + text
    let sent = false
    for (const { id, ready, conn } of room.links.values()) {
      if (!ready || id === source || number(id) === to || !conn.open) continue
      conn.send(source ? 'from ' + source + ' ' + data : data)
      sent ||= !!conn.open
    }
    if (source && to !== number(0)) game.onShowHandoff?.(text, number(source), to)
    return sent
  }
  function handoff(to, text, show = false) {
    if (room?.state !== 'connected' || !Number.isInteger(to) || !room.seenAt.has(to) || to === number(room.slot)) return false
    const note = readHandoff(text, show)
    if (!note || show && room.seenAt.size < 2) return false
    const pose = game.sample(), place = room.faces.indexOf(to)
    if (note.near) {
      const link = room.links.get(room.host ? place : 0)
      if (!link?.ready || !link.conn.open || link.conn.silent || room.ways?.includes(place + 'w')) return false
      if (!inReach(pose, room.seenAt.get(to))) return false
    }
    if (show && room.host) return showOthers(text, to, 0)
    const data = (show ? 'show ' : 'handoff ') + to + ' ' + text
    return sendTo(data, to, 0, pose)
  }
  // Pass the session a refresh interrupted to carry on with it.
  async function start(code, before) {
    // Somebody who takes over the walk, or gives it up to a friend, has not left it.
    if (!before?.along) end()
    const host = before ? before.host : !code
    const pass = invitation(code || codeMark() + nonce() + '-' + nonce())
    if (!pass) return end('invalid')
    const r = (room = { host, code: pass.code, slot: before?.slot ?? 0, me: before?.me ?? nonce(), links: new Map(), tvRequests: new Map(), lastTry: 0, tries: 0,
      faces: readFaces(before?.faces) ?? readFaces(plain), term: readTerm(before?.term), seen: new Set(), missing: new Set(), due: 0, ticked: Date.now(), waited: 0, asked: 0,
      // Somebody who had not joined yet still needs a place beside the host.
      back: !!before && (host || before.slot > 0), until: before ? Date.now() + patience : 0, ...before?.along })
    r.items = host ? local : new Map()
    r.reserved = new Map()
    if (!host && Array.isArray(before?.things)) r.things = sharedGround(before.things)
    r.flying = []
    r.oldPlacements = 0
    const active = () => room === r
    function status(kind) {
      if (!active() || r.state === kind) return
      r.state = kind
      game.changed(kind, host ? pass.code : null, r.gone)
    }
    status(before ? 'returning' : 'connecting')
    // Friends stay in sight while everybody finds each other again. Whoever does not turn up then
    // is gone after all.
    const seenAt = r.seenAt = new Map()
    function show(pose, first, place) {
      r.seen.add(number(place))
      seenAt.set(number(place), pose)
      r.missing.delete(number(place))
      game.receive(pose, first, number(place))
    }
    function hide(who) {
      for (const item of r.items.values()) if (item.to === who) delete item.to
      r.seen.delete(who)
      seenAt.delete(who)
      r.missing.delete(who)
      game.removed?.(who)
    }
    // Give up, unless this walk was already under way. Then try again shortly.
    function fail(reason) {
      if (Date.now() > r.until) return end(r.why || reason, false)
      const { peer } = r
      r.peer = r.conn = null
      r.links.clear()
      peer?.destroy()
      status('returning')
      clearTimeout(r.wait)
      r.wait = setTimeout(connect, Math.min(5000, 1200 + 600 * r.tries++))
    }

    // How each friend is connected. Guests only know their own way to the
    // host, so the host tells them about the others.
    r.ways = ''
    r.tellWays = tellWays
    function tellWays() {
      if (!active()) return
      const known = new Map()
      for (const { id, conn } of r.links.values()) known.set(id, { way: conn.way ?? 'direct', old: !!conn.old, page: conn.page })
      if (host) {
        r.ways = Array.from(known, ([id, { way, old }]) => id + (old ? 'o' : wayMarks[way])).join('')
        // Older pages have only one way and would not understand.
        for (const { ready, conn, standing } of r.links.values()) {
          if (!ready || !conn.lasting || standing.get('ways') === r.ways) continue
          conn.send('ways ' + r.ways)
          standing.set('ways', r.ways)
        }
      } else for (const [, id, mark] of r.ways.matchAll(/(\d)(.)/g)) {
        if (+id !== r.slot) known.set(+id, { way: Object.keys(wayMarks).find(way => wayMarks[way] === mark) ?? 'direct', old: mark === 'o' })
      }
      game.onWays?.(new Map(Array.from(known, ([id, about]) => [number(id), about])))
    }
    // A quick step may overtake both a departure and the next arrival.
    // Only relays of a reused slot need to identify its new occupant.
    const visits = new Map()
    const heard = link => Math.max(link.lastSeen, link.conn.heard ?? 0)
    function drop(link, reason = 'lost') {
      if (!active() || r.links.get(link.id) !== link) return
      r.links.delete(link.id)
      // Leave time for the last word to arrive.
      if (reason === 'replaced') setTimeout(() => link.conn.close(), 200)
      else link.conn.close()
      if (!host) {
        giveBack(r)
        if (reason === 'ended') return end(reason, false)
        // The host is refreshing the page, or the network is gone for a moment.
        Object.assign(r, { gone: reason, missing: new Set(r.seen), due: Infinity, back: true, until: Date.now() + patience, tries: 0, why: reason === 'lost' ? 'lost' : 'ended', items: new Map(), flying: [], placing: false,
          // What I would look after if nobody comes back, without what is in the hand again, and
          // how long nobody has been heard by now.
          things: link.ready ? new Map([...r.items].filter(([id]) => id > 0)) : r.things, waited: link.quiet ?? 0, asked: 0 })
        return fail(reason)
      }
      visits.set(link.id, (visits.get(link.id) ?? 0) + 1)
      seats()?.left(number(link.id))
      for (const { conn, sent, standing } of r.links.values()) {
        for (const topic of ['planted', 'worn', 'name']) standing.delete(topic + link.id)
        // A departure must precede any new occupant reusing this slot.
        if (sent.delete(link.id) && conn.open) conn.send('left ' + link.id)
      }
      hide(number(link.id))
      tellWays()
      if (!r.links.size) {
        r.started = Date.now()
        if (!r.peer.open) Object.assign(r, { until: r.started + patience, gone: 'lost' })
        status(r.peer.open ? 'waiting' : 'connecting')
      }
    }
    // The host leaves, and a friend carries on with the same invitation. Everybody goes to look
    // for them there and keeps their number.
    function succeed(next, link) {
      const faces = succeeded(r.faces, next), mine = next === r.slot
      game.onHeir?.(number(next), number(0), mine, ...r.shared ? [false, true] : [])
      hide(number(0))
      if (!mine) {
        r.faces = faces
        return drop(link, 'heir')
      }
      // What the host never answered did not happen.
      freeAll(r)
      if (r.placing) game.onPickup?.({})
      lead(next, faces, r.items, 700)
    }
    // Their world is now the one that everybody shares. My own waits until I am alone.
    function lead(next, faces, items, pause = 0) {
      const before = r.shared || crew ? [] : [...local.values()]
      local.clear()
      nextItem = Math.max(nextItem, ...Array.from(items.keys(), id => id + 1))
      for (const [id, item] of items) if (id > 0) local.set(id, item)
      // The outgoing host may already have stopped answering. Only
      // confirm a pending throw once it has a place in the shared town.
      for (const [id, item] of items) if (id < 0) {
        if (local.size >= capacity) game.onReturn?.(item)
        else {
          local.set(nextItem++, item)
          confirmThrow(item)
        }
      }
      const { peer } = quit()
      setTimeout(() => peer?.destroy(), 300)
      // Those who are about to come back find their places free.
      const kept = Array.from(r.ways.matchAll(/(\d)./g), ([, id]) => +id).filter(id => id !== next)
      start(pass.code, { host: true, slot: 0, me: r.me, faces: faces.join(''), term: r.term + 1,
        along: { shared: r.shared, gone: 'heir', pause, sure: true, before, kept, was: { slot: next, faces: r.faces.join(''), ways: r.ways }, seen: r.seen, missing: new Set(r.seen), due: Date.now() + 20000 } })
    }
    // The host has not come back, or I led this walk and nobody else does.
    function takeOver() {
      const next = r.slot
      if (next) {
        game.onHeir?.(number(next), number(0), true, ...r.shared ? [false, true] : [])
        hide(number(0))
        return lead(next, succeeded(r.faces, next), r.things ?? new Map())
      }
      quit().peer?.destroy()
      start(pass.code, { host: true, slot: 0, me: r.me, faces: r.faces.join(''), term: r.term,
        along: { gone: r.gone, sure: true, until: r.until, seen: r.seen, missing: new Set(r.seen), due: Date.now() + 20000 } })
    }
    // Somebody else leads this walk by now, or may. I look for them as one of the group.
    function stepBack(gone) {
      // What everybody shares was mine to keep only while I led, unless it is my own town.
      const { was } = r, things = was && new Map(local)
      if (was && !r.shared) local.clear()
      quit().peer?.destroy()
      start(pass.code, { host: false, slot: was?.slot ?? 0, me: r.me, faces: was?.faces ?? r.faces.join(''), term: r.term,
        along: { gone, back: true, shared: r.shared || !was, seen: r.seen, missing: new Set(r.seen), due: Infinity, ...(was && { things, ways: was.ways }),
          // The place is taken, but perhaps only by my own page from before. That shows soon.
          ...(gone === 'taken' && { waited: calm, until: r.until || Date.now() + patience }) } })
    }
    // A step goes on in the way it came. If the last one before a rest may have got lost, it comes
    // again, and goes on again.
    function relay(recipient, { id, step, t, order, hasty }) {
      const last = recipient.sent.get(id), now = Date.now()
      if (last?.step === step) {
        if (last.sure || hasty && now - last.at < 200) return
        // Confirm the last hop even if the sender's tab stopped ticking.
        hasty = false
      }
      const visit = recipient.conn.hurry && visits.get(id)
      const text = 'from ' + id + ' ' + stamped(step, t, order, visit)
      const sure = !hasty || !last || !recipient.conn.hurry?.(shorten(text))
      // Without a channel for steps every second one is enough, and pump sends the last.
      if (sure && hasty && last?.sure && now - last.at < 29) return
      if (sure) recipient.conn.send(text)
      recipient.sent.set(id, { step, sure, at: now })
    }
    function attach(conn, peer) {
      if (!active() || conn.serialization !== 'raw') return conn.close()
      let link, rejected = false, found = false
      const live = () => active() && r.peer === peer && (host || r.conn === conn)
      const timeout = setTimeout(() => conn.close(), conn.lasting ? 40000 : 15000)
      function reject(reason) {
        rejected = true
        if (conn.open) conn.send(reason)
        setTimeout(() => conn.close(), 200)
      }
      // A guest can become the host between any two messages. Deliver a
      // change and its payment together to whoever asked.
      // Older guests still get the broadcast followed by a separate yes.
      function answer(prefix, text, allowed, use) {
        let change
        const tell = conn.metadata?.deedReceipts === true ? row => { change = row } : undefined
        // Even across dawn a held pocket needs an explicit answer.
        const done = allowed && !link.sunrise && use?.(text, JSON.parse(link.pose), number(link.id), tell)
        if (done && change) {
          broadcast(prefix + change, 0, true, link)
          conn.send(prefix + 'yes ' + change)
        } else conn.send(prefix + (done ? 'yes' : 'no'))
        return done
      }
      const snowReceipts = conn.metadata?.snowReceipts === true && conn.metadata?.deedReceipts === true
      // A lasting link takes this along with its first greeting.
      if (!host && conn.lasting) conn.send('join ' + pass.key)
      conn.on('open', () => {
        if (!live()) return conn.close()
        if (!host && !conn.lasting) conn.send('join ' + pass.key)
      })
      conn.on('data', (data, hasty) => {
        if (!live() || rejected || !conn.open || typeof data !== 'string' || data.length > 440) return
        // Whatever comes past everything else can only be a step of somebody who has arrived.
        if (hasty && (!link?.ready || !/^(from \d )?\{/.test(data))) return
        if (!link) {
          let id = 0
          if (host) {
            if (data !== 'join ' + pass.key) return reject('invalid')
            // Somebody coming back takes over from their old connection, which
            // may not have been noticed to be gone, and keeps their number.
            // Its place is another one if somebody else leads by now.
            const { me, slot, face } = conn.metadata ?? {}
            const old = typeof me === 'string' && me.length === 32 && [...r.links.values()].find(l => l.me === me)
            if (old) {
              if (old.conn.open) old.conn.send('bye')
              drop(old, 'replaced')
            }
            id = [old?.id, r.faces.indexOf(face), slot, ...guestSlots.filter(n => !r.kept?.includes(n)), ...guestSlots].find(n => guestSlots.includes(n) && !r.links.has(n))
            if (!id) return reject('full')
            conn.send('welcome ' + id)
            // Whoever comes back may remember other numbers.
            if (slot || face != null || r.faces.join('') !== plain) conn.send('faces ' + r.faces.join(''))
            if (r.term) conn.send('term ' + r.term)
          } else {
            // A two-player host from an earlier Friends edition uses plain welcome.
            const slot = data === 'welcome' ? 1 : guestSlots.find(slot => data === 'welcome ' + slot)
            if (!slot) return end(data === 'full' ? 'full' : 'invalid', false)
            Object.assign(r, { slot, until: 0, why: null, due: Date.now() + 8000 })
          }
          clearTimeout(timeout)
          link = { id, conn, me: conn.metadata?.me, lastSeen: Date.now(), ready: false, sendConditions: host && !!game.conditions, sendTV: new Set(Object.keys(channels)), sent: new Map(), standing: new Map(), times: new Map() }
          r.links.set(id, link)
          conn.on('way', () => r.links.get(id) === link && tellWays())
          // A parcel is about to leave for a server. It takes the newest step along.
          conn.on('leaving', () => {
            if (r.links.get(id) !== link || !link.lastPose) return
            const message = JSON.stringify(game.sample())
            if (message !== link.lastPose) sendPose(link, message, Date.now())
          })
          status('connected')
          tellWays()
          // Tell a running host that its first sky and pose may be too
          // early, even if our town finishes before the next 40 ms tick.
          if (host || seats()) pump()
          return
        }
        if (r.links.get(link.id) !== link) return
        if (data === 'bye') return drop(link, 'ended')
        if (!host && data === 'wait') return drop(link, 'wait')
        // The host is about to leave and asks whether I am there to lead.
        if (!host && data === 'lead') return conn.send('lead')
        if (!host && data.startsWith('heir ')) {
          const next = guestSlots.find(slot => data === 'heir ' + slot)
          if (next) succeed(next, link)
          return
        }
        if (!host && data.startsWith('faces ')) {
          const faces = readFaces(data.slice(6)), left = number(0)
          if (faces) r.faces = faces
          // Somebody else has taken over while I was away. If it was my lead, my number is still mine.
          if (r.back && number(0) !== left) {
            game.onHeir?.(number(0), left, false, true)
            if (left !== number(r.slot)) hide(left)
          }
          tellWays()
          return
        }
        if (!host && data.startsWith('term ')) return void (r.term = readTerm(Number(data.slice(5))))
        if (data.startsWith('lobby-wave')) {
          if (host && data === 'lobby-wave') waveInLobby(number(link.id), link)
          if (!host && /^lobby-wave [0-3]$/.test(data)) {
            const slot = +data.at(-1)
            if (slot !== number(r.slot)) waveInLobby(slot, link)
          }
          return
        }
        // The invite and seat have already been checked. A guest can
        // announce only their own preparation, never another seat's.
        if (data.startsWith('lobby ')) {
          const preparing = data.startsWith('lobby 0 ')
          if (preparing ? link.ready : !data.startsWith('lobby 1 ')) return
          if (!link.ready) {
            link.lastSeen = Date.now()
            // The loading guest ignored our first snapshot, including
            // friends whose positions won't change until they move.
            if (host && preparing && !link.loading) {
              link.sendConditions = !!game.conditions
              link.sendTV = new Set(Object.keys(channels))
              link.sent.clear()
              delete link.lastPose
            }
            link.loading = preparing
          }
          seats()?.match(data.slice(8), number(link.id), !preparing)
          return
        }
        if (loading || link.loading) return
        // Ground items use a reliable ordered channel. Only the host
        // removes an ID, so simultaneous pickups have a single winner.
        if (host && link.ready && data.startsWith('drop ')) {
          const point = readDrop(data.slice(5))
          if (!link.sunrise && point && withinReach(point, JSON.parse(link.pose)) && put(point)) conn.send('placed')
          else conn.send('returned')
          return
        }
        // A thrown thing goes to the ground of the whole group. Whoever threw it
        // already sees it fly, and gets it back if there is no room.
        if (host && link.ready && data.startsWith('toss ')) {
          const item = readThing(data.slice(5)), pose = JSON.parse(link.pose), now = Date.now()
          link.tosses = Math.min(8, (link.tosses ?? 8) + (now - (link.tossed ?? now)) * .004)
          link.tossed = now
          const near = item && Math.hypot(item.x - pose.x, item.z - pose.z) < 160 && Math.abs(item.y - pose.y) < 60
          if (!near || link.sunrise && !outlastsNight(item.k) || link.tosses < 1 || !put({ ...item, by: number(link.id) })) conn.send('back')
          else link.tosses--
          return
        }
        // Something to do to a campfire. The host says whether it could be done.
        if (host && link.ready && data.startsWith('fire ')) {
          const now = Date.now()
          link.deeds = Math.min(8, (link.deeds ?? 8) + (now - (link.stoked ?? now)) * .005)
          link.stoked = now
          if (answer('fire ', data.slice(5), link.deeds >= 1, game.onFire)) link.deeds--
          return
        }
        // Tie a rope, or take one back.
        if (host && link.ready && data.startsWith('rope ')) {
          const now = Date.now()
          link.knots = Math.min(4, (link.knots ?? 4) + (now - (link.knotted ?? now)) * .001)
          link.knotted = now
          if (answer('rope ', data.slice(5), link.knots >= 1, game.onRope)) link.knots--
          return
        }
        // Something to do with the kettle, the teapot or a glass at the table. The
        // host does it for them, or lets it be.
        if (host && link.ready && data.startsWith('tea ')) {
          const now = Date.now()
          link.pours = Math.min(6, (link.pours ?? 6) + (now - (link.poured ?? now)) * .004)
          link.poured = now
          if (!link.sunrise && link.pours >= 1 && game.onTea?.(data.slice(4), JSON.parse(link.pose), number(link.id))) link.pours--
          else if (conn.metadata?.teaReceipts === true && data.startsWith('tea take ')) conn.send('tea no')
          return
        }
        // Things to use in the flat: the cassette player, the big cushions of the sofa and the taps.
        if (host && link.ready && data.startsWith('home ')) {
          const now = Date.now()
          link.played = Math.min(8, (link.played ?? 8) + (now - (link.playedAt ?? now)) * .005)
          link.playedAt = now
          const allowed = link.played >= 1 && (!link.sunrise || data.startsWith('home group '))
          if (snowReceipts && /^home snow (wear|bare) /.test(data)) {
            const use = (text, pose, slot, tell) => game.onHome?.('snow ' + text, pose, slot, tell)
            if (answer('home snow ', data.slice(10), allowed, use)) link.played--
          } else if (allowed && game.onHome?.(data.slice(5), JSON.parse(link.pose), number(link.id))) link.played--
          else if (data.startsWith('home bikes ')) link.sendBikes = true
          else if (data === 'home tape unfit') conn.send('home tape no')
          else if (/^home tape (?:fit|quick|swap) \d{1,2}$/.test(data)) conn.send('home tape no ' + data.slice(10))
          return
        }
        if (host && link.ready && /^take [1-9]\d{0,9}$/.test(data)) {
          const id = Number(data.slice(5))
          const item = local.get(id), pose = JSON.parse(link.pose)
          const near = withinReach(item, pose) || item?.k && item.age < item.time + 1 && passes(item, pose)
          if (near && take(id, link.id)) return
          if (conn.metadata?.pickups === true) conn.send('missed ' + id)
          return
        }
        if (!host && link.ready) {
          if (data === 'pickups') {
            link.pickups = true
            return
          }
          if (/^missed [1-9]\d{0,9}$/.test(data)) {
            free(r, Number(data.slice(7)))
            return
          }
          if (data === 'placed' || data === 'returned') {
            if (r.oldPlacements) {
              r.oldPlacements--
              return
            }
            if (!r.placing) return
            r.placing = false
            free(r, 0)
            if (data === 'returned') game.onPickup?.({})
            return
          }
          if (data.startsWith('fire ')) return void game.onFire?.(data.slice(5))
          if (data.startsWith('rope ')) return void game.onRope?.(data.slice(5))
          if (data.startsWith('tea ')) return void game.onTea?.(data.slice(4))
          if (data.startsWith('watch ')) return void game.onWatch?.(data.slice(6))
          if (data.startsWith('home ')) return void game.onHome?.(data.slice(5))
          if (data === 'back') {
            const lost = r.flying.shift()
            if (!lost || !inFlight(r, lost)) return
            free(r, -lost.s - 1)
            r.items.delete(-lost.s - 1)
            game.onReturn?.(lost)
            return
          }
          const item = /^item ([1-9]\d{0,9}) (.+)$/.exec(data)
          if (item) {
            const thing = readItem(item[2]), id = Number(item[1])
            if (!thing) return
            // My own throw is already in the air. It only gets its number.
            const mine = thing.k && thing.by === number(r.slot) && r.flying[0]?.s === thing.s && r.flying.shift()
            if (mine) {
              if (!inFlight(r, mine)) return
              r.items.delete(-mine.s - 1)
              free(r, -mine.s - 1)
              confirmThrow(mine)
            }
            // A pending throw has only a temporary ID. At the limit the host can
            // fill the last place first and send our throw back straight after.
            if (r.items.size < capacity || r.items.size - r.flying.filter(item => inFlight(r, item)).length < capacity) {
              r.items.set(id, mine || thing)
              game.onItems?.(mine ? undefined : thing)
            }
            return
          }
          const taken = /^taken ([1-9]\d{0,9}) (\d)$/.exec(data)
          const gone = taken && r.items.get(Number(taken[1]))
          if (gone) {
            r.items.delete(Number(taken[1]))
            free(r, Number(taken[1]))
            if (Number(taken[2]) === r.slot) game.onPickup?.(gone)
            game.onItems?.()
            return
          }
        }
        if (data.startsWith('sky ')) {
          if (!game.onConditions || (host && !link.ready)) return
          const message = readConditionsMessage(data.slice(4), !host)
          if (!message) return
          let { trials, ...changes } = message
          if (host && link.sunrise) changes = acrossDawn(changes)
          if (!changes) return
          if (host && story()) {
            const before = game.conditions?.()
            const level = sharedDial(before?.dial, [...r.links.values()].filter(other => other.ready))
            if (!Object.keys(changes).every(key => canSet(level, key))) {
              link.sendConditions = true
              queueSky(r)
              return
            }
            if (before && conn.metadata?.dialReceipts === true) for (const [key, value] of Object.entries(changes)) {
              if (before[key] !== value) (link.trials ??= {})[key] = value
            }
          }
          game.onConditions(changes, trials)
          if (host) {
            for (const recipient of r.links.values()) recipient.sendConditions = true
            queueSky(r)
          }
          return
        }

        // The host owns the clock. Only a power request can come from a guest.
        // Snapshots carry elapsed milliseconds, never a URL or a local file.
        const [, channel, power] = /^(tv|lounge) (on|off|\d{1,12})$/.exec(data) || []
        if (channel) {
          if (!game.onTV) return
          if (host) {
            if (!link.ready || (power !== 'on' && power !== 'off')) return
            const now = Date.now()
            link.sendTV.add(channel)
            if (!link.sunrise && now >= (link.nextTV ?? 0)) {
              link.nextTV = now + 300
              game.onTV(power === 'on' ? 0 : null, channels[channel])
              for (const recipient of r.links.values()) recipient.sendTV.add(channel)
            }
          } else if (power !== 'on') game.onTV(power === 'off' ? null : Number(power), channels[channel])
          return
        }

        // The host tells where the cats have got to.
        if (data.startsWith('cats ')) {
          const cats = !host && link.ready && readCats(data.slice(5))
          if (cats) game.onCats?.(cats)
          return
        }
        // Where the heavy things are: only the host says so.
        if (data.startsWith('heavy ')) {
          if (!host && link.ready && readHeavy(data.slice(6))) game.onHeavy?.(data.slice(6))
          return
        }
        // A friend in the snow asks, and the host tells everyone.
        if (data.startsWith('angel ')) {
          if (!link.ready) return
          const text = data.slice(6)
          if (!host) return void game.onAngel?.(text)
          const now = Date.now()
          link.sweeps = Math.min(16, (link.sweeps ?? 16) + (now - (link.swept ?? now)) * .012)
          link.swept = now
          if (link.sunrise || link.sweeps < 1 || !game.onAngel?.(text, JSON.parse(link.pose))) return
          link.sweeps--
          broadcast(data, 0, true)
          return
        }
        // A line in a notebook on a top goes the same way, though nobody signs often.
        if (data.startsWith('summit ')) {
          if (!link.ready) return
          const text = data.slice(7)
          if (!host) return void game.onSummit?.(text)
          const now = Date.now()
          link.signing = Math.min(4, (link.signing ?? 4) + (now - (link.signedAt ?? now)) / 5000)
          link.signedAt = now
          if (link.signing < 1 || !game.onSummit?.(text, JSON.parse(link.pose))) return
          link.signing--
          broadcast(data, 0, true)
          return
        }
        // Only the three physical clues travel. A host rebroadcasts a union
        // only when it grew, so two walkers cannot echo a find indefinitely.
        if (data.startsWith('trail ')) {
          const bits = data.length === 7 && Number(data[6])
          if (link.ready && validTrail(bits) && game.onTrail?.(bits) && host) broadcast('trail ' + game.trailNow(), 0, true)
          return
        }
        // Where somebody has been, for the map of the story. Friends who meet put theirs together.
        if (data.startsWith('walked ')) {
          if (!link.ready) return
          const text = data.slice(7), now = Date.now()
          link.maps = Math.min(200, (link.maps ?? 200) + (now - (link.mapped ?? now)) / 1000)
          link.mapped = now
          if (link.maps < 1) return
          link.maps--
          if (game.onWalked?.(text) && host) broadcast(data, 0, true)
          return
        }
        // A new morning for the whole town, see dawn.js. Friends ask for it, agree or refuse, and
        // the host says who asks, who would rather not, and when it comes.
        if (data.startsWith('dawn ')) {
          const [, word, who, round] = link.ready && /^dawn ([a-z]{2,4})(?: ([0-3]))?(?: #([1-9]\d{0,8}))?$/.exec(data) || []
          // The echo travels behind all of this guest's earlier actions
          // on the same ordered connection, even when dawn overtakes them.
          if (word === 'seen') {
            if (host && who === undefined && round && round === link.sunrise) {
              link.sunrise = undefined
              // The guest saw their own switches immediately. They need
              // the host's settings even if those never changed here.
              link.sendConditions = !!game.conditions
              link.sendTV = new Set(Object.keys(channels))
            }
            return
          }
          if (word === 'auto' || word === 'now') {
            if (!host && who === undefined) {
              // Cancel batched switches before acknowledging the morning.
              if (word === 'now' || game.onWatch) {
                r.tvRequests.clear()
                r.edits = acrossDawn(r.edits)
              }
              if (round) conn.send(dawnMessage('seen', round))
              if (word === 'auto' && !game.onWatch) return
              link.dawn = undefined
              game.onDawn?.(word)
            }
            return
          }
          if (!word || !(host ? ['ask', 'yes', 'no'] : ['ask', 'no', 'late', 'off']).includes(word)) return
          if (host) {
            // The previous answer may still be in flight when a new question
            // opens. Before seeing a number a guest can still ask or cancel
            // their own request, but cannot vote on somebody else's.
            const initiating = !round && (word === 'ask' || word === 'no' && link.asked)
            if (round !== link.dawn && !initiating) return
            const now = Date.now()
            link.wishes = Math.min(4, (link.wishes ?? 4) + (now - (link.wishedAt ?? now)) / 5000)
            link.wishedAt = now
            if (link.wishes < 1) return
            link.wishes--
          } else {
            if (round && (word !== 'ask' || who === undefined)) return
            link.dawn = round
          }
          game.onDawn?.(word, host ? number(link.id) : who === undefined ? undefined : +who)
          return
        }
        // The whole row of doors, some time after the last one moved.
        if (data.startsWith('doors ')) {
          const row = !host && link.ready && readDoors(data.slice(6))
          if (row) game.onDoors?.(row, !link.doors)
          if (row) link.doors = true
          return
        }

        // Only direct host messages can light the sky. Rate-limit even a
        // valid host and ignore late strikes after a change of weather.
        if (data.startsWith('bolt ')) {
          if (host || !link.ready || game.conditions?.().weather !== 'thunderstorm' || Date.now() < (r.nextBolt ?? 0)) return
          const parts = /^bolt (-?\d{1,4}) (-?\d{1,4}) (\d{1,10})$/.exec(data)
          if (!parts) return
          const [x, z, seed] = parts.slice(1).map(Number)
          if (seed > 0xffffffff || Math.abs(x) > 4000 || Math.abs(z) > 4000) return
          r.nextBolt = Date.now() + 3000
          game.onLightning?.({ x, z, seed })
          return
        }
        // The power fails for everybody at once: seconds to go, and since when. Zero brings it
        // back. Lamps must never flash because a host says so again and again.
        if (data.startsWith('dark ')) {
          const [, left, age] = !host && link.ready && /^dark (\d{1,3}) (\d{1,3})$/.exec(data) || []
          if (!left || +left > longestCut || (+left && Date.now() < (r.nextDark ?? 0))) return
          if (+left) r.nextDark = Date.now() + 15000
          game.onDark?.(+left, +age)
          return
        }
        if (data.startsWith('ways ')) {
          if (host || !/^ways (?:[1-9][dsow])*$/.test(data)) return
          r.ways = data.slice(5)
          tellWays()
          return
        }
        // Only the host can attribute a message to another player.
        let source = link.id
        if (!host && data.startsWith('left ')) {
          const departed = guestSlots.find(slot => data === 'left ' + slot)
          link.times.delete(departed)
          if (departed && departed !== r.slot) hide(number(departed))
          return
        }
        if (!host && data.startsWith('from ')) {
          source = guestSlots.find(slot => data.startsWith('from ' + slot + ' '))
          if (!source || source === r.slot) return
          data = data.slice(data.indexOf(' ', 5) + 1)
        }
        // All listeners compute their own distance and sound. The wire
        // carries only a one-shot cue, never a position or a phone code.
        if (data === 'blast') {
          if (!link.ready || Date.now() < (r.nextBlast ?? 0)) return
          r.nextBlast = Date.now() + blastCooldown * 1000
          if (host) broadcast('blast', source)
          game.onBlast?.()
          return
        }
        // A step can coincide with a bite. Limit bursts independently for
        // each walker, including guests arriving through the same host.
        if (data.startsWith('cue ')) {
          if (!link.ready) return
          const cue = readCue(data.slice(4))
          if (!cue) return
          const key = source + (cue.surface ? 'feet' : 'hands'), now = Date.now()
          link.cues ??= new Map()
          if (now < (link.cues.get(key) ?? 0)) return
          link.cues.set(key, now + (cue.surface ? 140 : 80))
          if (host) broadcast(data, source)
          game.onSound?.(cue, number(source))
          return
        }
        if (data.startsWith('aid ')) {
          const note = link.ready && story() && readAid(data)
          if (!note || note.to === number(source)) return
          if (host) {
            const now = Date.now()
            link.aidLeft = Math.min(6, (link.aidLeft ?? 6) + (now - (link.aidAt ?? now)) / 500)
            link.aidAt = now
            if (link.aidLeft < 1) return
            link.aidLeft--
            if (note.to !== number(0)) return sendTo(data, note.to, source)
          }
          if (note.to === number(r.slot)) game.onAid?.(note.what, number(source), note.token)
          return
        }
        if (data.startsWith('handoff ') || data.startsWith('show ')) {
          const [, kind, target, text] = /^(handoff|show) ([0-3]) (.+)$/.exec(data) ?? []
          const show = kind === 'show', to = +target, from = number(source)
          const note = link.ready && readHandoff(text, show)
          if (!note || from === to) return
          if (host) {
            const place = r.faces.indexOf(to), other = r.links.get(place)
            if (place && (!other?.ready || !other.conn.open)) {
              // They left after accepting but before we could pass it on.
              if (note.what === 'send') sendTo('handoff ' + from + ' no ' + note.token, from, place)
              return
            }
            if (note.near) {
              if (!link.pose || other?.conn.silent || !inReach(JSON.parse(link.pose), place ? seenAt.get(to) : game.sample())) return
              const now = Date.now()
              link.offers = Math.min(8, (link.offers ?? 8) + (now - (link.offeredAt ?? now)) / 250)
              link.offeredAt = now
              if (link.offers < 1) return
              link.offers--
            }
            if (show) return showOthers(text, to, source)
            if (place) {
              // The reliable action can overtake a pose waiting for the next relay tick.
              relay(other, { id: source, step: link.step, t: link.t, order: link.order, hasty: false })
              return sendTo(data, to, source)
            }
          }
          if (show) {
            if (to !== number(r.slot) && seenAt.has(from) && seenAt.has(to)) game.onShowHandoff?.(text, from, to)
          } else if (to === number(r.slot)) game.onHandoff?.(text, from)
          return
        }
        // Only the host sees to it that nobody does these too often. What it let
        // through may reach the others all at once, after a stall.
        // A whistle, a high five, a clink or a bur picked off a friend's coat.
        if (data.startsWith('sign ')) {
          const [, what, to, round] = link.ready && /^sign ([a-z]{3,7})(?: ([0-7])(?: ([1-9]\d{0,3}))?)?$/.exec(data) || [], now = Date.now()
          if (round && what !== 'found') return
          // Only a signal whistle addresses one of the eight street cats.
          if (signalGrade(what) ? to === undefined : !signs.includes(what) || +to >= partySize) return
          link.signs ??= new Map()
          if (host && now < (link.signs.get(source) ?? 0)) return
          link.signs.set(source, now + 120)
          if (host) broadcast(data, source, true)
          if (round) game.onSign?.(what, +to, number(source), +round)
          else game.onSign?.(what, to === undefined ? undefined : +to, number(source))
          return
        }
        if (data === 'wave') {
          if (link.ready && Date.now() >= (link.nextWave ?? 0)) {
            if (host) {
              link.nextWave = Date.now() + 500
              broadcast('wave', source)
            }
            game.onWave?.(number(source))
          }
          return
        }
        if (data.startsWith('door ')) {
          const door = link.ready && readDoor(data.slice(5))
          if (!door) return
          if (host) {
            const now = Date.now()
            link.turns = Math.min(12, (link.turns ?? 12) + (now - (link.turned ?? now)) * .006)
            link.turned = now
            r.doorsAt = now + settled
            // Too many at once: they get the host's row back.
            if (link.sunrise || link.turns < 1) return
            link.turns--
            broadcast(data, source, true)
          }
          game.onDoor?.(...door, number(source))
          return
        }
        if (data.startsWith('rally ')) {
          if (!link.ready || !r.seen.has(number(source))) return
          const at = readBeacon(data.slice(6))
          if (at === undefined || at && !atBeacon(at, seenAt.get(number(source)))) return
          if (host) {
            // Never trust a guest to specify the sender or a distant spot.
            if (at && Date.now() < link.nextMark) return
            if (!at && !link.marked) return
            link.marked = !!at
            if (at) {
              link.nextMark = Date.now() + 200
              // A fast step can be lost or still waiting for a relay tick.
              // Give every recipient the same checked pose before the mark.
              for (const other of r.links.values()) {
                if (other !== link && other.ready && other.conn.open)
                  relay(other, { id: source, step: link.step, t: link.t, order: link.order, hasty: false })
              }
            }
            broadcast('rally ' + (at ? JSON.stringify(at) : 'off'), source, true)
          }
          game.onBeacon?.(at, number(source))
          return
        }
        if (data.startsWith('point ')) {
          const at = link.ready && readPoint(data.slice(6))
          if (!at) return
          if (host) {
            link.points ??= new Map()
            const last = link.points.get(source), now = Date.now()
            // Allow one immediate stow per accepted laser, preserving the
            // cooldown for the next click and ignoring repeated stows.
            if (at.grade === 0) {
              if (!last?.laser) return
              last.laser = false
            } else {
              if (last && now < last.next) return
              link.points.set(source, { next: now + 60, laser: !!at.grade })
            }
          }
          if (host) broadcast('point ' + writePoint(at), source, true)
          game.onPoint?.(at, number(source))
          return
        }
        if (data.startsWith('rocket ')) {
          const shot = link.ready && readRocket(data.slice(7))
          if (!shot || (shot.celebration && source !== 0)) return
          // The host can launch a personal rocket while the town display runs.
          const channel = shot.celebration ? 'town' : source
          if (!acceptShot(link.rockets ??= new Map(), channel, shot, host)) return
          if (host) broadcast('rocket ' + JSON.stringify(shot), source, true)
          game.onRocket?.(shot, number(source))
          return
        }
        // Everything a player has planted. The host passes on the latest list.
        if (data.startsWith('planted ')) {
          const points = link.ready && readPlanted(data.slice(8))
          if (!points) return
          if (host) link.planted = writePlanted(points)
          game.onPlanted?.(points, number(source))
          return
        }
        // Burs on a player's own clothes, kept in the same way.
        if (data.startsWith('worn ')) {
          const burs = link.ready && readWorn(data.slice(5))
          if (!burs) return
          if (host) link.worn = writeWorn(burs)
          game.onWorn?.(burs, number(source))
          return
        }
        // What a player wants to be called.
        if (data.startsWith('name ')) {
          const name = link.ready ? readName(data.slice(5)) : undefined
          if (name === undefined) return
          if (host) link.name = writeName(name)
          game.onNamed?.(name, number(source))
          return
        }
        // A few words to everybody.
        if (data.startsWith('say ')) {
          const words = link.ready && cleanWords(data.slice(4))
          if (!words) return
          const now = Date.now()
          link.talk ??= new Map()
          const talk = link.talk.get(source) ?? { left: 4, at: now }
          talk.left = Math.min(4, talk.left + (now - talk.at) * .0007)
          talk.at = now
          link.talk.set(source, talk)
          if (talk.left < 1) return
          talk.left--
          if (host) broadcast('say ' + words, source, true)
          game.onSay?.(words, number(source))
          return
        }
        if (data.startsWith('bur ')) {
          const shot = link.ready && readBur(data.slice(4))
          if (!shot || !acceptShot(link.burs ??= new Map(), source, shot, host, 150)) return
          if (host) broadcast('bur ' + JSON.stringify(shot), source, true)
          game.onBur?.(shot, number(source))
          return
        }
        if (data.startsWith('blow ')) {
          const shot = link.ready && readBlow(data.slice(5))
          if (!shot || !acceptShot(link.blows ??= new Map(), source, shot, host, 600)) return
          if (host) broadcast('blow ' + JSON.stringify(shot), source, true)
          game.onBlow?.(shot, number(source))
          return
        }
        if (data.startsWith('feed ')) {
          const shot = link.ready && readFeed(data.slice(5))
          if (!shot || !acceptShot(link.feeds ??= new Map(), source, shot, host, strewRest)) return
          if (host) broadcast('feed ' + JSON.stringify(shot), source, true)
          game.onFeed?.(shot, number(source))
          return
        }
        // The thrower names whoever the bur caught on.
        if (data.startsWith('stick ')) {
          const hit = link.ready && readStick(data.slice(6))
          if (!hit || hit.to === number(source)) return
          // A hit carries the seed of its throw. Someone who joined during
          // the flight can still see the hit without having seen the throw.
          const flight = link.burs?.get(source)?.recent.find(q => q.seed === hit.seed)
          if (!acceptShot(link.sticks ??= new Map(), source, flight ?? hit, host, 150)) return
          if (host) broadcast('stick ' + data.slice(6), source, true)
          if (hit.to === number(r.slot)) game.onStick?.(hit, number(source))
          return
        }
        if (data.startsWith('cracker ')) {
          const shot = link.ready && readCracker(data.slice(8))
          if (!shot || !acceptShot(link.crackers ??= new Map(), source, shot, host)) return
          if (host) broadcast('cracker ' + JSON.stringify(shot), source, true)
          game.onCracker?.(shot, number(source))
          return
        }
        // The host collects everyone's paint and passes it on in order.
        if (data.startsWith('paint ')) {
          if (!link.ready) return
          const now = Date.now()
          link.paint = Math.min(240, (link.paint ?? 240) + (now - (link.painted ?? now)) * .06)
          link.painted = now
          if (link.paint < 1) return
          link.paint--
          game.onPaint?.(data.slice(6), link)
          return
        }
        // So does everybody's drawing on the map.
        if (data.startsWith('sketch ')) {
          if (!link.ready) return
          const now = Date.now()
          link.ink = Math.min(400, (link.ink ?? 400) + (now - (link.inked ?? now)) * .06)
          link.inked = now
          if (link.ink < 1) return
          link.ink--
          game.onSketch?.(data.slice(7), link, !host, number(link.id), number(r.slot))
          return
        }
        if (data.startsWith('throw ')) {
          const origin = link.ready && readPosition(data.slice(6))
          const { speed } = origin ? JSON.parse(data.slice(6)) : {}
          if (Number.isFinite(speed) && speed > 0 && speed <= 30) origin.speed = speed
          if (origin && !(host && Date.now() < link.throws?.get(source))) {
            link.throws ??= new Map()
            link.throws.set(source, Date.now() + 140)
            if (host) broadcast('throw ' + fitPose(passOn(data.slice(6), origin)), source, true)
            game.onThrow?.(origin, number(source))
          }
          return
        }
        const pose = readPosition(data, hasty, !host && source !== 0)
        if (!pose) return
        const last = link.times.get(source), visit = pose.v ?? 0
        // Only a reliable first step can introduce a new walker.
        if (hasty && last?.visit !== visit) return
        if (visit) delete pose.v
        const step = host && passOn(data, pose)
        // What they do is judged by where they were when they did it, which comes in order.
        if (host && !hasty) link.pose = step
        const now = Date.now(), order = pose.o ?? 0
        if (order) delete pose.o
        if (overtaken(pose.t, order, last, now)) return
        // Don't extend the ordering window on a paused frame's heartbeat.
        if (!last || last.t !== pose.t || last.order !== order || now - last.at >= 100000)
          link.times.set(source, { t: pose.t, order, visit, at: now })
        if (!host && source) return show(pose, false, source)
        link.lastSeen = Date.now()
        const first = !link.ready
        link.ready = true
        if (!host && first) r.things = null
        if (host) {
          Object.assign(link, { step, t: pose.t, order, hasty, dial: pose.dial })
          // A guest has already waited for its own movement tick. Forward
          // the first change in this interval without waiting a second time.
          // If a step was followed by a jump or hand change, relay it too.
          // Further bursts, slow receivers and sky changes go through pump,
          // which a hidden page cannot count on.
          // Hasty steps come with every frame, and none of them waits.
          if (globalThis.document?.hidden || (hasty ? link.passed++ < 4 : !link.forwarded || (!link.relayedAction && changedAction(link.forwarded, pose)))) {
            link.relayedAction = !!link.forwarded
            link.forwarded = pose
            for (const other of r.links.values()) {
              if (other !== link && other.ready && !other.sendConditions && canSend(other.conn))
                relay(other, link)
            }
          }
        }
        if (first && host) {
          if (conn.metadata?.pickups === true) conn.send('pickups')
          for (const [id, text] of lying()) conn.send('item ' + id + ' ' + text)
          for (const news of game.fireNews?.() ?? []) conn.send('fire ' + news)
          for (const text of game.angelNews?.() ?? []) conn.send('angel ' + text)
          for (const text of game.summitNews?.() ?? []) conn.send('summit ' + text)
          for (const text of game.ropeNews?.() ?? []) conn.send('rope ' + text)
          for (const text of game.walkedNews?.() ?? []) conn.send('walked ' + text)
          if (game.trailNow?.()) conn.send('trail ' + game.trailNow())
          if (game.doorsNow) conn.send('doors ' + game.doorsNow())
          if (game.teaNow) conn.send((conn.metadata?.teaReceipts === true ? 'tea all ' : 'tea ') + game.teaNow())
          sendWatch(link, Date.now())
          for (const text of game.homeNow?.() ?? []) {
            const row = snowReceipts && text.startsWith('snow ') ? 'snow all ' + text.slice(5) : text
            conn.send('home ' + row)
          }
          tellWays()
        }
        show(pose, !host && first && !r.back, source)
        // The clock of a hidden page is late, but its friends play on. Their
        // steps drive it instead.
        if (host ? link.lastSeen - r.pumped > 60 : first) pump(1)
      })
      function closed() {
        clearTimeout(timeout)
        if (!live()) return
        if (link) drop(link)
        else if (!host) fail(conn.why ?? (found ? 'direct' : 'lost'))
      }
      // Both sides know each other’s addresses. Only the networks between can stop them.
      conn.on('iceStateChanged', () => { found = true })
      conn.on('error', closed)
      conn.on('close', closed)
    }

    // A new arrival hears the time before the ready check. Slow links skip
    // straight to the current second, including after a change of host.
    function sendWatch(link, now) {
      if (!game.watchNow || now < link.nextWatch) return
      const row = game.watchNow()
      if (row === link.watch) return
      link.conn.send('watch ' + row)
      link.watch = row
      link.nextWatch = now + 1000
    }

    // Each connection retains its own last snapshot. A slow receiver catches
    // up with the latest poses without delaying the other two guests.
    function pump(paintLimit = 0) {
      if (!active()) return
      const now = (r.pumped = Date.now())
      let message
      // Only time in which the page was awake counts. One that nobody looks at counts slowly, so
      // whoever is there comes first.
      const step = Math.min(500, now - r.ticked)
      if (r.until) r.until += now - r.ticked - step
      r.ticked = now
      // A page that was refreshed meanwhile waits like the others.
      if (!host && game.clock && r.back && r.state === 'returning') {
        r.waited += step
        // Asked in vain over a connection that works, or else it may be me who is cut off. Before a
        // server lets me in, the host may be there and only out of reach.
        const servers = r.peer?.line?.list ?? []
        if (r.peer?.friend || r.peer?.disconnected) r.asked = 0
        else if (r.peer?.open) r.asked += servers.some(s => s.open) || servers.every(s => s.down && !s.slow()) ? step : step / 3
        const mine = number(r.slot), before = [...r.seen].filter(n => n !== number(0) && n < mine).length / 4
        if (r.waited > calm * (1 + before) && r.asked > calm * (1 / 3 + before)) return takeOver()
      }
      if (r.missing.size && now > r.due) r.missing.forEach(hide)
      // Rockets left standing are sent when they change, and to late joiners.
      const own = writePlanted(game.planted?.() ?? [])
      if (host && r.doorsAt && now > r.doorsAt) {
        r.doorsAt = 0
        broadcast('doors ' + game.doorsNow(), 0, true)
      }
      const clothes = writeWorn(game.worn?.() ?? []), called = writeName(game.named?.())
      const reach = host || r.peer?.line?.list.some(s => s.open)
      const lobby = seats()
      function stand(link, id, list, topic) {
        if (!list || (link.standing.get(topic + id) ?? '[]') === list) return
        link.conn.send((id === r.slot ? '' : 'from ' + id + ' ') + topic + ' ' + list)
        link.standing.set(topic + id, list)
      }
      for (const link of r.links.values()) {
        link.forwarded = null
        link.passed = 0
        link.earlyAction = false
        const last = heard(link)
        // Nobody can be heard while my own way to the servers is gone.
        link.quiet = last === link.last ? link.quiet + (reach ? step : 0) : 0
        link.last = last
        const deserted = !host && reach && game.clock && link.conn.lasting && link.quiet > calm * 1.4
        if (deserted || now - last > (link.conn.lasting ? link.conn.patience : link.ready ? 35000 : 15000)) {
          drop(link)
          continue
        }
        const { conn } = link
        if (!canSend(conn)) continue
        // Small, ordered updates also keep the invitation alive during
        // a slow download. The regular first pose still starts world sync.
        if ((lobby || link.loading) && !(now < link.nextLobby)) {
          link.nextLobby = now + 150
          sendLobby(link, lobby ? lobby.row() : host ? 'playing' : '', now)
        }
        if (loading || link.loading || !host && !link.ready) continue
        if (host) sendSky(r, link)
        // A guest gets off before hearing back. After a refused handover
        // or a burst of parking requests, send just the latest positions.
        if (host && link.sendBikes) {
          link.sendBikes = false
          const bikes = game.homeNow?.().find(row => row.startsWith('bikes '))
          if (bikes) conn.send('home ' + bikes)
        }
        if (host && game.tvTime && (link.sendTV.size || now >= link.nextSync)) {
          for (const [channel, set] of Object.entries(channels)) {
            const elapsed = game.tvTime(set)
            if (link.sendTV.has(channel) || elapsed !== null) conn.send(channel + ' ' + (elapsed === null ? 'off' : Math.floor(elapsed)))
          }
          link.nextSync = now + 15000
          link.sendTV.clear()
        } else if (!host) {
          for (const [channel, on] of r.tvRequests) conn.send(channel + (on ? ' on' : ' off'))
          r.tvRequests.clear()
        }
        // Existing guests arrive before the initial host pose so the new
        // walker can avoid their positions when choosing a spawn.
        if (host) {
          for (const other of r.links.values()) {
            const { id, planted, worn, name } = other
            if (id === link.id || !other.step) continue
            relay(link, other)
            // A new guest ignores these until the host's own pose has arrived.
            if (link.ready) {
              stand(link, id, planted, 'planted')
              stand(link, id, worn, 'worn')
              stand(link, id, name, 'name')
            }
          }
        }
        if (!message) {
          const pose = game.sample()
          if (!pose) continue
          message = JSON.stringify(pose)
        }

        // Steps leave with the frame that made them. This is for pages that draw too seldom, and
        // for the last step, in case it got lost.
        // Between two pictures of a slow page nobody has stopped or moved on, only turned perhaps.
        const same = link.stamp !== undefined && time() === link.stamp
        const repeat = link.unsure ? same ? 200 : 100 : 1900
        if (message === link.lastPose ? now - link.lastSend >= repeat : !(now - link.stepped < 36)) {
          sendPose(link, message, now)
          if (!same) link.stepped = now
        }
        if (host && link.ready && !link.toldDark) {
          link.toldDark = true
          // A host who came back has power again, even if it was dark before.
          if (game.darkness) conn.send('dark ' + (game.darkness() ?? [0, 0]).join(' '))
        }
        if (link.ready) {
          stand(link, r.slot, own, 'planted')
          stand(link, r.slot, clothes, 'worn')
          stand(link, r.slot, called, 'name')
          if (host) {
            sendWatch(link, now)
            stand(link, r.slot, game.heavyNow?.(), 'heavy')
          } else if (!link.toldWalked && link.lastPose) {
            link.toldWalked = true
            for (const text of game.walkedNews?.() ?? []) conn.send('walked ' + text)
            if (game.trailNow?.()) conn.send('trail ' + game.trailNow())
          }
        }
        // Late joiners get the older strokes first, a few packets at a time.
        for (let i = 0; i < paintLimit && link.ready && game.nextPaint && canSend(conn); i++) {
          // A host who refreshed the page gets everybody’s paint back.
          const strokes = game.nextPaint(link, !host && !r.back)
          if (!strokes) break
          conn.send('paint ' + strokes)
        }
        for (let i = 0; i < paintLimit && link.ready && game.nextSketch && canSend(conn); i++) {
          const lines = game.nextSketch(link, !host, number(r.slot))
          if (!lines) break
          conn.send('sketch ' + lines)
        }
        // The host needs our first pose before it can accept edits.
        if (!host) sendSky(r, link)
      }
      const { peer } = r
      if (!active() || !peer) return
      if (!r.links.size && ['connecting', 'returning'].includes(r.state) && now - r.started > 24000) return fail('offline')
      if (r.state === 'returning' && now > r.until) return fail('expired')
      // The host may not be back yet, and nobody says so. Knock until they answer.
      // Lasting links do that themselves.
      if (r.state === 'returning' && r.conn && !r.conn.lasting && peer.open && now - r.started > 2000 && !r.conn.peerConnection?.remoteDescription) dial(peer)
      if (peer.disconnected && !peer.destroyed && now - r.lastTry > 4000) {
        r.lastTry = now
        try {
          peer.reconnect()
        } catch {
          if (!r.links.size) fail('offline')
        }
      }
    }
    function dial(peer) {
      const old = r.conn
      r.started = Date.now()
      // Says who is coming back. The invite itself is checked afterwards.
      r.conn = peer.connect(pass.id, { serialization: 'raw', reliable: true, metadata: { me: r.me, slot: r.slot,
        deedReceipts: true, snowReceipts: true, teaReceipts: true, pickups: true, dawnRounds: true, dawnAck: true, dialReceipts: story(),
        ...(r.back && { face: number(r.slot) }) } })
      old?.close()
      attach(r.conn, peer)
    }
    async function connect() {
      let peer
      try {
        if (!makePeer) makePeer = await loadPeer()
        if (!active()) return
        r.started = Date.now()
        peer = r.peer = makePeer(host ? pass.id : 'guest-' + nonce(), pass, { term: r.term, who: number(0), sure: !!r.sure })
      } catch {
        if (active()) fail('offline')
        return
      }
      const live = () => active() && r.peer === peer
      peer.on('open', () => {
        if (!live() || r.links.size) return
        if (host) {
          r.until = 0
          status('waiting')
        } else if (!r.conn) dial(peer)
      })
      peer.on('connection', (conn) => (host && live() ? attach(conn, peer) : conn.close()))
      peer.on('call', (call) => call.close())
      peer.on('old', () => live() && game.onOld?.())
      peer.on('error', (err) => {
        if (!live() || r.links.size) return
        if (host && err.type === 'network' && r.state === 'waiting') return
        if (err.type === 'peer-unavailable' && r.state === 'returning') return
        // I led this walk, and the place of the host is taken. Perhaps by a friend.
        if (host && (before || r.until) && game.clock && err.type === 'unavailable-id') return stepBack('taken')
        fail(err.type === 'peer-unavailable' ? 'expired' : 'offline')
      })
      peer.on('taken', () => live() && host && game.clock && [...r.links.values()].every(l => l.conn.way === 'searching') && stepBack('taken'))
      // Somebody took over after me, or at the same moment.
      peer.on('rival', () => live() && host && stepBack('led'))
      peer.on('disconnected', () => {
        if (!live() || r.links.size || ['connecting', 'returning'].includes(r.state)) return
        r.started = Date.now()
        r.until = r.started + patience
        r.gone = 'lost'
        status('connecting')
      })
      peer.on('close', () => {
        if (!live()) return
        const [link] = r.links.values()
        if (link && !host) drop(link)
        else fail('lost')
      })
    }
    // Whoever moves sends 30 or 60 steps a second, see moved(). Still players only send the existing heartbeat.
    // Spread the existing three paint packets per 80 ms over two ticks.
    // Handshakes can flush poses without advancing the paint queue.
    let paintBatch = 1
    r.timer = setInterval(() => {
      r.skyQueued = false
      paintBatch = 3 - paintBatch
      pump(paintBatch)
    }, 40)
    // The one who leaves is still telling the others.
    if (r.pause) r.wait = setTimeout(connect, r.pause)
    else await connect()
  }
  return {
    start,
    enter(hooks) {
      if (!loading) return
      game = hooks
      loading = false
      if (!room) return
      for (const link of room.links.values()) {
        link.sendConditions = room.host && !!game.conditions
        link.nextLobby = 0
      }
      game.changed(room.state, room.host ? room.code : null, room.gone)
      room.tellWays()
    },
    leave: () => end(),
    handOver,
    // Whoever would lead if the host left now, by number.
    get heir() {
      const [next] = heirs()
      return next && number(next.id)
    },
    // The page is closing. It may only be a refresh, so the group waits for
    // the host a little while.
    pause() {
      hurry?.()
      end('idle', room?.host ? 'wait' : 'bye')
    },
    get session() {
      if (!room) return room
      const faces = room.faces.join('')
      const shared = !room.host && (room.links.get(0)?.ready ? room.items : room.things)
      const things = shared?.size && lying(shared)
      return { code: room.code, ...(things?.length && { things }), host: room.host, slot: room.slot, me: room.me, ...(faces !== plain && { faces }), ...(room.term && { term: room.term }) }
    },
    // Called in every frame of a walk. Every second one goes out at 60 Hz, and one
    // discrete action in between. A step must not use up the action slot.
    // Where steps have a channel of their own they are light, and every one goes out.
    // Friends show each step when the next one is there, so they see it that much sooner.
    moved(action = false) {
      if (!room || room.edits) return
      let message, now = Date.now()
      for (const link of room.links.values()) {
        // One reliable update mid-run should not cost the next fast frame.
        const cadence = now - link.quickAt < 40 ? 12 : 29
        if ((action ? link.earlyAction : now - link.stepped < cadence) || !link.ready || link.sendConditions || !canSend(link.conn)) continue
        if (!message) {
          const pose = game.sample()
          if (!pose) return
          message = JSON.stringify(pose)
        }
        if (message !== link.lastPose) {
          link.earlyAction = action
          if (!action) link.stepped = now
          sendPose(link, message, now, true)
        }
      }
    },
    changeCondition(key, value) {
      if (!room?.links.size || !settings.get(key)?.includes(value)) return
      if (room.host) {
        for (const link of room.links.values()) link.sendConditions = true
      } else if (room.links.get(0)?.ready) room.edits = { ...room.edits, [key]: value }
      queueSky(room)
    },
    switchTV(on, set = 'study') {
      if (!room?.links.size) return
      const channel = Object.keys(channels).find(key => channels[key] === set)
      if (room.host) {
        for (const link of room.links.values()) link.sendTV.add(channel)
      } else if (room.links.get(0)?.ready) room.tvRequests.set(channel, on)
    },
    throwSnowball(aim) {
      if (!room?.links.size) return
      const origin = { ...game.sample(), ...(aim && { yaw: round(aim.yaw), pitch: round(aim.pitch), speed: round(aim.speed) }) }
      broadcast('throw ' + fitPose(JSON.stringify(origin)), 0, true)
    },
    point(at) {
      if (room?.links.size) broadcast('point ' + writePoint(at), 0, true)
    },
    trail(bits) {
      if (validTrail(bits)) broadcast('trail ' + bits, 0, true)
    },
    beacon(mark) {
      if (!room) return false
      const at = mark === null ? null : beaconAt(mark), now = Date.now()
      if (at === undefined || at && now < room.nextMark) return false
      const pose = at && game.sample()
      if (at && !atBeacon(at, pose)) return false
      let sent = false
      for (const link of room.links.values()) if (link.ready && link.conn.open) {
        // A movement update on the fast channel may still be in flight.
        // Put the current step and the invitation in order on the reliable one.
        if (at) sendPose(link, JSON.stringify(pose), now, false)
        link.conn.send('rally ' + (at ? JSON.stringify(at) : 'off'))
        sent = true
      }
      if (sent && at) room.nextMark = now + 250
      return sent
    },
    launchRocket(shot) {
      if (room?.links.size) broadcast('rocket ' + JSON.stringify(shot), 0, true)
    },
    throwCracker(shot) {
      if (room?.links.size) broadcast('cracker ' + JSON.stringify(shot), 0, true)
    },
    throwBur(shot) {
      if (room?.links.size) broadcast('bur ' + JSON.stringify(shot), 0, true)
    },
    blowSeeds(shot) {
      if (room?.links.size) broadcast('blow ' + JSON.stringify(shot), 0, true)
    },
    strewSeeds(shot) {
      if (room?.links.size) broadcast('feed ' + JSON.stringify(shot), 0, true)
    },
    stickBur(to, bur, seed) {
      if (room?.links.size) broadcast('stick ' + writeStick(to, bur, seed), 0, true)
    },
    turnDoor(i, way) {
      if (!room?.links.size) return
      if (room.host) {
        room.doorsAt = Date.now() + settled
        broadcast('door ' + i + ' ' + way, 0, true)
      } else request('door ' + i + ' ' + way, true)
    },
    // Only the host knows for sure where the cats are.
    tellCats(news) {
      if (room?.host) for (const text of news) broadcast('cats ' + text)
    },
    // Everything lies where it lay, after a refresh and on the next visit.
    lying: () => lying().map(([, text]) => text),
    dawn,
    // Clothes left for a friend survive dawn. Loading a save replaces everything.
    sweep(keepClothes = false) {
      for (const [id, item] of [...local]) if (!keepClothes || !outlastsNight(item.k)) take(id, nobody)
    },
    // At once, and again for whoever had a hand on one of them just then.
    tellDoors() {
      if (!room?.host) return
      broadcast('doors ' + game.doorsNow(), 0, true)
      room.doorsAt = Date.now() + settled
    },
    askDawn: word => !!room && !room.host && request(dawnMessage(word, room.links.get(0)?.dawn), true),
    tellDawn(word, to) {
      if (!room?.host) return
      const round = word.startsWith('ask ') ? String(++dawnRound) : undefined
      const sunrise = word === 'now' || (word === 'auto' && game.onWatch) ? String(++dawnRound) : undefined
      for (const link of room.links.values()) {
        if (!link.ready || !link.conn.open || to !== undefined && number(link.id) !== to) continue
        // Earlier editions understand only the original unnumbered question.
        link.dawn = link.conn.metadata?.dawnRounds === true ? round : undefined
        link.asked = word === 'ask ' + number(link.id)
        if (sunrise && link.conn.metadata?.dawnAck === true) {
          link.sunrise = sunrise
          link.trials = undefined
          link.conn.send(dawnMessage(word, sunrise))
        } else link.conn.send(dawnMessage(word, link.dawn))
      }
    },
    layOut(texts) {
      if (!Array.isArray(texts)) return
      for (const text of texts.slice(0, capacity)) {
        const item = savedItem(text)
        if (item) local.set(nextItem++, item)
      }
      if (local.size) game.onItems?.()
    },
    get leads() { return !!room?.host && room.links.size > 0 },
    // The host tells everyone about a campfire, and a guest asks the host.
    tellFire(news) {
      if (room?.host) broadcast('fire ' + news, 0, true)
    },
    askFire: deed => !!room && !room.host && request('fire ' + deed),
    tellRope(text) {
      if (room?.host) broadcast('rope ' + text, 0, true)
    },
    askRope: deed => !!room && !room.host && request('rope ' + deed),
    tellAngel(text) {
      if (room?.host) broadcast('angel ' + text, 0, true)
    },
    tellSummit(text) {
      if (room?.host) broadcast('summit ' + text, 0, true)
    },
    // Whoever signs has the line in their own notebook already.
    askSummit: text => !!room && !room.host && request('summit ' + text, true),
    // Tea in the kitchen goes the same way.
    tellTea(text) {
      if (room?.host) broadcast('tea ' + text, 0, true)
    },
    askTea: text => !!room && !room.host && request('tea ' + text),
    tellHome(text) {
      if (room?.host) broadcast('home ' + text, 0, true)
    },
    // Taking the roadster and parking have already happened here. Queue
    // the request with the riding pose before the next step is on foot.
    askHome: text => !!room && !room.host && request('home ' + text, text.startsWith('bikes ')),
    askAngel: text => !!room && !room.host && request('angel ' + text, true),
    get drops() { return room?.items ?? local },
    dropRocket(point) {
      if (!room || room.host) return put(point)
      if (room.placing || room.items.size >= capacity) return false
      room.placing = request('drop ' + JSON.stringify(point))
      if (room.placing) reserve(room, 0, point)
      return room.placing
    },
    // Only the owner of the town adds windfalls. Never sweep another
    // item away to make room, or attribute the falling stick to a player.
    windfall(thing) {
      if (room && !room.host || local.size >= capacity || thing.k !== 'sticks') return false
      const item = readThing(writeThing(thing))
      return !!item && put(item)
    },
    // Throw something for anybody to pick up.
    toss(thing, confirmed) {
      const item = readThing(writeThing(thing))
      if (!item) return false
      if (!room || room.host) return put({ ...item, by: number(0) })
      if (room.flying.length >= 8 || room.items.size >= capacity || room.items.has(-item.s - 1) || !request('toss ' + writeThing(item))) return false
      item.by = number(room.slot)
      // Only this page needs to know which pocket it came out of.
      if (thing.cell) item.cell = thing.cell
      if (confirmed) item.confirmed = confirmed
      room.flying.push(item)
      room.items.set(-item.s - 1, item)
      reserve(room, -item.s - 1, item)
      game.onItems?.(item)
      return true
    },
    // Melted, or burnt out.
    clear(id) {
      if (!room || room.host) take(id, nobody)
    },
    pickUp(id) {
      if (!room || room.host) return !!take(id, 0)
      const item = room.items.get(id)
      if (!(id > 0) || !item || room.reserved.has(id) || !canPickUp(item, number(room.slot)) || !request('take ' + id)) return false
      reserve(room, id, item)
      return true
    },
    get schedulesBlasts() { return !room || room.host },
    lightning({ x, z, seed }) {
      if (room?.host) broadcast(`bolt ${x} ${z} ${seed}`)
    },
    dark(left, age) {
      if (room?.host) broadcast(`dark ${left} ${age}`, 0, true)
    },
    blast() {
      if (!room?.links.size) return
      room.nextBlast = Date.now() + blastCooldown * 1000
      broadcast('blast')
    },
    aid(what, to, token) {
      const text = 'aid ' + what + ' ' + to + ' ' + token
      return !!(story() && Number.isInteger(to) && readAid(text) && sendTo(text, to))
    },
    handoff: (to, text) => handoff(to, text),
    showHandoff: (to, text) => handoff(to, text, true),
    wave: () => broadcast('wave'),
    lobbyWave: () => waveInLobby(number(room?.slot ?? 0)),
    sound: cue => broadcast('cue ' + cue),
    say: text => broadcast('say ' + cleanWords(text), 0, true),
    sign: (what, to, round) => broadcast('sign ' + what + (to === undefined ? '' : ' ' + to) + (round ? ' ' + round : ''), 0, true),
    get slot() { return number(room?.slot ?? 0) },
    // The number of whoever leads the walk.
    get lead() { return number(0) },
    // Include a connected guest even while their first pose is still in flight.
    get guests() { return room?.host ? Array.from(room.links.keys(), number) : [] },
    // What has gone through each server.
    get servers() { return room?.peer?.line?.list.map(({ name, open, parcels, bytes }) => ({ name, open, parcels, bytes })) },
    get active() { return !!room },
  }
}
