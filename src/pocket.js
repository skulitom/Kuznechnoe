import { cats, albumCats, visitors } from './cats.js'
import { periods } from './conditions.js'
import { hiders } from './hiders.js'
import { camps, isSkewer } from './firePlan.js'
import { fishIds, isFish, rodId } from './fishPlan.js'
import { isMushroom, mushroomIds } from './mushroomPlan.js'
import { secrets } from './secrets.js'
import { canIds } from './sprayPlan.js'
import { crackerIds, isCracker } from './crackerPlan.js'
import { count, dishIds, fireIds, food, foodCount, foodIds, isDevice, isRest, roomFor, single } from './foodPlan.js'
import { findOrder, handful, mouthful } from './foragePlan.js'
import { isPart, partIds } from './partPlan.js'
import { isRare, rareIds } from './rarePlan.js'
import { dialId, readSockets, sockets, validDial } from './dialPlan.js'
import { hookId, strandKind, wireId } from './strandTools.js'
import { mapperId } from './mapperPlan.js'
import { deckId, isTape, secretTapes } from './tapeList.js'
import { places } from './places.js'
import { toolClips } from './wornTools.js'
import { ropeId } from './ropePlan.js'
import { discId, sledId } from './sledPlan.js'
import { shoeRack, layerRack } from './shoes.js'
import { story, ownKey } from './gameMode.js'
import { badges, collected, goals, sealed } from './badges.js'
import { readEntry, tops } from './summitPlan.js'

// Match the existing stable English IDs. The names used by the petting prompt
// are in the accusative, whereas the album needs the nominative.
export const album = {
  Ryzhik: ['Рыжик', 'У «Солнышка»', 'By Solnishko'],
  Busya: ['Буся', 'У вокзала', 'At the station'],
  Dymok: ['Дымок', 'У фонтана', 'By the fountain'],
  Marusya: ['Маруся', 'У стадиона', 'School stadium'],
  Barsik: ['Барсик', 'У «Вулкана»', 'By Vulkan'],
  Persik: ['Персик', 'Пляж Окунёвки', 'Okunovka Beach'],
  Sonya: ['Соня', 'У храма', 'By the church'],
  Nyusha: ['Нюша', 'В квартире на втором этаже', 'In the second-floor flat'],
  Sima: ['Сима', 'Развилка у прудов', 'Pond junction'],
  Luna: ['Луна', 'У дома отдыха бригад', 'Railway rest house'],
  Iskra: ['Искра', 'За «Пятёрочкой»', 'Behind Pyaterochka'],
  Nochka: ['Ночка', 'Верхний двор', 'Priozerskoye 17'],
  Snezhok: ['Снежок', 'У хоккейной коробки', 'Hockey rink'],
  Plyushka: ['Плюшка', 'У больницы', 'By the hospital'],
  Kaplya: ['Капля', 'У «Сорока ступенек»', 'Forty Steps'],
  Tuman: ['Туман', 'У лесного пруда', 'Forest pond'],
  Luchik: ['Лучик', 'На площади у бюста', 'Square by the bust'],
  Metel: ['Метель', 'У Камнетёса', 'Stonemason park'],
  // What there is to know about the hidden ones before that is on their posters, in posterPlan.js.
  Zaychik: ['Зайчик', 'В вагоне электрички', 'In a carriage of the train'],
  Pugovka: ['Пуговка', 'На стеллаже в «Умке»', 'On a shelf in Umka'],
  Tishka: ['Тишка', 'Последний этаж, Новостроек 4', 'Top floor, 4 Novostroyek'],
  Volt: ['Вольт', 'На пульте старой подстанции', 'On the desk of the old substation'],
  Vintik: ['Винтик', 'На старом телевизоре у «Солнышка»', 'On the old television near Solnishko'],
  Kirpich: ['Кирпич', 'В баке водонапорной башни', 'In the tank of the water tower'],
  Ozornik: ['Озорник', 'На крыше гаража над будкой', 'On the garage above the kennel'],
  Ryska: ['Рыська', 'У тура на скале с видом на храм', 'By the cairn on the church overlook'],
  Ugolyok: ['Уголёк', 'У кострища в лесу на северо-востоке', 'By a fire ring in the northeast woods'],
}

// All there is about the others until you have met them. The street cats walk about, so the phone
// says where one was seen last.
export const rumours = {
  Nyusha: ['На улицу только смотрит', 'Only ever looks out at the street'],
  Luna: ['Встречает ночную смену там, где спят машинисты', 'Meets the night shift where the train drivers sleep'],
  Iskra: ['Вечером у вольера, ночью за магазином', 'By the dog run at dusk, behind the shop at night'],
  Nochka: ['Чёрная, как верхний двор, когда все спят', 'As dark as the upper courtyard when everybody is asleep'],
  Snezhok: ['Приходит, когда на коробке встаёт лёд', 'Comes when there is ice on the hockey rink'],
  Plyushka: ['Когда всё заметёт, сидит у больницы', 'Sits by the hospital when everything is under snow'],
  Kaplya: ['Все бегут под крышу, а она выходит на ступеньки', 'While all run for shelter, she comes out onto the steps'],
  Tuman: ['Пруда не видно, а он где-то там ходит', 'The pond is out of sight, and he is walking there somewhere'],
  Luchik: ['На рассвете на площади, вечером у вольера', 'On the square at dawn, by the dog run at dusk'],
  Metel: ['Ночью в снегопад кто-то обходит Камнетёса', 'On a night of falling snow, somebody walks round the Stonemason'],
}

