import { firstMorning, threadParts } from './partDays.js'
import { canCraft, craftAvailable, craftStep, discoverRecipes, hiddenRecipe, projectIds } from './craftPlan.js'
import { sortParts } from './partsRoll.js'
import { completeTrace } from './graphite.js'
import { sketches, sketchPairs, sketchProject } from './summitRiddles.js'
import { canAnswerTishka, markedRoute, validTrail } from './tishkaCase.js'
import { beaconAt } from './beacon.js'
import { watchParts } from './watchPlan.js'
import { toolOf } from './fitPlan.js'
import { breakfastDishes, full as teaFull, glass, kitchenCarton, teaOrder } from './teaPlan.js'
import { archiveIds, knownActions } from './noteIds.js'
import { comparisonId, fullLoop, loopBits, loopSites } from './loopIds.js'
import { readChalk, readSighting, setSignal, traceStrip } from './observerPlan.js'
import { readClaim, nextClaim, readPencil, validBin } from './claimPlan.js'
import { pieId, pieTin } from './berryPie.js'
import { dishOf, takes } from './cookPlan.js'
import { readPrint } from './homePrint.js'
import { datedPrint } from './storyClock.js'
import { dailyPapers, doorPapers, isPaper, looseIds, paperIds, paperSlot, stripId } from './paperPlan.js'
import { cats, albumCats, visitors } from './cats.js'
import { periods } from './conditions.js'
import { hiders } from './hiders.js'
import { camps, isSkewer, skewerFor } from './firePlan.js'
import { fishIds, isFish, rodId } from './fishPlan.js'
import { catchPrice } from './fishMarket.js'
import { isMushroom, mushroomIds } from './mushroomPlan.js'
import { secrets } from './secrets.js'
import { canIds } from './sprayPlan.js'
import { crackerIds, isCracker } from './crackerPlan.js'
import { count, dishIds, fireIds, fitsFood, food, foodCount, foodIds, isDevice, isRest, left, remainder, roomFor, single } from './foodPlan.js'
import { findOrder, handful, mouthful } from './foragePlan.js'
import { isPart, partIds } from './partPlan.js'
import { isRare, rareIds } from './rarePlan.js'
import { dialId, readSockets, sockets, validDial } from './dialPlan.js'
import { hookId, strandKind, wireId } from './strandTools.js'
import { mapperId } from './mapperPlan.js'
import { openGround } from './outskirts.js'
import { completeSet, imprintDigits, matchingPunch } from './imprintPlan.js'
import { deckId, isTape, secretTapes } from './tapeList.js'
import { places } from './places.js'
import { inPockets, nightGear, toolClips } from './wornTools.js'
import { ropeId } from './ropePlan.js'
import { discId, sledId } from './sledPlan.js'
import { apparelIds, countedWear, isApparel, isOnlyOne, layerIds, pairIds, shopClothes, starterClothes, starterTools, wearPlace } from './apparel.js'
import { fittingRack, hatRack, liningWire, starterPairs } from './shoes.js'
import { allGarments, baseLayers, garments, jacketFor, originals, summerTee, wornGarment } from './garments.js'
import { noteValues } from './roublePlan.js'
import { hatForSlot, hatIds, isHat } from './hats.js'
import { crew, story, ownKey } from './gameMode.js'
import { progressRecord } from './progressRecord.js'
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
export const slotOf = id => isPaper(id) ? paperSlot(id) : isRest(id) ? 'rests' : isTape(id) ? 'tapes' : isMushroom(id) ? 'mushrooms' : isFish(id) ? 'fish' : isPart(id) ? 'parts' : isRare(id) ? 'rares' : id
const kept = new Set(['lens', 'rockets', 'sparklers', 'snowball', ...canIds, ...crackerIds, ...findOrder, ...foodIds.map(slotOf), ...paperIds.map(slotOf), ...apparelIds])
const gearSlots = new Set(apparelIds)
const validPlace = (id, pos) => (kept.has(id) || gearSlots.has(id)) && Number.isInteger(pos) && pos >= 0 && pos < 100
const equipment = new Set(['whistle', 'thermos', rodId, ropeId, sledId, discId])
const isDigit = digit => typeof digit === 'string' && /^[0-9]$/.test(digit)

export const recyclingRate = 5
export const stampPrice = 2500
export const cleanupGoal = 5
export const cleanupBonus = 2500
export const containerRate = 20
const returnKinds = new Set(['bottle', 'jar', 'tin'])
const columns = { banknotes: 'earned', shopping: 'spent', recycling: 'earned', returns: 'earned', fish: 'earned', refunds: 'earned', garments: 'spent', fees: 'spent', received: 'earned', sent: 'spent' }

// Rebuild both totals from the categories. The opening balance is never
// counted as income, even when the notebook is made several days in.
function readLedger(saved) {
  const book = { earned: 0, spent: 0 }
  for (const [category, column] of Object.entries(columns)) {
    const n = saved?.[category]
    book[category] = Number.isSafeInteger(n) && n > 0 && Number.isSafeInteger(book[column] + n) ? n : 0
    book[column] += book[category]
  }
  return book
}

// Keep the actual payouts. A price change or spending the money before
// morning mustn't change what appears on the slip.
const earningsCopy = rows => Array.from(rows.values(), row => ({ ...row }))
function readBonus(rows, amount) {
  if (!rows.size || !Number.isSafeInteger(amount) || amount < 1) return 0
  let total = amount
  for (const row of rows.values()) total += row.amount
  return Number.isSafeInteger(total) ? amount : 0
}
function readEarnings(rows) {
  const items = new Map()
  if (!story() || !Array.isArray(rows)) return items
  let total = 0
  for (const row of rows) {
    const { id, count, amount } = row ?? {}
    if (food(id)?.way !== 'rest' || items.has(id) || !Number.isSafeInteger(count) || count < 1 ||
        !Number.isSafeInteger(amount) || amount < count || !Number.isSafeInteger(total + amount)) continue
    items.set(id, { id, count, amount })
    total += amount
  }
  return items
}

// Only stacks completely described by their id and quantity can travel.
// Skewers have a cooking state, and burs can be fresh or dry.
const fireworks = new Set(['rockets', 'sparklers', ...crackerIds])
const looseFinds = findOrder.filter(id => id !== 'burs')
const packable = new Set(foodIds.filter(id => !single(id) && !isSkewer(id) && !isRest(id)))
const validSource = source => typeof source === 'string' && /^[a-z0-9:.,_+-]{1,96}$/i.test(source)
function validStack(id, n) {
  return Number.isSafeInteger(n) && n > 0 &&
    (fireworks.has(id) || (looseFinds.includes(id) ? n <= handful[id] : packable.has(id) && n <= roomFor * food(id).portions))
}
const parcelCopy = ({ id, count, source, ready, nightOnly }) =>
  ({ id, count, source, ready, ...(!ready && nightOnly === true && { nightOnly }) })
function readParcels(data, capacity) {
  if (!story()) return []
  const parcels = []
  for (const p of Array.isArray(data.parcels) ? data.parcels : [data.parcel]) {
    if (!p || !validSource(p.source) || typeof p.ready !== 'boolean' || !validStack(p.id, p.count) || parcels.some(row => row.id === p.id)) continue
    const parcel = parcelCopy(p)
    if (p.ready && typeof p.overnight === 'boolean') parcel.overnight = p.overnight
    parcels.push(parcel)
    if (parcels.length === capacity) break
  }
  return parcels
}

function readPostmarks(data) {
  const marks = {}
  for (const kind of ['night', 'express']) {
    const mark = data?.[kind]
    if (!mark) continue
    const { id, source, dest } = mark
    if (validStack(id, 1) && validSource(source) && validSource(dest) && source !== dest)
      marks[kind] = { id, source, dest }
  }
  return marks
}

