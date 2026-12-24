import { bounds } from './walk.js'
import { longestCut } from './powerCut.js'
import { readHelmet } from './powerHousePlan.js'
import { readScreen } from './screenPlan.js'
import { sparkLife } from './snowPlay.js'
import { skies, periods, events } from './conditions.js'
import { partySize } from './partyPlayers.js'
import { blastCooldown } from './quarry.js'
import { passes, readThing, writeThing } from './tossPlan.js'
import { signs } from './pals.js'
import { holds, readHeavy } from './heavyPlan.js'
import { readPoint, writePoint } from './pointing.js'
import { readRocket, readDrop, readPlanted, writePlanted, withinReach } from './fireworks.js'
import { canIds, sprayReach } from './sprayPlan.js'
import { crackerIds } from './crackerPlan.js'
import { readCracker } from './crackers.js'
import { food, foodIds, isDish, isRest, mealTime } from './foodPlan.js'
import { isSkewer } from './firePlan.js'
import { readLine, rodId, writeLine } from './fishPlan.js'
import { eatTime, readBur, readStick, readWorn, writeStick, writeWorn } from './forage.js'
import { findIds } from './foragePlan.js'
import { blowTime, puffs, readBlow } from './dandelion.js'
import { soreness } from './remedy.js'
import { readDoor, readDoors } from './sharedDoors.js'
import { readCats } from './sharedCats.js'
import { doings, readUse, writeUse } from './busyPlan.js'

// One invite per group. The server sees a random routing ID. The second
// half of the invite is checked over the data channel before sending a pose.
const ticket = /^K1-([a-f0-9]{32})-([a-f0-9]{32})$/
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
const round = (n) => Math.round(n * 1000) / 1000
// Discrete changes can be sent before rendering, even during a run.
// Continuous motion, fuse timers and spray distance keep to the usual pace of
// the steps. Compare crouching at the same threshold a partner sees on receipt.
export function poseActions() {
  let hand, stance, seat, using, pet, hurts
  return (s, player, item) => {
    const next = s.onShoulders ? 'shoulders' : s.swimming ? round(s.crouch) >= .55 ? 'dipped' : 'swimming' : player.climbing ? 'climbing' :
      s.jump > .03 ? 'jumping' : round(s.crouch) >= .55 ? 'crouched' : 'standing'
    const use = s.sparkler ? (s.reaching ? 'drawing' : s.sparkTime > 0 ? 'lit' : '') :
      s.cracker ? s.crackerLit > 0 : s.can ? !!s.spraying : s.lens ? !!s.binoculars :
      s.food === rodId ? s.line?.stage + s.line?.out : s.food ? s.roasting ? 'roasting' : s.mealAge < mealTime[food(s.food).way] :
      s.finds ? s.eating < eatTime || s.blowing < blowTime : false, sore = soreness(s)
    const changed = item !== hand || next !== stance || seat !== s.seat || use !== using || pet !== s.petting || sore !== hurts
    hurts = sore
    pet = s.petting
    hand = item
    stance = next
    seat = s.seat
    using = use
    return changed
  }
}

