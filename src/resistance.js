// Equipment changes the score. Only the total is checked against the area.
export const baseResistance = 3
export const outdoorMinimum = 3
export const sprintPenalty = 1 // m/s, once, however far below the minimum
export const bruiseProtection = 3 // HP absorbed by a canvas jacket per fall

const warm = { cold: 1, heat: -1 }, shade = { cold: -1, heat: 1 }
const insulating = { cold: 1, heat: 0 }
const gear = {
  pompom: warm, ushanka: warm, cap: shade, brim: shade,
  coat: warm, hands: insulating, legs: insulating, felt: insulating,
}

const signed = n => n > 0 ? '+' + n : '−' + -n
export function resistanceNote(id) {
  const { cold, heat } = gear[id]
  return [
    'Мороз ' + signed(cold) + (heat ? ' · Жара ' + signed(heat) : ''),
    'Cold ' + signed(cold) + (heat ? ' · Heat ' + signed(heat) : ''),
  ]
}

export function resistance(s, hat = s.hat) {
  let cold = baseResistance, heat = baseResistance
  function add(item) {
    if (!item) return
    cold += item.cold
    heat += item.heat
  }
  if (!s.helmet && hat) add(gear[hat])
  if (s.canvas) add(gear.coat)
  if (s.gloves) add(gear.hands)
  if (s.gaiters) add(gear.legs)
  if (s.shoes === 'felt') add(gear.felt)
  const season = s.season === 3 ? 'cold' : s.season === 1 ? 'heat' : null
  const exposure = season && !s.sheltered ? season : null
  const affected = exposure === 'cold' ? cold < outdoorMinimum : exposure === 'heat' && heat < outdoorMinimum
  return { cold, heat, exposure, affected }
}
