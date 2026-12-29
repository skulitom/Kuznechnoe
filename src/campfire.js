import { eyeHeight } from './walk.js'
import { flaskOptions } from './flask.js'
import { food, foodCount, roomFor } from './foodPlan.js'
import { handful } from './foragePlan.js'
import {
  addStick, aimedGround, aimsAt, around, baked, bakeTime, burn, campFires, canAdd, coldLife, glow, golden, hot, isSkewer, light, logWood, makeFire,
  most, mostFires, mostPotatoes, need, onStick, readDeed, readFire, ready, ring, skewerFor, skewers, sticksIn, toasted, toastPower, wetness, writeDeed, writeFire,
} from './firePlan.js'

const { hypot, min, max, abs, exp } = Math
export const stokeTime = .5
// How often friends are reminded of a burning fire, and how far apart two of
// them have to be.
const reminder = 10, apart = 3.2

// Campfires in the forest: stacking and lighting them, keeping them going, and
// holding bread and sausages over them. In a shared walk the host looks after
// every fire. A guest asks for something to be done and gets the stick back if
// it could not be. Between messages the fires burn by the same rules for all.
// `clear` says whether one may stand somewhere, `drawn` is the ground you see.
export function campfirePlay({ s, player, bag, clear = () => true, drawn, hold = () => {}, sound = () => {}, guest = () => false, fits = () => true, send = () => {}, ask = () => false }) {
  const own = new Map(campFires(player.surface).map(f => [f.id, f])), asked = []
  let expired = 0
  let away = null, next = 100, clock = 0, sizzle = 0, revision = 0, place, built = 0, eaten = 0
  s.stoking = Infinity
  s.roasting = false
  s.roastReach = 0
  s.toasts = Object.fromEntries(skewers.map(id => [id, bag.toast(id)]))

  function fires() {
    if (!guest()) {
      if (away || asked.length || expired) forget()
      return own
    }
    return away ??= new Map(campFires(player.surface).map(f => [f.id, f]))
  }
  // Another walk, or none. What was asked for there is given back.
  function forget() {
    away = null
    expired = 0
    revision++
    for (const { act, release } of asked.splice(0)) {
      release?.()
      refund[act]?.()
    }
  }
  // Before the new list arrives, replies still come in request order.
  // Free the pocket now and let yesterday's replies pass without payment.
  function dawn() {
    expired += asked.length
    for (const { release } of asked.splice(0)) release?.()
  }
  // The host has left, and this player looks after the fires of the walk from here on.
  function adopt() {
    if (away) {
      own.clear()
      for (const [id, fire] of away) {
        own.set(id, fire)
        next = max(next, id + 1)
      }
    }
    forget()
  }
  // A new morning: only the old rings of stones, and nothing in them.
  function fresh() {
    own.clear()
    for (const fire of campFires(player.surface)) own.set(fire.id, fire)
    revision++
  }
  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || s.onShoulders || !!s.wave || !!s.binoculars || s.fling < Infinity
  const warms = (f, far) => far < 3 && glow(f) > .12 && abs(f.y - player.surface(s.x, s.z)) < 1.5
  const eye = () => ({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z })
  function aimed() {
    const e = eye()
    let found, least = Infinity
    for (const f of fires().values()) {
      if (abs(f.x - s.x) > 4 || abs(f.z - s.z) > 4 || abs(f.y - e.y) > 3.4) continue
      const d = aimsAt(f, e, s.yaw, s.pitch)
      if (d < least) {
        least = d
        found = f
      }
    }
    return found
  }
  const spaced = ({ x, z }) => [...fires().values()].every(f => hypot(f.x - x, f.z - z) > apart)
  // The best spot in view, worked out again when they look elsewhere.
  function spot() {
    const at = aimedGround(eye(), s.yaw, s.pitch, player.surface), key = [at.x, at.z].map(v => Math.round(v * 6)) + ' ' + revision
    if (place?.key !== key) place = { key, at: around(at).find(p => hypot(p.x - s.x, p.z - s.z) > .95 && spaced(p) && clear(p.x, p.z)) }
    return place.at
  }

  // Clicking with sticks still only tends the fire. E can also reach into
  // pockets, but only at an actual hearth, never on arbitrary open ground.
  function options(pockets = false) {
    if (busy()) return []
    const fire = aimed()
    if (fire) {
      const list = [], warm = hot(fire)
      function prepare(from) {
        if (from === 'potato') {
          if (warm && fire.potatoes.length < mostPotatoes && bag.portions(from) && !bag.lent.has(from))
            list.push({ act: 'bury', fire })
          return
        }
        const id = skewerFor(s, bag, from)
        if (id && (warm || fire.wood)) list.push({ act: 'skewer', fire, from, id })
      }
      prepare(s.food)
      if (baked(fire)) list.push({ act: 'dig', fire })
      if (ready(fire)) list.push({ act: 'light', fire })
      const heat = pockets && warm && warms(fire, hypot(fire.x - s.x, fire.z - s.z)) && flaskOptions(s, bag).heat
      if (heat && s.finds !== 'sticks') list.push({ act: 'heat', fire })
      if (s.sticks && canAdd(fire)) list.push({ act: 'add', fire, count: sticksIn(fire), need: warm ? 0 : need })
      if (heat && s.finds === 'sticks') list.push({ act: 'heat', fire })
      if (pockets && (warm || fire.wood)) {
        for (const from of bag.foods()) if (from !== s.food) prepare(from)
      }
      return list
    }
    if (s.finds !== 'sticks' || !s.sticks || s.seat || s.jump || s.pitch < .42 || player.onRoof) return []
    const at = spot()
    return at ? [{ act: 'lay', ...at }] : []
  }
  const target = () => options()[0]

  // One of these happens to a fire, whoever does it. The host decides.
  function apply(deed, tell = send) {
    if (deed.act === 'lay') {
      if (!spaced(deed) || !clear(deed.x, deed.z)) return false
      const mine = [...own.values()].filter(f => !f.old)
      if (mine.length >= mostFires) {
        // The coldest one makes room.
        const spent = mine.filter(f => !hot(f)).sort((a, b) => b.cold - a.cold)[0]
        if (!spent) return false
        remove(spent)
      }
      const fire = makeFire(next++, deed.x, player.surface(deed.x, deed.z), deed.z, (deed.x * 7 + deed.z * 13) % 3)
      fire.wood = 1
      own.set(fire.id, fire)
      revision++
      sound('stick', fire)
      tell(writeFire(fire))
      return true
    }
    const fire = own.get(deed.id)
    if (!fire) return false
    const { act } = deed, before = { lit: fire.lit, wood: fire.wood }
    if (act === 'add' && !addStick(fire)) return false
    if (act === 'light' && !light(fire)) return false
    if (act === 'bury') {
      if (!hot(fire) || fire.potatoes.length >= mostPotatoes) return false
      fire.potatoes.push(0)
    }
    if (act === 'dig') {
      const i = fire.potatoes.findIndex(age => age >= bakeTime)
      if (i < 0) return false
      fire.potatoes.splice(i, 1)
    }
    noise(fire, before, act)
    tell(writeFire(fire))
    return true
  }
  function noise(fire, before, act) {
    const added = fire.wood > before.wood + .5
    if (fire.lit && !before.lit) sound(added ? 'catch' : 'light', fire)
    // A whole log has already landed with its own thud.
    if (added && fire.wood < before.wood + logWood / 2) sound('stick', fire)
    if (act === 'bury' || act === 'dig') sound('ash', fire)
  }
  function remove(fire) {
    own.delete(fire.id)
    revision++
    send('gone ' + fire.id)
  }

  // What it costs, and what comes of it. Paid back when the host says no.
  const pay = { lay: () => { s.sticks-- }, add: () => { s.sticks-- }, bury: () => bag.eatFood('potato') }
  const refund = { lay: () => gain(1), add: () => gain(1), bury: () => bag.buyFood('potato', 1) }
  // The host can refuse the fuel or food, or give us a baked potato.
  // Keep that much room until each reply arrives, even for repeated digs.
  const incoming = { lay: 'sticks', add: 'sticks', bury: 'potato', dig: 'fire-potato' }
  const gain = n => { s.sticks = min(handful.sticks, s.sticks + n) }
  function granted(act) {
    if (act !== 'dig') return
    bag.buyFood('fire-potato')
    hold('fire-potato')
    return 'fire-potato'
  }
  // Preparing the stick is local to the walker. Only roasting needs a hot fire.
  function skewer(from) {
    const id = skewerFor(s, bag, from)
    if (!id || busy() || s.mealAge < Infinity || !fits(id, from)) return false
    if (!bag.makeSkewer(from)) return false
    s.toasts[id] = 0
    hold(id)
    sound('skewer', s)
    return true
  }
  function use(job = target()) {
    if (!job) return
    const { act, fire, id, from } = job
    if (busy() || act === 'heat' || fire && fire !== aimed()) return
    if (act === 'skewer') return (hot(fire) || fire.wood) && onStick[from] === id && skewer(from) ? { act, gained: id } : { act, no: true }
    if (act === 'bury' && (!bag.portions('potato') || bag.lent.has('potato'))) return
    if ((act === 'add' || act === 'lay') && !s.sticks) return
    if (act === 'dig' && (foodCount(bag) >= roomFor || !fits('fire-potato'))) return { act, no: true }
    const deed = act === 'lay' ? { act, x: job.x, z: job.z } : { act, id: fire.id, fire }
    if (guest()) {
      if (asked.length > 5 || !ask(writeDeed(deed))) return { act, no: true }
      const id = incoming[act]
      asked.push({ act, release: id && bag.reserve(id, food(id)?.portions ?? 1) })
    } else if (!apply(deed)) return { act, no: true }
    pay[act]?.()
    if (act === 'lay' || act === 'add') s.stoking = 0
    // The next potato comes out of the bag.
    if (act === 'bury' && s.food === 'potato') hold(bag.portions('potato') ? 'potato' : null)
    if (act === 'lay') built++
    // A guest gets it when the host says so.
    const gained = guest() ? undefined : granted(act)
    return { act, ...(gained && { gained }) }
  }
  // A click with sticks in the hand lays one down.
  function stoke() {
    if (s.finds !== 'sticks' || s.stoking < stokeTime) return
    const job = target()
    if (!job || job.act === 'dig') return
    if (job.act !== 'light' || !canAdd(job.fire)) return use(job)
    return use({ act: 'add', fire: job.fire })
  }

  // Holding the button keeps the stick in the flames while they look at them.
  function over() {
    if (!isSkewer(s.food) || !s.foodLeft || busy()) return
    const fire = aimed()
    return fire && hot(fire) ? fire : undefined
  }
  const guarded = id => bag.craftGrade?.('guard') >= (id === 'fire-bread' || id === 'fire-sausage' ? 1 : 2)
  function press() {
    if (s.mealAge < Infinity || !over()) return false
    // Take the press while aiming at the fire so it can't start a bite.
    if (guarded(s.food) && s.toasts[s.food] >= golden[0]) return true
    return s.roasting = true
  }
  function release() {
    if (s.roasting) bag.keepToast(s.food, s.toasts[s.food])
    s.roasting = false
  }
  // The last bite has already returned the bare stick. The loaf or the
  // packet comes out again for the next one.
  function after(id) {
    if (!isSkewer(id)) return null
    eaten++
    return Object.keys(onStick).find(from => onStick[from] === id && bag.portions(from)) ?? null
  }

  function receive(text) {
    if (typeof text !== 'string') return
    if (expired && (text === 'yes' || text === 'no' || text.startsWith('yes '))) {
      expired--
      return
    }
    if (text === 'yes' || text === 'no') {
      const { act, release } = asked.shift() ?? {}
      release?.()
      if (text === 'no') refund[act]?.()
      return { gained: text === 'yes' ? granted(act) : undefined }
    }
    if (!guest()) return
    if (text === 'all') {
      forget()
      fires()
      return true
    }
    const list = fires(), gone = /^gone ([1-9]\d{0,9})$/.exec(text)
    if (gone) {
      revision++
      return list.delete(Number(gone[1]))
    }
    const receipt = text.startsWith('yes ')
    const fire = readFire(receipt ? text.slice(4) : text)
    if (!fire) return
    const known = list.get(fire.id)
    if (!known && list.size > 40) return
    if (!known) {
      list.set(fire.id, fire)
      revision++
      sound('stick', fire)
    } else {
      const before = { lit: known.lit, wood: known.wood }, { heat } = known, buried = known.potatoes.length
      Object.assign(known, fire, { old: known.old })
      // The flames follow by themselves.
      if (abs(heat - fire.heat) < .3) known.heat = heat
      noise(known, before, known.potatoes.length !== buried ? 'bury' : 'light')
    }
    return receipt ? receive('yes') : true
  }
  // Someone on the walk wants to do something to a fire.
  function requested(text, { x, z }, tell) {
    const deed = readDeed(text), at = deed && (deed.act === 'lay' ? deed : own.get(deed.id))
    return !!at && hypot(at.x - x, at.z - z) < 4.5 && apply(deed, tell)
  }
  // Everything a friend who has just come needs to know.
  const news = () => ['all', ...[...own.values()].filter(f => !f.old || f.wood || f.coal || f.heat || f.potatoes.length).map(writeFire)]

  // The fires of this player's own forest, over a refresh.
  const keep = () => news().slice(1)
  function rekindle(texts) {
    if (!Array.isArray(texts)) return
    for (const text of texts.slice(0, 40)) {
      const fire = typeof text === 'string' && readFire(text), known = fire && own.get(fire.id)
      if (known) Object.assign(known, fire, { old: known.old })
      else if (fire && fire.id >= 100) {
        own.set(fire.id, fire)
        next = max(next, fire.id + 1)
      }
    }
    revision++
  }

  function step(dt) {
    let moving = false
    clock += dt
    const remind = clock > reminder, wet = wetness(s.weather), hosting = !guest()
    if (remind) clock = 0
    if (s.thermal) s.thermal.fire = false
    for (const f of [...fires().values()]) {
      const alight = f.heat || f.coal
      burn(f, dt, wet)
      const far = hypot(f.x - s.x, f.z - s.z)
      if (alight && far < 160) moving = true
      if (s.thermal && warms(f, far)) s.thermal.fire = true
      if (hosting && !f.old && f.cold > coldLife && far > 5) remove(f)
      else if (hosting && remind && hot(f)) send(writeFire(f))
      if (drawn && f.seen === undefined && far < 36) {
        // Stand on the ground you see. It is measured a little at a time.
        const seen = drawn(f.x, f.y, f.z)
        if (Number.isFinite(seen)) {
          f.seen = max(-.12, min(.2, seen - f.y))
          moving = true
        }
      }
      // Too hot to walk through. Anyone may still jump over it.
      if (s.mode === 'walk' && !s.seat && far < ring + .14 && s.jump < .3 && !player.climbing && (f.wood || f.heat > .02 || f.burnt)) {
        const dx = far > .01 ? (s.x - f.x) / far : 1, dz = far > .01 ? (s.z - f.z) / far : 0, x = f.x + dx * (ring + .15), z = f.z + dz * (ring + .15)
        if (!player.blockedAt(x, z, player.surface(x, z) + .5)) {
          s.x = x
          s.z = z
          moving = true
        }
      }
    }
    if (s.stoking < stokeTime) {
      s.stoking = s.stoking + dt < stokeTime ? s.stoking + dt : Infinity
      moving = true
    }
    const fire = s.roasting && over()
    if (s.roasting && !isSkewer(s.food)) s.roasting = false
    if (fire) {
      const id = s.food
      const before = s.toasts[id], brown = toasted(id, before, dt, fire)
      if (brown >= golden[0] && guarded(id)) {
        // Stop even when one long frame would char it. Never undo earlier browning.
        s.toasts[id] = max(before, golden[0])
        release()
      } else s.toasts[id] = brown
      sizzle -= dt
      // Space out the crackles as the food dries. Leave the final tenth
      // for the last sound to die away before the food turns to charcoal.
      if (sizzle <= 0 && brown > .06 && brown < .9) {
        const dry = max(0, (brown - golden[1]) / (.9 - golden[1]))
        sizzle = 1.9 + dry
        sound(id === 'fire-sausage' ? 'sizzle' : 'toast', fire, 1 - dry)
      }
    } else sizzle = 0
    const reach = fire && s.roasting ? 1 : 0
    if (reach !== s.roastReach) {
      s.roastReach += (reach - s.roastReach) * (1 - exp(-dt * 7))
      if (abs(reach - s.roastReach) < .004) s.roastReach = reach
      moving = true
    }
    return moving
  }
  return {
    target, options, use, skewer, stoke, press, release, after, step, receive, requested, news, keep, rekindle, adopt, fresh, dawn,
    get fires() { return fires() },
    // Recheck the actual fire at the moment the flask is used. A friend
    // may have left the walk or the coals may have gone out in the meantime.
    get canHeatFlask() {
      if (busy()) return false
      for (const f of fires().values()) if (hot(f) && warms(f, hypot(f.x - s.x, f.z - s.z))) return true
      return false
    },
    around: () => [...fires().values()],
    // A whole log, carried here by two.
    feed({ id }) {
      const fire = own.get(id)
      if (!fire) return
      const before = { lit: fire.lit, wood: fire.wood }
      fire.wood = min(most + logWood, fire.wood + logWood)
      fire.cold = 0
      if (hot(fire)) fire.lit = fire.burnt = true
      noise(fire, before, 'add')
      send(writeFire(fire))
    },
    get revision() { return revision },
    // The nearest burning one, for its sound.
    nearest() {
      let best, least = Infinity
      for (const f of fires().values()) {
        const d = hypot(f.x - s.x, f.z - s.z)
        if (glow(f) > .02 && d < least) {
          least = d
          best = f
        }
      }
      return best && { x: best.x, y: best.y, z: best.z, heat: best.heat, coal: best.coal, distance: least }
    },
    status: () => {
      const job = target()
      return {
        offer: job?.act ?? null, roasting: s.roasting, over: !!over(), toasts: { ...s.toasts }, built, eaten,
        fires: Array.from(fires().values(), f => ({ id: f.id, x: f.x, y: f.y, z: f.z, sticks: sticksIn(f), lit: f.lit, heat: f.heat, coal: f.coal, power: toastPower(f), potatoes: f.potatoes.map(Math.round), old: !!f.old }))
          .sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z)).slice(0, 4),
      }
    },
  }
}