// What friends see in the hand. Nothing, while it is just being thrown.
const held = s => ({
  ...(s.lens && { lens: true, ...(s.binoculars && { looking: true }) }),
  ...(s.snowball && { snowball: true }),
  ...(s.rocket && { rocket: true }),
  ...(s.sparkler && { sparkTime: round(s.sparkTime || 0), ...(s.reaching && { stroke: s.stroke }) }),
  ...(s.can && { can: canIds.indexOf(s.can), ...(s.spraying && { spray: round(s.spraying) }) }),
  ...(s.cracker && { cracker: crackerIds.indexOf(s.cracker), ...(s.crackerLit > 0 && { lit: true }) }),
  ...(s.finds && { finds: findIds.indexOf(s.finds), ...(s.burDry && { dry: true }), ...(s.eating < eatTime && { eating: true }),
    ...(s.finds === 'clocks' && { fluff: s.fluff, ...(s.blowing < blowTime && { blowing: true }) }) }),
  ...(s.food === rodId && s.line && { line: writeLine(s.line) }),
  ...(s.food && { food: foodIds.indexOf(s.food), left: s.foodLeft, ...(isSkewer(s.food) && { toast: Math.round(20 * (s.toasts?.[s.food] ?? 0)), ...(s.roasting && { roasting: true }) }), ...(s.mealAge < mealTime[food(s.food).way] && { eating: true, ...(s.mealMore && { more: true }) }) }),
})
export function position(s, player) {
  return {
    x: round(s.x),
    z: round(s.z),
    // A sled can be in the air.
    y: round(s.ride && s.seat ? s.seat.y : player.surface(s.x, s.z) + s.jump),
    yaw: round(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw))),
    pitch: round(s.pitch),
    crouch: round(s.crouch),
    ...(s.seat && { seatYaw: round(s.seat.yaw), ...(s.seat.lying && { lying: true }), ...(s.seat.den != null && { low: true }), ...(s.seat.snow && { sweep: round(s.sweep) }) }),
    // Whose sled they sit on. Their own has their own number. On a disc of
    // their own it is whoever they hold on to.
    ...(s.ride && s.seat && { ride: s.ride.at, ...(s.ride.disc && { disc: true }), ...(s.ride.lean && { lean: s.ride.lean }), ...(s.ride.heels && { heels: true }), ...(s.ride.pushing && { feet: true }) }),
    ...(s.pull > .1 && { pull: Math.round(4 * s.pull) / 4 }),
    ...(s.fling < Infinity ? {} : held(s)),
    ...(s.busy && { busy: s.busy }),
    ...(s.use && { use: writeUse(s.use) }),
    ...(s.pack && { pack: true }),
    ...(s.offer && { up: s.offer }),
    ...(s.hold && { hold: s.hold }),
    ...(s.flashlight && { torch: true }),
    ...(s.helmet && { helmet: s.helmet }),
    ...(s.pc && { pc: s.pc }),
    ...(s.hid && { hid: true }),
    ...(soreness(s) && { sore: soreness(s) }),
    ...(s.petting != null && { pet: s.petting }),
    ...(s.pot && { pot: foodIds.indexOf(s.pot.dish), ...(s.pot.ready && { ready: true }) }),
    depth: round(s.immersion),
    upper: !!s.sunUpper,
    roof: player.onRoof,
    jumping: !s.onShoulders && s.jump > 0.03,
    ...(s.onShoulders && { onShoulders: true }),
    ...(s.flip && s.jump > 0.03 && { flip: round(s.flip) }),
    ...(player.sliding && { sliding: true }),
    swimming: !!s.swimming,
    climbing: player.climbing,
    // How far the bar is above the soles, and the way the body faces.
    ...(s.hang && { hang: [round(s.hang.y - player.surface(s.x, s.z) - s.jump), round(s.hang.yaw)] }),
  }
}
// `short` ones leave out what is usual.
export function readPosition(raw, short) {
  if (typeof raw !== 'string' || raw.length > 420) return
  let p
  try {
    p = JSON.parse(raw)
  } catch {
    return
  }
  if (!p || typeof p !== 'object') return
  if (short) p = { ...usual, ...p }
  const inside = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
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
      // Making a snow angel: how far the arms and legs are out.
      if (inside(p.sweep, 0, 1)) pose.sweep = p.sweep
    } else if (Number.isInteger(p.ride) && inside(p.ride, 0, partySize)) {
      pose.ride = p.ride
      if (p.disc === true) pose.disc = true
      if (p.lean === 1 || p.lean === -1) pose.lean = p.lean
      if (p.heels === true) pose.heels = true
      else if (p.feet === true) pose.feet = true
    }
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
    if (p.eating === true) {
      pose.eating = true
      if (p.more === true) pose.more = true
    }
  } else if (inside(p.sparkTime, 0, sparkLife)) {
    pose.sparkler = true
    pose.sparkTime = p.sparkTime
    if (p.sparkTime && Number.isInteger(p.stroke) && inside(p.stroke, 0, 255)) {
      pose.stroke = p.stroke
      pose.reaching = true
    }
  }
  // What they have on the cooker at home.
  if (Number.isInteger(p.pot) && foodIds[p.pot] && isDish(foodIds[p.pot])) pose.pot = { dish: foodIds[p.pot], ready: p.ready === true }
  if (inside(p.pull, .1, 1)) pose.pull = p.pull
  if (Number.isInteger(p.pet) && inside(p.pet, 0, 40)) pose.pet = p.pet
  if (climbing && Array.isArray(p.hang) && p.hang.length === 2 && inside(p.hang[0], .5, 2.8) && inside(p.hang[1], -3.142, 3.142)) pose.hang = p.hang
  if (doings.includes(p.busy)) pose.busy = p.busy
  const use = readUse(p.use, pose)
  if (use) pose.use = use
  if (p.pack === true) pose.pack = true
  if (p.up === 'five' || p.up === 'clink') pose.up = p.up
  if (holds.includes(p.hold) && !p.swimming && !p.jumping) pose.hold = p.hold
  if (p.torch === true) pose.torch = true
  if (readHelmet(p.helmet)) pose.helmet = p.helmet
  if (readScreen(p.pc)) pose.pc = p.pc
  if (p.hid === true) pose.hid = true
  if ([1, 2, 3].includes(p.sore)) pose.sore = p.sore
  if (p.onShoulders) pose.onShoulders = true
  if (p.flip) pose.flip = p.flip
  if (Number.isInteger(p.t) && inside(p.t, 0, 99999)) pose.t = p.t
  return pose
}
// When a step was taken, in milliseconds by the walker’s own clock. Friends draw it from that as
// evenly as it was walked. It is no part of the pose: who stands still says nothing new.
const stamped = (pose, t) => t === undefined ? pose : pose.slice(0, -1) + ',"t":' + t + '}'
// Most steps are taken upright and on dry ground. Saying so would fill more than half of them.
const usual = { crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
const needless = new RegExp(`,"(${Object.keys(usual).join('|')})":(0|false)(?=[,}])`, 'g')
export const shorten = step => step.replace(needless, '')
// Steps can overtake each other, but not by more than a moment.
const overtaken = (t, last) => t !== last && (last - t + 100000) % 100000 < 3000

// What a host passes on to the others: only what has been checked, but written the way it
// came. Otherwise they would not see what somebody holds.
export function passOn(raw, pose = readPosition(raw)) {
  if (!pose) return
  const sent = JSON.parse(raw), { fish, bend, floatX, floatZ, sparkler, reaching, t, ...out } = pose
  for (const key of ['can', 'cracker', 'finds', 'food', 'line', 'use']) if (key in out) out[key] = sent[key]
  if (pose.pot) {
    out.pot = sent.pot
    if (pose.pot.ready) out.ready = true
  }
  return JSON.stringify(out)
}

// Compare validated poses only. A continuous change in aim, position,
// crouch depth or a burning fuse must not consume the extra action packet.
const actionKeys = ['jumping', 'onShoulders', 'swimming', 'climbing', 'lying', 'ride', 'heels', 'disc', 'lean',
  'lens', 'looking', 'snowball', 'rocket', 'can', 'cracker', 'lit', 'finds', 'food', 'line', 'fish',
  'eating', 'roasting', 'blowing', 'sparkler', 'reaching', 'pet', 'pack', 'up', 'hold', 'torch', 'helmet', 'pc', 'hid', 'sore', 'busy']
function changedAction(a, b) {
  // A sled turns under whoever sits on it, so only sitting down and getting up count.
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
  if (keys.every(k => settings.get(k)?.includes(changes[k]))) return changes
}

const guestSlots = Array.from({ length: partySize - 1 }, (_, i) => i + 1)
// How long to keep trying an invite after a refresh or a dropped connection.
const patience = 90000
const wayMarks = { direct: 'd', server: 's', searching: 'w' }
// How long after the last door the host repeats the whole row. Whoever moved
// one believes their own eyes for 1.2 s (sharedDoors.js), so not before that.
const settled = 1300
// The name each television of the flat has in a message.
const channels = { tv: 'study', lounge: 'lounge' }

// Guests only connect to the host. The host assigns slots, validates each
// message and relays it to the rest of the group without echoing the sender.
export function walkParty({ makePeer, loadPeer, sample, receive, removed, changed, onWave, onSign, onPoint, onThrow, onPaint, nextPaint, onBlast, onLightning, darkness, onDark, onRocket, planted, onPlanted, onCracker, worn, onWorn, onBur, onStick, onBlow, onPickup, onReturn, onItems, tvTime, onTV, conditions, onConditions, onFire, fireNews, onHeavy, heavyNow, onAngel, angelNews, onTea, teaNow, onHome, homeNow, onDoor, onDoors, doorsNow, onCats, onWays, onOld, clock }) {
  let room = null
  // Solo drops stay with this world when hosting. Visiting another world
  // temporarily swaps in its ground items without merging inventories.
  const local = new Map(), capacity = 80
  let nextItem = 1
  // Rockets put down for a friend are only a place. Thrown things also say
  // what they are and how they flew.
  const readItem = text => /"k":/.test(text) ? readThing(text) : readDrop(text)
  const writeItem = item => item.k ? writeThing(item) : JSON.stringify({ x: item.x, y: item.y, z: item.z })
  function put(item) {
    if (local.size >= capacity) {
      // The oldest berries, burs and snowballs make room, then food. Nothing
      // else is swept away.
      const old = [...local], [stale] = old.find(([, i]) => findIds.includes(i.k) || i.k === 'snowball') ?? old.find(([, i]) => isRest(i.k)) ?? old.find(([, i]) => foodIds.includes(i.k)) ?? []
      if (!stale) return false
      take(stale, nobody)
    }
    const id = nextItem++
    local.set(id, item)
    broadcast('item ' + id + ' ' + writeItem(item), 0, true)
    onItems?.(item)
    return true
  }
  // Everything on the ground of this player's own world, lying still, with a
  // sparkler partly burnt.
  const lying = () => Array.from(local, ([id, item]) => [id, writeItem(item.k ? { ...item, legs: null, ...(item.k === 'sparklers' && { r: Math.max(0, item.r - (item.age ?? 0)) }) } : item)])
  const nobody = 9
  function take(id, slot) {
    const item = local.get(id)
    if (!local.delete(id)) return
    broadcast('taken ' + id + ' ' + slot, 0, true)
    if (!slot) onPickup?.(item)
    onItems?.()
  }
  // What has already happened here, such as a door that was opened, is `sure`
  // to be told, even if the connection has to mend first.
  function request(message, sure) {
    const link = room.links.get(0)
    if (!link?.ready || !(sure ? link.conn.open : canSend(link.conn))) return false
    // Send the current feet position first, even between regular pose ticks.
    link.conn.send(stamped(JSON.stringify(sample()), time()))
    link.conn.send(message)
    return true
  }
  const canSend = (link) => link.open && (link.dataChannel?.bufferedAmount ?? 0) <= 4096
  const time = () => clock && Math.round(clock()) % 100000
  // A hasty step may get lost, except for the first.
  function sendPose(link, message, now, hasty) {
    const step = stamped(message, time())
    link.unsure = hasty && link.lastPose !== undefined && !!link.conn.hurry?.(shorten(step))
    if (!link.unsure) link.conn.send(step)
    link.lastSend = now
    link.lastPose = message
  }
  function sendSky(r, link) {
    if (link.sendConditions && conditions) {
      const { season, weather, timeOfDay, event } = conditions()
      link.conn.send('sky ' + JSON.stringify({ season, weather, timeOfDay, event }))
      link.sendConditions = false
    } else if (!r.host && r.edits) {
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
  // Nobody answered for what had just left the hand.
  function giveBack({ flying, placing }) {
    for (const lost of flying) onReturn?.(lost)
    if (placing) onPickup?.({})
  }
  function end(reason = 'idle', farewell = 'bye') {
    const r = room
    room = null
    if (r) {
      // Over a link that still works, the host gets it before the farewell.
      if (r.links.get(0)?.conn.silent) giveBack(r)
      clearInterval(r.timer)
      clearTimeout(r.wait)
      if (farewell) r.peer?.farewell?.(farewell)
      if (farewell) for (const { conn } of r.links.values()) if (conn.open) conn.send(farewell)
      r.peer?.destroy()
    }
    changed(reason, null)
  }
  function broadcast(message, source = 0, reliable = false) {
    if (!room) return
    for (const link of room.links.values()) {
      if (link.ready && (!source || link.id !== source) && (reliable ? link.conn.open : canSend(link.conn)))
        link.conn.send(source ? 'from ' + source + ' ' + message : message)
    }
  }
  // Pass the session a refresh interrupted to carry on with it.
  async function start(code, before) {
    end()
    const host = before ? before.host : !code
    const pass = invitation(code || 'K1-' + nonce() + '-' + nonce())
    if (!pass) return end('invalid')
    const r = (room = { host, code: pass.code, slot: before?.slot ?? 0, me: before?.me ?? nonce(), links: new Map(), tvRequests: new Map(), lastTry: 0, tries: 0,
      // Somebody who had not joined yet still needs a place beside the host.
      back: !!before && (host || before.slot > 0), until: before ? Date.now() + patience : 0 })
    r.items = host ? local : new Map()
    r.flying = []
    const active = () => room === r
    function status(kind) {
      if (!active() || r.state === kind) return
      r.state = kind
      changed(kind, host ? pass.code : null)
    }
    status(before ? 'returning' : 'connecting')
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
      onWays?.(known)
    }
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
        Object.assign(r, { back: true, until: Date.now() + patience, tries: 0, why: reason === 'wait' ? 'ended' : 'lost', items: new Map(), flying: [], placing: false })
        return fail(reason)
      }
      for (const { conn, sent, standing } of r.links.values()) {
        for (const topic of ['planted', 'worn']) standing.delete(topic + link.id)
        // A departure must precede any new occupant reusing this slot.
        if (sent.delete(link.id) && conn.open) conn.send('left ' + link.id)
      }
      removed?.(link.id)
      tellWays()
      if (!r.links.size) {
        r.started = Date.now()
        status(r.peer.open ? 'waiting' : 'connecting')
      }
    }
    // A step goes on in the way it came. If the last one before a rest may have got lost, it comes
    // again, and goes on again.
    function relay(recipient, { id, step, t, hasty }) {
      const last = recipient.sent.get(id), now = Date.now()
      if (last?.step === step && (last.sure || hasty)) return
      const text = 'from ' + id + ' ' + stamped(step, t), sure = !hasty || !last || !recipient.conn.hurry?.(shorten(text))
      // Without a channel for steps every second one is enough, and pump sends the last.
      if (sure && hasty && last && now - last.at < 29) return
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
            const { me, slot } = conn.metadata ?? {}
            const old = typeof me === 'string' && me.length === 32 && [...r.links.values()].find(l => l.me === me)
            if (old) {
              if (old.conn.open) old.conn.send('bye')
              drop(old, 'replaced')
            }
            id = [old?.id, slot, ...guestSlots].find(n => guestSlots.includes(n) && !r.links.has(n))
            if (!id) return reject('full')
            conn.send('welcome ' + id)
          } else {
            // A two-player host from an earlier Friends edition uses plain welcome.
            const slot = data === 'welcome' ? 1 : guestSlots.find(slot => data === 'welcome ' + slot)
            if (!slot) return end(data === 'full' ? 'full' : 'invalid', false)
            Object.assign(r, { slot, until: 0, why: null })
          }
          clearTimeout(timeout)
          link = { id, conn, me: conn.metadata?.me, lastSeen: Date.now(), ready: false, sendConditions: host && !!conditions, sendTV: new Set(Object.keys(channels)), sent: new Map(), standing: new Map(), times: new Map() }
          r.links.set(id, link)
          conn.on('way', () => r.links.get(id) === link && tellWays())
          // A parcel is about to leave for a server. It takes the newest step along.
          conn.on('leaving', () => {
            if (r.links.get(id) !== link || !link.lastPose) return
            const message = JSON.stringify(sample())
            if (message !== link.lastPose) sendPose(link, message, Date.now())
          })
          status('connected')
          tellWays()
          if (host) pump()
          return
        }
        if (r.links.get(link.id) !== link) return
        if (data === 'bye') return drop(link, 'ended')
        if (!host && data === 'wait') return drop(link, 'wait')
        // Ground items use a reliable ordered channel. Only the host
        // removes an ID, so simultaneous pickups have a single winner.
        if (host && link.ready && data.startsWith('drop ')) {
          const point = readDrop(data.slice(5))
          if (point && withinReach(point, JSON.parse(link.pose)) && put(point)) conn.send('placed')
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
          if (!near || link.tosses < 1 || !put({ ...item, by: link.id })) conn.send('back')
          else link.tosses--
          return
        }
        // Something to do to a campfire. The host says whether it could be done.
        if (host && link.ready && data.startsWith('fire ')) {
          const now = Date.now()
          link.deeds = Math.min(8, (link.deeds ?? 8) + (now - (link.stoked ?? now)) * .005)
          link.stoked = now
          const done = link.deeds >= 1 && onFire?.(data.slice(5), JSON.parse(link.pose))
          if (done) link.deeds--
          conn.send(done ? 'fire yes' : 'fire no')
          return
        }
        // Something to do with the kettle, the teapot or a glass at the table. The
        // host does it for them, or lets it be.
        if (host && link.ready && data.startsWith('tea ')) {
          const now = Date.now()
          link.pours = Math.min(6, (link.pours ?? 6) + (now - (link.poured ?? now)) * .004)
          link.poured = now
          if (link.pours >= 1 && onTea?.(data.slice(4), JSON.parse(link.pose), link.id)) link.pours--
          return
        }
        // Things to play with in the flat: the cassette player and the big cushions of the sofa.
        if (host && link.ready && data.startsWith('home ')) {
          const now = Date.now()
          link.played = Math.min(8, (link.played ?? 8) + (now - (link.playedAt ?? now)) * .005)
          link.playedAt = now
          if (link.played >= 1 && onHome?.(data.slice(5), JSON.parse(link.pose), link.id)) link.played--
          return
        }
        if (host && link.ready && /^take [1-9]\d{0,9}$/.test(data)) {
          const id = Number(data.slice(5))
          const item = local.get(id), pose = JSON.parse(link.pose)
          if (withinReach(item, pose) || (item?.k && item.age < item.time + 1 && passes(item, pose))) take(id, link.id)
          return
        }
        if (!host && link.ready) {
          if (r.placing && (data === 'placed' || data === 'returned')) {
            r.placing = false
            if (data === 'returned') onPickup?.({})
            return
          }
          if (data.startsWith('fire ')) return void onFire?.(data.slice(5))
          if (data.startsWith('tea ')) return void onTea?.(data.slice(4))
          if (data.startsWith('home ')) return void onHome?.(data.slice(5))
          if (data === 'back') {
            const lost = r.flying.shift()
            if (lost && r.items.delete(-lost.s - 1)) onReturn?.(lost)
            return
          }
          const item = /^item ([1-9]\d{0,9}) (.+)$/.exec(data)
          if (item) {
            const thing = readItem(item[2]), id = Number(item[1])
            if (!thing) return
            // My own throw is already in the air. It only gets its number.
            const mine = thing.k && thing.by === r.slot && r.flying[0]?.s === thing.s && r.flying.shift()
            if (mine) r.items.delete(-mine.s - 1)
            if (r.items.size < capacity) {
              r.items.set(id, mine || thing)
              onItems?.(mine ? undefined : thing)
            }
            return
          }
          const taken = /^taken ([1-9]\d{0,9}) (\d)$/.exec(data)
          const gone = taken && r.items.get(Number(taken[1]))
          if (gone) {
            r.items.delete(Number(taken[1]))
            if (Number(taken[2]) === r.slot) onPickup?.(gone)
            onItems?.()
            return
          }
        }
        if (data.startsWith('sky ')) {
          if (!onConditions || (host && !link.ready)) return
          const changes = readConditionsMessage(data.slice(4), !host)
          if (!changes) return
          onConditions(changes)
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
          if (!onTV) return
          if (host) {
            if (!link.ready || (power !== 'on' && power !== 'off')) return
            const now = Date.now()
            link.sendTV.add(channel)
            if (now >= (link.nextTV ?? 0)) {
              link.nextTV = now + 300
              onTV(power === 'on' ? 0 : null, channels[channel])
              for (const recipient of r.links.values()) recipient.sendTV.add(channel)
            }
          } else if (power !== 'on') onTV(power === 'off' ? null : Number(power), channels[channel])
          return
        }

        // The host tells where the cats have got to.
        if (data.startsWith('cats ')) {
          const cats = !host && link.ready && readCats(data.slice(5))
          if (cats) onCats?.(cats)
          return
        }
        // Where the heavy things are: only the host says so.
        if (data.startsWith('heavy ')) {
          if (!host && link.ready && readHeavy(data.slice(6))) onHeavy?.(data.slice(6))
          return
        }
        // A friend in the snow asks, and the host tells everyone.
        if (data.startsWith('angel ')) {
          if (!link.ready) return
          const text = data.slice(6)
          if (!host) return void onAngel?.(text)
          const now = Date.now()
          link.sweeps = Math.min(16, (link.sweeps ?? 16) + (now - (link.swept ?? now)) * .012)
          link.swept = now
          if (link.sweeps < 1 || !onAngel?.(text, JSON.parse(link.pose))) return
          link.sweeps--
          broadcast(data, 0, true)
          return
        }
        // The whole row of doors, some time after the last one moved.
        if (data.startsWith('doors ')) {
          const row = !host && link.ready && readDoors(data.slice(6))
          if (row) onDoors?.(row, !link.doors)
          if (row) link.doors = true
          return
        }

        // Only direct host messages can light the sky. Rate-limit even a
        // valid host and ignore late strikes after a change of weather.
        if (data.startsWith('bolt ')) {
          if (host || !link.ready || conditions?.().weather !== 'thunderstorm' || Date.now() < (r.nextBolt ?? 0)) return
          const parts = /^bolt (-?\d{1,4}) (-?\d{1,4}) (\d{1,10})$/.exec(data)
          if (!parts) return
          const [x, z, seed] = parts.slice(1).map(Number)
          if (seed > 0xffffffff || Math.abs(x) > 4000 || Math.abs(z) > 4000) return
          r.nextBolt = Date.now() + 3000
          onLightning?.({ x, z, seed })
          return
        }
        // The power fails for everybody at once: seconds to go, and since when. Zero brings it
        // back. Lamps must never flash because a host says so again and again.
        if (data.startsWith('dark ')) {
          const [, left, age] = !host && link.ready && /^dark (\d{1,3}) (\d{1,3})$/.exec(data) || []
          if (!left || +left > longestCut || (+left && Date.now() < (r.nextDark ?? 0))) return
          if (+left) r.nextDark = Date.now() + 15000
          onDark?.(+left, +age)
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
          if (departed && departed !== r.slot) removed?.(departed)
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
          onBlast?.()
          return
        }
        // Only the host sees to it that nobody does these too often. What it let
        // through may reach the others all at once, after a stall.
        // A whistle, a high five, a clink or a bur picked off a friend's coat.
        if (data.startsWith('sign ')) {
          const [, what, to] = link.ready && /^sign ([a-z]{3,7})(?: ([0-3]))?$/.exec(data) || [], now = Date.now()
          if (!signs.includes(what)) return
          link.signs ??= new Map()
          if (host && now < (link.signs.get(source) ?? 0)) return
          link.signs.set(source, now + 120)
          if (host) broadcast(data, source, true)
          onSign?.(what, to === undefined ? undefined : +to, source)
          return
        }
        if (data === 'wave') {
          if (link.ready && Date.now() >= (link.nextWave ?? 0)) {
            if (host) {
              link.nextWave = Date.now() + 500
              broadcast('wave', source)
            }
            onWave?.(source)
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
            if (link.turns < 1) return
            link.turns--
            broadcast(data, source, true)
          }
          onDoor?.(...door, source)
          return
        }
        if (data.startsWith('point ')) {
          const at = link.ready && readPoint(data.slice(6))
          if (!at) return
          const now = Date.now()
          link.points ??= new Map()
          if (host && now < (link.points.get(source) ?? 0)) return
          link.points.set(source, now + 60)
          if (host) broadcast('point ' + writePoint(at), source, true)
          onPoint?.(at, source)
          return
        }
        if (data.startsWith('rocket ')) {
          const shot = link.ready && readRocket(data.slice(7))
          if (!shot || (shot.celebration && source !== 0)) return
          const now = Date.now()
          link.rockets ??= new Map()
          // The host can launch a personal rocket while the town display runs.
          const channel = shot.celebration ? 'town' : source
          const previous = link.rockets.get(channel)
          if (previous && (host && now < previous.next || previous.seed === shot.seed && previous.at === shot.at)) return
          link.rockets.set(channel, { next: now + 300, seed: shot.seed, at: shot.at })
          if (host) broadcast('rocket ' + JSON.stringify(shot), source, true)
          onRocket?.(shot)
          return
        }
        // Everything a player has planted. The host passes on the latest list.
        if (data.startsWith('planted ')) {
          const points = link.ready && readPlanted(data.slice(8))
          if (!points) return
          if (host) link.planted = writePlanted(points)
          onPlanted?.(points, source)
          return
        }
        // Burs on a player's own clothes, kept in the same way.
        if (data.startsWith('worn ')) {
          const burs = link.ready && readWorn(data.slice(5))
          if (!burs) return
          if (host) link.worn = writeWorn(burs)
          onWorn?.(burs, source)
          return
        }
        if (data.startsWith('bur ')) {
          const shot = link.ready && readBur(data.slice(4))
          if (!shot) return
          const now = Date.now()
          link.burs ??= new Map()
          const previous = link.burs.get(source)
          if (previous && (host && now < previous.next || previous.seed === shot.seed)) return
          link.burs.set(source, { next: now + 150, seed: shot.seed })
          if (host) broadcast('bur ' + JSON.stringify(shot), source, true)
          onBur?.(shot, source)
          return
        }
        if (data.startsWith('blow ')) {
          const shot = link.ready && readBlow(data.slice(5))
          if (!shot) return
          const now = Date.now()
          link.blows ??= new Map()
          if (host && now < (link.blows.get(source) ?? 0)) return
          link.blows.set(source, now + 600)
          if (host) broadcast('blow ' + JSON.stringify(shot), source, true)
          onBlow?.(shot, source)
          return
        }
        // The thrower names whoever the bur caught on.
        if (data.startsWith('stick ')) {
          const hit = link.ready && readStick(data.slice(6))
          if (!hit || hit.to === source) return
          const now = Date.now()
          link.sticks ??= new Map()
          if (host && now < (link.sticks.get(source) ?? 0)) return
          link.sticks.set(source, now + 150)
          if (host) broadcast('stick ' + data.slice(6), source, true)
          if (hit.to === r.slot) onStick?.(hit, source)
          return
        }
        if (data.startsWith('cracker ')) {
          const shot = link.ready && readCracker(data.slice(8))
          if (!shot) return
          const now = Date.now()
          link.crackers ??= new Map()
          const previous = link.crackers.get(source)
          if (previous && (host && now < previous.next || previous.seed === shot.seed && previous.at === shot.at)) return
          link.crackers.set(source, { next: now + 300, seed: shot.seed, at: shot.at })
          if (host) broadcast('cracker ' + JSON.stringify(shot), source, true)
          onCracker?.(shot)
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
          onPaint?.(data.slice(6), link)
          return
        }
        if (data.startsWith('throw ')) {
          const origin = link.ready && readPosition(data.slice(6))
          const { speed } = origin ? JSON.parse(data.slice(6)) : {}
          if (speed > 0 && speed <= 30) origin.speed = speed
          if (origin && !(host && Date.now() < link.throws?.get(source))) {
            link.throws ??= new Map()
            link.throws.set(source, Date.now() + 140)
            if (host) broadcast('throw ' + JSON.stringify(origin), source, true)
            onThrow?.(origin, source)
          }
          return
        }
        const pose = readPosition(data, hasty)
        if (!pose || hasty && !link.times.has(source)) return
        const step = host && passOn(data, pose)
        // What they do is judged by where they were when they did it, which comes in order.
        if (host && !hasty) link.pose = step
        if (overtaken(pose.t, link.times.get(source))) return
        link.times.set(source, pose.t)
        if (!host && source) return receive(pose, false, source)
        link.lastSeen = Date.now()
        const first = !link.ready
        link.ready = true
        if (host) {
          Object.assign(link, { step, t: pose.t, hasty })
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
          for (const [id, text] of lying()) conn.send('item ' + id + ' ' + text)
          for (const news of fireNews?.() ?? []) conn.send('fire ' + news)
          for (const text of angelNews?.() ?? []) conn.send('angel ' + text)
          if (doorsNow) conn.send('doors ' + doorsNow())
          if (teaNow) conn.send('tea ' + teaNow())
          for (const text of homeNow?.() ?? []) conn.send('home ' + text)
          tellWays()
        }
        receive(pose, !host && first && !r.back, source)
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

    // Each connection retains its own last snapshot. A slow receiver catches
    // up with the latest poses without delaying the other two guests.
    function pump(paintLimit = 0) {
      if (!active()) return
      const now = (r.pumped = Date.now())
      let message
      // Rockets left standing are sent when they change, and to late joiners.
      const own = writePlanted(planted?.() ?? [])
      if (host && r.doorsAt && now > r.doorsAt) {
        r.doorsAt = 0
        broadcast('doors ' + doorsNow(), 0, true)
      }
      const clothes = writeWorn(worn?.() ?? [])
      function stand(link, id, list, topic) {
        if (!list || (link.standing.get(topic + id) ?? '[]') === list) return
        link.conn.send((id === r.slot ? '' : 'from ' + id + ' ') + topic + ' ' + list)
        link.standing.set(topic + id, list)
      }
      for (const link of r.links.values()) {
        link.forwarded = null
        link.passed = 0
        link.earlyAction = false
        if (now - Math.max(link.lastSeen, link.conn.heard ?? 0) > (link.conn.lasting ? link.conn.patience : link.ready ? 35000 : 15000)) {
          drop(link)
          continue
        }
        const { conn } = link
        if ((!host && !link.ready) || !canSend(conn)) continue
        if (host) sendSky(r, link)
        if (host && tvTime && (link.sendTV.size || now >= link.nextSync)) {
          for (const [channel, set] of Object.entries(channels)) {
            const elapsed = tvTime(set)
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
            const { id, planted, worn } = other
            if (id === link.id || !other.step) continue
            relay(link, other)
            // A new guest ignores these until the host's own pose has arrived.
            if (link.ready) {
              stand(link, id, planted, 'planted')
              stand(link, id, worn, 'worn')
            }
          }
        }
        if (!message) {
          const pose = sample()
          if (!pose) continue
          message = JSON.stringify(pose)
        }

        // Steps leave with the frame that made them. This is for pages that draw too seldom, and
        // for the last step, in case it got lost.
        if (message === link.lastPose ? now - link.lastSend > (link.unsure ? 100 : 1900) : !(now - link.stepped < 36)) sendPose(link, message, link.stepped = now)
        if (host && link.ready && !link.toldDark) {
          link.toldDark = true
          // A host who came back has power again, even if it was dark before.
          if (darkness) conn.send('dark ' + (darkness() ?? [0, 0]).join(' '))
        }
        if (link.ready) {
          stand(link, r.slot, own, 'planted')
          stand(link, r.slot, clothes, 'worn')
          if (host) stand(link, r.slot, heavyNow?.(), 'heavy')
        }
        // Late joiners get the older strokes first, a few packets at a time.
        for (let i = 0; i < paintLimit && link.ready && nextPaint && canSend(conn); i++) {
          // A host who refreshed the page gets everybody’s paint back.
          const strokes = nextPaint(link, !host && !r.back)
          if (!strokes) break
          conn.send('paint ' + strokes)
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
      r.conn = peer.connect(pass.id, { serialization: 'raw', reliable: true, metadata: { me: r.me, slot: r.slot } })
      old?.close()
      attach(r.conn, peer)
    }
    async function connect() {
      let peer
      try {
        if (!makePeer) makePeer = await loadPeer()
        if (!active()) return
        r.started = Date.now()
        peer = r.peer = makePeer(host ? pass.id : 'guest-' + nonce(), pass)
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
      peer.on('old', () => live() && onOld?.())
      peer.on('error', (err) => {
        if (!live() || r.links.size) return
        if (host && err.type === 'network' && r.state === 'waiting') return
        if (err.type === 'peer-unavailable' && r.state === 'returning') return
        fail(err.type === 'peer-unavailable' ? 'expired' : 'offline')
      })
      peer.on('disconnected', () => {
        if (!live() || r.links.size || ['connecting', 'returning'].includes(r.state)) return
        r.started = Date.now()
        r.until = r.started + patience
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
    await connect()
  }
  return {
    start,
    leave: () => end(),
    // The page is closing. It may only be a refresh, so the group waits for
    // the host a little while.
    pause: () => end('idle', room?.host ? 'wait' : 'bye'),
    get session() { return room && { code: room.code, host: room.host, slot: room.slot, me: room.me } },
    // Called in every frame of a walk. Every second one goes out at 60 Hz, and one
    // discrete action in between. A step must not use up the action slot.
    // Where steps have a channel of their own they are light, and every one goes out.
    // Friends show each step when the next one is there, so they see it that much sooner.
    moved(action = false) {
      if (!room || room.edits) return
      let message, now = Date.now()
      for (const link of room.links.values()) {
        if ((action ? link.earlyAction : now - link.stepped < (link.unsure ? 12 : 29)) || !link.ready || link.sendConditions || !canSend(link.conn)) continue
        if (!message) {
          const pose = sample()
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
      if (room?.links.size) broadcast('throw ' + JSON.stringify({ ...sample(), ...(aim && { yaw: round(aim.yaw), pitch: round(aim.pitch), speed: round(aim.speed) }) }), 0, true)
    },
    point(at) {
      if (room?.links.size) broadcast('point ' + writePoint(at), 0, true)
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
    // After a refresh everything lies where it lay. A refresh gives back your
    // own binoculars and hides your spray cans again, so those stay away.
    lying: () => lying().filter(([, text]) => !/"k":"(lens|spray)/.test(text) || /"by":[1-9]/.test(text)).map(([, text]) => text),
    layOut(texts) {
      if (!Array.isArray(texts)) return
      for (const text of texts.slice(0, capacity)) {
        const item = typeof text === 'string' && text.length < 440 && readItem(text)
        if (item) local.set(nextItem++, item)
      }
      if (local.size) onItems?.()
    },
    get leads() { return !!room?.host && room.links.size > 0 },
    // The host tells everyone about a campfire, and a guest asks the host.
    tellFire(news) {
      if (room?.host) broadcast('fire ' + news, 0, true)
    },
    askFire: deed => !!room && !room.host && request('fire ' + deed),
    tellAngel(text) {
      if (room?.host) broadcast('angel ' + text, 0, true)
    },
    // Tea in the kitchen goes the same way.
    tellTea(text) {
      if (room?.host) broadcast('tea ' + text, 0, true)
    },
    askTea: text => !!room && !room.host && request('tea ' + text),
    tellHome(text) {
      if (room?.host) broadcast('home ' + text, 0, true)
    },
    askHome: text => !!room && !room.host && request('home ' + text),
    askAngel: text => !!room && !room.host && request('angel ' + text, true),
    get drops() { return room?.items ?? local },
    dropRocket(point) {
      if (!room || room.host) return put(point)
      if (room.placing || room.items.size >= capacity) return false
      room.placing = request('drop ' + JSON.stringify(point))
      return room.placing
    },
    // Throw something for anybody to pick up.
    toss(thing) {
      const item = readThing(writeThing(thing))
      if (!item) return false
      if (!room || room.host) return put({ ...item, by: 0 })
      if (room.flying.length >= 8 || room.items.size >= capacity || room.items.has(-item.s - 1) || !request('toss ' + writeThing(item))) return false
      item.by = room.slot
      room.flying.push(item)
      room.items.set(-item.s - 1, item)
      onItems?.(item)
      return true
    },
    // Melted, or burnt out.
    clear(id) {
      if (!room || room.host) take(id, nobody)
    },
    pickUp(id) {
      if (!room || room.host) take(id, 0)
      else request('take ' + id)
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
    wave: () => broadcast('wave'),
    sign: (what, to) => broadcast('sign ' + what + (to === undefined ? '' : ' ' + to), 0, true),
    get slot() { return room?.slot ?? 0 },
    // What has gone through each server.
    get servers() { return room?.peer?.line?.list.map(({ name, open, parcels, bytes }) => ({ name, open, parcels, bytes })) },
    get active() { return !!room },
  }
}
