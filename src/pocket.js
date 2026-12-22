import { cats, albumCats, visitors } from './cats.js'
import { secrets } from './secrets.js'

// Match the existing stable English IDs. The names used by the petting prompt
// are in the accusative, whereas the album needs the nominative.
export const album = {
  Ryzhik: ['Рыжик', 'У «Солнышка»', 'By Solnishko'],
  Busya: ['Буся', 'У вокзала', 'At the station'],
  Dymok: ['Дымок', 'У фонтана', 'By the fountain'],
  Marusya: ['Маруся', 'На рынке', 'At the market'],
  Barsik: ['Барсик', 'У «Пятёрочки»', 'By Pyaterochka'],
  Persik: ['Персик', 'У перехода на Юбилейной', 'Yubileynaya crossing'],
  Sonya: ['Соня', 'У храма', 'By the church'],
  Nyusha: ['Нюша', 'В квартире на втором этаже', 'In the second-floor flat'],
  Sima: ['Сима', 'На площади у бюста', 'Square by the bust'],
  Luna: ['Луна', 'У вокзала', 'At the station'],
  Iskra: ['Искра', 'За «Пятёрочкой»', 'Behind Pyaterochka'],
  Nochka: ['Ночка', 'В соснах у храма', 'Church pines'],
  Snezhok: ['Снежок', 'На рынке', 'Market stalls'],
  Plyushka: ['Плюшка', 'За «Солнышком»', 'Behind Solnishko'],
  Kaplya: ['Капля', 'У «Сорока ступенек»', 'Forty Steps'],
  Tuman: ['Туман', 'Над озером у храма', 'Lakeside by the church'],
  Luchik: ['Лучик', 'На площади у бюста', 'Square by the bust'],
  Metel: ['Метель', 'На Юбилейной', 'Yubileynaya'],
}

// Keep the old lake colourways available, including the selected one in a v1 save.
export const themes = {
  default: ['Озеро', 'Lake', '#68b5d9'],
  lagoon: ['Лагуна', 'Lagoon', '#33c7b6'],
  ember: ['Янтарь', 'Amber', '#f49a57'],
  lilac: ['Сирень', 'Lilac', '#bb86ee'],
  signal: ['Сигнал', 'Signal', '#183b68'],
}

export const badges = {
  steps: ['Первые следы', 'First tracks', 'Пройдите 100 шагов', 'Take 100 steps'],
  pet: ['Мур-мур', 'Purrfect', 'Погладьте кошку', 'Pet a cat'],
  bench: ['Передышка', 'Taking five', 'Посидите на скамейке', 'Sit on a bench'],
  train: ['Все по местам', 'All aboard', 'Войдите в электричку', 'Board the commuter train'],
  swim: ['Заплыв', 'Making waves', 'Поплавайте в озере', 'Swim in the lake'],
  secret: ['Первый контакт', 'First contact', 'Раскройте секрет', 'Discover a secret'],
  cats: ['Кошачий круг', 'Cat whisperer', 'Найдите восемь местных уличных кошек', 'Meet the eight local street cats'],
  visitors: ['В любую погоду', 'Come rain or shine', 'Найдите всех девять кошек-гостей', 'Meet all nine visiting cats'],
}

// Stable shortcuts survive empty stacks, storage moves and seasonal changes.
export const slotKeys = '1234567890'
const defaults = { lens: '1', rockets: '2', sparklers: '3', snowball: '4' }
const items = Object.keys(defaults)