// Keep the old lake colourways available, including the selected one in a v1 save.
export const themes = {
  default: ['Озеро', 'Lake', '#68b5d9'],
  lagoon: ['Лагуна', 'Lagoon', '#33c7b6'],
  ember: ['Янтарь', 'Amber', '#f49a57'],
  lilac: ['Сирень', 'Lilac', '#bb86ee'],
  signal: ['Сигнал', 'Signal', '#183b68'],
}

// The first ten places have number keys. A new thing takes the first free one, so gaps
// fill up in order, and keeps it for as long as you have any. Once all ten are taken, the next thing
// waits in the bag until one is free. What counts as one thing in the bag also shares a number: all
// the mushrooms, fish, radio parts, rare rockets and cassettes, and everything empty.
export const slotKeys = '1234567890'
export const slotOf = id => isRest(id) ? 'rests' : isTape(id) ? 'tapes' : isMushroom(id) ? 'mushrooms' : isFish(id) ? 'fish' : isPart(id) ? 'parts' : isRare(id) ? 'rares' : id
const kept = new Set(['lens', 'rockets', 'sparklers', 'snowball', ...canIds, ...crackerIds, ...findOrder, ...foodIds.map(slotOf)])
const gearSlots = new Set(['helmet', 'watch', 'light', 'backpack', ...shoeRack.map(p => p.id), ...layerRack.map(p => p.id)])
const validPlace = (id, pos) => (kept.has(id) || gearSlots.has(id)) && Number.isInteger(pos) && pos >= 0 && pos < 100
const equipment = new Set(['whistle', 'thermos', rodId, ropeId, sledId, discId])
const isDigit = digit => typeof digit === 'string' && /^[0-9]$/.test(digit)

// Only stacks completely described by their id and quantity can travel.
// Skewers have a cooking state, and burs can be fresh or dry.
const looseFinds = findOrder.filter(id => id !== 'burs')
const packable = new Set(foodIds.filter(id => !single(id) && !isSkewer(id) &&
  (isPart(id) || isFish(id) || ['drink', 'bite', 'bag', 'cook'].includes(food(id).way))))
const validSource = source => typeof source === 'string' && /^[a-z0-9:.,_+-]{1,96}$/i.test(source)
function validStack(id, n) {
  return Number.isSafeInteger(n) && n > 0 &&
    (looseFinds.includes(id) ? n <= handful[id] : packable.has(id) && n <= roomFor * food(id).portions)
}
function readParcel(value) {
  if (!story() || !value || !validSource(value.source) || typeof value.ready !== 'boolean' || !validStack(value.id, value.count)) return null
  return { id: value.id, count: value.count, source: value.source, ready: value.ready }
}

export function heldItem(s) {
  if (s.can) return s.can
  if (s.cracker) return s.cracker
  if (s.finds) return s.finds
  if (s.food) return slotOf(s.food)
  if (s.lens) return 'lens'
  if (s.rocket) return 'rockets'
  if (s.sparkler) return 'sparklers'
  if (s.snowball) return 'snowball'
}

export function slotKey(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.target?.isContentEditable ||
    ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target?.tagName)) return
  // Physical number row still works while holding Shift to run.
  if (/^Digit[0-9]$/.test(e.code)) return e.code.at(-1)
  if (/^[0-9]$/.test(e.key)) return e.key
}

const catIds = albumCats.map((c) => c.name), hidingIds = hiders.map(c => c.name), openIds = catIds.filter(id => !hidingIds.includes(id))
const neighbours = ['vera', 'tamara', 'pavel']
const secretIds = secrets.map((e) => e.id)
const berryIds = Object.keys(mouthful)
// What only counts once of each kind: fish caught, mushrooms picked, paint found, old campfires
// come across, hidden cassettes and strange devices found, and seasons walked in.
const noted = { tapes: secretTapes, devices: [mapperId, dialId, hookId, wireId], fishes: fishIds, mushrooms: mushroomIds, paint: canIds, rings: camps.map((_, i) => i), seasons: [0, 1, 2, 3], clean: ['flush', 'hands', 'shower'] }
const placeIds = places.map(p => p.id), topIds = tops.map(top => top.id)
// The numbers of the climbing log in metres, and the most each can sensibly be: the highest wall without
// touching the ground, all the way up rock put together, the highest point on foot and the longest fall.
const metres = { wall: 200, up: 1e6, high: 200, fall: 200 }
const mostSignatures = 60
// How far from a bin a throw has to start to be worth telling, in metres.
export const longThrow = 5.6
const point = at => Array.isArray(at) && at.length === 2 && at.every(v => Number.isFinite(v) && Math.abs(v) < 5000)
const known = (values, ids) => new Set(ids.filter((id) => Array.isArray(values) && values.includes(id)))

// Chrome can give the standalone file a fresh localStorage on reload.
// Keep a tab copy there, without shadowing shared progress on the website.
function offlineTab() {
  try {
    if (globalThis.location?.protocol === 'file:') return sessionStorage
  } catch {
    // Some browser profiles disable both storage APIs.
  }
}

