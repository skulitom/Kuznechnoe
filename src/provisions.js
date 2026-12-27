import { durations, hastePercent, reliefSeconds, tankHP } from './ailments.js'
import { drinkProtection } from './exposure.js'
import { food, fromFire, isDish } from './foodPlan.js'
import { mouthful } from './foragePlan.js'

export const mealRecovery = 60
const snackRecovery = 12

const bonuses = new Map()
for (const [effect, foods] of Object.entries({
  haste: 'alenka babaev vdohnov home-coffee',
  tank: 'home-pelmeni home-borsch home-shchi fire-fish fire-chunks',
  infected: 'lingonberries mors juice-mors',
  poisoned: 'borjomi ess4 ess17 narzan polustrovo istochnik',
  brokenBone: 'treugolnik steklo prosto domik petmol piskar kefirchik finkefir tvorog',
  bleeding: 'gematogen',
})) {
  for (const id of foods.split(' ')) bonuses.set(id, effect)
}
export const foodBonus = id => bonuses.get(id)

// Some jars of spread use the drinking animation too. Only beverages
// quench thirst, including drinks with another benefit such as kefir.
const drinks = new Set([
  'thermos', 'flask-tea', 'travyanoy', 'mors', 'kruzhka', 'nikola', 'ochakovo', 'gazirovka',
  'buratino', 'kremsoda', 'sayany', 'pepsi', 'dushes', 'baikal', 'tarhun', 'chernoburatino',
  'soktomat', 'sokyabloko', 'sokbereza', 'ryazhenka', 'snezhok',
])
export const hydrates = id => food(id)?.way === 'drink' && (drinks.has(id) || id.startsWith('juice-') ||
  isDish(id) || foodBonus(id) === 'poisoned' || foodBonus(id) === 'brokenBone')

// A mouthful tops up a single reserve. The same tea can be drunk from
// the flask, shared with another walker or served at the kitchen table.
export function foodRecovery(id) {
  if (Object.hasOwn(mouthful, id)) return snackRecovery
  const way = food(id)?.way
  if (way !== 'drink' && way !== 'bite' && way !== 'bag') return 0
  if (isDish(id) || fromFire(id) || id === 'thermos' || id === 'flask-tea' || id === 'uha' || id === 'travyanoy') return mealRecovery
  return snackRecovery
}

export function instantRecovery(id) {
  const n = foodRecovery(id)
  return n === mealRecovery ? 12 : n ? 4 : 0
}

const notes = {
  haste: [`Ускорение · +${hastePercent}% к скорости на ${durations.haste} с.`, `Haste · +${hastePercent}% speed for ${durations.haste}s.`],
  tank: [`Танк · +${tankHP} ед. здоровья на ${durations.tank} с.`, `Tank · +${tankHP} HP for ${durations.tank}s.`],
  infected: [`Снимает жар и сокращает заражение на ${reliefSeconds} с.`, `Shortens infection by ${reliefSeconds}s and stops fever.`],
  poisoned: ['Снимает отравление.', 'Clears poisoning.'],
  brokenBone: [`Перелом заживает на ${reliefSeconds} с быстрее.`, `Shortens broken bone recovery by ${reliefSeconds}s.`],
  bleeding: ['Вдвое сокращает оставшееся время кровотечения.', 'Halves remaining bleeding time.'],
  thirst: ['Утоляет жажду.', 'Clears dehydration.'],
  cold: ['Помогает отогреться.', 'Warms you when frozen.'],
  heat: ['Облегчает ожоги.', 'Soothes burns.'],
}

export function recoveryNote(id) {
  const reserve = foodRecovery(id)
  if (!reserve) return
  const now = instantRecovery(id)
  const base = [
    `До ${reserve} ед. здоровья на ходу. Ещё ${now} сразу, если нет кровотечения и не нужна передышка.`,
    `Up to ${reserve} HP while walking. +${now} HP now unless bleeding or catching your breath.`,
  ]
  const bonus = notes[foodBonus(id)], drink = notes[drinkProtection(id)]
  const thirst = hydrates(id) && notes.thirst
  return base.map((line, i) => [line, bonus?.[i], drink?.[i], thirst?.[i]].filter(Boolean).join(' '))
}