export function heldItem(s) {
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

const key = 'kuznechnoe.pocket.v1'
const catIds = albumCats.map((c) => c.name)
const secretIds = secrets.map((e) => e.id)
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

export function pocket(notify = () => {}, storage = () => localStorage, tab = offlineTab()) {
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
  const slots = { ...defaults }
  const itemAt = digit => items.find(id => slots[id] === digit)
  function assignSlot(id, digit) {
    if (!items.includes(id) || typeof digit !== 'string' || !/^[0-9]$/.test(digit) || digit === slots[id]) return
    const other = itemAt(digit)
    if (other) slots[other] = slots[id]
    slots[id] = digit
    save()
  }
  if (data.slots && items.every(id => typeof data.slots[id] === 'string' && /^[0-9]$/.test(data.slots[id])) &&
      new Set(items.map(id => data.slots[id])).size === items.length) {
    for (const id of items) slots[id] = data.slots[id]
  }
  const petted = known(data.petted, catIds)
  const seen = known(data.seen, catIds)
  for (const name of petted) seen.add(name)
  const found = known(data.found, secretIds)
  const earned = known(data.earned, Object.keys(badges))
  let rockets = Number.isSafeInteger(data.rockets) && data.rockets > 0 ? data.rockets : 0
  let sparklers = Number.isSafeInteger(data.sparklers) && data.sparklers > 0 ? data.sparklers : 0
  const stored = known(data.stored, ['lens', ...(rockets ? ['rockets'] : []), ...(sparklers ? ['sparklers'] : [])])
  let steps = Number.isSafeInteger(data.steps) && data.steps > 0 ? data.steps : 0
  const availableThemes = () => Object.keys(themes).filter(id => id !== 'signal' || found.has('granite'))
  let wallpaper = availableThemes().includes(data.wallpaper) ? data.wallpaper : null

  function state() {
    return {
      steps,
      seen: [...seen],
      petted: [...petted],
      found: [...found],
      earned: [...earned],
      stored: [...stored],
      ...(items.some(id => slots[id] !== defaults[id]) && { slots: { ...slots } }),
      ...(rockets && { rockets }),
      ...(sparklers && { sparklers }),
      wallpaper,
    }
  }
  function save() {
    const record = JSON.stringify(state())
    try {
      storage().setItem(key, record)
    } catch {
      saved = false
    }
    if (tab) {
      try {
        tab.setItem(key, record)
      } catch {
        // The main save is still available if the tab copy cannot be written.
      }
    }
  }
  function unlock(id) {
    if (earned.has(id)) return
    earned.add(id)
    save()
    notify(id)
  }
  function meet(name, pet = false) {
    if (!catIds.includes(name) || (pet ? petted : seen).has(name)) return
    seen.add(name)
    if (pet) petted.add(name)
    save()
    if (pet) unlock('pet')
    if (cats.every(c => seen.has(c.name))) unlock('cats')
    if (visitors.every(c => seen.has(c.name))) unlock('visitors')
  }
  function discover(id) {
    if (!secretIds.includes(id) || found.has(id)) return
    found.add(id)
    if (!earned.has('secret')) unlock('secret')
    else save()
  }
  function move(id) {
    if (id !== 'lens' && !(id === 'rockets' && rockets) && !(id === 'sparklers' && sparklers)) return
    if (!stored.delete(id)) stored.add(id)
    save()
  }
  function theme(id) {
    if (!availableThemes().includes(id)) return
    wallpaper = id === 'default' ? null : id
    save()
  }
  function step() {
    // Browser shutdown can skip pagehide. Persist each actual footfall.
    steps++
    if (steps === 100) unlock('steps')
    else save()
  }
  return {
    seen,
    petted,
    found,
    earned,
    stored,
    slotFor: id => slots[id],
    itemAt,
    assignSlot,
    get sparklers() { return sparklers },
    takeSparklers(count) {
      if (!Number.isSafeInteger(count) || count < 1) return
      sparklers = Math.min(Number.MAX_SAFE_INTEGER, sparklers + count)
      stored.delete('sparklers')
      save()
    },
    useSparkler() {
      if (!sparklers || stored.has('sparklers')) return false
      sparklers--
      save()
      return true
    },
    get rockets() { return rockets },
    takeRockets(count) {
      if (!Number.isSafeInteger(count) || count < 1) return
      rockets = Math.min(Number.MAX_SAFE_INTEGER, rockets + count)
      stored.delete('rockets')
      save()
    },
    useRocket() {
      if (!rockets || stored.has('rockets')) return false
      rockets--
      save()
      return true
    },
    state,
    unlock,
    meet,
    discover,
    availableThemes,
    move,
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