function readKerchief(v) {
  if (v?.met !== true) return null
  const tea = v.tea === true, mark = v.mark === true, inside = v.inside === true
  const days = Number.isInteger(v.days) && v.days >= 0 && v.days < 100 ? v.days : 0
  return { met: true, tea, mark, inside, days, pocket: tea && (mark || inside) }
}

// `counted` hears about each new thing of a kind that is counted: which one, how many there are
// now and how many it takes.
export function pocket(notify = () => {}, storage = () => localStorage, tab = offlineTab(), counted = () => {}) {
  const key = ownKey('pocket.v1')
  let data, saved = true
  try {
    data = JSON.parse(storage().getItem(key) ?? 'null')
  } catch {
    data = null
    saved = false
  }
  if (!data && tab) {
    try {
      data = JSON.parse(tab.getItem(key))
      if (data) saved = false
    } catch {
      // An unreadable backup should not prevent a fresh walk.
    }
  }
  data ||= {}
  const cans = known(data.cans, canIds)
  for (const change of ['add', 'delete']) cans[change] = id => {
    const done = Set.prototype[change].call(cans, id)
    save()
    return done
  }
  // Everybody starts with a pair of binoculars. Those left lying in the town stay there, see
  // keepsakes in main.js.
  let lenses = Number.isSafeInteger(data.lenses) && data.lenses >= 0 ? data.lenses : 1
  function numbers(from) {
    const to = {}
    for (const [id, digit] of Object.entries(from ?? {})) if (kept.has(id) && isDigit(digit) && !Object.values(to).includes(digit)) to[id] = digit
    return to
  }
  // The numbers in use, and those the player picked for things by hand. A thing
  // comes back to a picked number if that is still free.
  const slots = numbers(data.slots), chosen = numbers(data.chosen)
  // Loose stacks can have a deliberate place beyond the number row.
  // Wearables without an in-hand action can occupy any square.
  const layout = new Map()
  for (const [id, pos] of Object.entries(data.layout ?? {})) {
    if (!validPlace(id, pos) || pos < slotKeys.length && !gearSlots.has(id) ||
        Object.values(slots).includes(slotKeys[pos]) || [...layout.values()].includes(pos)) continue
    layout.set(id, pos)
    delete slots[id]
  }
  let carrying = []
  const owner = digit => Object.keys(slots).find(id => slots[id] === digit)
  // Called with everything carried now, each time someone looks at the numbers.
  function settle(here, state) {
    let moved = false
    // A returned helmet, a garment worn from a shop shelf, or lost gear
    // after midnight must not reserve a number in an otherwise empty bag.
    if (layout.size) {
      const worn = clips.worn()
      for (const id of layout.keys()) {
        if (!gearSlots.has(id)) continue
        const packed = id === 'helmet' ? state?.packedHelmet : id === 'backpack' ? packedBag :
          id === 'watch' || id === 'light' ? worn[id] !== id :
          layers.has(id) && !wearing.has(id) || pairs.has(id) && shoes !== id
        if (!packed) moved = layout.delete(id)
      }
    }
    carrying = here
    for (const id of Object.keys(slots)) if (!here.includes(id)) moved = delete slots[id]
    for (const id of here) {
      if (slots[id] || layout.has(id)) continue
      const digit = [chosen[id], ...slotKeys].find(digit => digit && !owner(digit) && ![...layout.values()].includes(slotKeys.indexOf(digit)))
      if (digit) moved = !!(slots[id] = digit)
    }
    if (moved) save()
  }
  function assignSlot(id, digit) {
    if (!carrying.includes(id) || !isDigit(digit) || digit === slots[id]) return
    const other = owner(digit)
    const old = layout.get(id)
    layout.delete(id)
    for (const [item, pos] of layout) if (slotKeys[pos] === digit) layout.delete(item)
    if (other && old != null) layout.set(other, old)
    if (other) delete slots[other]
    if (other && slots[id]) slots[other] = slots[id]
    for (const each of Object.keys(chosen)) if (chosen[each] === digit) delete chosen[each]
    slots[id] = chosen[id] = digit
    save()
  }
  function moveCells(...moves) {
    for (const [id, pos] of moves) {
      if (!validPlace(id, pos)) continue
      const digit = slotKeys[pos]
      for (const [item, at] of layout) if (at === pos || item === id) layout.delete(item)
      delete slots[id]
      delete chosen[id]
      if (digit) {
        const displaced = owner(digit)
        if (displaced) delete slots[displaced]
        for (const item of Object.keys(chosen)) if (chosen[item] === digit) delete chosen[item]
      }
      if (digit && !gearSlots.has(id)) slots[id] = chosen[id] = digit
      else layout.set(id, pos)
    }
    save()
  }
  // Old saves also recorded cats when the prompt appeared. Only hearts count now.
  const petted = known(data.petted, catIds)
  const introductions = known(data.greeted, neighbours)
  const trust = new Map(), catMeals = new Map()
  const validMeal = m => periods.includes(m?.when) && [m.x, m.z].every(v => Number.isFinite(v) && Math.abs(v) < 5000) &&
    Number.isInteger(m.count) && m.count > 0 && m.count <= 5
  for (const name of catIds) {
    const value = data.catTrust?.[name]
    if (Number.isInteger(value) && value && Math.abs(value) <= 80) trust.set(name, value)
    const meal = data.catMeals?.[name]
    if (validMeal(meal)) catMeals.set(name, { x: meal.x, z: meal.z, when: meal.when, count: meal.count })
  }
  // The missing cats from whose posters a strip has been torn off.
  const heard = known(data.heard, hidingIds)
  const complete = group => group.every(c => petted.has(c.name))
  const found = known(data.found, secretIds)
  const earned = known(data.earned, Object.keys(badges))
  if (!complete(cats)) earned.delete('cats')
  if (!complete(visitors)) earned.delete('visitors')
  let rockets = Number.isSafeInteger(data.rockets) && data.rockets > 0 ? data.rockets : 0
  let sparklers = Number.isSafeInteger(data.sparklers) && data.sparklers > 0 ? data.sparklers : 0
  const crackers = Object.fromEntries(crackerIds.map(id => [id, Number.isSafeInteger(data[id]) && data[id] > 0 ? data[id] : 0]))
  const meals = new Map(foodIds.filter(id => id !== deckId && Number.isSafeInteger(data.food?.[id]) && data.food[id] > 0)
    .map(id => [id, Math.min(data.food[id], (single(id) ? 1 : roomFor) * food(id).portions)]))
  let dialParts = readSockets(data.dialParts)
  // What is only carried for now, and belongs to the walk. It is never saved.
  const lent = new Set(), keepable = () => Object.fromEntries([...meals].filter(([id]) => !lent.has(id)))
  let pack = data.pack === true
  let packedBag = pack && data.packedBag === true
  let care = story() && data.care
  let kerchief = story() && readKerchief(data.kerchief)
  let neural = story() && data.neural === true
  let issued = neural && data.issued === true
  const pairs = known(story() && data.pairs, shoeRack.map(pair => pair.id))
  const fitted = known(story() && data.fitted, ['lens', 'felt'])
  if (!pairs.has('felt')) fitted.delete('felt')
  const layers = known(story() && data.layers, ['coat', 'hands', 'legs'])
  const wearing = known(data.wearing, [...layers])
  const clips = toolClips(data.clips, id => id === 'lens' ? lenses > 0 : id === 'watch' || id === 'light' || meals.has(id), save)
  let shoes = pairs.has(data.shoes) ? data.shoes : 'street'
  // The day on which each rare rocket was last found, or 0 when it is back in its place.
  const hunted = Object.fromEntries(rareIds.filter(id => Number.isSafeInteger(data.hunted?.[id])).map(id => [id, data.hunted[id]]))
  let steps = Number.isSafeInteger(data.steps) && data.steps > 0 ? data.steps : 0
  const visited = known(data.visited, placeIds), tasted = known(data.tasted, [...berryIds, ...foodIds])
  const hills = Array.isArray(data.hills) ? data.hills.filter(point).slice(0, goals.hills) : []
  // The walk under way: where it began, where it is and what it has passed.
  let walk = point(data.walk?.from) && point(data.walk.at)
    ? { from: data.walk.from, at: data.walk.at, via: ['centre', 'shore'].filter(id => Array.isArray(data.walk.via) && data.walk.via.includes(id)) } : null
  // Your own lines in the notebooks on the tops, and which tops have one.
  const signed = known(data.signed, topIds)
  let signatures = Array.isArray(data.signatures) ? data.signatures.filter(text => readEntry(text)).slice(-mostSignatures) : []
  const climbs = Object.fromEntries(Object.entries(metres).map(([id, most]) => [id, data.climbs?.[id] > 0 && data.climbs[id] <= most ? data.climbs[id] : 0]))
  const notes = Object.fromEntries(Object.entries(noted).map(([kind, ids]) => [kind, known(data.notes?.[kind], ids)]))
  // Older saves may hold an item passed by a friend without its discovery.
  if (story()) for (const id of noted.devices) if (meals.has(id)) notes.devices.add(id)
  let hasToken = neural || story() && data.hasToken === true
  // How many things have gone into bins, up to what the achievement takes.
  let binned = Number.isSafeInteger(data.binned) && data.binned > 0 ? Math.min(goals.tidy, data.binned) : 0
  const berries = () => berryIds.filter(id => tasted.has(id)).length
  const dishes = () => dishIds.filter(id => tasted.has(id)).length
  const parts = () => partIds.filter(id => tasted.has(id)).length
  const roasts = () => fireIds.filter(id => tasted.has(id)).length
  // How brown the things on sticks are.
  const toasts = Object.fromEntries(fireIds.map(id => [id, Number.isFinite(data.toast?.[id]) ? Math.max(0, Math.min(1, data.toast[id])) : 0]))
  const tally = {
    steps: () => steps, farSteps: () => steps, hills: () => hills.length, places: () => visited.size,
    berries, snacks: () => tasted.size - berries() - dishes() - roasts() - parts(), kitchen: dishes, radio: parts,
    threeTops: () => signed.size, allTops: () => signed.size,
    cats: () => cats.filter(c => petted.has(c.name)).length, visitors: () => visitors.filter(c => petted.has(c.name)).length,
    hiders: () => hiders.filter(c => petted.has(c.name)).length, allCats: () => petted.size,
    ...Object.fromEntries(Object.keys(noted).map(kind => [kind, () => notes[kind].size])),
    rares: () => Object.keys(hunted).length, tidy: () => binned,
  }
  const availableThemes = () => Object.keys(themes).filter(id => id !== 'signal' || found.has('granite'))
  let wallpaper = availableThemes().includes(data.wallpaper) ? data.wallpaper : null

  // Tomorrow's Forecast keeps marked stacks in the bag. Counts and partly
  // used items still live in one place. Eating or sharing spends them normally.
  const supplies = ['rockets', 'sparklers', ...crackerIds, ...findOrder, ...foodIds]
  let morning
  if (story() && Number.isSafeInteger(data.morning?.lost) && data.morning.lost >= 0 && data.morning.lost <= supplies.length)
    morning = { lost: data.morning.lost, kept: [...known(data.morning.kept, supplies)].slice(0, 3) }
  let marked = [...known(story() && data.marked, [...kept, ...foodIds])].slice(0, 3)
  let parcel = readParcel(data.parcel), delivered = story() && data.delivered === true
  let expressUsed = story() && data.expressUsed === true
  const received = known(story() && data.received, looseFinds)
  let forage
  function savedFind(id) {
    if (!marked.includes(id) && !received.has(id)) return 0
    const n = (forage ?? data.provisions)?.[id]
    return Number.isInteger(n) && n > 0 && n <= handful[id] ? n : 0
  }
  function bindForage(s) {
    if (!story() || forage) return
    for (const id of findOrder) {
      const n = savedFind(id)
      if (n) s[id] = n
    }
    forage = s
  }
  function canMark(id) {
    if (!story() || !id || lent.has(id)) return false
    if (id === 'rockets') return !!rockets
    if (id === 'sparklers') return !!sparklers
    if (crackerIds.includes(id)) return !!crackers[id]
    if (findOrder.includes(id)) return forage?.[id] > 0
    return meals.has(id) && !isRest(id) && !isTape(id) && !isDevice(id) && id !== deckId
  }
  function atRisk(gear) {
    return [...meals.keys(), ...findOrder, ...crackerIds, 'rockets', 'sparklers']
      .filter(id => canMark(id) && !(gear && equipment.has(id)))
  }
  const protectedItems = (limit, gear) => marked.filter(id => canMark(id) && !(gear && equipment.has(id))).slice(0, limit)
  function mark(id, limit, gear) {
    if (!canMark(id) || gear && equipment.has(id) || ![1, 2, 3].includes(limit)) return false
    const present = protectedItems(limit, gear)
    if (present.includes(id)) marked = present.filter(item => item !== id)
    else if (present.length < limit) marked = [...present, id]
    else return false
    save()
    return true
  }
  const foods = () => [...meals.keys()].filter(id => !isRest(id))
  const portions = id => meals.get(id) ?? 0
  const stackSize = id => looseFinds.includes(id) ? forage?.[id] ?? 0 : portions(id)
  function canDeposit(id) {
    return story() && !parcel && !marked.includes(id) && !lent.has(id) && validStack(id, stackSize(id))
  }
  // Move both sides in one save. If the browser refuses the write,
  // restore the stack and leave the previous delivery available.
  function transfer(id, n, next) {
    const previous = parcel, past = delivered, before = stackSize(id), tracked = received.has(id)
    function carry(amount, remember) {
      if (looseFinds.includes(id)) {
        forage[id] = amount
        if (remember) received.add(id)
        else received.delete(id)
      } else if (amount) meals.set(id, amount)
      else meals.delete(id)
    }
    carry(n, !next)
    if (!next && previous?.ready) delivered = true
    parcel = next
    if (save(true)) return true
    parcel = previous
    delivered = past
    carry(before, tracked)
    return false
  }
  function deposit(id, source) {
    if (!validSource(source) || !canDeposit(id)) return false
    return transfer(id, 0, { id, count: stackSize(id), source, ready: false })
  }
  function expedite() {
    if (!story() || expressUsed || !parcel || parcel.ready) return false
    parcel.ready = true
    expressUsed = true
    if (save(true)) return true
    parcel.ready = false
    expressUsed = false
    return false
  }
  function collect(source) {
    if (!story() || !parcel || !validSource(source) || lent.has(parcel.id)) return false
    if (parcel.ready ? source === parcel.source : source !== parcel.source) return false
    const { id } = parcel, here = stackSize(id), n = here + parcel.count
    if (!validStack(id, n)) return false
    if (looseFinds.includes(id)) {
      if (!forage) return false
    } else if (foodCount({ foods, portions }) - count(id, here) + count(id, n) > roomFor) return false
    return transfer(id, n, null)
  }
  function nextDay({ gear, limit }) {
    if (!story()) return
    if (!neural) hasToken = false
    layout.delete('helmet')
    expressUsed = false
    if (parcel) parcel.ready = true
    received.clear()
    marked = protectedItems(limit, gear)
    morning = { kept: [...marked], lost: atRisk(gear).length - marked.length }
    for (const id of meals.keys()) {
      if (isDevice(id)) {
        if (neural) continue
        notes.devices.delete(id)
        if (id === dialId) dialParts = []
      }
      if (isTape(id) || id === deckId || marked.includes(id)) continue
      if (gear && equipment.has(id)) continue
      meals.delete(id)
      lent.delete(id)
    }
    for (const id of findOrder) if (forage && !marked.includes(id)) forage[id] = 0
    for (const id of crackerIds) if (!marked.includes(id)) crackers[id] = 0
    if (!marked.includes('rockets')) rockets = 0
    if (!marked.includes('sparklers')) sparklers = 0
    if (!gear) {
      pack = false
      packedBag = false
      layers.clear()
      wearing.clear()
      pairs.clear()
      // A fitted pair is itself a story tool.
      if (fitted.has('felt')) pairs.add('felt')
      if (!pairs.has(shoes)) shoes = 'street'
    }
    save()
  }
  function state() {
    return {
      steps,
      seen: [...petted],
      petted: [...petted],
      ...(introductions.size && { greeted: [...introductions] }),
      ...(trust.size && { catTrust: Object.fromEntries(trust) }),
      ...(catMeals.size && { catMeals: Object.fromEntries(catMeals) }),
      ...(heard.size && { heard: [...heard] }),
      found: [...found],
      earned: [...earned],
      ...(layout.size && { layout: Object.fromEntries(layout) }),
      ...(Object.keys(slots).some(id => kept.has(id)) && { slots: numbers(slots) }),
      ...(Object.keys(chosen).some(id => kept.has(id)) && { chosen: numbers(chosen) }),
      ...(lenses !== 1 && { lenses }),
      ...(cans.size && { cans: [...cans] }),
      ...(rockets && { rockets }),
      ...(sparklers && { sparklers }),
      ...Object.fromEntries(crackerIds.filter(id => crackers[id]).map(id => [id, crackers[id]])),
      ...(dialParts.length && { dialParts }),
      ...(meals.size > lent.size && { food: keepable() }),
      ...(fireIds.some(id => toasts[id] && meals.has(id)) && { toast: Object.fromEntries(fireIds.filter(id => toasts[id] && meals.has(id)).map(id => [id, toasts[id]])) }),
      ...(pack && { pack }),
      ...(packedBag && { packedBag }),
      ...(care && { care }),
      ...(kerchief && { kerchief }),
      ...(story() && { neural, issued, hasToken }),
      ...(morning && { morning }),
      ...(fitted.size && { fitted: [...fitted] }),
      ...clips.saved(),
      ...(parcel && { parcel: { ...parcel } }),
      ...(expressUsed && { expressUsed }),
      ...(delivered && { delivered }),
      ...(marked.length && { marked }),
      ...(received.size && { received: [...received] }),
      ...((marked.length || received.size) && { provisions: Object.fromEntries(findOrder.filter(savedFind).map(id => [id, savedFind(id)])) }),
      ...(layers.size && { layers: [...layers], wearing: [...wearing] }),
      ...(pairs.size && { pairs: [...pairs], shoes }),
      ...(Object.keys(hunted).length && { hunted: { ...hunted } }),
      ...(visited.size && { visited: [...visited] }),
      ...(tasted.size && { tasted: [...tasted] }),
      ...(hills.length && { hills }),
      ...(walk && { walk }),
      ...(Object.values(notes).some(set => set.size) && { notes: Object.fromEntries(Object.entries(notes).filter(([, set]) => set.size).map(([kind, set]) => [kind, [...set]])) }),
      ...(binned && { binned }),
      ...(signed.size && { signed: [...signed], signatures }),
      ...(Object.values(climbs).some(Boolean) && { climbs }),
      wallpaper,
    }
  }
  function save(required = false) {
    const record = JSON.stringify(state())
    try {
      storage().setItem(key, record)
    } catch {
      saved = false
      if (required) return false
    }
    if (tab) {
      try {
        tab.setItem(key, record)
      } catch {
        // The main save is still available if the tab copy cannot be written.
      }
    }
    return true
  }
  function unlock(id) {
    if (earned.has(id)) return
    earned.add(id)
    save()
    notify(id)
  }
  function petCat(name) {
    if (!catIds.includes(name) || petted.has(name)) return
    petted.add(name)
    save()
    // Nobody is told how many of the others there are.
    if (hidingIds.includes(name)) counted('missing', name)
    else counted('cats', name, openIds.filter(id => petted.has(id)).length, openIds.length)
    unlock('pet')
    if (complete(cats)) unlock('cats')
    if (complete(visitors)) unlock('visitors')
    if (hidingIds.includes(name)) unlock('peek')
    if (complete(hiders)) unlock('hiders')
    if (complete(albumCats)) unlock('allCats')
  }
  // Somebody has torn a strip off the poster about a missing cat.
  function hear(name) {
    if (!hidingIds.includes(name) || heard.has(name) || petted.has(name)) return
    heard.add(name)
    save()
    counted('poster', name)
  }
  // Every cat the phone knows of.
  const knownCats = () => albumCats.filter(c => !c.hidden || heard.has(c.name) || petted.has(c.name))
  // Whether the phone tells about an achievement yet.
  const revealed = id => earned.has(id) || !sealed.has(id) && !(collected.has(id) && !tally[id]())
  function discover(id) {
    if (!secretIds.includes(id) || found.has(id)) return
    found.add(id)
    if (!earned.has('secret')) unlock('secret')
    else save()
  }
  // Adds up what a badge counts. The last one also earns it.
  function reach(...ids) {
    const won = ids.filter(id => !earned.has(id) && tally[id]() >= goals[id])
    if (won.length) won.forEach(unlock)
    else save()
  }
  function tellCount(kind, id) {
    const count = tally[kind]()
    if (count <= goals[kind]) counted(kind, id, count, goals[kind])
  }
  function visit(id) {
    if (!placeIds.includes(id) || visited.has(id)) return
    visited.add(id)
    tellCount('places', id)
    reach('places')
  }
  function climb(x, z) {
    if (hills.length >= goals.hills) return
    hills.push([x, z])
    tellCount('hills')
    reach('hills')
  }
  function sign(id, text) {
    if (!topIds.includes(id) || !readEntry(text)) return
    signed.add(id)
    signatures = [...signatures, text].slice(-mostSignatures)
    reach('threeTops', 'allTops')
  }
  function note(kind, id) {
    if (!noted[kind].includes(id) || notes[kind].has(id)) return
    notes[kind].add(id)
    if (kind !== 'seasons' && kind !== 'clean') tellCount(kind, id)
    if (kind === 'fishes') unlock('fish')
    reach(kind)
  }
  // Something has gone into a bin, thrown from so many metres away.
  function bin(far = 0) {
    if (far >= longThrow) unlock('farBin')
    if (binned >= goals.tidy) return
    binned++
    reach('tidy')
  }
  // These numbers only grow, a centimetre or more at a time.
  function climbedTo(marks) {
    let grown = false
    for (const [id, value] of Object.entries(marks)) if (value > climbs[id] + .01) {
      climbs[id] = Math.min(metres[id], Math.round(100 * value) / 100)
      grown = true
    }
    if (grown) save()
  }
  // What has been eaten or drunk, and which radio parts have been found.
  function taste(id) {
    if (tasted.has(id) || (!berryIds.includes(id) && !foodIds.includes(id))) return
    tasted.add(id)
    if (!fireIds.includes(id)) tellCount(berryIds.includes(id) ? 'berries' : dishIds.includes(id) ? 'kitchen' : partIds.includes(id) ? 'radio' : 'snacks', id)
    reach('berries', 'snacks', 'kitchen', 'radio')
  }
  function theme(id) {
    if (!availableThemes().includes(id)) return
    wallpaper = id === 'default' ? null : id
    save()
  }
  function step() {
    // Browser shutdown can skip pagehide. Persist each actual footfall.
    steps++
    reach('steps', 'farSteps')
  }
  return {
    seen: petted,
    petted,
    greeted: id => introductions.has(id),
    greet(id) {
      if (!neighbours.includes(id) || introductions.has(id)) return
      introductions.add(id)
      save()
    },
    catTrust: {
      get: name => trust.get(name) ?? 0,
      meal: name => catMeals.get(name),
      feed(name, x, z, when) {
        if (!catIds.includes(name) || !validMeal({ x, z, when, count: 1 })) return
        const old = catMeals.get(name)
        if (old && old.when === when && Math.hypot(x - old.x, z - old.z) < 4) old.count = Math.min(5, old.count + 1)
        else if (old && old.count > 2) old.count--
        else catMeals.set(name, { x, z, when, count: 1 })
        save()
      },
      set(name, value) {
        if (!catIds.includes(name) || !Number.isInteger(value) || Math.abs(value) > 80 || value === (trust.get(name) ?? 0)) return
        if (value) trust.set(name, value)
        else trust.delete(name)
        save()
      },
    },
    found,
    earned,
    cans,
    slotFor: id => slots[id],
    position: id => layout.get(id),
    moveCells,
    releaseCell(id) {
      if (layout.delete(id)) save()
    },
    itemAt: owner,
    settle,
    assignSlot,
    get lenses() { return lenses },
    takeLens() {
      clips.beforePickup('lens')
      lenses++
      save()
    },
    useLens() {
      if (!lenses) return false
      lenses--
      save()
      return true
    },
    get hasToken() { return hasToken },
    takeToken() {
      if (!story() || hasToken) return false
      hasToken = true
      save()
      return true
    },
    get neural() { return neural },
    get issued() { return issued },
    installChip() {
      if (!story() || neural || !hasToken) return false
      neural = true
      save()
      return true
    },
    registerKit() {
      if (!story() || !neural || issued) return false
      issued = true
      save()
      return true
    },
    get kerchief() { return kerchief },
    stitch(act) {
      if (!story()) return
      const field = { greet: 'met', help: 'met', tea: 'tea', show: 'mark', sew: 'inside' }
      if (act === 'dawn') {
        if (!kerchief || kerchief.days === 99) return kerchief
        kerchief = { ...kerchief, days: kerchief.days + 1 }
      } else {
        if (!Object.hasOwn(field, act) || kerchief?.[field[act]]) return kerchief
        kerchief = readKerchief({ ...kerchief, met: true, [field[act]]: true })
      }
      save()
      return kerchief
    },
    get care() { return care },
    saveCare(record) {
      if (!story()) return
      care = record
      save()
    },
    fitted: id => fitted.has(id),
    retrofit(id) {
      if (!story() || fitted.has(id)) return false
      if (id === 'lens' ? !lenses : id !== 'felt' || !pairs.has(id)) return false
      fitted.add(id)
      save()
      return true
    },
    get morning() { return morning },
    get delivered() { return delivered },
    get parcel() { return parcel && { ...parcel } },
    get expressUsed() { return expressUsed },
    stackSize, canDeposit, deposit, expedite, collect,
    bindForage, canMark, protectedItems, atRisk, mark, nextDay,
    equipment: id => equipment.has(id),
    keepForage() {
      if (received.size || marked.some(id => findOrder.includes(id))) save()
    },
    wornTools: clips.worn,
    clip: clips.clip,
    hasLayer: id => layers.has(id),
    layer: id => wearing.has(id),
    tryLayer(id) {
      if (!story() || !['coat', 'hands', 'legs'].includes(id)) return false
      layers.add(id)
      wearing.add(id)
      save()
      return true
    },
    toggleLayer(id) {
      if (!story() || !layers.has(id)) return false
      if (!wearing.delete(id)) wearing.add(id)
      save()
      return true
    },
    get shoes() { return shoes },
    hasPair: id => id === 'street' || pairs.has(id),
    tryPair(id) {
      if (!story() || !shoeRack.some(pair => pair.id === id)) return false
      pairs.add(id)
      shoes = id
      save()
      return true
    },
    wear(id) {
      if (!story() || id !== 'street' && !pairs.has(id)) return false
      shoes = id
      save()
      return true
    },
    get hasPack() { return pack },
    get pack() { return pack && !packedBag },
    takePack() {
      if (pack) return false
      pack = true
      save()
      return true
    },
    togglePack() {
      if (!pack) return false
      packedBag = !packedBag
      save()
      return true
    },
    hunted: id => hunted[id],
    hunt(id, day) {
      if (!rareIds.includes(id) || !Number.isSafeInteger(day)) return
      hunted[id] = day
      save()
      unlock('rare')
      reach('rares')
    },
    // A new morning: they can all be found again.
    forgetHunts() {
      for (const id of Object.keys(hunted)) hunted[id] = 0
      save()
    },
    get sparklers() { return sparklers },
    takeSparklers(count) {
      if (!Number.isSafeInteger(count) || count < 1) return
      sparklers = Math.min(Number.MAX_SAFE_INTEGER, sparklers + count)
      save()
    },
    useSparkler() {
      if (!sparklers) return false
      sparklers--
      save()
      return true
    },
    crackers: id => crackers[id] ?? 0,
    takeCrackers(id, count) {
      if (!isCracker(id) || !Number.isSafeInteger(count) || count < 1) return
      crackers[id] = Math.min(Number.MAX_SAFE_INTEGER, crackers[id] + count)
      save()
    },
    useCracker(id) {
      if (!crackers[id]) return false
      crackers[id]--
      save()
      return true
    },
    // Food is counted in bites and sips, so an open bottle stays open.
    foods,
    // Empty bottles, tins and wrappers, the latest first.
    rests: () => [...meals.keys()].filter(isRest).reverse(),
    portions,
    amount: id => meals.has(id) ? count(id, meals.get(id)) : 0,
    get dial() { return meals.has(dialId) ? dialParts.length : undefined },
    takeDial(level = 0) {
      if (meals.has(dialId) || !validDial(level)) return false
      clips.beforePickup(dialId)
      meals.set(dialId, 1)
      notes.devices.add(dialId)
      dialParts = sockets.slice(0, level)
      save()
      return true
    },
    fitDial(part) {
      if (!meals.has(dialId)) return false
      if (part === undefined) {
        const last = dialParts.at(-1)
        if (!last || (meals.get(last) ?? 0) >= roomFor) return false
        meals.set(last, (meals.get(last) ?? 0) + 1)
        dialParts.pop()
      } else {
        if (part !== sockets[dialParts.length] || !meals.has(part)) return false
        if (meals.get(part) === 1) meals.delete(part)
        else meals.set(part, meals.get(part) - 1)
        dialParts.push(part)
      }
      save()
      return true
    },
    buyFood(id, portions = food(id)?.portions) {
      if (!food(id)) return
      if (strandKind(id) || story() && isDevice(id)) {
        if (meals.has(id)) return
        notes.devices.add(id)
      }
      clips.beforePickup(id)
      meals.set(id, (meals.get(id) ?? 0) + portions)
      save()
    },
    eatFood(id, portions = 1) {
      if (!meals.has(id)) return false
      if (meals.get(id) > portions) meals.set(id, meals.get(id) - portions)
      else meals.delete(id)
      save()
      return true
    },
    lent,
    borrow(id) {
      lent.add(id)
      meals.set(id, food(id).portions)
    },
    giveBack(id) {
      if (lent.delete(id)) meals.delete(id)
    },
    toast: id => toasts[id] ?? 0,
    keepToast(id, value) {
      if (!fireIds.includes(id) || !(value >= 0 && value <= 1)) return
      toasts[id] = Math.round(value * 1000) / 1000
      if (meals.has(id)) save()
    },
    get rockets() { return rockets },
    takeRockets(count) {
      if (!Number.isSafeInteger(count) || count < 1) return
      rockets = Math.min(Number.MAX_SAFE_INTEGER, rockets + count)
      save()
    },
    useRocket() {
      if (!rockets) return false
      rockets--
      save()
      return true
    },
    state,
    unlock,
    petCat,
    hear,
    heard,
    knownCats,
    revealed,
    discover,
    visited,
    hills,
    visit,
    climb,
    signed,
    get signatures() { return signatures },
    sign,
    climbs,
    climbedTo,
    note,
    noted: notes,
    bin,
    taste,
    get walk() { return walk },
    // Written down with the next footstep.
    set walk(next) { walk = next },
    progress: id => tally[id] && [Math.min(goals[id], tally[id]()), goals[id]],
    availableThemes,
    theme,
    step,
    get wallpaper() {
      return wallpaper
    },
    get steps() {
      return steps
    },
    get saved() {
      return saved
    },
  }
}