export function heldItem(s) {
  if (s.apparel) return s.apparel
  if (s.paper) return s.paper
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

function readVisits(v) {
  if (v?.met !== true) return null
  const tea = v.tea === true, mark = v.mark === true, inside = v.inside === true
  return { met: true, tea, mark, inside, pocket: tea && (mark || inside) }
}

function readCarbonStop(site) {
  if (!site || ![site.x, site.z, site.yaw].every(Number.isFinite) || !openGround(site.x, site.z)) return
  const { x, z, yaw } = site
  return Object.freeze({ x, z, yaw })
}

// `counted` hears about each new thing of a kind that is counted: which one, how many there are
// now and how many it takes.
export function pocket(notify = () => {}, storage = () => localStorage, tab = offlineTab(), counted = () => {}, slot = () => 0, onRecipes = () => {}) {
  const key = ownKey('pocket.v1')
  const progress = progressRecord(key, storage)
  let data, saved = true, retryOnLeave = false
  try {
    data = JSON.parse(progress.read())
  } catch {
    data = null
    saved = false
  }
  if (tab) {
    try {
      // A full disk can leave the previous bag in place. Only resume
      // unsaved changes if no other window has changed that exact record.
      const raw = tab.getItem(key)
      const copy = raw && raw !== progress.baseline && JSON.parse(raw)
      if (copy && (!data || copy.pendingFrom === progress.baseline)) {
        data = copy
        saved = false
        retryOnLeave = true
      }
    } catch {
      // An unreadable backup should not prevent a fresh walk.
    }
  }
  // Only a missing bag starts a new June morning. An old save can omit every
  // clothing field and still mean the original jacket, gloves and boots.
  if (!data && story()) data = { homeKit: 'summer', hat: null, bareHands: true, outfit: { top: summerTee.id }, shoes: 'trainers' }
  data ||= {}
  let homeKit = story() && ['summer', 'both'].includes(data.homeKit) ? data.homeKit : 'original'
  const hasOriginal = () => homeKit !== 'summer'
  const hasSummer = () => homeKit !== 'original'
  // The kit says which clothes this walker set out with. Only a piece that
  // has come or gone since is written down, so an old save has all of them.
  const fromKit = id => id === originals.bottom.id || starterTools.includes(id) ? 1 : id === summerTee.id || id === 'trainers' ? Number(hasSummer()) :
    id === originals.top.id || id === starterPairs.hands || id === starterPairs.feet ? Number(hasOriginal()) : 0
  // Things from the shop are in lists of their own. Only several of a kind
  // need a number, so older saves can be read as they are.
  const fromShop = new Set([
    ...known(data.wardrobe, shopClothes), ...known(story() && data.layers, layerIds), ...known(story() && data.pairs, pairIds),
  ])
  const borrowable = [...layerIds, ...pairIds]
  const clothes = new Map(countedWear.map(id => {
    const n = data.clothes?.[id], usual = fromShop.has(id) ? 1 : fromKit(id)
    return [id, borrowable.includes(id) && !story() ? 0 : Number.isSafeInteger(n) && n >= 0 ? n : usual]
  }))
  const hasClothes = id => clothes.get(id) > 0
  const ownedOf = ids => ids.filter(hasClothes)
  const written = (id, n) => n !== (starterClothes.includes(id) || starterTools.includes(id) ? fromKit(id) : Number(n > 0))
  const cans = known(data.cans, canIds)
  for (const change of ['add', 'delete']) cans[change] = (id, required = false) => {
    const had = cans.has(id)
    const done = Set.prototype[change].call(cans, id)
    if (save(required)) return done
    Set.prototype[had ? 'add' : 'delete'].call(cans, id)
    return false
  }
  // Everybody starts with a pair of binoculars. Those left lying in the town stay there, see
  // keepsakes in main.js.
  let lenses = Number.isSafeInteger(data.lenses) && data.lenses >= 0 ? data.lenses : 1
  // Guests learn their slot after loading the bag. Resolve the starter lazily
  // until the first change, then keep the actual item even on a different walk.
  let hat = isHat(data.hat) || data.hat === null ? data.hat : undefined
  const onHead = () => hat === undefined ? hatForSlot(slot()) : hat
  // One of each thing to try on a day. The list began with the hats.
  const issuedHats = known(story() && data.issuedHats, fittingRack.map(item => item.id))
  const hats = new Map()
  for (const id of hatIds) {
    const n = data.hats?.[id]
    if (Number.isSafeInteger(n) && n > 0) hats.set(id, n)
  }
  function packHat(id) {
    hats.set(id, (hats.get(id) ?? 0) + 1)
  }
  function unpackHat(id, replacement) {
    if (hats.get(id) > 1) hats.set(id, hats.get(id) - 1)
    else {
      hats.delete(id)
      swapCell(hats.has(replacement) ? null : replacement, id)
    }
  }
  function numbers(from) {
    const to = {}
    for (const [id, digit] of Object.entries(from ?? {})) if (kept.has(id) && isDigit(digit) && !Object.values(to).includes(digit)) to[id] = digit
    return to
  }
  // Ready items follow their stack through moves and saved layouts. A
  // preference never grants an item or reserves a pocket or number.
  function readPicks(raw, keys) {
    const picks = new Map()
    for (const [slot, id] of Object.entries(raw ?? {})) {
      if (typeof id !== 'string' || keys && !keys[slot]) continue
      if ((food(id) || isPaper(id)) && slot !== id && slotOf(id) === slot) picks.set(slot, id)
    }
    return picks
  }
  let stackPicks = readPicks(data.stackPicks)
  function rememberItem(id) {
    if (!meals.has(id) && !hasPaper(id)) return false
    const slot = slotOf(id)
    if (slot === id || stackPicks.get(slot) === id) return false
    stackPicks.set(slot, id)
    save()
    return true
  }
  // The numbers in use, and those the player picked for things by hand. A thing
  // comes back to a picked number if that is still free.
  const chosen = numbers(data.chosen)
  let slots = numbers(data.slots)
  // Loose stacks can have a deliberate place beyond the number row.
  // Wearables without an in-hand action can occupy any square.
  let layout = new Map()
  for (const [id, pos] of Object.entries(data.layout ?? {})) {
    if (!validPlace(id, pos) || pos < slotKeys.length && !gearSlots.has(id) ||
        Object.values(slots).includes(slotKeys[pos]) || [...layout.values()].includes(pos)) continue
    // Before clothing could be held, a numbered cell was only a position.
    if (isApparel(id) && slotKeys[pos]) slots[id] = slotKeys[pos]
    else {
      layout.set(id, pos)
      delete slots[id]
    }
  }
  let carrying = []
  const owner = digit => Object.keys(slots).find(id => slots[id] === digit)
  function fillKeys(here) {
    let moved = false
    for (const id of here) {
      if (slots[id] || layout.has(id)) continue
      const digit = [chosen[id], ...slotKeys].find(digit => digit && !owner(digit) && ![...layout.values()].includes(slotKeys.indexOf(digit)))
      if (digit) moved = !!(slots[id] = digit)
    }
    return moved
  }
  // Only put carried stacks back. A missing stack leaves its key free for
  // everyday use. Displaced stacks get first choice of the vacated keys,
  // then the grid finds them a loose cell. Nothing changes clips or stock.
  function restoreKeys(set) {
    const returning = Object.keys(set).filter(id => carrying.includes(id) && slots[id] !== set[id])
    if (!returning.length) return false
    const digits = returning.map(id => set[id])
    const displaced = Object.keys(slots).filter(id => digits.includes(slots[id]) && !returning.includes(id))
    for (const [id, pos] of layout) if (returning.includes(id) || digits.includes(slotKeys[pos])) layout.delete(id)
    for (const id of displaced) delete slots[id]
    for (const id of returning) slots[id] = set[id]
    fillKeys(displaced)
    return true
  }
  // Record what each number will draw, even when a different item is in
  // hand. Default to the same order as the bag, including recent empties.
  function readyPicks() {
    const picks = new Map()
    for (const id of [...foods(), ...rests(), ...paperIds.filter(hasPaper)]) {
      const slot = slotOf(id)
      if (slot !== id && slots[slot] && (!picks.has(slot) || id === stackPicks.get(slot))) picks.set(slot, id)
    }
    return picks
  }
  function changeKeySet(n, record) {
    if (!Number.isInteger(n) || n < 1 || n > (crafts.get('organizer') ?? 0)) return false
    const previous = keySets.get(n), active = activeKeySet, keys = slots, cells = layout, ready = stackPicks
    if (record) {
      const set = numbers(slots)
      if (!Object.keys(set).length) return false
      keySets.set(n, { keys: set, picks: readyPicks() })
    } else {
      if (!previous) return false
      slots = { ...slots }
      layout = new Map(layout)
      restoreKeys(previous.keys)
      // A missing choice is shown on the card. Leave the current choice
      // usable until the player has the saved one and applies the set.
      stackPicks = new Map(ready)
      for (const [slot, id] of previous.picks)
        if (meals.has(id) || hasPaper(id)) stackPicks.set(slot, id)
    }
    activeKeySet = n
    if (save(true)) return true
    if (previous) keySets.set(n, previous)
    else keySets.delete(n)
    activeKeySet = active
    stackPicks = ready
    slots = keys
    layout = cells
    return false
  }
  // Called with everything carried now, each time someone looks at the numbers.
  function settle(here) {
    let moved = false
    // Keep a player's preferred numbers and saved sets, but never reserve
    // a digit for a tool already on the body or mounted on the backpack.
    const worn = wornTools()
    const equipped = Object.values(worn)
    here = here.filter(id => inPockets(id, equipped, lenses))
    // A returned helmet, a garment worn from a shop shelf, or lost gear
    // after midnight must not reserve a number in an otherwise empty bag.
    if (layout.size) {
      for (const id of layout.keys()) {
        if (!gearSlots.has(id)) continue
        if (!here.includes(id)) moved = layout.delete(id)
      }
    }
    carrying = here
    for (const id of Object.keys(slots)) if (!here.includes(id)) moved = delete slots[id]
    if (activeKeySet && crafts.get('organizer') === 2 && restoreKeys(keySets.get(activeKeySet).keys)) moved = true
    // Reconstructing the numbers on opening a bag is a read. Only settle
    // changes to disk after an edit or when migrating retired tool hooks.
    const assigned = fillKeys(here)
    const migrating = data.clips?.belt || data.clips?.hip
    if ((revision || migrating) && (assigned || moved) || foundStick()) save()
  }
  function assignSlot(id, digit) {
    if (!carrying.includes(id) || !isDigit(digit) || digit === slots[id]) return
    activeKeySet = 0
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
      if (digit || slots[id] || layout.get(id) < slotKeys.length) activeKeySet = 0
      for (const [item, at] of layout) if (at === pos || item === id) layout.delete(item)
      delete slots[id]
      delete chosen[id]
      if (digit) {
        const displaced = owner(digit)
        if (displaced) delete slots[displaced]
        for (const item of Object.keys(chosen)) if (chosen[item] === digit) delete chosen[item]
      }
      if (digit && kept.has(id)) slots[id] = chosen[id] = digit
      else layout.set(id, pos)
    }
    save()
  }
  // Only the two chosen squares should change. Moving into a gap can
  // otherwise promote an unnumbered find to the vacated shortcut or shift
  // every loose square after it. Keep their current places in that case.
  function moveInGrid(cells, from, to) {
    const id = cells[from], other = cells[to]
    if (from === to || to >= cells.length || !validPlace(id, to)) return
    if (other) return moveCells([id, to], [other, from])
    for (let i = 0; i < cells.length; i++) {
      const loose = cells[i]
      // Stowing a backpack can leave saved positions beyond the smaller
      // grid. Pin the visible square, even for a relocated piece of gear.
      if (loose === id || !validPlace(loose, i) || slots[loose] || layout.get(loose) === i) continue
      for (const [item, at] of layout) if (at === i) layout.delete(item)
      if (slotKeys[i] && kept.has(loose)) {
        layout.delete(loose)
        slots[loose] = slotKeys[i]
      } else layout.set(loose, i)
    }
    moveCells([id, to])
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
  let tishkaTrail = validTrail(data.tishkaTrail) ? data.tishkaTrail : 0
  const complete = group => group.every(c => petted.has(c.name))
  const found = known(data.found, secretIds)
  const earned = known(data.earned, Object.keys(badges))
  if (!complete(cats)) earned.delete('cats')
  if (!complete(visitors)) earned.delete('visitors')
  let rockets = Number.isSafeInteger(data.rockets) && data.rockets > 0 ? data.rockets : 0
  let sparklers = Number.isSafeInteger(data.sparklers) && data.sparklers > 0 ? data.sparklers : 0
  const crackers = Object.fromEntries(crackerIds.map(id => [id, Number.isSafeInteger(data[id]) && data[id] > 0 ? data[id] : 0]))
  // Empties share one pocket and are outside the grocery packet limit.
  const meals = new Map(foodIds.filter(id => id !== deckId && Number.isSafeInteger(data.food?.[id]) && data.food[id] > 0)
    .map(id => [id, isRest(id) ? data.food[id] : Math.min(data.food[id], (single(id) ? 1 : roomFor) * food(id).portions)]))
  let dialParts = readSockets(data.dialParts)
  // What is only carried for now, and belongs to the walk. It is never saved.
  const lent = new Set(), keepable = () => Object.fromEntries([...meals].filter(([id]) => !lent.has(id)))
  let pack = data.pack === true
  let packedBag = pack && data.packedBag === true
  let mounted = story() && pack && !packedBag && data.receiver === true
  const attached = () => mounted && pack && !packedBag && lent.has(deckId)
  let care = story() && data.care
  let gaveCorner = story() && data.gaveCorner === true
  let visits = story() ? readVisits(data.visits ?? data.kerchief) : null
  let neural = story() && data.neural === true
  let linked = neural || story() && data.linked === true
  let tokenOpen = linked || story() && data.tokenOpen === true
  let issued = linked && data.issued === true
  // The top glass stays sweet if it is put away or another item is held.
  // It can only be sweetened before the first mouthful.
  const fullGlass = () => story() && meals.has(glass) && meals.get(glass) % teaFull === 0
  let teaLumps = fullGlass() && teaOrder(data.teaLumps) ? data.teaLumps : 0
  let lastTea = linked && teaOrder(data.lastTea) ? data.lastTea : undefined
  let breakfast = story() && [1, 2, 3].includes(data.breakfast) ? data.breakfast : 0
  const learned = known(story() && data.learned, knownActions)
  const validLead = key => typeof key === 'string' && /^(?:[a-z-]{1,20}|[0-9]{1,10})?$/.test(key)
  let focusLead = linked && validLead(data.focusLead) ? data.focusLead : ''
  const archive = known(linked && data.archive, archiveIds)
  if (linked) archive.add('install')
  let revision = 0
  const fitted = known(story() && data.fitted, ['lens', 'felt', 'coat'])
  // These personal tools stay with the starter kit across mornings.
  const available = projectIds.filter(craftAvailable)
  const crafts = new Map()
  for (const id of available) {
    // Credit anyone who already spent materials on the retired fruit picker.
    const grade = data.crafts?.[id] ?? (id === 'pouch' ? data.crafts?.picker : 0)
    if (Number.isInteger(grade) && craftStep(id, grade)) crafts.set(id, grade)
  }
  let markedDish = crafts.get('cookbook') === 2 && dishIds.includes(data.markedDish) ? data.markedDish : null
  let cleatsOff = crafts.has('cleats') && data.cleatsOff === true
  const recipes = known(data.recipes, available)
  const solved = known(data.summitSketches, Object.keys(sketches))
  const assembled = id => sketchPairs[id].every(top => solved.has(top))
  function saveSketch(top) {
    if (!Object.hasOwn(sketches, top) || solved.has(top)) return false
    const id = sketchProject[top]
    solved.add(top)
    if (save(true, assembled(id) ? id : undefined)) return true
    solved.delete(top)
    return false
  }
  for (const id of crafts.keys()) recipes.add(id)
  for (const id of Object.keys(sketchPairs)) if (assembled(id)) recipes.add(id)
  const canPin = id => available.includes(id) && (!hiddenRecipe(id) || recipes.has(id)) && !!craftStep(id, (crafts.get(id) ?? 0) + 1)
  let partPins = Array.isArray(data.partPins) ?
    [...new Set(data.partPins.filter(canPin))].slice(0, crafts.get('roll') ?? 0) : []
  for (const id of partPins) recipes.add(id)
  const stickRecipes = available.filter(id => craftStep(id, 1).base === 'sticks')
  const foundStick = () => forage?.sticks > 0 && stickRecipes.some(id => !recipes.has(id))
  const partsRoll = () => sortParts(partPins, crafts.get('roll') ?? 0, crafts, meals, lent)
  const keySets = new Map()
  for (let n = 1; n <= (crafts.get('organizer') ?? 0); n++) {
    const set = numbers(data.keySets?.[n])
    if (Object.keys(set).length) keySets.set(n, { keys: set, picks: readPicks(data.keyPicks?.[n], set) })
  }
  let activeKeySet = keySets.has(data.activeKeySet) ? data.activeKeySet : 0
  let beacon = crafts.has('beacon') && beaconAt(data.beacon) || null
  // The flask stays in the kit across mornings. Its water belongs to
  // today's walk, independently of the shared taps, kettle and tea.
  const water = data.flask
  let flask = story() && (water?.kind === 'cool' || water?.kind === 'hot') &&
    Number.isInteger(water.left) && water.left > 0 && water.left <= crafts.get('flask')
    ? { kind: water.kind, left: water.left } : null
  // One measure stays in the bag as the empty flask. Refills, serving
  // someone else and restoring a refused cup all save the same counter.
  let thermosReserved = false
  function storeThermos(next, required = true) {
    const before = portions('thermos')
    if (!before || lent.has('thermos') || next < 1 || next > food('thermos').portions || before === next) return false
    meals.set('thermos', next)
    if (save(required)) return true
    meals.set('thermos', before)
    return false
  }
  function storeWater(next) {
    const before = flask
    flask = next
    if (save(true)) return true
    flask = before
    return false
  }
  // Its lining or padding waits with a piece that lies about in the town.
  const aroundToday = id => hasClothes(id) || issuedHats.has(id)
  if (!neural && !aroundToday('felt')) fitted.delete('felt')
  if (!linked || !neural && !aroundToday('coat')) fitted.delete('coat')
  const wearing = known(data.wearing, ownedOf(layerIds))
  const ownsGarment = id => hasClothes(id) && !!allGarments[id]
  const outfit = {}
  for (const part of ['top', 'bottom']) {
    const id = data.outfit?.[part]
    if (id === baseLayers[part] || ownsGarment(id) && allGarments[id].slot === part && id !== originals[part].id) outfit[part] = id
  }
  // Leaving the choice out means the original piece. Without one there is the
  // summer T-shirt, and under that the shirt and leggings nobody can take off.
  if (!outfit.top && !hasClothes(originals.top.id)) outfit.top = hasClothes(summerTee.id) ? summerTee.id : baseLayers.top
  if (!outfit.bottom && !hasClothes(originals.bottom.id)) outfit.bottom = baseLayers.bottom
  const clips = toolClips(data.clips, id => id === 'lens' ? lenses > 0 : starterTools.includes(id) ? hasClothes(id) : meals.has(id), save)
  function wornTools(incoming) {
    const worn = clips.worn(incoming)
    if (neural) worn.ear = 'token'
    if (attached()) worn.strap = deckId
    return worn
  }
  const hasPair = id => id === 'street' ? hasClothes(starterPairs.feet) : (id === 'trainers' || pairIds.includes(id)) && hasClothes(id)
  const streetShoes = () => ['street', 'trainers'].find(hasPair) ?? 'socks'
  let shoes = data.shoes === 'socks' || hasPair(data.shoes) ? data.shoes : streetShoes()
  let bareHands = !hasClothes(starterPairs.hands) || data.bareHands === true && !wearing.has('hands')

  // Keep the existing work-glove and shoe records as the source of protection.
  // An old save with no selection still starts in wool gloves and street boots.
  function wornPair(place) {
    if (place === 'hands') return wearing.has('hands') ? 'hands' : bareHands ? null : starterPairs.hands
    if (place === 'feet') return shoes === 'street' ? starterPairs.feet : shoes === 'socks' ? null : shoes
  }
  function wearPair(place, id) {
    const before = wornPair(place)
    if (place === 'hands') {
      if (id !== null && !(id === starterPairs.hands && hasClothes(id)) && !(id === 'hands' && hasClothes(id))) return false
      swapWorn(before, id)
      if (id === 'hands') wearing.add(id)
      else wearing.delete('hands')
      bareHands = id === null || !hasClothes(starterPairs.hands)
    } else if (place === 'feet') {
      const next = id === starterPairs.feet ? 'street' : id
      if (next !== null && !hasPair(next)) return false
      swapWorn(before, id)
      shoes = next ?? 'socks'
    } else return false
    save()
    return true
  }
  const wears = id => {
    if (id === 'helmet') return !!forage?.helmet
    if (id === 'backpack') return pack && !packedBag
    if (id === 'token') return neural
    const place = wearPlace(id)
    if (starterTools.includes(id)) return clips.worn()[place] === id
    if (place === 'coat' || place === 'legs') return wearing.has(id)
    return place === 'head' ? onHead() === id : place === 'top' || place === 'bottom' ? wornGarment(outfit, place) === id : wornPair(place) === id
  }
  // How many of a piece somebody has, and how many of those are in the
  // pockets and not on the body.
  const owned = id => id === 'helmet' ? Number(!!(forage?.helmet || forage?.packedHelmet)) : id === 'backpack' ? Number(pack)
    : id === 'token' ? Number(hasToken) : isHat(id) ? (hats.get(id) ?? 0) + Number(wears(id)) : clothes.get(id) ?? 0
  const packed = id => isApparel(id) ? owned(id) - Number(wears(id)) : 0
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
  const stamped = known(linked && data.stamped, [...signed])
  let signatures = Array.isArray(data.signatures) ? data.signatures.filter(text => readEntry(text)).slice(-mostSignatures) : []
  const climbs = Object.fromEntries(Object.entries(metres).map(([id, most]) => [id, data.climbs?.[id] > 0 && data.climbs[id] <= most ? data.climbs[id] : 0]))
  const notes = Object.fromEntries(Object.entries(noted).map(([kind, ids]) => [kind, known(data.notes?.[kind], ids)]))
  // A hidden cassette can return to its hiding place without erasing
  // progress towards the collection badge.
  const tapeLog = known(story() && data.tapeLog, secretTapes)
  // Older saves may hold an item passed by a friend without its discovery.
  if (story()) for (const id of noted.devices) if (meals.has(id)) notes.devices.add(id)
  let hasToken = neural || story() && data.hasToken === true
  // Left somewhere today. A new one only lies on the desk in the morning.
  let tokenOut = story() && !hasToken && data.tokenOut === true
  let claim = readClaim(story() && data.claim, hasToken || linked)
  const papers = known(story() && data.papers, looseIds)
  // Sheets that were thrown away today. What they prove stays true.
  const crumpled = known(story() && data.crumpled, paperIds)
  let queuedPrint = story() ? readPrint(data.queuedPrint) : undefined
  let printout = story() ? readPrint(data.printout) : undefined
  let duplicateSource = papers.has('duplicate') && validSource(data.duplicateSource) ? data.duplicateSource : undefined
  let pencil = story() && claim.mark ? readPencil(data.pencil) : undefined
  let noticedRepeat = story() && (linked || hasToken || data.noticedRepeat === true)
  let firstReading = story() ? readSighting(data.firstReading) : undefined
  let wallChalk = readChalk(data.wallChalk, firstReading)
  let checkedDate = story() && Number.isInteger(data.checkedDate) && data.checkedDate > 0 && data.checkedDate <= 999999 ? data.checkedDate : 0
  let threadMask = story() && Number.isInteger(data.threadMask) && data.threadMask > 0 &&
    data.threadMask < 1 << threadParts.length ? data.threadMask : 0
  let loopMask = story() && Number.isInteger(data.loopMask) && data.loopMask > 0 &&
    data.loopMask <= fullLoop && (data.loopMask & loopBits.echo) ? data.loopMask : 0
  let watchGrade = noticedRepeat && [1, 2].includes(data.watchGrade) ? data.watchGrade : 0
  // Older saves used the same stage for a sheet in transit and an exposed token.
  if (claim.stage === 'sent' && claim.mark && !noticedRepeat) claim.stage = 'return'
  const claimStage = () => (claim.stage === 'return' || claim.stage === 'sent') && !noticedRepeat ? 'pending' : claim.stage
  const needsFax = () => claim.stage === 'return' && learned.has('addressed') && !paperSeen('fax')
  let railway = linked && [1, 2, 3].includes(data.railway) ? data.railway : 0
  let coachPrint = story() && [1, 2, 3].includes(data.coachPrint) ? data.coachPrint : 0
  const windowSeat = () => railway === 3 && coachPrint === 3
  let seatUsed = windowSeat() && data.seatUsed === true
  const savedSeat = windowSeat() && !seatUsed && readCarbonStop(data.seatReturn)
  let seatReturn = savedSeat && typeof data.seatReturn.overnight === 'boolean'
    ? Object.freeze({ ...savedSeat, overnight: data.seatReturn.overnight }) : null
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
    tapes: () => new Set([...tapeLog, ...notes.tapes]).size,
    rares: () => Object.keys(hunted).length, tidy: () => binned,
  }
  const availableThemes = () => Object.keys(themes).filter(id => id !== 'signal' || found.has('granite'))
  let wallpaper = availableThemes().includes(data.wallpaper) ? data.wallpaper : null

  const supplies = ['rockets', 'sparklers', ...crackerIds, ...findOrder, ...foodIds]
  let postmarks = readPostmarks(linked && data.postmarks)
  let matched = !!(postmarks.night && postmarks.express && data.matched === true)
  let bay = matched && railway === 3 && data.bay === true
  let luggageUsed = bay && data.luggageUsed === true
  let freight = bay && validStack(data.freight?.id, 1) && validSource(data.freight.source)
    ? { id: data.freight.id, source: data.freight.source } : undefined
  const capacity = bay ? 5 : 4
  let morning
  if (linked && Number.isSafeInteger(data.morning?.lost) && data.morning.lost >= 0 && data.morning.lost <= supplies.length + nightGear.length) {
    morning = { lost: data.morning.lost, kept: [...known(data.morning.kept, supplies)].slice(0, capacity) }
    const worn = known(data.morning.worn, nightGear)
    if (worn.size) morning.worn = [...worn]
    const missing = known(data.morning.missing, [...supplies, ...nightGear].filter(id => !worn.has(id)))
    // Older phones kept only a count. Never guess which items were lost.
    if (missing.size && missing.size === morning.lost) morning.missing = [...missing]
  }
  let parcels = readParcels(data, capacity), delivered = story() && data.delivered === true
  let receipt = linked && data.receipt === true
  let weighbill = linked && [1, 2, 3].includes(data.weighbill) ? data.weighbill : 0
  let benchTicket = linked && !weighbill && ['held', 'used'].includes(data.benchTicket) ? data.benchTicket : ''
  const tracings = new Set(story() && Array.isArray(data.tracings) ? data.tracings.filter(id => imprintDigits.has(id)) : [])
  let counterfoil = weighbill === 3 && completeSet([...tracings]) && data.counterfoil === true
  let carbonStop = counterfoil ? readCarbonStop(data.carbonStop) : undefined
  let flashCell = linked && learned.has('flash-cell') && data.flashCell === true
  let expressUsed = story() && data.expressUsed === true
  let hatchMask = story() && linked && Number.isInteger(data.hatchMask) &&
    data.hatchMask > 0 && data.hatchMask <= 3 ? data.hatchMask : 0
  // Convert pre-banknote wallets once at the clothing exchange rate.
  const balance = story() && Number.isSafeInteger(data.roubles) && data.roubles > 0 ? data.roubles : 0
  let roubles = data.currency === 2 ? balance : Math.min(Number.MAX_SAFE_INTEGER, balance * 250)
  const swept = new Set(story() && Array.isArray(data.swept)
    ? data.swept.slice(0, 257).filter(key => validBin(key) || key === kitchenCarton.packKey) : [])
  let recycled = story() && Number.isInteger(data.recycled) && data.recycled > 0 ? Math.min(cleanupGoal, data.recycled) : 0
  let pendingEarnings = readEarnings(data.pendingEarnings), earnings = readEarnings(data.earnings)
  let pendingBonus = readBonus(pendingEarnings, data.pendingBonus), earningsBonus = readBonus(earnings, data.earningsBonus)
  let seed = story() && Number.isInteger(data.noteSeed) && (data.noteSeed >>> 0) === data.noteSeed ? data.noteSeed : undefined
  function noteSeed() {
    if (!story()) return
    if (seed === undefined) {
      // Numbered walks share a world id. The original solo slot has no id.
      const n = crew ? parseInt(crew, 16) : Math.floor(Math.random() * 2 ** 32)
      seed = (n ^ Math.floor(n / 2 ** 32)) >>> 0
      save()
    }
    return seed
  }
  const tracking = () => story() && crafts.has('ledger')
  const ledger = readLedger(tracking() && data.ledger)
  // Keep the old notebook format until a transfer has actually happened.
  function ledgerRecord() {
    const { received, sent, ...book } = ledger
    if (received) book.received = received
    if (sent) book.sent = sent
    return book
  }
  const validDay = day => Number.isInteger(day) && day > 0 && day <= 999999
  function recordDate(day) {
    if (!story() || noticedRepeat || !validDay(day) || day <= checkedDate) return false
    if (checkedDate) noticedRepeat = true
    else checkedDate = day
    return true
  }
  const pickups = data.banknotes ?? data.coins
  const pinned = data.calendar
  let calendar = story() && validDay(pinned?.day) && [1, 2, 3].includes(pinned.count) && pinned.count <= pinned.day
    ? { day: pinned.day, count: pinned.count } : undefined
  // Older saves had the full illustration on every sheet.
  if (calendar && Number.isInteger(pinned.empty) && pinned.empty > 0 && pinned.empty < 1 << calendar.count)
    calendar.empty = pinned.empty
  // The wagon carries the next impression. Pinned sheets keep their own ink
  // even when somebody scratches a different line on a later Tuesday.
  const engraving = line => {
    const points = readPencil(line)
    return points && Object.freeze(points)
  }
  let loadPending = story() && engraving(data.loadPending)
  let loadInk = story() && engraving(data.loadInk)
  // A proof goes with the signature that was on it when the lever came
  // down. A second visit to the sample hatch mustn't rewrite that order.
  const proved = () => story() && !!(loadInk || loadPending) && weighbill === 3 &&
    learned.has('direct-line') && learned.has('day-press')
  const placement = place => place === 'out' || place === 'in'
  const sugars = (place, n) => place === 'out' && teaOrder(n) ? { sugar: n } : {}
  function readRoom(value, delivered) {
    if (!proved() || !placement(value?.place)) return
    const line = engraving(value.line)
    if (line) return Object.freeze({ place: value.place, line, seen: delivered && value.seen === true, ...sugars(value.place, value.sugar) })
  }
  let roomOrder = readRoom(data.roomOrder, false)
  let roomPrint = readRoom(data.roomPrint, true)
  if (calendar && loadInk && Array.isArray(pinned.etchings) && pinned.etchings.length === calendar.count) {
    const lines = pinned.etchings.map(line => engraving(line) ?? null)
    if (lines.some(Boolean)) calendar.etchings = lines
    if (lines.at(-1) && pinned.punched === true && calendar.empty & (1 << (calendar.count - 1))) calendar.punched = true
  }
  const trainReady = day => story() && neural && weighbill > 0 && validDay(day) && calendar?.day === day &&
    !!calendar.etchings?.at(-1) && !(calendar.empty & (1 << (calendar.count - 1)))
  let banknotes = story() && validDay(pickups?.day) && Number.isInteger(pickups.mask) &&
    pickups.mask > 0 && pickups.mask < (1 << noteValues.length)
    ? { day: pickups.day, mask: pickups.mask } : null
  const active = gear => story() && neural && (issued || gear === true)
  const binCapacity = (limit, gear) => active(gear) ? (bay ? 2 : 1) + ([1, 2, 3].includes(limit) ? limit : 0) : 0
  // Older marks referred to stacks still in the bag. Keep their quantities,
  // including loose finds, without creating parcels the player never posted.
  const received = known(story() && data.received, findOrder)
  for (const id of known(story() && data.marked, findOrder)) received.add(id)
  let forage
  function savedFind(id) {
    if (!received.has(id)) return 0
    const n = (forage ?? data.provisions)?.[id]
    return Number.isInteger(n) && n > 0 && n <= handful[id] ? n : 0
  }
  function bindForage(s) {
    if (forage) return
    for (const id of findOrder) {
      const n = savedFind(id)
      if (n) s[id] = n
    }
    forage = s
    if (foundStick()) learnRecipes()
  }
  const foods = () => [...meals.keys()].filter(id => !isRest(id))
  const rests = () => [...meals.keys()].filter(isRest).reverse()
  const portions = id => meals.get(id) ?? 0
  // One of each of these is going into the shared player. It still belongs
  // in the pocket and its save until the host confirms the change.
  const installing = new Map()
  const lastForDeck = id => installing.has(id) && portions(id) <= 1
  // Room for a guest's purchase or refund until the host replies. These
  // are not possessions yet and never belong in a save or on a shortcut.
  const incoming = new Map(), returningWear = new Map()
  function reserve(id, n = 1, worn = false) {
    // A refused drop can go back under a coat. A fresh pickup of the
    // very same piece has no such claim, even while both are in flight.
    function adjust(counts, by) {
      const total = (counts.get(id) ?? 0) + by
      if (total) counts.set(id, total)
      else counts.delete(id)
    }
    adjust(incoming, n)
    if (worn) adjust(returningWear, n)
    return () => {
      if (!n) return
      adjust(incoming, -n)
      if (worn) adjust(returningWear, -n)
      n = 0
    }
  }
  function stackSize(id) {
    if (id === 'rockets') return rockets
    if (id === 'sparklers') return sparklers
    if (crackerIds.includes(id)) return crackers[id]
    if (findOrder.includes(id)) return forage?.[id] ?? savedFind(id)
    return portions(id)
  }
  const tin = pieTin(data.pie, {
    stackSize, bites: food(pieId).portions, save: () => save(!!storage),
    canUse: id => !lent.has(id) && (id !== 'blueberries' || !!forage),
    carry: (id, n) => carry(id, n, received.has(id)),
  })
  // One cooker per player. A paid pie already occupies it.
  let pot = !tin.state && dishIds.includes(data.pot?.dish) && data.pot.dish !== pieId && typeof data.pot.ready === 'boolean'
    ? { dish: data.pot.dish, ready: data.pot.ready } : null
  function learnRecipes() {
    const found = discoverRecipes(available, recipes, meals, lent, stackSize('sticks'))
    for (const id of found) recipes.add(id)
    return found
  }
  // Seed older bags silently, including their saved provisions.
  learnRecipes()
  // Capture the clips once, before removing anything can cause another
  // tool to slide automatically into a vacant slot.
  const inField = () => new Set(neural ? Object.values(clips.worn()) : [])
  function crossing(s = {}) {
    const worn = [], loose = []
    const item = (id, on) => (neural && on ? worn : loose).push(id)
    if (pack) item('backpack', !packedBag)
    if (s.helmet || s.packedHelmet) item('helmet', s.helmet)
    for (const id of ownedOf(layerIds)) item(id, wearing.has(id))
    for (const id of ownedOf(pairIds)) item(id, shoes === id)
    for (const id of inField()) if (nightGear.includes(id) && !lent.has(id)) worn.push(id)
    return { worn, loose }
  }
  function atRisk(s) {
    if (!story()) return []
    const worn = inField()
    return [...meals.keys(), ...findOrder, ...fireworks].filter(id =>
      !lent.has(id) && !isRest(id) && id !== deckId && !worn.has(id) && stackSize(id) > 0)
      .concat(crossing(s).loose)
  }
  function canDeposit(id, limit, gear) {
    return parcels.length < binCapacity(limit, gear) && !parcels.some(p => p.id === id) &&
      !lent.has(id) && !installing.has(id) && (!looseFinds.includes(id) || !!forage) && validStack(id, stackSize(id))
  }
  function carry(id, amount, remember) {
    if (looseFinds.includes(id)) {
      forage[id] = amount
      if (remember) received.add(id)
      else received.delete(id)
    } else if (id === 'rockets') rockets = amount
    else if (id === 'sparklers') sparklers = amount
    else if (crackerIds.includes(id)) crackers[id] = amount
    else if (amount) meals.set(id, amount)
    else meals.delete(id)
  }
  // A handoff must save its debit or receipt before telling the other
  // player. Ordinary local pickups can still work without storage.
  function changeStock(id, delta, required) {
    const before = stackSize(id), next = before + delta
    if (required && (!Number.isSafeInteger(next) || next < 0)) return false
    carry(id, Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, next)))
    if (save(required)) return true
    carry(id, before)
    return false
  }
  // Both sides of the transfer go into one save. A failed write must leave
  // the original order, quantity and collection point available for retry.
  function transfer(parcel, amount, dest, issueTag = false) {
    const { id } = parcel, previous = parcels, past = delivered, before = stackSize(id), tracked = received.has(id)
    const hadReceipt = receipt, previousMarks = postmarks, previousBox = freight
    carry(id, amount, !!amount)
    // Only a physical collection point can stamp a receipt or issue a ride.
    if (amount && parcel.ready && dest) {
      delivered = true
      if (parcel.overnight) {
        receipt = true
        if (issueTag) freight = { id, source: parcel.source }
      }
      // Older parcels can be ready with no record of the service used.
      if (parcel.overnight !== undefined) {
        const kind = parcel.overnight ? 'night' : 'express'
        if (!postmarks[kind]) postmarks = { ...postmarks, [kind]: { id, source: parcel.source, dest } }
      }
    }
    parcels = amount ? parcels.filter(p => p !== parcel) : [...parcels, parcel]
    if (save(true)) return true
    parcels = previous
    delivered = past
    receipt = hadReceipt
    postmarks = previousMarks
    freight = previousBox
    carry(id, before, tracked)
    return false
  }
  function deposit(id, source, limit, gear, nightOnly = false) {
    if (!validSource(source) || !canDeposit(id, limit, gear)) return false
    return transfer({ id, count: stackSize(id), source, ready: false, ...(nightOnly === true && { nightOnly }) }, 0)
  }
  function expedite(gear, target) {
    const parcel = parcels.find(p => !p.ready && !p.nightOnly && (!target || target === p))
    if (!active(gear) || expressUsed || !parcel) return false
    parcel.ready = true
    parcel.overnight = false
    expressUsed = true
    if (save(true)) return true
    parcel.ready = false
    delete parcel.overnight
    expressUsed = false
    return false
  }
  function mergedStack({ id, count: units }) {
    if (lent.has(id)) return
    const n = stackSize(id) + units
    if (!validStack(id, n + (incoming.get(id) ?? 0)) || looseFinds.includes(id) && !forage) return
    if (packable.has(id) && !fitsFood({ foods, portions, incoming }, id, units)) return
    return n
  }
  function collect(source, id = parcels[0]?.id, gear, canTag = () => !freight) {
    const parcel = parcels.find(p => p.id === id)
    if (!active(gear) || !parcel || !validSource(source)) return false
    if (parcel.ready ? source === parcel.source : source !== parcel.source) return false
    const n = mergedStack(parcel)
    if (!n) return false
    const issueTag = bay && parcel.overnight && canTag(parcel.source, freight?.source)
    return transfer(parcel, n, source, issueTag)
  }
  const overnightParcel = p => p.ready && p.overnight === true
  function pullLuggage(id, gear) {
    if (!active(gear) || !bay || !pack || packedBag || luggageUsed) return false
    const parcel = parcels.find(p => p.id === id && overnightParcel(p))
    const n = parcel && mergedStack(parcel)
    if (!n) return false
    const known = learned.has('bag-pull')
    luggageUsed = true
    learned.add('bag-pull')
    if (transfer(parcel, n)) return true
    luggageUsed = false
    if (!known) learned.delete('bag-pull')
    return false
  }
  function matchPostmarks() {
    if (!story() || !neural || matched || !postmarks.night || !postmarks.express) return false
    matched = true
    if (save(true)) return true
    matched = false
    return false
  }
  function claimBay() {
    if (!story() || !neural || !matched || railway !== 3 || bay) return false
    bay = true
    if (save(true)) return true
    bay = false
    return false
  }
  // The caller stages the receipt (banknote, garment, stamp or returned goods).
  // Commit that, the balance and both notebook columns in one write.
  function canPay(category, amount) {
    const column = columns[category]
    const balance = column === 'earned' ? roubles + amount : roubles - amount
    return Number.isSafeInteger(amount) && amount >= 0 && Number.isSafeInteger(balance) && balance >= 0 &&
      (!tracking() || Number.isSafeInteger(ledger[column] + amount))
  }
  function pay(category, amount, required = true) {
    return canPay(category, amount) && commitPayment(category, amount, required, tracking())
  }
  function commitPayment(category, amount, required, log) {
    const column = columns[category], change = column === 'earned' ? amount : -amount
    roubles += change
    if (log) {
      ledger[category] += amount
      ledger[column] += amount
    }
    if (save(required)) return true
    roubles -= change
    if (log) {
      ledger[category] -= amount
      ledger[column] -= amount
    }
    return false
  }
  // One outgoing handoff at a time. If the recipient refuses it, undo
  // the original debit even if the sender has since made a notebook.
  let outgoing
  const validTransfer = amount => story() && Number.isSafeInteger(amount) && amount > 0
  function giveRoubles(amount) {
    if (!validTransfer(amount) || !pay('sent', amount)) return false
    outgoing = { amount, logged: tracking() }
    return true
  }
  function refundRoubles(amount) {
    if (!validTransfer(amount) || amount !== outgoing?.amount || !Number.isSafeInteger(roubles + amount)) return false
    if (!commitPayment('sent', -amount, true, outgoing.logged)) return false
    outgoing = undefined
    return true
  }
  // Paper money is available before bin registration. Store the day's
  // pickups with the credit so a failed save leaves the note on the ground.
  const noteTaken = (day, slot) => banknotes !== null && banknotes.day === day && !!(banknotes.mask & (1 << slot))
  function takeNote(day, slot) {
    if (!story() || !validDay(day) || day < (banknotes?.day ?? 0) || !Number.isInteger(slot) ||
        slot < 0 || slot >= noteValues.length || noteTaken(day, slot)) return 0
    const value = noteValues[slot], before = banknotes
    banknotes = { day, mask: (banknotes?.day === day ? banknotes.mask : 0) | (1 << slot) }
    if (pay('banknotes', value)) return value
    banknotes = before
    return 0
  }
  // Keep normal refunds below the cost of a new pack. The neighbourhood
  // cleanup bonus is paid just once when the fifth empty lands each day.
  function recyclingPay(n) {
    return n * recyclingRate + (recycled < cleanupGoal && recycled + n >= cleanupGoal ? cleanupBonus : 0)
  }
  function recycle(n = 1, gear, id) {
    if (!active(gear) || !Number.isSafeInteger(n) || n < 1) return 0
    return payEmpties(n, id === undefined ? [] : [[id, n]])
  }
  function payEmpties(count, stacks) {
    const previous = recycled, before = pendingEarnings, previousBonus = pendingBonus
    const earned = recyclingPay(count), next = new Map(before)
    for (const [id, n] of stacks) {
      if (food(id)?.way !== 'rest') return 0
      const old = next.get(id)
      next.set(id, { id, count: (old?.count ?? 0) + n, amount: (old?.amount ?? 0) + n * recyclingRate })
    }
    const bonus = stacks.length ? earned - count * recyclingRate : 0
    let total = pendingBonus + bonus
    for (const row of next.values()) total += row.amount
    if (!Number.isSafeInteger(total)) return 0
    recycled = Math.min(cleanupGoal, recycled + count)
    pendingEarnings = next
    pendingBonus += bonus
    if (pay('recycling', earned)) return earned
    recycled = previous
    pendingEarnings = before
    pendingBonus = previousBonus
    return 0
  }
  function stampTop(id, unlocked, gear) {
    if (!active(gear) || unlocked !== true || !signed.has(id) || stamped.has(id) || roubles < stampPrice) return false
    stamped.add(id)
    if (pay('fees', stampPrice)) return true
    stamped.delete(id)
    return false
  }
  function buyGarment(id) {
    if (typeof id !== 'string' || !Object.hasOwn(garments, id) || hasClothes(id)) return false
    const { slot, price } = garments[id], cost = story() ? price : 0
    if (roubles < cost) return false
    // The receipt, balance and first wear must reach storage together.
    const before = outfit[slot]
    clothes.set(id, 1)
    outfit[slot] = id
    if (pay('garments', cost, cost > 0)) return true
    if (before) outfit[slot] = before
    else delete outfit[slot]
    clothes.set(id, 0)
    return false
  }
  // From the rack in the shop, unless today's one is already taken.
  function borrow(id) {
    if (hasClothes(id)) return true
    if (issuedHats.has(id)) return false
    issuedHats.add(id)
    clothes.set(id, 1)
    return true
  }
  // A swap from a menu or the shop uses the same pocket as a drag.
  function swapCell(before, id) {
    const pos = layout.get(id), key = slots[id]
    if (layout.delete(id) && before) layout.set(before, pos)
    if (key) {
      delete slots[id]
      if (before) slots[before] = key
    }
  }
  // One of several alike leaves the rest of them in the pocket, and what
  // comes off joins its own kind there.
  function swapWorn(before, id) {
    if (!(packed(id) > 1)) swapCell(packed(before) > 0 ? null : before, id)
  }
  // Out of the pockets a jacket goes by its colour, and the one in your own
  // colour is yours. An odd one from another walk stays as it was.
  const looseWear = id => id === originals.top.id ? jacketFor(slot()) : id
  const ownWear = id => id === jacketFor(slot()) ? originals.top.id : id
  // After changing player slots, the original jacket and a friend's jacket
  // can have the same colour. Keep the selected pocket until confirmation.
  const wearCell = id => ({ id, key: slots[id], pos: layout.get(id) })
  const dress = id => {
    const place = wearPlace(id)
    if (layerIds.includes(id)) wearing.add(id)
    if (place === 'hands') bareHands = !hasClothes(starterPairs.hands)
    else if (place === 'feet') shoes = id === starterPairs.feet ? 'street' : id
    else if (id === originals[place]?.id) delete outfit[place]
    else if (originals[place]) outfit[place] = id
  }
  const undress = id => {
    const place = wearPlace(id)
    wearing.delete(id)
    if (place === 'hands') bareHands = true
    else if (place === 'feet') shoes = 'socks'
    else if (originals[place]) outfit[place] = baseLayers[place]
  }
  function wearNow() {
    const before = { ...outfit }, pair = shoes, bare = bareHands, over = [...wearing]
    return () => {
      wearing.clear()
      for (const id of over) wearing.add(id)
      for (const part of ['top', 'bottom']) {
        if (before[part]) outfit[part] = before[part]
        else delete outfit[part]
      }
      shoes = pair
      bareHands = bare
    }
  }
  function takeClothes(k, equip, required = false, cell) {
    const id = cell?.id ?? ownWear(k)
    if (!clothes.has(id) || borrowable.includes(id) && !story()) return false
    const count = clothes.get(id), fresh = !packed(id), undo = wearNow()
    // A watch or torch finds a free clip by itself, like other tools.
    const unclip = clips.beforePickup(id)
    clothes.set(id, count + 1)
    if (equip) dress(id)
    else if (fresh && packed(id)) returnCell(id, cell)
    if (save(required)) return true
    clothes.set(id, count)
    unclip?.()
    undo()
    return false
  }
  function dropClothes(id, fromBag, required = false) {
    if (!clothes.has(id) || !(fromBag ? packed(id) : wears(id))) return false
    const count = clothes.get(id), pos = layout.get(id), key = slots[id], undo = wearNow()
    if (fromBag && packed(id) === 1) swapCell(null, id)
    if (!fromBag) undress(id)
    clothes.set(id, count - 1)
    // Work gloves over bare hands do not leave a wool pair to go back to.
    if (id === starterPairs.hands && !hasClothes(id)) bareHands = true
    if (save(required)) return true
    clothes.set(id, count)
    undo()
    if (pos != null) layout.set(id, pos)
    if (key) slots[id] = key
    return false
  }
  // Of these there is just one. The helmet lasts no longer than the walk.
  function gearNow() {
    const before = { pack, packedBag, mounted, hasToken, neural, tokenOut }, on = forage?.helmet, off = forage?.packedHelmet
    return () => {
      ({ pack, packedBag, mounted, hasToken, neural, tokenOut } = before)
      if (forage) setHelmet(on, off)
    }
  }
  function setHelmet(on, off) {
    if (on) forage.helmet = on
    else delete forage.helmet
    if (off) forage.packedHelmet = off
    else delete forage.packedHelmet
  }
  // Only whoever has earned a token of their own can carry one.
  const tokenFits = () => story() && !hasToken && (linked || claimStage() === 'sent')
  function takeGear(id, equip, required = false, cell, number) {
    if (owned(id) || id === 'token' && !tokenFits() || id === 'helmet' && !(forage && number)) return false
    const undo = gearNow()
    if (id === 'helmet') equip ? setHelmet(number) : setHelmet(undefined, number)
    else if (id === 'backpack') {
      pack = true
      packedBag = !equip
    } else {
      hasToken = true
      tokenOut = false
      neural = !!equip && linked
    }
    if (packed(id)) returnCell(id, cell)
    if (save(required)) return true
    undo()
    return false
  }
  function dropGear(id, fromBag, required = false) {
    if (!(fromBag ? packed(id) : wears(id))) return false
    const undo = gearNow(), pos = layout.get(id), key = slots[id]
    if (fromBag) swapCell(null, id)
    if (id === 'helmet') setHelmet()
    else if (id === 'backpack') pack = packedBag = mounted = false
    else {
      hasToken = neural = false
      tokenOut = true
    }
    if (save(required)) return true
    undo()
    if (pos != null) layout.set(id, pos)
    if (key) slots[id] = key
    return false
  }
  // A late refusal must not evict a new occupant of the old cell.
  function returnCell(id, cell) {
    if (!cell || slots[id] || layout.has(id)) return
    const { key, pos } = cell
    if (key && !owner(key) && ![...layout.values()].includes(slotKeys.indexOf(key))) slots[id] = key
    if (pos != null && ![...layout.values()].includes(pos)) layout.set(id, pos)
  }
  function wearGarment(part, id) {
    if (part !== 'top' && part !== 'bottom') return false
    // The fitting room used null for "original" before it had a pocket ID.
    if (id === null) id = originals[part].id
    if (id !== baseLayers[part] && (!ownsGarment(id) || allGarments[id].slot !== part)) return false
    swapWorn(wornGarment(outfit, part), id)
    if (id !== originals[part].id) outfit[part] = id
    else delete outfit[part]
    save()
    return true
  }
  function changeTicket(next, gear) {
    if (!active(gear) || weighbill || !((!benchTicket && next === 'held') ||
        (benchTicket === 'held' && next === 'used'))) return false
    const previous = benchTicket
    benchTicket = next
    if (save(true)) return true
    benchTicket = previous
    return false
  }
  function fileWeighing(next = 1) {
    if (!story() || !neural || ![1, 2, 3].includes(next) || next > weighbill + 1) return false
    if (weighbill >= next) return true
    const before = weighbill
    weighbill = next
    if (save(true)) {
      benchTicket = ''
      return true
    }
    weighbill = before
    return false
  }
  function traceImprint(id) {
    if (!story() || !imprintDigits.has(id) || (id === 'watch' ? !linked : !portions(id))) return false
    if (tracings.has(id)) return true
    tracings.add(id)
    if (save(true)) return true
    tracings.delete(id)
    return false
  }
  function canCopy() {
    return story() && counterfoil && neural && portions(mapperId) > 0 && clips.worn().map === mapperId
  }
  function punchRoll(digits) {
    if (!story() || !neural || weighbill !== 3 || counterfoil || !completeSet([...tracings]) ||
      !matchingPunch(digits)) return false
    counterfoil = true
    if (pay('refunds', stampPrice)) return true
    counterfoil = false
    return false
  }
  // The station grocer takes just three kinds of container. Registered
  // bins still take all empties at their own rate.
  function emptyOffer(category) {
    const shop = category === 'returns'
    if (shop && (!story() || crafts.get('ledger') !== 2)) return { amount: 0 }
    const stacks = []
    let count = 0
    for (const [id, quantity] of partsRoll().spare) {
      if (shop && !returnKinds.has(food(id).kind)) continue
      count += quantity
      stacks.push([id, quantity])
    }
    const amount = shop ? count * containerRate : recyclingPay(count)
    return { stacks, count, amount: canPay(category, amount) ? amount : 0 }
  }
  // Recheck the exact selection at the till. A fish may have been given
  // away or eaten since the offer was displayed. Never substitute another.
  function fishOffer(ids) {
    const amount = story() && catchPrice(crafts.get('creel'), ids)
    if (!amount || !canPay('fish', amount) || ids.some(id => lent.has(id) || portions(id) < 1)) return { amount: 0 }
    return { amount, stacks: ids.map(id => [id, 1]) }
  }
  function cashIn(category, ids) {
    const { stacks, count, amount } = category === 'fish' ? fishOffer(ids) : emptyOffer(category)
    if (!amount) return 0
    const before = [...meals]
    for (const [id, quantity] of stacks) {
      if (quantity === portions(id)) meals.delete(id)
      else meals.set(id, portions(id) - quantity)
    }
    if (category === 'recycling' ? payEmpties(count, stacks) : pay(category, amount)) return amount
    meals.clear()
    for (const [id, quantity] of before) meals.set(id, quantity)
    return 0
  }
  const recycleEmpties = gear => active(gear) ? cashIn('recycling') : 0
  // Derive earned documents from the same facts that authorize the
  // corresponding action. A forged inventory list cannot grant a ride.
  const evidence = {
    receipt: () => receipt, postmarks: () => postmarks.night || postmarks.express,
    freight: () => freight, railTicket: () => railway, luggageTag: () => bay,
    summitPass: () => stamped.size, summitSketch: () => solved.size,
    rubbing: () => weighbill, meterStrip: () => weighbill >= 2,
    counterfoil: () => counterfoil, carbonCopy: () => carbonStop,
    waybill: () => weighbill === 3 || weighbill === 2 && papers.has('waybill'),
    benchTicket: () => !weighbill && (benchTicket || papers.has('benchTicket')),
    calendarLeaf: () => calendar, coupons: () => hatchMask, impressions: () => loopMask,
    ownerNote: () => recipes.has('signal'),
    printout: () => printout,
    envelope: () => !claim.mark && !hasToken && papers.has('envelope'),
    reply: () => claim.stage === 'return' && papers.has('reply'),
    duplicate: () => claim.mark && papers.has('duplicate') &&
      (claim.stage !== 'posted' || nextClaim(claim, 'copy', duplicateSource)),
  }
  const inFolder = id => isPaper(id) && !!(evidence[id] ? evidence[id]() : papers.has(id))
  const ownPaper = id => story() && inFolder(id)
  const hasPaper = id => ownPaper(id) && !crumpled.has(id)
  // The lid and the player can be separated by a reload before the
  // duplicate is read. Keep only a different, well-formed source.
  for (const id of papers) {
    if (!inFolder(id) || id.startsWith('strip') && !heard.has(id.slice(5))) papers.delete(id)
  }
  const loosePapers = () => [...papers].filter(inFolder)

  // A stamp can change one side without changing the other. Compare each
  // face with the edition that was read, so rolling back a failed transaction
  // also restores the read mark. Only two bits per paper need to be saved.
  const editions = {
    fax: () => Number(learned.has('addressed')),
    postmarks: back => back ? postmarks.night : matched || postmarks,
    railTicket: back => back ? coachPrint + (seatReturn ? seatReturn.overnight ? 8 : 4 : seatUsed ? 12 : 0)
      : railway + (matched ? 4 : 0),
    freight: () => freight,
    printout: () => printout,
    summitPass: () => stamped.size,
    summitSketch: () => solved.size,
    benchTicket: () => benchTicket,
    carbonCopy: () => carbonStop,
    calendarLeaf: () => calendar,
    mail: () => parcels.filter(overnightParcel).length,
    coupons: () => hatchMask,
    impressions: back => back
      ? loopSites.reduce((bits, id) => learned.has(comparisonId(id)) ? bits | loopBits[id] : bits, 0)
      : loopMask,
  }
  const edition = (id, back) => editions[id]?.(back) ?? 0
  const seenFaces = new Map()
  if (story() && data.paperSeen && typeof data.paperSeen === 'object') {
    for (const id of paperIds) {
      const mask = data.paperSeen[id]
      if (!inFolder(id) || ![1, 2, 3].includes(mask)) continue
      seenFaces.set(id, [mask & 1 ? edition(id, false) : undefined, mask & 2 ? edition(id, true) : undefined])
    }
  }
  function seen(id, back) {
    const read = seenFaces.get(id)?.[Number(back)]
    return read !== undefined && read === edition(id, back)
  }
  function savedFaces() {
    let marks
    for (const id of seenFaces.keys()) {
      if (!inFolder(id)) continue
      const mask = (seen(id, false) ? 1 : 0) | (seen(id, true) ? 2 : 0)
      if (mask) (marks ??= {})[id] = mask
    }
    return marks
  }
  function paperSeen(id, back = false) {
    return ownPaper(id) && typeof back === 'boolean' && seen(id, back)
  }
  // The blue sheet must have passed through a real printer first.
  const canMatchDoors = () => (claim.stage === 'return' || claim.stage === 'sent') &&
    doorPapers.every(id => paperSeen(id))
  // When inspection files a discovery, let its own transaction commit both.
  function markPaperSeen(id, back = false, commit) {
    if (!hasPaper(id) || typeof back !== 'boolean') return false
    if (seen(id, back)) return commit ? commit() : true
    const before = seenFaces.get(id)
    const faces = before ? before.slice() : []
    faces[Number(back)] = edition(id, back)
    seenFaces.set(id, faces)
    if (commit ? commit() : save(true)) return true
    if (before) seenFaces.set(id, before)
    else seenFaces.delete(id)
    return false
  }

  function nextDay(s) {
    if (!story()) return
    queuedPrint = printout = undefined
    crumpled.clear()
    tokenOut = false
    tin.clear()
    pot = null
    gaveCorner = false
    for (const id of dailyPapers) {
      if (id === 'fax' && learned.has('addressed')) continue
      papers.delete(id)
      seenFaces.delete(id)
    }
    if (!papers.has('fax')) {
      layout.delete('fax')
      delete slots.fax
    }
    flask = null
    earnings = pendingEarnings
    pendingEarnings = new Map()
    earningsBonus = pendingBonus
    pendingBonus = 0
    breakfast = 0
    teaLumps = 0
    recycled = 0
    swept.clear()
    issuedHats.clear()
    const worn = inField()
    if (flashCell && neural) learned.add(worn.has('light') ? 'flash-held' : 'flash-faded')
    if (!worn.has('light')) flashCell = false
    if (!neural) hasToken = false
    layout.delete('helmet')
    expressUsed = false
    luggageUsed = false
    if (coachPrint === 1) coachPrint = 2
    if (loadPending) {
      loadInk = loadPending
      loadPending = undefined
    }
    if (roomOrder) {
      roomPrint = roomOrder
      roomOrder = undefined
    }
    seatUsed = false
    if (seatReturn) seatReturn = seatReturn.overnight ? null : Object.freeze({ ...seatReturn, overnight: true })
    // A parcel that arrived early stays an express delivery even if left until morning.
    for (const parcel of parcels) if (!parcel.ready) {
      delete parcel.nightOnly
      parcel.ready = true
      parcel.overnight = true
    }
    // Take the reading before an emptied clip can choose another item.
    // The phone had no connection on nights without the insert.
    // A parcel already in the post still has its own tracking slip.
    const kept = parcels.map(p => p.id)
    morning = kept.length ? { kept, lost: 0 } : undefined
    if (neural) {
      const returned = crossing(s).worn, missing = atRisk(s)
      morning = { kept, lost: missing.length }
      learned.add('carry')
      if (returned.length) {
        morning.worn = returned
        learned.add('carry-worn')
      }
      if (missing.length) {
        morning.missing = missing
        learned.add('carry-loss')
      }
    }
    received.clear()

    // Clocking in opens the bins. Only the wearer's own chip carries gear.
    // The watch, torch and one pair of binoculars belong to the starter kit.
    lenses = Math.min(lenses, 1)
    cans.clear()
    if (!neural || packedBag) pack = mounted = false
    packedBag = false
    if (!neural) wearing.clear()
    if (!neural && pairIds.includes(shoes)) shoes = streetShoes()
    for (const id of borrowable) clothes.set(id, Number(wears(id)))
    for (const id of starterTools) clothes.set(id, 1)
    if (!neural) fitted.clear()

    // A found tool can be picked up at its original spot tomorrow. Clear
    // its claim even if it was on the ground when the town reset.
    for (const id of notes.tapes) tapeLog.add(id)
    notes.tapes.clear()
    if (!neural || notes.devices.has(dialId) && !meals.has(dialId)) dialParts = []
    for (const id of notes.devices) if (!worn.has(id)) notes.devices.delete(id)
    for (const id of meals.keys()) {
      if (id === deckId) continue // Borrowed from the shared town.
      if (worn.has(id) && !lent.has(id)) {
        meals.set(id, Math.min(meals.get(id), food(id).portions))
        continue
      }
      meals.delete(id)
      lent.delete(id)
    }
    if (forage) for (const id of findOrder) forage[id] = 0
    for (const id of crackerIds) crackers[id] = 0
    rockets = sparklers = 0
    save()
  }
  function state() {
    const sheets = loosePapers(), marks = savedFaces()
    const savedPicks = [...keySets].filter(([, set]) => set.picks.size)
    return {
      steps,
      seen: [...petted],
      petted: [...petted],
      ...(introductions.size && { greeted: [...introductions] }),
      ...(trust.size && { catTrust: Object.fromEntries(trust) }),
      ...(catMeals.size && { catMeals: Object.fromEntries(catMeals) }),
      ...(heard.size && { heard: [...heard] }),
      ...(tishkaTrail && { tishkaTrail }),
      found: [...found],
      earned: [...earned],
      ...(stackPicks.size && { stackPicks: Object.fromEntries(stackPicks) }),
      ...(layout.size && { layout: Object.fromEntries(layout) }),
      ...(Object.keys(slots).some(id => kept.has(id)) && { slots: numbers(slots) }),
      ...(Object.keys(chosen).some(id => kept.has(id)) && { chosen: numbers(chosen) }),
      ...(keySets.size && { keySets: Object.fromEntries([...keySets].map(([n, set]) => [n, { ...set.keys }])) }),
      ...(savedPicks.length && { keyPicks: Object.fromEntries(savedPicks.map(([n, set]) => [n, Object.fromEntries(set.picks)])) }),
      ...(activeKeySet && { activeKeySet }),
      ...(beacon && { beacon: { ...beacon } }),
      ...(lenses !== 1 && { lenses }),
      ...(cans.size && { cans: [...cans] }),
      ...(rockets && { rockets }),
      ...(sparklers && { sparklers }),
      ...Object.fromEntries(crackerIds.filter(id => crackers[id]).map(id => [id, crackers[id]])),
      ...(dialParts.length && { dialParts }),
      ...(tapeLog.size && { tapeLog: [...tapeLog] }),
      ...(meals.size > lent.size && { food: keepable() }),
      ...(fireIds.some(id => toasts[id] && meals.has(id)) && { toast: Object.fromEntries(fireIds.filter(id => toasts[id] && meals.has(id)).map(id => [id, toasts[id]])) }),
      ...(pack && { pack }),
      ...(packedBag && { packedBag }),
      ...(care && { care }),
      ...(flask && { flask: { ...flask } }),
      ...(visits && { visits }),
      ...(gaveCorner && { gaveCorner }),
      ...(story() && { neural, issued, hasToken }),
      ...(tokenOut && { tokenOut }),
      ...(crumpled.size && { crumpled: [...crumpled] }),
      ...(morning && { morning }),
      ...(fitted.size && { fitted: [...fitted] }),
      ...(crafts.size && { crafts: Object.fromEntries(crafts) }),
      ...(recipes.size && { recipes: available.filter(id => recipes.has(id)) }),
      ...(solved.size && { summitSketches: [...solved] }),
      ...(markedDish && { markedDish }),
      ...(tin.state && { pie: tin.state }),
      ...(pot && { pot: { ...pot } }),
      ...(cleatsOff && { cleatsOff }),
      ...(partPins.length && { partPins: [...partPins] }),
      ...clips.saved(),
      ...(parcels.length && { parcels: parcels.map(p => ({ ...p })) }),
      ...(hatchMask && { hatchMask }),
      ...(issuedHats.size && { issuedHats: [...issuedHats] }),
      ...(roubles && { currency: 2, roubles }),
      ...(recycled && { recycled }),
      ...(swept.size && { swept: [...swept] }),
      ...(seed !== undefined && { noteSeed: seed }),
      ...(banknotes && { banknotes: { ...banknotes } }),
      ...(tracking() && { ledger: ledgerRecord() }),
      ...(pendingEarnings.size && { pendingEarnings: earningsCopy(pendingEarnings) }),
      ...(pendingBonus && { pendingBonus }),
      ...(earnings.size && { earnings: earningsCopy(earnings) }),
      ...(earningsBonus && { earningsBonus }),
      ...(expressUsed && { expressUsed }),
      ...(luggageUsed && { luggageUsed }),
      ...(flashCell && { flashCell }),
      ...(delivered && { delivered }),
      ...(receipt && { receipt }),
      ...((postmarks.night || postmarks.express) && { postmarks: readPostmarks(postmarks) }),
      ...(matched && { matched }),
      ...(bay && { bay }),
      ...(freight && { freight: { ...freight } }),
      ...(weighbill && { weighbill }),
      ...(benchTicket && !weighbill && { benchTicket }),
      ...(railway && { railway }),
      ...(coachPrint && { coachPrint }),
      ...(seatReturn && { seatReturn }),
      ...(seatUsed && { seatUsed }),
      ...(mounted && { receiver: true }),
      ...(linked && { linked }),
      ...(tokenOpen && { tokenOpen }),
      ...(breakfast && { breakfast }),
      ...(noticedRepeat && { noticedRepeat }),
      ...(firstReading && { firstReading }),
      ...(wallChalk && { wallChalk }),
      ...(checkedDate && { checkedDate }),
      ...(calendar && { calendar }),
      ...(loadPending && { loadPending }),
      ...(loadInk && { loadInk }),
      ...(teaLumps && fullGlass() && { teaLumps }),
      ...(lastTea !== undefined && { lastTea }),
      ...(roomOrder && { roomOrder }),
      ...(roomPrint && { roomPrint }),
      ...(watchGrade && { watchGrade }),
      ...(threadMask && { threadMask }),
      ...(loopMask && { loopMask }),
      ...(learned.size && { learned: [...learned] }),
      ...(focusLead && { focusLead }),
      ...(linked && { archive: [...archive] }),
      ...(pencil && { pencil: pencil.slice() }),
      ...(sheets.length && { papers: sheets }),
      ...(marks && { paperSeen: marks }),
      ...(sheets.includes('duplicate') && duplicateSource && { duplicateSource }),
      ...(claim.stage && (!neural || claim.mark) && { claim: { ...claim } }),
      ...(tracings.size && { tracings: [...tracings] }),
      ...(counterfoil && { counterfoil }),
      ...(carbonStop && { carbonStop }),
      ...(stamped.size && { stamped: [...stamped] }),
      ...(received.size && { received: [...received] }),
      ...(received.size && { provisions: Object.fromEntries(findOrder.filter(savedFind).map(id => [id, savedFind(id)])) }),
      ...(ownedOf(layerIds).length && { layers: ownedOf(layerIds), wearing: [...wearing] }),
      ...(homeKit !== 'original' && { homeKit }),
      ...([...clothes].some(([id, n]) => written(id, n)) && {
        clothes: Object.fromEntries([...clothes].filter(([id, n]) => written(id, n))) }),
      ...(ownedOf(shopClothes).length && { wardrobe: ownedOf(shopClothes) }),
      ...((ownedOf(shopClothes).length || outfit.top || outfit.bottom) && { outfit: { ...outfit } }),
      ...(hat !== undefined && { hat }),
      ...(hats.size && { hats: Object.fromEntries(hats) }),
      ...(bareHands && { bareHands }),
      ...(ownedOf(pairIds).length && { pairs: ownedOf(pairIds) }),
      ...((ownedOf(pairIds).length || shoes !== 'street') && { shoes }),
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
  function save(required = false, recipe) {
    revision++
    const found = learnRecipes()
    // A successful experiment or the second half of a sketch teaches the
    // recipe in the same transaction as the item or the answer.
    if (recipe && !recipes.has(recipe)) {
      recipes.add(recipe)
      found.push(recipe)
    }
    // The words from Notepad stay in the local save, outside the walk
    // report and anything a friend can see on the wire.
    const snapshot = state()
    if (queuedPrint) snapshot.queuedPrint = queuedPrint
    if (printout) snapshot.printout = printout
    const record = JSON.stringify(snapshot)
    saved = progress.write(record)
    if (!saved && required) {
      for (const id of found) recipes.delete(id)
      return false
    }
    // Only a change kept in memory needs a retry. A rejected transaction
    // rolls back above and must not cancel an earlier unsaved change.
    retryOnLeave = !saved && !progress.changed
    if (tab && !progress.changed) {
      const pending = !saved && progress.baseline !== null
      try {
        // Keep the comparison and the pending bag in one tab write.
        // The shared save never contains the previous record.
        tab.setItem(key, pending ? JSON.stringify({ ...snapshot, pendingFrom: progress.baseline }) : record)
      } catch {
        // A smaller copy can still rescue a missing save, but never
        // supersede an existing one without its matching baseline.
        if (pending) try { tab.setItem(key, record) } catch { /* Both stores are full. */ }
      }
    }
    if (teaLumps && !fullGlass()) teaLumps = 0
    if (found.length) onRecipes(found)
    return true
  }
  function updateChalk(next) {
    const before = wallChalk
    wallChalk = next
    if (save(true)) return true
    wallChalk = before
    return false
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
  function hear(name, torn = false) {
    if (!hidingIds.includes(name) || heard.has(name) || petted.has(name)) return
    heard.add(name)
    if (torn && story()) papers.add(stripId(name))
    if (!save(torn && story() && !!storage)) {
      heard.delete(name)
      papers.delete(stripId(name))
      return false
    }
    counted('poster', name)
    return true
  }
  // A clue opens the case without tearing paper off either poster.
  const knownCats = () => albumCats.filter(c => !c.hidden || heard.has(c.name) || petted.has(c.name) || (tishkaTrail && c.name === 'Tishka'))
  // Whether the phone tells about an achievement yet.
  function revealed(id) {
    if (earned.has(id)) return true
    if (story()) {
      if (id === 'radio') return parts() > 0
      if (id === 'rare') return noticedRepeat
      if (id === 'quarry') return visited.has('quarry')
      if (id === 'secret') return found.has('granite')
    }
    return !sealed.has(id) && (!collected.has(id) || tally[id]() > 0)
  }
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
    const entry = readEntry(text)
    if (!entry || entry.old || entry.top !== id) return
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
    rememberedItem: slot => stackPicks.get(slot),
    rememberItem,
    slotFor: id => slots[id],
    position: id => layout.get(id),
    moveCells, moveInGrid,
    swapEquipmentCells(id, previous, pos) {
      // Counts are after the swap. The new piece can leave a spare
      // behind, or the one taken off can join an existing stack.
      if (id === 'lens' ? lenses > 1 : packed(id)) return
      const released = id && layout.delete(id)
      const joins = previous === 'lens' ? lenses > 1 : packed(previous) > 1
      // A helmet covers the hat without packing it.
      if (previous && pos != null && !joins && id !== 'helmet') moveCells([previous, pos])
      else if (released) save()
    },
    itemAt: owner,
    keySet: n => keySets.has(n) ? { ...keySets.get(n).keys } : null,
    keyPicks: n => n === undefined ? readyPicks() : new Map(keySets.get(n)?.picks),
    get activeKeySet() { return activeKeySet },
    get beacon() { return beacon },
    saveBeacon(at) {
      const next = at === null ? null : beaconAt(at)
      if (!crafts.has('beacon') || next === undefined) return false
      const old = beacon
      beacon = next
      if (save(true)) return true
      beacon = old
      return false
    },
    saveKeySet: n => changeKeySet(n, true),
    recallKeySet: n => changeKeySet(n, false),
    settle,
    assignSlot,
    get lenses() { return lenses },
    get hat() { return onHead() },
    hats: id => hats.get(id) ?? 0,
    onRack: id => !issuedHats.has(id) || owned(id) > 0,
    tryHat(id) {
      if (!story() || !hatRack.some(h => h.id === id) || issuedHats.has(id) || onHead() === id || hats.has(id)) return false
      const previous = onHead(), old = hat
      issuedHats.add(id)
      if (previous) packHat(previous)
      hat = id
      if (save(true)) return true
      hat = old
      if (previous) hats.get(previous) > 1 ? hats.set(previous, hats.get(previous) - 1) : hats.delete(previous)
      issuedHats.delete(id)
      return false
    },
    wearHat(id) {
      const previous = onHead()
      if (previous === id || id !== null && !hats.has(id)) return false
      if (id) unpackHat(id, previous)
      if (previous) packHat(previous)
      hat = id
      save()
      return true
    },
    takeHat(id, equip, required = false, cell) {
      if (!isHat(id)) return false
      const previous = hat, count = hats.get(id)
      if (equip && !onHead()) hat = id
      else {
        packHat(id)
        if (!count) returnCell(id, cell)
      }
      if (save(required)) return true
      hat = previous
      if (count) hats.set(id, count)
      else hats.delete(id)
      return false
    },
    dropHat(id, packed, required = false) {
      if (!isHat(id) || (packed ? !hats.has(id) : onHead() !== id)) return false
      const previous = hat, pos = layout.get(id), key = slots[id]
      if (packed) unpackHat(id)
      else hat = null
      if (save(required)) return true
      if (packed) packHat(id)
      else hat = previous
      if (pos != null) layout.set(id, pos)
      if (key) slots[id] = key
      return false
    },
    // Anything worn, hats included. `packed` counts what is in the pockets,
    // `wears` is what is on the body. `number` says which helmet it is.
    owned, packed, wears, looseWear, ownWear, wearCell, tokenFits,
    get tokenOut() { return tokenOut },
    takeWear(id, equip, required = false, cell, number) {
      return isHat(id) ? this.takeHat(id, equip, required, cell) : isOnlyOne(id) ? takeGear(id, equip, required, cell, number)
        : takeClothes(id, equip, required, cell)
    },
    dropWear(id, fromBag, required = false) {
      return isHat(id) ? this.dropHat(id, fromBag, required) : isOnlyOne(id) ? dropGear(id, fromBag, required)
        : dropClothes(id, fromBag, required)
    },
    // A sheet goes into a ball and leaves the folder. Whoever threw it away
    // can unfold it again, or take another where the first one came from.
    crumpled: id => crumpled.has(id) && ownPaper(id),
    crumple(id, required = false) {
      if (!hasPaper(id)) return false
      crumpled.add(id)
      if (save(required)) return true
      crumpled.delete(id)
      return false
    },
    unfold(id, required = false) {
      if (!crumpled.has(id) || !ownPaper(id)) return false
      crumpled.delete(id)
      if (save(required)) return true
      crumpled.add(id)
      return false
    },
    takeLens(required = false) {
      const undo = clips.beforePickup('lens')
      lenses++
      if (save(required)) return true
      lenses--
      undo?.()
      return false
    },
    useLens(required = false) {
      if (!lenses) return false
      lenses--
      if (save(required)) return true
      lenses++
      return false
    },
    get breakfast() { return breakfast },
    takeBreakfast(id) {
      const bit = id === glass ? 1 : breakfastDishes.includes(id) ? 2 : 0
      if (!story() || !bit || breakfast & bit) return false
      breakfast |= bit
      this.buyFood(id)
      return true
    },
    get revision() { return revision },
    get focusLead() { return focusLead },
    focusOn(key) {
      if (!story() || !neural || !validLead(key)) return false
      const previous = focusLead
      focusLead = key
      if (save(true)) return true
      focusLead = previous
      return false
    },
    get archive() { return [...archive] },
    syncNotes(ids) {
      if (!story() || !neural) return false
      const count = archive.size
      for (const id of ids) if (archiveIds.includes(id)) archive.add(id)
      if (count === archive.size) return false
      save()
      return true
    },
    knows: id => learned.has(id),
    learn(id, required = false) {
      if (!story() || !knownActions.includes(id) || learned.has(id)) return false
      if (id === 'door-sketch' && !canMatchDoors()) return false
      learned.add(id)
      if (save(required)) return true
      learned.delete(id)
      return false
    },
    get railway() { return railway },
    get coachPrint() { return coachPrint },
    get seatReturn() { return seatReturn },
    get seatUsed() { return seatUsed },
    pressCoach(side) {
      if (!story() || !(coachPrint === 0 && side === 'outside' || coachPrint === 2 && side === 'inside')) return false
      coachPrint++
      if (save(true)) return true
      coachPrint--
      return false
    },
    reserveSeat(site) {
      if (!story() || !neural || !windowSeat() || seatReturn || seatUsed) return false
      const at = readCarbonStop(site)
      if (!at) return false
      seatReturn = Object.freeze({ ...at, overnight: false })
      if (save(true)) return true
      seatReturn = null
      return false
    },
    punchSeat(expected) {
      if (!story() || !neural || !seatReturn || expected !== seatReturn) return false
      const known = learned.has('seat-ride')
      seatUsed = true
      seatReturn = null
      learned.add('seat-ride')
      if (save(true)) return true
      seatUsed = false
      seatReturn = expected
      if (!known) learned.delete('seat-ride')
      return false
    },
    railwayStep(next, gear) {
      if (!active(gear) || railway === 3 || next !== railway + 1) return false
      railway = next
      if (save(true)) return true
      railway--
      return false
    },
    get noticedRepeat() { return noticedRepeat },
    get firstReading() { return firstReading },
    readInscription(id, watch) {
      if (!story() || firstReading) return
      firstReading = readSighting({ id, day: watch.day, time: watch.time })
      if (firstReading) save()
    },
    get wallChalk() { return wallChalk },
    leaveChalk(day, line) {
      if (!story() || wallChalk) return false
      const next = readChalk({ day, line }, firstReading)
      return !!next && updateChalk(next)
    },
    traceStrip(day, action) {
      const next = story() && traceStrip(wallChalk, day, action)
      return !!next && updateChalk(next)
    },
    leaveSignal(watch, keys) {
      const next = story() && setSignal(wallChalk, watch, keys)
      return !!next && updateChalk(next)
    },
    wipeChalk(day) {
      if (!story() || !validDay(day) || !wallChalk || wallChalk.wiped || day < wallChalk.day) return false
      return updateChalk(day === wallChalk.day ? undefined : Object.freeze({ ...wallChalk, wiped: day }))
    },
    get checkedDate() { return checkedDate },
    get loadPending() { return loadPending },
    get loadInk() { return loadInk },
    get teaLumps() { return teaLumps },
    sweetenTea() {
      if (teaLumps >= 2 || !fullGlass()) return false
      teaLumps++
      if (save(true)) return true
      teaLumps--
      return false
    },
    rememberTea(n) {
      if (!neural || !teaOrder(n) || n === lastTea) return false
      const before = lastTea
      lastTea = n
      if (save(true)) return true
      lastTea = before
      return false
    },
    get roomOrder() { return roomOrder },
    get roomPrint() { return roomPrint },
    sendRoom(place, line) {
      if (!neural || !proved() || !placement(place) || !line || line !== (loadPending || loadInk)) return false
      const before = roomOrder
      roomOrder = Object.freeze({ place, line, seen: false, ...sugars(place, lastTea) })
      if (save(true)) return true
      roomOrder = before
      return false
    },
    openRoom(sheet) {
      if (!story() || !sheet || sheet !== roomPrint) return false
      if (sheet.seen) return true
      const id = sheet.place === 'out' ? 'spare-place' : 'quiet-room'
      const known = learned.has(id)
      learned.add(id)
      roomPrint = Object.freeze({ ...sheet, seen: true })
      if (save(true)) return true
      if (!known) learned.delete(id)
      roomPrint = sheet
      return false
    },
    scratchLoad(line) {
      const next = engraving(line)
      if (!story() || !next || loadPending) return false
      loadPending = next
      if (save(true)) return true
      loadPending = undefined
      return false
    },
    trainReady,
    punchTrain(day, leaf) {
      if (!leaf || leaf !== calendar || !trainReady(day)) return false
      const known = learned.has('ink-ride')
      calendar = { ...leaf, empty: leaf.empty | (1 << (leaf.count - 1)), punched: true }
      learned.add('ink-ride')
      if (save(true)) return true
      if (!known) learned.delete('ink-ride')
      calendar = leaf
      return false
    },
    get calendar() { return calendar },
    get pinnedDate() {
      // Earlier deliveries came with the calendar already on the wall.
      return !!calendar || learned.has('pinned-date') ||
        !learned.has('addressed') && (claim.stage === 'return' || claim.stage === 'sent')
    },
    get canPinDate() { return learned.has('addressed') && paperSeen('fax') && !this.pinnedDate },
    pinDate() {
      return this.canPinDate && this.learn('pinned-date', true)
    },
    tearPage(day, departed = false) {
      if (!story() || !this.pinnedDate || !validDay(day) || day <= (calendar?.day ?? 0)) return false
      const before = calendar, date = checkedDate, repeat = noticedRepeat
      const count = Math.min(3, (calendar?.count ?? 0) + 1), bit = 1 << (count - 1)
      const empty = ((calendar?.empty ?? 0) & ~bit) | (departed ? bit : 0)
      calendar = { day, count, ...(empty && { empty }) }
      if (loadInk) {
        calendar.etchings = Array.from({ length: count }, (_, i) =>
          i === count - 1 ? loadInk : before?.etchings?.[i] ?? null)
      }
      // Looking at the wall never records a reading. Taking a leaf does.
      recordDate(day)
      if (save(!!storage)) return true
      calendar = before
      checkedDate = date
      noticedRepeat = repeat
      return false
    },
    observeDate(day) {
      if (!recordDate(day)) return false
      save()
      return noticedRepeat
    },
    liftSlip(day) {
      if (!story() || hasToken || claim.stage !== 'return' || needsFax() || !validDay(day) ||
          (!noticedRepeat && (!checkedDate || day <= checkedDate))) return false
      const knewDate = noticedRepeat, knewFold = learned.has('fold')
      noticedRepeat = true
      claim.stage = 'sent'
      learned.add('fold')
      if (save(!!storage)) return true
      claim.stage = 'return'
      noticedRepeat = knewDate
      if (!knewFold) learned.delete('fold')
      return false
    },
    get loopMask() { return story() ? loopMask : 0 },
    traceLoop(id) {
      if (!story() || typeof id !== 'string' || !Object.hasOwn(loopBits, id) || (loopMask & loopBits[id])) return false
      const before = loopMask
      loopMask |= loopBits.echo | loopBits[id]
      if (save(true)) return true
      loopMask = before
      return false
    },
    get threadMask() { return threadMask },
    takeThread(id, day) {
      const place = threadParts.indexOf(id)
      if (!story() || place < 0 || !Number.isInteger(day) || day < firstMorning(id) || day > 999999 ||
        (threadMask & (1 << place)) || foodCount(this) >= roomFor) return false
      // The torn tab and the part have to survive the same reload.
      const before = portions(id)
      threadMask |= 1 << place
      meals.set(id, before + 1)
      if (!save(true)) {
        threadMask &= ~(1 << place)
        if (before) meals.set(id, before)
        else meals.delete(id)
        return false
      }
      taste(id)
      return true
    },
    get watchGrade() { return watchGrade },
    get watchTier() { return watchGrade && clips.worn().watch === 'watch' ? watchGrade : 0 },
    fitWatch(part) {
      if (!story() || !noticedRepeat || !part || watchParts[watchGrade] !== part ||
        clips.worn().watch !== 'watch' || !meals.has(part)) return false
      if (meals.get(part) === 1) meals.delete(part)
      else meals.set(part, meals.get(part) - 1)
      watchGrade++
      if (save(true)) return true
      watchGrade--
      meals.set(part, portions(part) + 1)
      return false
    },
    get claim() { return { ...claim, stage: claimStage() } },
    // Every lid except the sender's can answer. With two different senders,
    // even the original lids can each dispense the other parcel.
    get replyFrom() {
      if (claim.stage === 'posted') return claim.source
      if (!neural) return
      let from
      for (const parcel of parcels) {
        if (!parcel.ready) continue
        if (from && parcel.source !== from) return '*'
        from = parcel.source
      }
      return from
    },
    get claimStage() { return claimStage() },
    get needsFax() { return needsFax() },
    get canMatchDoors() { return canMatchDoors() },
    get queuedPrint() { return queuedPrint },
    get printout() { return printout },
    queuePrint(page) {
      if (!story() || queuedPrint) return false
      queuedPrint = readPrint(page)
      if (queuedPrint && save(!!storage)) return true
      queuedPrint = undefined
      return false
    },
    hasPaper, paperSeen, markPaperSeen,
    get papers() { return story() ? paperIds.filter(hasPaper) : [] },
    paperData: id => id === 'duplicate' && hasPaper(id) ? duplicateSource : undefined,
    takePaper(id, source) {
      if (id === 'printout' && story() && queuedPrint) {
        const old = printout, away = crumpled.delete(id)
        printout = queuedPrint
        queuedPrint = undefined
        if (save(!!storage)) return true
        queuedPrint = printout
        printout = old
        if (away) crumpled.add(id)
        return false
      }
      // Another copy of a sheet that was thrown away.
      if (crumpled.has(id) && ownPaper(id)) return this.unfold(id, !!storage)
      if (!story() || !looseIds.includes(id) || hasPaper(id) || id.startsWith('strip')) return false
      if (id === 'fax' && !needsFax()) return false
      if (id === 'reply' && needsFax()) return false
      if (id === 'earnings' && !earnings.size || id === 'mail' && !this.hasMail) return false
      if (id === 'duplicate') {
        if (claim.stage === 'posted' && !nextClaim(claim, 'copy', source)) return false
        duplicateSource = validSource(source) ? source : undefined
      }
      papers.add(id)
      crumpled.delete(id)
      if (hasPaper(id) && save(!!storage)) return true
      papers.delete(id)
      if (id === 'duplicate') duplicateSource = undefined
      return false
    },
    // Inspect the date in the footer once for this physical sheet. A name,
    // a print preview or text typed by the player can't date a document.
    readPrintout(day) {
      if (!hasPaper('printout')) return false
      const date = checkedDate, repeat = noticedRepeat
      if (!paperSeen('printout') && datedPrint(printout.date)) recordDate(day)
      if (markPaperSeen('printout')) return true
      checkedDate = date
      noticedRepeat = repeat
      return false
    },
    // Reading later must not rewind a claim started at a lid. Save the date
    // and the observation together, even on a second visit to the printer.
    readFax(day) {
      if (!this.hasPaper('fax') || !validDay(day)) return false
      const before = claim, read = learned.has('slip'), date = checkedDate, repeat = noticedRepeat
      if (!claim.stage) claim = nextClaim(claim, 'read')
      learned.add('slip')
      // Re-reading a filed receipt is not a second, independent date.
      const dated = !(paperSeen('fax') && learned.has('addressed')) && recordDate(day)
      const changed = !read || before !== claim || dated
      if (markPaperSeen('fax', false, changed ? () => save(!!storage) : undefined)) return true
      if (!read) learned.delete('slip')
      claim = before
      checkedDate = date
      noticedRepeat = repeat
      return false
    },
    get pencil() { return pencil?.slice() },
    fileClaim(action, value, drawing, day) {
      if (!story() || hasToken || action === 'feed' && !hasPaper('duplicate')) return false
      const next = nextClaim(claim, action, value)
      if (!next) return false
      const previous = claim, oldLine = pencil, date = checkedDate, repeat = noticedRepeat
      const note = action === 'feed' ? 'addressed' : next.stage === 'copy' ? 'duplicate' : next.stage
      const remember = !learned.has(note)
      claim = next
      if (claim.stage === 'posted') pencil = readPencil(drawing)
      if (remember) learned.add(note)
      if (action === 'copy' && day !== undefined) recordDate(day)
      if (save(!!storage)) return true
      checkedDate = date
      noticedRepeat = repeat
      claim = previous
      pencil = oldLine
      if (remember) learned.delete(note)
      return false
    },
    get hasToken() { return hasToken },
    takeToken() {
      if (!story() || hasToken || tokenOut || incoming.has('token') || claimStage() !== 'sent') return false
      hasToken = true
      save()
      return true
    },
    get neural() { return neural },
    get linked() { return linked },
    get tokenOpen() { return tokenOpen },
    studyToken() {
      if (!story() || !hasToken || tokenOpen) return false
      tokenOpen = true
      save()
      return true
    },
    get issued() { return issued },
    installChip() {
      if (!story() || neural || !hasToken || !tokenOpen) return false
      linked = neural = true
      archive.add('install')
      layout.delete('token')
      save()
      return true
    },
    registerKit() {
      if (!story() || !neural || issued) return false
      issued = true
      save()
      return true
    },
    // A bite already taken out of the top piece is not a present. Keep
    // this small courtesy separate from conversations and their leads.
    get gaveCorner() { return gaveCorner },
    giveCorner() {
      const count = portions(pieId), whole = food(pieId).portions
      if (!story() || gaveCorner || lent.has(pieId) || count < whole || count % whole) return false
      gaveCorner = true
      carry(pieId, count - whole)
      if (save(!!storage)) return true
      gaveCorner = false
      carry(pieId, count)
      return false
    },
    get visits() { return visits },
    rememberGrandma(act) {
      if (!story()) return
      const field = { greet: 'met', help: 'met', tea: 'tea', show: 'mark', sew: 'inside' }
      if (!Object.hasOwn(field, act) || visits?.[field[act]]) return visits
      visits = readVisits({ ...visits, met: true, [field[act]]: true })
      save()
      return visits
    },
    get flask() { return flask && { ...flask } },
    fillFlask() {
      const left = crafts.get('flask')
      if (!story() || !left || flask?.kind === 'hot' || flask?.left === left) return false
      return storeWater({ kind: 'cool', left })
    },
    heatFlask() {
      return story() && flask?.kind === 'cool' && storeWater({ kind: 'hot', left: flask.left })
    },
    topUpHotWater() {
      const left = crafts.get('flask')
      if (!story() || !left || flask?.kind === 'cool' || flask?.left === left) return false
      return storeWater({ kind: 'hot', left })
    },
    get thermosReserved() { return thermosReserved },
    reserveThermos() {
      thermosReserved = true
      return () => { thermosReserved = false }
    },
    refillThermos: () => !thermosReserved && storeThermos(food('thermos').portions),
    pourTea: () => storeThermos(portions('thermos') - 1),
    // Like any returned gift, keep it in hand even if the next save must wait.
    restoreTea: () => storeThermos(portions('thermos') + 1, false),
    drinkFlask() {
      return story() && !!flask && storeWater(flask.left === 1 ? null : { kind: flask.kind, left: flask.left - 1 })
    },
    get care() { return care },
    saveCare(record) {
      if (!story()) return
      care = record
      save()
    },
    fitted: id => fitted.has(id) && (id === 'lens' || hasClothes(id)),
    craftGrade: id => crafts.get(id) ?? 0,
    knowsRecipe: id => recipes.has(id),
    get tishkaTrail() { return tishkaTrail },
    followTishka(bits) {
      if (!validTrail(bits) || (tishkaTrail & bits) === bits) return false
      const before = tishkaTrail
      tishkaTrail |= bits
      if (save(true)) return true
      tishkaTrail = before
      return false
    },
    answerTishka(answer) {
      return !story() && answer === 'wool' && canAnswerTishka(this) && save(true, 'signal')
    },
    markPoster(line) {
      return markedRoute(this, line) && save(true, 'signal')
    },
    solvedSketch: top => solved.has(top),
    answerSketch(top, answer) {
      return !story() && Object.hasOwn(sketches, top) && sketches[top].answer === answer && saveSketch(top)
    },
    keepSketch(top, rubbing) {
      return story() && completeTrace(top, rubbing) && saveSketch(top)
    },
    get markedDish() { return markedDish },
    markDish(dish) {
      if (crafts.get('cookbook') !== 2 || dish !== null && !dishIds.includes(dish)) return false
      const before = markedDish
      markedDish = dish
      if (save(true)) return true
      markedDish = before
      return false
    },
    get cleatsGrade() { return cleatsOff ? 0 : crafts.get('cleats') ?? 0 },
    wearCleats(enabled) {
      if (!crafts.has('cleats') || typeof enabled !== 'boolean') return false
      const before = cleatsOff
      cleatsOff = !enabled
      if (save(true)) return true
      cleatsOff = before
      return false
    },
    partsRoll,
    keptEmpties(atShop = false) {
      if (!partPins.length) return 0
      let total = 0
      for (const parts of partsRoll().reserved.values()) {
        for (const { kind, part } of parts) if (part && (!atShop || returnKinds.has(kind))) total++
      }
      return total
    },
    pinProject(id, enabled) {
      if (!recipes.has(id) || !canPin(id) || typeof enabled !== 'boolean' || partPins.includes(id) === enabled) return false
      if (enabled && partPins.length >= (crafts.get('roll') ?? 0)) return false
      const previous = partPins
      partPins = enabled ? [...partPins, id] : partPins.filter(key => key !== id)
      if (save(true)) return true
      partPins = previous
      return false
    },
    craft(id, grade, part, base) {
      if (!canCraft(this, id, grade, part, base)) return false
      const stick = craftStep(id, grade).base === 'sticks'
      if (stick && !forage) return false
      const before = [...meals]
      if (stick) forage.sticks--
      for (const key of [part, base]) if (isRest(key) || key === 'tetrad') {
        if (portions(key) === 1) meals.delete(key)
        else meals.set(key, portions(key) - 1)
      }
      crafts.set(id, grade)
      const pins = partPins
      if (pins.includes(id) && !canPin(id)) partPins = pins.filter(key => key !== id)
      if (save(true, id)) return true
      partPins = pins
      if (grade === 1) crafts.delete(id)
      else crafts.set(id, grade - 1)
      if (stick) forage.sticks++
      meals.clear()
      for (const [key, quantity] of before) meals.set(key, quantity)
      return false
    },
    fitCoat(part, canLine) {
      if (!story() || !neural || canLine !== true || !hasClothes('coat') || fitted.has('coat') ||
          part !== liningWire || !meals.has(part) || lent.has(part) || lastForDeck(part)) return false
      const before = portions(part)
      if (before === 1) meals.delete(part)
      else meals.set(part, before - 1)
      fitted.add('coat')
      if (save(true)) return true
      fitted.delete('coat')
      meals.set(part, before)
      return false
    },
    retrofit(id) {
      if (!story() || fitted.has(id)) return false
      if (id === 'lens' ? !lenses : id !== 'felt' || !hasClothes(id)) return false
      fitted.add(id)
      save()
      return true
    },
    get morning() { return morning },
    get delivered() { return delivered },
    get receipt() { return receipt },
    get postmarks() { return readPostmarks(postmarks) },
    get matched() { return matched },
    get bay() { return bay },
    get hasMail() { return neural && parcels.some(overnightParcel) },
    get mailFrom() {
      if (!neural) return
      let from
      for (const p of parcels) if (overnightParcel(p)) {
        if (from && from !== p.source) return '*'
        from = p.source
      }
      return from
    },
    get luggage() { return parcels.filter(overnightParcel).map(parcelCopy) },
    get luggageUsed() { return luggageUsed },
    pullLuggage,
    get freight() { return freight && { ...freight } },
    useFreight(source, gear) {
      if (!active(gear) || !bay || !freight || source !== freight.source) return false
      const previous = freight, known = learned.has('freight')
      freight = undefined
      learned.add('freight')
      if (save(true)) return true
      freight = previous
      if (!known) learned.delete('freight')
      return false
    },
    matchPostmarks, claimBay,
    get weighbill() { return weighbill },
    get benchTicket() { return benchTicket },
    changeTicket,
    fileWeighing, traceImprint, punchRoll,
    get tracings() { return [...tracings] },
    get tracingCount() { return tracings.size },
    get counterfoil() { return counterfoil },
    get carbonStop() { return carbonStop },
    copyStop(site) {
      if (!canCopy() || carbonStop) return false
      carbonStop = readCarbonStop(site)
      if (!carbonStop) return false
      if (save(true)) return true
      carbonStop = undefined
      return false
    },
    clearStop(expected, travelled = false) {
      if (!canCopy() || !carbonStop || expected !== carbonStop) return false
      const known = learned.has('carbon-ride')
      carbonStop = undefined
      if (travelled) learned.add('carbon-ride')
      if (save(true)) return true
      carbonStop = expected
      if (!known) learned.delete('carbon-ride')
      return false
    },
    get parcel() { return parcels.length ? parcelCopy(parcels[0]) : null },
    get parcels() { return parcels.map(parcelCopy) },
    get roubles() { return roubles },
    giveRoubles, refundRoubles,
    canReceiveRoubles: amount => validTransfer(amount) && canPay('received', amount),
    receiveRoubles: amount => validTransfer(amount) && pay('received', amount),
    noteSeed, noteTaken, takeNote, recyclingPay,
    get recycled() { return recycled },
    get ledger() { return tracking() ? ledgerRecord() : null },
    get returnValue() { return emptyOffer('returns').amount },
    returnContainers: () => cashIn('returns'),
    fishQuote: ids => fishOffer(ids).amount,
    sellFish: ids => cashIn('fish', ids),
    get hasEarnings() { return earnings.size > 0 },
    get earnings() { return earningsCopy(earnings) },
    get earningsBonus() { return earningsBonus },
    get hatchMask() { return hatchMask },
    redeemHatch(side) {
      const bit = side === 'cold' ? 1 : side === 'heat' ? 2 : 0
      if (!story() || !bit || hatchMask & bit || !wearing.has('coat') || !fitted.has('coat')) return 0
      hatchMask |= bit
      if (pay('refunds', stampPrice)) return stampPrice
      hatchMask &= ~bit
      return 0
    },
    get top() { return outfit.top },
    get bottom() { return outfit.bottom },
    get hallKit() {
      if (!story() || homeKit === 'both') return
      return hasSummer() ? 'original' : 'summer'
    },
    get hallItems() {
      if (!this.hallKit) return []
      if (this.hallKit === 'summer') return [summerTee.id, 'trainers']
      const clothes = [originals.top.id, starterPairs.hands, starterPairs.feet]
      const cap = hatForSlot(slot())
      if (!hats.has(cap) && onHead() !== cap && !issuedHats.has(cap)) clothes.push(cap)
      return clothes
    },
    takeHallKit(kit) {
      if (!kit || kit !== this.hallKit) return false
      const before = homeKit, items = this.hallItems
      const cap = items.find(isHat), kept = items.filter(id => clothes.has(id))
      if (cap) packHat(cap)
      for (const id of kept) clothes.set(id, clothes.get(id) + 1)
      homeKit = 'both'
      if (save(true)) return true
      homeKit = before
      for (const id of kept) clothes.set(id, clothes.get(id) - 1)
      if (cap) hats.delete(cap)
      return false
    },
    ownsGarment,
    get jacketSlot() { return slot() },
    buyGarment, wearGarment,
    get flashCell() { return flashCell },
    chargeLight(power, gear) {
      if (!active(gear) || power !== true || flashCell || clips.worn().light !== 'light') return false
      const known = learned.has('flash-cell')
      flashCell = true
      learned.add('flash-cell')
      if (save(true)) return true
      flashCell = false
      if (!known) learned.delete('flash-cell')
      return false
    },
    flashPost(id, source, limit, gear) {
      if (!active(gear) || !flashCell || expressUsed || clips.worn().light !== 'light' || !validSource(source)) return false
      const waiting = parcels.find(p => p.id === id)
      if (waiting ? waiting.ready || waiting.nightOnly : !canDeposit(id, limit, gear)) return false
      const known = learned.has('flash-post')
      flashCell = false
      learned.add('flash-post')
      // The cell and the parcel travel in one write. Existing parcels keep their sender.
      if (waiting) {
        if (expedite(gear, waiting)) return true
      } else {
        expressUsed = true
        if (transfer({ id, count: stackSize(id), source, ready: true, overnight: false }, 0)) return true
        expressUsed = false
      }
      flashCell = true
      if (!known) learned.delete('flash-post')
      return false
    },
    get expressUsed() { return expressUsed },
    get signedTops() { return [...signed] },
    get stamped() { return [...stamped] },
    get stampCount() { return stamped.size },
    stampTop,
    stackSize, binCapacity, canDeposit, deposit, expedite: gear => expedite(gear), collect, recycle, recycleEmpties,
    bindForage, atRisk, nextDay, tin,
    equipment: id => equipment.has(id),
    save: () => save(true),
    keepForage() {
      if (retryOnLeave || received.size || foundStick()) save()
    },
    wornTools,
    clip(place, id, accept) {
      if (place !== 'ear') return clips.clip(place, id, neural && accept
        ? (a, b) => accept({ ...a, ear: 'token' }, { ...b, ear: 'token' }) : accept)
      if (!story() || !hasToken || !linked || (neural ? id !== null : id !== 'token')) return false
      const bare = clips.worn(), on = { ...bare, ear: 'token' }
      if (accept && !accept(neural ? on : bare, neural ? bare : on)) return false
      neural = !neural
      if (neural) layout.delete('token')
      save()
      return true
    },
    hasLayer: id => layerIds.includes(id) && hasClothes(id),
    layer: id => wearing.has(id),
    tryLayer(id) {
      if (!story() || !layerIds.includes(id) || !borrow(id)) return false
      if (id === 'hands') return wearPair('hands', id)
      wearing.add(id)
      save()
      return true
    },
    toggleLayer(id) {
      if (!story() || !layerIds.includes(id) || !hasClothes(id)) return false
      if (id === 'hands') return wearPair('hands', wearing.has(id) ? null : id)
      if (!wearing.delete(id)) {
        swapCell(null, id)
        wearing.add(id)
      }
      save()
      return true
    },
    wornPair, wearPair,
    get bareHands() { return wornPair('hands') === null },
    get socks() { return shoes === 'socks' },
    get shoes() { return shoes },
    hasPair,
    tryPair(id) {
      if (!story() || !pairIds.includes(id) || !borrow(id)) return false
      return wearPair('feet', id)
    },
    wear(id) {
      if (!story() || !hasPair(id)) return false
      return wearPair('feet', id === 'street' ? starterPairs.feet : id)
    },
    get receiver() { return attached() },
    attachReceiver(fit) {
      if (!story() || mounted || !pack || packedBag || !lent.has(deckId) || !toolOf(deckId, fit)?.far) return false
      mounted = true
      learned.add('receiver')
      save()
      return true
    },
    detachReceiver() {
      if (!mounted) return false
      mounted = false
      save()
      return true
    },
    get hasPack() { return pack },
    get pack() { return pack && !packedBag },
    takePack() {
      if (pack || incoming.has('backpack')) return false
      pack = true
      save()
      return true
    },
    togglePack() {
      if (!pack) return false
      packedBag = !packedBag
      if (packedBag) mounted = false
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
    takeSparklers(count, required = false) {
      if (!Number.isSafeInteger(count) || count < 1) return
      return changeStock('sparklers', count, required)
    },
    useSparkler(required = false) {
      return !!sparklers && changeStock('sparklers', -1, required)
    },
    crackers: id => crackers[id] ?? 0,
    takeCrackers(id, count, required = false) {
      if (!isCracker(id) || !Number.isSafeInteger(count) || count < 1) return
      return changeStock(id, count, required)
    },
    useCracker(id, required = false) {
      return !!crackers[id] && changeStock(id, -1, required)
    },
    // Food is counted in bites and sips, so an open bottle stays open.
    incoming, reserve, returningWear, installing, lastForDeck,
    foods,
    // Empty bottles, tins and wrappers, the latest first.
    rests,
    portions,
    amount: id => meals.has(id) ? count(id, meals.get(id)) : 0,
    get dial() { return meals.has(dialId) ? dialParts.length : undefined },
    // Finding the same instrument restores its repairs. An explicit level
    // instead describes the actual instrument handed over by a friend.
    takeDial(level = neural ? dialParts.length : 0, required = false) {
      if (meals.has(dialId) || !validDial(level)) return false
      const undo = clips.beforePickup(dialId), before = dialParts, known = notes.devices.has(dialId)
      meals.set(dialId, 1)
      notes.devices.add(dialId)
      dialParts = sockets.slice(0, level)
      if (save(required)) return true
      meals.delete(dialId)
      dialParts = before
      if (!known) notes.devices.delete(dialId)
      undo?.()
      return false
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
    // The spot and the empty travel in the same save. Selling the empty
    // or changing the weather cannot put another copy on the pavement.
    swept: key => swept.has(key),
    takeEmpty(id, key) {
      if (!story() || swept.has(key) || food(id)?.way !== 'rest') return false
      if (key === kitchenCarton.packKey ? id !== kitchenCarton.food : !validBin(key)) return false
      const before = portions(id)
      if (!Number.isSafeInteger(before + 1)) return false
      const undo = clips.beforePickup(id)
      swept.add(key)
      meals.set(id, before + 1)
      if (save(true)) return true
      swept.delete(key)
      if (before) meals.set(id, before)
      else meals.delete(id)
      undo?.()
      return false
    },
    // Only purchases from shelves debit the wallet. Foraging, gifts and
    // returns still use buyFood, with no price attached.
    purchaseFood(id, price) {
      const item = food(id), before = portions(id)
      if (!story() || !item || isDevice(id) || lent.has(id) || single(id) && before ||
          !Number.isSafeInteger(price) || price < 0 || price > roubles) return false
      const undo = clips.beforePickup(id)
      meals.set(id, before + item.portions)
      if (pay('shopping', price)) return true
      if (before) meals.set(id, before)
      else meals.delete(id)
      undo?.()
      return false
    },
    buyFood(id, portions = food(id)?.portions, required = false, toast) {
      if (!food(id)) return
      const known = notes.devices.has(id), before = toasts[id]
      if (strandKind(id) || story() && isDevice(id)) {
        if (meals.has(id)) return false
        notes.devices.add(id)
      }
      const undo = clips.beforePickup(id)
      if (isSkewer(id) && toast != null) toasts[id] = Math.round(toast * 1000) / 1000
      if (changeStock(id, portions, required)) return required ? true : undefined
      if (!known) notes.devices.delete(id)
      if (isSkewer(id)) toasts[id] = before
      undo?.()
      return false
    },
    eatFood(id, portions = 1, required = false) {
      if (!meals.has(id)) return false
      return changeStock(id, -portions, required)
    },
    // Use one stick and one portion in the same save as the new skewer.
    // A stick from a parcel is part of the saved provisions too.
    makeSkewer(from) {
      const id = forage && skewerFor(forage, this, from)
      if (!id) return false
      carry(from, portions(from) - 1)
      forage.sticks--
      this.buyFood(id, food(id).portions, false, 0)
      return true
    },
    // The ingredient leaves in the same write that puts dinner on the
    // stove. Serving it moves the dish back to the bag in one write too.
    get pot() { return pot },
    startDish(from) {
      const dish = dishOf(from), n = portions(from)
      if (pot || tin.state || !dish || dish === pieId || !n || lent.has(from)) return false
      pot = { dish, ready: false }
      return changeStock(from, -takes(from, left(from, n)))
    },
    finishDish() {
      if (!pot || pot.ready) return
      pot.ready = true
      save()
    },
    takeDish(dish) {
      if (!pot?.ready || pot.dish !== dish) return false
      pot = null
      this.buyFood(dish)
      return true
    },
    // A last bite, sip or folded page can leave a longer save than the
    // original. Never write an intermediate bag with both things missing.
    usePortion(id, last) {
      if (!meals.has(id)) return false
      if (last && isSkewer(id) && forage) forage.sticks = Math.min(handful.sticks, (forage.sticks ?? 0) + 1)
      const result = id === 'tetrad' ? 'samolyotik' : last && remainder(id)
      if (!result) return changeStock(id, -1)
      carry(id, portions(id) - 1)
      return changeStock(result, 1)
    },
    lent,
    borrow(id) {
      lent.add(id)
      meals.set(id, food(id).portions)
    },
    giveBack(id) {
      if (!lent.delete(id)) return
      meals.delete(id)
      if (id === deckId && mounted) {
        mounted = false
        save()
      }
    },
    toast: id => toasts[id] ?? 0,
    keepToast(id, value) {
      if (!fireIds.includes(id) || !(value >= 0 && value <= 1)) return
      toasts[id] = Math.round(value * 1000) / 1000
      if (meals.has(id)) save()
    },
    get rockets() { return rockets },
    // Restore a mixed row in one write. Check every stack before adding any.
    takeStanding(gained) {
      const stacks = Object.entries(gained)
      let rare = 0
      for (const [id, n] of stacks) {
        if (!Number.isSafeInteger(n) || n <= 0 || !Number.isSafeInteger(stackSize(id) + n)) return false
        if (isRare(id)) rare += n
        else if (id !== 'rockets') return false
      }
      if (rare && foodCount({ foods, portions, incoming }) + rare > roomFor) return false
      for (const [id, n] of stacks) carry(id, stackSize(id) + n)
      return save()
    },
    takeRockets(count, required = false) {
      if (!Number.isSafeInteger(count) || count < 1) return
      return changeStock('rockets', count, required)
    },
    useRocket(required = false) {
      return !!rockets && changeStock('rockets', -1, required)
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
    get changedElsewhere() {
      return progress.changed
    },
  }
}
