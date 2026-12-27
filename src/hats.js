import { jacketColor } from './partyPlayers.js'
import { resistanceNote } from './resistance.js'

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

export const hatNotes = Object.fromEntries(hatIds.map(id => [id, resistanceNote(id)]))
hatNotes.ushanka = hatNotes.ushanka.map((note, i) => note + (i ? ' · Halves the duration of ringing ears.' : ' · Звон в ушах проходит вдвое быстрее.'))
