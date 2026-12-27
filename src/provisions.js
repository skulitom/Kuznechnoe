import { food, fromFire, isDish } from './foodPlan.js'
import { mouthful } from './foragePlan.js'

export const mealRecovery = 60
const snackRecovery = 12

// A mouthful tops up a single reserve. The same tea can be drunk from
// the flask, shared with another walker or served at the kitchen table.
export function foodRecovery(id) {
  if (Object.hasOwn(mouthful, id)) return snackRecovery
  const way = food(id)?.way
  if (way !== 'drink' && way !== 'bite' && way !== 'bag') return 0
  if (isDish(id) || fromFire(id) || id === 'thermos' || id === 'flask-tea' || id === 'uha' || id === 'travyanoy') return mealRecovery
  return snackRecovery
}

export function recoveryNote(id) {
  const n = foodRecovery(id)
  if (n) return [`На ходу восстанавливает до ${n} ед. здоровья.`, `Restores up to ${n} HP while walking.`]
}
