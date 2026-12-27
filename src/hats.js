import { jacketColor } from './partyPlayers.js'

// A missing hat in an old save or pose means the original one for the slot.
// An explicit null is a bare head.
export const hatIds = ['pompom', 'ushanka', 'cap', 'brim']
export const isHat = id => hatIds.includes(id)
export const hatForSlot = slot => hatIds[slot] ?? hatIds[0]
export const hatColor = id => jacketColor(hatIds.indexOf(id))
export const wornHat = (s, slot) => s.helmet ? null : s.hat === undefined ? hatForSlot(slot) : s.hat

export const hatNames = {
  pompom: ['Шапка с помпоном', 'Pom-pom hat'],
  ushanka: ['Ушанка', 'Ushanka'],
  cap: ['Кепка', 'Baseball cap'],
  brim: ['Панама', 'Sun hat'],
}

// Percentage points of climbing effort saved in the cold. The tradeoff
// reverses in direct summer sun. Neither a helmet nor a packed hat counts.
const warmth = { pompom: 4, ushanka: 5, cap: -3, brim: -4 }
const signed = n => (n > 0 ? '+' : '−') + Math.abs(n) + '%'
export const hatNotes = Object.fromEntries(hatIds.map(id => {
  const cold = signed(warmth[id]), heat = signed(-warmth[id])
  return [id, [
    `Выносливость при лазании · Мороз ${cold} · Жара ${heat}`,
    `Climbing stamina · Cold ${cold} · Heat ${heat}`,
  ]]
}))

export function hatStrain(s) {
  const cold = s.season === 3
  const hot = s.season === 1 && s.weather === 'clear' && s.timeOfDay === 'daytime'
  const bonus = warmth[wornHat(s)] ?? 0
  return 1 + (cold ? -bonus : hot ? bonus : 0) / 100
}
