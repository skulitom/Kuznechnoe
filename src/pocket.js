import { cats } from './cats.js'
import { courtPoint } from './fountainPlan.js'
import { field, goalLine, post } from './stadiumPlan.js'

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
  Sima: ['Сима', 'На площади у бюста', 'Square by the bust'],
}

export const eggs = [
  {
    id: 'lagoon',
    name: ['Лагуна', 'Lagoon'],
    color: '#00bfcb',
    hint: ['У клумбы к северу от фонтана', 'North side of the fountain garden'],
    point: courtPoint(0.84, -5.62),
    lift: 0.077,
  },
  {
    id: 'ember',
    name: ['Янтарь', 'Amber'],
    color: '#fa7632',
    hint: ['Между вокзалом и платформой', 'Between the ticket office and the platform'],
    point: [798.1, 1082.2],
    lift: 0.114,
  },
  {
    id: 'lilac',
    name: ['Сирень', 'Lilac'],
    color: '#a56ef3',
    hint: ['За южными воротами школьного стадиона', 'Behind the south goal at the school pitch'],
    point: field.point(post + 0.48, goalLine + 0.65),
    lift: 0.044,
  },
]

export const badges = {
  steps: ['Первые следы', 'First tracks', 'Пройдите 100 шагов', 'Take 100 steps'],
  pet: ['Мур-мур', 'Purrfect', 'Погладьте кошку', 'Pet a cat'],
  bench: ['Передышка', 'Taking five', 'Посидите на скамейке', 'Sit on a bench'],
  train: ['Все по местам', 'All aboard', 'Войдите в электричку', 'Board the commuter train'],
  swim: ['Заплыв', 'Making waves', 'Поплавайте в озере', 'Swim in the lake'],
  find: ['Сюрприз', 'Lucky find', 'Подберите пасхалку', 'Pick up an Easter egg'],
  eggs: ['Коллекционер', 'Collector', 'Соберите все пасхалки', 'Collect every Easter egg'],
  cats: ['Кошачий круг', 'Cat whisperer', 'Найдите всех кошек', 'Meet every cat'],
}

const key = 'kuznechnoe.pocket.v1'
const catIds = cats.map((c) => c.name)
const eggIds = eggs.map((e) => e.id)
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
  let data = {},
    saved = true,
    pending = false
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
  const petted = known(data.petted, catIds)
  const seen = known(data.seen, catIds)
  for (const name of petted) seen.add(name)
  const found = known(data.found, eggIds)
  const earned = known(data.earned, Object.keys(badges))
  const stored = known(data.stored, ['lens', ...found])
  let steps = Number.isSafeInteger(data.steps) && data.steps > 0 ? data.steps : 0
  let wallpaper = found.has(data.wallpaper) ? data.wallpaper : null

  function state() {
    return {
      steps,
      seen: [...seen],
      petted: [...petted],
      found: [...found],
      earned: [...earned],
      stored: [...stored],
      wallpaper,
    }
  }
  function save() {
    pending = false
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
    if (seen.size === catIds.length) unlock('cats')
  }
  function collect(id) {
    if (!eggIds.includes(id) || found.has(id)) return
    found.add(id)
    save()
    unlock('find')
    if (found.size === eggs.length) unlock('eggs')
  }
  function move(id) {
    if (id !== 'lens' && !found.has(id)) return
    if (!stored.delete(id)) stored.add(id)
    save()
  }
  function theme(id) {
    if (!found.has(id)) return
    wallpaper = wallpaper === id ? null : id
    save()
  }
  function step() {
    steps++
    pending = true
    if (steps === 100) unlock('steps')
    else if (steps % 20 === 0) save()
  }
  return {
    seen,
    petted,
    found,
    earned,
    stored,
    state,
    unlock,
    meet,
    collect,
    move,
    theme,
    step,
    flush() {
      if (pending) save()
    },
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

export function eggAction(s, floor, found) {
  if (s.mode !== 'walk' || s.target || s.seat || s.jump || s.swimming) return
  return eggs.find(({ id, point: [x, z] }) => {
    if (found.has(id)) return false
    const dx = s.x - x,
      dz = s.z - z
    const dist = Math.hypot(dx, dz)
    return (
      dist < 2.25 &&
      (dist < 0.45 || dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) > dist * 0.42) &&
      Math.abs(floor(s.x, s.z) - floor(x, z)) < 0.65
    )
  })
}
