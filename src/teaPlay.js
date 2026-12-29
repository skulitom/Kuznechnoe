import { dishOf, recipes } from './cookPlan.js'
import { heatingBeat, stove } from './cooking.js'
import { food, foodCount, mealTime, roomFor } from './foodPlan.js'
import { flatStep } from './flatPlan.js'
import { flatRoom } from './stairPlan.js'
import { story } from './gameMode.js'
import { apply, boilTime, breakfastAt, breakfastDishes, breakfastPlaces, mealAt, chairs, fresh, full, glass, hot, kettleAt, places, readDeed, readTea, spans, spot, steaming, sugarAt, lumpDrop, lumpTime, tableTop, teapotAt, worktop, writeDeed, writeTea } from './teaPlan.js'

const { hypot, min, sin, cos } = Math
const kettle = spot(kettleAt, worktop + .12), teapot = spot(teapotAt, tableTop + .07), hob = spot(stove)
const sugar = spot(sugarAt, tableTop + .09)
const cups = places.map(at => spot(at, tableTop + .06))
const servings = (cup, plate) => [
  { bit: 1, act: 'take', id: glass, at: spot(cup, tableTop + .06) },
  { bit: 2, act: 'meal', at: spot(plate, tableTop + .035) },
]
const breakfast = servings(breakfastAt, mealAt)
const laid = breakfastPlaces.map(p => servings(p.cup, p.meal))
const flat = (a, b) => hypot(a.x - b.x, a.z - b.z)

