import { dishOf, recipes } from './cookPlan.js'
import { heatingBeat, stove } from './cooking.js'
import { food, foodCount, roomFor } from './foodPlan.js'
import { flatStep } from './flatPlan.js'
import { flatRoom } from './stairPlan.js'
import { story } from './gameMode.js'
import { apply, boilTime, breakfastAt, bun, bunAt, chairs, fresh, full, glass, hot, kettleAt, places, readDeed, readTea, spans, spot, steaming, tableTop, teapotAt, worktop, writeDeed, writeTea } from './teaPlan.js'

const { hypot, min, sin, cos } = Math
const kettle = spot(kettleAt, worktop + .12), teapot = spot(teapotAt, tableTop + .07), hob = spot(stove)
const cups = places.map(at => spot(at, tableTop + .06))
const breakfast = [
  { bit: 1, act: 'take', id: glass, at: spot(breakfastAt, tableTop + .06) },
  { bit: 2, act: 'bun', id: bun, at: spot(bunAt, tableTop + .035) },
]
const flat = (a, b) => hypot(a.x - b.x, a.z - b.z)

// Making tea in the kitchen of the flat, and pouring it for whoever sits at
// the table. Everybody on a walk shares one kettle, one pot and the glasses.
// The host has the last word, so that two people cannot take the same glass.
export function teaPlay({ s, bag, hold, offBy, fits = () => true, sound = () => {}, friends = () => [], slot = () => 0, guest = () => false,
  send = () => {}, ask = () => false, treated = () => {}, clock = () => performance.now() }) {
  const tea = s.tea = {
    ...fresh(), act: null, since: places.map(() => Infinity), brewed: Infinity, poured: 0,
    // Each walker has a place of their own. A host's kettle updates and
    // changes of seat cannot refill anyone's plate.
    get placemat() { return story() && s.watch?.day > 0 },
    get breakfast() { return this.placemat ? 3 & ~bag.breakfast : 0 },
  }
  let waiting = 0, last = clock(), day = s.watch?.day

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
  function atKettle() {
    if (s.seat || s.food && (dishOf(s.food) || s.food === 'thermos') || s.pot && recipes.get(s.pot.dish).on === 'kettle') return
    const facing = p => {
      const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
      return far < 1.45 ? (dx * -sin(s.yaw) + dz * -cos(s.yaw)) / far : -1
    }
    const straight = facing(kettle)
    if (straight < .62 || straight < facing(hob)) return
    if (hot(tea)) return { act: 'brew', off: 0 }
    if (tea.boil === null && !tea.pot) return { act: 'boil', off: 0 }
  }
  function atTable() {
    if (flat(teapot, s) > 1.55) return
    // Your own glass is right under your nose, wherever you look at the table.
    const list = guests(), offers = [], mine = s.pitch > .1 ? .08 : 1
    for (const item of breakfast) {
      if (tea.breakfast & item.bit) offers.push({ act: item.act, breakfast: item, off: offBy(item.at) })
    }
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
    if (!ask(writeDeed({ act, place }))) return
    waiting = 1.5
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
    const news = readTea(text)
    if (!news) return false
    news.tea.cups.forEach((some, i) => { if (some && !tea.cups[i]) tea.since[i] = Infinity })
    Object.assign(tea, news.tea)
    if (news.done) show(news.done)
    else {
      tea.act = null
      waiting = 0
    }
    return true
  }
  function reset(count = 0, walkers = 0) {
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
    // Steam only has to move for somebody who is there to see it.
    const lively = tea.boil !== null || tea.act || tea.pot && tea.brewed < steaming || tea.cups.some((n, i) => n && tea.since[i] < steaming) ||
      (tea.breakfast & 1) && tea.poured < steaming
    return !!lively && s.stairStep === flatStep && flat(teapot, s) < 7
  }
  // A page in the background stands still, but its guests go on.
  function catchUp() {
    const gap = (clock() - last) / 1000
    if (gap > .5) step(gap)
  }
  return {
    target, use, requested, match, step, row: () => writeTea(tea), fresh: reset,
    status: () => {
      const found = target()
      return { boil: tea.boil, hot: hot(tea), pot: tea.pot, cups: [...tea.cups], ...(tea.breakfast && { breakfast: tea.breakfast }), busy: tea.act?.act ?? null, offer: found ? { act: found.act, ...(found.place !== undefined && { place: found.place }), ...(found.who && { who: found.who.me ? 'me' : found.who.slot }) } : null }
    },
  }
}