// Making tea in the kitchen of the flat, and pouring it for whoever sits at
// the table. Everybody on a walk shares one kettle, one pot and the glasses.
// The host has the last word, so that two people cannot take the same glass.
export function teaPlay({ s, bag, hold, offBy, fits = () => true, sound = () => {}, friends = () => [], slot = () => 0, guest = () => false,
  send = () => {}, ask = () => false, treated = () => {}, clock = () => performance.now() }) {
  const tea = s.tea = {
    ...fresh(), spoon: Infinity, act: null, since: places.map(() => Infinity), brewed: Infinity, poured: 0,
    // Each walker has a place of their own. A host's kettle updates and
    // changes of seat cannot refill anyone's plate.
    get placemat() { return story() && s.watch?.day > 0 },
    get lumps() { return bag.teaLumps },
    get addingSugar() { return this.spoon < lumpTime },
    get day() { return this.placemat ? s.watch.day : 0 },
    get jolt() { return s.routine?.jolt ?? 0 },
    get dish() { return this.placemat ? breakfastDishes[s.season] ?? breakfastDishes[1] : undefined },
    get breakfast() { return this.placemat ? 3 & ~bag.breakfast : 0 },
    get mySlot() { return slot() },
    // Keep the shared teapot independent of the servings saved with each bag.
    // A gap in the seating order stays empty. A cleared mat stays on the table.
    get settings() {
      if (!this.placemat) return null
      const other = friends()
      if (!other.length) return null
      const table = laid.map(() => null)
      for (const p of other) {
        if (laid[p.slot]) table[p.slot] = p.breakfastDay === s.watch.day ? p.breakfast : 3
      }
      table[this.mySlot] = this.breakfast
      return table
    },
  }
  let previous, previousDish, waiting = 0, last = clock(), day = s.watch?.day
  // A guest can still use the rest of their pockets while a glass is
  // on its way. Only the request for this place can receive that glass.
  let taking, replies = false, expired = 0
  function clearTake() {
    taking?.release?.()
    taking = undefined
    waiting = 0
  }
  function disconnect() {
    clearTake()
    replies = false
    expired = 0
  }
  function dawn() {
    // A second request can be for the very same seat. Consume the old
    // reply in order without handing over a glass or clearing the new one.
    if (taking && replies) expired++
    clearTake()
  }

  const here = () => s.mode === 'walk' && !s.wave && !s.binoculars && s.stairStep === flatStep && flatRoom(s.x, s.z) === 'kitchen'
  // Everybody at the table, by the place of their seat.
  function guests() {
    const list = places.map(() => null)
    const sitting = [...friends().filter(p => p.seatYaw != null).map(p => ({ slot: p.slot, x: p.x, y: p.y, z: p.z, food: p.food })), ...(s.seat ? [{ me: true, x: s.x, z: s.z, food: s.food }] : [])]
    for (const p of sitting) {
      if (!p.me && Math.abs(p.y - hob.y) > 1.2) continue
      const far = chairs.map(c => flat(c, p)), near = min(...far)
      if (near < .45) list[far.indexOf(near)] = p
    }
    return list
  }
  function facingKettle() {
    if (s.seat || dishOf(s.food) || s.finds === 'blueberries' || s.pot && recipes.get(s.pot.dish).on === 'kettle') return false
    const facing = p => {
      const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
      return far < 1.45 ? (dx * -sin(s.yaw) + dz * -cos(s.yaw)) / far : -1
    }
    const straight = facing(kettle)
    return straight >= .62 && straight >= facing(hob)
  }
  function atKettle() {
    if (!facingKettle()) return
    if (hot(tea)) return { act: 'brew', off: 0 }
    if (tea.boil === null && !tea.pot) return { act: 'boil', off: 0 }
  }
  function atTable() {
    if (flat(teapot, s) > 1.55) return
    // Your own glass is right under your nose, wherever you look at the table.
    const list = guests(), offers = [], mine = s.pitch > .1 ? .08 : 1
    if (tea.placemat && s.food === glass && s.foodLeft === full && s.mealAge >= mealTime.drink &&
        tea.lumps < 2 && !tea.addingSugar && !s.hold && !(s.fling < Infinity)) {
      const off = offBy(sugar)
      if (off < .09) offers.push({ act: 'sugar', off })
    }
    const settings = tea.settings
    const own = settings ? laid[tea.mySlot] : breakfast
    for (const item of own) {
      if (tea.breakfast & item.bit) offers.push({ act: item.act, breakfast: { ...item, id: item.id ?? tea.dish }, off: offBy(item.at) })
    }
    // In a crowded place setting a friend's plate may be only a few degrees
    // from our glass. Don't reach past their saucer or pour through it.
    settings?.forEach((left, i) => {
      if (!left || i === tea.mySlot) return
      for (const item of laid[i]) {
        if (!(left & item.bit)) continue
        const off = offBy(item.at)
        if (off < .07) offers.push({ act: 'wait', off })
      }
    })
    // Somebody standing has to look at it, or could not sit down any more.
    const pot = (s.seat ? .35 : 1) * offBy(teapot)
    if (hot(tea)) offers.push({ act: 'brew', off: min(pot, .4 * offBy(teapot)) })
    tea.cups.forEach((some, place) => {
      const who = list[place], off = (s.seat && (who || some) ? .8 : 1.7) * offBy(cups[place])
      if (some) offers.push({ act: 'take', place, off: who?.me ? min(off, mine) : off })
      else if (tea.pot) offers.push({ act: 'pour', place, who, off: who && !who.me ? min(off, offBy({ x: who.x, y: who.y + .75, z: who.z })) : off })
    })
    if (tea.pot) {
      // From the pot itself: for yourself first, then for a friend with
      // nothing to drink, and then wherever there is room.
      const free = i => !tea.cups[i], thirsty = i => list[i] && free(i) && list[i].food !== glass
      const order = [i => thirsty(i) && list[i].me, thirsty, i => !s.seat && free(i)]
      const near = places.map((_, i) => i).sort((a, b) => flat(cups[a], s) - flat(cups[b], s))
      const place = order.map(test => near.find(test)).find(i => i !== undefined)
      if (place !== undefined) offers.push({ act: 'pour', place, who: list[place], off: list[place]?.me ? min(pot, mine) : pot })
    }
    const best = offers.reduce((a, b) => b.off < a.off ? b : a, { off: .21 })
    return best.act && best
  }
  function target() {
    if (!here()) return
    // Nothing else is offered at the table until the glass is full.
    if (tea.act || waiting > 0) return flat(teapot, s) < 1.55 || tea.act?.act === 'brew' ? { act: 'wait', off: 0 } : undefined
    return atKettle() || atTable()
  }

  // Everybody sees and hears it happen.
  function show({ act, place, by }) {
    if (spans[act]) tea.act = { act, place, age: 0 }
    if (act === 'pour') tea.since[place] = 0
    if (act === 'brew') tea.brewed = 0
    if (act === 'take') sound('dish', cups[place], .5)
    if (by === slot()) {
      waiting = 0
      if (act === 'take') {
        bag.buyFood(glass)
        hold(glass, 'reach', cups[place])
      }
    } else if (act === 'pour' && guests()[place]?.me) treated(by)
  }
  function perform(what, by) {
    if (tea.act || !apply(tea, what.act, what.place)) return false
    send(`${writeTea(tea)} ${by} ${writeDeed(what)}`)
    show({ ...what, by })
    return true
  }
  function use() {
    const found = target()
    if (!found || found.act === 'wait') return
    const { act, place } = found
    if (act === 'sugar') {
      tea.spoon = 0
      sound('dish', sugar, .35)
      return act
    }
    if (found.breakfast) {
      const { id, at } = found.breakfast
      if (foodCount(bag) >= roomFor || !fits(id)) return 'full'
      if (!bag.takeBreakfast(id)) return
      sound('dish', at, .5)
      hold(id, 'reach', at)
      return act
    }
    if (act === 'take' && (foodCount(bag) >= roomFor || !fits(glass))) return 'full'
    if (!guest()) return perform({ act, place }, slot()) && act
    if (act === 'take') taking = { place, release: bag.reserve(glass, full) }
    waiting = taking && replies ? Infinity : 1.5
    if (!ask(writeDeed({ act, place }))) {
      clearTake()
      return
    }
    return act
  }
  // A friend asks, and is close enough to do it.
  function requested(text, pose, by) {
    const what = readDeed(text)
    if (!what) return false
    catchUp()
    const at = what.place === undefined ? [kettle, teapot] : [cups[what.place]]
    return at.some(p => flat(p, pose) < 2.2) && Math.abs(pose.y - hob.y) < 1.2 && perform(what, by)
  }
  function match(text) {
    if (guest() && text === 'no') {
      if (expired) expired--
      else clearTake()
      return true
    }
    const first = guest() && typeof text === 'string' && text.startsWith('all ')
    const news = readTea(first ? text.slice(4) : text)
    if (!news) return false
    if (first) {
      replies = true
      expired = 0
    }
    if (news.done?.act === 'take') {
      const mine = news.done.by === slot()
      if (mine && expired) {
        expired--
        return true
      }
      if (mine && taking?.place !== news.done.place) return false
      if (mine || !replies && taking?.place === news.done.place) clearTake()
    }
    news.tea.cups.forEach((some, i) => { if (some && !tea.cups[i]) tea.since[i] = Infinity })
    Object.assign(tea, news.tea)
    if (news.done) show(news.done)
    else {
      tea.act = null
      clearTake()
    }
    return true
  }
  // Only an actual first mouthful counts. The folded print can remember
  // the wearer's own cup, never a friend's kettle or a glass given away.
  function sip(n = 0) {
    if (!tea.placemat || s.food !== glass || s.foodLeft !== full - 1) return 0
    tea.spoon = Infinity
    if (here() || n) bag.rememberTea(n)
    return n
  }
  function reset(count = 0, walkers = 0) {
    tea.spoon = Infinity
    const table = fresh()
    if (count && !guest()) {
      table.cups.fill(full, 0, min(count, walkers, chairs.length))
      if (count > walkers) table.cups[places.length - 1] = full
    }
    return match(writeTea(table))
  }
  function step(dt) {
    last = clock()
    waiting -= dt
    if (!guest() && (taking || replies)) disconnect()
    // Earlier hosts are silent on refusal. Free the pocket after the
    // usual pause, but still recognise a late answer for this cup.
    if (taking?.release && !replies && waiting <= 0) {
      taking.release()
      taking.release = null
    }
    if (day !== s.watch?.day || s.food !== glass || s.foodLeft !== full || !tea.placemat) tea.spoon = Infinity
    else if (tea.addingSugar) {
      const before = tea.spoon
      tea.spoon += dt
      if (before < lumpDrop && tea.spoon >= lumpDrop && bag.sweetenTea()) sound('clink', s, .42)
    }
    if (tea.boil !== null) {
      const before = tea.boil
      tea.boil += dt
      if (heatingBeat(before, tea.boil, boilTime)) sound('kettle', kettle)
      if (hot(tea) && !hot({ boil: before })) sound('clink', kettle, .3)
    }
    if (tea.act) {
      const { act } = tea.act, { time, flow } = spans[act], before = tea.act.age
      tea.act.age += dt
      if (before < flow[0] && tea.act.age >= flow[0] && tea.act.age < flow[1]) {
        if (act === 'brew') sound('pour', teapot)
        else sound('fillCup', cups[tea.act.place])
      }
      if (tea.act.age >= time) tea.act = null
    }
    tea.brewed += dt
    // Guests see the new day on their watch without setting the shared table.
    if (day !== s.watch?.day) {
      day = s.watch?.day
      tea.poured = 0
    }
    tea.poured += dt
    tea.since = tea.since.map(age => age + dt)
    // A friend can clear a cold plate while we stand still by the table.
    if (s.stairStep !== flatStep || flat(teapot, s) >= 7) return false
    const settings = tea.settings
    const changed = previousDish !== tea.dish || (settings ? settings.some((left, i) => left !== previous?.[i]) : !!previous)
    previousDish = tea.dish
    previous = settings
    const lively = tea.boil !== null || tea.act || tea.pot && tea.brewed < steaming || tea.cups.some((n, i) => n && tea.since[i] < steaming) ||
      tea.poured < steaming && (settings ? settings.some(left => left & 1) : tea.breakfast & 1)
    return changed || !!lively || tea.addingSugar
  }
  // A page in the background stands still, but its guests go on.
  function catchUp() {
    const gap = (clock() - last) / 1000
    if (gap > .5) step(gap)
  }
  return {
    target, use, sip, requested, match, step, disconnect, dawn, row: () => writeTea(tea), fresh: reset,
    atKettle: () => here() && !tea.act && waiting <= 0 && facingKettle(),
    status: () => {
      const found = target(), settings = tea.settings
      return { ...(tea.lumps && { lumps: tea.lumps }), boil: tea.boil, hot: hot(tea), pot: tea.pot, cups: [...tea.cups], ...(tea.dish && { dish: tea.dish }), ...(tea.breakfast && { breakfast: tea.breakfast }), ...(settings && { settings }), busy: tea.act?.act ?? null, offer: found ? { act: found.act, ...(found.place !== undefined && { place: found.place }), ...(found.who && { who: found.who.me ? 'me' : found.who.slot }) } : null }
    },
  }
}
